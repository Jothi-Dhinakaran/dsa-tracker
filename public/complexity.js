// Estimates the time and extra space of a solution by reading its code. Nothing is run and
// nothing leaves the page. It follows how often loops run, how recursion branches and what
// gets allocated. Where it has to guess, the result says so.
import { parseCode, detectLanguage, LANGUAGES } from './code-parser.js';
import { least, ONE, of, add, mul, div, log, logLog, root, power, factorial, isOne, bigger, degree, format, symbols, shape, setLimit } from './growth.js';

export { LANGUAGES, detectLanguage };

const num = (mag, more) => ({ k: 'num', mag, ...more });
const coll = (size, inner, more) => ({ k: 'coll', size, inner, ...more });
const id = (n) => ({ t: 'id', n });

const NUMBERS = /^(int|long|short|byte|double|float|bool|boolean|char|Integer|Long|Short|Double|Float|Boolean|Character|unsigned|signed|size_t|ll|number|int64_t|int32_t|uint\w*|BigInteger)$/;
const CHARS = /^(char|Character)$/;
const STRINGS = /^(String|string|str|StringBuilder|StringBuffer|CharSequence)$/;
const HEAPS = /priority_?queue|heap/i;
const TREES = /^(TreeMap|TreeSet|SortedDict|SortedList|SortedSet|map|set|multiset|multimap)$/;
const HASHES = /^(Hash|Linked|Concurrent)?\w*(Map|Set)$|^unordered_|^(Counter|defaultdict|DefaultDict|dict|Dict|OrderedDict|set|Set|frozenset)$/;
const LISTS = /^(ArrayList|List|LinkedList|vector|Vector|Stack|stack|Queue|queue|Deque|deque|ArrayDeque|array|Array|list|Iterable|Collection|Sequence|Tuple|tuple|forward_list)$/;
const GRAPHS = /^(adj\w*|graph|g|neighbou?rs|tree)$/i;

const GROW = new Set(['add', 'push', 'push_back', 'append', 'appendleft', 'offer', 'offerLast', 'offerFirst', 'addLast', 'addFirst', 'put', 'insert', 'emplace', 'emplace_back', 'push_front', 'unshift', 'addAll', 'extend', 'update', 'set', 'putIfAbsent', 'computeIfAbsent', 'merge', 'setdefault', 'enqueue', 'insertLast']);
const POP = new Set(['pop', 'poll', 'pop_back', 'pop_front', 'popleft', 'remove', 'removeLast', 'removeFirst', 'pollFirst', 'pollLast', 'shift', 'erase', 'delete', 'discard', 'deleteCharAt', 'setLength', 'dequeue', 'popitem']);
const PEEK = new Set(['get', 'at', 'front', 'back', 'top', 'peek', 'pop', 'poll', 'charAt', 'getOrDefault', 'first', 'last', 'getFirst', 'getLast', 'peekFirst', 'peekLast', 'pollFirst', 'pollLast', 'removeFirst', 'removeLast', 'popleft', 'shift', 'charCodeAt', 'codePointAt']);
const SAME = new Set(['toCharArray', 'clone', 'copy', 'split', 'substring', 'substr', 'slice', 'keySet', 'entrySet', 'values', 'keys', 'items', 'entries', 'toArray', 'toString', 'reverse', 'sort', 'fill', 'concat', 'trim', 'toLowerCase', 'toUpperCase', 'lower', 'upper', 'filter', 'map', 'stream', 'strip', 'begin', 'end', 'rbegin', 'rend', 'cbegin', 'cend', 'join', 'boxed', 'mapToInt', 'chars', 'flat', 'replace', 'replaceAll', 'most_common', 'elements', 'reversed', 'sorted', 'iterator', 'append', 'str', 'collect', 'subList', 'add', 'str', 'data', 'c_str']);
const SCANS = new Set(['indexOf', 'lastIndexOf', 'reverse', 'fill', 'join', 'slice', 'splice', 'concat', 'toCharArray', 'toString', 'toArray', 'split', 'replace', 'replaceAll', 'trim', 'strip', 'index', 'clone', 'copy', 'toLowerCase', 'toUpperCase', 'lower', 'upper', 'substring', 'substr', 'filter', 'map', 'forEach', 'reduce', 'some', 'every', 'includes', 'unshift', 'find', 'findIndex', 'equals', 'contentEquals', 'most_common', 'startsWith', 'removeAll', 'containsAll', 'retainAll', 'subList', 'assign', 'swap_ranges', 'hashCode', 'flat', 'stream', 'chars', 'isalnum', 'str']);
const COPIES = new Set(['slice', 'concat', 'toCharArray', 'toString', 'toArray', 'split', 'replace', 'replaceAll', 'clone', 'copy', 'toLowerCase', 'toUpperCase', 'lower', 'upper', 'substring', 'substr', 'filter', 'map', 'join', 'trim', 'strip', 'str', 'flat']);
const FREE_SCANS = new Set(['max_element', 'min_element', 'minmax_element', 'accumulate', 'reverse', 'unique', 'next_permutation', 'prev_permutation', 'fill', 'memset', 'iota', 'rotate', 'nth_element', 'count', 'count_if', 'find', 'find_if', 'copy', 'strlen', 'max', 'min', 'sum', 'any', 'all', 'list', 'set', 'dict', 'tuple', 'Counter', 'reversed', 'heapify', 'make_heap', 'deque', 'frozenset', 'copyOf', 'copyOfRange', 'asList', 'stream', 'equals', 'valueOf', 'merge', 'inplace_merge', 'nCopies', 'swap_ranges', 'str', 'map', 'from', 'remove', 'transform', 'is_sorted', 'stable_partition', 'partition', 'array_equal', 'frequency', 'deepcopy', 'copy_n', 'String', 'string']);
const FREE_COPIES = new Set(['list', 'set', 'dict', 'tuple', 'Counter', 'deque', 'frozenset', 'copyOf', 'copyOfRange', 'valueOf', 'sorted', 'deepcopy', 'from', 'copy']);
const SEARCHES = new Set(['binary_search', 'lower_bound', 'upper_bound', 'equal_range', 'binarySearch', 'bisect', 'bisect_left', 'bisect_right', 'insort', 'insort_left']);
const LOG_OPS = new Set([...GROW, ...POP, 'get', 'containsKey', 'contains', 'find', 'count', 'floorKey', 'ceilingKey', 'floor', 'ceiling', 'higher', 'lower', 'higherKey', 'lowerKey', 'lower_bound', 'upper_bound', 'getOrDefault', 'floorEntry', 'ceilingEntry', 'pollFirstEntry', 'pollLastEntry']);
const PIECES = new Set(['substring', 'substr', 'slice', 'subList']);
const EACH = new Set(['forEach', 'map', 'filter', 'reduce', 'some', 'every', 'find', 'findIndex', 'flatMap', 'reduceRight', 'from']);
const HEAP_FNS = { heappush: 'push', heappop: 'pop', heapreplace: 'both', heappushpop: 'both' };

const walkTree = (e, fn) => {
  if (!e || typeof e !== 'object') return;
  if (Array.isArray(e)) { for (const x of e) walkTree(x, fn); return; }
  if (e.t && fn(e) === false) return;
  for (const k of ['a', 'b', 'c', 'o', 'i', 'f', 'e', 'v', 'args', 'items', 'body', 'iter', 'init', 'fors', 'conds', 'dims']) if (e[k] && typeof e[k] === 'object') walkTree(e[k], fn);
};
const mentions = (e, name) => { let hit = false; walkTree(e, (x) => { if (x.t === 'id' && x.n === name) hit = true; return !hit; }); return hit; };
const some = (e, test) => { let hit = false; walkTree(e, (x) => { if (test(x)) hit = true; return !hit; }); return hit; };
const keyOf = (e) => JSON.stringify(e, (k, v) => (k === 'line' || k === 'field' ? undefined : v));
const calledName = (e) => (e?.t === 'call' ? (e.f.t === 'mem' ? e.f.p : e.f.n) : null);
const rootName = (e) => { while (e && e.t !== 'id') e = e.t === 'mem' || e.t === 'idx' || e.t === 'slice' ? e.o : e.t === 'call' && e.f.t === 'mem' ? e.f.o : null; return e || null; };
const splitOn = (e, ...ops) => (e?.t === 'bin' && ops.includes(e.op) ? [...splitOn(e.a, ...ops), ...splitOn(e.b, ...ops)] : e ? [e] : []);
const unwrap = (e) => { while (e?.t === 'call' && e.args.length === 1 && ['floor', 'trunc', 'int', 'parseInt', 'ceil', 'round', 'abs'].includes(calledName(e))) [e] = e.args; return e; };
const TEXT_OPS = new Set(['split', 'toLowerCase', 'toUpperCase', 'charAt', 'charCodeAt', 'toCharArray', 'strip', 'lower', 'upper', 'trim', 'isalnum', 'substring', 'substr']);
const reads = (e) => some(e, (x) => /^(next(Int|Long|Line|Double)?|readLine|input|prompt|readInt)$/.test(calledName(x) || ''));
const INDEXES = /^(i|j|k|l|r|lo|hi|low|high|left|right|st|start|end|ind|idx|index|pos|curr?|row|col|begin|[a-z]*(Index|Idx|_index|_idx))$/;
const isConst = (e) => e?.t === 'num' || (e?.t === 'id' && /^[A-Z][A-Z\d_]+$/.test(e.n)) || (e?.t === 'un' && e.op === '-' && isConst(e.a));

class Analysis {
  constructor(code, lang) {
    this.lang = lang;
    const { body, skipped, unclosed } = parseCode(code, lang);
    this.unclosed = unclosed;
    this.skipped = skipped;
    this.fns = [];
    this.global = { name: '', params: [], body: [], vars: new Map(), parent: null, calls: [], returns: [], swaps: [], ifs: [], nodes: [], global: true };
    this.syms = new Map();
    this.ctxs = new Map();
    this.stack = [];
    this.reasons = new Map();
    this.doubts = new Map();
    this.epoch = 0;
    this.cuts = 0;
    this.register(body, null, this.global.body);
    if (!this.fns.length && this.global.body.length) {
      this.fns.push({ ...this.newFn('', [], this.global.body, 1, null), loose: true });
      this.global.body = [];
    }
    this.globalCtx = { fn: this.global, args: {}, iters: new Map(), visits: ONE };
    this.ctxs.set(this.global, this.globalCtx);
    for (const fn of [this.global, ...this.fns]) this.declare(fn);
    for (const fn of [this.global, ...this.fns]) this.walk(fn.body, fn, [], []);
    for (let pass = 0; pass < 3; pass++) for (const fn of this.fns) for (const c of fn.calls) {
      if (c.to === fn) continue;
      c.to.params.forEach((p, i) => {
        const v = this.find(c.e.args[i], fn), inner = c.to.vars.get(p.name);
        if (!v || !inner?.param) return;
        for (const k of ['grows', 'pops', 'inner']) for (const r of inner[k]) if (!v[k].includes(r)) v[k].push(r);
        for (const r of inner.puts) if (r.target.o.t === 'id' && !v.fills?.includes(r)) (v.fills ||= []).push(r);
      });
    }
  }

  // ---- finding functions and variables ---------------------------------------------
  newFn(name, params, body, line, parent, more) { return { name, params, body, line, parent, vars: new Map(), calls: [], returns: [], swaps: [], ifs: [], nodes: [], ...more }; }
  register(stmts, parent, loose) {
    for (const s of stmts || []) {
      if (!s) continue;
      if (s.t === 'func') { const fn = this.newFn(s.name, s.params, s.body, s.line, parent, { cached: s.cached }); this.fns.push(fn); this.register(s.body, fn); continue; }
      if (s.t === 'class') {
        const start = this.fns.length;
        this.register(s.body, null, this.global.body);
        for (const fn of this.fns.slice(start)) if (!fn.parent) { fn.cls = s.name; if (fn.name === s.name || ['__init__', 'constructor'].includes(fn.name)) fn.ctor = true; }
        continue;
      }
      const named = s.t === 'decl' ? s.items.filter((i) => i.init?.t === 'fn').map((i) => [i.name, i.init]) : s.t === 'expr' && s.e.t === 'asg' && s.e.b.t === 'fn' ? [[s.e.a.n || s.e.a.p, s.e.b]] : [];
      for (const [name, f] of named) {
        const fn = this.newFn(name, f.params, f.body, f.line || s.line, parent);
        f.hoisted = true;
        this.fns.push(fn);
        this.register(f.body, fn);
      }
      loose?.push(s);
      if (s.t === 'block' || s.t === 'loop') this.register(s.body, parent);
      if (s.t === 'if') for (const b of s.branches) this.register(b.body, parent);
    }
  }
  newVar(name, fn, more) {
    const v = { name, owner: fn, decls: [], sets: [], grows: [], inner: [], puts: [], pops: [], caps: [], use: { idx: 0 }, ...more };
    fn.vars.set(name, v);
    return v;
  }
  declare(fn) {
    for (const p of fn.params) this.newVar(p.name, fn, { param: p, type: p.type });
    const outer = new Set();
    const local = (n) => { if (n && !fn.vars.has(n) && !outer.has(n)) this.newVar(n, fn); };
    const bare = this.lang === 'python' || fn.loose || fn.global;
    const targets = (e) => { if (e.t === 'list') e.items.forEach(targets); else if (e.t === 'id' && !e.field) local(e.n); };
    const visit = (list) => {
      for (const s of list || []) {
        if (s.t === 'outer') s.names.forEach((n) => outer.add(n));
        if (s.t === 'decl') for (const i of s.items) for (const n of i.names || [i.name]) { local(n); if (i.type) fn.vars.get(n).type ||= i.dims?.length ? { ...i.type, dims: (i.type.dims || 0) + i.dims.length } : i.type; }
        if (s.t === 'loop') { visit(s.init); s.vars?.forEach(local); if (s.varType && s.vars.length === 1) fn.vars.get(s.vars[0]).type ||= s.varType; visit(s.body); }
        if (s.t === 'if') s.branches.forEach((b) => visit(b.body));
        if (s.t === 'block') visit(s.body);
        walkTree([s.e, s.cond, s.update, s.iter, ...(s.items || []).map((i) => i.init), ...(s.branches || []).map((b) => b.cond)], (e) => {
          if (e.t === 'fn') { if (!e.hoisted) { e.params.forEach((p) => local(p.name)); visit(e.body); } return false; }
          if (e.t === 'comp') e.fors.forEach((f) => f.vars.forEach(local));
          if (e.t === 'asg' && bare) { targets(e.a); if (e.type && e.a.t === 'id' && fn.vars.has(e.a.n)) fn.vars.get(e.a.n).type ||= e.type; }
          return true;
        });
      }
    };
    visit(fn.body);
  }
  find(e, fn) {
    if (e?.t !== 'id') return null;
    if (e.field) return this.global.vars.get(e.n) || this.newVar(e.n, this.global);
    for (let f = fn; f; f = f.parent) if (f.vars.has(e.n)) return f.vars.get(e.n);
    return this.global.vars.get(e.n) || null;
  }
  fnNamed(e, fn) {
    if (e?.t !== 'call') return null;
    if (e.f.t !== 'id' && !(e.f.t === 'mem' && e.f.o.t === 'id' && (!this.find(e.f.o, fn) || /solution|obj/i.test(e.f.o.n)) && !/^(Math|Arrays|Collections|heapq|std)$/.test(e.f.o.n))) return null;
    const name = e.f.t === 'id' ? e.f.n : e.f.p;
    const hits = this.fns.filter((f) => f.name === name && !f.ctor);
    return hits.find((f) => f.params.length === e.args.length) || hits[0] || null;
  }

