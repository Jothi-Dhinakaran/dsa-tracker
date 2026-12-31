import {
  html, createRoot, useState, useEffect, useLayoutEffect, useRef, useMemo,
  ListChecks, RotateCcw, NotebookPen, ChartNoAxesColumn, Settings as Gear, Search, BookOpen, RefreshCw, Menu, Plus, CircleAlert, X, FileText, Sparkles, Sun, Moon,
} from './vendor/ui.js';
import {
  useData, useRoute, useToasts, dropToast, go, openProblem, recentProblems, dueReviews, isDone, layout, problemOf, upNext, planProblem, setTheme, syncNow, toast,
} from './store.js';
import { dayOf, addDays, isDay, isLinked } from './rules.js';
import { Dialog, Flow, useLinger } from './fluid.js';
import { shortcut, typing, SHORTCUTS } from './keys.js';
import { Peek, ProblemPage, Bar, plural } from './parts.js';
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
const HUES = { today: 'h0', sheet: 'h1', revise: 'h2', notes: 'h4', complexity: 'h5', progress: 'h3' };
const FullProblem = ({ arg }) => html`<div className="page"><${ProblemPage} key=${arg} id=${arg} /></div>`;
const VIEWS = { today: Today, sheet: Sheet, revise: Revise, notes: Notes, complexity: Complexity, progress: Progress, settings: Settings, problem: FullProblem };

