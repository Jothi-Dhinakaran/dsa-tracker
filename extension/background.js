// Connects the two pages: the tracker on this computer and the A2Z sheet on takeUforward.
const TRACKER = 'http://localhost:4747';

// Only this extension's own page scripts can hear these messages; other tabs have no listener.
async function tell(message) {
  for (const tab of await chrome.tabs.query({})) chrome.tabs.sendMessage(tab.id, message).catch(() => {});
}

// Gives the tracker your ticks and returns what it wants changed on the sheet. If the tracker
// is closed, nothing is kept; the sheet is compared again the next time.
async function sendTicks(done) {
  try {
    const res = await fetch(`${TRACKER}/api/takeuforward`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ done }),
    });
    if (!res.ok) return { changes: [] };
    const { changes } = await res.json();
    tell({ type: 'sheet-synced' });
    return { changes };
  } catch {
    return { changes: [] };
  }
}

chrome.runtime.onMessage.addListener((message, sender, reply) => {
  if (message.type === 'ticks') sendTicks(message.done).then(reply);
  else if (message.type === 'wait') setTimeout(reply, Math.min(message.ms, 5000), {});
  else if (message.type === 'tracker-changed') tell(message).then(() => reply({}));
  else return false;
  return true;
});
