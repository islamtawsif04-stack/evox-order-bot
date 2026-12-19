const admin = require("firebase-admin");
const { chromium } = require("playwright");

function loadServiceAccount() {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!raw) {
    throw new Error("FIREBASE_SERVICE_ACCOUNT secret পাওয়া যায়নি।");
  }
  const parsed = JSON.parse(raw);
  if (parsed.private_key && typeof parsed.private_key === "string") {
    parsed.private_key = parsed.private_key.replace(/\\n/g, "\n");
  }
  return parsed;
}

const serviceAccount = loadServiceAccount();

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
  databaseURL: process.env.FIREBASE_DB_URL,
});

const db = admin.database();

// ==========================================
// 1. সাপ্লায়ার পেজের CSS Selector
// ==========================================
const SELECTORS = {
  loginEmail: 'input[type="email"], input[name="email"]',
  loginPassword: 'input[type="password"], input[name="password"]',
  loginButton: 'button[type="submit"]',

  uidInput: 'input[placeholder="এখানে গেমের আইডি কোড দিন"]',
  walletOption: 'img[alt="Wallet Pay"]',
  orderButton: 'button:has-text("Buy Now"), button:has-text("Order Now")',
};

const PACK_NAME_MAP = {
  // উদাহরণ: "25 Diamond": "25 Diamond",
};

function isApprovedStatus(status) {
  return String(status || "").trim().toLowerCase() === "approved";
}

function resolvePackLabel(orderData) {
  const rawPack =
    orderData.packName ||
    orderData.packageName ||
    orderData.pack ||
    orderData.item ||
    orderData.productName ||
    "";
  return PACK_NAME_MAP[String(rawPack).trim()] || String(rawPack).trim();
}

async function writeLog(message, type = "info") {
  try {
    const logRef = db.ref("bot_logs").push();
    await logRef.set({
      message,
      type,
      timestamp: Date.now(),
    });
  } catch (e) {
    console.error("WRITE_LOG_FAILED:", e && e.message ? e.message : e);
  }
  console.log(`[${type.toUpperCase()}] ${message}`);
}

async function selectPackageOnPage(page, packLabel) {
  if (!packLabel) {
    throw new Error("অর্ডারে কোনো প্যাকের নাম পাওয়া যায়নি।");
  }

  const target = page
    .locator("div, button, label")
    .filter({ hasText: packLabel })
    .last();

  await target.waitFor({ state: "visible", timeout: 10000 });
  await target.click();
}

async function processOrder(orderId, orderData) {
  const orderRef = db.ref(`orders/${orderId}`);

  const lockResult = await orderRef.child("status").transaction((currentStatus) => {
    if (isApprovedStatus(currentStatus)) {
      return "processing";
    }
    return;
  });

  if (!lockResult.committed) {
    return;
  }

  const uid = String(
    orderData.uid || orderData.playerId || orderData.gameId || ""
  ).trim();
  const packLabel = resolvePackLabel(orderData);

  await writeLog(
    `অর্ডার #${orderId} প্রসেসিং শুরু হয়েছে (UID: ${uid || "N/A"}, প্যাক: ${packLabel || "N/A"})`
  );

  let browser;
  try {
    browser = await chromium.launch({ headless: true });
    const context = await browser.newContext();
    const page = await context.newPage();

    await page.goto(process.env.SUPPLIER_ORDER_URL, {
      waitUntil: "domcontentloaded",
      timeout: 30000,
    });

    if (
      page.url().includes("/login") &&
      process.env.SUPPLIER_EMAIL &&
      process.env.SUPPLIER_PASSWORD
    ) {
      await page.fill(SELECTORS.loginEmail, process.env.SUPPLIER_EMAIL);
      await page.fill(SELECTORS.loginPassword, process.env.SUPPLIER_PASSWORD);
      await page.click(SELECTORS.loginButton);
      await page.waitForLoadState("domcontentloaded");
      await page.goto(process.env.SUPPLIER_ORDER_URL, {
        waitUntil: "domcontentloaded",
        timeout: 30000,
      });
    }

    await selectPackageOnPage(page, packLabel);
    await page.waitForTimeout(400);

    if (!uid) {
      throw new Error("অর্ডারে Player UID পাওয়া যায়নি।");
    }
    await page.fill(SELECTORS.uidInput, uid);

    const walletLocator = page.locator(SELECTORS.walletOption).first();
    if (await walletLocator.isVisible().catch(() => false)) {
      await walletLocator.click().catch(() => {});
    }

    await page.click(SELECTORS.orderButton);
    await page.waitForTimeout(3000);

    await orderRef.update({
      status: "completed",
      processedAt: Date.now(),
    });

    await writeLog(`অর্ডার #${orderId} সফলভাবে সম্পন্ন হয়েছে!`, "success");
  } catch (err) {
    await orderRef.update({
      status: "Approved",
      lastError: err.message,
    });
    await writeLog(`অর্ডার #${orderId} এ এরর হয়েছে: ${err.message}`, "error");
    throw err;
  } finally {
    if (browser) {
      await browser.close().catch(() => {});
    }
  }
}

async function runBot() {
  const botEnabledSnap = await db.ref("settings/aiBot/enabled").once("value");
  const isBotEnabled = botEnabledSnap.val() === true;
  console.log("aiBot enabled:", isBotEnabled);

  if (!isBotEnabled) {
    console.log("AI Bot বর্তমানে OFF আছে।");
    return;
  }

  const ordersSnap = await db.ref("orders").once("value");
  const orders = ordersSnap.val();

  if (!orders) {
    console.log("প্রসেস করার মতো কোনো অর্ডার নেই।");
    return;
  }

  const entries = Object.entries(orders).filter(
    ([, data]) => data && isApprovedStatus(data.status)
  );

  if (entries.length === 0) {
    console.log("প্রসেস করার মতো কোনো Approved অর্ডার নেই।");
    return;
  }

  for (const [orderId, orderData] of entries) {
    await processOrder(orderId, orderData);
  }
}

runBot()
  .then(() => {
    console.log("BOT_DONE");
    process.exit(0);
  })
  .catch((err) => {
    console.error("BOT_FATAL:", err && err.stack ? err.stack : err);
    process.exit(1);
  });
