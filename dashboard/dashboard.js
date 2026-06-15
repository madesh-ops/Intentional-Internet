// Settings & Analytics Dashboard for Intentional Internet

// Local testing mock for chrome extension APIs
if (typeof chrome === 'undefined' || !chrome.runtime || !chrome.runtime.sendMessage) {
  const mockSettings = {
    enabled: true,
    platforms: {
      youtube: { enabled: true, hideSubscriptions: false, customMessage: "You came here for a specific video. Use Search." },
      instagram: { enabled: true, customMessage: "Instagram is being used as a communication tool." },
      twitter: { enabled: true, customMessage: "X is being used as a publishing tool." }
    },
    schedules: [],
    customBlockList: ["reddit.com", "facebook.com"],
    customAllowList: []
  };

  const mockStats = {
    focusStreak: 3,
    timeSavedMinutes: 45,
    blockedCounts: { youtube: 12, instagram: 8, twitter: 4, custom: 3 },
    dailyStats: {
      "2026-06-15": { youtube: 3, instagram: 2, twitter: 1, custom: 0, timeSaved: 9 },
      "2026-06-14": { youtube: 4, instagram: 3, twitter: 2, custom: 1, timeSaved: 15 },
      "2026-06-13": { youtube: 5, instagram: 3, twitter: 1, custom: 2, timeSaved: 18 }
    }
  };

  window.chrome = {
    runtime: {
      sendMessage: function(msg, callback) {
        if (msg.type === "checkBlockState") {
          setTimeout(() => callback({
            isBlocking: true,
            settings: mockSettings,
            scheduleActive: true,
            isBypassed: false
          }), 0);
        }
      },
      lastError: null,
      onMessage: { addListener: () => {} }
    },
    storage: {
      local: {
        get: function(keys, callback) {
          setTimeout(() => callback({
            settings: mockSettings,
            stats: mockStats
          }), 0);
        },
        set: function(data, callback) {
          if (callback) setTimeout(callback, 0);
        }
      },
      onChanged: { addListener: () => {} }
    }
  };
}

