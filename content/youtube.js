// YouTube Content Script for Intentional Internet

let currentPath = location.pathname;
let currentSearch = location.search;
let blockState = { isBlocking: false, settings: null };
let blockReportedForCurrentURL = false;

// Optimistic blocking class to prevent recommendation flash before async check completes
document.documentElement.classList.add('ii-blocking-active');

// Check the real state from the background script
function checkStatus() {
  chrome.runtime.sendMessage({ type: "checkBlockState" }, (response) => {
    if (chrome.runtime.lastError) {
      console.warn("Could not communicate with background script:", chrome.runtime.lastError);
      return;
    }
    
    if (response) {
      blockState = response;
      updateHidingClasses();
      applyFocusScreen();
    }
  });
}

// Update the CSS helper classes on the <html> element
function updateHidingClasses() {
  if (blockState.isBlocking && blockState.settings?.platforms?.youtube?.enabled) {
    document.documentElement.classList.add('ii-blocking-active');
    
    // Check if subscriptions should also be hidden
    if (blockState.settings?.platforms?.youtube?.hideSubscriptions) {
      document.documentElement.classList.add('ii-hide-subscriptions');
    } else {
      document.documentElement.classList.remove('ii-hide-subscriptions');
    }
  } else {
    document.documentElement.classList.remove('ii-blocking-active');
    document.documentElement.classList.remove('ii-hide-subscriptions');
    
    // Remove any focus screens if blocking was disabled/bypassed
    removeFocusScreen();
  }
}

// Remove the focus overlay if it exists
function removeFocusScreen() {
  const existing = document.getElementById('ii-youtube-overlay');
  if (existing) existing.remove();
}

// Helper to run code only when document.body is ready
function runWhenBodyExists(callback) {
  if (document.body) {
    callback();
  } else {
    const observer = new MutationObserver((mutations, obs) => {
      if (document.body) {
        obs.disconnect();
        callback();
      }
    });
    observer.observe(document.documentElement, { childList: true });
    
    document.addEventListener('DOMContentLoaded', () => {
      observer.disconnect();
      callback();
    }, { once: true });
  }
}

// Injects a beautiful clean focus screen
function applyFocusScreen() {
  runWhenBodyExists(() => {
    const isEnabled = blockState.settings?.platforms?.youtube?.enabled;
    if (!blockState.isBlocking || !isEnabled) {
      removeFocusScreen();
      return;
    }

    const path = location.pathname;
    
    // 1. YouTube Home Page Block
    if (path === '/' || path === '/index.html') {
      renderHomeFocusScreen();
    }
    // 2. YouTube Shorts Block
    else if (path.startsWith('/shorts/')) {
      renderShortsFocusScreen();
    }
    // 3. YouTube Subscriptions Block (if configured)
    else if (path === '/feed/subscriptions' && blockState.settings?.platforms?.youtube?.hideSubscriptions) {
      renderSubscriptionsFocusScreen();
    }
    // 4. Watch Page (Remove sidebars, no fullscreen blocking)
    else if (path === '/watch') {
      removeFocusScreen();
      reportBlockCount("youtube");
    }
    // 5. Allowed page (Search results, playlist, history, library, subscriptions if allowed)
    else {
      removeFocusScreen();
    }
  });
}

// Report a blocked recommendation to background
function reportBlockCount(platform) {
  const currentFullUrl = location.pathname + location.search;
  if (blockReportedForCurrentURL) return;
  
  blockReportedForCurrentURL = true;
  chrome.runtime.sendMessage({
    type: "blockDetected",
    platform: platform,
    count: 1
  }, (res) => {
    if (chrome.runtime.lastError) {
      console.log("Error sending block event:", chrome.runtime.lastError.message);
    }
  });
}

