const SHEET = '/prep-hub/strivers-a2z-dsa-sheet';
const onSheet = () => location.pathname.replace(/\/$/, '') === SHEET;
// Chrome slows timers in background tabs to as little as one a minute, so when hidden the
// extension's background script does the waiting.
const sleep = async (ms) => {
  if (document.hidden) await chrome.runtime.sendMessage({ type: 'wait', ms });
  else await new Promise((r) => setTimeout(r, ms));
};
const attempts = new Map(); // a row that will not change is tried twice, then left alone
let running = false, again = false, waiting = 0, savedBy = 0;

// Reads your ticks from a fresh copy of the sheet page, tells the tracker, then makes the
// changes it asks for by using the sheet's own checkboxes.
async function sync() {
  if (!onSheet()) return;
  if (running) { again = true; return; }
  running = true;
  try {
    // With the sheet open in several tabs, they take turns.
    await navigator.locks.request('dsa-tracker-sync', syncOnce);
  } catch (e) {
    console.debug('DSA Tracker sync:', e.message);
  } finally {
    running = false;
    if (again) { again = false; soon(); }
  }
}

async function syncOnce() {
  const res = await fetch(SHEET, { credentials: 'same-origin', cache: 'no-store' });
  if (!res.ok) return;
  const page = new DOMParser().parseFromString(await res.text(), 'text/html');
  const done = readTicks([...page.scripts].map((s) => s.textContent));
  // Signed out looks the same as "nothing ticked", so an empty list is never sent.
  if (!done?.length) return;
  const { changes } = await chrome.runtime.sendMessage({ type: 'ticks', done });
  if (changes.length && await makeChanges(changes)) again = true; // look once more to confirm
}

const nameOf = (button) => (button.querySelector('span') || button).textContent.trim();
const heading = (scope, name) => [...scope.querySelectorAll('button[data-tree-anchor]')].find((b) => nameOf(b) === name);
const boxOf = (id) => document.querySelector(`[data-sheet-row-key="practice-${id}"] [role=checkbox], [data-sheet-row-key="learning-${id}"] [role=checkbox]`);
async function until(find) {
  for (let i = 0; i < 20; i++) {
    const found = find();
    if (found) return found;
    await sleep(150);
  }
  return null;
}

async function makeChanges(changes) {
  const opened = [];
  const open = async (button) => {
    if (button.getAttribute('aria-expanded') === 'true') return;
    button.click();
    opened.push(button);
    await sleep(250);
  };
  let changed = 0;
  for (const { id, tick, section, group } of changes) {
    if (!onSheet()) break; // you moved on; the rest waits for next time
    if ((attempts.get(id) || 0) >= 2) continue;
    attempts.set(id, (attempts.get(id) || 0) + 1);
    if (!boxOf(id)) {
      const outer = heading(document, section);
      if (!outer) continue;
      await open(outer);
      const inner = await until(() => heading(outer.closest('section') || document, group));
      if (!inner) continue;
      await open(inner);
    }
    const box = await until(() => boxOf(id));
    if (!box || box.getAttribute('aria-checked') === String(tick)) continue;
    box.click();
    if (await until(() => boxOf(id)?.getAttribute('aria-checked') === String(tick))) { changed++; attempts.delete(id); }
    await sleep(600);
  }
  // Leave the page as it was.
  for (const button of opened.reverse()) if (button.isConnected && button.getAttribute('aria-expanded') === 'true') button.click();
  return changed;
}

// Syncs once things have been quiet for `ms`, and never before takeUforward has had time to
// save a tick that was just made (`savedBy`).
const SAVE_TIME = 2000;
async function soon(ms = SAVE_TIME) {
  const turn = ++waiting;
  await sleep(Math.max(ms, savedBy - Date.now()));
  if (turn === waiting) sync();
}

// The tracker changed. Old failures are worth another try now.
chrome.runtime.onMessage.addListener((message) => {
  if (message.type === 'tracker-changed' && onSheet()) { attempts.clear(); soon(200); }
});

document.addEventListener('click', (e) => {
  // Only your own clicks; the extension's are followed up in sync().
  if (e.isTrusted && onSheet() && e.target.closest?.('[data-sheet-row-key] [role=checkbox]')) { savedBy = Date.now() + SAVE_TIME; soon(); }
}, true);
document.addEventListener('visibilitychange', () => { if (!document.hidden) soon(100); });
addEventListener('focus', () => soon(100));
// The site changes pages without reloading, so watch for arriving on the sheet.
let path = null;
setInterval(() => {
  if (path === location.pathname) return;
  path = location.pathname;
  sync();
}, 1000);