  // Records every change to every variable, with the loops and conditions around it.
  walk(stmts, fn, loops, guards) {
    for (const s of stmts || []) {
      const rec = (more) => ({ fn, loops, guards, line: s.line, ...more });
      if (s.t === 'decl') {
        for (const i of s.items) {
          if (i.init?.t === 'fn' && i.init.hoisted) continue;
          const list = i.names && i.init?.t === 'list' && i.init.items.length === i.names.length ? i.init.items : null;
          (i.names || [i.name]).forEach((n, j) => fn.vars.get(n)?.decls.push(rec({ item: i, val: i.names ? list?.[j] || null : i.init, part: i.names && !list ? j : undefined, whole: i.init })));
          if (i.name && reads(i.init) && fn.vars.get(i.name)) fn.vars.get(i.name).input = true;
          this.look(i.init, fn, loops, guards, s.line);
          for (const x of [...(i.ctor || []), ...(i.dims || [])]) this.look(x, fn, loops, guards, s.line);
        }
      } else if (s.t === 'loop') {
        Object.assign(s, { loops, fn, guards, breaks: [] });
        const inside = [...loops, s];
        this.walk(s.init, fn, loops, guards);
        if (s.kind === 'each') {
          this.look(s.iter, fn, loops, guards, s.line);
          this.used(s.iter, fn, 'iter');
          s.vars.forEach((n, j) => fn.vars.get(n)?.decls.push(rec({ loops: inside, from: s, part: s.vars.length > 1 ? j : undefined })));
        } else this.look(s.cond, fn, inside, guards, s.line);
        this.walk(s.body, fn, inside, guards);
        this.look(s.update, fn, inside, guards, s.line);
      } else if (s.t === 'if') {
        const before = [];
        for (const b of s.branches) {
          this.look(b.cond, fn, loops, guards, s.line);
          const guard = { cond: b.cond, not: [...before], depth: loops.length };
          if (b.cond) before.push(b.cond);
          this.walk(b.body, fn, loops, [...guards, guard]);
          const last = b.body.at(-1);
          if (loops.length && last && (last.t === 'ret' || (last.t === 'jump' && last.v !== 'continue'))) loops.at(-1).breaks.push(b.cond);
          fn.ifs.push({ cond: b.cond, body: b.body, loops });
          this.capped(b, fn);
        }
      } else if (s.t === 'block') this.walk(s.body, fn, loops, guards);
      else if (s.t === 'ret') { fn.returns.push(rec({ e: s.e })); this.look(s.e, fn, loops, guards, s.line); } else if (s.t === 'expr') this.look(s.e, fn, loops, guards, s.line);
    }
  }
  // `if (heap.size() > k) heap.poll()` keeps the heap at k items.
  capped(b, fn) {
    walkTree(b.cond, (e) => {
      if (e.t !== 'bin' || !['>', '>=', '==', '===', '<', '<='].includes(e.op)) return;
      for (const [x, y] of [[e.a, e.b], [e.b, e.a]]) {
        const box = this.lengthOwner(x);
        if (box && !isConst(y) && some(b.body.map((s) => s.e), (c) => c.t === 'call' && (POP.has(calledName(c)) || HEAP_FNS[calledName(c)]) && (rootName(c.f)?.n === box.n || c.args[0]?.n === box.n))) this.find(box, fn)?.caps.push({ e: y, fn });
      }
    });
  }
  lengthOwner(e) {
    if (e?.t === 'mem' && ['length', 'size'].includes(e.p) && e.o.t === 'id') return e.o;
    if (e?.t === 'call' && e.f.t === 'mem' && ['length', 'size'].includes(e.f.p) && e.f.o.t === 'id') return e.f.o;
    return e?.t === 'call' && e.f.n === 'len' && e.args[0]?.t === 'id' ? e.args[0] : null;
  }
  used(e, fn, how, depth = 1) {
    const v = this.find(rootName(e), fn);
    if (!v) return;
    if (how === 'idx') v.use.idx = Math.max(v.use.idx, depth); else v.use[how] = true;
    if (how === 'iter' || how === 'len') { let d = 0; for (let x = e; x && x.t !== 'id'; x = x.o) if (x.t === 'idx') d++; v.use.idx = Math.max(v.use.idx, d + 1); }
    const from = v.decls.find((r) => r.from);
    if (from && (how === 'iter' || how === 'len' || how === 'idx') && !v.nested) { v.nested = true; const r = rootName(from.from.iter); const o = this.find(r, fn); if (o) o.use.idx = Math.max(o.use.idx, 2); }
  }

  look(e, fn, loops, guards, line) {
    if (!e || typeof e !== 'object') return;
    if (Array.isArray(e)) { for (const x of e) this.look(x, fn, loops, guards, line); return; }
    const rec = (more) => ({ fn, loops, guards, line: e.line || line, ...more });
    const go = (x) => this.look(x, fn, loops, guards, line);
    if (e.t === 'fn') {
      if (e.hoisted) return;
      this.walk(e.body, fn, loops, guards);
      return;
    }
    if (e.t === 'comp') {
      e.loops = [];
      let inside = loops;
      for (const f of e.fors) {
        this.look(f.iter, fn, inside, guards, line);
        const L = { t: 'loop', kind: 'each', vars: f.vars, iter: f.iter, body: [], line: e.line || line, loops: inside, fn, guards, breaks: [], quiet: true };
        this.used(f.iter, fn, 'iter');
        inside = [...inside, L];
        e.loops.push(L);
        f.vars.forEach((n, j) => fn.vars.get(n)?.decls.push({ ...rec(), loops: inside, from: L, part: f.vars.length > 1 ? j : undefined }));
        for (const c of f.conds) this.look(c, fn, inside, guards, line);
      }
      this.look(e.body, fn, inside, guards, line);
      return;
    }
    if (e.t === 'asg') { this.assign(e.a, e.b, e.op, rec); go(e.b); if (e.a.t !== 'id') go(e.a); return; }
    if (e.t === 'un' && (e.op === '++' || e.op === '--')) { this.assign(e.a, { t: 'num', v: 1 }, e.op, rec); if (e.a.t !== 'id') go(e.a); return; }
    if (e.t === 'bin' && e.op === '>>' && rootOfShift(e) === 'cin') { for (const x of splitOn(e, '>>').slice(1)) { const v = this.find(rootName(x), fn); if (v) v.input = true; } return; }
    if (e.t === 'make' && /node/i.test(e.type?.name || '') && !e.dims) fn.nodes.push(rec({}));
    if (e.t === 'spread') this.used(e.a, fn, 'iter');
    if (e.t === 'idx') {
      let d = 0;
      for (let x = e; x?.t === 'idx'; x = x.o) d++;
      this.used(e, fn, 'idx', d);
    }
    if (e.t === 'mem') {
      if (['length', 'size'].includes(e.p)) this.used(e.o, fn, 'len');
      if (e.p === 'next' && e.o.t === 'mem' && e.o.p === 'next') this.hasMiddle = true;
      if (e.p === 'next') { this.used(e.o, fn, 'next'); this.hasNext = true; }
      if (['left', 'right', 'children'].includes(e.p)) { this.used(e.o, fn, 'child'); this.hasChild = true; }
    }
    if (e.t === 'call') { this.called(e, rec, fn, loops, guards, line); return; }
    walkTree([e.a, e.b, e.c, e.o, e.i, e.items, e.args, e.dims, e.init, e.v], (x) => { go(x); return false; });
  }
  assign(target, val, op, rec) {
    const r = rec({ op, val });
    if (target.t === 'list') {
      target.items.forEach((x, i) => this.assign(x, val?.t === 'list' && val.items.length === target.items.length ? val.items[i] : null, op, rec));
      return;
    }
    if (target.t === 'id') { const v = this.find(target, r.fn) || this.newVar(target.n, this.global); v.sets.push(r); if (op === '=' && reads(val) && val.t === 'call') v.input = true; return; }
    const v = this.find(rootName(target), r.fn);
    if (!v) return;
    if (target.t === 'idx') { v.puts.push({ ...r, target }); if (target.o.t === 'idx' && op === '+=' && val?.t === 'list') v.inner.push({ ...r, val: val.items[0] }); }
    if (target.t === 'mem' && target.p === 'length') v.pops.push(r);
  }
  called(e, rec, fn, loops, guards, line) {
    const { f, args } = e;
    const name = calledName(e);
    const own = this.fnNamed(e, fn);
    if (own) fn.calls.push(rec({ to: own, e }));
    if (f.t === 'mem') {
      const { o } = f;
      if (['length', 'size'].includes(name)) this.used(o, fn, 'len');
      if (o.t === 'id' && TEXT_OPS.has(name)) { const w = this.find(o, fn); const from = w?.decls.find((x) => x.from); const box = from ? this.find(rootName(from.from.iter), fn) : null; if (box) { box.use.idx = Math.max(box.use.idx, 2); box.use.text = true; } else if (w) w.use.text ||= 1; }
      if (o.t === 'id' && (SAME.has(name) || SCANS.has(name) || GROW.has(name) || POP.has(name)) && this.find(o, fn)?.param) this.used(o, fn, 'iter');
      if (['charAt', 'get'].includes(name) && !own) this.used({ t: 'idx', o }, fn, 'idx', 1 + (o.t === 'call' || o.t === 'idx' ? 1 : 0));
      const v = this.find(o.t === 'id' ? o : null, fn);
      const inside = v ? null : this.find(rootName(o), fn);
      const val = args.length > 1 && !['merge', 'getOrDefault'].includes(name) ? args.at(-1) : args[0];
      if (GROW.has(name)) {
        if (v) v.grows.push(rec({ how: name, val: args.length > 1 && ['put', 'set', 'insert', 'setdefault'].includes(name) ? args[1] : val, all: ['addAll', 'extend', 'update'].includes(name) }));
        else if (inside && (o.t === 'idx' || o.t === 'call')) {
          inside.inner.push(rec({ how: name, val, all: name === 'addAll' }));
          if (['computeIfAbsent', 'setdefault'].includes(calledName(o))) inside.grows.push(rec({ how: 'put', val: null }));
        }
      }
      if (POP.has(name) && v) v.pops.push(rec({ how: name }));
      if (['resize', 'assign'].includes(name) && v) v.sets.push(rec({ op: '=', val: { t: 'make', type: v.type || { name: 'vector', args: [], dims: 0 }, args } }));
      if (v && ['swap', 'reverse'].includes(name)) fn.swaps.push(rec({}));
    }
    const heap = HEAP_FNS[name];
    if (heap && args[0]) {
      const v = this.find(args[0], fn);
      if (v) { v.heap = true; if (heap !== 'pop') v.grows.push(rec({ how: 'push', val: args[1] })); if (heap !== 'push') v.pops.push(rec({})); }
    }
    if (name === 'heapify') { const v = this.find(args[0], fn); if (v) v.heap = true; }
    if (name === 'swap') fn.swaps.push(rec({}));
    if (name === 'len') this.used(args[0], fn, 'len');
    if (['enumerate', 'sorted', 'sum', 'max', 'min', 'zip', 'Counter', 'list', 'set', 'reversed'].includes(name)) for (const a of args) if (a.t === 'id' && (args.length === 1 || name === 'zip')) this.used(a, fn, 'iter');
    this.look(f.t === 'mem' ? f.o : f.t === 'id' ? null : f, fn, loops, guards, line);
    for (const a of args) {
      const cb = a.t === 'fn' && !a.hoisted;
      if (cb && EACH.has(name) && f.t === 'mem') {
        const over = name === 'from' ? args[0] : f.o;
        const order = /^reduce/.test(name) ? a.params.slice(1) : a.params;
        e.loop = { t: 'loop', kind: 'each', vars: order.slice(0, 1).map((p) => p.name), iter: over, body: a.body, line: e.line || line, loops, fn, guards, breaks: [], quiet: name !== 'forEach', callback: true };
        const L = e.loop;
        L.vars.forEach((n) => fn.vars.get(n)?.decls.push({ ...rec(), loops: [...loops, L], from: L }));
        this.used(over, fn, 'iter');
        this.walk(a.body, fn, [...loops, L], guards);
      } else this.look(a.t === 'kw' ? a.v : a, fn, loops, guards, line);
    }
  }

  // ---- how big things are ------------------------------------------------------------
  sym(key, desc, name) { if (!this.syms.has(key)) this.syms.set(key, { desc, name }); return of(key); }
  doubt(line, text) { this.doubts.set(`${line}${text}`, { line, text }); }
  reason(line, parts) { if (!this.reasons.has(line)) this.reasons.set(line, parts); }

  kindOf(type) {
    if (!type) return null;
    if (type.dims) return 'seq';
    const n = type.name;
    if (HEAPS.test(n)) return 'heap';
    if (n === 'set' || n === 'Set' || n === 'map' || n === 'Map') return this.lang === 'cpp' ? 'sorted' : 'hash';
    if (TREES.test(n)) return 'sorted';
    if (HASHES.test(n)) return 'hash';
    if (STRINGS.test(n)) return 'text';
    return LISTS.test(n) ? 'seq' : null;
  }
  elementType(type) {
    if (type.dims) return { ...type, dims: type.dims - 1, ptr: false };
    const kind = this.kindOf(type);
    if (kind === 'text') return { name: 'char', args: [], dims: 0 };
    return kind ? type.args[/map|dict/i.test(type.name) ? 1 : 0] || null : null;
  }
  countsChars(type) { return type && !type.dims && ['hash', 'sorted'].includes(this.kindOf(type)) && CHARS.test(type.args[0]?.name); }

  node(kind) {
    if (kind === 'tree') { setLimit('height', 'nodes'); return { k: 'tree', n: this.sym('nodes', 'the number of nodes in the tree', 'n'), h: this.sym('height', 'the height of the tree (log n if balanced, n if not)', 'h') }; }
    return { k: 'list', n: this.sym('links', 'the number of nodes in the list', 'n') };
  }
  // The size of an input you pass in.
  input(name, type, use, fn) {
    if (type && !this.kindOf(type)) {
      if (NUMBERS.test(type.name)) return CHARS.test(type.name) || /bool/i.test(type.name) ? num(ONE) : num(this.sym(name, `the value of ${name}`, name));
      if (/list/i.test(type.name) || (use.next && !use.child)) return this.node('list');
      if (/tree/i.test(type.name) || use.child) return this.node('tree');
      if (/node/i.test(type.name)) return this.node(this.hasChild ? 'tree' : 'list');
      return null;
    }
    if (!type) {
      if (use.child) return this.node('tree');
      if (use.next) return this.node('list');
      if (!use.idx && !use.iter && !use.len) return /^(root|node|tree)$/.test(name) && this.hasChild ? this.node('tree') : /^(head|l1|l2|list1|list2)$/.test(name) && this.hasNext ? this.node('list') : num(this.sym(name, `the value of ${name}`, name));
    }
    const kinds = [];
    if (type) for (let t = type; t && this.kindOf(t); t = this.elementType(t)) kinds.push([this.kindOf(t), t]);
    else for (let i = 0; i < Math.max(1, use.idx); i++) kinds.push([use.text && i === Math.max(1, use.idx) - 1 && (i > 0 || use.text === 1) ? 'text' : 'seq', null]);
    const deep = kinds.length > 1 && kinds[1][0] !== 'text';
    if (deep && (GRAPHS.test(name) || /^adj/i.test(name))) {
      const given = fn.params.find((p) => /^(V|n)$/.test(p.name) && p.type && NUMBERS.test(p.type.name));
      const V = given ? this.sym(given.name, 'the number of nodes', given.name) : this.sym('V', 'the number of nodes', 'V');
      const E = this.sym('E', 'the number of edges', 'E');
      return coll(V, coll(div(E, V), num(V), { ragged: E, kind: 'seq' }), { kind: kinds[0][0], root: name, graph: true });
    }
    let inner;
    for (let i = kinds.length - 1; i >= 0; i--) {
      const [kind, t] = kinds[i];
      const what = i === 0 ? (kind === 'text' || !deep ? `the length of ${name}` : `the number of rows in ${name}`) : kind === 'text' ? `the length of the longest string in ${name}` : `the number of columns in ${name}`;
      let size;
      if (i === 0 && !use.len && !use.iter && fn && type) { // C style: the length arrives as its own parameter
        const at = fn.params.findIndex((p) => p.name === name);
        const isLen = (p, re) => p && re.test(p.name) && (!p.type || NUMBERS.test(p.type.name)) && !(fn.vars.get(p.name)?.use.idx);
        const p = [fn.params[at + 1]].find((x) => isLen(x, /^(n|m|N|M|n1|n2|size|len|length|sz|rows?|numsSize|\w+Size)$/)) || fn.params.find((x) => isLen(x, /^(n|N|size|len)$/));
        if (p) size = this.sym(p.name, what, p.name);
      }
      if (this.countsChars(t)) size = ONE;
      inner = coll(size || this.sym(`${name}#${i}`, what, i && kind === 'text' ? 'k' : undefined), inner, { kind, root: name });
      if (kind === 'text') inner.inner = num(ONE);
    }
    return inner;
  }
  element(c) { return c?.root && c.kind !== 'text' ? num(this.sym(`max ${c.root}`, `the largest value in ${c.root}`, 'M'), { elem: c.root }) : null; }

