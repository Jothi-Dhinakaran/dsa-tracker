// Algebra for growth rates. A rate is a list of terms that are added together. One term holds
// powers and logs of symbols, plus exponentials and factorials: n·log m·2^k is one term.

const term = (over) => ({ p: {}, l: {}, ll: {}, e: [], f: [], ...over });
export const ONE = [term()];
export const of = (id, power = 1) => [term({ p: { [id]: power } })];

const clean = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v));
const addMaps = (a, b) => { const out = { ...a }; for (const k in b) out[k] = (out[k] || 0) + b[k]; return clean(out); };
const keyOf = (t) => JSON.stringify([['p', 'l', 'll'].map((k) => Object.entries(t[k]).sort()), t.e.map((x) => [x.b, x.k]).sort(), t.f.map((x) => x.k).sort()]);
const same = (a, b) => keyOf(a) === keyOf(b);

// Known relations: a tree's height is never more than its number of nodes.
const limits = {};
export const setLimit = (small, big) => { limits[small] = big; };

const superIds = (t) => [...t.e, ...t.f].flatMap((x) => x.ids);
function covers(a, b, relax = true) {
  if (same(a, b)) return true;
  // Every factorial or exponential in b needs an equal or bigger one in a.
  const beats = (x, y) => (x.k === y.k ? (x.b ?? Infinity) >= (y.b ?? Infinity) : y.ids.every((id) => x.ids.includes(id)) && (x.b ?? Infinity) >= (y.b ?? Infinity));
  const supA = [...a.f, ...a.e], supB = [...b.f, ...b.e];
  if (!supB.every((y) => supA.some((x) => beats(x, y)))) return false;
  const strictly = new Set(supA.filter((x) => !supB.some((y) => y.k === x.k && y.b === x.b)).flatMap((x) => x.ids));
  const ids = new Set(['p', 'l', 'll'].flatMap((k) => [...Object.keys(a[k]), ...Object.keys(b[k])]));
  let ok = true;
  for (const id of ids) {
    if (strictly.has(id)) continue;
    const diff = [(a.p[id] || 0) - (b.p[id] || 0), (a.l[id] || 0) - (b.l[id] || 0), (a.ll[id] || 0) - (b.ll[id] || 0)].find((d) => d);
    if (diff < 0) { ok = false; break; }
  }
  if (ok || !relax) return ok;
  const small = Object.keys(b.p).find((id) => limits[id] && !a.p[id]);
  if (!small) return false;
  const p = { ...b.p };
  p[limits[small]] = (p[limits[small]] || 0) + p[small];
  delete p[small];
  return covers(a, { ...b, p });
}

// The smaller of two sizes. Times either of them, it can only reach their product.
const mins = new Map();
export function least(a, b) {
  const [x, y] = [a, b].map((r) => (r.length === 1 ? Object.entries(r[0].p) : []));
  if (x.length !== 1 || y.length !== 1 || x[0][1] !== 1 || y[0][1] !== 1) return a;
  const k = `min(${x[0][0]},${y[0][0]})`;
  mins.set(k, [x[0][0], y[0][0]]);
  return of(k);
}
function settle(t) {
  for (const [k, [a, b]] of mins) {
    if (!t.p[k]) continue;
    if (t.p[k] >= 2) return settle({ ...t, p: addMaps(t.p, { [k]: -2, [a]: 1, [b]: 1 }) });
    const other = t.p[a] > 0 ? b : t.p[b] > 0 ? a : null;
    if (other) return settle({ ...t, p: addMaps(t.p, { [k]: -1, [other]: 1 }) });
  }
  return t;
}

export function add(...rates) {
  const all = [];
  for (const t of rates.flat().map(settle)) if (!all.some((x) => same(x, t))) all.push(t);
  const kept = all.filter((t, i) => !all.some((x, j) => i !== j && covers(x, t) && !(covers(t, x) && i < j)));
  return kept.length ? kept : ONE;
}
export const mul = (...rates) => rates.reduce((a, b) => add(...a.map((x) => b.map((y) => ({
  p: addMaps(x.p, y.p), l: addMaps(x.l, y.l), ll: addMaps(x.ll, y.ll), e: [...x.e, ...y.e], f: [...x.f, ...y.f],
})))), ONE);
export const isOne = (r) => r.length === 1 && same(r[0], ONE[0]);
export const bigger = (a, b) => b.every((t) => a.some((x) => covers(x, t)));
export const div = (a, b) => (b.length === 1 && !b[0].e.length && !b[0].f.length
  ? add(a.map((t) => ({ ...t, p: addMaps(t.p, Object.fromEntries(Object.entries(b[0].p).map(([k, v]) => [k, -v]))) }))) : a);
export const root = (a) => a.map((t) => ({ ...t, p: Object.fromEntries(Object.entries(t.p).map(([k, v]) => [k, v / 2])) }));