// Renders the minimalist homepage search focus screen
function renderHomeFocusScreen() {
  // Check if already rendered
  if (document.getElementById('ii-youtube-overlay')) {
    return;
  }

  reportBlockCount("youtube");

  const customMessage = blockState.settings?.platforms?.youtube?.customMessage || "You came here for a specific video. Use Search.";

  const overlay = document.createElement('div');
  overlay.id = 'ii-youtube-overlay';
  overlay.className = 'ii-focus-overlay';

  overlay.innerHTML = `
    <header class="ii-header">
      <div class="ii-brand-group">
        <svg class="ii-icon ii-brand-icon-target" viewBox="0 0 24 24" style="fill:none; stroke:currentColor; stroke-width:2;"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg>
        <span class="ii-brand-text">Intentional Internet</span>
      </div>
    </header>
    
    <main class="ii-main">
      <div class="ii-content-container">
        <div class="ii-hero-messaging">
          <div class="ii-hero-icon-container">
            <svg class="ii-icon ii-hero-icon-target" viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="12" r="10" opacity="0.15"/><circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="4"/></svg>
          </div>
          <h1 class="ii-hero-title">Intentional Internet</h1>
          <p class="ii-hero-tagline">YouTube Focus Mode</p>
          <p class="ii-hero-message">${customMessage}</p>
        </div>
        
        <form id="ii-search-form" class="ii-search-container">
          <div class="ii-search-icon-wrapper">
            <svg class="ii-icon" viewBox="0 0 24 24" style="width: 20px; height: 20px;"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
          </div>
          <input type="text" id="ii-search-input" class="ii-search-input-field" placeholder="Search YouTube..." autocomplete="off" autofocus />
          <button type="submit" class="ii-search-submit-btn">Search</button>
        </form>
        
        <div class="ii-quick-nav">
          <a href="/feed/library" class="ii-quick-nav-link">
            <svg class="ii-icon ii-quick-nav-icon" viewBox="0 0 24 24"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>
            <span class="ii-quick-nav-text">Library</span>
          </a>
          <a href="/feed/subscriptions" class="ii-quick-nav-link ii-sub-btn">
            <svg class="ii-icon ii-quick-nav-icon" viewBox="0 0 24 24"><rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 9h20"/><path d="M5 2h14"/><path d="m10 12 5 3-5 3v-6Z"/></svg>
            <span class="ii-quick-nav-text">Subscriptions</span>
          </a>
          <a href="/playlist?list=WL" class="ii-quick-nav-link">
            <svg class="ii-icon ii-quick-nav-icon" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
            <span class="ii-quick-nav-text">Watch Later</span>
          </a>
        </div>
      </div>
    </main>
  `;

  // Append overlay
  document.body.appendChild(overlay);

  // Setup search redirection
  const form = document.getElementById('ii-search-form');
  const input = document.getElementById('ii-search-input');
  
  if (input) input.focus();

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const query = input.value.trim();
    if (query) {
      removeFocusScreen();
      // Reset reported flag for the new search results URL
      blockReportedForCurrentURL = false;
      location.href = `/results?search_query=${encodeURIComponent(query)}`;
    }
  });

  // Handle showing/hiding subscriptions link in overlay
  const subBtn = overlay.querySelector('.ii-sub-btn');
  if (subBtn && blockState.settings?.platforms?.youtube?.hideSubscriptions) {
    subBtn.style.display = 'none';
  }
}

// Renders the shorts blocking overlay
function renderShortsFocusScreen() {
  removeFocusScreen();
  reportBlockCount("youtube");

  const overlay = document.createElement('div');
  overlay.id = 'ii-youtube-overlay';
  overlay.className = 'ii-focus-overlay';

  overlay.innerHTML = `
    <header class="ii-header">
      <div class="ii-brand-group">
        <svg class="ii-icon ii-brand-icon-target" viewBox="0 0 24 24" style="fill:none; stroke:currentColor; stroke-width:2;"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg>
        <span class="ii-brand-text">Intentional Internet</span>
      </div>
    </header>
    
    <main class="ii-main">
      <div class="ii-content-container">
        <div class="ii-hero-messaging">
          <div class="ii-hero-icon-container" style="background-color: var(--ii-error-container);">
            <svg class="ii-icon ii-hero-icon-target" viewBox="0 0 24 24" style="color: var(--ii-error);"><circle cx="12" cy="12" r="10"/><line x1="4.93" y1="4.93" x2="19.07" y2="19.07"/></svg>
          </div>
          <h1 class="ii-hero-title">Shorts Blocked</h1>
          <p class="ii-hero-tagline">YouTube Focus Mode</p>
          <p class="ii-hero-message">Shorts feeds are designed for infinite scrolling and high-dopamine distraction.</p>
        </div>
        
        <div class="ii-quick-nav">
          <a href="/" class="ii-quick-nav-link" style="background-color: var(--ii-primary); color: var(--ii-on-primary);">
            <svg class="ii-icon ii-quick-nav-icon" viewBox="0 0 24 24" style="color: inherit;"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
            <span class="ii-quick-nav-text">Go to Home</span>
          </a>
          <button id="ii-back-btn" class="ii-quick-nav-link">
            <svg class="ii-icon ii-quick-nav-icon" viewBox="0 0 24 24"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
            <span class="ii-quick-nav-text">Go Back</span>
          </button>
        </div>
      </div>
    </main>
  `;

  document.body.appendChild(overlay);
  
  document.getElementById('ii-back-btn').addEventListener('click', () => {
    history.back();
  });
}