function Sidebar({ view, onSearch, onHelp, onNavigate }) {
  // One highlight that glides to the page you pick.
  const nav = useRef(null);
  const pill = useRef(null);
  useLayoutEffect(() => {
    const place = () => {
      const on = nav.current.querySelector('a.on');
      pill.current.style.opacity = on ? 1 : 0;
      if (on) Object.assign(pill.current.style, { transform: `translateY(${on.offsetTop}px)`, height: `${on.offsetHeight}px` });
    };
    place();
    const watch = new ResizeObserver(place);
    watch.observe(nav.current);
    return () => watch.disconnect();
  }, [view]);
  const d = useData();
  const due = dueReviews(d.state, dayOf()).length;
  const { entries } = layout(d.sheet);
  const done = entries.filter((id) => isDone(d.state, id)).length;
  const problem = d.sync.sheet.error || (d.state.settings.leetcodeUser && d.sync.leetcode.error);
  const link = (key, name, Icon, badge) => html`<a key=${key} href=${`#/${key}`} className=${`${HUES[key] || ''} ${view === key ? 'on' : ''}`} aria-current=${view === key ? 'page' : undefined} onClick=${() => onNavigate(view === key)}>
    <${Icon} size=${17} /><span>${name}</span>${badge > 0 && html`<em key=${badge}>${badge}</em>`}</a>`;
  return html`<nav className="sidebar" aria-label="Main" ref=${nav}>
    <i className="nav-pill" ref=${pill} />
    <div className="brand"><img src="icon.svg" alt="" width="22" height="22" /> DSA Tracker</div>
    <button type="button" className="find" onClick=${onSearch}><${Search} size=${15} /> Search <kbd>Ctrl K</kbd></button>
    ${NAV.map(([key, name, Icon]) => link(key, name, Icon, key === 'revise' ? due : 0))}
    <div className="grow" />
    <a className="total" href="#/progress" onClick=${() => onNavigate()}><span>${done} of ${entries.length} done</span><${Bar} done=${done} total=${entries.length} label="Whole sheet" /></a>
    ${link('settings', 'Settings', Gear)}
    <div className="foot"><a className=${`sync ${problem ? 'bad' : ''}`} href="#/settings" onClick=${() => onNavigate()}>
      ${d.busy.length ? html`<${RefreshCw} size=${13} className="spin" /> Syncing`
        : problem ? html`<${CircleAlert} size=${13} /> Sync problem` : html`<${RefreshCw} size=${13} /> Synced`}</a>
      <button type="button" className="icon-btn" title="Keyboard shortcuts (?)" aria-label="Keyboard shortcuts" onClick=${onHelp}>?</button></div>
  </nav>`;
}

// The words you typed, marked in the result.
function Marked({ text, words }) {
  const found = words.map((w) => [text.toLowerCase().indexOf(w), w.length]).filter(([at]) => at >= 0).sort((a, b) => a[0] - b[0]);
  const out = [];
  let from = 0;
  for (const [at, length] of found) {
    if (at < from) continue;
    out.push(text.slice(from, at), html`<mark key=${at}>${text.slice(at, at + length)}</mark>`);
    from = at + length;
  }
  return html`<span className="t">${out}${text.slice(from)}</span>`;
}

function planToday(d) {
  const today = dayOf();
  const planned = new Set(d.state.tasks.filter((t) => t.date === today && t.problemId).map((t) => t.problemId));
  const goal = d.state.settings.dailyGoal;
  const left = goal - [...planned].length;
  if (left <= 0) toast(`${plural(planned.size, 'problem')} planned already`);
  else {
    const ids = upNext(d, left, planned);
    ids.forEach((id) => planProblem(id, today));
    toast(`Planned ${plural(ids.length, 'problem')} for today`);
  }
  go('today');
}

function Palette({ close, onHelp }) {
  const d = useData();
  const box = useRef(null);
  const [query, setQuery] = useState('');
  const [at, setAt] = useState(0);
  const words = useMemo(() => query.trim().toLowerCase().split(/\s+/).filter(Boolean), [query]);

  const groups = useMemo(() => {
    const hit = (s) => { const low = s.toLowerCase(); return words.every((w) => low.includes(w)); };
    const q = words.join(' ');
    const { order, place } = layout(d.sheet);
    const title = (id) => problemOf(d, id).title;
    const row = (id) => ({ key: `p${id}`, name: title(id), detail: place[id]?.section.label, Icon: BookOpen, run: () => openProblem(id) });
    const dark = document.documentElement.dataset.theme === 'dark';
    const pages = [...NAV, ['settings', 'Settings', Gear]].map(([key, name, Icon]) => ({ key, name, Icon, run: () => go(key) }));
    const actions = [
      { key: 'new', name: 'New page', Icon: Plus, run: () => window.open(NEW_NOTE, '_blank') },
      { key: 'plan', name: "Plan today's problems", Icon: Sparkles, run: () => planToday(d) },
      { key: 'theme', name: `Switch to ${dark ? 'light' : 'dark'} theme`, Icon: dark ? Sun : Moon, run: () => setTheme(dark ? 'light' : 'dark') },
      { key: 'sync', name: 'Sync now', Icon: RefreshCw, run: syncNow },
      { key: 'keys', name: 'Keyboard shortcuts', Icon: CircleAlert, run: onHelp },
    ];
    const starts = (id) => title(id).toLowerCase().startsWith(q);
    const problems = !q ? [] : order.filter((id) => hit(`${title(id)} ${place[id].section.label}`)).sort((a, b) => starts(b) - starts(a)).slice(0, 8).map(row);
    const notes = !q ? [] : Object.values(d.state.notes).filter((n) => hit(`${noteTitle(d, n)} ${n.text}`)).slice(0, 5)
      .map((n) => ({ key: n.id, name: noteTitle(d, n), Icon: FileText, run: () => go(`notes/${n.id}`) }));
    const recent = q ? [] : recentProblems().filter((id) => problemOf(d, id)).map(row);
    return [['Recent', recent], ['Problems', problems], ['Notes', notes], ['Go to', pages.filter((x) => hit(x.name))], ['Actions', actions.filter((x) => hit(x.name))]].filter(([, items]) => items.length);
  }, [words, d]);
  const results = groups.flatMap(([, items]) => items);

  const pick = (r) => close(r.run);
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
  let i = -1;
  return html`<div className="palette-in" ref=${box}>
      <label className="search"><${Search} size=${17} /><input autoFocus value=${query} onChange=${(e) => { setQuery(e.target.value); setAt(0); }} onKeyDown=${key}
        placeholder="Search problems, notes and commands" aria-label="Search problems, notes and commands" role="combobox" aria-expanded="true" aria-controls="found" aria-activedescendant=${results[at] ? `found-${at}` : undefined} /></label>
      <div id="found" role="listbox" aria-label="Results">${groups.map(([name, items]) => html`<div key=${name} role="group" aria-label=${name}><h3 aria-hidden="true">${name}</h3>${items.map((r) => {
        const n = ++i;
        return html`<div key=${r.key} id=${`found-${n}`} role="option" aria-selected=${n === at} onMouseMove=${() => n !== at && setAt(n)} onClick=${() => pick(r)}>
          <${r.Icon} size=${15} /><${Marked} text=${r.name} words=${words} /><span className="context">${r.detail || ''}</span></div>`;
      })}</div>`)}
        ${!results.length && html`<p className="empty">Nothing found for “${query}”.</p>`}</div>
    </div>`;
}

const Help = ({ close }) => html`<div className="palette-in help"><header><h2>Keyboard shortcuts</h2>
    <button type="button" className="icon-btn" aria-label="Close" onClick=${() => close()}><${X} size=${16} /></button></header>
  <div className="help-groups">${SHORTCUTS.map(([name, keys]) => html`<section key=${name}><h3>${name}</h3>
    <dl>${keys.map(([k, does]) => html`<div key=${k}><dt>${does}</dt><dd>${k.split(/ {2}/).map((x) => html`<kbd key=${x}>${x}</kbd>`)}</dd></div>`)}</dl></section>`)}</div></div>`;

function Toasts() {
  const toasts = useToasts();
  return html`<${Flow} className="toasts" role="status">${toasts.map((t) => html`<div key=${t.id} className="toast"><span>${t.text}</span>
    ${t.undo && html`<button type="button" onClick=${() => { t.undo(); dropToast(t.id); }}>Undo</button>`}
    <button type="button" aria-label="Dismiss" onClick=${() => dropToast(t.id)}><${X} size=${14} /></button></div>`)}<//>`;
}

