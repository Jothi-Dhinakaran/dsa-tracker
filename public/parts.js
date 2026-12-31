import {
  html, useEffect, useRef, useState, useCallback, useMemo,
  Check, X, ChevronLeft, ChevronRight, CalendarDays, FileText, ExternalLink, Play, BookOpen, Maximize2, Sparkles,
} from './vendor/ui.js';
import {
  useData, dispatch, current, problemOf, isDone, layout, setStatus, planProblem, openProblem, closeProblem, toast, SOURCES,
} from './store.js';
import { dayOf, addDays, problemNoteId } from './rules.js';
import { ComplexityPanel } from './complexity-view.js';
import { Segmented } from './fluid.js';

export const LEVELS = { basic: 'Basic', core: 'Core', pro: 'Pro' };
export const niceDay = (day, opts = { weekday: 'long', day: 'numeric', month: 'long' }) => new Date(`${day}T12:00`).toLocaleDateString(undefined, opts);
export function relativeDay(day) {
  const today = dayOf();
  if (day === today) return 'Today';
  if (day === addDays(today, 1)) return 'Tomorrow';
  if (day === addDays(today, -1)) return 'Yesterday';
  return niceDay(day, { weekday: 'short', day: 'numeric', month: 'short' });
}
export function ago(iso) {
  if (!iso) return 'never';
  const min = Math.round((Date.now() - Date.parse(iso)) / 60_000);
  if (min < 1) return 'just now';
  if (min < 60) return `${min} min ago`;
  if (min < 60 * 24) return `${Math.round(min / 60)} h ago`;
  return relativeDay(dayOf(iso)).toLowerCase();
}
export const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export function Tick({ checked, onChange, label, doing }) {
  return html`<button type="button" role="checkbox" aria-checked=${doing && !checked ? 'mixed' : checked} aria-label=${label}
    className=${`tick ${checked ? 'on' : ''} ${doing && !checked ? 'doing' : ''}`}
    onClick=${(e) => {
      e.stopPropagation();
      if (!checked) e.currentTarget.animate([{ boxShadow: '0 0 0 0 var(--green)', transform: 'scale(.8)' }, { transform: 'scale(1.12)', offset: 0.5 }, { boxShadow: '0 0 0 9px transparent', transform: 'none' }], { duration: 380, easing: 'ease-out' });
      onChange(!checked);
    }}><${Check} size=${13} strokeWidth=${3.2} /></button>`;
}

export function Bar({ done, total, label }) {
  return html`<span className="bar" role="progressbar" aria-label=${label} aria-valuemin=${0} aria-valuemax=${total} aria-valuenow=${done}>
    <span style=${{ width: `${total ? (done / total) * 100 : 0}%` }} /></span>`;
}

export function Links({ p, full }) {
  const all = [
    p.leetcode && ['LeetCode', p.leetcode, ExternalLink], p.video && ['Video', p.video, Play],
    p.article && ['Article', p.article, BookOpen], full && p.page && ['takeUforward', p.page, ExternalLink],
  ].filter(Boolean);
  if (full && !all.length) return 'None';
  return all.map(([name, href, Icon]) => html`<a key=${name} className=${full ? 'link-full' : 'icon-link'} href=${href} target="_blank" rel="noreferrer"
    title=${full ? undefined : `${name}: ${p.title}`} aria-label=${full ? undefined : `${name}: ${p.title}`} onClick=${(e) => e.stopPropagation()}>
    <${Icon} size=${15} />${full && name}</a>`);
}

const RANK = { basic: 1, core: 2, pro: 3 };
export const Level = ({ level }) => html`<span className="level">${RANK[level] && html`<svg width="13" height="12" viewBox="0 0 13 12" aria-hidden="true">${[1, 2, 3].map((n) => html`<rect key=${n}
  x=${(n - 1) * 5} y=${9 - n * 3} width="3" height=${3 + n * 3} rx="1" className=${n <= RANK[level] ? 'on' : ''} />`)}</svg>`}${LEVELS[level] || ''}</span>`;

// One problem, used everywhere a problem is listed.
export function ProblemRow({ id, day, context, children, plan = true }) {
  const d = useData();
  const p = problemOf(d, id);
  if (!p) return null;
  const today = dayOf();
  const done = isDone(d.state, id);
  const planned = d.state.tasks.some((t) => t.problemId === id && t.date === today);
  const hasNote = !!d.state.notes[problemNoteId(id)]?.text;
  return html`<div className=${`row ${done ? 'done' : ''}`} data-problem=${id}>
    <${Tick} checked=${done} doing=${d.state.progress[id]?.status === 'doing'} label=${`Done: ${p.title}`} onChange=${(v) => setStatus(id, v ? 'done' : 'todo', day)} />
    <button type="button" className="row-title" onClick=${() => openProblem(id)}>
      <span className="t">${p.title}</span>
      ${hasNote && html`<${FileText} size=${13} className="faint" aria-label="Has notes" />`}
      ${context && html`<span className="context">${context}</span>`}
    </button>
    <span className="row-side">
      ${children}
      ${plan && !done && html`<button type="button" className=${`icon-btn plan ${planned ? 'active' : 'reveal'}`} disabled=${planned}
        title=${planned ? 'Planned for today' : 'Plan for today'} aria-label=${planned ? `${p.title} is planned for today` : `Plan ${p.title} for today`}
        onClick=${() => { planProblem(id, today); toast(`Planned for today: ${p.title}`); }}><${CalendarDays} size=${15} /></button>`}
      <span className="links"><${Links} p=${p} /></span>
      <${Level} level=${p.level} />
    </span>
  </div>`;
}

