// Background script for Intentional Internet extension

// Helper to get local date string YYYY-MM-DD
function getLocalDateString() {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// Default state structures
const DEFAULT_SETTINGS = {
  enabled: true,
  bypassUntil: 0,
  customBlockList: [],
  customAllowList: [],
  schedules: [],
  platforms: {
    youtube: {
      enabled: true,
      hideSubscriptions: false,
      customMessage: "You came here for a specific video. Use Search."
    },
    instagram: {
      enabled: true,
      customMessage: "Instagram is being used as a communication tool, not an entertainment platform."
    },
    twitter: {
      enabled: true,
      customMessage: "X is being used as a publishing tool, not a consumption platform."
    }
  }
};

const DEFAULT_STATS = {
  blockedCounts: {
    youtube: 0,
    instagram: 0,
    twitter: 0,
    custom: 0
  },
  timeSavedMinutes: 0,
  focusStreak: 0,
  lastActiveDate: "",
  dailyStats: {}
};

// Initialize on installation
chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.local.get(['settings', 'stats'], (result) => {
    const updates = {};
    if (!result.settings) {
      updates.settings = DEFAULT_SETTINGS;
    } else {
      // Merge in case of updates
      updates.settings = { ...DEFAULT_SETTINGS, ...result.settings };
      updates.settings.platforms = { ...DEFAULT_SETTINGS.platforms, ...result.settings.platforms };
    }
    
    if (!result.stats) {
      updates.stats = {
        ...DEFAULT_STATS,
        lastActiveDate: getLocalDateString(),
        focusStreak: 1
      };
    }
    
    if (Object.keys(updates).length > 0) {
      chrome.storage.local.set(updates, () => {
        console.log("Intentional Internet extension initialized.");
      });
    }
  });
});

// Alarm listener for bypass duration
chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === "clearBypass") {
    chrome.storage.local.get('settings', (result) => {
      if (result.settings) {
        const settings = result.settings;
        settings.bypassUntil = 0;
        chrome.storage.local.set({ settings }, () => {
          console.log("Bypass mode expired. Intentional blocking resumed.");
        });
      }
    });
  }
});

// Schedules feature removed

// Check and update focus streak
function updateStreak(stats) {
  const today = getLocalDateString();
  const lastActive = stats.lastActiveDate;
  
  if (lastActive === today) {
    return stats; // Already updated today
  }
  
  // Calculate difference in days
  if (lastActive) {
    const lastDate = new Date(lastActive);
    const currentDate = new Date(today);
    const diffTime = Math.abs(currentDate - lastDate);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays === 1) {
      stats.focusStreak += 1;
    } else if (diffDays > 1) {
      stats.focusStreak = 1; // Streak broken, restart
    }
  } else {
    stats.focusStreak = 1;
  }
  
  stats.lastActiveDate = today;
  return stats;
}