  ctx(fn) { return this.ctxs.get(fn) || this.enter(fn, null); }
  enter(fn, args) {
    const ctx = { fn, args: {}, iters: new Map(), visits: ONE, vals: new Map() };
    this.ctxs.set(fn, ctx);
    fn.params.forEach((p, i) => { ctx.args[p.name] = args?.[i] || (p.def?.t === 'list' && this.val(p.def, fn)) || this.input(p.name, p.type, fn.vars.get(p.name).use, fn); });
    if (!args && fn.calls.some((c) => c.to === fn)) this.settleInputs(fn, ctx);
    this.epoch++;
    return ctx;
  }
  settleInputs(fn, ctx) {
    const boxes = fn.params.filter((p) => ctx.args[p.name]?.k === 'coll');
    for (const p of boxes) { const v = fn.vars.get(p.name); if (v.pops.length && v.grows.some((r) => r.fn === fn)) ctx.args[p.name] = { ...ctx.args[p.name], size: ONE }; }
    const main = boxes.map((p) => ctx.args[p.name]).find((c) => !isOne(c.size));
    if (!main) return;
    for (const p of fn.params) {
      if (ctx.args[p.name]?.k !== 'num' || !INDEXES.test(p.name)) continue;
      ctx.args[p.name] = num(this.indexed(p, fn) || main.size);
    }
  }

  join(...vals) {
    const list = vals.filter(Boolean);
    if (!list.length) return null;
    const boxes = list.filter((v) => v.k === 'coll');
    if (boxes.length) {
      const top = boxes.reduce((a, b) => (bigger(b.size, a.size) && !bigger(a.size, b.size) ? b : a));
      return { ...top, size: add(...boxes.map((b) => b.size)), inner: this.join(...boxes.map((b) => b.inner)) || undefined };
    }
    if (list[0].k !== 'num') return list[0];
    const nums = list.filter((v) => v.k === 'num');
    return num(add(...nums.map((v) => v.mag)), nums.length === 1 ? { elem: nums[0].elem } : {});
  }

  value(v) {
    const ctx = this.ctx(v.owner);
    if (v.param) {
      const given = ctx.args[v.name];
      const cap = given?.k === 'num' && v.sets.find((x) => x.op === '%=' || (x.op === '=' && x.val?.t === 'bin' && x.val.op === '%' && x.val.a.n === v.name));
      if (cap) { const m = this.mag(cap.op === '%=' ? cap.val : cap.val.b, v.owner); if (m && !isOne(m)) return num(m); }
      const adds = given?.k === 'coll' && ctx.depth && !v.busy ? v.grows.filter((r) => r.fn === v.owner) : [];
      return adds.length ? { ...given, size: add(given.size, ctx.depth) } : given;
    }
    ctx.vals ||= new Map();
    const hit = ctx.vals.get(v);
    if (hit?.epoch === this.epoch) return hit.val;
    if (v.busy) { this.cuts++; return null; }
    v.busy = true;
    try {
      const { cuts } = this;
      const val = this.compute(v);
      if (cuts === this.cuts) ctx.vals.set(v, { epoch: this.epoch, val });
      return val;
    } finally { v.busy = false; }
  }
  // int n = nums.length: call that size n, as the code does.
  nameAfter(v, e, val) {
    e = unwrap(e);
    const isLength = (e?.t === 'mem' && ['length', 'size'].includes(e.p)) || ['length', 'size', 'len'].includes(calledName(e));
    if (!isLength || v.name.length > 2 || val?.k !== 'num') return;
    const [only, ...more] = symbols(val.mag);
    if (only && !more.length && this.syms.has(only)) this.syms.get(only).name ||= v.name;
  }
  compute(v) {
    if (v.input) return v.type && this.kindOf(v.type) ? this.input(v.name, v.type, v.use, v.owner) : num(this.sym(v.name, `the value of ${v.name}`, v.name));
    const sources = [];
    for (const r of v.decls) {
      if (r.from) sources.push(this.itemOf(r.from, r.part, r.fn));
      else if (r.item) sources.push(this.declared(r, v));
      this.nameAfter(v, r.val, sources.at(-1));
    }
    for (const r of v.sets) {
      if (r.op === '=') {
        const val = r.val && !(r.val.t === 'bin' && mentions(r.val, v.name)) ? this.val(r.val, r.fn) : null;
        sources.push(val);
        this.nameAfter(v, r.val, val);
      }
    }
    const base = this.join(...sources);
    const kind = ['sorted', 'heap'].includes(base?.kind) ? base.kind : this.kindOf(v.type) || base?.kind;
    const isBox = base?.k === 'coll' || kind;
    if (!isBox) {
      if (base && base.k !== 'num') return base;
      const steps = v.sets.filter((r) => r.op === '++' || r.op === '+=').map((r) => {
        const total = this.runs(r, v.decls[0]?.loops);
        if (!total) return null;
        const by = r.op === '++' ? num(ONE) : this.val(r.val, r.fn);
        if (by?.elem) return num(this.sym(`sum ${by.elem}`, `the sum of ${by.elem}`, 'S'));
        return by?.k === 'num' ? num(mul(total, by.mag)) : null;
      });
      return this.join(base?.k === 'num' ? base : null, ...steps);
    }
    // A container: what it starts with, plus everything pushed into it.
    if (this.countsChars(v.type)) this.notes?.add('A map or set of characters counts as constant space, because there are only so many characters.');
    if (this.countsChars(v.type)) return coll(ONE, base?.inner, { kind });
    const size = [base?.k === 'coll' ? base.size : ONE];
    let inner = base?.inner;
    const adds = [...v.grows, ...(kind === 'hash' || kind === 'sorted' ? [...v.puts.filter((r) => r.target.o.t === 'id'), ...(v.fills || [])] : []), ...v.sets.filter((r) => r.op === '+=')];
    const home = v.decls[0]?.loops || [];
    const type = v.type && this.elementType(v.type);
    let charsOnly = adds.length > 0 && (kind === 'hash' || kind === 'sorted');
    for (const r of adds) {
      if (v.owner.global && this.design && !r.fn.ctor) { size.push(this.sym('items', 'the number of items stored', 'n')); continue; }
      if (r.fn !== v.owner && !r.fn.global && !this.ctxs.has(r.fn)) continue; // not called yet
      // One out, one in: the size stays the same.
      const swaps = (x) => x.fn === r.fn && x.loops === r.loops && x.guards.every((g) => r.guards.includes(g));
      const val = r.val ? this.val(r.val, r.fn) : null;
      if (r.loops.length && v.pops.some(swaps) && adds.filter((x) => x.loops === r.loops).length <= v.pops.filter(swaps).length) { inner = this.join(inner, val); continue; }
      if (v.pops.some((p) => p.fn === r.fn) && this.ctx(r.fn).depth) { size.push(this.ctx(r.fn).depth); if (val?.k === 'coll') inner = this.join(inner, val); continue; }
      const total = this.runs(r, home, r.fn === v.owner) || ONE;
      const lots = r.all || (r.op === '+=' && val?.k === 'coll');
      size.push(lots && val?.k === 'coll' ? mul(total, val.size) : total);
      if (!lots && val) inner = this.join(inner, val);
      if (!(r.how && ['put', 'add', 'insert', 'set'].includes(r.how))) charsOnly = false;
    }
    let all = v.reach || add(...size);
    for (const c of v.caps) { const m = this.mag(c.e, c.fn); if (m) all = m; }
    if (v.inner.length) {
      const total = add(...v.inner.map((r) => { const t = this.runs(r, home, r.fn === v.owner) || ONE; const val = r.all && this.val(r.val, r.fn); return val?.k === 'coll' ? mul(t, val.size) : t; }));
      const V = all;
      const last = v.inner.map((r) => this.val(r.val, r.fn)).find(Boolean);
      inner = coll(div(total, V), last, { ragged: total, kind: 'seq' });
    } else if (!inner && type && this.kindOf(type)) inner = coll(ONE, undefined, { kind: this.kindOf(type) });
    return coll(all, inner, { kind: v.heap ? 'heap' : kind, root: base?.k === 'coll' ? base.root : undefined, fresh: true });
  }
  declared(r, v) {
    const { item } = r;
    if (r.part !== undefined) return null;
    if (item.dims?.some(Boolean) || (item.dims?.length && !item.init)) return this.grid(item.dims.map((d) => this.mag(d, r.fn) || ONE), item.type && this.kindOf(item.type) ? coll(ONE, undefined, { kind: this.kindOf(item.type) }) : undefined);
    if (item.ctor) return this.made(item.type, item.ctor, r.fn);
    if (item.init?.t === 'list' && item.type && this.kindOf(item.type)) return { ...this.val(item.init, r.fn), kind: this.kindOf(item.type) };
    if (item.init) return this.val(item.init, r.fn);
    return v.type && this.kindOf(v.type) ? coll(ONE, undefined, { kind: this.kindOf(v.type) }) : null;
  }
  grid(sizes, inner) { return sizes.reduceRight((c, s) => coll(s, c, { kind: 'seq' }), inner); }
  made(type, args, fn) {
    const kind = this.kindOf(type) || 'seq';
    const vals = args.map((a) => this.val(a, fn));
    const from = vals.find((v) => v?.k === 'coll');
    if (/pair|Pair/.test(type?.name)) return null;
    if (!args.length || (args[0].t === 'fn')) return coll(ONE, undefined, { kind });
    if (vals[0]?.k === 'num' && this.lang !== 'java') return coll(vals[0].mag, vals[1] || undefined, { kind });
    if (from) return { ...from, kind, root: from.root };
    return this.kindOf(type) ? coll(ONE, undefined, { kind }) : null;
  }
  // One item of whatever a for-each loop goes over.
  itemOf(L, part, fn) {
    const it = L.iter;
    const name = calledName(it);
    if (name === 'enumerate') { const box = this.val(it.args[0], fn); return part === 0 ? num(this.sizeOf(box) || ONE) : box?.inner || this.element(box); }
    if (name === 'zip') { const box = this.val(it.args[part || 0], fn); return box?.inner || this.element(box); }
    const box = this.val(it, fn);
    if (name === 'range' || (name === 'reversed' && calledName(it.args[0]) === 'range')) return num(this.ends(name === 'range' ? it : it.args[0], fn));
    if (['items', 'entrySet', 'entries'].includes(name)) return part === 1 ? box?.inner || null : null;
    if (part !== undefined && box?.kind === 'hash') return part === 1 ? box.inner || null : null;
    if (part !== undefined) return box?.inner?.k === 'coll' ? box.inner.inner || null : null;
    if (box?.kids) return box.inner;
    return box?.k === 'coll' ? box.inner || this.element(box) : null;
  }
  ends(range, fn) { return add(...range.args.slice(0, 2).map((a) => this.mag(a, fn) || ONE)); }

  mag(e, fn) {
    const v = this.val(e, fn);
    return v?.k === 'num' ? v.mag : v?.k === 'coll' ? v.size : v?.n || null;
  }
  sizeOf(v) { return v?.k === 'coll' ? v.size : v?.n || null; }
  len(v) { return v?.k === 'coll' ? num(v.size, { ragged: v.ragged }) : v?.k === 'num' ? v : null; }

