// Twitter/X Content Script for Intentional Internet

let currentPath = location.pathname;
let blockState = { isBlocking: false, settings: null };
let blockReportedForCurrentURL = false;
let myUsername = "";

// Optimistic blocking class
document.documentElement.classList.add('ii-blocking-active');

function checkStatus() {
  chrome.runtime.sendMessage({ type: "checkBlockState" }, (response) => {
    if (chrome.runtime.lastError) {
      console.warn("Could not communicate with background script:", chrome.runtime.lastError);
      return;
    }
    
    if (response) {
      blockState = response;
      updateHidingClasses();
      
      // Load cached username if available
      chrome.storage.local.get('cachedUsernameX', (res) => {
        if (res.cachedUsernameX) {
          myUsername = res.cachedUsernameX;
        }
        applyTwitterRules();
      });
    }
  });
}

function updateHidingClasses() {
  if (blockState.isBlocking && blockState.settings?.platforms?.twitter?.enabled) {
    document.documentElement.classList.add('ii-blocking-active');
  } else {
    document.documentElement.classList.remove('ii-blocking-active');
    removeFocusScreen();
  }
}

function removeFocusScreen() {
  const existing = document.getElementById('ii-twitter-overlay');
  if (existing) existing.remove();
}

// Extract logged-in username from X's sidebar
function extractUsername() {
  if (myUsername) return myUsername;

  // Method 1: Look for Profile link in navigation sidebar
  const profileLink = document.querySelector('a[aria-label="Profile"]');
  if (profileLink) {
    const href = profileLink.getAttribute('href');
    if (href && href.startsWith('/') && href.length > 1) {
      const username = href.slice(1);
      myUsername = username;
      chrome.runtime.sendMessage({ type: "saveXUsername", username: username });
      return username;
    }
  }

  // Method 2: Look for user handle in the account switcher pill at the bottom-left
  const userActions = document.querySelector('[data-testid="SideNav_UserActions_Button"]');
  if (userActions) {
    const spans = userActions.querySelectorAll('span');
    for (const span of spans) {
      const text = span.textContent || "";
      if (text.startsWith('@') && text.length > 1) {
        const username = text.slice(1);
        myUsername = username;
        chrome.runtime.sendMessage({ type: "saveXUsername", username: username });
        return username;
      }
    }
  }

  return "";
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

function applyTwitterRules() {
  runWhenBodyExists(() => {
    const isEnabled = blockState.settings?.platforms?.twitter?.enabled;
    if (!blockState.isBlocking || !isEnabled) {
      removeFocusScreen();
      return;
    }

    // Continuously check for username to cache it
    extractUsername();

    const path = location.pathname;

    // 1. Home Page redirect/blocking
    if (path === '/' || path === '/home' || path === '/index.html') {
      reportBlockCount("twitter");
      if (myUsername) {
        removeFocusScreen();
        window.location.replace('/' + myUsername);
      } else {
        renderTwitterFocusScreen(false); // No username found yet (might not be logged in)
      }
    }
    // 2. Explore or Trends page blocking
    else if (path === '/explore' || path === '/trends' || path === '/i/trends') {
      renderTwitterFocusScreen(true);
    }
    // 3. Allowed pages (Profile pages, settings, single status pages, tweet draft compose page)
    // 3. Allowed pages (Profile pages, settings, single status pages, tweet draft compose page)
    else {
      removeFocusScreen();
    }
  });
}

function reportBlockCount(platform) {
  const currentFullUrl = location.pathname;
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

function renderTwitterFocusScreen(showActions = true) {
  if (document.getElementById('ii-twitter-overlay')) {
    // If username became available, re-render to update links
    const isOverlayNoUser = document.getElementById('ii-twitter-overlay').classList.contains('ii-no-user');
    if (isOverlayNoUser && myUsername) {
      removeFocusScreen();
    } else {
      return;
    }
  }

  reportBlockCount("twitter");

  const customMessage = blockState.settings?.platforms?.twitter?.customMessage || "X is being used as a publishing tool, not a consumption platform.";

  const overlay = document.createElement('div');
  overlay.id = 'ii-twitter-overlay';
  overlay.className = 'ii-focus-overlay';
  if (!myUsername) overlay.classList.add('ii-no-user');

  let actionButtonsHtml = "";
  if (myUsername) {
    actionButtonsHtml = `
      <div class="ii-quick-nav">
        <a href="/${myUsername}" class="ii-quick-nav-link" style="background-color: var(--ii-primary); color: var(--ii-on-primary);">
          <svg class="ii-icon ii-quick-nav-icon" viewBox="0 0 24 24" style="color: inherit;"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
          <span class="ii-quick-nav-text">My Profile</span>
        </a>
        <a href="/compose/tweet" class="ii-quick-nav-link">
          <svg class="ii-icon ii-quick-nav-icon" viewBox="0 0 24 24"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>
          <span class="ii-quick-nav-text">Create a Post</span>
        </a>
        ${showActions ? `
          <button id="ii-back-btn" class="ii-quick-nav-link">
            <svg class="ii-icon ii-quick-nav-icon" viewBox="0 0 24 24"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
            <span class="ii-quick-nav-text">Go Back</span>
          </button>
        ` : ''}
      </div>
    `;
  } else {
    actionButtonsHtml = `
      <p class="ii-hero-message" style="font-size:14px; color:var(--ii-secondary); margin-bottom: 24px; text-align: center;">
        To unlock profile navigation, please log in to Twitter/X.
      </p>
      <div class="ii-quick-nav">
        <a href="/i/flow/login" class="ii-quick-nav-link" style="background-color: var(--ii-primary); color: var(--ii-on-primary);">
          <svg class="ii-icon ii-quick-nav-icon" viewBox="0 0 24 24" style="color: inherit;"><path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><polyline points="10 17 15 12 10 7"/><line x1="15" y1="12" x2="3" y2="12"/></svg>
          <span class="ii-quick-nav-text">Log In</span>
        </a>
        <a href="/compose/tweet" class="ii-quick-nav-link">
          <svg class="ii-icon ii-quick-nav-icon" viewBox="0 0 24 24"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>
          <span class="ii-quick-nav-text">Create a Post</span>
        </a>
        ${showActions ? `
          <button id="ii-back-btn" class="ii-quick-nav-link">
            <svg class="ii-icon ii-quick-nav-icon" viewBox="0 0 24 24"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
            <span class="ii-quick-nav-text">Go Back</span>
          </button>
        ` : ''}
      </div>
    `;
  }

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
            <svg class="ii-icon ii-hero-icon-target" viewBox="0 0 24 24"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>
          </div>
          <h1 class="ii-hero-title">Intentional Internet</h1>
          <p class="ii-hero-tagline">X / Twitter Focus Mode</p>
          <p class="ii-hero-message">${customMessage}</p>
        </div>
        
        ${actionButtonsHtml}
      </div>
    </main>
  `;

  document.body.appendChild(overlay);

  const backBtn = document.getElementById('ii-back-btn');
  if (backBtn) {
    backBtn.addEventListener('click', () => {
      history.back();
    });
  }
}

// Navigation checking for SPAs and overlay self-healing
function setupNavigationListeners() {
  chrome.storage.onChanged.addListener((changes) => {
    if (changes.settings) {
      checkStatus();
    }
  });

  // Regular check of location and DOM elements (since X updates frequently)
  setInterval(() => {
    // Check if path changed
    const pathChanged = location.pathname !== currentPath;
    if (pathChanged) {
      currentPath = location.pathname;
      blockReportedForCurrentURL = false;
      checkStatus();
    } else {
      const path = location.pathname;
      const shouldHaveOverlay = blockState.isBlocking && (
        path === '/' || 
        path === '/home' || 
        path === '/explore' || 
        path === '/trends' || 
        path === '/i/trends'
      );
      
      if (shouldHaveOverlay && !document.getElementById('ii-twitter-overlay')) {
        applyTwitterRules();
      }
    }
    
    // Periodically run username extraction if not yet cached
    if (!myUsername) {
      const extracted = extractUsername();
      if (extracted && (location.pathname === '/' || location.pathname === '/home')) {
        checkStatus(); // Recheck status and perform redirect
      }
    }
  }, 300);
}

// Initialize
checkStatus();
setupNavigationListeners();
