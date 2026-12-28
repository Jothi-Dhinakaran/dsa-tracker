import {
  html, createRoot, useState, useEffect, useRef, useMemo,
  ListChecks, RotateCcw, NotebookPen, ChartNoAxesColumn, Settings as Gear, Search, BookOpen, RefreshCw, Menu, Plus, CircleAlert, X, FileText,
} from './vendor/ui.js';
import { useData, useRoute, useToasts, dropToast, go, openProblem, dueReviews, isDone, layout, problemOf } from './store.js';
import { dayOf, isLinked } from './rules.js';
import { Peek, ProblemPage, Bar } from './parts.js';
import { Today } from './today.js';
import { Sheet } from './sheet-view.js';
import { Notes, NEW_NOTE, noteTitle } from './notes-view.js';
import { Revise } from './revise.js';
import { Progress } from './progress.js';
import { Settings } from './settings.js';
import { Setup } from './link.js';
import { Complexity, CurveIcon } from './complexity-view.js';

const NAV = [
  ['today', 'Today', ListChecks], ['sheet', 'A2Z sheet', BookOpen], ['revise', 'Revise', RotateCcw],
  ['notes', 'Notes', NotebookPen], ['complexity', 'Complexity', CurveIcon], ['progress', 'Progress', ChartNoAxesColumn],
];
const FullProblem = ({ arg }) => html`<div className="page"><${ProblemPage} key=${arg} id=${arg} /></div>`;
const VIEWS = { today: Today, sheet: Sheet, revise: Revise, notes: Notes, complexity: Complexity, progress: Progress, settings: Settings, problem: FullProblem };