  val(e, fn) {
    if (!e) return null;
    switch (e.t) {
      case 'num': return num(ONE);
      case 'str': return coll(ONE, num(ONE), { kind: 'text' });
      case 'kw': return this.val(e.v, fn);
      case 'spread': return this.val(e.a, fn);
      case 'id': { const v = this.find(e, fn); if (!v && this.fns[0]?.loose && /^[a-zA-Z]\w{0,2}$/.test(e.n)) return num(this.sym(e.n, `the value of ${e.n}`, e.n)); return v ? this.value(v) : /^[A-Z][A-Z\d_]*$/.test(e.n) || /^(true|false|True|False|null|None|nullptr)$/.test(e.n) ? num(ONE) : null; }
      case 'un': return e.op === '!' ? num(ONE) : this.val(e.a, fn);
      case 'asg': return this.val(e.b, fn);
      case 'cond': return this.join(this.val(e.a, fn), this.val(e.b, fn));
      case 'fn': return null;
      case 'mem': return this.member(this.val(e.o, fn), e.p, e, fn);
      case 'idx': {
        const box = this.val(e.o, fn);
        if (box?.k !== 'coll') return null;
        if (e.i?.t === 'list' && box.inner?.k === 'coll') return box.inner.inner || null;
        return box.inner || (box.kind === 'text' ? num(ONE) : this.element(box));
      }
      case 'slice': { const box = this.val(e.o, fn); return box ? { ...box, size: (e.b && isConst(e.b) && !(e.b.v < 0) ? ONE : (e.b && !e.a && this.mag(e.b, fn)) || box.size), fresh: true } : null; }
      case 'list': {
        const spread = e.items.filter((x) => x.t === 'spread').map((x) => this.val(x, fn));
        const base = coll(ONE, e.map ? this.val(e.items[1], fn) : e.items.length ? this.val(e.items.find((x) => x.t !== 'spread'), fn) || undefined : undefined, { kind: e.kind || 'seq', fresh: true });
        return spread.length ? { ...this.join(base, ...spread), fresh: true } : base;
      }
      case 'comp': return coll(mul(...e.loops.map((L) => this.rounds(L).count)), this.val(e.body, fn) || undefined, { kind: e.kind || 'seq', fresh: true });
      case 'make': {
        if (e.dims) {
          const sizes = e.dims.filter(Boolean).map((d) => this.mag(d, fn) || ONE);
          if (!sizes.length) return e.init ? this.val(e.init, fn) : null;
          return { ...this.grid(sizes, e.type.name && this.kindOf({ ...e.type, dims: 0 }) ? coll(ONE, undefined, { kind: this.kindOf({ ...e.type, dims: 0 }) }) : undefined), fresh: true };
        }
        const kind = this.kindOf(e.type);
        if (!kind) return /node/i.test(e.type.name) ? this.node(/tree/i.test(e.type.name) || (this.hasChild && !this.hasNext) ? 'tree' : 'list') : null;
        if (e.init) return { ...this.val(e.init, fn), kind };
        const made = this.made(e.type, e.args, fn);
        return made && { ...made, fresh: true };
      }
      case 'bin': return this.binary(e, fn);
      case 'call': return this.callValue(e, fn);
      default: return null;
    }
  }
  member(o, p, e) {
    if (p === 'length' || p === 'size') return this.len(o);
    if (['left', 'right', 'next', 'random', 'prev', 'child'].includes(p)) return o?.k === 'coll' ? null : o || this.node(p === 'next' || p === 'random' ? 'list' : 'tree');
    if (p === 'children') return coll(ONE, o || this.node('tree'), { kids: true, kind: 'seq' });
    if (/^neighbou?rs$/.test(p)) return coll(div(this.sym('E', 'the number of edges', 'E'), this.sym('V', 'the number of nodes', 'V')), undefined, { ragged: this.sym('E'), kind: 'seq' });
    if (/^(MAX|MIN|POSITIVE|NEGATIVE)/.test(p)) return num(ONE);
    return e.o.t === 'id' && !o && this.global.vars.has(p) ? this.value(this.global.vars.get(p)) : null;
  }
  binary(e, fn) {
    if (['==', '!=', '===', '!==', '<', '>', '<=', '>=', 'in', 'is', 'instanceof'].includes(e.op)) return num(ONE);
    const a = this.val(e.a, fn), b = this.val(e.b, fn);
    if (['&&', '||', 'and', 'or', '??'].includes(e.op)) return this.join(a, b);
    if (a?.k === 'coll' || b?.k === 'coll') {
      const box = a?.k === 'coll' ? a : b, other = box === a ? b : a;
      if (e.op === '*' && other?.k === 'num') return { ...box, size: mul(box.size, other.mag), fresh: true };
      if (e.op === '+' && other?.k === 'coll') return { ...this.join(a, b), fresh: true };
      return e.op === '+' || e.op === '-' ? { ...box } : null;
    }
    const x = a?.k === 'num' ? a.mag : null, y = b?.k === 'num' ? b.mag : null;
    switch (e.op) {
      case '+': case '|': case '^': return x || y ? num(add(...[x, y].filter(Boolean))) : null;
      case '-': return x ? num(isOne(x) && y ? y : x) : null;
      case '*': return x && y ? num(mul(x, y)) : null;
      case '/': case '//': return x ? num(y && !isOne(y) ? div(x, y) : x) : null;
      case '%': return y && !isOne(y) ? num(y) : num(ONE);
      case '>>': case '&': return x ? num(x) : null;
      case '<<': return y && x && isOne(x) ? num(power(2, y)) : x ? num(x) : null;
      case '**': return e.b.t === 'num' && x ? num(e.b.v === 0.5 ? root(x) : mul(...Array(Math.min(4, Math.max(1, Math.round(e.b.v)))).fill(x))) : e.a.t === 'num' && y ? num(power(e.a.v, y)) : null;
      default: return null;
    }
  }
  least(vals) {
    const mags = vals.filter((v) => v?.k === 'num').map((v) => v.mag);
    if (!mags.length) return null;
    return num(mags.find((m) => mags.every((o) => bigger(o, m))) || mags[0]);
  }
  callValue(e, fn) {
    const name = calledName(e);
    const arg = (i) => this.val(e.args[i], fn);
    const own = this.fnNamed(e, fn);
    if (own) {
      if (own.asking || !this.ctxs.has(own)) return null;
      own.asking = true;
      try { return own.returns.length ? this.join(...own.returns.slice(0, 4).map((r) => { const v = this.val(r.e, own); return v?.k === 'num' ? null : v; })) : null; } finally { own.asking = false; }
    }
    const math = e.f.t === 'mem' && ['Math', 'math', 'std'].includes(e.f.o.n);
    if (e.f.t === 'mem' && !math) {
      const lib = e.f.o.t === 'id' && !this.find(e.f.o, fn) && /^[A-Z]|^(heapq|collections|itertools|functools|copy|bisect)$/.test(e.f.o.n);
      if (!lib) {
        const o = this.val(e.f.o, fn);
        if (name === 'length' || name === 'size') return this.len(o);
        if (['max', 'min', 'sum'].includes(name) && o?.k === 'coll') return name === 'sum' ? this.total(o) : this.element(o);
        if (['getAsInt', 'intValue', 'orElse', 'get'].includes(name) && o?.k === 'num') return o;
        if (PEEK.has(name) || (name === 'remove' && o?.k === 'coll')) return o?.k === 'coll' ? o.inner || (o.kind === 'text' ? num(ONE) : this.element(o)) : null;
        if (name === 'map' && e.loop) { const body = e.loop.body.at(-1); return coll(this.sizeOf(o) || ONE, body?.t === 'ret' ? this.val(body.e, fn) || undefined : undefined, { kind: 'seq', fresh: true }); }
        if (name === 'fill' && o?.k === 'coll') return { ...o, inner: arg(0) || o.inner };
        if (name === 'join' && o?.kind === 'text') return arg(0);
        if (SAME.has(name)) return o && { ...o, fresh: COPIES.has(name) };
        if (name === 'children') return this.member(o, 'children', e.f, fn);
        return null;
      }
    }
    switch (name) {
      case 'len': return this.len(arg(0));
      case 'max': case 'min': case 'fmax': case 'fmin': {
        if (e.args.length === 1 || e.args[1]?.t === 'kw') { const box = arg(0); return box?.k === 'coll' ? box.inner?.k === 'num' ? box.inner : this.element(box) : box; }
        return /max/.test(name) ? this.join(...e.args.map((_, i) => arg(i))) : this.least(e.args.map((_, i) => arg(i)));
      }
      case 'max_element': case 'min_element': return this.element(arg(0));
      case 'sum': case 'accumulate': return this.total(arg(0));
      case 'sqrt': case 'isqrt': { const v = arg(0); return v?.k === 'num' ? num(root(v.mag)) : null; }
      case 'log': case 'log2': case 'log10': { const v = arg(0); return v?.k === 'num' ? num(log(v.mag)) : null; }
      case 'pow': return this.binary({ op: '**', a: e.args[0], b: e.args[1] }, fn);
      case 'abs': case 'floor': case 'ceil': case 'round': case 'trunc': case 'int': case 'parseInt': case 'Number': case 'long': return arg(0)?.k === 'num' ? arg(0) : null;
      case 'range': return coll(this.span(e, fn), undefined, { kind: 'seq' });
      case 'sorted': case 'list': case 'tuple': case 'deque': case 'reversed': case 'copyOf': case 'copyOfRange': case 'asList': case 'stream': case 'deepcopy': case 'copy': case 'enumerate': case 'filter':
        return e.args.length ? arg(0) && { ...arg(0), kind: 'seq', fresh: name !== 'asList' && name !== 'stream' && name !== 'enumerate' } : coll(ONE, undefined, { kind: 'seq', fresh: true });
      case 'set': case 'Counter': case 'dict': case 'frozenset': { const v = arg(0); return coll(this.sizeOf(v) || ONE, undefined, { kind: 'hash', fresh: true, root: v?.root }); }
      case 'defaultdict': case 'OrderedDict': return coll(ONE, undefined, { kind: 'hash', fresh: true });
      case 'zip': return arg(0);
      case 'map': return arg(1) || null;
      case 'Array': return coll(arg(0)?.mag || ONE, undefined, { kind: 'seq', fresh: true });
      case 'from': {
        const src = e.args[0];
        const given = src?.t === 'list' && src.map && src.items[0]?.n === 'length' ? this.mag(src.items[1], fn) : this.sizeOf(this.val(src, fn));
        const cb = e.args[1]?.body?.at(-1);
        return coll(given || ONE, cb?.t === 'ret' ? this.val(cb.e, fn) || undefined : undefined, { kind: 'seq', fresh: true });
      }
      case 'gcd': case '__gcd': return arg(0);
      case 'make_pair': case 'Pair': case 'ord': case 'chr': case 'getNumericValue': return num(ONE);
      case 'valueOf': case 'String': case 'str': return arg(0)?.k === 'coll' ? { ...arg(0), kind: 'text', fresh: true } : coll(ONE, num(ONE), { kind: 'text' });
      default: return null;
    }
  }
  total(box) { return box?.root ? num(this.sym(`sum ${box.root}`, `the sum of ${box.root}`, 'S')) : null; }

  // ---- how often loops run -------------------------------------------------------------
  // How many times a recorded change happens, from the loop where its variable was created.
  runs(r, since = [], local = false) {
    const ctx = this.ctx(r.fn);
    let loops = r.loops;
    if (since.length && since.every((L, i) => loops[i] === L)) loops = loops.slice(since.length);
    let total = ONE;
    for (let i = loops.length - 1; i >= 0; i--) {
      const it = this.rounds(loops[i]);
      if (!it.count) return null;
      total = mul(total, it.count);
      if (it.total) { const at = it.home ? loops.indexOf(it.home) : -1; i = at + 1; if (at < 0 && !it.home) break; }
    }
    return local ? total : mul(total, ctx.visits || ONE);
  }
  // { count, total?, home?, why }. With `total`, count is for all rounds of the loops around it
  // together (up to `home`), as when a second pointer only ever moves forward.
  rounds(L, settle = false) {
    const { iters } = this.ctx(L.fn);
    if (iters.has(L)) return iters.get(L);
    if (L.busy) { this.cuts++; return { count: null }; }
    for (const x of L.loops) if (!x.busy && !iters.has(x)) this.rounds(x);
    if (iters.has(L)) return iters.get(L);
    L.busy = true;
    try {
      const cuts = L.loops.some((x) => x.busy) ? -1 : this.cuts;
      let it = L.kind === 'each' ? this.eachRounds(L) : this.whileRounds(L);
      if (!it?.count && cuts !== this.cuts && !settle) return { count: null };
      if (!it?.count) { it = { count: this.guess(L.fn), unsure: true }; this.doubt(L.line, 'could not tell how often this loop runs, so it assumes once per input item'); }
      if (cuts === this.cuts || settle) iters.set(L, it);
      return it;
    } finally { L.busy = false; }
  }
  cellsOf(fn) { const g = fn.params.map((p) => this.ctx(fn).args[p.name]).find((v) => v?.inner?.k === 'coll' && v.kind === 'seq' && v.inner.kind !== 'text'); return g ? mul(g.size, g.inner.size) : null; }
  guess(fn) {
    for (let f = fn; f; f = f.parent) {
      const vals = f.params.map((p) => this.ctx(f).args[p.name]);
      const box = vals.find((v) => v?.k === 'coll') || vals.find((v) => v && (v.k !== 'num' || !isOne(v.mag)));
      if (box) return box.k === 'num' ? box.mag : this.sizeOf(box);
    }
    return this.sym('unknown', 'the size of the input', 'n');
  }
  spread(L, ragged) { // edges met one node at a time add up to all edges
    const W = L.loops.findLast((x) => x.queue);
    return W ? { count: ragged, total: true, home: W.home, why: 'edges' } : null;
  }
  eachRounds(L) {
    const it = L.iter;
    const box = this.val(it, L.fn);
    if (box?.kids) return { count: ONE, why: 'children' };
    if (box?.ragged) return this.spread(L, box.ragged) || { count: box.size, why: 'edges' };
    if (box?.k === 'coll') return { count: box.size };
    return box?.k === 'num' ? { count: box.mag } : null;
  }
  span(range, fn) {
    const [a, b, step] = range.args;
    const count = b ? this.gap(step && (step.v < 0 || step.op === '-') ? a : b, step && (step.v < 0 || step.op === '-') ? b : a, fn) : this.mag(a, fn);
    const by = step && !isConst(step) ? step : null;
    return by && count ? this.strided(count, by, fn) : count || this.guess(fn);
  }
  strided(count, step, fn) {
    const outer = this.find(step, fn);
    const moving = outer && (outer.decls.some((r) => r.from) || outer.sets.length > 0);
    if (moving) return div(mul(count, log(count)), count); // n/1 + n/2 + n/3 + ... is n log n
    const by = this.mag(step, fn);
    return by ? div(count, by) : count;
  }
  // The distance between two bounds: from i to i + k is k.
  gap(hi, lo, fn) {
    if (calledName(hi) === 'min') { const gaps = hi.args.map((a) => this.gap(a, lo, fn)).filter(Boolean); return gaps.length ? this.least(gaps.map((g) => num(g))).mag : null; }
    const parts = (e, sign = 1) => (e?.t === 'bin' && (e.op === '+' || e.op === '-') ? [...parts(e.a, sign), ...parts(e.b, e.op === '-' ? -sign : sign)] : [{ e, sign }]);
    const top = parts(hi);
    if (lo && !isConst(lo)) {
      const low = parts(lo).filter((p) => p.sign > 0 && !isConst(p.e)).map((p) => keyOf(p.e));
      const left = top.filter((p) => !(p.sign > 0 && low.includes(keyOf(p.e))));
      if (low.length && left.length < top.length) { const mags = left.filter((p) => p.sign > 0).map((p) => this.mag(p.e, fn)); return mags.includes(null) ? null : add(...mags); }
    }
    return this.mag(hi, fn);
  }

  isMid(e, fn) {
    if (e?.t === 'bin' && (e.op === '+' || e.op === '-') && isConst(e.b)) e = e.a;
    const v = this.find(e, fn);
    return !!v && [...v.decls, ...v.sets].some((r) => r.val && this.halves(r.val));
  }
  halves(e) { return some(e, (x) => x.t === 'bin' && ((['/', '//'].includes(x.op) && x.b.v === 2) || (x.op === '>>' && x.b.v === 1))) && some(e, (x) => x.t === 'bin' && x.op === '+'); }
  step(r, v) {
    const { op } = r;
    const n = v.name;
    let e = unwrap(r.val);
    if (op === '++') return 'inc';
    if (op === '--') return 'dec';
    if (op === '+=') return e?.n === n ? 'double' : isConst(e) ? 'inc' : 'add';
    if (op === '-=') return isConst(e) ? 'dec' : 'sub';
    if (op === '*=' || op === '<<=') return 'double';
    if (['/=', '//=', '>>=', '>>>=', '&='].includes(op)) return 'half';
    if (op === '%=') return 'mod';
    if (!e || (op && op !== '=')) return 'other';
    if (e.t === 'id' && !this.isMid(e, r.fn)) {
      const w = this.find(e, r.fn);
      const only = w && w !== v && [...w.decls, ...w.sets].filter((x) => x.val && x.loops.length >= r.loops.length);
      if (only?.length === 1) e = unwrap(only[0].val);
    }
    if (e.t === 'id' && e.n !== n && this.doubles(e, n, r.fn)) return 'double';
    if (e.t === 'cond') { const both = [e.a, e.b].map((x) => this.step({ ...r, val: x }, v)); return both.find((s) => s !== 'other') || 'other'; }
    if (this.isMid(e, r.fn)) return 'mid';
    if (e.t === 'bin') {
      const [x, y] = [unwrap(e.a), unwrap(e.b)];
      const mine = x?.n === n ? y : y?.n === n ? x : null;
      if (e.op === '%') return 'mod';
      if (mine) {
        if (e.op === '+') return mine.n === n ? 'double' : isConst(mine) ? 'inc' : 'add';
        if (e.op === '-' && x?.n === n) return isConst(mine) ? 'dec' : 'sub';
        if (e.op === '*' || e.op === '<<') return 'double';
        if (['/', '//', '>>'].includes(e.op) && x?.n === n) return 'half';
        if (e.op === '&') return 'half';
      }
      if (['/', '//'].includes(e.op) && mentions(e.a, n) && isConst(e.b)) return 'half';
    }
    if (e.t === 'mem' && rootName(e)?.n === n) return e.p === 'next' || e.p === 'prev' ? 'next' : ['left', 'right'].includes(e.p) ? 'child' : 'other';
    if (e.t === 'mem' && ['next', 'left', 'right'].includes(e.p)) return e.p === 'next' ? 'next' : 'child';
    if ((e.t === 'idx' && mentions(e.i, n)) || (calledName(e) === 'get' && mentions(e.args, n))) return 'jump';
    return 'other';
  }
  // The loop whose every round starts this variable afresh, or null if nothing resets it.
  homeOf(v, L) {
    if (v.owner !== L.fn) return null;
    let home = null, depth = -1;
    for (const r of [...v.decls, ...v.sets.filter((s) => this.step(s, v) === 'other' || (s.op === '=' && !mentions(s.val, v.name)))]) {
      if (r.loops.includes(L) || r.fn !== L.fn) continue;
      const shared = L.loops.findLast((x) => r.loops.includes(x));
      const d = shared ? L.loops.indexOf(shared) : -1;
      if (d > depth) { depth = d; home = shared || null; }
    }
    return home;
  }
  spanOf(L, v, count, why, line) {
    const home = this.homeOf(v, L);
    const parent = L.loops.at(-1) || null;
    return parent && home !== parent ? { count, total: true, home, why: why || 'forward', name: v.name, line } : { count, why };
  }

