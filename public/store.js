import { apply, dayOf, addDays, weekday, takeuforwardPush } from './rules.js';
import { useSyncExternalStore } from './vendor/ui.js';

// ---- live data ---------------------------------------------------------------
let data = { ready: false, error: null, offline: false, busy: [] };
let pending = [];
let sending = false;
let edits = 0;
const listeners = new Set();
const set = (patch) => { data = { ...data, ...patch }; listeners.forEach((f) => f()); };

export const useData = () => useSyncExternalStore((f) => (listeners.add(f), () => listeners.delete(f)), () => data);
export const current = () => data;
export const newId = () => crypto.randomUUID().slice(0, 13);

export function dispatch(...list) {
  edits++;
  pending.push(...list);
  set({ state: list.reduce(apply, data.state) });
  flush();
}

async function flush() {
  if (sending || !pending.length) return;
  sending = true;
  const batch = pending.slice();
  try {
    const body = JSON.stringify(batch);
    // keepalive lets the last save finish if the tab is closed; browsers cap it at 64 KB.
    const res = await fetch('/api/ops', { method: 'POST', body, keepalive: new Blob([body]).size < 60_000 });
    const reply = await res.json();
    if (!res.ok) throw new Error(reply.error);
    pending.splice(0, batch.length);
    const missed = reply.before !== data.rev;
    set({ rev: reply.rev, offline: false, busy: reply.busy });
    sending = false;
    tellExtension();
    if (pending.length) flush();
    else if (missed || reply.busy.length) refresh();
  } catch (e) {
    sending = false;
    set({ offline: e instanceof TypeError ? 'stopped' : e.message });
    setTimeout(flush, 3000);
  }
}

export const SOURCES = { leetcode: 'LeetCode', takeuforward: 'takeUforward' };

function accept(next) {
  const before = data.state;
  const fresh = before ? Object.keys(next.state.progress).filter((id) =>
    next.state.progress[id].status === 'done' && next.state.progress[id].source !== 'you' && before.progress[id]?.status !== 'done') : [];
  set({ ...next, sync: next.sync, busy: next.sync.busy, ready: true, error: null, offline: false });
  window.applyTheme(next.state.settings.theme);
  tellExtension();
  if (fresh.length) {
    const from = [...new Set(fresh.map((id) => SOURCES[next.state.progress[id].source]))].join(' and ');
    toast(`Synced from ${from}: ${fresh.length === 1 ? next.sheet.problems[fresh[0]]?.title : `${fresh.length} marked done`}`);
  }
}

export async function refresh(focus) {
  const mark = edits;
  try {
    const res = await fetch(`/api/state?rev=${data.rev || 0}${focus ? '&focus' : ''}`);
    const next = await res.json();
    if (!res.ok) throw new Error(next.error);
    if (!next.state) set({ busy: next.busy, offline: pending.length ? data.offline : false });
    else if (mark === edits && !pending.length) accept(next);
    if ((next.busy || next.sync?.busy)?.length) setTimeout(refresh, 1500); // a sync is running, pick up its result
  } catch (e) {
    if (data.ready) set({ offline: 'stopped' });
    else set({ error: 'The tracker server is not answering. Start it again, then reload this page.' });
  }
}

export async function syncNow() {
  set({ busy: ['sheet', 'leetcode'] });
  try {
    const res = await fetch('/api/sync', { method: 'POST' });
    const next = await res.json();
    if (!res.ok) throw new Error(next.error);
    if (!pending.length) accept(next);
    const problem = next.sync.sheet.error || (next.state.settings.leetcodeUser && next.sync.leetcode.error);
    toast(problem || 'Everything is up to date');
  } catch { set({ busy: [], offline: 'stopped' }); }
}

// Resolves to an error message, or null once the account is linked.
export async function linkLeetcode(leetcodeUser) {
  try {
    const res = await fetch('/api/link', { method: 'POST', body: JSON.stringify({ leetcodeUser }) });
    const next = await res.json();
    if (!res.ok) return next.error;
    if (pending.length) refresh(); else accept(next);
    return null;
  } catch { return 'The tracker has stopped. Start it again, then try once more.'; }
}

