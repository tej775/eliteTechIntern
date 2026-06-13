const BACKEND_URL = "http://localhost:5000/api/analytics";
let currentTabId = null;
let currentDomain = null;
let startTime = Date.now();

console.log("🚀 FocusFlow Background Worker Initialized & Running!");

// Helper to extract domain name
function getDomain(url) {
  try {
    if (!url || url.startsWith('chrome://') || url.startsWith('chrome-extension://')) {
      return null; // Don't track internal browser management pages
    }
    const parsed = new URL(url);
    return parsed.hostname.replace('www.', '');
  } catch (e) {
    return null;
  }
}

// Generate an anonymous fallback User ID if none exists
async function getUserId() {
  let data = await chrome.storage.local.get(['userId']);
  if (!data.userId) {
    const newId = 'user_' + Math.random().toString(36).substr(2, 9);
    await chrome.storage.local.set({ userId: newId });
    console.log(`👤 New User Session Generated: ${newId}`);
    return newId;
  }
  return data.userId;
}

// Log time spent on the old domain and switch to new one
async function handleTabChange(activeInfo) {
  try {
    const tab = await chrome.tabs.get(activeInfo.tabId);
    if (!tab || !tab.url) return;

    const domain = getDomain(tab.url);
    if (!domain) return;

    console.log(`🎯 Tab Focus Shifted to Domain: ${domain}`);

    // Check if the domain is blocked
    const { blockedSites } = await chrome.storage.local.get(['blockedSites']);
    if (blockedSites && blockedSites.includes(domain)) {
      console.log(`🚫 Distraction Blocked: ${domain}. Redirecting user to Focus Hub...`);
      chrome.tabs.update(activeInfo.tabId, { url: chrome.runtime.getURL("options.html?blocked=true") });
      return;
    }

    const now = Date.now();
    // If we were tracking an alternative domain previously, save its elapsed time accumulation
    if (currentDomain && currentDomain !== domain) {
      const elapsedSeconds = Math.round((now - startTime) / 1000);
      if (elapsedSeconds > 0) {
        console.log(`⏱️ Logging: ${elapsedSeconds}s spent on [${currentDomain}]`);
        await saveTimeLog(currentDomain, elapsedSeconds);
      }
    }

    currentDomain = domain;
    currentTabId = activeInfo.tabId;
    startTime = now;
  } catch (error) {
    console.error("🚨 Error updating tab tracking matrix:", error);
  }
}

async function saveTimeLog(domain, seconds) {
  const date = new Date().toISOString().split('T')[0];
  const { localLogs } = await chrome.storage.local.get(['localLogs']);
  const logs = localLogs || {};

  if (!logs[date]) logs[date] = {};
  logs[date][domain] = (logs[date][domain] || 0) + seconds;

  await chrome.storage.local.set({ localLogs: logs });
  console.log(`💾 Aggregated into memory: ${domain} (+${seconds}s)`);
}

// Listeners for active tab switching or updates
chrome.tabs.onActivated.addListener(handleTabChange);
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete' && tab.active) {
    handleTabChange({ tabId });
  }
});

// Periodic background sync using Chrome Alarms API (Every 1 minute)
chrome.alarms.create("syncData", { periodInMinutes: 1 });
console.log("⏰ Pipeline Sync Cron Alarm registered for 1-minute intervals.");

chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name === "syncData") {
    console.log("⏳ Processing background sync pipeline... Reading staging logs.");
    
    // Track final trailing active seconds before sync flush execution
    if (currentDomain) {
      const extraSeconds = Math.round((Date.now() - startTime) / 1000);
      if (extraSeconds > 0) {
        await saveTimeLog(currentDomain, extraSeconds);
        startTime = Date.now(); // Reset baseline ticker metrics
      }
    }

    const userId = await getUserId();
    const { localLogs, blockedSites } = await chrome.storage.local.get(['localLogs', 'blockedSites']);
    
    if (!localLogs || Object.keys(localLogs).length === 0) {
      console.log("🤷 Staging logs empty. Skipping data transmission sync cycle.");
      return;
    }

    // Format logs array for database schema compatibility matches
    const formattedLogs = [];
    for (const date in localLogs) {
      for (const domain in localLogs[date]) {
        formattedLogs.push({ domain, date, duration: localLogs[date][domain] });
      }
    }

    console.log(`📡 Transmitting storage payloads to API endpoint for User: ${userId}`, formattedLogs);

    try {
      const response = await fetch(`${BACKEND_URL}/sync`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, blockedSites: blockedSites || [], timeLogs: formattedLogs })
      });
      
      const resData = await response.json();
      
      if (response.ok) {
        // Clear local logs if synced successfully to avoid duplication metrics
        await chrome.storage.local.set({ localLogs: {} });
        console.log("✅ Pipeline synchronization transaction verified by database instance.");
      } else {
        console.warn(`❌ Server processing fault code [${response.status}]:`, resData.error || response.statusText);
      }
    } catch (err) {
      console.error("🚨 Cloud synchronization gateway unreachable. Retaining local logs until alternative sync block.", err.message);
    }
  }
});