const idsOf = (r) => [...new Set(r.flatMap((t) => [...Object.keys(t.p), ...Object.keys(t.l), ...superIds(t)]))];
// Logs of a sum or product keep the whole rate as one symbol, so it prints as log(n·m).
export function log(r) {
  if (isOne(r)) return ONE;
  const [t] = r;
  const ids = Object.keys(t.p);
  if (r.length === 1 && !t.e.length && !t.f.length) {
    if (ids.length === 1) return [term({ l: { [ids[0]]: 1 } })];
    if (!ids.length) return ONE;
  }
  if (r.length === 1 && t.e.length === 1 && !ids.length) return t.e[0].x; // log of 2^n
  return [term({ l: { [compound(r)]: 1 } })];
}
const compounds = new Map();
function compound(r) {
  const k = `(${r.map(keyOf).sort().join('+')})`;
  compounds.set(k, r);
  return k;
}
export const logLog = (r) => (r.length === 1 && Object.keys(r[0].p).length === 1 ? [term({ ll: { [Object.keys(r[0].p)[0]]: 1 } })] : log(r));
export const power = (base, r) => (isOne(r) ? ONE : [term({ e: [{ b: base, x: r, k: r.map(keyOf).sort().join('+'), ids: idsOf(r) }] })]);
export const factorial = (r) => (isOne(r) ? ONE : [term({ f: [{ x: r, k: r.map(keyOf).sort().join('+'), ids: idsOf(r) }] })]);
// Highest power of any symbol, used for divide and conquer.
export const degree = (r) => Math.max(...r.map((t) => (t.e.length || t.f.length ? Infinity : Object.values(t.p).reduce((a, b) => a + b, 0))));

export function symbols(r) {
  return [...new Set(r.flatMap((t) => [
    ...['p', 'l', 'll'].flatMap((k) => Object.keys(t[k])).flatMap((id) => (compounds.has(id) ? symbols(compounds.get(id)) : mins.get(id) || [id])),
    ...[...t.e, ...t.f].flatMap((x) => [...symbols(x.x), ...(typeof x.b === 'string' ? [x.b] : [])]),
  ]))];
}

const SUP = { 2: '²', 3: '³' };
function formatTerm(t, name) {
  const up = [], down = [];
  // n·m·k first, longer names such as amount after them.
  const rank = (id) => { const i = 'nmk'.indexOf(name(id)); return i < 0 || name(id).length > 1 ? 3 + name(id).length : i; };
  for (const [id, p] of Object.entries(t.p).sort((a, b) => rank(a[0]) - rank(b[0]))) {
    const n = name(id), q = Math.abs(p);
    (p < 0 ? down : up).push(q === 1 ? n : q === 0.5 ? `√${n}` : `${n}${SUP[q] || `^${q}`}`);
  }
  const inner = (x) => { const s = format(x, name); return /^[\w]+$/.test(s) ? s : `(${s})`; };
  const logs = [];
  for (const [id, q] of Object.entries(t.l)) logs.push(`log${SUP[q] || ''}${compounds.has(id) ? inner(compounds.get(id)) : ` ${name(id)}`}`);
  for (const id of Object.keys(t.ll)) logs.push(`log log ${name(id)}`);
  const big = [...t.e.map((x) => `${typeof x.b === 'string' ? name(x.b) : x.b}^${inner(x.x)}`), ...t.f.map((x) => `${inner(x.x)}!`)];
  const top = [[...up, ...big].join('·'), logs.join(' ')].filter(Boolean).join(' ') || '1';
  return down.length ? `${top} / ${down.join('·')}` : top;
}
export function format(r, name) {
  // (n + m) log(n + m) reads better than multiplying it out.
  if (r.length > 1) {
    const parts = r.map((t) => { const ids = Object.keys(t.p); return ids.length === 1 && t.p[ids[0]] === 1 ? [ids[0], { ...t, p: {} }] : null; });
    if (parts.every(Boolean) && parts.every((x) => same(x[1], parts[0][1])) && !same(parts[0][1], ONE[0])) {
      return `(${parts.map((x) => name(x[0])).join(' + ')})${/^log/.test(formatTerm(parts[0][1], name)) ? ' ' : '·'}${formatTerm(parts[0][1], name)}`;
    }
  }
  // Plain sizes read n + m, whichever came first in the code.
  const place = (t) => 'nmkVE'.indexOf(formatTerm(t, name));
  const list = r.every((t) => formatTerm(t, name).length === 1 && place(t) >= 0) ? [...r].sort((a, b) => place(a) - place(b)) : r;
  return list.map((t) => formatTerm(t, name)).join(' + ');
}

// Which well-known curve a rate is closest to, for the chart.
export function shape(r) {
  if (r.some((t) => t.f.length)) return 'n!';
  if (r.some((t) => t.e.length)) return '2^n';
  const deg = degree(r);
  const logs = r.some((t) => Object.values(t.p).reduce((a, b) => a + b, 0) === deg && (Object.keys(t.l).length || Object.keys(t.ll).length));
  if (deg <= 0) return logs || r.some((t) => Object.keys(t.l).length) ? 'log n' : '1';
  if (deg < 1) return '√n';
  if (deg === 1) return logs ? 'n log n' : 'n';
  return deg <= 2 ? 'n²' : 'n³';
}