// ---- browser extension ---------------------------------------------------------
// Tells the extension when takeUforward has something new to pick up. Each set of changes is
// announced once, so a row the sheet cannot change does not go back and forth forever.
let announced = '';
function tellExtension() {
  if (pending.length || !data.sheet) return;
  const changes = takeuforwardPush(data.state, data.sheet).map((c) => `${c.id}${c.tick}`).join();
  if (changes && changes !== announced) postMessage('dsa-tracker:changed', location.origin);
  announced = changes;
}
addEventListener('message', (e) => {
  if (e.source !== window || e.origin !== location.origin) return;
  if (e.data === 'dsa-tracker:refresh') refresh();
  if (e.data === 'dsa-tracker:ready') { announced = ''; set({ extension: true }); if (data.ready) tellExtension(); }
});

refresh();
setInterval(() => { if (!document.hidden) refresh(); }, 30_000);
addEventListener('focus', () => refresh(true));
addEventListener('beforeunload', (e) => { if (pending.length) e.preventDefault(); });

// ---- toasts ------------------------------------------------------------------
let toasts = [];
const toastListeners = new Set();
const setToasts = (next) => { toasts = next; toastListeners.forEach((f) => f()); };
export const useToasts = () => useSyncExternalStore((f) => (toastListeners.add(f), () => toastListeners.delete(f)), () => toasts);
export const dropToast = (id) => setToasts(toasts.filter((t) => t.id !== id));
export function toast(text, undo) {
  const id = newId();
  setToasts([...toasts.slice(-2), { id, text, undo }]);
  setTimeout(() => dropToast(id), undo ? 7000 : 4500);
}

// ---- where we are ------------------------------------------------------------
const parse = () => {
  const [path, query] = (location.hash.slice(2) || 'today').split('?');
  const [view, arg] = path.split('/');
  return { view, arg: arg ? decodeURIComponent(arg) : null, open: new URLSearchParams(query).get('open') };
};
let route = parse();
let shownHash = location.hash;
const routeListeners = new Set();
const setRoute = (next) => { route = next; routeListeners.forEach((f) => f()); };
const readRoute = () => {
  if (location.hash === shownHash) return;
  shownHash = location.hash;
  setRoute(parse());
};
addEventListener('hashchange', readRoute);
addEventListener('popstate', readRoute);
export const useRoute = () => useSyncExternalStore((f) => (routeListeners.add(f), () => routeListeners.delete(f)), () => route);
function visit(path, state = null, replace = false) {
  if (location.hash === `#/${path}`) return;
  history[replace ? 'replaceState' : 'pushState'](state, '', `#/${path}`);
  readRoute();
}
export const go = (path) => visit(path);
const here = () => route.view + (route.arg ? `/${encodeURIComponent(route.arg)}` : '');
// The side panel is one step in the history however many problems you look through in it, so
// Back closes it and never opens it again.
export function openProblem(id) {
  const recent = [id, ...recentProblems().filter((x) => x !== id)].slice(0, 5);
  localStorage.setItem('recent-problems', JSON.stringify(recent));
  visit(`${here()}?open=${id}`, route.open ? history.state : { panel: true }, !!route.open);
}
export function closeProblem() {
  if (!route.open) return;
  if (!history.state?.panel) { visit(here(), null, true); return; }
  setRoute({ ...route, open: null }); // at once, the address follows
  history.back();
}
export const openId = () => route.open;
export function recentProblems() { try { return JSON.parse(localStorage.getItem('recent-problems')) || []; } catch { return []; } }

// ---- questions about the data --------------------------------------------------
export const problemOf = (d, id) => d.sheet.problems[id] || d.sheet.retired?.[id];
export const isDone = (state, id) => state.progress[id]?.status === 'done';
export const taskDone = (state, t) => (t.problemId ? isDone(state, t.problemId) : t.done);