// Handle runtime messages
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === "blockDetected") {
    const platform = message.platform; // 'youtube', 'instagram', 'twitter', 'custom'
    const blockCount = message.count || 1;
    
    chrome.storage.local.get(['settings', 'stats'], (result) => {
      let stats = result.stats || { ...DEFAULT_STATS };
      const settings = result.settings || { ...DEFAULT_SETTINGS };
      
      // Update streak
      stats = updateStreak(stats);
      
      // Update counts
      if (!stats.blockedCounts) stats.blockedCounts = { youtube: 0, instagram: 0, twitter: 0, custom: 0 };
      stats.blockedCounts[platform] = (stats.blockedCounts[platform] || 0) + blockCount;
      
      // Assume blocking a recommendation feed saves ~1.5 minutes of mindless scrolling
      const timeSavedIncrement = blockCount * 1.5;
      stats.timeSavedMinutes = (stats.timeSavedMinutes || 0) + timeSavedIncrement;
      
      // Update daily stats
      const today = getLocalDateString();
      if (!stats.dailyStats) stats.dailyStats = {};
      if (!stats.dailyStats[today]) {
        stats.dailyStats[today] = { youtube: 0, instagram: 0, twitter: 0, custom: 0, timeSaved: 0 };
      }
      stats.dailyStats[today][platform] = (stats.dailyStats[today][platform] || 0) + blockCount;
      stats.dailyStats[today].timeSaved = (stats.dailyStats[today].timeSaved || 0) + timeSavedIncrement;
      
      chrome.storage.local.set({ stats }, () => {
        sendResponse({ success: true, newStats: stats });
      });
    });
    return true; // Keep message channel open for async response
  }
  
  if (message.type === "saveXUsername") {
    const username = message.username;
    if (username) {
      chrome.storage.local.set({ cachedUsernameX: username }, () => {
        console.log("Saved Twitter/X username:", username);
        sendResponse({ success: true });
      });
    } else {
      sendResponse({ success: false });
    }
    return true;
  }

  if (message.type === "setBypassTimer") {
    const durationMs = message.durationMs;
    const until = Date.now() + durationMs;
    
    chrome.storage.local.get('settings', (result) => {
      const settings = result.settings || { ...DEFAULT_SETTINGS };
      settings.bypassUntil = until;
      
      // Set alarms to clear it
      chrome.alarms.create("clearBypass", { when: until });
      
      chrome.storage.local.set({ settings }, () => {
        sendResponse({ success: true, bypassUntil: until });
      });
    });
    return true;
  }
  
  if (message.type === "cancelBypass") {
    chrome.alarms.clear("clearBypass", () => {
      chrome.storage.local.get('settings', (result) => {
        const settings = result.settings || { ...DEFAULT_SETTINGS };
        settings.bypassUntil = 0;
        chrome.storage.local.set({ settings }, () => {
          sendResponse({ success: true });
        });
      });
    });
    return true;
  }
  
  if (message.type === "checkBlockState") {
    // Content script checks if blocking is active
    chrome.storage.local.get('settings', (result) => {
      const settings = result.settings || { ...DEFAULT_SETTINGS };
      const isGlobalEnabled = settings.enabled;
      const isBypassed = settings.bypassUntil > Date.now();
      
      // Determine if block is active
      // Blocking is active if globalEnabled is true AND we are not bypassed.
      const isBlocking = isGlobalEnabled && !isBypassed;
      
      sendResponse({
        isBlocking: isBlocking,
        settings: settings,
        scheduleActive: false,
        isBypassed: isBypassed
      });
    });
    return true;
  }
});

// Monitor navigation changes to block custom blocked websites
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.url) {
    chrome.storage.local.get('settings', (result) => {
      const settings = result.settings || DEFAULT_SETTINGS;
      const isGlobalEnabled = settings.enabled;
      const isBypassed = settings.bypassUntil > Date.now();
      const isBlocking = isGlobalEnabled && !isBypassed;
      
      if (isBlocking) {
        try {
          const urlStr = changeInfo.url;
          // Ignore non-http/https protocols (like chrome:// or chrome-extension://)
          if (!urlStr.startsWith('http://') && !urlStr.startsWith('https://')) {
            return;
          }
          
          const url = new URL(urlStr);
          
          // Check Allow List first
          const isAllowed = (settings.customAllowList || []).some(allow => {
            if (!allow) return false;
            const cleanAllow = allow.trim().toLowerCase();
            if (!cleanAllow) return false;
            return url.href.toLowerCase().includes(cleanAllow) || url.hostname.toLowerCase().includes(cleanAllow);
          });
          
          if (isAllowed) return;
          
          // Check Block List
          const isBlocked = (settings.customBlockList || []).some(block => {
            if (!block) return false;
            const cleanBlock = block.trim().toLowerCase();
            if (!cleanBlock) return false;
            return url.href.toLowerCase().includes(cleanBlock) || url.hostname.toLowerCase().includes(cleanBlock);
          });
          
          if (isBlocked) {
            chrome.tabs.update(tabId, {
              url: chrome.runtime.getURL("content/blocked.html?url=" + encodeURIComponent(urlStr))
            });
          }
        } catch (e) {
          console.error("Error evaluating custom block list:", e);
        }
      }
    });
  }
});

