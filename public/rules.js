// Every change to your data goes through `apply`. The browser runs it for instant
// feedback and the server runs the same code to save it, so the two cannot disagree.

export const emptyState = () => ({
  version: 1,
  settings: { leetcodeUser: '', dailyGoal: 3, theme: 'system' },
  // problemId -> { status, doneAt, source, undated, review: { stage, due }, reviews: [date] }
  // `undated` means it was finished at some unknown time before doneAt.
  progress: {},
  // The ticks on takeUforward when we last looked. Paused when too many vanished at once.
  takeuforward: { seen: null, checkedAt: null, paused: false, linked: false },
  tasks: [],    // { id, date, text, problemId, done, doneAt }
  routines: [], // { id, text, days: [0-6], from, until, done: { date: true } }
  notes: {},    // id -> { id, title, blocks, text, createdAt, updatedAt }
});

// Days until each review, after finishing a problem and after each successful recall.
export const REVIEW_DAYS = [3, 7, 21, 60];

const pad = (n) => String(n).padStart(2, '0');
export const dayOf = (d = new Date()) => {
  d = new Date(d);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
export const addDays = (day, n) => {
  const [y, m, d] = day.split('-').map(Number);
  return dayOf(new Date(y, m - 1, d + n));
};
export const weekday = (day) => new Date(`${day}T12:00`).getDay();
export const isDay = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(new Date(`${s}T12:00`).getTime());

export const problemNoteId = (id) => `p-${id}`;
export const dayNoteId = (day) => `d-${day}`;

const without = (obj, key) => { const { [key]: _, ...rest } = obj; return rest; };
const edit = (list, id, fn) => list.map((x) => (x.id === id ? fn(x) : x));

// More ticks than this vanishing at once means another account or a broken page, not un-ticking.
const MAX_UNTICKS = 10;
const REVISIONS_PER_DAY = 3;

const ops = {
  // `done` is every problem ticked on takeUforward right now. Whatever changed there since
  // last time is applied here; `takeuforwardPush` then finds what is left to change there.
  'takeuforward.sync'(s, { done, at, reviewable }) {
    if (!done.length) return s;
    const { seen, checkedAt } = s.takeuforward;
    const before = new Set(seen || []);
    const now = new Set(done);
    const gone = [...before].filter((id) => !now.has(id));
    if (gone.length > MAX_UNTICKS) return { ...s, takeuforward: { ...s.takeuforward, paused: true } };
    const canReview = new Set(reviewable);
    // Ticks carry no date. Trust "now" only if we looked recently.
    const undated = !seen || Date.parse(at) - Date.parse(checkedAt) > 36 * 3_600_000;
    const progress = { ...s.progress };
    let spread = 0;
    for (const id of now) {
      const old = progress[id];
      if (before.has(id) || old?.status === 'done' || (!seen && old?.clearedAt)) continue;
      const wait = undated ? Math.floor(spread / REVISIONS_PER_DAY) : 0;
      const review = canReview.has(id) ? { stage: 0, due: addDays(dayOf(at), REVIEW_DAYS[0] + wait) } : null;
      if (review) spread++;
      progress[id] = { status: 'done', doneAt: at, source: 'takeuforward', ...(undated && { undated }), review, reviews: old?.reviews || [] };
    }
    for (const id of gone) {
      if (progress[id]?.status === 'done') progress[id] = { status: 'todo', clearedAt: at, reviews: progress[id].reviews || [] };
    }
    return { ...s, progress, takeuforward: { seen: [...now], checkedAt: at, paused: false, linked: true } };
  },
  // Start over: keep every tick from both sides.
  'takeuforward.merge'(s) { return { ...s, takeuforward: { seen: null, checkedAt: null, paused: false, linked: true } }; },
  'progress.set'(s, { id, status, at, source = 'you', reviewable = true }) {
    const old = s.progress[id] || {};
    if (status === 'done') {
      if (old.status === 'done') return s;
      const { undated, ...rest } = old;
      const next = { ...rest, status, doneAt: at, source, reviews: old.reviews || [] };
      next.review = reviewable ? { stage: 0, due: addDays(dayOf(at), REVIEW_DAYS[0]) } : null;
      return { ...s, progress: { ...s.progress, [id]: next } };
    }
    // Remember when it was un-ticked so an old LeetCode submission does not tick it again.
    const next = { status, reviews: old.reviews || [], ...(old.status === 'done' ? { clearedAt: at } : old.clearedAt && { clearedAt: old.clearedAt }) };
    const keep = status !== 'todo' || next.clearedAt || next.reviews.length;
    return { ...s, progress: keep ? { ...s.progress, [id]: next } : without(s.progress, id) };
  },
  'review.grade'(s, { id, remembered, day }) {
    const p = s.progress[id];
    if (p?.status !== 'done' || !p.review || p.review.due > day) return s;
    const stage = remembered ? (p.review?.stage ?? 0) + 1 : 0;
    const review = !remembered ? { stage: 0, due: addDays(day, 1) }
      : stage < REVIEW_DAYS.length ? { stage, due: addDays(day, REVIEW_DAYS[stage]) } : null;
    return { ...s, progress: { ...s.progress, [id]: { ...p, review, reviews: [...(p.reviews || []), day] } } };
  },
  'progress.restore'(s, { id, value }) {
    return { ...s, progress: value ? { ...s.progress, [id]: value } : without(s.progress, id) };
  },
  'task.add'(s, { task }) {
    if (s.tasks.some((t) => t.id === task.id || (task.problemId && t.problemId === task.problemId && t.date === task.date))) return s;
    const { id, date, text = '', problemId = null, done = false, doneAt = null } = task;
    return { ...s, tasks: [...s.tasks, { id, date, text: String(text).slice(0, 500), problemId, done, doneAt }] };
  },
  'task.edit'(s, { id, text }) { return { ...s, tasks: edit(s.tasks, id, (t) => ({ ...t, text: String(text).slice(0, 500) })) }; },
  'task.toggle'(s, { id, done, at }) { return { ...s, tasks: edit(s.tasks, id, (t) => ({ ...t, done, doneAt: done ? at : null })) }; },
  'task.move'(s, { ids, date }) { return { ...s, tasks: s.tasks.map((t) => (ids.includes(t.id) ? { ...t, date } : t)) }; },
  'task.delete'(s, { id }) { return { ...s, tasks: s.tasks.filter((t) => t.id !== id) }; },
  'routine.add'(s, { routine }) {
    if (s.routines.some((r) => r.id === routine.id)) return s;
    const { id, text, days, from } = routine;
    return { ...s, routines: [...s.routines, { id, text: String(text).slice(0, 500), days, from, until: null, done: {} }] };
  },
  'routine.toggle'(s, { id, day, done }) {
    return { ...s, routines: edit(s.routines, id, (r) => ({ ...r, done: done ? { ...r.done, [day]: true } : without(r.done, day) })) };
  },
  // Stops it from `day` on; earlier days keep their history.
  'routine.stop'(s, { id, day }) {
    return { ...s, routines: s.routines.flatMap((r) => (r.id !== id ? [r] : r.from >= day ? [] : [{ ...r, until: day }])) };
  },
  'routine.restore'(s, { routine }) {
    return { ...s, routines: [...s.routines.filter((r) => r.id !== routine.id), routine] };
  },
  'note.save'(s, { id, title, blocks, text, at }) {
    const old = s.notes[id] || { id, title: '', blocks: [], text: '', createdAt: at };
    const note = { ...old, updatedAt: at };
    if (title !== undefined) note.title = String(title).slice(0, 300);
    if (blocks !== undefined) { note.blocks = blocks; note.text = text || ''; }
    return { ...s, notes: { ...s.notes, [id]: note } };
  },
  'note.delete'(s, { id }) { return { ...s, notes: without(s.notes, id) }; },
  'settings.set'(s, { patch }) {
    const allowed = Object.fromEntries(Object.entries(patch).filter(([k]) => k in s.settings));
    if ('dailyGoal' in allowed) allowed.dailyGoal = Math.min(20, Math.max(1, Math.round(Number(allowed.dailyGoal)) || 3));
    if ('leetcodeUser' in allowed) allowed.leetcodeUser = cleanLeetcodeUser(allowed.leetcodeUser);
    return { ...s, settings: { ...s.settings, ...allowed } };
  },
};

// The tracker opens only once at least one account is linked.
export const isLinked = (s) => !!(s.settings.leetcodeUser || s.takeuforward.linked || s.takeuforward.seen);

export function cleanLeetcodeUser(value) {
  const name = String(value || '').trim().replace(/^https?:\/\/(www\.)?leetcode\.com\/(u\/)?/i, '').replace(/[/?#].*$/, '').replace(/^@/, '');
  return /^[\w.-]{1,60}$/.test(name) ? name : '';
}

const UNSAFE = new Set(['__proto__', 'constructor', 'prototype']);
export function apply(state, op) {
  if (!op || !Object.hasOwn(ops, op.type)) throw new Error(`Unknown change: ${op?.type}`);
  if (UNSAFE.has(op.id)) throw new Error('Invalid id');
  return ops[op.type](state, op);
}

// What takeUforward still needs to match the tracker, with where to find each row on its page.
// Un-ticks are sent only for problems you un-ticked, never just because they are not done here.
export function takeuforwardPush(state, sheet) {
  const { seen, paused } = state.takeuforward;
  if (!seen || paused) return [];
  const there = new Set(seen);
  const out = new Map();
  for (const section of sheet.sections) for (const group of section.groups) for (const id of group.items) {
    const mine = state.progress[id];
    const tick = mine?.status === 'done';
    if (tick === there.has(id) || (!tick && !mine?.clearedAt)) continue;
    out.set(id, { id, tick, section: section.label, group: group.label });
  }
  return [...out.values()];
}

// Turns accepted LeetCode submissions into changes for sheet problems that are not done yet.
export function leetcodeOps(state, sheet, submissions) {
  const bySlug = new Map();
  for (const p of Object.values(sheet.problems)) {
    const slug = /leetcode\.com\/problems\/([a-z0-9-]+)/i.exec(p.leetcode || '')?.[1].toLowerCase();
    if (slug) bySlug.set(slug, [...(bySlug.get(slug) || []), p]);
  }
  const out = new Map();
  for (const sub of [...submissions].sort((a, b) => a.timestamp - b.timestamp)) {
    const at = new Date(Number(sub.timestamp) * 1000).toISOString();
    for (const p of bySlug.get(sub.titleSlug) || []) {
      const mine = state.progress[p.id];
      if (out.has(p.id) || mine?.status === 'done' || (mine?.clearedAt && mine.clearedAt >= at)) continue;
      out.set(p.id, { type: 'progress.set', id: p.id, status: 'done', at, source: 'leetcode', reviewable: true });
    }
  }
  return [...out.values()];
}
