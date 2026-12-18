const admin = require("firebase-admin");
const { chromium } = require("playwright");

const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
  databaseURL: process.env.FIREBASE_DB_URL,
});

const db = admin.database();

// ==========================================
// 1. সাপ্লায়ার পেজের CSS Selector
// ==========================================
const SELECTORS = {
  // লগইন পেজ
  loginEmail: 'input[type="email"], input[name="email"]',
  loginPassword: 'input[type="password"], input[name="password"]',
  loginButton: 'button[type="submit"]',

  // অর্ডার পেজ: https://topuppapa.com/topup/1/null
  uidInput: 'input[placeholder="এখানে গেমের আইডি কোড দিন"]',
  walletOption: 'img[alt="Wallet Pay"]',

  // আসল অর্ডার বাটন (ব্যালেন্স থাকলে Buy Now / Order Now—প্রয়োজনে Inspect করে ঠিক করো)
  orderButton: 'button:has-text("Buy Now"), button:has-text("Order Now")',
};

// তোমার সাইটের প্যাকের নাম ও সাপ্লায়ার পেজের লেখার মধ্যে ভিন্নতা থাকলে এখানে মিলিয়ে দেবে
const PACK_NAME_MAP = {
  // উদাহরণ: "115 ডায়মন্ড": "115 Diamond",
};

function resolvePackLabel(orderData) {
  const rawPack =
    orderData.packName ||
    orderData.packageName ||
    orderData.pack ||
    orderData.item ||
    "";
  const cleaned = String(rawPack).trim();
  return PACK_NAME_MAP[cleaned] || cleaned;
}

async function writeLog(message, type = "info") {
  const logRef = db.ref("bot_logs").push();
  await logRef.set({
    message,
    type,
    timestamp: Date.now(),
  });
  console.log(`[${type.toUpperCase()}] ${message}`);
}

async function selectPackageOnPage(page, packLabel) {
  if (!packLabel) {
    throw new Error("অর্ডারে কোনো প্যাকের নাম পাওয়া যায়নি।");
  }

  // প্যাকের লেখা (যেমন "115 Diamond" বা "Weekly") দিয়ে কার্ড/বক্স খুঁজে ক্লিক করা
  const target = page
    .locator("div, button, label")
    .filter({ hasText: packLabel })
    .last();

  await target.waitFor({ state: "visible", timeout: 10000 });
  await target.click();
}

async function processOrder(orderId, orderData) {
  const orderRef = db.ref(`orders/${orderId}`);

  // ডাবল অর্ডার ঠেকাতে Transaction দিয়ে 'Processing' লক বসানো
  const lockResult = await orderRef.child("status").transaction((currentStatus) => {
    if (currentStatus === "approved") {
      return "processing";
    }
    return;
  });

  if (!lockResult.committed) {
    return;
  }

  const uid = String(orderData.uid || orderData.playerId || "").trim();
  const packLabel = resolvePackLabel(orderData);

  await writeLog(
    `অর্ডার #${orderId} প্রসেসিং শুরু হয়েছে (UID: ${uid || "N/A"}, প্যাক: ${packLabel || "N/A"})`
  );

  let browser;
  try {
    browser = await chromium.launch({ headless: true });
    const context = await browser.newContext();
    const page = await context.newPage();

    await page.goto(process.env.SUPPLIER_ORDER_URL, { waitUntil: "networkidle" });

    // প্রয়োজন হলে লগইন করা
    if (
      page.url().includes("/login") &&
      process.env.SUPPLIER_EMAIL &&
      process.env.SUPPLIER_PASSWORD
    ) {
      await page.fill(SELECTORS.loginEmail, process.env.SUPPLIER_EMAIL);
      await page.fill(SELECTORS.loginPassword, process.env.SUPPLIER_PASSWORD);
      await page.click(SELECTORS.loginButton);
      await page.waitForLoadState("networkidle");
      await page.goto(process.env.SUPPLIER_ORDER_URL, { waitUntil: "networkidle" });
    }

    // 1. প্যাক সিলেক্ট করা
    await selectPackageOnPage(page, packLabel);
    await page.waitForTimeout(400);

    // 2. প্লেয়ার UID বসানো
    if (!uid) {
      throw new Error("অর্ডারে Player UID পাওয়া যায়নি।");
    }
    await page.fill(SELECTORS.uidInput, uid);

    // 3. Wallet Pay নিশ্চিত করা (যদি ক্লিকযোগ্য থাকে)
    const walletLocator = page.locator(SELECTORS.walletOption).first();
    if (await walletLocator.isVisible().catch(() => false)) {
      await walletLocator.click().catch(() => {});
    }

    // 4. অর্ডার বাটনে ক্লিক করা
    await page.click(SELECTORS.orderButton);
    await page.waitForTimeout(3000);

    await orderRef.update({
      status: "completed",
      processedAt: Date.now(),
    });

    await writeLog(`অর্ডার #${orderId} সফলভাবে সম্পন্ন হয়েছে!`, "success");
  } catch (err) {
    await orderRef.update({
      status: "approved",
      lastError: err.message,
    });
    await writeLog(`অর্ডার #${orderId} এ এরর হয়েছে: ${err.message}`, "error");
  } finally {
    if (browser) {
      await browser.close();
    }
  }
}

async function runBot() {
  try {
    const botEnabledSnap = await db.ref("bot_settings/enabled").once("value");
    const isBotEnabled = botEnabledSnap.val() === true;

    if (!isBotEnabled) {
      console.log("AI Bot বর্তমানে OFF আছে।");
      return;
    }

    const ordersSnap = await db
      .ref("orders")
      .orderByChild("status")
      .equalTo("approved")
      .once("value");
    const orders = ordersSnap.val();

    if (!orders) {
      console.log("প্রসেস করার মতো কোনো Approved অর্ডার নেই।");
      return;
    }

    for (const [orderId, orderData] of Object.entries(orders)) {
      await processOrder(orderId, orderData);
    }
  } catch (err) {
    await writeLog(`বট রান করতে সমস্যা হয়েছে: ${err.message}`, "error");
  }
}

runBot();
