// Instagram Content Script for Intentional Internet

let currentPath = location.pathname;
let blockState = { isBlocking: false, settings: null };
let blockReportedForCurrentURL = false;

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
      applyInstagramRules();
    }
  });
}

function updateHidingClasses() {
  if (blockState.isBlocking && blockState.settings?.platforms?.instagram?.enabled) {
    document.documentElement.classList.add('ii-blocking-active');
  } else {
    document.documentElement.classList.remove('ii-blocking-active');
    removeFocusScreen();
  }
}

function removeFocusScreen() {
  const existing = document.getElementById('ii-instagram-overlay');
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

function applyInstagramRules() {
  runWhenBodyExists(() => {
    const isEnabled = blockState.settings?.platforms?.instagram?.enabled;
    if (!blockState.isBlocking || !isEnabled) {
      removeFocusScreen();
      return;
    }

    const path = location.pathname;

    // 1. Home Feed redirect to Inbox
    if (path === '/' || path === '/index.html') {
      removeFocusScreen();
      reportBlockCount("instagram");
      // Redirect to Direct Messages inbox
      window.location.replace('/direct/inbox/');
    }
    // 2. Reels or Explore block screen
    else if (path.startsWith('/reels/') || path.startsWith('/explore/')) {
      renderInstagramFocusScreen();
    }
    // 3. Allowed areas (Inbox, direct messages, settings, profile pages)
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

function renderInstagramFocusScreen() {
  if (document.getElementById('ii-instagram-overlay')) {
    return;
  }

  reportBlockCount("instagram");

  const customMessage = blockState.settings?.platforms?.instagram?.customMessage || "Instagram is being used as a communication tool, not an entertainment platform.";

  const overlay = document.createElement('div');
  overlay.id = 'ii-instagram-overlay';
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
            <svg class="ii-icon ii-hero-icon-target" viewBox="0 0 24 24"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
          </div>
          <h1 class="ii-hero-title">Intentional Internet</h1>
          <p class="ii-hero-tagline">Instagram Focus Mode</p>
          <p class="ii-hero-message">${customMessage}</p>
        </div>
        
        <div class="ii-quick-nav">
          <a href="/direct/inbox/" class="ii-quick-nav-link" style="background-color: var(--ii-primary); color: var(--ii-on-primary);">
            <svg class="ii-icon ii-quick-nav-icon" viewBox="0 0 24 24" style="color: inherit;"><path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/></svg>
            <span class="ii-quick-nav-text">Go to Messages</span>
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

// Navigation checking for SPAs and overlay self-healing
function setupNavigationListeners() {
  chrome.storage.onChanged.addListener((changes) => {
    if (changes.settings) {
      checkStatus();
    }
  });

  setInterval(() => {
    const pathChanged = location.pathname !== currentPath;
    if (pathChanged) {
      currentPath = location.pathname;
      blockReportedForCurrentURL = false;
      checkStatus();
    } else {
      const path = location.pathname;
      const shouldHaveOverlay = blockState.isBlocking && (
        path.startsWith('/reels/') || 
        path.startsWith('/explore/')
      );
      
      if (shouldHaveOverlay && !document.getElementById('ii-instagram-overlay')) {
        applyInstagramRules();
      }
    }
  }, 300);
}

// Initialize
checkStatus();
setupNavigationListeners();