// ---- notes ---------------------------------------------------------------------
// Fetched while the page is idle, so a note is ready to type in as soon as it opens.
let Editor = null;
const editorReady = new Promise((resolve) => (window.requestIdleCallback || setTimeout)(resolve)).then(() => import('./vendor/editor.js')).then((m) => { Editor = m.BlockEditor; });

// The editor takes a moment to build. Waiting a beat lets the page or panel start moving first.
function useEditor() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let live = true;
    const timer = setTimeout(() => editorReady.then(() => live && setReady(true)), 40);
    return () => { live = false; clearTimeout(timer); };
  }, []);
  return ready;
}

async function uploadFile(file) {
  const res = await fetch('/api/files', { method: 'POST', headers: { 'Content-Type': file.type }, body: file });
  const reply = await res.json();
  if (!res.ok) { toast(reply.error); throw new Error(reply.error); }
  return reply.url;
}

function useThemeName() {
  const read = () => document.documentElement.dataset.theme;
  const [theme, setTheme] = useState(read);
  useEffect(() => {
    const on = () => setTheme(read());
    addEventListener('themechange', on);
    return () => removeEventListener('themechange', on);
  }, []);
  return theme;
}

const heading = (text) => ({ type: 'heading', props: { level: 3 }, content: text });
const TEMPLATE = [
  heading('Intuition'), { type: 'paragraph' },
  heading('Approach'), { type: 'numberedListItem' },
  heading('Code'), { type: 'codeBlock', props: { language: 'java' } },
  heading('Complexity'), { type: 'paragraph', content: 'Time O( )   Space O( )' },
  heading('Mistakes to avoid'), { type: 'bulletListItem' },
];

export function Note({ id, template }) {
  const [version, setVersion] = useState(0);
  const initial = useMemo(() => current().state.notes[id]?.blocks, [id, version]);
  const theme = useThemeName();
  const ready = useEditor();
  const api = useRef(null);
  const draft = useRef(null);
  const timer = useRef(null);
  const last = useRef(JSON.stringify(initial || []));
  const d = useData();
  const empty = !d.state.notes[id]?.text;

  // Another tab changed this note: show that version, so typing here cannot undo it.
  const stored = d.state.notes[id]?.blocks;
  useEffect(() => {
    const now = JSON.stringify(stored || []);
    if (draft.current || now === last.current) return;
    last.current = now;
    setVersion((v) => v + 1);
  }, [stored]);

  const save = useCallback(() => {
    clearTimeout(timer.current);
    if (!draft.current) return;
    const { blocks, text } = draft.current;
    draft.current = null;
    const exists = current().state.notes[id];
    if (!exists && (id.startsWith('n-') || !text)) return; // deleted meanwhile, or nothing written yet
    const now = JSON.stringify(blocks);
    if (now === last.current) return;
    last.current = now;
    dispatch({ type: 'note.save', id, blocks, text, at: new Date().toISOString() });
  }, [id]);
  const change = useCallback((blocks, text) => {
    draft.current = { blocks: structuredClone(blocks), text };
    clearTimeout(timer.current);
    timer.current = setTimeout(save, 500);
  }, [save]);
  useEffect(() => {
    addEventListener('pagehide', save);
    document.addEventListener('visibilitychange', save);
    return () => { removeEventListener('pagehide', save); document.removeEventListener('visibilitychange', save); save(); };
  }, [save]);

  return html`<div className="note">
    ${template && empty && html`<button type="button" className="btn small" onClick=${() => api.current?.append(TEMPLATE)}>
      <${Sparkles} size=${14} /> Start from a template</button>`}
    ${ready ? html`<${Editor} key=${`${id}/${version}`} initial=${initial} onChange=${change} theme=${theme} uploadFile=${uploadFile} apiRef=${api} />`
      : html`<div className="editor-wait" />`}
  </div>`;
}

