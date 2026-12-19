async function runBot() {
  try {
    const botEnabledSnap = await db.ref("settings/aiBot/enabled").once("value");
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

runBot()
  .then(() => process.exit(0))
  .catch(() => process.exit(1));