  whileRounds(L) {
    const { fn } = L;
    const test = L.cond && !(L.cond.t === 'num' || /^(true|True)$/.test(L.cond.n)) ? L.cond : null;
    const inL = (r) => r.fn === fn && r.loops.includes(L);

    // A level of a breadth-first search: empties the queue that an outer loop is working through.
    const W = L.loops.findLast((x) => x.queue);
    const popped = (v) => v.pops.some(inL);
    if (W && popped(W.queue) && !(test && this.emptiness(test, fn).includes(W.queue))) return { count: W.reach, total: true, home: W.home, why: 'level' };

    if (W && W.queue.grows.some(inL) && some(L.body.map((x) => x.e), (x) => x.t === 'mem' && ['left', 'right'].includes(x.p))) return { count: W.reach, total: true, home: W.home, why: 'tree' };
    const either = splitOn(test, '||', 'or');
    if (either.length > 1) {
      const parts = either.map((c) => this.byTest(L, splitOn(c, '&&', 'and'), inL)).filter(Boolean);
      if (parts.length) return { ...parts[0], count: add(...parts.map((p) => p.count)) };
    }
    return this.byTest(L, test ? splitOn(test, '&&', 'and') : L.breaks.filter(Boolean).flatMap((c) => splitOn(c, '||', 'or')), inL) || this.byIndex(L, inL);
  }
  emptiness(test, fn) {
    const out = [];
    walkTree(test, (e) => {
      let o = null;
      if (e.t === 'call' && e.f.t === 'mem' && ['isEmpty', 'empty', 'is_empty'].includes(e.f.p)) o = e.f.o;
      o ||= this.lengthOwner(e);
      const v = this.find(o || (e.t === 'id' ? e : null), fn);
      if (v && (o || this.value(v)?.k === 'coll')) out.push(v);
    });
    return out;
  }
  byTest(L, tests, inL) {
    const { fn } = L;
    // Variables in the condition that the loop moves.
    const moves = [];
    for (const test of tests) {
      walkTree(test, (e) => {
        if (e.t === 'idx' || (e.t === 'call' && calledName(e) !== 'min' && !this.lengthOwner(e))) return false;
        const v = e.t === 'id' && this.find(e, fn);
        if (v && !moves.some((m) => m.v === v)) {
          const recs = v.sets.filter(inL);
          if (recs.length) moves.push({ v, test, recs, kinds: new Set(recs.map((r) => this.step(r, v))), always: recs.some((r) => !r.guards.some((g) => g.depth > L.loops.length)) });
        }
        return true;
      });
    }
    const has = (m, ...k) => k.some((x) => m.kinds.has(x));

    const boxes = [...new Set(tests.flatMap((t) => this.emptiness(t, fn)))].filter((v) => v.pops.some(inL) || v.sets.some((r) => inL(r) && r.op === '='));
    const counter = moves.find((m) => has(m, 'inc', 'dec') && m.always && !boxes.length);
    if (boxes.length && ['hash', 'sorted'].includes(this.value(boxes[0])?.kind)) { const it = this.byIndex(L, inL); if (it?.name) return it; }
    if (boxes.length && !moves.some((m) => has(m, 'dec') && m.always)) return this.queueRounds(L, boxes[0], inL);

    const mids = moves.filter((m) => has(m, 'mid'));
    if (mids.length) {
      const range = add(...moves.map((m) => this.start(m.v, L, inL)).filter(Boolean));
      return { ...this.spanOf(L, mids[0].v, log(range)), why: 'halving' };
    }
    for (const m of moves) {
      const { v } = m;
      if (has(m, 'half') && m.recs.some((x) => x.val && some(x.val, (y) => y.t === 'bin' && y.op === '*' && mentions(y, v.name)))) this.doubt(L.line, `${v.name} can also grow here, so this is only a guess`);
      if (has(m, 'half') || has(m, 'mod')) { const from = this.start(v, L, inL) || this.guess(fn); return { count: log(from), why: has(m, 'mod') ? 'gcd' : 'dividing' }; }
      if (has(m, 'double')) { const b = this.other(m.test, v, fn); return { count: log(b || this.guess(fn)), why: 'doubling' }; }
      if (has(m, 'next')) return { count: this.node('list').n, why: 'list' };
      if (has(m, 'child')) return { count: this.node('tree').h, why: 'path' };
      if (has(m, 'jump')) {
        if (/^(par|parent|root|p|dsu|uf)/i.test(rootName(m.recs[0].val.o || m.recs[0].val.f?.o)?.n || '')) return { count: ONE, why: 'dsu' };
        const box = this.val(rootName(m.recs[0].val), fn);
        if (box?.k === 'coll') return { count: box.size, why: 'jump' };
      }
    }
    const linear = moves.filter((m) => has(m, 'inc', 'dec', 'add'));
    if (linear.length) {
      const picked = counter ? [counter] : linear;
      const parts = picked.map((m) => this.linear(L, m, inL)).filter((p) => p?.count);
      const other = counter && linear.find((m) => m.always && m.test !== counter.test);
      const less = other && this.linear(L, other, inL);
      if (less?.count && parts[0] && !parts[0].total && !less.total && !bigger(less.count, parts[0].count) && !bigger(parts[0].count, less.count)) return { ...parts[0], count: least(parts[0].count, less.count) };
      if (parts.length) return { ...parts[0], count: add(...parts.map((p) => p.count)) };
    }
    return null;
  }
  start(v, L, inL) { // the biggest value v can have before the loop
    if (v.param && !v.sets.some((r) => !inL(r) && r.op === '=')) return this.ctx(v.owner).args[v.name]?.mag || null;
    const mags = [...v.decls, ...v.sets].filter((r) => !inL(r)).map((r) => (r.from ? this.val(id(v.name), r.fn)?.mag : r.val ? this.mag(r.val, r.fn) : null)).filter(Boolean);
    return mags.length ? add(...mags) : this.value(v)?.mag || null;
  }
  other(test, v, fn) { // what v is compared with
    const cmp = [test].flatMap((t) => (t.t === 'un' && t.op === '!' ? [t.a] : [t])).find((t) => t.t === 'bin' && ['<', '<=', '>', '>=', '!=', '!==', '==', '==='].includes(t.op));
    if (!cmp) return null;
    const side = mentions(cmp.a, v.name) ? cmp.b : cmp.a;
    return this.mag(side, fn);
  }
  linear(L, m, inL) {
    const { v, test, kinds } = m;
    const { fn } = L;
    const cmp = test.t === 'bin' && ['<', '<=', '>', '>=', '!=', '!==', '==', '==='].includes(test.op) ? test : null;
    const down = kinds.has('dec') && !kinds.has('inc');
    let count;
    if (!down && cmp) {
      const [mine, side] = mentions(cmp.a, v.name) ? [cmp.a, cmp.b] : [cmp.b, cmp.a];
      const init = [...v.decls, ...v.sets].filter((r) => !inL(r) && r.val && !r.from);
      const squared = mine.t === 'bin' && ((mine.op === '*' && mentions(mine.a, v.name) && mentions(mine.b, v.name)) || mine.op === '**');
      count = init.length === 1 && !squared ? this.gap(side, init[0].val, fn) : this.mag(side, fn);
      if (count && (squared || (side.t === 'bin' && side.op === '/' && mentions(side.b, v.name)))) {
        const whole = squared ? count : this.mag(side.a, fn);
        return whole && { ...this.spanOf(L, v, root(whole)), why: 'root' };
      }
      if (mentions(side, v.name)) count = null;
    }
    if (down) {
      count = this.start(v, L, inL);
      const init = [...v.decls, ...v.sets].filter((r) => !inL(r) && r.val && !r.from);
      if (cmp && init.length === 1) { const side = mentions(cmp.a, v.name) ? cmp.b : cmp.a; if (!isConst(side)) count = this.gap(init[0].val, side, fn) || count; }
    }
    if (!count) return null;
    const by = m.recs.find((r) => r.op === '+=' && !isConst(r.val) && this.step(r, v) === 'add') || m.recs.find((r) => r.op === '=' && this.step(r, v) === 'add');
    if (by) {
      const step = by.op === '+=' ? by.val : by.val.a.n === v.name ? by.val.b : by.val.a;
      const outer = this.find(step, fn);
      const loop = outer && L.loops.findLast((x) => [...outer.sets, ...outer.decls].some((r) => r.loops.includes(x) && (r.from === x || ['inc', 'double'].includes(this.step(r, outer)))));
      if (loop) { // j += i for every i: n/1 + n/2 + n/3 ...
        const primes = L.guards.some((g) => g.depth > L.loops.indexOf(loop));
        return { count: mul(count, primes ? logLog(count) : log(count)), total: true, home: this.homeOf(outer, loop), why: primes ? 'sieve' : 'harmonic' };
      }
      const size = this.mag(step, fn);
      if (size && !isOne(size) && !this.val(step, fn)?.elem) count = div(count, size);
    }
    const got = this.spanOf(L, v, count);
    if (!got.total && this.fromRagged(L, test, fn)) return this.spread(L, this.fromRagged(L, test, fn)) || got;
    return got;
  }
  fromRagged(L, test, fn) { let r = null; walkTree(test, (e) => { const v = (e.t === 'call' || e.t === 'mem') && this.val(e, fn); if (v?.k === 'num' && v.ragged) r = v.ragged; return !r; }); return r; }

  // No bound in the condition, but an index walks along some array.
  byIndex(L, inL) {
    const { fn } = L;
    for (const v of fn.vars.values()) {
      const steps = v.sets.filter(inL).map((r) => this.step(r, v));
      if (steps.includes('child')) return { count: this.node('tree').h, why: 'path' };
      if (steps.includes('next')) return { count: this.node('list').n, why: 'list' };
    }
    const seen = [];
    const take = (box, i) => { if (i?.t === 'bin' && isConst(i.b)) i = i.a; while (i?.t === 'un') i = i.a; const v = this.find(i, fn); if (v) seen.push([v, box]); };
    const scan = (e) => walkTree(e, (x) => {
      if (x.t === 'idx') { take(x.o, x.i); if (x.o.t === 'idx') take(x.o.o, x.o.i); }
      if (x.t === 'call' && ['charAt', 'get'].includes(calledName(x))) take(x.f.o, x.args[0]);
    });
    const dive = (list) => { for (const s of list || []) { scan([s.e, s.cond, s.update, s.iter, ...(s.items || []).map((i) => i.init)]); if (s.branches) for (const b of s.branches) { scan(b.cond); dive(b.body); } dive(s.body); } };
    scan(L.cond); scan(L.update); dive(L.body);
    for (const [v, box] of seen) {
      const recs = v.sets.filter(inL);
      if (!recs.length || !recs.every((r) => ['inc', 'dec'].includes(this.step(r, v)))) continue;
      const size = this.sizeOf(this.val(box, fn));
      if (size) return this.spanOf(L, v, size);
    }
    // while (set.contains(x + 1)) x++, entered only at the start of a run.
    const probe = some(L.cond, (x) => (x.t === 'call' && ['contains', 'has', 'count', 'containsKey', 'find'].includes(calledName(x))) || (x.t === 'bin' && x.op === 'in'));
    if (probe) {
      let box = null;
      walkTree(L.cond, (x) => { if (x.t === 'call' && x.f.t === 'mem') box ||= x.f.o; if (x.t === 'bin' && x.op === 'in') box ||= x.b; });
      const size = this.sizeOf(this.val(box, fn));
      const guarded = L.guards.some((g) => g.cond && box && mentions(g.cond, box.n)) || L.loops.at(-1)?.body.some((s) => s.t === 'if' && s.line < L.line && mentions(s.branches[0].cond, box?.n) && s.branches[0].body.some((x) => x.t === 'jump'));
      if (size) return guarded && L.loops.length ? { count: size, total: true, home: null, why: 'runs' } : { count: size };
    }
    // Cyclic sort: every swap puts one item in its final place.
    if (fn.swaps.some(inL) || this.swapsInline(L)) { const box = seen[0] && this.sizeOf(this.val(seen[0][1], fn)); if (box) return { count: box, total: L.loops.length > 0, home: null, why: 'swaps' }; }
    return null;
  }
  swapsInline(L) { return L.body.filter((s) => s.t === 'expr' && s.e.t === 'asg' && s.e.a.t === 'idx').length >= 2 || L.body.some((s) => s.t === 'expr' && s.e.t === 'asg' && s.e.a.t === 'list' && s.e.a.items.every((x) => x.t === 'idx')); }

  queueRounds(L, box, inL) {
    const { fn } = L;
    const fed = [...box.grows.filter(inL), ...box.sets.filter((r) => inL(r) && r.op === '=').flatMap((r) => { const v = r.val && this.find(r.val, fn); return v ? v.grows.filter(inL) : [r]; })];
    const parent = L.loops.at(-1) || null;
    if (!fed.length) { // only empties it, as a monotonic stack does
      const loops = box.decls[0]?.fn === fn ? box.decls[0].loops : [];
      const home = L.loops.findLast((x) => loops.includes(x)) || null;
      const kept = this.value(box)?.size;
      if (!kept) return null;
      return parent && home !== parent ? { count: kept, total: true, home, why: 'pops' } : { count: kept, why: 'pops' };
    }
    const heap = this.value(box)?.kind === 'heap' || box.heap || HEAPS.test(box.type?.name || '');
    let reach = null, why = 'visits';
    const from = (e, hops = 0) => { // where a pushed item comes from
      if (!e || reach || hops > 4) return;
      const direct = some(e, (x) => x.t === 'mem' && ['left', 'right', 'children'].includes(x.p));
      if (direct) { reach = this.node('tree').n; why = 'tree'; return; }
      if (some(e, (x) => x.t === 'mem' && x.p === 'next')) { reach = this.node('list').n; why = 'lists'; return; }
      walkTree(e, (x) => {
        const v = x.t === 'id' && !reach && this.find(x, fn);
        for (const r of v ? [...v.decls, ...v.sets.filter(inL)] : []) {
          if (r.from) {
            const src = this.val(r.from.iter, fn);
            if (src?.kids) { reach = this.node('tree').n; why = 'tree'; } else if (src?.ragged) { const outer = this.val(rootName(r.from.iter), fn); reach = heap ? src.ragged : outer?.graph || outer ? this.nodesOf(outer, fn) : this.guess(fn); why = heap ? 'relax' : 'graph'; }
          } else if (r.val && !reach && r.loops.includes(L)) {
            const src = r.val.t !== 'id' && this.val(rootName(r.val), fn);
            if (src?.inner?.ragged) { const total = src.inner.ragged; reach = heap ? total : this.nodesOf(src, fn); why = heap ? 'relax' : 'graph'; } else if (!some(r.val, (y) => y.t === 'call' && POP.has(calledName(y)))) from(r.val, hops + 1);
          }
        }
      });
    };
    for (const r of fed) from(r.val);
    if (!reach) { // a grid, if the pushes are guarded by a two-index lookup
      const grids = new Set();
      const spot = (e) => walkTree(e, (x) => { if (x.t === 'idx') { const o = x.o.t === 'idx' ? x.o.o : x.i?.t === 'list' ? x.o : null; const g = o && this.val(o, fn); if (g?.inner?.k === 'coll') grids.add(g); } });
      for (const r of fed) for (const g of r.guards) { spot(g.cond); g.not.forEach(spot); }
      const dive = (list) => { for (const s of list || []) { spot([s.e, s.cond]); (s.branches || []).forEach((b) => { spot(b.cond); dive(b.body); }); dive(s.body); } };
      dive(L.body);
      const [g] = [...grids].sort((a, b) => symbols(b.size).length - symbols(a.size).length);
      if (g) { reach = mul(g.size, g.inner.size); why = 'grid'; }
    }
    if (!reach) { // words or states ticked off in a set
      const sets = [...fn.vars.values()].filter((v) => v !== box && this.value(v)?.k === 'coll' && ['hash', 'sorted', 'seq'].includes(this.value(v).kind) && (v.pops.some(inL) || v.puts.some(inL)));
      const size = sets.map((v) => this.value(v)?.size).find((s) => s && !isOne(s));
      if (size) { reach = size; why = 'ticked'; } else {
        reach = this.guess(fn);
        this.doubt(L.line, `could not tell how many items go through ${box.name}, so it assumes one per input item`);
      }
    }
    const loops = box.decls[0]?.fn === fn ? box.decls[0].loops : [];
    // A search started again from every cell shares its visited marks, so all of them together visit each item once.
    const marks = this.marksOutside(L, inL);
    const home = marks ? marks.home : L.loops.findLast((x) => loops.includes(x)) || null;
    Object.assign(L, { queue: box, reach, home });
    if (!heap && ['graph', 'tree', 'grid', 'ticked'].includes(why)) { box.reach = why === 'tree' && (/stack/i.test(box.type?.name || '') || (!/queue/i.test(box.type?.name || '') && box.pops.every((r) => ['pop', 'pop_back', 'removeLast', 'pollLast'].includes(r.how)))) ? this.node('tree').h : reach; this.epoch++; }
    return parent && home !== parent ? { count: reach, total: true, home, why } : { count: reach, why };
  }
  nodesOf(outer, fn) {
    if (outer?.k === 'coll' && !isOne(outer.size)) return outer.size;
    const marks = [...fn.vars.values()].map((v) => this.value(v)).find((v) => v?.k === 'coll' && !isOne(v.size));
    return marks?.size || this.guess(fn);
  }
  marksOutside(L, inL) {
    for (const v of L.fn.vars.values()) {
      if (!v.puts.some(inL) && !(v.grows.some(inL) && ['hash', 'sorted'].includes(this.value(v)?.kind))) continue;
      const kind = this.value(v);
      if (kind?.k !== 'coll' || !/vis|seen|grid|board|image|mat|isC/i.test(v.name)) continue;
      const loops = v.decls[0]?.loops || [];
      return { home: L.loops.findLast((x) => loops.includes(x)) || null };
    }
    return null;
  }