const cache = new WeakMap();
// Sheet order plus where each problem lives. `entries` can list a problem twice, as the
// sheet itself does, so totals match takeUforward's.
export function layout(sheet) {
  if (!cache.has(sheet)) {
    const order = [], place = {}, entries = [];
    for (const s of sheet.sections) for (const g of s.groups) for (const id of g.items) {
      entries.push(id);
      if (!place[id]) { place[id] = { section: s, group: g }; order.push(id); }
    }
    cache.set(sheet, { order, place, entries });
  }
  return cache.get(sheet);
}

// Carries on from wherever you last finished something, so starting mid-sheet works too.
export function upNext(d, count, skip = new Set()) {
  const { order } = layout(d.sheet);
  const { progress } = d.state;
  let last = -1, lastAt = '';
  order.forEach((id, i) => { const p = progress[id]; if (p?.status === 'done' && p.doneAt >= lastAt) { last = i; lastAt = p.doneAt; } });
  const rotated = [...order.slice(last + 1), ...order.slice(0, last + 1)];
  const open = rotated.filter((id) => !isDone(d.state, id) && !skip.has(id));
  return [...open.filter((id) => progress[id]?.status === 'doing'), ...open.filter((id) => progress[id]?.status !== 'doing')].slice(0, count);
}

export function sectionCount(state, section) {
  const ids = section.groups.flatMap((g) => g.items);
  return { done: ids.filter((id) => isDone(state, id)).length, total: ids.length };
}

export const routinesOn = (state, day) => state.routines.filter((r) => r.from <= day && (!r.until || day < r.until) && r.days.includes(weekday(day)));

export function dueReviews(state, day) {
  return Object.entries(state.progress)
    .filter(([, p]) => p.status === 'done' && p.review && p.review.due <= day)
    .sort((a, b) => a[1].review.due.localeCompare(b[1].review.due)).map(([id]) => id);
}

// day -> { solved: [ids], reviewed: n, tasks: n }
export function activity(state) {
  const days = {};
  const at = (day) => (days[day] ||= { solved: [], reviewed: 0, tasks: 0 });
  for (const [id, p] of Object.entries(state.progress)) {
    if (p.status === 'done' && !p.undated) at(dayOf(p.doneAt)).solved.push(id);
    for (const day of p.reviews || []) at(day).reviewed++;
  }
  for (const t of state.tasks) if (!t.problemId && t.done) at(dayOf(t.doneAt)).tasks++;
  for (const r of state.routines) for (const day of Object.keys(r.done)) at(day).tasks++;
  return days;
}

// Today only counts once something is done, but an empty today does not break the streak.
export function streak(days, today) {
  let day = days[today] ? today : addDays(today, -1), n = 0;
  while (days[day]) { n++; day = addDays(day, -1); }
  return n;
}

// ---- actions used in several places ---------------------------------------------
export function setStatus(id, status, day) {
  const today = dayOf();
  const at = day && day < today ? new Date(`${day}T20:00`).toISOString() : new Date().toISOString();
  dispatch({ type: 'progress.set', id, status, at, reviewable: problemOf(data, id)?.kind === 'problem' });
}
// With Undo, because one key is enough to grade.
export function gradeReview(id, remembered) {
  const value = data.state.progress[id];
  dispatch({ type: 'review.grade', id, remembered, day: dayOf() });
  const due = data.state.progress[id].review?.due;
  const days = due && Math.round((new Date(`${due}T12:00`) - new Date(`${dayOf()}T12:00`)) / 864e5);
  toast(!due ? 'Remembered. That was its last revision' : `${remembered ? 'Remembered' : 'Forgot'}. Back ${days === 1 ? 'tomorrow' : `in ${days} days`}`,
    () => dispatch({ type: 'progress.restore', id, value }));
}
export function setTheme(theme) {
  const change = () => { dispatch({ type: 'settings.set', patch: { theme } }); window.applyTheme(theme); };
  if (document.startViewTransition && !document.hidden) document.startViewTransition(change); else change();
}
export function planProblem(id, date) {
  dispatch({ type: 'task.add', task: { id: newId(), date, problemId: id } });
}
