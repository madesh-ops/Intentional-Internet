// Blocked screen logic for Intentional Internet

document.addEventListener('DOMContentLoaded', () => {
  // Report blocked website count to stats
  chrome.runtime.sendMessage({
    type: "blockDetected",
    platform: "custom",
    count: 1
  });

  // Extract the blocked URL from parameters to display, if desired
  const params = new URLSearchParams(window.location.search);
  const blockedUrl = params.get('url');
  if (blockedUrl) {
    try {
      const urlObj = new URL(blockedUrl);
      const messageEl = document.getElementById('ii-blocked-message');
      messageEl.textContent = `"${urlObj.hostname}" is blocked because it is in your custom block list and focus mode is active.`;
    } catch (e) {
      console.warn("Invalid blocked URL parameter:", blockedUrl);
    }
  }

  // Go back action
  document.getElementById('ii-back-btn').addEventListener('click', () => {
    if (history.length > 1) {
      history.back();
    } else {
      // Fallback if there is no history to go back to
      window.location.href = "about:blank";
    }
  });

  // Open settings dashboard
  document.getElementById('ii-dashboard-btn').addEventListener('click', () => {
    chrome.runtime.openOptionsPage();
  });
});