function App() {
  const d = useData();
  const route = useRoute();
  const [dialog, setDialog] = useState(null); // 'search' or 'help'
  const closer = useRef(null);
  const [peek, leaving] = useLinger(route.open, 240);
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
        if (settingUp) return;
        if (document.querySelector('dialog[open]')) closer.current?.(); else setDialog('search');
      }
    };
    addEventListener('keydown', key, true);
    return () => removeEventListener('keydown', key, true);
  }, [settingUp]);
  // Every page keeps its place, so coming back to one picks up where you left it.
  const spots = useRef(new Map());
  const spot = `${route.view}/${route.arg || ''}`;
  useLayoutEffect(() => { main.current?.scrollTo(0, spots.current.get(spot) || 0); }, [spot]);

  const latest = useRef(route);
  latest.current = route;
  useEffect(() => {
    if (settingUp) return undefined;
    const key = (e) => {
      if (typing(e)) return;
      const shiftDay = (by) => {
        const { arg } = latest.current;
        const day = addDays(arg && isDay(arg) ? arg : dayOf(), by);
        go(day === dayOf() ? 'today' : `today/${day}`);
      };
      if (shortcut(e, { route: latest.current, pages: NAV.map((n) => n[0]), search: () => setDialog('search'), help: () => setDialog('help'), shiftDay })) e.preventDefault();
    };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  }, [settingUp]);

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
    <${Sidebar} view=${view} onSearch=${() => { setMenu(false); setDialog('search'); }} onHelp=${() => { setMenu(false); setDialog('help'); }}
      onNavigate=${(again) => { setMenu(false); if (again) main.current.scrollTo({ top: 0, behavior: 'smooth' }); }} />
    <div className="scrim" onClick=${() => setMenu(false)} />
    <main ref=${main} onScroll=${(e) => e.target === main.current && spots.current.set(spot, main.current.scrollTop)}>
      <button type="button" className="icon-btn menu-btn" aria-label="Menu" aria-expanded=${menu} onClick=${() => setMenu(!menu)}><${Menu} size=${19} /></button>
      ${d.offline && html`<p className="banner" role="alert"><${CircleAlert} size=${15} /> ${d.offline === 'stopped'
        ? 'The tracker has stopped. Start it again and keep this tab open; unsaved changes will be sent.' : `Could not save: ${d.offline} Retrying.`}</p>`}
      <${VIEWS[view]} key=${view} arg=${route.arg} />
    </main>
    ${peek && html`<${Peek} id=${peek} leaving=${leaving} />`}
    ${dialog && html`<${Dialog} key=${dialog} className="palette" label=${dialog === 'search' ? 'Search' : 'Keyboard shortcuts'} onClose=${() => setDialog((now) => (now === dialog ? null : now))}>${(close) => {
      closer.current = close;
      return dialog === 'search' ? html`<${Palette} close=${close} onHelp=${() => setDialog('help')} />` : html`<${Help} close=${close} />`;
    }}<//>`}
    <${Toasts} />
  </div>`;
}

createRoot(document.getElementById('app')).render(html`<${App} />`);
