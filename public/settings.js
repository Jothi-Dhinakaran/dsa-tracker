import { html, RefreshCw, Download } from './vendor/ui.js';
import { useData, dispatch, syncNow, openProblem, toast } from './store.js';
import { takeuforwardPush } from './rules.js';
import { ago, plural } from './parts.js';
import { LeetcodeForm, ExtensionSteps } from './link.js';

export function Settings() {
  const d = useData();
  const { settings } = d.state;
  const { sheet, leetcode } = d.sync;
  const tuf = d.state.takeuforward;
  const waiting = takeuforwardPush(d.state, d.sheet).length;
  const set = (patch) => dispatch({ type: 'settings.set', patch });
  const busy = d.busy.length > 0;

  return html`<div className="page settings">
    <header className="head"><h1>Settings</h1></header>
    <section><h2>Syncing</h2>
      <div className="setting"><div><b>A2Z sheet</b>
        <p>New, renamed and removed problems are picked up twice a day. Your progress and notes are kept.</p>
        <p className=${sheet.error ? 'bad' : 'faint'}>${sheet.error || `Checked ${ago(sheet.checkedAt)}`}</p>
        ${sheet.changedAt && html`<p className="faint">Last change ${ago(sheet.changedAt)}: ${plural(sheet.added.length, 'problem')} added, ${sheet.removed.length} removed.
          ${sheet.added.slice(0, 5).map((p) => html` <button key=${p.id} type="button" className="text-btn" onClick=${() => openProblem(p.id)}>${p.title}</button>`)}</p>`}
      </div><button type="button" className="btn" disabled=${busy} onClick=${syncNow}><${RefreshCw} size=${15} className=${busy ? 'spin' : ''} /> Sync now</button></div>
      <div className="setting"><div><b>LeetCode</b>
        <p>Every 5 minutes while the tracker runs, your latest accepted solutions are matched to the sheet. LeetCode only shares the last 20, so older solves need ticking by hand.</p>
        ${settings.leetcodeUser && html`<p className=${leetcode.error ? 'bad' : 'faint'}>${leetcode.error || `Checked ${ago(leetcode.checkedAt)}`}</p>`}
      </div><${LeetcodeForm} button="Save" /></div>
      <div className="setting"><div><b>takeUforward ticks</b>
        <p>With the DSA Tracker sync extension, ticks go both ways within a few seconds while the A2Z sheet is open on takeUforward in any tab of that browser. If it is closed, they sync when you next open it.</p>
        ${tuf.checkedAt && html`<p className="faint">Last received ${ago(tuf.checkedAt)}: ${plural(tuf.seen.length, 'problem')} done there</p>`}
        ${tuf.paused
          ? html`<p className="bad">Paused: many ticks disappeared on takeUforward at once. If you are signed in to another account, switch back and it resumes.</p>
            <p><button type="button" className="text-btn" onClick=${() => { dispatch({ type: 'takeuforward.merge' }); toast('Open the A2Z sheet on takeUforward to finish'); }}>Same account: keep all ticks from both</button></p>`
          : waiting > 0 && html`<p className="faint">${plural(waiting, 'change')} to send. Open the A2Z sheet on takeUforward to update it.</p>`}
        <details><summary>How to install the extension</summary>
          <${ExtensionSteps} /></details>
      </div></div>
    </section>
    <section><h2>Preferences</h2>
      <label className="setting"><div><b>Daily goal</b><p>Problems to finish each day.</p></div>
        <select value=${settings.dailyGoal} onChange=${(e) => set({ dailyGoal: Number(e.target.value) })}>
          ${Array.from({ length: 20 }, (_, i) => html`<option key=${i} value=${i + 1}>${i + 1}</option>`)}</select></label>
      <label className="setting"><div><b>Theme</b></div>
        <select value=${settings.theme} onChange=${(e) => { set({ theme: e.target.value }); window.applyTheme(e.target.value); }}>
          <option value="system">Match my computer</option><option value="light">Light</option><option value="dark">Dark</option></select></label>
    </section>
    <section><h2>Your data</h2>
      <div className="setting"><div><b>Saved on this computer</b>
        <p>Everything is in the tracker's data folder, with a backup for each of the last 30 days you used it.</p></div>
        <a className="btn" href="/api/export"><${Download} size=${15} /> Export</a></div>
    </section>
  </div>`;
}