  // Something sized by the queue at the start of a level: all levels together add up to every item.
  perLevel(exprs, ctx) {
    const loops = ctx.loops || [];
    const W = loops.findLast((L) => L.queue);
    if (!W) return null;
    const isLevel = (e) => { if (this.find(this.lengthOwner(e), ctx.fn) === W.queue && this.lengthOwner(e)) return true; const v = this.find(e, ctx.fn); return !!v && [...v.decls, ...v.sets].some((r) => { const o = r.val && this.lengthOwner(unwrap(r.val)); return o && this.find(o, ctx.fn) === W.queue; }); };
    return exprs.some((e) => some(e, isLevel)) ? { cost: W.reach, home: W.home } : null;
  }
  // s.substring(j, i) where an inner loop moved i on: the pieces do not overlap.
  perPiece(exprs, ctx) {
    const L = ctx.loops?.at(-1);
    if (!L) return null;
    for (const [inner, it] of this.ctx(ctx.fn).iters) if (inner.loops.at(-1) === L && it.total && it.name && exprs.some((e) => mentions(e, it.name))) return { cost: it.count, home: it.home };
    return null;
  }

  // ---- adding up the work ------------------------------------------------------------------
  block(list, ctx) {
    let sum = ONE;
    for (const s of list || []) sum = add(sum, this.statement(s, ctx));
    return sum;
  }
  statement(s, ctx) {
    const cost = (e) => this.cost(e, ctx, s.line);
    switch (s.t) {
      case 'decl': return add(ONE, ...s.items.map((i) => {
        if (i.init?.hoisted) return ONE;
        const v = i.name && ctx.fn.vars.get(i.name);
        const level = v && this.perLevel([...(i.ctor || []), ...(i.dims || [])].filter(Boolean), ctx);
        if (level) { ctx.once.push(level); return ONE; }
        const made = v && (i.ctor || i.dims?.length) ? this.volume(this.declared({ item: i, fn: ctx.fn }, v)) : ONE;
        return add(made, cost(i.init), ...(i.ctor || []).map(cost));
      }));
      case 'expr': return cost(s.e);
      case 'ret': return s.e ? cost(s.e) : ONE;
      case 'block': return this.block(s.body, ctx);
      case 'if': return add(...s.branches.map((b) => add(b.cond ? cost(b.cond) : ONE, this.block(b.body, ctx))));
      case 'loop': return this.loop(s, ctx, () => add(this.block(s.body, ctx), s.cond ? cost(s.cond) : ONE, s.update ? cost(s.update) : ONE), s.kind === 'each' ? cost(s.iter) : this.block(s.init, ctx));
      default: return ONE;
    }
  }
  loop(L, ctx, inside, before = ONE) {
    const outer = ctx.once;
    ctx.once = [];
    const it = this.rounds(L, true);
    ctx.loops = [...(ctx.loops || []), L];
    let body = inside();
    ctx.loops = ctx.loops.slice(0, -1);
    const mine = ctx.once.filter((x) => x.home === L);
    ctx.once = [...outer, ...ctx.once.filter((x) => x.home !== L)];
    body = add(body, ...mine.map((x) => x.cost));
    const cost = L.free ? body : mul(it.count, body);
    if (!L.quiet || !isOne(it.count)) this.reason(L.line, { loop: it, body, deep: L.loops.length });
    if (it.total) { ctx.once.push({ cost, home: it.home }); return before; }
    return add(before, cost);
  }
  volume(v) { return v?.k !== 'coll' ? ONE : v.inner?.root && !v.inner.fresh && this.lang !== 'cpp' ? v.size : v.inner?.ragged ? add(v.size, v.inner.ragged) : mul(v.size, this.volume(v.inner)); }

  cost(e, ctx, line) {
    if (!e || typeof e !== 'object') return ONE;
    if (Array.isArray(e)) return add(ONE, ...e.map((x) => this.cost(x, ctx, line)));
    const { fn } = ctx;
    const go = (x) => this.cost(x, ctx, line);
    const heavy = (rate, what) => { if (!isOne(rate)) this.reason(e.line || line, { does: what, cost: rate }); return rate; };
    const temp = (rate) => { ctx.temps.push({ rate, line: e.line || line }); return rate; };
    switch (e.t) {
      case 'fn': return ONE;
      case 'comp': {
        let sum = go(e.body);
        for (const L of [...e.loops].reverse()) { const inner = sum; sum = this.loop(L, ctx, () => add(inner, ...e.fors[e.loops.indexOf(L)].conds.map(go)), go(L.iter)); }
        return sum;
      }
      case 'slice': { const v = this.val(e, fn); return add(go(e.o), v ? heavy(temp(this.sizeOf(v) || ONE), 'copies a slice') : ONE); }
      case 'make': {
        const v = this.val(e, fn);
        const level = this.perLevel([...(e.dims || []), ...(e.args || [])].filter(Boolean), ctx);
        if (level) { ctx.once.push(level); temp(level.cost); return ONE; }
        const known = v?.k === 'coll' && (e.dims || e.args?.length || e.init);
        return add(...(e.args || []).map(go), known ? temp(this.volume(v)) : ONE);
      }
      case 'bin': {
        const base = add(go(e.a), go(e.b));
        if (e.op === 'in') { const box = this.val(e.b, fn); if (box?.k === 'coll' && box.kind !== 'hash' && calledName(e.b) !== 'range') return add(base, heavy(box.kind === 'sorted' ? log(box.size) : box.size, 'searches one by one')); }
        if (e.op === '+' && this.lang !== 'cpp') { const v = this.val(e, fn); const cut = [e.a, e.b].some((x) => PIECES.has(calledName(x)) && this.perPiece(x.args, ctx)); if (v?.kind === 'text' && !isOne(v.size) && !cut) return add(base, heavy(v.size, 'builds a new string')); }
        if (e.op === '*' && (e.a.t === 'list' || e.b.t === 'list')) return add(base, temp(this.volume(this.val(e, fn))));
        return base;
      }
      case 'idx': {
        const box = this.val(e.o, fn);
        const base = add(go(e.o), go(e.i));
        return box?.kind === 'sorted' ? add(base, heavy(log(box.size), 'each sorted map or set operation takes a log')) : base;
      }
      case 'asg': {
        const base = add(go(e.b), e.a.t === 'id' ? ONE : go(e.a));
        // Java builds a whole new String each time.
        const v = e.a.t === 'id' && this.find(e.a, fn);
        if (v && this.lang === 'java' && v.type?.name === 'String' && !v.type.dims && (e.op === '+=' || (e.op === '=' && e.b.t === 'bin' && e.b.op === '+' && mentions(e.b, v.name)))) {
          const size = this.value(v)?.size;
          const len = size && !isOne(size) ? size : this.runs({ fn, loops: v.sets.find((r) => r.line === (e.line || line))?.loops || [] }, v.decls[0]?.loops);
          return add(base, heavy(len || ONE, 'adding to a String copies it each time'));
        }
        return base;
      }
      case 'call': return this.callCost(e, ctx, line, go, heavy, temp);
      default: {
        let sum = ONE;
        for (const k of ['a', 'b', 'c', 'o', 'i', 'v', 'items']) if (e[k] && typeof e[k] === 'object') sum = add(sum, go(e[k]));
        return sum;
      }
    }
  }
  callCost(e, ctx, line, go, heavy, temp) {
    const { fn } = ctx;
    const name = calledName(e);
    const own = this.fnNamed(e, fn);
    let sum = add(ONE, ...e.args.map((a) => (a.t === 'kw' ? go(a.v) : go(a))));
    if (own) return add(sum, this.invoke(own, e, ctx, line));
    const lib = e.f.t === 'mem' && e.f.o.t === 'id' && !this.find(e.f.o, fn);
    const sorts = (box) => { const n = this.sizeOf(box) || ONE; ctx.temps.push({ rate: this.lang === 'python' || this.lang === 'javascript' || name === 'sorted' ? n : log(n), line: e.line || line, sort: true }); return heavy(mul(n, log(n), box?.inner?.kind === 'text' && e.args.length < 2 && !(e.f.t === 'mem' && !lib && e.args.length) ? box.inner.size : ONE), 'sorts'); };
    const math = e.f.t === 'mem' && ['Math', 'math'].includes(e.f.o.n);
    if (math) return sum;
    if (e.f.t === 'mem' && !lib) {
      sum = add(sum, go(e.f.o));
      const box = this.val(e.f.o, fn);
      if (e.loop) {
        const L = e.loop;
        const n = this.sizeOf(box) || ONE;
        if (COPIES.has(name) || (name === 'reduce' && e.args[1]?.t === 'list')) temp(n);
        return add(sum, this.loop(L, ctx, () => this.block(L.body, ctx)));
      }
      if (box?.k !== 'coll') return sum;
      const { size, kind } = box;
      if (name === 'sort') return add(sum, sorts(box));
      if (kind === 'heap' || kind === 'sorted') return LOG_OPS.has(name) ? add(sum, heavy(log(size), `each ${kind === 'heap' ? 'heap' : 'sorted map or set'} operation takes a log`)) : sum;
      if (['addAll', 'extend', 'update'].includes(name)) return add(sum, this.sizeOf(this.val(e.args[0], fn)) || ONE);
      if (kind === 'hash') return sum;
      const last = e.args[0] && some(e.args[0], (x) => x.t === 'call' || x.t === 'mem') && /"(size|length|len|begin|end)"/.test(keyOf(e.args[0]));
      if (['remove', 'insert', 'erase'].includes(name) && !last && e.args.length && kind === 'seq') return add(sum, heavy(size, 'shifts the items after it'));
      if (name === 'pop' && e.args[0]?.v === 0) return add(sum, heavy(size, 'shifts every item'));
      if (['contains', 'includes', 'count'].includes(name)) return add(sum, heavy(size, 'searches one by one'));
      const piece = PIECES.has(name) && this.perPiece(e.args, ctx);
      if (piece) { ctx.once.push(piece); temp(piece.cost); return sum; }
      if (SCANS.has(name)) { if (COPIES.has(name)) temp(size); return add(sum, heavy(size, COPIES.has(name) ? 'copies it' : 'goes through it')); }
      return sum;
    }
    if (e.loop) return add(sum, this.loop(e.loop, ctx, () => this.block(e.loop.body, ctx)));
    const boxes = e.args.map((a) => this.val(a.t === 'kw' ? null : a, fn)).filter((v) => v?.k === 'coll');
    const box = boxes[0];
    if (!box) return ['gcd', '__gcd'].includes(name) ? add(sum, log(this.mag(e.args[0], fn) || ONE)) : sum;
    if (['sort', 'sorted', 'stable_sort', 'parallelSort', 'qsort'].includes(name)) return add(sum, sorts(box));
    if (HEAP_FNS[name]) return add(sum, heavy(log(box.size), 'each heap operation takes a log'));
    if (SEARCHES.has(name)) return add(sum, heavy(log(box.size), 'binary search'));
    if (FREE_SCANS.has(name)) { if (FREE_COPIES.has(name)) temp(box.size); return add(sum, heavy(name === 'fill' ? this.volume(box) : box.size, FREE_COPIES.has(name) ? 'copies it' : 'goes through it')); }
    return sum;
  }

  // ---- calls and recursion --------------------------------------------------------------------
  invoke(fn, e, from, line) {
    if (this.stack.some((c) => c.fn === fn)) return ONE; // counted where the recursion started
    const args = e ? fn.params.map((p, i) => (e.args[i] ? this.val(e.args[i], from.fn) : null) || (p.type && !NUMBERS.test(p.type.name) ? this.input(p.name, p.type, fn.vars.get(p.name).use, fn) : p.def?.t === 'list' ? this.val(p.def, fn) : p.def ? num(ONE) : null)) : null;
    const rec = this.recursion(fn);
    const ctx = this.enter(fn, args);
    if (from) { const site = from.fn.calls.find((c) => c.e === e); ctx.visits = (site && this.runs(site)) || ONE; }
    Object.assign(ctx, { once: [], temps: [], loops: [], from });
    if (args) fn.params.forEach((p, i) => { if (!args[i]) ctx.args[p.name] = null; });
    this.stack.push(ctx);
    let out;
    if (rec) out = this.recurse(fn, ctx, rec, e, from, args);
    else {
      const sum = this.block(fn.body, ctx);
      out = { time: add(sum, ...ctx.once.map((x) => x.cost)) };
      ctx.depth = null;
    }
    this.stack.pop();
    this.used_.add(fn);
    this.temps.push(...ctx.temps.map((t) => ({ ...t, fn, rate: t.rate })));
    if (e && from && !rec && !isOne(out.time)) this.reason(line, { does: `calls ${fn.name}`, cost: out.time });
    if (out.once && from) { from.once.push({ cost: out.time, home: out.home }); return ONE; }
    return out.time;
  }
  // Calls that lead back to the same function, directly or through a helper.
  recursion(fn) {
    // A call that only swaps the arguments happens once, not again and again.
    const sites = fn.calls.filter((c) => c.to === fn && !(c.e.args.length > 1 && c.e.args.every((a) => a.t === 'id' && fn.params.some((p) => p.name === a.n)) && c.e.args.some((a, i) => a.n !== fn.params[i]?.name)));
    if (!sites.length && fn.calls.some((c) => c.to === fn)) return null;
    if (sites.length) return { sites };
    const reach = (f, seen) => f.calls.some((c) => c.to === fn || (!seen.has(c.to) && (seen.add(c.to), reach(c.to, seen))));
    return reach(fn, new Set([fn])) ? { sites: fn.calls.filter((c) => { const seen = new Set([fn]); return reach(c.to, seen); }), through: true } : null;
  }

  // The most recursive calls one run can make: sum of consecutive ones, best of alternatives.
  branches(list, fn) {
    let sum = 0, best = 0;
    const inExpr = (e) => { let n = 0; walkTree(e, (x) => {
      if (x.t === 'cond') { n += inExpr(x.c) + Math.max(inExpr(x.a), inExpr(x.b)); return false; }
      if (x.t === 'fn') { n += x.body ? this.branches(x.body, fn) : 0; return false; }
      if (x.t === 'call' && this.fnNamed(x, fn) === fn) n++;
      return true;
    }); return n; };
    for (const s of list || []) {
      if (s.t === 'if') {
        const opts = s.branches.map((b) => ({ n: inExpr(b.cond) + this.branches(b.body, fn), ends: ['ret', 'jump'].includes(b.body.at(-1)?.t) }));
        for (const o of opts.filter((x) => x.ends)) best = Math.max(best, sum + o.n);
        sum += Math.max(0, ...opts.filter((x) => !x.ends).map((x) => x.n));
        if (opts.every((x) => x.ends) && !s.branches.at(-1).cond) return Math.max(best, sum);
      } else if (s.t === 'loop') sum += inExpr([s.cond, s.iter, s.update]) + this.branches(s.body, fn);
      else if (s.t === 'block') sum += this.branches(s.body, fn);
      else if (s.t === 'decl') sum += inExpr(s.items.map((i) => i.init));
      else sum += inExpr(s.e);
      if (s.t === 'ret') return Math.max(best, sum);
    }
    return Math.max(best, sum);
  }

