// Popup script for Intentional Internet

let bypassIntervalObj = null;

document.addEventListener('DOMContentLoaded', () => {
  // Elements
  const globalToggle = document.getElementById('ii-global-toggle');
  const toggleYoutube = document.getElementById('ii-toggle-youtube');
  const toggleInstagram = document.getElementById('ii-toggle-instagram');
  const toggleTwitter = document.getElementById('ii-toggle-twitter');
  
  const statusSection = document.querySelector('.ii-status-section');
  const statusText = document.getElementById('ii-status-text');
  const statusSubtext = document.getElementById('ii-status-subtext');
  
  const bypassActiveSection = document.getElementById('ii-bypass-active-section');
  const bypassInactiveSection = document.getElementById('ii-bypass-inactive-section');
  const bypassCountdown = document.getElementById('ii-bypass-countdown');
  const btnEndBypass = document.getElementById('ii-btn-end-bypass');
  
  const statBlocked = document.getElementById('ii-stat-blocked');
  const statSaved = document.getElementById('ii-stat-saved');
  const statStreak = document.getElementById('ii-stat-streak');
  
  const btnDashboard = document.getElementById('ii-btn-dashboard');
  const btnOpenDashboard = document.getElementById('ii-open-dashboard');

  // Helper to get local date string YYYY-MM-DD
  function getLocalDateString() {
    const d = new Date();
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  // Load state and update UI
  function loadState() {
    chrome.runtime.sendMessage({ type: "checkBlockState" }, (status) => {
      if (chrome.runtime.lastError || !status) {
        console.warn("Could not retrieve block state");
        // Fallback directly to storage
        fallbackLoad();
        return;
      }
      
      const { isBlocking, settings, isBypassed } = status;
      
      // Update UI toggles
      globalToggle.checked = settings.enabled;
      toggleYoutube.checked = settings.platforms.youtube.enabled;
      toggleInstagram.checked = settings.platforms.instagram.enabled;
      toggleTwitter.checked = settings.platforms.twitter.enabled;

      globalToggle.disabled = false;
      
      if (isBypassed) {
        statusText.textContent = "Focus Paused";
        statusText.className = "ii-status-text bypass";
        statusSubtext.textContent = "Temporary bypass running";
        statusSection.classList.add('disabled');
        
        bypassInactiveSection.style.display = 'none';
        bypassActiveSection.style.display = 'flex';
        startBypassCountdown(settings.bypassUntil);
      } else {
        stopBypassCountdown();
        bypassActiveSection.style.display = 'none';
        bypassInactiveSection.style.display = 'block';
        
        if (settings.enabled) {
          statusText.textContent = "Focus Active";
          statusText.className = "ii-status-text active";
          statusSubtext.textContent = "Blocking feeds & recommendations";
          statusSection.classList.remove('disabled');
        } else {
          statusText.textContent = "Focus Inactive";
          statusText.className = "ii-status-text inactive";
          statusSubtext.textContent = "Algorithms are unblocked";
          statusSection.classList.add('disabled');
        }
      }
      
      // Update stats
      chrome.storage.local.get('stats', (result) => {
        const stats = result.stats || {};
        const today = getLocalDateString();
        const daily = stats.dailyStats?.[today] || { youtube: 0, instagram: 0, twitter: 0, custom: 0, timeSaved: 0 };
        
        const todayBlocked = daily.youtube + daily.instagram + daily.twitter + daily.custom;
        const todaySaved = Math.round(daily.timeSaved || 0);
        
        statBlocked.textContent = todayBlocked;
        statSaved.textContent = todaySaved + "m";
        statStreak.textContent = (stats.focusStreak || 0) + "d";
      });
    });
  }
  
  function fallbackLoad() {
    chrome.storage.local.get(['settings', 'stats'], (result) => {
      const settings = result.settings || {};
      const stats = result.stats || {};
      
      globalToggle.checked = !!settings.enabled;
      toggleYoutube.checked = !!settings.platforms?.youtube?.enabled;
      toggleInstagram.checked = !!settings.platforms?.instagram?.enabled;
      toggleTwitter.checked = !!settings.platforms?.twitter?.enabled;
      
      statBlocked.textContent = "0";
      statSaved.textContent = "0m";
      statStreak.textContent = (stats.focusStreak || 0) + "d";
    });
  }

  // Bypass countdown clock
  function startBypassCountdown(endTime) {
    stopBypassCountdown();
    
    function updateClock() {
      const remainingMs = endTime - Date.now();
      if (remainingMs <= 0) {
        stopBypassCountdown();
        loadState();
        return;
      }
      
      const totalSec = Math.floor(remainingMs / 1000);
      const minutes = Math.floor(totalSec / 60);
      const seconds = totalSec % 60;
      
      bypassCountdown.textContent = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
    }
    
    updateClock();
    bypassIntervalObj = setInterval(updateClock, 1000);
  }
  
  function stopBypassCountdown() {
    if (bypassIntervalObj) {
      clearInterval(bypassIntervalObj);
      bypassIntervalObj = null;
    }
  }

  // Storage listener for updating UI in real-time
  chrome.storage.onChanged.addListener((changes) => {
    if (changes.settings || changes.stats) {
      loadState();
    }
  });

  // Toggle handlers
  globalToggle.addEventListener('change', () => {
    chrome.storage.local.get('settings', (result) => {
      const settings = result.settings || {};
      settings.enabled = globalToggle.checked;
      chrome.storage.local.set({ settings });
    });
  });

  function updatePlatformToggle(platform, isChecked) {
    chrome.storage.local.get('settings', (result) => {
      const settings = result.settings || {};
      if (settings.platforms && settings.platforms[platform]) {
        settings.platforms[platform].enabled = isChecked;
        chrome.storage.local.set({ settings });
      }
    });
  }

  toggleYoutube.addEventListener('change', () => updatePlatformToggle('youtube', toggleYoutube.checked));
  toggleInstagram.addEventListener('change', () => updatePlatformToggle('instagram', toggleInstagram.checked));
  toggleTwitter.addEventListener('change', () => updatePlatformToggle('twitter', toggleTwitter.checked));

  // Bypass activation click handler
  document.querySelectorAll('.ii-bypass-btn').forEach(button => {
    button.addEventListener('click', () => {
      const durationMs = parseInt(button.getAttribute('data-time'), 10);
      chrome.runtime.sendMessage({ type: "setBypassTimer", durationMs }, (res) => {
        if (res && res.success) {
          loadState();
        }
      });
    });
  });

  // Cancel Bypass click handler
  btnEndBypass.addEventListener('click', () => {
    chrome.runtime.sendMessage({ type: "cancelBypass" }, (res) => {
      if (res && res.success) {
        loadState();
      }
    });
  });

  // Open Options Dashboard page
  function openDashboard() {
    chrome.runtime.openOptionsPage();
  }

  btnDashboard.addEventListener('click', openDashboard);
  btnOpenDashboard.addEventListener('click', openDashboard);

  // Initialize UI
  loadState();
});