// ---- problem page ----------------------------------------------------------------
export function ProblemPage({ id }) {
  const d = useData();
  const p = problemOf(d, id);
  if (!p) return html`<p className="empty">This problem is not in the sheet any more.</p>`;
  const mine = d.state.progress[id] || { status: 'todo' };
  const place = layout(d.sheet).place[id];
  const prop = (name, value) => value && html`<${'div'} key=${name}><dt>${name}</dt><dd>${value}</dd><//>`;
  return html`<article className="problem">
    <h1>${p.title}</h1>
    <dl className="props">
      ${prop('Status', html`<${Segmented} label="Status" value=${mine.status} onChange=${(status) => setStatus(id, status)}
        options=${[['todo', 'To do'], ['doing', 'In progress'], ['done', 'Done']]} />`)}
      ${prop('Section', place ? html`${place.section.label}<span className="faint"> / ${place.group.label}</span>` : 'No longer in the sheet')}
      ${prop('Level', [LEVELS[p.level], p.minutes && `${p.minutes} min`, p.plus && 'takeUforward Plus'].filter(Boolean).join(', '))}
      ${prop('Topics', [...p.topics, ...p.patterns].join(', '))}
      ${prop('Links', html`<span className="link-list"><${Links} p=${p} full /></span>`)}
      ${mine.doneAt && prop('Finished', `${mine.undated ? 'Before ' : ''}${mine.undated ? relativeDay(dayOf(mine.doneAt)).toLowerCase() : relativeDay(dayOf(mine.doneAt))}${SOURCES[mine.source] ? `, from ${SOURCES[mine.source]}` : ''}`)}
      ${mine.review && prop('Next revision', relativeDay(mine.review.due))}
    </dl>
    <${ComplexityPanel} key=${`c${id}`} id=${id} />
    <${Note} key=${id} id=${problemNoteId(id)} template />
  </article>`;
}

// The problems either side of this one in the list on screen, or in the sheet if it is not listed.
function neighbours(id, sheet) {
  let ids = [...new Set([...document.querySelectorAll('main [data-problem]')].map((el) => el.dataset.problem))];
  if (!ids.includes(id)) ids = layout(sheet).order;
  const at = ids.indexOf(id);
  return at < 0 ? [] : [ids[at - 1], ids[at + 1]];
}
export function step(id, by) {
  const next = neighbours(id, current().sheet)[by < 0 ? 0 : 1];
  if (next) openProblem(next);
}

export function Peek({ id, leaving }) {
  const box = useRef(null);
  const [[before, after], setNear] = useState([]);
  useEffect(() => {
    setNear(neighbours(id, current().sheet));
    box.current.scrollTo(0, 0);
    const rows = document.querySelectorAll(`main [data-problem="${CSS.escape(id)}"]`);
    rows.forEach((el) => el.setAttribute('data-current', ''));
    rows[0]?.scrollIntoView({ block: 'nearest' });
    return () => rows.forEach((el) => el.removeAttribute('data-current'));
  }, [id]);
  useEffect(() => {
    if (leaving) return undefined;
    const from = document.activeElement;
    box.current.focus({ preventScroll: true });
    const key = (e) => {
      // The editor uses Escape to close its own menus first.
      if (e.key === 'Escape' && !e.defaultPrevented && !document.querySelector('dialog[open], .bn-suggestion-menu')) closeProblem();
    };
    // The page behind stays usable: a click on another problem shows that one, a click on nothing closes.
    const click = (e) => {
      if (e.target.closest('main') && !e.target.closest('button, a, input, select, textarea, label, summary, [contenteditable], [data-problem]')) closeProblem();
    };
    addEventListener('keydown', key);
    document.addEventListener('click', click);
    return () => {
      removeEventListener('keydown', key);
      document.removeEventListener('click', click);
      if (from?.isConnected) from.focus?.({ preventScroll: true });
    };
  }, [leaving]);
  const arrow = (to, name, Icon, key) => html`<button type="button" className="icon-btn" disabled=${!to} title=${`${name} (${key})`} aria-label=${name} onClick=${() => openProblem(to)}><${Icon} size=${17} /></button>`;
  return html`<div className=${`peek-back ${leaving ? 'leaving' : ''}`} onClick=${closeProblem} />
    <aside className=${`peek ${leaving ? 'leaving' : ''}`} ref=${box} tabIndex=${-1} aria-label="Problem" inert=${leaving}>
      <div className="peek-bar">
        <button type="button" className="icon-btn" title="Close (Esc)" aria-label="Close" onClick=${closeProblem}><${X} size=${17} /></button>
        <a className="icon-btn" href=${`#/problem/${id}`} target="_blank" title="Open in a new tab" aria-label="Open in a new tab" onClick=${() => setTimeout(closeProblem)}><${Maximize2} size=${15} /></a>
        <span className="grow" />
        ${arrow(before, 'Previous problem', ChevronLeft, 'K')}${arrow(after, 'Next problem', ChevronRight, 'J')}
      </div>
      <${ProblemPage} key=${id} id=${id} />
    </aside>`;
}