  // How each argument of a recursive call relates to the parameter it replaces.
  change(p, a, site, fn) {
    const n = p.name;
    a = unwrap(a);
    if (!a) return 'same';
    if (a.t === 'id' && a.n === n) return 'same';
    if (a.t === 'num' || a.t === 'str') return 'other';
    if (a.t === 'mem') { if (['left', 'right', 'child'].includes(a.p)) return 'child'; if (a.p === 'next') return 'next'; }
    if (a.t === 'slice' && rootName(a)?.n === n) return this.isMid(a.a || a.b, fn) || this.halves(a) || some([a.a, a.b], (x) => x.t === 'bin' && ['/', '//'].includes(x.op)) ? 'half' : 'less';
    if (['substring', 'substr', 'slice', 'subList'].includes(calledName(a)) && rootName(a)?.n === n) return a.args.some((x) => this.isMid(x, fn)) ? 'half' : 'less';
    if (a.t === 'bin') {
      const [x, y] = [unwrap(a.a), a.b];
      const own = mentions(a, n);
      if (a.op === '%') return 'mod';
      if (['/', '//'].includes(a.op) && x?.n === n && isConst(y)) return 'half';
      if (a.op === '>>' && x?.n === n) return 'half';
      if (this.isMid(a, fn)) return 'half';
      if (own && (a.op === '-' || a.op === '+')) {
        const rest = x?.n === n ? y : a.a;
        if (rest?.t === 'str') return 'other';
        return isConst(rest) ? 'less' : this.isCoordinate(rest, fn, site) ? 'step' : 'vary';
      }
      if (own && a.op === '&') return 'half';
      if (own && (a.op === '|' || a.op === '^')) return 'mask';
      if (isConst(y) && (a.op === '+' || a.op === '-')) {
        const v = this.find(x, fn);
        if (v && this.loopVar(v, site)) return this.startsAt(v, n, site) ? 'beyond' : 'other';
        if (v && this.isPivot(v, fn)) return 'pivot';
      }
      if (some(a, (z) => z.t === 'id' && this.isPivot(this.find(z, fn), fn))) return 'pivot';
      if (this.halves(a)) return 'half';
    }
    if (this.isMid(a, fn) || this.doubles(a, n, fn)) return 'half';
    if (a.t === 'id') {
      const v = this.find(a, fn);
      if (v) {
        const src = v.decls.find((r) => r.from);
        if (src) {
          const box = this.val(src.from.iter, fn);
          if (box?.kids || some(src.from.iter, (x) => x.t === 'mem' && x.p === 'children')) return 'child';
          if (box?.ragged || GRAPHS.test(rootName(src.from.iter)?.n || '')) return 'neighbour';
          if (this.loopVar(v, site)) return this.startsAt(v, n, site) ? 'reuse' : 'pick';
        }
        const val = v.decls.find((r) => r.val)?.val;
        if (val && val.t !== 'id') {
          if (this.loopVar(v, site)) return this.startsAt(v, n, site) ? 'reuse' : 'pick';
          if (val.t === 'idx' || calledName(val) === 'get') { const box = this.val(rootName(val), fn); if (box?.inner?.ragged || GRAPHS.test(rootName(val)?.n || '')) return 'neighbour'; }
          if (v.decls.length === 1 && !this.isPivot(v, fn)) return this.change(p, val, site, fn);
        }
        if (this.loopVar(v, site)) return this.startsAt(v, n, site) ? 'reuse' : 'pick';
        if (this.isPivot(v, fn)) return 'pivot';
      }
      return fn.params.some((q) => q.name === a.n) ? 'moved' : 'other';
    }
    if (a.t === 'un' && ['++', '--'].includes(a.op)) return 'less';
    if (['max', 'min'].includes(calledName(a))) return 'other';
    return 'other';
  }
  loopVar(v, site) { return site.loops.some((L) => (L.vars || []).includes(v.name) || (L.kind === 'for' && v.sets.some((r) => r.loops.at(-1) === L) && mentions(L.cond, v.name))); }
  startsAt(v, name, site) {
    const L = site.loops.find((x) => (x.vars || []).includes(v.name));
    if (L) return calledName(L.iter) === 'range' && L.iter.args.length > 1 && mentions(L.iter.args[0], name);
    return [...v.decls, ...v.sets].some((r) => r.val && mentions(r.val, name));
  }
  doubles(e, name, fn, hops = 0) {
    if (some(e, (x) => (x.t === 'bin' && ((x.op === '*' && (x.a.v === 2 || x.b.v === 2)) || (x.op === '<<' && x.b.v === 1)) && mentions(x, name)))) return true;
    const v = hops < 3 && e?.t === 'id' && e.n !== name && this.find(e, fn);
    return !!v && !v.param && [...v.decls, ...v.sets].some((r) => r.val && this.doubles(r.val, name, fn, hops + 1));
  }
  isPivot(v, fn) {
    return !!v && [...v.decls, ...v.sets].some((r) => r.val && (/partition|pivot/i.test(calledName(r.val) || '') || (this.fnNamed(r.val, fn) && !this.halves(r.val)) || ['get', 'index', 'indexOf', 'find'].includes(calledName(r.val)) || (r.val.t === 'idx' && /map|pos|idx|index/i.test(rootName(r.val)?.n || ''))));
  }
  isCoordinate(e, fn) { return some(e, (x) => x.t === 'id' && /^(d|dx|dy|dr|dc|di|dj|delRow|delCol|dRow|dCol|dirs?|drow|dcol|deltaRow|deltaCol|directions)$/i.test(x.n)) || (e?.t === 'id' && this.find(e, fn)?.decls.some((r) => r.from)); }

  // The furthest a parameter can go: its first value, plus whatever the code compares it with.
  reach(p, fn, ctx, given, hops = 0) {
    const mags = [given?.k === 'num' ? given.mag : given?.k === 'coll' ? given.size : null];
    const seen = (test) => walkTree(test, (e) => {
      if (e.t === 'bin' && ['==', '===', '<', '<=', '>', '>=', '!=', '!=='].includes(e.op)) for (const [x, y] of [[e.a, e.b], [e.b, e.a]]) if (x.t === 'id' && x.n === p.name && !(y.t === 'id' && fn.vars.get(y.n)?.param && y.n !== p.name && !isInput(ctx, y.n))) { if (!this.val(y, fn)?.elem) mags.push(this.mag(y, fn)); } else if (y.t === 'id' && y.n !== p.name && x.n === p.name && !hops && fn.vars.get(y.n)?.param) mags.push(this.reach(fn.params.find((q) => q.name === y.n), fn, ctx, null, 1));
    });
    const isInput = (c, n) => c.args[n]?.k === 'num' && !isOne(c.args[n].mag);
    for (const i of fn.ifs) seen(i.cond);
    for (const r of fn.returns) seen(r.e);
    const dive = (list) => { for (const s of list || []) { if (s.t === 'loop') seen(s.cond); dive(s.body); (s.branches || []).forEach((b) => dive(b.body)); } };
    dive(fn.body);
    const best = add(...mags.filter(Boolean));
    if (!isOne(best)) return best;
    return this.indexed(p, fn) || best;
  }
  // The size of whatever a parameter is used to index.
  indexed(p, fn) {
    let size = null;
    const scan = (e) => walkTree(e, (x) => { const o = x.t === 'idx' && x.i?.n === p.name ? x.o : ['charAt', 'get'].includes(calledName(x)) && x.args[0]?.n === p.name ? x.f.o : null; const s = o && this.sizeOf(this.val(o, fn)); if (s && !isOne(s)) size ||= s; return !size; });
    const all = (list) => { for (const s of list || []) { scan([s.e, s.cond, s.iter, ...(s.items || []).map((i) => i.init)]); all(s.body); (s.branches || []).forEach((b) => { scan(b.cond); all(b.body); }); } };
    all(fn.body);
    return size;
  }

  recurse(fn, ctx, { sites, through }, e, from, args) {
    const direct = sites.filter((s) => s.to === fn);
    const { params } = fn;
    const kinds = new Map(params.map((p, i) => [p, direct.map((s) => this.change(p, s.e.args[i], s, fn))]));
    const has = (...ks) => params.some((p) => kinds.get(p).some((k) => ks.includes(k)));
    const those = (...ks) => params.filter((p) => kinds.get(p).some((k) => ks.includes(k)));
    const reach = (p) => this.reach(p, fn, ctx, args ? args[params.indexOf(p)] : ctx.args[p.name]);
    // While counting the work of one call, each numeric parameter may be anywhere in its range.
    for (const p of params) if (ctx.args[p.name]?.k === 'num' || !ctx.args[p.name]) { const r = reach(p); if (r && (!isOne(r) || ctx.args[p.name])) ctx.args[p.name] = num(r, { elem: ctx.args[p.name]?.elem }); }
    this.epoch++;
    ctx.iters.clear();
    ctx.recursive = true;
    const inLoop = direct.filter((s) => s.loops.length);
    const count = this.branches(fn.body, fn);
    const work = () => { const w = this.block(fn.body, ctx); return add(w, ...ctx.once.map((x) => x.cost)); };
    const longer = params.filter((p, i) => ctx.args[p.name]?.kind === 'text' && direct.some((s) => { const a = s.e.args[i]; return a?.t === 'bin' && a.op === '+' && mentions(a, p.name); }));
    const deep = (depth) => {
      for (const p of longer) ctx.args[p.name] = { ...ctx.args[p.name], size: depth };
      ctx.depth = depth; ctx.iters.clear(); ctx.once = []; this.epoch++; return work();
    };
    const done = (time, depth, text, more = {}) => {
      ctx.depth = depth;
      ctx.visits = more.visits || time;
      this.epoch++;
      this.reason(fn.line, { recursion: text, cost: time });
      return { time, depth, ...more };
    };
    const several = direct.length ? Math.max(1, count) : 1;

    // Union-find with path compression.
    if (some(fn.body.flatMap(function flat(s) { return [s.e, ...(s.body || []).flatMap(flat), ...(s.branches || []).flatMap((b) => b.body.flatMap(flat))]; }), (x) => x.t === 'asg' && x.a.t === 'idx' && this.fnNamed(x.b, fn) === fn && x.b.args.some((a) => a.t === 'idx' && keyOf(a) === keyOf(x.a)))) {
      return done(ONE, ONE, 'union-find with path compression: almost constant per call');
    }

    const memo = fn.cached || this.memoised(fn);
    if (memo) {
      const dims = params.filter((p) => kinds.get(p).some((k) => !['same', 'child', 'next'].includes(k)) && !/bool/i.test(p.type?.name || '') && !isOne(reach(p)));
      const boxed = memo.name && this.find(memo, fn);
      const table = boxed && this.value(boxed);
      let states = dims.length ? mul(...dims.map((p) => (ctx.args[p.name]?.k === 'coll' ? ctx.args[p.name].size : reach(p)))) : ONE;
      if (table?.k === 'coll' && table.kind === 'seq' && !isOne(this.volume(table)) && !boxed.input) states = this.volume(table);
      const one = work();
      const depth = dims.length ? add(...dims.map(reach)) : ONE;
      if (fn.cached || table?.kind === 'hash' || !table) this.held.push(states);
      return done(mul(states, one), depth, ['saves results, so each of the ', states, ' states is worked out once'], { visits: states });
    }
    if (several > 1 && this.hasMiddle && !has('child') && params.some((p) => ctx.args[p.name]?.k === 'list')) {
      const depth = log(this.node('list').n);
      return done(mul(work(), depth), depth, ['splits the list in the middle, ', depth, ' levels deep'], { shrinks: true });
    }
    // A node type tells us what the input is; the recursion then visits it once.
    if (has('child') || (has('next') && !has('neighbour'))) {
      const node = this.node(has('child') ? 'tree' : 'list');
      const all = has('child') ? several > 1 || inLoop.length > 0 : true;
      const visits = has('child') && !all ? node.h : node.n;
      return done(mul(visits, work()), node.h || node.n, has('child') ? (all ? 'visits every node of the tree once' : 'goes down one path of the tree') : 'goes through the list one node at a time', { visits });
    }
    const undone = this.undoes(fn, direct);
    const marks = this.marks(fn);
    if (has('neighbour') || (has('pick') && marks?.graph && !undone)) {
      const box = marks && this.value(marks.v);
      const V = box?.k === 'coll' && !isOne(box.size) ? box.size : this.sym('V', 'the number of nodes', 'V');
      if (undone) { this.doubt(fn.line, 'explores every path, which is hard to bound'); return done(mul(power(2, V), work()), V, 'tries every path'); }
      return done(add(V, mul(V, work())), V, 'visits every node once', { once: true, home: this.markHome(marks, e, from), visits: V });
    }
    const cells = those('less', 'step');
    if (marks && !undone && cells.length >= 2 && (several >= 2 || inLoop.length)) {
      const grid = this.value(marks.v);
      const size = grid?.inner?.k === 'coll' ? mul(grid.size, grid.inner.size) : mul(...cells.slice(0, 2).map(reach));
      return done(mul(size, work()), size, 'visits every cell once', { once: true, home: this.markHome(marks, e, from), visits: size });
    }
    if (has('mod')) { const [p] = those('mod'); return done(log(reach(p)), log(reach(p)), 'the remainder shrinks fast, as in Euclid’s algorithm'); }
    if (has('pivot') && !inLoop.length) {
      const size = add(...those('pivot').map(reach), ...params.map((p) => (ctx.args[p.name]?.k === 'num' ? ctx.args[p.name].mag : ONE)));
      const w = work();
      if (isOne(w)) return done(size, size, 'each call settles one item');
      if (several < 2) { this.note('Average case. A bad pivot every time makes it quadratic.'); return done(w, log(size), 'keeps one side after each split'); }
      this.note('Average case. A bad pivot every time makes it quadratic.');
      return done(mul(w, log(size)), log(size), ['splits around a pivot, about ', log(size), ' levels deep']);
    }
    if (has('half')) {
      const halved = those('half');
      const size = add(...halved.map(reach), ...params.filter((p) => kinds.get(p).some((k) => k === 'moved' || k === 'same') && halved.some((h) => h !== p) && halved.length === 1 && ctx.args[p.name]?.k === 'num' && this.pairedWith(p, halved[0], fn)).map(reach));
      const w = work();
      const depth = log(size);
      const crit = Math.log2(several), d = degree(w);
      const text = several > 1 ? [`makes ${several} calls on half the input, `, depth, ' levels deep'] : ['halves the input each time, ', depth, ' levels deep'];
      if (Math.abs(d - crit) < 0.01 || (several === 1 && isOne(w))) return done(mul(w, depth), depth, text, { shrinks: true });
      if (d > crit) return done(w, depth, text, { shrinks: true });
      const leaves = Number.isInteger(crit) ? mul(...Array(crit).fill(size)) : size;
      return done(leaves, depth, text, { shrinks: true });
    }
    // Everything below makes the problem smaller by a fixed amount.
    const shrinking = those('less', 'beyond', 'reuse');
    const steady = shrinking.filter((p) => kinds.get(p).every((k) => ['less', 'beyond'].includes(k)));
    const varying = those('vary');
    let range = steady.length ? steady.map(reach).find((r) => !isOne(r)) || ONE : null;
    if (inLoop.length) {
      const L = inLoop[0].loops.at(-1);
      const width = mul(...inLoop[0].loops.map((x) => this.rounds(x).count));
      const byLoop = has('beyond', 'reuse');
      if (!range || isOne(range)) range = has('reuse') && varying.length ? add(...varying.map(reach)) : shrinking.length && !isOne(reach(shrinking[0])) ? reach(shrinking[0]) : isOne(width) ? this.cellsOf(fn) || this.guess(fn) : width;
      if (has('reuse')) { this.note('A rough upper bound: how deep it goes depends on the values.'); return done(mul(power(2, range), deep(range)), range, ['can pick the same item again, up to ', range, ' deep']); }
      if (byLoop) { L.free = true; ctx.iters.clear(); }
      if (byLoop) return done(mul(power(2, range), deep(range)), range, ['tries every selection: ', power(2, range)]);
      if (isOne(width)) {
        const ways = this.constWidth(L) || Math.max(2, several);
        return done(mul(power(ways, range), deep(range)), range, [`tries ${ways} options at each of the `, range, ' steps']);
      }
      if (bigger(width, range) && bigger(range, width)) return done(mul(factorial(range), deep(range)), range, ['tries every order: ', factorial(range)]);
      const [base] = symbols(width);
      return done(mul(power(base, range), deep(range)), range, ['tries ', width, ' options at each step']);
    }
    if (shrinking.length || varying.length) {
      const moved = steady.length ? [steady.find((p) => !isOne(reach(p))) || steady[0]] : [...new Set([...shrinking, ...varying])];
      const size = add(...moved.map(reach));
      const depth = isOne(size) ? this.guess(fn) : size;
      if (several === 1) return done(mul(depth, deep(depth)), depth, ['one call after another, ', depth, ' deep']);
      return done(mul(this.ways(several, moved.map(reach), depth), deep(depth)), depth, [`every call makes ${several} more, `, depth, ' levels deep']);
    }
    const size = this.guess(fn);
    this.doubt(fn.line, `could not tell how ${fn.name || 'this function'} gets closer to its end, so it assumes one step per input item`);
    return through || several === 1 ? done(mul(size, deep(size)), size, 'calls itself') : done(mul(power(several, size), deep(size)), size, 'calls itself several times');
  }
  // Two indexes that each go up to n make 2n steps: 2^(2n) is 4^n.
  ways(base, reaches, depth) {
    const sizes = reaches.filter((x) => !isOne(x));
    if (!sizes.length) return power(base, depth);
    const same = sizes.every((x) => bigger(x, sizes[0]) && bigger(sizes[0], x));
    return same ? power(base ** sizes.length, sizes[0]) : power(base, depth);
  }
  pairedWith(p, h, fn) { return fn.vars.has(p.name) && /^(l|lo|low|left|s|start|i|r|hi|high|right|e|end|j|st|ss|se)$/i.test(p.name) && /^(l|lo|low|left|s|start|i|r|hi|high|right|e|end|j|st|ss|se)$/i.test(h.name); }
  constWidth(L) {
    if (L.kind === 'each') { const n = L.iter.args; return calledName(L.iter) === 'range' ? Math.abs((n[1]?.v ?? n[0]?.v) - (n[1] ? n[0]?.v : 0)) || null : L.iter.t === 'list' ? L.iter.items.length : L.iter.t === 'str' ? L.iter.v.length : null; }
    const to = (x) => (x?.ch ? x.ch.charCodeAt(0) : x?.v);
    const b = L.cond?.t === 'bin' && L.cond.b.t === 'num' ? to(L.cond.b) : null;
    const a = to(L.init?.[0]?.items?.[0]?.init) ?? 0;
    return b ? Math.max(2, b - a + (L.cond.op === '<=' ? 1 : 0)) : null;
  }
  // `if (dp[i] != -1) return dp[i]` together with a later `dp[i] = ...`.
  memoised(fn) {
    for (const i of fn.ifs) {
      const ret = i.body.at(-1);
      if (ret?.t !== 'ret' || !ret.e) continue;
      const from = rootName(ret.e);
      const v = from && this.find(from, fn);
      if (!v || !(ret.e.t === 'idx' || calledName(ret.e) === 'get' || ret.e.t === 'id' || calledName(ret.e) === 'at') || !mentions(i.cond, from.n)) continue;
      if (v.puts.some((r) => r.fn === fn) || v.grows.some((r) => r.fn === fn)) return { t: 'id', n: from.n, field: from.field, name: from.n };
    }
    return null;
  }
  // Something set on the way in, checked before going on: visited[node] = true.
  marks(fn) {
    for (let f = fn; f !== undefined; f = f === null ? undefined : f.global ? undefined : f.parent || this.global) {
      for (const v of f?.vars.values() || []) {
        const puts = v.puts.filter((r) => r.fn === fn), adds = v.grows.filter((r) => r.fn === fn);
        if (!puts.length && !adds.length) continue;
        const kind = this.value(v)?.kind;
        const checked = fn.ifs.some((i) => mentions(i.cond, v.name)) || some(fn.returns.map((r) => r.e), (x) => x.t === 'id' && x.n === v.name) || fn.calls.some((c) => c.guards.some((g) => mentions(g.cond, v.name)));
        if (!checked || (!puts.length && kind !== 'hash' && kind !== 'sorted')) continue;
        const flat = puts.length ? puts.some((r) => r.target.o.t === 'id' && r.target.i.t !== 'list') : true;
        const byParam = puts.length ? puts.some((r) => fn.params.some((p) => mentions(r.target, p.name))) : adds.some((r) => fn.params.some((p) => mentions(r.val, p.name)));
        if (byParam) return { v, graph: flat };
      }
    }
    return null;
  }
  markHome(marks, e, from) {
    if (!from || !marks) return null;
    let { v } = marks;
    if (v.param) { const i = v.owner.params.indexOf(v.param); const a = v.owner === (e && this.fnNamed(e, from.fn)) ? rootName(e.args[i]) : null; v = a && this.find(a, from.fn); }
    if (!v || v.owner !== from.fn) return null;
    const site = from.fn.calls.find((c) => c.e === e);
    const loops = v.decls[0]?.loops || v.sets[0]?.loops || [];
    return site?.loops.findLast((L) => loops.includes(L)) || null;
  }
  // Backtracking: whatever it marked or added before the call is taken back afterwards.
  undoes(fn, sites) {
    const last = Math.max(...sites.map((s) => s.line || 0));
    for (let f = fn; f; f = f.parent || (f.global ? null : this.global)) {
      for (const v of f.vars.values()) {
        if (v.puts.some((r) => r.fn === fn && r.line >= last && v.puts.some((q) => q.fn === fn && q.line <= r.line && q !== r && keyOf(q.target) === keyOf(r.target)))) return true;
        if (v.pops.some((r) => r.fn === fn && r.line >= last) && v.grows.some((r) => r.fn === fn)) return true;
      }
    }
    return false;
  }