function Sidebar({ view, onSearch, onNavigate }) {
  const d = useData();
  const due = dueReviews(d.state, dayOf()).length;
  const { entries } = layout(d.sheet);
  const done = entries.filter((id) => isDone(d.state, id)).length;
  const problem = d.sync.sheet.error || (d.state.settings.leetcodeUser && d.sync.leetcode.error);
  const link = (key, name, Icon, badge) => html`<a key=${key} href=${`#/${key}`} className=${view === key ? 'on' : ''} aria-current=${view === key ? 'page' : undefined} onClick=${onNavigate}>
    <${Icon} size=${17} /><span>${name}</span>${badge > 0 && html`<em>${badge}</em>`}</a>`;
  return html`<nav className="sidebar" aria-label="Main">
    <div className="brand"><img src="icon.svg" alt="" width="22" height="22" /> DSA Tracker</div>
    <button type="button" className="find" onClick=${onSearch}><${Search} size=${15} /> Search <kbd>Ctrl K</kbd></button>
    ${NAV.map(([key, name, Icon]) => link(key, name, Icon, key === 'revise' ? due : 0))}
    <div className="grow" />
    <a className="total" href="#/progress" onClick=${onNavigate}><span>${done} of ${entries.length} done</span><${Bar} done=${done} total=${entries.length} label="Whole sheet" /></a>
    ${link('settings', 'Settings', Gear)}
    <a className=${`sync ${problem ? 'bad' : ''}`} href="#/settings" onClick=${onNavigate}>
      ${d.busy.length ? html`<${RefreshCw} size=${13} className="spin" /> Syncing`
        : problem ? html`<${CircleAlert} size=${13} /> Sync problem` : html`<${RefreshCw} size=${13} /> Synced`}</a>
  </nav>`;
}

function Palette({ onClose }) {
  const d = useData();
  const box = useRef(null);
  const [query, setQuery] = useState('');
  const [at, setAt] = useState(0);
  useEffect(() => { const el = box.current; el.showModal(); return () => el.close(); }, []);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const hit = (s) => s.toLowerCase().includes(q);
    const pages = [...NAV, ['settings', 'Settings', Gear]].filter((n) => hit(n[1])).map(([key, name, Icon]) => ({ key, name, Icon, run: () => go(key) }));
    const create = hit('New page') ? [{ key: 'new', name: 'New page', Icon: Plus, run: () => window.open(NEW_NOTE, '_blank') }] : [];
    if (!q) return [...pages, ...create];
    const { order, place } = layout(d.sheet);
    const title = (id) => d.sheet.problems[id].title;
    const starts = (id) => title(id).toLowerCase().startsWith(q);
    const problems = order.filter((id) => hit(title(id))).sort((a, b) => starts(b) - starts(a)).slice(0, 8)
      .map((id) => ({ key: `p${id}`, name: title(id), detail: place[id].section.label, Icon: BookOpen, run: () => openProblem(id) }));
    const notes = Object.values(d.state.notes).filter((n) => hit(`${noteTitle(d, n)} ${n.text}`)).slice(0, 5)
      .map((n) => ({ key: n.id, name: noteTitle(d, n), detail: 'Note', Icon: FileText, run: () => go(`notes/${n.id}`) }));
    return [...problems, ...notes, ...pages, ...create];
  }, [query, d]);

  const pick = (r) => { onClose(); r.run(); };
  const key = (e) => {
    if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && results.length) {
      e.preventDefault();
      const next = (at + (e.key === 'ArrowDown' ? 1 : results.length - 1)) % results.length;
      setAt(next);
      box.current.querySelectorAll('[role=option]')[next]?.scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (results[at]) pick(results[at]);
    }
  };
  return html`<dialog ref=${box} className="palette" aria-label="Search" onCancel=${(e) => { e.preventDefault(); onClose(); }} onClick=${(e) => e.target === box.current && onClose()}>
    <div className="palette-in">
      <label className="search"><${Search} size=${17} /><input autoFocus value=${query} onChange=${(e) => { setQuery(e.target.value); setAt(0); }} onKeyDown=${key}
        placeholder="Search problems and notes" aria-label="Search problems and notes" role="combobox" aria-expanded="true" aria-controls="found" aria-activedescendant=${results[at] ? `found-${at}` : undefined} /></label>
      <div id="found" role="listbox" aria-label="Results">${results.map((r, i) => html`<div key=${r.key} id=${`found-${i}`} role="option" aria-selected=${i === at} onMouseMove=${() => i !== at && setAt(i)} onClick=${() => pick(r)}>
        <${r.Icon} size=${15} /><span className="t">${r.name}</span><span className="context">${r.detail || ''}</span></div>`)}
        ${!results.length && html`<p className="empty">Nothing found for “${query}”.</p>`}</div>
    </div></dialog>`;
}

function Toasts() {
  const toasts = useToasts();
  return html`<div className="toasts" role="status">${toasts.map((t) => html`<div key=${t.id} className="toast"><span>${t.text}</span>
    ${t.undo && html`<button type="button" onClick=${() => { t.undo(); dropToast(t.id); }}>Undo</button>`}
    <button type="button" aria-label="Dismiss" onClick=${() => dropToast(t.id)}><${X} size=${14} /></button></div>`)}</div>`;
}

function App() {
  const d = useData();
  const route = useRoute();
  const [finding, setFinding] = useState(false);
  const [menu, setMenu] = useState(false);
  const main = useRef(null);
  // Stays open after the first account is linked, so there is time to add the second.
  const [settingUp, setSettingUp] = useState(false);
  const locked = !!d.sheet && !isLinked(d.state);
  useEffect(() => { if (locked) setSettingUp(true); }, [locked]);
  useEffect(() => {
    // Capture phase, so the shortcut also works while typing in the editor.
    const key = (e) => {
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        e.stopPropagation();
        if (!settingUp) setFinding((v) => !v);
      }
    };
    addEventListener('keydown', key, true);
    return () => removeEventListener('keydown', key, true);
  }, [settingUp]);
  useEffect(() => { main.current?.scrollTo(0, 0); }, [route.view, route.arg]);

  // With several tabs open, each one is named after what it shows.
  const note = route.view === 'notes' && d.state?.notes[route.arg];
  const name = !d.sheet ? '' : locked || settingUp ? 'Link your account' : route.view === 'problem' ? problemOf(d, route.arg)?.title
    : note ? noteTitle(d, note) : route.view === 'settings' ? 'Settings' : NAV.find((n) => n[0] === route.view)?.[1];
  useEffect(() => { document.title = name ? `${name} | DSA Tracker` : 'DSA Tracker'; }, [name]);

  if (d.error) return html`<div className="splash"><h1>Can't connect</h1><p>${d.error}</p></div>`;
  if (!d.ready) return html`<div className="splash"><p>Opening your tracker</p></div>`;
  if (!d.sheet) {
    return html`<div className="splash"><h1>Waiting for the sheet</h1>
      <p>${d.sync.sheet.error || 'Downloading the A2Z sheet from takeUforward.'} It retries every minute and only needs to work once.</p></div>`;
  }
  if (locked || settingUp) return html`<${Setup} onDone=${() => setSettingUp(false)} /><${Toasts} />`;
  const view = VIEWS[route.view] ? route.view : 'today';
  return html`<div className=${`shell ${menu ? 'menu-open' : ''}`}>
    <${Sidebar} view=${view} onSearch=${() => { setMenu(false); setFinding(true); }} onNavigate=${() => setMenu(false)} />
    <div className="scrim" onClick=${() => setMenu(false)} />
    <main ref=${main}>
      <button type="button" className="icon-btn menu-btn" aria-label="Menu" aria-expanded=${menu} onClick=${() => setMenu(!menu)}><${Menu} size=${19} /></button>
      ${d.offline && html`<p className="banner" role="alert"><${CircleAlert} size=${15} /> ${d.offline === 'stopped'
        ? 'The tracker has stopped. Start it again and keep this tab open; unsaved changes will be sent.' : `Could not save: ${d.offline} Retrying.`}</p>`}
      <${VIEWS[view]} key=${view} arg=${route.arg} />
    </main>
    ${route.open && html`<${Peek} key=${route.open} id=${route.open} />`}
    ${finding && html`<${Palette} onClose=${() => setFinding(false)} />`}
    <${Toasts} />
  </div>`;
}

createRoot(document.getElementById('app')).render(html`<${App} />`);