// Renders subscription block overlay
function renderSubscriptionsFocusScreen() {
  removeFocusScreen();
  reportBlockCount("youtube");

  const overlay = document.createElement('div');
  overlay.id = 'ii-youtube-overlay';
  overlay.className = 'ii-focus-overlay';

  overlay.innerHTML = `
    <header class="ii-header">
      <div class="ii-brand-group">
        <svg class="ii-icon ii-brand-icon-target" viewBox="0 0 24 24" style="fill:none; stroke:currentColor; stroke-width:2;"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg>
        <span class="ii-brand-text">Intentional Internet</span>
      </div>
    </header>
    
    <main class="ii-main">
      <div class="ii-content-container">
        <div class="ii-hero-messaging">
          <div class="ii-hero-icon-container" style="background-color: var(--ii-error-container);">
            <svg class="ii-icon ii-hero-icon-target" viewBox="0 0 24 24" style="color: var(--ii-error);"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
          </div>
          <h1 class="ii-hero-title">Subscriptions Blocked</h1>
          <p class="ii-hero-tagline">YouTube Focus Mode</p>
          <p class="ii-message">Subscriptions feed is currently disabled by your custom focus rules.</p>
        </div>
        
        <div class="ii-quick-nav">
          <a href="/" class="ii-quick-nav-link" style="background-color: var(--ii-primary); color: var(--ii-on-primary);">
            <svg class="ii-icon ii-quick-nav-icon" viewBox="0 0 24 24" style="color: inherit;"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
            <span class="ii-quick-nav-text">Go to Search</span>
          </a>
          <button id="ii-back-btn" class="ii-quick-nav-link">
            <svg class="ii-icon ii-quick-nav-icon" viewBox="0 0 24 24"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
            <span class="ii-quick-nav-text">Go Back</span>
          </button>
        </div>
      </div>
    </main>
  `;

  document.body.appendChild(overlay);

  document.getElementById('ii-back-btn').addEventListener('click', () => {
    history.back();
  });
}

// Monitor SPA routing changes on YouTube
function setupNavigationListeners() {
  // Listen to YouTube's page navigation finish event
  window.addEventListener('yt-navigate-finish', () => {
    if (location.pathname !== currentPath || location.search !== currentSearch) {
      currentPath = location.pathname;
      currentSearch = location.search;
      blockReportedForCurrentURL = false;
      checkStatus();
    }
  });

  // Watch for state changes in storage
  chrome.storage.onChanged.addListener((changes) => {
    if (changes.settings) {
      checkStatus();
    }
  });

  // Polling fallback to capture URL updates in Single Page Apps and enforce overlay presence
  setInterval(() => {
    const pathChanged = location.pathname !== currentPath || location.search !== currentSearch;
    if (pathChanged) {
      currentPath = location.pathname;
      currentSearch = location.search;
      blockReportedForCurrentURL = false;
      checkStatus();
    } else {
      // If path has not changed, but we are on a blocked page and the overlay was removed during hydration, restore it
      const path = location.pathname;
      const shouldHaveOverlay = blockState.isBlocking && (
        path === '/' || 
        path === '/index.html' || 
        path.startsWith('/shorts/') || 
        (path === '/feed/subscriptions' && blockState.settings?.platforms?.youtube?.hideSubscriptions)
      );
      
      if (shouldHaveOverlay && !document.getElementById('ii-youtube-overlay')) {
        applyFocusScreen();
      }
    }
  }, 300);
}

// Initialize
checkStatus();
setupNavigationListeners();
