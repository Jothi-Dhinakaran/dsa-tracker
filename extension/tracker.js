// Runs on the tracker's own page and passes on that something changed, never what changed.
addEventListener('message', (e) => {
  if (e.source === window && e.origin === location.origin && e.data === 'dsa-tracker:changed') {
    chrome.runtime.sendMessage({ type: 'tracker-changed' }).catch(() => {});
  }
});
chrome.runtime.onMessage.addListener((message) => {
  if (message.type === 'sheet-synced') postMessage('dsa-tracker:refresh', location.origin);
});
postMessage('dsa-tracker:ready', location.origin);
