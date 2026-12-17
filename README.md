<!DOCTYPE html>
<html lang="en-BD">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>EVO X | Admin Panel</title>
<meta name="theme-color" content="#111827">
<script src="https://www.gstatic.com/firebasejs/9.1.3/firebase-app-compat.js"></script>
<script src="https://www.gstatic.com/firebasejs/9.1.3/firebase-database-compat.js"></script>
<script src="https://cdn.tailwindcss.com"></script>
<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0/css/all.min.css">
<style>
:root { --pipo: #0f52bd; }
.bg-pipo { background-color: var(--pipo); }
.text-pipo { color: var(--pipo); }
::-webkit-scrollbar { width: 4px; height: 4px; }
::-webkit-scrollbar-thumb { background: #0f52bd; border-radius: 10px; }
::-webkit-scrollbar-track { background: #1f2937; }
</style>
</head>
<body class="bg-gray-950 text-white font-sans min-h-screen select-none antialiased">

<audio id="notif-sound" src="https://assets.mixkit.co/active_storage/sfx/2869/2869-84.wav" preload="auto"></audio>

<div id="admin-login-screen" class="flex flex-col items-center justify-center min-h-screen px-4 py-8">
  <div class="bg-gray-900/80 backdrop-blur-xl p-6 sm:p-8 rounded-3xl shadow-2xl border border-gray-800 w-full max-w-sm text-center">
    <div class="w-20 h-20 bg-pipo/15 text-pipo rounded-full flex items-center justify-center mx-auto mb-4 text-4xl border-2 border-pipo/40 shadow-lg">
      <i class="fa-solid fa-shield-halved"></i>
    </div>
    <h2 class="text-2xl font-black mb-1 tracking-wider text-pipo">ADMIN PANEL</h2>
    <p class="text-xs text-gray-400 mb-6">নিরাপদ প্রবেশাধিকার পেতে পিন দিন</p>
    <input type="password" id="admin-pass-input" placeholder="Enter Secret Password" class="w-full bg-gray-950 border border-gray-800 p-3.5 rounded-2xl text-center text-sm mb-4 outline-none focus:border-pipo text-white tracking-widest transition" onkeyup="if(event.key === 'Enter') checkAdminPassword()">
    <button onclick="checkAdminPassword()" class="w-full bg-pipo hover:bg-blue-700 text-white font-bold py-3.5 rounded-2xl text-xs active:scale-95 transition shadow-lg">Unlock Dashboard</button>
  </div>
</div>

<div id="admin-dashboard" class="hidden container mx-auto px-3 py-4 max-w-5xl">
  <!-- Header Card -->
  <div class="flex justify-between items-center mb-5 bg-gray-900/90 backdrop-blur-md p-4 rounded-2xl border border-gray-800 shadow-xl">
    <div class="flex items-center gap-3">
      <div class="w-10 h-10 rounded-xl bg-pipo/20 border border-pipo/40 flex items-center justify-center text-pipo text-lg">
        <i class="fa-solid fa-bolt"></i>
      </div>
      <div>
        <h2 class="font-black text-sm sm:text-base text-pipo tracking-wider">ADMIN CONTROL CENTER</h2>
        <div class="flex items-center gap-1.5">
          <span id="server-status-dot" class="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
          <span id="server-status-label" class="text-[10px] text-gray-400 font-medium">System Active</span>
        </div>
      </div>
    </div>
    <button onclick="lockAdmin()" class="bg-red-600/80 hover:bg-red-600 text-white px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 active:scale-95">
      <i class="fa-solid fa-power-off"></i> Lock
    </button>
  </div>

  <!-- AI Bot Live Monitor & Control Box -->
  <div class="bg-gray-900/80 p-4 rounded-2xl border border-gray-800 shadow-xl mb-6">
    <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 pb-3 mb-3 border-b border-gray-800">
      <div>
        <h3 class="font-black text-sm text-cyan-400 flex items-center gap-2">
          <i class="fa-solid fa-robot"></i> AI AUTO-BOT MONITOR
        </h3>
        <p id="ai-live-task" class="text-xs text-gray-200 font-semibold mt-1">Current Task: Loading...</p>
        <p id="ai-last-seen" class="text-[10px] text-gray-400 mt-0.5">Last Active: -</p>
      </div>
      <div class="flex gap-2 w-full sm:w-auto">
        <button id="btn-ai-on" onclick="toggleAiBot(true)" class="flex-1 sm:flex-none bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2 rounded-xl text-xs font-bold transition">AI ON</button>
        <button id="btn-ai-off" onclick="toggleAiBot(false)" class="flex-1 sm:flex-none bg-rose-600 hover:bg-rose-500 text-white px-4 py-2 rounded-xl text-xs font-bold transition">AI OFF (Manual)</button>
      </div>
    </div>
    <div>
      <p class="text-[11px] font-bold text-gray-400 mb-2">Recent AI Activity Logs:</p>
      <div id="ai-log-list" class="space-y-1.5 max-h-36 overflow-y-auto pr-1 text-xs font-mono"></div>
    </div>
  </div>

  <!-- Control Grid -->
  <div class="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
    <div class="bg-gray-900/60 p-4 rounded-2xl border border-gray-800 shadow-md">
      <h3 class="font-bold border-b border-gray-800 pb-2 mb-3 text-xs text-pipo flex items-center gap-2"><i class="fa-solid fa-sliders"></i> System Config</h3>
      <div class="flex gap-2 mb-3">
        <button onclick="toggleServer(true)" class="flex-1 bg-green-600/80 hover:bg-green-600 py-2 rounded-xl text-[10px] font-bold">ONLINE</button>
        <button onclick="toggleServer(false)" class="flex-1 bg-red-600/80 hover:bg-red-600 py-2 rounded-xl text-[10px] font-bold">OFFLINE</button>
      </div>
      <input type="text" id="adm-notice" placeholder="Marquee Notice" class="w-full bg-gray-950 border border-gray-800 p-2.5 mb-2 rounded-xl text-xs outline-none focus:border-pipo">
      <div class="space-y-2 mb-3">
        <input type="text" id="adm-bkash" placeholder="bKash No." class="w-full bg-gray-950 border border-gray-800 p-2.5 rounded-xl text-xs outline-none focus:border-pipo">
        <input type="text" id="adm-nagad" placeholder="Nagad No." class="w-full bg-gray-950 border border-gray-800 p-2.5 rounded-xl text-xs outline-none focus:border-pipo">
        <input type="text" id="adm-rocket" placeholder="Rocket No." class="w-full bg-gray-950 border border-gray-800 p-2.5 rounded-xl text-xs outline-none focus:border-pipo">
      </div>
      <button onclick="saveSettings()" class="w-full bg-pipo text-white py-2.5 rounded-xl text-xs font-bold">Update Core Settings</button>
    </div>

    <div class="bg-gray-900/60 p-4 rounded-2xl border border-gray-800 shadow-md">
      <h3 class="font-bold border-b border-gray-800 pb-2 mb-3 text-xs text-blue-400 flex items-center gap-2"><i class="fa-solid fa-gamepad"></i> Game Cards</h3>
      <input type="text" id="adm-gname" placeholder="Game Title" class="w-full bg-gray-950 border border-gray-800 p-2.5 mb-2 rounded-xl text-xs outline-none focus:border-blue-500">
      <input type="text" id="adm-gimg" placeholder="Banner Image Link" class="w-full bg-gray-950 border border-gray-800 p-2.5 mb-3 rounded-xl text-xs outline-none focus:border-blue-500">
      <button onclick="addGame()" class="w-full bg-blue-600 text-white py-2.5 rounded-xl text-xs font-bold mb-4">Register Card</button>
      <h4 class="text-[10px] font-bold text-gray-400 mb-2">Active Games:</h4>
      <div id="adm-game-list" class="space-y-2 max-h-32 overflow-y-auto pr-1"></div>
    </div>

    <div class="bg-gray-900/60 p-4 rounded-2xl border border-gray-800 shadow-md flex flex-col justify-between">
      <div>
        <h3 class="font-bold border-b border-gray-800 pb-2 mb-3 text-xs text-purple-400 flex items-center gap-2"><i class="fa-solid fa-images"></i> Promo Banner & Social</h3>
        <input type="text" id="adm-burl" placeholder="Slide Cover Photo Link (comma separated)" class="w-full bg-gray-950 border border-gray-800 p-2.5 mb-2 rounded-xl text-xs outline-none focus:border-purple-500">
        <div class="grid grid-cols-2 gap-2 mb-3">
          <input type="text" id="adm-tg" placeholder="Telegram User" class="bg-gray-950 border border-gray-800 p-2.5 rounded-xl text-xs outline-none focus:border-purple-500">
          <input type="text" id="adm-wa" placeholder="WhatsApp Num" class="bg-gray-950 border border-gray-800 p-2.5 rounded-xl text-xs outline-none focus:border-purple-500">
        </div>
      </div>
      <button onclick="updateBannerConfig()" class="w-full bg-purple-600 text-white py-2.5 rounded-xl text-xs font-bold">Push Config Update</button>
    </div>
  </div>

  <!-- Package Management -->
  <div class="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
    <div class="bg-gray-900/60 p-4 rounded-2xl border border-gray-800 shadow-md">
      <h3 class="font-bold border-b border-gray-800 pb-2 mb-3 text-xs text-blue-400 flex items-center gap-2"><i class="fa-solid fa-square-plus"></i> Add Diamonds Pack</h3>
      <select id="adm-icategory" class="w-full bg-gray-950 border border-gray-800 p-2.5 mb-2 rounded-xl text-xs text-white outline-none focus:border-blue-500"></select>
      <input type="text" id="adm-iname" placeholder="Diamond Content (e.g. 115 Diamonds)" class="w-full bg-gray-950 border border-gray-800 p-2.5 mb-2 rounded-xl text-xs outline-none focus:border-blue-500">
      <input type="number" id="adm-iprice" placeholder="Price Amount (৳)" class="w-full bg-gray-950 border border-gray-800 p-2.5 mb-3 rounded-xl text-xs outline-none focus:border-blue-500">
      <button onclick="addItem()" class="w-full bg-blue-600 text-white py-2.5 rounded-xl text-xs font-bold">Confirm Bundle</button>
    </div>
    <div class="bg-gray-900/60 p-4 rounded-2xl border border-gray-800 shadow-md">
      <h3 class="font-bold border-b border-gray-800 pb-2 mb-2 text-xs text-amber-400">Database Bundle List</h3>
      <div id="adm-item-list" class="space-y-2 max-h-44 overflow-y-auto pr-1"></div>
    </div>
  </div>

  <h3 class="font-bold mb-3 text-sm text-green-400 flex items-center gap-2"><i class="fa-solid fa-wallet text-green-400"></i> Incoming Add Money Requests</h3>
  <div id="adm-addmoney-list" class="space-y-3 mb-6"></div>

  <h3 class="font-bold mb-3 text-sm text-blue-400 flex items-center gap-2"><i class="fa-solid fa-users text-blue-400"></i> All User Wallet Balances</h3>
  <div id="adm-users-list" class="space-y-2 mb-6 max-h-56 overflow-y-auto pr-1"></div>

  <h3 class="font-bold mb-3 text-sm text-gray-300 flex items-center gap-2"><i class="fa-solid fa-receipt text-pipo"></i> Incoming Customer Game Orders</h3>
  <div id="adm-orders" class="space-y-3 mb-24"></div>
</div>

<script>
const ADMIN_PASSWORD = "tawsif728027";
const firebaseConfig = {
  apiKey: "AIzaSyD2J363sc8-9e5fFh2tdQvqM4OLDkJJYLo",
  authDomain: "evo-x-gaming.firebaseapp.com",
  databaseURL: "https://evo-x-gaming-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "evo-x-gaming",
  storageBucket: "evo-x-gaming.firebasestorage.app",
  messagingSenderId: "501674992039",
  appId: "1:501674992039:web:5a7bc97449dfd0c22b1682"
};
firebase.initializeApp(firebaseConfig);
const db = firebase.database();
let orderCountCache = 0;

function checkAdminPassword() {
  const inputPass = document.getElementById('admin-pass-input').value.trim();
  if (inputPass === ADMIN_PASSWORD) {
    document.getElementById('admin-login-screen').classList.add('hidden');
    document.getElementById('admin-dashboard').classList.remove('hidden');
    initAdminDataListener();
  } else {
    alert("পাসওয়ার্ড ভুল হয়েছে!");
  }
}

function lockAdmin() {
  document.getElementById('admin-dashboard').classList.add('hidden');
  document.getElementById('admin-login-screen').classList.remove('hidden');
  document.getElementById('admin-pass-input').value = "";
}

function toggleAiBot(enabled) {
  db.ref('settings/aiBot/enabled').set(enabled).then(() => {
    alert(enabled ? "AI Auto-Bot চালু (ON) করা হয়েছে!" : "AI Auto-Bot বন্ধ (OFF) করা হয়েছে — এখন Manual মোড চালু।");
  });
}

function initAdminDataListener() {
  db.ref('/').on('value', (snap) => {
    const data = snap.val() || {};
    const isOnline = data.settings?.isOnline !== false;
    document.getElementById('server-status-dot').className = isOnline ? "w-2 h-2 rounded-full bg-green-500 animate-pulse" : "w-2 h-2 rounded-full bg-red-500";
    document.getElementById('server-status-label').innerText = isOnline ? "System Active (ONLINE)" : "System Offline (OFFLINE)";

    // AI Bot Status & Logs
    const aiBot = data.settings?.aiBot || {};
    const aiEnabled = aiBot.enabled === true;
    document.getElementById('btn-ai-on').className = aiEnabled
      ? "flex-1 sm:flex-none bg-emerald-500 ring-2 ring-white text-white px-4 py-2 rounded-xl text-xs font-bold transition"
      : "flex-1 sm:flex-none bg-emerald-700/60 hover:bg-emerald-600 text-white px-4 py-2 rounded-xl text-xs font-bold transition";
    document.getElementById('btn-ai-off').className = !aiEnabled
      ? "flex-1 sm:flex-none bg-rose-500 ring-2 ring-white text-white px-4 py-2 rounded-xl text-xs font-bold transition"
      : "flex-1 sm:flex-none bg-rose-700/60 hover:bg-rose-600 text-white px-4 py-2 rounded-xl text-xs font-bold transition";

    document.getElementById('ai-live-task').innerHTML =
      `Mode: <span class="${aiEnabled ? 'text-emerald-400' : 'text-rose-400'}">${aiEnabled ? 'AUTO (ON)' : 'MANUAL (OFF)'}</span> | Current Task: <span class="text-cyan-300">${aiBot.currentTask || 'Idle (Waiting)'}</span>`;
    document.getElementById('ai-last-seen').innerText = `Last Active: ${aiBot.lastActive || 'Never'}`;

    const logCont = document.getElementById('ai-log-list');
    const logs = data.botLogs || {};
    const logEntries = Object.values(logs).sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0)).slice(0, 12);
    logCont.innerHTML = logEntries.length === 0
      ? `<p class="text-gray-500 italic">কোনো AI লগ নেই।</p>`
      : logEntries.map(l => {
          const color = l.level === 'error' ? 'text-rose-400' : l.level === 'success' ? 'text-emerald-400' : 'text-gray-300';
          return `<div class="bg-gray-950/90 px-2.5 py-1.5 rounded-lg border border-gray-800/80 flex justify-between gap-2">
            <span class="${color}">${l.message}</span>
            <span class="text-[10px] text-gray-500 shrink-0">${l.time || ''}</span>
          </div>`;
        }).join('');

    if (data.settings) {
      if (data.settings.notice) document.getElementById('adm-notice').value = data.settings.notice;
      if (data.settings.bkash) document.getElementById('adm-bkash').value = data.settings.bkash;
      if (data.settings.nagad) document.getElementById('adm-nagad').value = data.settings.nagad;
      if (data.settings.rocket) document.getElementById('adm-rocket').value = data.settings.rocket;
      if (data.settings.bannerUrl) document.getElementById('adm-burl').value = data.settings.bannerUrl;
      if (data.settings.tgUsername) document.getElementById('adm-tg').value = data.settings.tgUsername;
      if (data.settings.waNumber) document.getElementById('adm-wa').value = data.settings.waNumber;
    }

    const games = data.games || {};
    const admGameList = document.getElementById('adm-game-list');
    const selectCategoryDropdown = document.getElementById('adm-icategory');
    admGameList.innerHTML = "";
    selectCategoryDropdown.innerHTML = "";
    Object.keys(games).forEach(gameId => {
      const g = games[gameId];
      admGameList.innerHTML += `
        <div class="flex justify-between items-center text-xs p-2.5 rounded-xl bg-gray-950 border border-gray-800">
          <span class="truncate font-semibold">${g.name}</span>
          <button onclick="deleteGame('${gameId}')" class="text-red-400 p-1"><i class="fa-solid fa-trash"></i></button>
        </div>`;
      selectCategoryDropdown.innerHTML += `<option value="${gameId}">${g.name}</option>`;
    });

    const items = data.items || {};
    const admItemCont = document.getElementById('adm-item-list');
    admItemCont.innerHTML = "";
    Object.keys(items).forEach(id => {
      const i = items[id];
      const targetGameName = games[i.category]?.name || "Default";
      admItemCont.innerHTML += `
        <div class="p-2.5 border border-gray-800 rounded-xl flex justify-between items-center text-xs bg-gray-950">
          <span>[${targetGameName}] ${i.name} (৳${i.price})</span>
          <button onclick="deleteItem('${id}')" class="text-red-400 p-1"><i class="fa-solid fa-trash"></i></button>
        </div>`;
    });

    const addMoneyReqs = data.addMoneyRequests || {};
    const addMoneyCont = document.getElementById('adm-addmoney-list');
    addMoneyCont.innerHTML = Object.keys(addMoneyReqs).length === 0 ? `<p class="text-xs text-gray-500 italic">কোনো ব্যালেন্স অ্যাড অনুরোধ নেই।</p>` : "";
    Object.keys(addMoneyReqs).reverse().forEach(id => {
      const req = addMoneyReqs[id];
      const isApproved = req.status === 'Approved';
      addMoneyCont.innerHTML += `
        <div class="bg-gray-900/80 p-4 rounded-2xl border border-gray-800 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 shadow-lg">
          <div class="text-xs space-y-1">
            <p class="font-black text-green-400 text-sm">Request Amount: ৳${req.amount} <span class="text-gray-400 text-xs">(${req.method})</span></p>
            <p>User: <span class="font-semibold text-blue-300">${req.userEmail}</span></p>
            <p>TrxID: <span class="bg-black/60 px-2 py-0.5 rounded-md border border-gray-800 text-green-400 font-mono select-all uppercase">${req.trx}</span></p>
            <p class="text-[10px] text-gray-400">${req.time || ''}</p>
            <p class="font-bold ${req.status==='Approved'?'text-green-400':req.status==='Rejected'?'text-red-400':'text-amber-400'}">Status: ${req.status}</p>
          </div>
          <div class="flex flex-wrap gap-2 w-full sm:w-auto">
            <button onclick="approveCustomBalance('${id}', '${req.userId}', ${Number(req.amount)})" ${isApproved ? 'disabled class="bg-gray-700 text-gray-400 text-[11px] px-3.5 py-2 rounded-xl font-bold cursor-not-allowed"' : 'class="bg-green-600 hover:bg-green-500 text-white text-[11px] px-3.5 py-2 rounded-xl font-bold"'}>${isApproved ? 'Approved' : 'Approve (৳' + req.amount + ')'}</button>
            <button onclick="setCustomAmountPrompt('${id}', '${req.userId}')" class="bg-blue-600 hover:bg-blue-500 text-white text-[11px] px-3.5 py-2 rounded-xl font-bold">Add Custom</button>
            <button onclick="rejectAddMoneyReq('${id}')" class="bg-red-600 hover:bg-red-500 text-white text-[11px] px-3 py-2 rounded-xl font-bold">Reject</button>
            <button onclick="deleteAddMoneyReq('${id}')" class="bg-gray-800 hover:bg-gray-700 text-white text-[11px] px-3 py-2 rounded-xl">Delete</button>
          </div>
        </div>`;
    });

    const users = data.users || {};
    const usersListCont = document.getElementById('adm-users-list');
    usersListCont.innerHTML = "";
    Object.keys(users).forEach(uid => {
      const u = users[uid];
      usersListCont.innerHTML += `
        <div class="bg-gray-900/60 p-3 rounded-xl border border-gray-800 flex justify-between items-center text-xs">
          <div>
            <p class="font-bold text-gray-200">${u.email || 'User: ' + uid}</p>
            <p class="text-[10px] text-green-400 font-bold">Current Balance: ৳${u.balance || 0}</p>
          </div>
          <div class="flex gap-1.5">
            <button onclick="promptUserBalanceChange('${uid}', ${Number(u.balance || 0)})" class="bg-blue-600 hover:bg-blue-500 px-2.5 py-1 rounded-lg text-[10px] font-bold">Change</button>
            <button onclick="resetUserBalanceToZero('${uid}')" class="bg-red-600 hover:bg-red-500 px-2.5 py-1 rounded-lg text-[10px] font-bold">Make 0</button>
          </div>
        </div>`;
    });

    const orders = data.orders || {};
    const currentOrdersCount = Object.keys(orders).length;
    if (orderCountCache !== 0 && currentOrdersCount > orderCountCache) {
      let sound = document.getElementById('notif-sound');
      if (sound) { sound.currentTime = 0; sound.play().catch(() => {}); }
    }
    orderCountCache = currentOrdersCount;

    const admOrd = document.getElementById('adm-orders');
    admOrd.innerHTML = "";
    Object.keys(orders).reverse().forEach(id => {
      const o = orders[id];
      const verifiedBadge = o.paymentVerified ? '<span class="bg-green-900/60 text-green-300 px-2 py-0.5 rounded text-[10px]">Verified</span>' : '<span class="bg-amber-900/60 text-amber-300 px-2 py-0.5 rounded text-[10px]">Unverified</span>';
      admOrd.innerHTML += `
        <div class="bg-gray-900/80 p-4 rounded-2xl border border-gray-800 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 shadow-lg">
          <div class="text-xs space-y-1">
            <p class="font-black text-pipo text-sm">${o.item} <span class="text-gray-400 text-xs">(${o.method})</span> ${verifiedBadge}</p>
            <p>UID: <span class="font-bold text-yellow-400 select-all">${o.pid}</span> | Price: ৳${o.price}</p>
            <p>TrxID: <span class="bg-black/60 px-2 py-0.5 rounded-md border border-gray-800 text-green-400 font-mono select-all uppercase">${o.trx}</span> | Bot: <span class="text-blue-300">${o.botStatus || 'Waiting'}</span></p>
            <p class="text-[10px] text-gray-400">${o.userEmail} | ${o.time || ''}</p>
            <p class="font-bold ${o.status==='Approved'?'text-green-400':o.status==='Rejected'?'text-red-400':'text-amber-400'}">Status: ${o.status} ${o.refunded ? '(Refunded)' : ''}</p>
          </div>
          <div class="flex gap-2">
            <button onclick="updateStatus('${id}', 'Approved')" class="bg-green-600 hover:bg-green-500 text-white text-[11px] px-3.5 py-2 rounded-xl font-bold">Approve</button>
            <button onclick="rejectOrderWithRefund('${id}')" class="bg-red-600 hover:bg-red-500 text-white text-[11px] px-3.5 py-2 rounded-xl font-bold">Reject & Refund</button>
            <button onclick="deleteOrder('${id}')" class="bg-gray-800 hover:bg-gray-700 text-white text-[11px] px-3.5 py-2 rounded-xl">Delete</button>
          </div>
        </div>`;
    });
  });
}

function toggleServer(status) {
  db.ref('settings/isOnline').set(status).then(() => alert(status ? "সার্ভার ONLINE করা হয়েছে!" : "সার্ভার OFFLINE করা হয়েছে!"));
}

function saveSettings() {
  db.ref().update({
    'settings/notice': document.getElementById('adm-notice').value,
    'settings/bkash': document.getElementById('adm-bkash').value,
    'settings/nagad': document.getElementById('adm-nagad').value,
    'settings/rocket': document.getElementById('adm-rocket').value
  }).then(() => alert("সেটিংস আপডেট হয়েছে!"));
}

function addGame() {
  const name = document.getElementById('adm-gname').value.trim();
  const img = document.getElementById('adm-gimg').value.trim();
  if (!name || !img) return alert("গেমের নাম ও লিঙ্ক দিন!");
  db.ref('games').push({ name, img }).then(() => {
    alert("গেম যুক্ত হয়েছে!");
    document.getElementById('adm-gname').value = "";
    document.getElementById('adm-gimg').value = "";
  });
}

function deleteGame(id) { if (confirm("রিমুভ করবেন?")) db.ref('games/' + id).remove(); }

function updateBannerConfig() {
  db.ref().update({
    'settings/bannerUrl': document.getElementById('adm-burl').value.trim(),
    'settings/tgUsername': document.getElementById('adm-tg').value.trim(),
    'settings/waNumber': document.getElementById('adm-wa').value.trim()
  }).then(() => alert("ব্যানার ও সোশ্যাল আপডেট হয়েছে!"));
}

function addItem() {
  const category = document.getElementById('adm-icategory').value;
  const name = document.getElementById('adm-iname').value.trim();
  const price = Number(document.getElementById('adm-iprice').value);
  if (!category || !name || !price) return alert("সব পূরণ করুন!");
  db.ref('items').push({ category, name, price }).then(() => {
    alert("প্যাকেজ যুক্ত হয়েছে!");
    document.getElementById('adm-iname').value = "";
    document.getElementById('adm-iprice').value = "";
  });
}

function deleteItem(id) { if (confirm("রিমুভ করবেন?")) db.ref('items/' + id).remove(); }
function updateStatus(id, status) { db.ref('orders/' + id + '/status').set(status); }
function deleteOrder(id) { if (confirm("মুছে ফেলতে চান?")) db.ref('orders/' + id).remove(); }

async function rejectOrderWithRefund(orderId) {
  if (!confirm("অর্ডার রিজেক্ট করবেন? ওয়ালেট পেমেন্ট হলে টাকা অটো রিফান্ড হবে।")) return;
  const snap = await db.ref(`orders/${orderId}`).once('value');
  const order = snap.val();
  if (!order) return;

  if (order.method === 'Wallet Balance' && !order.refunded) {
    await db.ref(`users/${order.userId}/balance`).transaction((cur) => Number(cur || 0) + Number(order.price || 0));
    await db.ref(`orders/${orderId}`).update({ status: 'Rejected', refunded: true, botStatus: 'Cancelled' });
    alert(`অর্ডার রিজেক্ট হয়েছে এবং ৳${order.price} ইউজারের ওয়ালেটে রিফান্ড করা হয়েছে!`);
  } else {
    await db.ref(`orders/${orderId}`).update({ status: 'Rejected', botStatus: 'Cancelled' });
    alert("অর্ডার রিজেক্ট করা হয়েছে।");
  }
}

function approveCustomBalance(reqId, userId, amount) {
  db.ref(`addMoneyRequests/${reqId}/status`).once('value').then((snap) => {
    if (snap.val() === 'Approved') return alert("ইতিমধ্যে এপ্রুভ করা হয়েছে!");
    db.ref(`users/${userId}/balance`).transaction((current) => Number(current || 0) + Number(amount), (err, committed) => {
      if (committed) {
        db.ref(`addMoneyRequests/${reqId}/status`).set('Approved');
        alert(`৳${amount} সফলভাবে যোগ করা হয়েছে!`);
      }
    });
  });
}

function setCustomAmountPrompt(reqId, userId) {
  const addAmt = prompt("আগের ব্যালেন্সের সাথে কত টাকা যোগ করতে চান?", "0");
  if (addAmt === null || addAmt.trim() === "") return;
  const num = Number(addAmt);
  if (isNaN(num) || num <= 0) return alert("সঠিক সংখ্যা দিন!");
  db.ref(`users/${userId}/balance`).transaction((current) => Number(current || 0) + num, (err, committed) => {
    if (committed) {
      db.ref(`addMoneyRequests/${reqId}/status`).set('Approved');
      alert(`আগের ব্যালেন্সের সাথে ৳${num} যোগ করা হয়েছে!`);
    }
  });
}

function rejectAddMoneyReq(reqId) {
  if (confirm("এই Add Money অনুরোধ রিজেক্ট করবেন?")) {
    db.ref(`addMoneyRequests/${reqId}/status`).set('Rejected');
  }
}

function resetUserBalanceToZero(userId) {
  if (confirm("ব্যালেন্স শূন্য (0) করবেন?")) db.ref(`users/${userId}/balance`).set(0).then(() => alert("ব্যালেন্স ৳0 করা হয়েছে!"));
}

function promptUserBalanceChange(userId, currentBal) {
  const newBal = prompt("নতুন ব্যালেন্স কত করতে চান?", currentBal);
  if (newBal !== null && newBal !== "") db.ref(`users/${userId}/balance`).set(Number(newBal)).then(() => alert("আপডেট হয়েছে!"));
}

function deleteAddMoneyReq(id) {
  if (confirm("মুছে ফেলতে চান?")) db.ref('addMoneyRequests/' + id).remove();
}
</script>
</body>
</html>