  // ---- space ------------------------------------------------------------------------------------
  space(entry) {
    const parts = [], output = [];
    const returned = new Set();
    for (const r of entry.returns) { const v = this.find(rootName(r.e), entry); if (v && !v.param && this.value(v)?.k === 'coll' && (r.e.t === 'id' || ['toString', 'toArray', 'str', 'join'].includes(calledName(r.e)) || r.e.t === 'make')) returned.add(v); }
    for (const r of entry.returns) if (calledName(r.e) === 'join' || r.e?.t === 'make' || r.e?.t === 'call') for (const a of r.e.args || []) { const v = this.find(a, entry); if (v && !v.param && ['join', 'String', 'valueOf'].includes(calledName(r.e) || (STRINGS.test(r.e.type?.name || '') ? 'String' : ''))) returned.add(v); }
    const vars = [...this.used_].flatMap((fn) => [...fn.vars.values()]).concat([...this.global.vars.values()]);
    const seen = new Set();
    for (const v of vars) {
      if (v.param || seen.has(v)) continue;
      seen.add(v);
      const val = this.value(v);
      if (val?.k !== 'coll' || !this.allocates(v)) continue;
      let size = this.volume(val);
      const own = this.ctxs.get(v.owner);
      if (own?.recursive && own.depth && !own.shrinks && !v.owner.global && v.owner !== entry && this.heldWhileDeeper(v)) size = mul(size, own.depth);
      if (isOne(size)) continue;
      if (returned.has(v)) output.push(size);
      else parts.push({ size, name: v.name, line: v.decls[0]?.line || v.sets[0]?.line, how: v.grows.length || v.inner.length ? 'grows to' : 'takes' });
    }
    for (const t of this.temps) {
      if (isOne(t.rate)) continue;
      const line = t.line;
      const kept = [...returned].some((v) => [...v.decls, ...v.sets, ...v.grows].some((r) => r.line === line));
      const isReturn = entry.returns.some((r) => r.line === line);
      if ((isReturn || kept) && !t.sort) output.push(t.rate);
      else if (t.sort || !parts.some((p) => p.line === line)) parts.push({ size: t.rate, line, name: t.sort ? 'sorting' : 'a copy', how: 'uses' });
    }
    for (const fn of this.used_) for (const r of fn.nodes) {
      const own = this.ctxs.get(fn);
      const size = own?.recursive ? own.visits : this.runs(r);
      if (!size || isOne(size)) continue;
      if (entry.returns.some((x) => x.e && x.e.t !== 'num')) output.push(size); else parts.push({ size, line: r.line, name: 'new nodes', how: 'take' });
    }
    for (const s of this.held) parts.push({ size: s, name: 'saved results', how: 'take' });
    for (const fn of this.used_) { const c = this.ctxs.get(fn); if (c?.depth && !isOne(c.depth)) parts.push({ size: c.depth, name: 'the call stack', how: 'grows to', line: fn.line }); }
    return { rate: add(ONE, ...parts.map((p) => p.size)), parts, output: output.length ? add(...output) : null };
  }
  // Whether each waiting call keeps its own copy, or only the last call makes one.
  heldWhileDeeper(v) { return v.decls.some((d) => v.owner.calls.some((c) => c.to === v.owner && d.guards.every((g) => c.guards.includes(g)))); }
  allocates(v) {
    if (v.input) return true;
    const copies = this.lang === 'cpp' && v.type && this.kindOf(v.type) && !v.type.ptr;
    const makes = (e) => !!e && (['make', 'list', 'comp', 'slice'].includes(e.t) || (e.t === 'bin' && this.val(e, v.owner)?.k === 'coll') || (e.t === 'cond' && (makes(e.a) || makes(e.b))) || (e.t === 'call' && (FREE_COPIES.has(calledName(e)) || ['Array', 'defaultdict', 'fill', 'map', 'from'].includes(calledName(e)) || (e.f.t === 'mem' && COPIES.has(calledName(e))))));
    return [...v.decls, ...v.sets.filter((r) => r.op === '=')].some((r) => (r.from ? false : r.item?.dims?.length || r.item?.ctor || (r.item && !r.item.init && this.kindOf(v.type)) || makes(r.val) || (copies && r.val))) || v.inner.length > 0 || (this.value(v)?.kind === 'text' && v.sets.some((r) => r.op === '+='));
  }

  note(text) { this.notes.add(text); }
  run() {
    this.notes = new Set();
    this.used_ = new Set();
    const called = new Set(this.fns.flatMap((f) => f.calls.filter((c) => c.to !== f).map((c) => c.to)));
    let entries = this.fns.filter((f) => !called.has(f) && !f.ctor && !f.parent);
    const reads = (f) => [...f.vars.values()].some((v) => v.input);
    if (entries.length > 1 || entries[0]?.name === 'main') {
      const main = entries.find((f) => f.name === 'main');
      if (main && !reads(main)) { // a main that only tries the solution out
        const others = this.fns.filter((f) => f !== main && !f.ctor && !f.parent && !this.fns.some((g) => g !== main && g !== f && g.calls.some((c) => c.to === f)));
        if (others.length) entries = others;
      } else if (main) entries = [main];
    }
    if (!entries.length) entries = this.fns.filter((f) => !f.parent && !f.ctor).slice(-1);
    if (!entries.length) entries = this.fns.slice(-1);
    this.design = entries.length > 1 && (this.fns.some((f) => f.ctor) || entries.filter((f) => f.cls && f.cls !== 'Solution').length > 1) || (entries.every((f) => f.cls && f.cls !== 'Solution') && [...this.global.vars.values()].some((v) => v.grows.length));
    return entries.map((fn) => {
      this.temps = [];
      this.held = [];
      this.used_ = new Set();
      this.reasons = new Map();
      this.doubts = new Map();
      this.notes = new Set();
      this.stack = [];
      this.ctxs = new Map([[this.global, this.globalCtx]]);
      this.epoch++;
      for (const f of this.fns) f.asking = false;
      const time = this.invoke(fn, null, null, fn.line);
      const space = this.space(fn);
      return { fn, time, space, reasons: this.reasons, doubts: [...this.doubts.values()], notes: [...this.notes] };
    });
  }
}
const rootOfShift = (e) => { while (e?.t === 'bin' && e.op === '>>') e = e.a; return e?.n; };

const WHY = {
  edges: 'goes over the edges of each node', children: 'goes over the children of each node', level: 'takes the items of one level, so all levels together',
  halving: 'halves the range each time', dividing: 'divides the value each time', gcd: 'takes a remainder each time', doubling: 'multiplies each time', list: 'goes along the linked list',
  path: 'goes down one path of the tree', jump: 'follows each item to the next', dsu: 'follows parents that stay close', root: 'stops at the square root', harmonic: 'takes bigger steps each round, so all rounds together',
  sieve: 'only steps through multiples of primes, so all rounds together', pops: 'only removes what was added earlier', runs: 'starts only at the beginning of a run', swaps: 'puts one item in place each time',
  visits: 'handles each item once', tree: 'visits every node of the tree once', lists: 'visits every list node once', ticked: 'takes each one once, as it is ticked off a set', graph: 'visits every node once', relax: 'can queue a node once per edge', grid: 'visits every cell once',
  forward: 'only moves forward, never back',
};

function explain(result, name) {
  const show = (r) => format(r, name);
  const lines = [];
  for (const [line, r] of [...result.reasons].sort((a, b) => a[0] - b[0])) {
    if (r.loop) {
      const why = WHY[r.loop.why] ? `${WHY[r.loop.why][0].toUpperCase()}${WHY[r.loop.why].slice(1)}` : '';
      const times = isOne(r.loop.count) ? 'a fixed number of times' : `${show(r.loop.count)} times`;
      lines.push({ line, text: `Loop runs ${times}${r.loop.total ? ' in total' : ''}.${why ? ` ${why}.` : ''}` });
    } else if (r.recursion) lines.push({ line, text: `Recursion: ${[r.recursion].flat().map((x) => (typeof x === 'string' ? x : show(x))).join('')}.` });
    else if (r.does) lines.push({ line, text: `${r.does[0].toUpperCase()}${r.does.slice(1)}: ${show(r.cost)}.` });
  }
  return lines;
}

// Returns { ok, lang, results: [{ name, time, space, shape, why, memory, symbols, notes, doubts }] } or { ok: false, error }.
export function analyse(code, language) {
  const lang = LANGUAGES[language] ? language : detectLanguage(code);
  if (!code.trim()) return { ok: false, lang, error: 'There is no code yet.' };
  if (!/[=(]/.test(code)) return { ok: false, lang, error: 'This does not look like code.' };
  let a, runs;
  try {
    a = new Analysis(code, lang);
    if (!a.fns.length) return { ok: false, lang, error: `Could not find any ${LANGUAGES[lang]} code to read. Check the language.` };
    runs = a.run();
  } catch (e) {
    console.debug('Complexity:', e);
    return { ok: false, lang, error: `Could not follow this code. Check that it is complete ${LANGUAGES[lang]}.` };
  }
  const results = runs.map((r) => {
    // Short names: the ones in the code first, then n, m, k and so on in order of appearance.
    const order = [...new Set([...symbols(r.time), ...symbols(r.space.rate), ...(r.space.output ? symbols(r.space.output) : []), ...[...r.reasons.values()].flatMap((x) => symbols(x.loop?.count || x.cost || ONE))])];
    const names = new Map(), taken = new Set();
    for (const s of order) { const n = a.syms.get(s)?.name; if (n && !taken.has(n)) { names.set(s, n); taken.add(n); } }
    const pool = ['n', 'm', 'k', 'p', 'q', 'r', 's', 't', 'u', 'v', 'w', 'x', 'y', 'z'];
    for (const s of order) if (!names.has(s)) { const n = pool.find((x) => !taken.has(x)) || s; names.set(s, n); taken.add(n); }
    const name = (s) => (s.startsWith('min(') ? `min(${symbols(of(s)).map(name).join(', ')})` : names.get(s) || s);
    const main = [...new Set([...symbols(r.time), ...symbols(r.space.rate), ...(r.space.output ? symbols(r.space.output) : [])])];
    const memory = [];
    for (const p of r.space.parts) if (!memory.some((m) => m.key === `${p.name}${p.line}`)) memory.push({ key: `${p.name}${p.line}`, line: p.line, text: `${p.name[0].toUpperCase()}${p.name.slice(1)} ${p.how} ${format(p.size, name)}.`, exact: p.name });
    return {
      name: r.fn.name,
      time: `O(${format(r.time, name)})`,
      space: `O(${format(r.space.rate, name)})`,
      shape: shape(r.time),
      spaceShape: shape(r.space.rate),
      output: r.space.output && !bigger(r.space.rate, r.space.output) ? `O(${format(r.space.output, name)})` : null,
      why: explain(r, name),
      memory: memory.map(({ line, text, exact }) => ({ line, text: /^(sorting|a copy|new nodes|saved results|the call stack)$/.test(exact) ? text : text.replace(/^./, exact[0]) })),
      symbols: main.filter((s) => a.syms.has(s)).map((s) => ({ name: name(s), means: a.syms.get(s).desc })),
      notes: r.notes,
      doubts: a.unclosed ? [...r.doubts, { line: null, text: 'a closing } is missing, so the end of the code may be read wrongly' }] : r.doubts,
    };
  });
  return { ok: true, lang, skipped: a.skipped, results };
}
