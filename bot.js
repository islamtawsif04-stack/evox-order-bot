const admin = require('firebase-admin');
const { chromium } = require('playwright');

// Firebase Admin Initialize (GitHub Secrets থেকে আসবে)
const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
  databaseURL: process.env.FIREBASE_DB_URL
});
const db = admin.database();

function normalizeTrx(trx) {
  return String(trx || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
}

// বিকাশ/নগদ SMS থেকে Amount ও TrxID বের করার ফাংশন
function parsePaymentSms(text) {
  const msg = String(text || '');
  const trxMatch = msg.match(/TrxID\s*[:\-]?\s*([A-Z0-9]+)/i);
  const amountMatch = msg.match(/(?:Tk|BDT|৳)\s*([\d,]+\.?\d*)/i);
  if (!trxMatch || !amountMatch) return null;
  return {
    trx: normalizeTrx(trxMatch[1]),
    amount: parseFloat(amountMatch[1].replace(/,/g, ''))
  };
}

// ধাপ ১: ফোনের incomingSms পড়ে Add Money ও Manual Orders অটো-ভেরিফাই করা
async function matchSmsPayments() {
  const smsSnap = await db.ref('incomingSms').once('value');
  const smsMap = smsSnap.val() || {};

  // Parse unused SMS
  const unusedSms = [];
  for (const [smsId, sms] of Object.entries(smsMap)) {
    if (sms.used) continue;
    const parsed = parsePaymentSms(sms.message || sms.body || '');
    if (parsed) unusedSms.push({ smsId, ...parsed });
  }

  if (unusedSms.length === 0) return;

  // Match Add Money Requests
  const addSnap = await db.ref('addMoneyRequests').once('value');
  const addReqs = addSnap.val() || {};
  for (const [reqId, req] of Object.entries(addReqs)) {
    if (req.status !== 'Pending') continue;
    const reqTrx = normalizeTrx(req.trx);
    const match = unusedSms.find(s => s.trx === reqTrx && s.amount >= Number(req.amount));
    if (match) {
      await db.ref(`users/${req.userId}/balance`).transaction(cur => Number(cur || 0) + Number(req.amount));
      await db.ref(`addMoneyRequests/${reqId}`).update({ status: 'Approved', autoVerified: true });
      await db.ref(`incomingSms/${match.smsId}/used`).set(true);
      match.trx = '__USED__';
      console.log(`Auto-approved Add Money: ${reqId} (৳${req.amount})`);
    }
  }

  // Match Manual Game Orders
  const ordSnap = await db.ref('orders').once('value');
  const orders = ordSnap.val() || {};
  for (const [ordId, ord] of Object.entries(orders)) {
    if (ord.status !== 'Pending' || ord.paymentVerified) continue;
    const ordTrx = normalizeTrx(ord.trx);
    const match = unusedSms.find(s => s.trx === ordTrx && s.amount >= Number(ord.price));
    if (match) {
      await db.ref(`orders/${ordId}`).update({ paymentVerified: true });
      await db.ref(`incomingSms/${match.smsId}/used`).set(true);
      match.trx = '__USED__';
      console.log(`Auto-verified Order Payment: ${ordId}`);
    }
  }
}

// ধাপ ২: সাপ্লায়ার ওয়েবসাইটে Playwright দিয়ে ভেরিফায়েড অর্ডার প্লেস করা
async function processVerifiedOrders() {
  const ordSnap = await db.ref('orders').once('value');
  const orders = ordSnap.val() || {};

  const readyOrders = Object.entries(orders).filter(
    ([_, o]) => o.status === 'Pending' && o.paymentVerified === true && o.botStatus !== 'Processing' && o.botStatus !== 'Done'
  );

  if (readyOrders.length === 0) {
    console.log('No ready orders to process.');
    return;
  }

  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();

  try {
    // সাপ্লায়ার সাইটে লগইন
    await page.goto(process.env.SUPPLIER_LOGIN_URL, { waitUntil: 'networkidle' });
    await page.fill('input[type="email"], input[name="email"]', process.env.SUPPLIER_EMAIL);
    await page.fill('input[type="password"], input[name="password"]', process.env.SUPPLIER_PASSWORD);
    await page.click('button[type="submit"]');
    await page.waitForLoadState('networkidle');

    for (const [ordId, order] of readyOrders) {
      // লক করা যাতে একই অর্ডার ২ বার না হয়
      await db.ref(`orders/${ordId}/botStatus`).set('Processing');

      try {
        await page.goto(process.env.SUPPLIER_ORDER_URL, { waitUntil: 'networkidle' });
        // এখানে সাপ্লায়ার সাইটের আসল selector বসাতে হবে:
        await page.fill('#player-id', String(order.pid));
        // await page.click(`text=${order.item}`); // প্যাকেজ সিলেক্ট
        // await page.click('#wallet-pay-btn');    // ওয়ালেট দিয়ে পেমেন্ট কনফার্ম
        // await page.waitForLoadState('networkidle');

        await db.ref(`orders/${ordId}`).update({
          status: 'Approved',
          botStatus: 'Done',
          completedAt: Date.now()
        });
        console.log(`Order completed: ${ordId} (UID: ${order.pid})`);
      } catch (err) {
        console.error(`Failed order ${ordId}:`, err.message);
        await db.ref(`orders/${ordId}/botStatus`).set('Failed');
      }
    }
  } finally {
    await browser.close();
  }
}

(async () => {
  await matchSmsPayments();
  await processVerifiedOrders();
  process.exit(0);
})().catch(err => {
  console.error(err);
  process.exit(1);
});