document.addEventListener('DOMContentLoaded', () => {
  // Navigation elements
  const navItems = document.querySelectorAll('.ii-nav-item');
  const panels = document.querySelectorAll('.ii-tab-panel');
  const pageTitle = document.getElementById('ii-page-title');
  const globalStatusText = document.getElementById('ii-global-status-text');
  const globalStatusDot = document.getElementById('ii-status-dot');
  const globalStatusBadge = document.getElementById('ii-status-badge');

  // Form elements: Platform Rules
  const ytEnabled = document.getElementById('ii-rule-yt-enabled');
  const ytHideSubs = document.getElementById('ii-rule-yt-hide-subs');
  const ytMessage = document.getElementById('ii-rule-yt-message');
  const igEnabled = document.getElementById('ii-rule-ig-enabled');
  const igMessage = document.getElementById('ii-rule-ig-message');
  const twEnabled = document.getElementById('ii-rule-tw-enabled');
  const twMessage = document.getElementById('ii-rule-tw-message');
  const btnSavePlatforms = document.getElementById('ii-save-platform-settings');

  // List elements: Custom Block/Allow List
  const blockInput = document.getElementById('ii-block-input');
  const btnAddBlock = document.getElementById('ii-btn-add-block');
  const blockListTags = document.getElementById('ii-block-list-tags');
  
  const allowInput = document.getElementById('ii-allow-input');
  const btnAddAllow = document.getElementById('ii-btn-add-allow');
  const allowListTags = document.getElementById('ii-allow-list-tags');

  // Schedule elements removed

  // Backup elements
  const btnExport = document.getElementById('ii-btn-export');
  const fileInput = document.getElementById('ii-import-file');
  const btnTriggerImport = document.getElementById('ii-btn-trigger-import');
  const importFilenameLabel = document.getElementById('ii-import-filename');
  const btnImport = document.getElementById('ii-btn-import');

  let importedData = null;

  // Helper: Get YYYY-MM-DD
  function getLocalDateString(offsetDays = 0) {
    const d = new Date();
    if (offsetDays !== 0) {
      d.setDate(d.getDate() - offsetDays);
    }
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }



  // --- Core Routing ---
  navItems.forEach(item => {
    item.addEventListener('click', () => {
      const tab = item.getAttribute('data-tab');
      
      // Update sidebar nav state
      navItems.forEach(i => {
        i.classList.remove('bg-primary-container', 'text-on-primary-container', 'font-bold');
        i.classList.add('text-on-primary-fixed-variant', 'hover:text-on-primary', 'hover:bg-primary-container/50');
      });
      
      item.classList.add('bg-primary-container', 'text-on-primary-container', 'font-bold');
      item.classList.remove('text-on-primary-fixed-variant', 'hover:text-on-primary', 'hover:bg-primary-container/50');
      
      // Update panel visibility
      panels.forEach(p => {
        p.classList.add('hidden');
        p.classList.remove('active');
      });
      const activePanel = document.getElementById(`ii-tab-${tab}`);
      if (activePanel) {
        activePanel.classList.remove('hidden');
        activePanel.classList.add('active');
      }
      
      // Update top-bar title
      pageTitle.textContent = item.querySelector('span').textContent;

      // Trigger redraws if necessary
      if (tab === 'analytics') {
        loadAnalytics();
      } else if (tab === 'platforms') {
        loadPlatformRules();
      } else if (tab === 'custom-rules') {
        loadLists();
      }
    });
  });



  // Header icons link shortcuts
  const btnHeaderSettings = document.getElementById('ii-header-settings');
  const btnHeaderAccount = document.getElementById('ii-header-account');
  if (btnHeaderSettings) {
    btnHeaderSettings.addEventListener('click', () => {
      const target = document.querySelector('[data-tab="platforms"]');
      if (target) target.click();
    });
  }
  if (btnHeaderAccount) {
    btnHeaderAccount.addEventListener('click', () => {
      const target = document.querySelector('[data-tab="backup"]');
      if (target) target.click();
    });
  }

  // --- Load Global Status ---
  function updateGlobalStatusText() {
    chrome.runtime.sendMessage({ type: "checkBlockState" }, (status) => {
      if (chrome.runtime.lastError || !status) return;
      const { settings, scheduleActive, isBypassed } = status;
      
      // Reset classes
      globalStatusBadge.className = "flex items-center gap-sm px-md py-xs rounded-full";
      globalStatusDot.className = "w-2 h-2 rounded-full animate-pulse";
      globalStatusText.className = "font-label-sm text-label-sm font-bold";

      if (isBypassed) {
        globalStatusText.textContent = "Focus Paused";
        globalStatusBadge.classList.add('bg-error-container/10');
        globalStatusDot.classList.add('bg-error');
        globalStatusText.classList.add('text-error');
      } else if (settings.enabled) {
        globalStatusText.textContent = "Focus Active";
        globalStatusBadge.classList.add('bg-primary/5');
        globalStatusDot.classList.add('bg-primary');
        globalStatusText.classList.add('text-primary');
      } else {
        globalStatusText.textContent = "Focus Inactive";
        globalStatusBadge.classList.add('bg-surface-container');
        globalStatusDot.classList.add('bg-secondary');
        globalStatusText.classList.add('text-secondary');
      }
    });
  }

  // --- TAB 1: Analytics Dashboard ---
  function loadAnalytics() {
    chrome.storage.local.get(['stats', 'settings'], (result) => {
      const stats = result.stats || {};
      const settings = result.settings || {};
      
      const today = getLocalDateString();
      const dailyToday = stats.dailyStats?.[today] || { youtube: 0, instagram: 0, twitter: 0, custom: 0, timeSaved: 0 };
      
      // 1. Streak count
      const streakCountEl = document.getElementById('ii-streak-count');
      const streakVal = stats.focusStreak || 0;
      streakCountEl.textContent = `${streakVal} Day${streakVal !== 1 ? 's' : ''}`;
      
      // Update streak insight message
      const streakMsgEl = document.getElementById('ii-streak-message');
      if (streakVal > 2) {
        streakMsgEl.textContent = "Fantastic streak! You are actively building control over your attention spans. Keep going!";
      } else {
        streakMsgEl.textContent = "You are building a healthy relationship with the internet. Keep it up!";
      }

      // 2. Metrics summary
      const todayBlocked = dailyToday.youtube + dailyToday.instagram + dailyToday.twitter + dailyToday.custom;
      const todaySaved = Math.round(dailyToday.timeSaved || 0);
      
      document.getElementById('ii-metric-time-today').textContent = todaySaved;
      document.getElementById('ii-metric-blocked-today').textContent = todayBlocked;

      // Calculate totals
      let totalBlocked = 0;
      if (stats.blockedCounts) {
        totalBlocked = Object.values(stats.blockedCounts).reduce((a, b) => a + b, 0);
      }
      const totalSaved = Math.round(stats.timeSavedMinutes || 0);
      
      document.getElementById('ii-metric-time-total').textContent = totalSaved;
      document.getElementById('ii-metric-blocked-total').textContent = totalBlocked;

      // 3. Render Stacked Bar Chart
      const chartBars = document.getElementById('ii-chart-bars');
      chartBars.innerHTML = '';
      
      const last7Days = [];
      let maxDailyCount = 10; // Default scaling cap

      // Gather stats for last 7 days (today is index 0)
      for (let i = 6; i >= 0; i--) {
        const dateStr = getLocalDateString(i);
        const dayStats = stats.dailyStats?.[dateStr] || { youtube: 0, instagram: 0, twitter: 0, custom: 0 };
        const total = dayStats.youtube + dayStats.instagram + dayStats.twitter + dayStats.custom;
        
        last7Days.push({
          dateStr: dateStr,
          stats: dayStats,
          total: total
        });
        
        if (total > maxDailyCount) {
          maxDailyCount = total;
        }
      }

      // Check if we have any intercepts in the last 7 days
      const total7DayIntercepts = last7Days.reduce((sum, day) => sum + day.total, 0);
      const chartEmptyEl = document.getElementById('ii-chart-empty');
      
      if (total7DayIntercepts === 0) {
        chartEmptyEl.classList.remove('hidden');
        chartBars.classList.add('hidden');
      } else {
        chartEmptyEl.classList.add('hidden');
        chartBars.classList.remove('hidden');
        
        // Round maxDailyCount to next multiple of 4 (so we can divide into 4 intervals cleanly)
        maxDailyCount = Math.max(4, Math.ceil(maxDailyCount / 4) * 4);

        // Update Y-Axis Scale
        document.getElementById('ii-chart-y-4').textContent = maxDailyCount;
        document.getElementById('ii-chart-y-3').textContent = Math.round(maxDailyCount * 0.75);
        document.getElementById('ii-chart-y-2').textContent = Math.round(maxDailyCount * 0.5);
        document.getElementById('ii-chart-y-1').textContent = Math.round(maxDailyCount * 0.25);
        document.getElementById('ii-chart-y-0').textContent = 0;

        // Append chart columns
        last7Days.forEach(day => {
          const col = document.createElement('div');
          col.className = 'flex flex-col items-center justify-end h-full w-8';
          
          const stackedBar = document.createElement('div');
          stackedBar.className = 'w-4 h-full flex flex-col justify-end rounded-t bg-surface-container overflow-hidden transition-all duration-500';
          
          // Percent calculations
          const getPct = (val) => maxDailyCount > 0 ? (val / maxDailyCount) * 100 : 0;
          
          const ytHeight = getPct(day.stats.youtube);
          const igHeight = getPct(day.stats.instagram);
          const twHeight = getPct(day.stats.twitter);
          const cuHeight = getPct(day.stats.custom);
          
          stackedBar.innerHTML = `
            <div class="chart-bar w-full" style="height: 0%; background-color: #2d4a53;" data-height="${cuHeight}%" title="Custom Blocked: ${day.stats.custom}"></div>
            <div class="chart-bar w-full" style="height: 0%; background-color: #505f76;" data-height="${twHeight}%" title="Twitter: ${day.stats.twitter}"></div>
            <div class="chart-bar w-full" style="height: 0%; background-color: #5d3f29;" data-height="${igHeight}%" title="Instagram: ${day.stats.instagram}"></div>
            <div class="chart-bar w-full" style="height: 0%; background-color: #ba1a1a;" data-height="${ytHeight}%" title="YouTube: ${day.stats.youtube}"></div>
          `;
          
          col.appendChild(stackedBar);
          chartBars.appendChild(col);
        });

        // Simple animation: set segment heights on next tick
        setTimeout(() => {
          document.querySelectorAll('.chart-bar').forEach(seg => {
            const targetHeight = seg.getAttribute('data-height');
            seg.style.height = targetHeight;
          });
        }, 50);
      }

      // 4. Render X-Axis labels dynamically
      const xAxis = document.getElementById('ii-chart-x-axis');
      xAxis.innerHTML = '';
      const daysOfWeek = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const labelText = (i === 0) ? 'Today' : daysOfWeek[d.getDay()];
        const span = document.createElement('span');
        span.className = `font-label-sm text-label-sm text-on-surface-variant ${i === 0 ? 'font-bold text-primary' : ''}`;
        span.textContent = labelText;
        xAxis.appendChild(span);
      }


    });
  }

  // --- TAB 2: Platform Rules ---
  function loadPlatformRules() {
    chrome.storage.local.get('settings', (result) => {
      const settings = result.settings || {};
      if (!settings.platforms) return;
      
      // YouTube
      ytEnabled.checked = settings.platforms.youtube.enabled;
      ytHideSubs.checked = settings.platforms.youtube.hideSubscriptions;
      ytMessage.value = settings.platforms.youtube.customMessage || "";
      
      // Instagram
      igEnabled.checked = settings.platforms.instagram.enabled;
      igMessage.value = settings.platforms.instagram.customMessage || "";
      
      // Twitter
      twEnabled.checked = settings.platforms.twitter.enabled;
      twMessage.value = settings.platforms.twitter.customMessage || "";
    });
  }

  btnSavePlatforms.addEventListener('click', () => {
    chrome.storage.local.get('settings', (result) => {
      const settings = result.settings || {};
      if (!settings.platforms) settings.platforms = {};
      
      // Update structures
      settings.platforms.youtube = {
        enabled: ytEnabled.checked,
        hideSubscriptions: ytHideSubs.checked,
        customMessage: ytMessage.value.trim() || "You came here for a specific video. Use Search."
      };
      
      settings.platforms.instagram = {
        enabled: igEnabled.checked,
        customMessage: igMessage.value.trim() || "Instagram is being used as a communication tool, not an entertainment platform."
      };
      
      settings.platforms.twitter = {
        enabled: twEnabled.checked,
        customMessage: twMessage.value.trim() || "X is being used as a publishing tool, not a consumption platform."
      };

      chrome.storage.local.set({ settings }, () => {
        // Visual indicator on save button
        const originalText = btnSavePlatforms.textContent;
        btnSavePlatforms.textContent = "Saved Configurations!";
        btnSavePlatforms.style.backgroundColor = "#10b981";
        btnSavePlatforms.style.color = "#ffffff";
        
        setTimeout(() => {
          btnSavePlatforms.textContent = originalText;
          btnSavePlatforms.style.backgroundColor = "";
          btnSavePlatforms.style.color = "";
        }, 1500);
        
        updateGlobalStatusText();
      });
    });
  });

  // --- TAB 3: Custom Block/Allow Lists ---
  function loadLists() {
    chrome.storage.local.get('settings', (result) => {
      const settings = result.settings || {};
      renderListTags(settings.customBlockList || [], blockListTags, 'customBlockList');
      renderListTags(settings.customAllowList || [], allowListTags, 'customAllowList');
    });
  }

  function renderListTags(arr, container, storageKey) {
    container.innerHTML = '';
    
    if (arr.length === 0) {
      container.innerHTML = `<span style="font-size:13px; color:var(--ii-secondary); width:100%; text-align:center; padding:12px 0;">No exclusions configured</span>`;
      return;
    }
    
    arr.forEach(val => {
      const tag = document.createElement('div');
      tag.className = 'inline-flex items-center gap-sm bg-primary/5 border border-outline-variant px-3 py-1 rounded-full text-sm text-secondary hover:border-primary transition-colors';
      tag.innerHTML = `
        <span class="font-medium">${escapeHtml(val)}</span>
        <button class="text-on-surface-variant/60 hover:text-error font-bold focus:outline-none cursor-pointer" data-val="${val}">&times;</button>
      `;
      
      tag.querySelector('button').addEventListener('click', () => {
        removeListItem(storageKey, val);
      });
      
      container.appendChild(tag);
    });
  }

  function removeListItem(storageKey, val) {
    chrome.storage.local.get('settings', (result) => {
      const settings = result.settings || {};
      const arr = settings[storageKey] || [];
      const updated = arr.filter(item => item !== val);
      settings[storageKey] = updated;
      
      chrome.storage.local.set({ settings }, () => {
        loadLists();
      });
    });
  }

  function addListItem(storageKey, inputEl) {
    const rawVal = inputEl.value.trim().toLowerCase();
    if (!rawVal) return;
    
    chrome.storage.local.get('settings', (result) => {
      const settings = result.settings || {};
      if (!settings[storageKey]) settings[storageKey] = [];
      
      // Avoid duplication
      if (!settings[storageKey].includes(rawVal)) {
        settings[storageKey].push(rawVal);
        chrome.storage.local.set({ settings }, () => {
          inputEl.value = '';
          loadLists();
        });
      } else {
        inputEl.value = ''; // Just clear it
      }
    });
  }

  btnAddBlock.addEventListener('click', () => addListItem('customBlockList', blockInput));
  blockInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') addListItem('customBlockList', blockInput);
  });

  btnAddAllow.addEventListener('click', () => addListItem('customAllowList', allowInput));
  allowInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') addListItem('customAllowList', allowInput);
  });



  // --- TAB 5: Backup & Import ---
  btnExport.addEventListener('click', () => {
    chrome.storage.local.get(['settings', 'stats'], (result) => {
      const backupData = {
        version: "1.0.0",
        exportedAt: new Date().toISOString(),
        settings: result.settings,
        stats: result.stats
      };
      
      const blob = new Blob([JSON.stringify(backupData, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      
      const a = document.createElement('a');
      a.href = url;
      a.download = `intentional_internet_backup_${getLocalDateString()}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    });
  });

  btnTriggerImport.addEventListener('click', () => {
    fileInput.click();
  });

  fileInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    
    importFilenameLabel.textContent = file.name;
    
    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const parsed = JSON.parse(evt.target.result);
        if (parsed && parsed.settings && parsed.stats) {
          importedData = parsed;
          btnImport.disabled = false;
        } else {
          alert("Invalid backup file format. Must contain settings and stats.");
          resetImport();
        }
      } catch (err) {
        alert("Failed to parse JSON backup file.");
        resetImport();
      }
    };
    reader.readAsText(file);
  });

  btnImport.addEventListener('click', () => {
    if (!importedData) return;
    
    if (confirm("Are you sure you want to load this backup? This will replace your current settings, custom block lists, and statistics!")) {
      chrome.storage.local.set({
        settings: importedData.settings,
        stats: importedData.stats
      }, () => {
        alert("Settings and statistics imported successfully!");
        location.reload();
      });
    }
  });

  function resetImport() {
    importedData = null;
    fileInput.value = '';
    importFilenameLabel.textContent = "No file selected";
    btnImport.disabled = true;
  }

  // Helper HTML escape
  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  // --- Initializers ---
  function initializeAll() {
    updateGlobalStatusText();
    loadAnalytics();
    
    // Sync status updates in case of changes in popup
    chrome.storage.onChanged.addListener(() => {
      updateGlobalStatusText();
    });
  }

  initializeAll();
});
