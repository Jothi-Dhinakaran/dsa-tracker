// Reads Java, C, C++, JavaScript and Python into one simple tree, just detailed enough to
// count work. It is forgiving: a line it cannot read is listed in `skipped`, not an error.

export const LANGUAGES = { java: 'Java', cpp: 'C++', c: 'C', python: 'Python', javascript: 'JavaScript' };

export function detectLanguage(code) {
  if (/^\s*(def|class)\s+\w+.*:\s*(#.*)?$/m.test(code) || /^\s*(for|if|while|elif)\b[^{;]*:\s*(#.*)?$/m.test(code)) return 'python';
  const java = /\b(String|Integer|Boolean|Character|boolean|ArrayList|HashMap|System\.out|Arrays\.|Collections\.)\b|\bnew\s+int\s*\[|\bint\s*\[\]/.test(code) && !/#include|\bstd::|\bcout\b|\bvector\s*</.test(code);
  if (!java && /#include|\bvector\s*<|\bstd::|\bcout\b|\bcin\b|\bunordered_|->|\bListNode\s*\*|\bTreeNode\s*\*|&\s*\w+\s*[,)]/.test(code) && !/\bpublic\s+(static\s+)?\w/.test(code)) return 'cpp';
  if (/\b(let|const|var)\s+[\w[{]|=>|\bfunction\b|===/.test(code) && !/\b(int|public|void|String)\s+\w/.test(code)) return 'javascript';
  return 'java';
}

// ---- tokens --------------------------------------------------------------------
const OPS = ['>>>=', '<<=', '>>=', '===', '!==', '**=', '//=', '...', '&&=', '||=', '??=', '=>', '->', '++', '--', '+=', '-=', '*=', '/=', '%=',
  '&=', '|=', '^=', '==', '!=', '<=', '>=', '&&', '||', '??', '?.', '::', ':=', '**', '//', '<<'];

function tokenize(src, lang) {
  const py = lang === 'python';
  const out = [];
  const indents = [0];
  let i = 0, line = 1, depth = 0, fresh = true;
  const push = (k, v, pos = i) => { out.push({ k, v, line, pos, nl: fresh }); fresh = false; };
  while (i < src.length) {
    if (py && fresh && !depth) {
      let width = 0, j = i;
      for (; src[j] === ' ' || src[j] === '\t'; j++) width += src[j] === '\t' ? 4 : 1;
      if (src[j] === '\n' || src[j] === '\r' || src[j] === '#' || j >= src.length) { // blank line
        while (j < src.length && src[j] !== '\n') j++;
        i = j + 1; line++;
        continue;
      }
      i = j;
      if (out.length && !['nl', 'in', 'out'].includes(out.at(-1).k)) out.push({ k: 'nl', v: '\n', line: line - 1 });
      if (width > indents.at(-1)) { indents.push(width); out.push({ k: 'in', v: 'indent', line }); }
      while (width < indents.at(-1)) { indents.pop(); out.push({ k: 'out', v: 'dedent', line }); }
      fresh = false;
    }
    const c = src[i];
    if (c === '\n') { line++; i++; fresh = true; continue; }
    if (/\s/.test(c)) { i++; continue; }
    if (py ? c === '#' : src.startsWith('//', i) || (c === '#' && lang !== 'javascript')) { while (i < src.length && src[i] !== '\n') i++; continue; }
    if (!py && src.startsWith('/*', i)) {
      const end = src.indexOf('*/', i + 2);
      const stop = end < 0 ? src.length : end + 2;
      line += src.slice(i, stop).split('\n').length - 1;
      i = stop;
      continue;
    }
    if (py && c === '\\' && /^\\\r?\n/.test(src.slice(i))) { i = src.indexOf('\n', i) + 1; line++; continue; }
    const quote = py && /^[rbfu]{0,2}("""|'''|"|')/i.exec(src.slice(i, i + 5))?.[1] || (/["'`]/.test(c) ? c : null);
    if (quote && (c === quote[0] || py)) {
      const start = src.indexOf(quote, i) + quote.length;
      let j = start;
      while (j < src.length && !src.startsWith(quote, j)) { if (src[j] === '\n' && quote.length === 1 && quote !== '`') break; j += src[j] === '\\' ? 2 : 1; }
      const chr = quote === "'" && !py && lang !== 'javascript';
      push(chr ? 'num' : 'str', chr ? 97 : src.slice(start, j));
      if (chr) out.at(-1).ch = src[start];
      line += src.slice(start, j).split('\n').length - 1;
      i = j + quote.length;
      continue;
    }
    const num = /^(0[xb][\da-f_]+|\d[\d_']*\.?\d*(e[+-]?\d+)?|\.\d+)[a-z]*/i.exec(src.slice(i, i + 40));
    if (num) { push('num', Number(num[1].replace(/[_']/g, '')) || 0); i += num[0].length; continue; }
    const id = /^[\p{L}_$][\p{L}\p{N}_$]*/u.exec(src.slice(i, i + 80));
    if (id) { push('id', id[0]); i += id[0].length; continue; }
    const op = OPS.find((o) => src.startsWith(o, i) && (o !== '//' && o !== '//=' || py)) || c;
    if ('([{'.includes(op)) depth++;
    if (')]}'.includes(op)) depth = Math.max(0, depth - 1);
    push('op', op);
    i += op.length;
  }
  if (py) {
    out.push({ k: 'nl', v: '\n', line });
    while (indents.length > 1) { indents.pop(); out.push({ k: 'out', v: 'dedent', line }); }
  }
  out.push({ k: 'end', v: '', line });
  return out;
}

// ---- expressions ------------------------------------------------------------------
const PREC = {
  '??': 3, '||': 3, or: 3, '&&': 4, and: 4, '|': 5, '^': 6, '&': 7, '==': 8, '!=': 8, '===': 8, '!==': 8,
  '<': 9, '>': 9, '<=': 9, '>=': 9, instanceof: 9, in: 9, is: 9, '<<': 10, '>>': 10, '+': 11, '-': 11, '*': 12, '/': 12, '%': 12, '//': 12, '**': 14,
};
const PY_PREC = { ...PREC, '==': 4.8, '!=': 4.8, '<': 4.8, '>': 4.8, '<=': 4.8, '>=': 4.8, in: 4.8, is: 4.8, not: 4.8 };
const ASSIGN = new Set(['=', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '<<=', '>>=', '>>>=', '**=', '//=', '&&=', '||=', '??=', ':=']);
const PRIMITIVE = new Set(['int', 'long', 'short', 'byte', 'char', 'double', 'float', 'boolean', 'bool', 'void', 'unsigned', 'signed', 'size_t', 'auto', 'string', 'll']);
const MODIFIERS = new Set(['public', 'private', 'protected', 'static', 'final', 'const', 'constexpr', 'inline', 'virtual', 'abstract', 'synchronized', 'volatile', 'extern', 'explicit', 'mutable', 'register', 'async', 'export', 'default', 'transient', 'native']);
const NOT_TYPES = new Set(['return', 'new', 'delete', 'throw', 'else', 'case', 'in', 'of', 'if', 'for', 'while', 'do', 'switch', 'typeof', 'await', 'yield', 'using', 'goto', 'instanceof', 'function', 'class']);

class Parser {
  constructor(src, lang) {
    this.lang = lang;
    this.py = lang === 'python';
    this.js = lang === 'javascript';
    this.cpp = lang === 'cpp' || lang === 'c';
    this.typed = !this.py && !this.js;
    this.prec = this.py ? PY_PREC : PREC;
    this.toks = tokenize(src, lang);
    this.i = 0;
    this.skipped = [];
  }

  get t() { return this.toks[Math.min(this.i, this.toks.length - 1)]; }
  peek(n = 1) { return this.toks[Math.min(this.i + n, this.toks.length - 1)]; }
  is(v, t = this.t) { return t.v === v && t.k !== 'str' && t.k !== 'num'; }
  eat(v) { if (this.is(v)) { this.i++; return true; } return false; }
  need(v) { if (v === '}' && this.t.k === 'end') { this.unclosed = true; return; } if (!this.eat(v)) throw new SyntaxError(`expected ${v} at line ${this.t.line}, found ${this.t.v}`); }
  attempt(fn) { const at = this.i; try { const r = fn(); if (r) return r; } catch (e) { if (!(e instanceof SyntaxError)) throw e; } this.i = at; return null; }
  id() { if (this.t.k !== 'id') throw new SyntaxError(`expected a name at line ${this.t.line}`); return this.toks[this.i++].v; }
  // Index just after the bracket that closes the one at `from`.
  closing(from) {
    let depth = 0;
    for (let j = from; j < this.toks.length; j++) {
      const t = this.toks[j];
      if (t.k !== 'op') continue;
      if ('([{'.includes(t.v)) depth++;
      else if (')]}'.includes(t.v) && --depth === 0) return j + 1;
    }
    return this.toks.length - 1;
  }

  expr(min = 0) {
    let left = this.unary();
    for (;;) {
      const t = this.t;
      if (t.k !== 'op' && t.k !== 'id') return left;
      let op = t.v, width = 1;
      if (t.k === 'op' && ASSIGN.has(op) && !(this.py && op !== ':=')) {
        if (min > 1) return left;
        this.i++;
        left = { t: 'asg', op, a: left, b: this.expr(1), line: t.line };
        continue;
      }
      if (op === '?' && !this.py) {
        if (min > 2) return left;
        this.i++;
        const a = this.expr(1);
        this.need(':');
        left = { t: 'cond', c: left, a, b: this.expr(1) };
        continue;
      }
      if (this.py && op === 'if') {
        if (min > 2) return left;
        this.i++;
        const c = this.expr(3);
        this.need('else');
        left = { t: 'cond', c, a: left, b: this.expr(2) };
        continue;
      }
      if (op === '>' && this.is('>', this.peek()) && this.peek().pos === t.pos + 1) { // >> and >>> arrive as single >
        width = this.is('>', this.peek(2)) && this.peek(2).pos === t.pos + 2 ? 3 : 2;
        op = '>>';
      }
      if (this.py && op === 'not' && this.is('in', this.peek())) { op = 'in'; width = 2; }
      if (this.py && op === 'is' && this.is('not', this.peek())) width = 2;
      const p = this.prec[op];
      if (p === undefined || op === 'not' || (t.k === 'id' && !this.py && !['instanceof', 'in'].includes(op)) || p < min || (this.noIn && op === 'in')) return left;
      this.i += width;
      if (op === 'instanceof') { this.type(); if (this.t.k === 'id') this.i++; left = { t: 'bin', op, a: left, b: { t: 'num', v: 1 } }; continue; }
      left = { t: 'bin', op, a: left, b: this.expr(op === '**' ? p : p + 0.1), line: t.line };
    }
  }

  unary() {
    const t = this.t;
    if (t.k === 'op' && ['-', '+', '!', '~', '++', '--', '*', '&', '...', '**', '&&'].includes(t.v)) {
      this.i++;
      const a = this.expr(13);
      return t.v === '-' && a.t === 'num' ? { t: 'num', v: -a.v } : t.v === '...' || (this.py && t.v[0] === '*') ? { t: 'spread', a } : ['*', '&', '+', '&&'].includes(t.v) ? a : { t: 'un', op: t.v, a, line: t.line };
    }
    if (t.k === 'id' && this.py && t.v === 'not') { this.i++; return { t: 'un', op: '!', a: this.expr(4.5) }; }
    if (t.k === 'id' && !this.py && ['typeof', 'await', 'delete', 'yield', 'void'].includes(t.v)) { this.i++; return this.expr(13); }
    return this.postfix(this.primary());
  }

  postfix(e) {
    for (;;) {
      const t = this.t;
      if (t.k !== 'op') return e;
      if (t.v === '.' || t.v === '?.' || t.v === '::' || (t.v === '->' && this.cpp)) {
        this.i++;
        if (t.v === '?.' && (this.is('[') || this.is('('))) continue;
        if (this.eat('#')) { /* private field */ }
        if (this.is('<')) this.typeArgs();
        const p = this.id();
        // this.x and self.x are the field x.
        e = e.t === 'id' && (e.n === 'this' || e.n === 'self') ? { t: 'id', n: p, field: true, line: t.line } : { t: 'mem', o: e, p, line: t.line };
        if (this.typed && this.is('<')) this.attempt(() => { this.typeArgs(); return this.is('('); });
      } else if (t.v === '(') {
        this.i++;
        e = { t: 'call', f: e, args: this.args(')'), line: t.line };
      } else if (t.v === '[') {
        this.i++;
        e = this.subscript(e);
      } else if ((t.v === '++' || t.v === '--') && !t.nl) {
        this.i++;
        e = { t: 'un', op: t.v, a: e, post: true, line: t.line };
      } else return e;
    }
  }

  subscript(o) {
    if (this.py) {
      const parts = [];
      while (!this.is(']')) {
        const part = [null];
        while (!this.is(']') && !this.is(',')) { if (this.eat(':')) part.push(null); else part[part.length - 1] = this.expr(); }
        parts.push(part);
        if (!this.eat(',')) break;
      }
      this.need(']');
      const [a] = parts;
      if (a?.length > 1) return { t: 'slice', o, a: a[0], b: a[1] };
      return { t: 'idx', o, i: parts.length > 1 ? { t: 'list', items: parts.map((p) => p[0]) } : a?.[0] || { t: 'num', v: 0 } };
    }
    const i = this.expr();
    this.need(']');
    return { t: 'idx', o, i };
  }

  args(close) {
    const list = [];
    while (!this.is(close)) {
      if (this.py && this.t.k === 'id' && this.is('=', this.peek())) { const n = this.id(); this.i++; list.push({ t: 'kw', n, v: this.expr() }); }
      else {
        const e = this.expr(1);
        list.push(this.py && this.is('for') ? this.comprehension(e) : e);
      }
      if (!this.eat(',')) break;
    }
    this.need(close);
    return list;
  }

  comprehension(body) {
    const fors = [];
    while (this.eat('for')) {
      const vars = this.targets();
      this.need('in');
      const f = { vars, iter: this.expr(3), conds: [] };
      while (this.eat('if')) f.conds.push(this.expr(3));
      fors.push(f);
    }
    return { t: 'comp', body, fors };
  }

  targets() {
    const names = [];
    do {
      if (this.is('(') || this.is('[')) { this.i++; names.push(...this.targets()); this.i++; }
      else if (this.is('in')) break;
      else { this.eat('*'); names.push(this.id()); }
    } while (this.eat(','));
    return names;
  }

  lambdaParams(end) {
    const params = [];
    while (this.i < end - 1) {
      const names = [];
      let depth = 0;
      while (this.i < end - 1 && !(this.is(',') && !depth)) {
        if (this.t.k === 'op' && '<([{'.includes(this.t.v)) depth++;
        if (this.t.k === 'op' && '>)]}'.includes(this.t.v)) depth--;
        if (this.t.k === 'id') names.push(this.t.v);
        this.i++;
      }
      this.eat(',');
      if (names.length) params.push({ name: this.js ? names[0] : names.at(-1), type: null });
    }
    this.i = end;
    return params;
  }
  lambdaBody() { return this.is('{') ? this.block() : [{ t: 'ret', e: this.expr(1), line: this.t.line }]; }

  primary() {
    const t = this.t;
    if (t.k === 'num') { this.i++; return { t: 'num', v: t.v, ch: t.ch }; }
    if (t.k === 'str') { this.i++; while (this.t.k === 'str') this.i++; return { t: 'str', v: t.v }; }
    if (t.k === 'op') {
      if (t.v === '(') return this.paren();
      if (t.v === '[') {
        if (this.cpp) return this.cppLambda();
        this.i++;
        if (this.eat(']')) return { t: 'list', items: [], kind: 'seq' };
        if (this.js) while (this.eat(',')) { /* hole */ }
        const items = this.args(']');
        return items.length === 1 && items[0].t === 'comp' ? { ...items[0], kind: 'seq' } : { t: 'list', items, kind: 'seq' };
      }
      if (t.v === '{') return this.braces();
      throw new SyntaxError(`unexpected ${t.v} at line ${t.line}`);
    }
    if (t.k !== 'id') throw new SyntaxError(`unexpected end at line ${t.line}`);
    if (this.py && t.v === 'lambda') {
      this.i++;
      const params = [];
      while (!this.eat(':')) { if (this.t.k === 'id') params.push({ name: this.t.v, type: null }); this.i++; if (this.eat('=')) this.expr(); }
      return { t: 'fn', params, body: [{ t: 'ret', e: this.expr(2), line: t.line }], line: t.line };
    }
    if (this.js && (t.v === 'function' || (t.v === 'async' && this.is('function', this.peek())))) {
      this.eat('async'); this.i++; this.eat('*');
      const name = this.t.k === 'id' ? this.id() : null;
      return { t: 'fn', name, params: this.params(), body: this.block(), line: t.line };
    }
    if (t.v === 'new' && !this.py) return this.newObject();
    if ((this.is('=>', this.peek()) && this.js) || (this.is('->', this.peek()) && this.lang === 'java')) {
      this.i += 2;
      return { t: 'fn', params: [{ name: t.v, type: null }], body: this.lambdaBody(), line: t.line };
    }
    if (this.typed && (this.is('<', this.peek()) || (this.cpp && PRIMITIVE.has(t.v)))) {
      const made = this.attempt(() => {
        const type = this.type();
        if (this.is('(')) { this.i++; return { t: 'make', type, args: this.args(')') }; }
        if (this.cpp && this.is('{')) return { t: 'make', type, args: [], init: this.braces() };
        if (this.is('::')) return { t: 'id', n: type.name };
        return null;
      });
      if (made) return made;
    }
    this.i++;
    return { t: 'id', n: t.v, line: t.line };
  }

  paren() {
    const start = this.i;
    const end = this.closing(start);
    const after = this.toks[end];
    if (after && ((this.js && this.is('=>', after)) || (this.lang === 'java' && this.is('->', after)))) {
      this.i++;
      const params = this.lambdaParams(end);
      this.i++;
      return { t: 'fn', params, body: this.lambdaBody(), line: after.line };
    }
    if (this.typed) { // casts such as (int) x and (List<Integer>) x
      const cast = this.attempt(() => {
        this.i++;
        const type = this.type();
        if (!this.eat(')')) return null;
        const next = this.t;
        const operand = next.k === 'id' ? !(next.v in this.prec) : next.k !== 'op' && next.k !== 'end' || this.is('(') || (PRIMITIVE.has(type.name) && ['-', '~', '!'].includes(next.v));
        return operand && next.k !== 'end' ? this.expr(13) : null;
      });
      if (cast) return cast;
    }
    this.i++;
    if (this.eat(')')) return { t: 'list', items: [] };
    const first = this.expr(this.py ? 0 : 1);
    if (this.py && this.is('for')) { const c = this.comprehension(first); this.need(')'); return c; }
    if (!this.is(',')) { this.need(')'); return first; }
    const items = [first];
    while (this.eat(',')) if (!this.is(')')) items.push(this.expr());
    this.need(')');
    return { t: 'list', items, tuple: true };
  }

  braces() {
    this.need('{');
    const items = [];
    let map = false;
    while (!this.is('}')) {
      if (this.js && this.is('[')) { this.i++; items.push(this.expr()); this.need(']'); }
      else if (this.js && this.t.k === 'id' && this.is('(', this.peek())) { this.id(); this.params(); this.block(); }
      else items.push(this.expr(1));
      if ((this.py || this.js) && this.eat(':')) { map = true; items.push(this.expr(1)); }
      if (this.py && this.is('for')) { const c = this.comprehension(items.pop()); this.need('}'); return { ...c, kind: 'hash' }; }
      if (!this.eat(',')) break;
    }
    this.need('}');
    return { t: 'list', items, kind: this.py || (this.js && (map || !items.length)) ? 'hash' : 'seq', map };
  }

  cppLambda() {
    const line = this.t.line;
    this.i = this.closing(this.i);
    let params = [];
    if (this.is('(')) params = this.params();
    this.eat('mutable');
    if (this.eat('->')) this.type();
    if (!this.is('{')) throw new SyntaxError('expected a lambda');
    return { t: 'fn', params, body: this.block(), line };
  }

  newObject() {
    const line = this.t.line;
    this.i++;
    const type = this.js ? { name: this.id(), args: [], dims: 0 } : this.type(true);
    if (this.is('[')) {
      const dims = [];
      while (this.eat('[')) { dims.push(this.is(']') ? null : this.expr()); this.need(']'); }
      return { t: 'make', type, dims, init: this.is('{') ? this.braces() : null, line };
    }
    const args = this.eat('(') ? this.args(')') : [];
    if (this.lang === 'java' && this.is('{')) this.i = this.closing(this.i); // anonymous class
    return { t: 'make', type, args, init: this.cpp && this.is('{') ? this.braces() : null, line };
  }

  // ---- types and declarations -----------------------------------------------------
  typeArgs() {
    this.need('<');
    const args = [];
    while (!this.is('>')) {
      if (this.eat('?')) { if (this.eat('extends') || this.eat('super')) args.push(this.type()); }
      else if (this.t.k === 'num') this.i++;
      else {
        args.push(this.type());
        if (this.is('(')) this.i = this.closing(this.i); // function<void(int)>
      }
      if (!this.eat(',')) break;
    }
    this.need('>');
    return args;
  }

  type(forNew = false) {
    while (MODIFIERS.has(this.t.v) && this.t.k === 'id') this.i++;
    if (this.cpp) while (this.is('struct') || this.is('typename')) this.i++;
    let name = this.id();
    if (NOT_TYPES.has(name)) throw new SyntaxError(`${name} is not a type`);
    if (PRIMITIVE.has(name)) while (this.t.k === 'id' && PRIMITIVE.has(this.t.v)) name = this.id();
    while ((this.is('::') || this.is('.')) && this.peek().k === 'id') { this.i++; name = this.id(); }
    const args = this.is('<') ? this.typeArgs() : [];
    while (this.is('::') && this.peek().k === 'id') { this.i++; name = this.id(); }
    let dims = 0;
    if (!forNew) while (this.is('[') && this.is(']', this.peek())) { this.i += 2; dims++; }
    let ptr = false;
    if (this.cpp) while (this.is('*') || this.is('&') || this.is('&&') || this.is('const')) { ptr = true; this.i++; }
    if (this.is('...')) { this.i++; dims++; }
    return { name, args, dims, ptr };
  }

  declaration() {
    const line = this.t.line;
    if (this.js) {
      if (!['let', 'const', 'var'].includes(this.t.v)) return null;
      this.i++;
      const items = [];
      do {
        if (this.is('[') || this.is('{')) {
          const end = this.closing(this.i);
          const names = this.toks.slice(this.i, end).filter((t) => t.k === 'id').map((t) => t.v);
          this.i = end;
          items.push({ names, init: this.eat('=') ? this.expr(1) : null });
        } else {
          const name = this.id();
          if (this.eat(':')) this.type();
          items.push({ name, init: this.eat('=') ? this.expr(1) : null });
        }
      } while (this.eat(','));
      return { t: 'decl', items, line };
    }
    return this.attempt(() => {
      const type = this.type();
      if (this.cpp && this.is('[') && type.name === 'auto') {
        const end = this.closing(this.i);
        const names = this.toks.slice(this.i, end).filter((t) => t.k === 'id').map((t) => t.v);
        this.i = end;
        return { t: 'decl', items: [{ names, type: null, init: this.eat('=') ? this.expr(1) : null }], line };
      }
      const items = [];
      do {
        let ptr = type.ptr;
        while (this.is('*') || this.is('&')) { this.i++; ptr = true; }
        const item = { name: this.id(), type: { ...type, ptr }, init: null, dims: [], ctor: null };
        if (!['=', '(', '{', ';', ',', '[', ':', ')'].includes(this.t.v) || this.t.k !== 'op') { if (!this.t.nl) return null; }
        while (this.eat('[')) { item.dims.push(this.is(']') ? null : this.expr()); this.need(']'); }
        if (this.eat('=')) item.init = this.is('{') ? this.braces() : this.expr(1);
        else if (this.cpp && this.eat('(')) item.ctor = this.args(')');
        else if (this.cpp && this.is('{')) item.init = this.braces();
        else if (this.is('(')) return null;
        items.push(item);
      } while (this.eat(','));
      return { t: 'decl', items, line };
    });
  }

  params() {
    this.need('(');
    const params = [];
    while (!this.is(')')) {
      if (this.py || this.js) {
        while (this.eat('*') || this.eat('**') || this.eat('...') || this.eat('/')) { /* star args */ }
        if (this.is(')') || this.eat(',')) continue;
        if (this.is('[') || this.is('{')) { this.i = this.closing(this.i); this.eat(','); continue; }
        const p = { name: this.id(), type: null };
        if (this.eat(':')) p.type = this.py ? pyType(this.expr()) : this.type();
        if (this.eat('=')) p.def = this.expr(1);
        params.push(p);
      } else {
        const type = this.type();
        const p = { name: this.t.k === 'id' ? this.id() : '', type };
        while (this.eat('[')) { if (!this.is(']')) this.expr(); this.need(']'); p.type = { ...type, dims: (p.type.dims || 0) + 1 }; }
        if (this.eat('=')) p.def = this.expr(1);
        if (p.name) params.push(p);
      }
      if (!this.eat(',')) break;
    }
    this.need(')');
    return params;
  }

  // A function or method definition, if there is one here.
  func() {
    const line = this.t.line;
    return this.attempt(() => {
      while (this.is('@')) { this.i += 2; if (this.is('(')) this.i = this.closing(this.i); }
      if (this.eat('template')) this.typeArgs();
      while (this.t.k === 'id' && MODIFIERS.has(this.t.v)) this.i++;
      if (this.js) {
        if (this.eat('function')) this.eat('*');
        else if (!this.inClass) return null;
        if ((this.is('get') || this.is('set')) && this.peek().k === 'id') this.i++;
        this.eat('#');
      } else {
        if (this.is('<')) this.typeArgs();
        this.eat('~');
        if (!(this.t.k === 'id' && this.is('(', this.peek()))) this.type();
      }
      let name = this.id();
      while (this.eat('::')) { this.eat('~'); name = this.id(); }
      if (!this.is('(')) return null;
      const params = this.params();
      while (!this.is('{')) { // const, override, throws X, -> type, : field(x)
        if (this.is(';') || this.is('=') || this.t.k === 'end' || this.is('}')) return null;
        if (this.is('(')) this.i = this.closing(this.i); else this.i++;
      }
      return { t: 'func', name, params, body: this.block(), line };
    });
  }

  // ---- statements with braces --------------------------------------------------------
  block() {
    this.need('{');
    const inClass = this.inClass;
    this.inClass = false;
    const out = this.statements('}');
    this.inClass = inClass;
    this.need('}');
    return out;
  }
  statements(end) {
    const out = [];
    while (!this.is(end) && this.t.k !== 'end') {
      const at = this.i;
      try {
        const s = this.statement();
        if (s) out.push(s);
      } catch (e) {
        if (!(e instanceof SyntaxError)) throw e;
        this.skipped.push(this.toks[at].line);
        this.i = Math.max(at, this.i);
        // Carry on after the next semicolon or block.
        while (this.t.k !== 'end' && !this.is(end) && !this.is(';')) { if (this.is('{') || this.is('(')) this.i = this.closing(this.i); else this.i++; }
        this.eat(';');
      }
      if (this.i === at) this.i++;
    }
    return out;
  }
  body() { const s = this.statement(); return !s ? [] : s.t === 'block' ? s.body : [s]; }
  condition() { this.need('('); const at = this.t; let e = this.typed ? this.attempt(() => { const d = this.declaration(); return d && this.is(')') ? d.items[0].init : null; }) || this.expr() : this.expr(); while (this.eat(';')) e = this.expr(); this.need(')'); e.line ??= at.line; return e; }

  statement() {
    const t = this.t;
    if (t.k === 'op') {
      if (t.v === ';') { this.i++; return null; }
      if (t.v === '{' && !this.inClass) return { t: 'block', body: this.block(), line: t.line };
      if (t.v === '@') { const f = this.func(); if (f) return f; this.i += 2; if (this.is('(')) this.i = this.closing(this.i); return null; }
      if (t.v === '{') { this.i = this.closing(this.i); return null; }
    }
    if (t.k === 'id' && !this.is('(', this.peek()) || ['if', 'for', 'while', 'switch', 'catch', 'return', 'synchronized', 'super', 'throw'].includes(t.v)) {
      switch (t.v) {
        case 'if': {
          this.i++; this.eat('constexpr');
          const branches = [{ cond: this.condition(), body: this.body() }];
          this.eat(';');
          if (this.eat('else')) {
            const rest = this.body();
            if (rest.length === 1 && rest[0].t === 'if') branches.push(...rest[0].branches); else branches.push({ cond: null, body: rest });
          }
          return { t: 'if', branches, line: t.line };
        }
        case 'for': return this.forLoop();
        case 'while': { this.i++; const cond = this.condition(); return { t: 'loop', kind: 'while', init: [], cond, update: null, body: this.body(), line: t.line }; }
        case 'do': {
          this.i++;
          const body = this.body();
          this.need('while');
          return { t: 'loop', kind: 'do', init: [], cond: this.condition(), update: null, body, line: t.line };
        }
        case 'switch': return this.switchCase();
        case 'return': { this.i++; const e = this.is(';') || this.is('}') || (this.js && this.t.nl) ? null : this.expr(); this.eat(';'); return { t: 'ret', e, line: t.line }; }
        case 'break': case 'continue': this.i++; if (this.t.k === 'id' && !this.t.nl) this.i++; this.eat(';'); return { t: 'jump', v: t.v, line: t.line };
        case 'throw': this.i++; this.expr(); this.eat(';'); return { t: 'jump', v: 'throw', line: t.line };
        case 'try': {
          this.i++;
          if (this.is('(')) this.i = this.closing(this.i);
          const body = this.block();
          while (this.is('catch') || this.is('finally')) { this.i++; if (this.is('(')) this.i = this.closing(this.i); body.push(...this.block()); }
          return { t: 'block', body, line: t.line };
        }
        case 'class': case 'struct': case 'interface': case 'enum': case 'namespace': case 'union': return this.classBody();
        case 'public': case 'private': case 'protected':
          if (this.is(':', this.peek())) { this.i += 2; return null; }
          break;
        case 'import': case 'package': case 'using': case 'typedef': while (!this.is(';') && this.t.k !== 'end' && !(this.js && this.peek().nl)) this.i++; this.i++; return null;
        default:
      }
      if (MODIFIERS.has(t.v)) { // public class X
        let j = 0;
        while (MODIFIERS.has(this.peek(j).v)) j++;
        if (['class', 'interface', 'enum', 'struct'].includes(this.peek(j).v)) { this.i += j; return this.classBody(); }
      }
      if (this.is(':', this.peek()) && !this.inClass && t.v !== 'default') { this.i += 2; return null; } // label
    }
    if (this.inClass || !this.insideFunc || (this.js && (t.v === 'function' || t.v === 'async'))) { const f = this.func(); if (f) return f; }
    const decl = this.declaration();
    if (decl) { this.eat(';'); return decl; }
    let e = this.expr();
    if (this.is(',')) { const items = [e]; while (this.eat(',')) items.push(this.expr()); e = { t: 'seq', items }; }
    this.eat(';');
    return { t: 'expr', e, line: t.line };
  }

  classBody() {
    const line = this.t.line;
    const kind = this.toks[this.i++].v;
    const name = this.t.k === 'id' ? this.id() : '';
    while (!this.is('{')) { if (this.is(';') || this.t.k === 'end') { this.i++; return null; } this.i++; }
    if (kind === 'enum') { this.i = this.closing(this.i); this.eat(';'); return null; }
    this.need('{');
    const saved = [this.inClass, this.insideFunc];
    this.inClass = kind !== 'namespace';
    this.insideFunc = false;
    const body = this.statements('}');
    [this.inClass, this.insideFunc] = saved;
    this.need('}');
    this.eat(';');
    return { t: 'class', name, body, line };
  }

  forLoop() {
    const line = this.t.line;
    this.i++;
    this.eat('await');
    this.need('(');
    const each = this.attempt(() => {
      let names;
      if (this.js) {
        if (['let', 'const', 'var'].includes(this.t.v)) this.i++;
        const end = this.is('[') || this.is('{') ? this.closing(this.i) : this.i + 1;
        names = this.toks.slice(this.i, end).filter((t) => t.k === 'id').map((t) => t.v);
        this.i = end;
        if (!this.eat('of') && !this.eat('in')) return null;
      } else {
        const type = this.type();
        if (this.cpp && this.is('[')) { const end = this.closing(this.i); names = this.toks.slice(this.i, end).filter((t) => t.k === 'id').map((t) => t.v); this.i = end; }
        else names = [this.id()];
        if (!this.eat(':')) return null;
        this.eachType = type;
      }
      const iter = this.expr();
      this.need(')');
      return { names, iter, type: this.js ? null : this.eachType };
    });
    if (each) return { t: 'loop', kind: 'each', vars: each.names, varType: each.type, iter: each.iter, body: this.body(), line };
    const init = [];
    if (!this.eat(';')) {
      const s = this.attempt(() => { this.noIn = true; const d = this.declaration(); return d && this.eat(';') ? d : null; });
      this.noIn = false;
      if (s) init.push(s); else { init.push({ t: 'expr', e: this.sequence(';'), line }); this.need(';'); }
    }
    const cond = this.is(';') ? null : this.sequence(';');
    this.need(';');
    const update = this.is(')') ? null : this.sequence(')');
    this.need(')');
    return { t: 'loop', kind: 'for', init, cond, update, body: this.body(), line };
  }
  sequence() { const items = [this.expr()]; while (this.eat(',')) items.push(this.expr()); return items.length > 1 ? { t: 'seq', items } : items[0]; }

  switchCase() {
    const line = this.t.line;
    this.i++;
    const cond = this.condition();
    this.need('{');
    const branches = [];
    while (!this.is('}') && this.t.k !== 'end') {
      if (this.eat('case') || this.is('default')) {
        while (!this.is(':') && !this.is('->') && this.t.k !== 'end') this.i++;
        this.i++;
        branches.push({ cond, body: [] });
        continue;
      }
      const at = this.i;
      const s = this.statement();
      if (s && branches.length) branches.at(-1).body.push(s);
      if (this.i === at) this.i++;
    }
    this.need('}');
    return { t: 'if', branches: branches.length ? branches : [{ cond, body: [] }], line };
  }

  // ---- Python ------------------------------------------------------------------------
  pyBlock() {
    this.need(':');
    if (this.t.k !== 'nl') { const s = this.pyLine(); return s; }
    while (this.t.k === 'nl') this.i++;
    if (this.t.k !== 'in') throw new SyntaxError(`expected an indented block at line ${this.t.line}`);
    this.i++;
    const out = this.pyStatements();
    if (this.t.k === 'out') this.i++;
    return out;
  }
  pyStatements() {
    const out = [];
    while (this.t.k !== 'out' && this.t.k !== 'end') {
      if (this.t.k === 'nl') { this.i++; continue; }
      const at = this.i;
      try { out.push(...this.pyStatement()); } catch (e) {
        if (!(e instanceof SyntaxError)) throw e;
        this.skipped.push(this.toks[at].line);
        this.i = Math.max(at, this.i);
        while (!['nl', 'end', 'out'].includes(this.t.k)) this.i++;
        if (this.peek().k === 'in') { this.i += 2; for (let d = 1; d && this.t.k !== 'end'; this.i++) d += this.t.k === 'in' ? 1 : this.t.k === 'out' ? -1 : 0; }
      }
      if (this.i === at) this.i++;
    }
    return out;
  }
  pyTuple() {
    const e = this.expr();
    if (!this.is(',')) return e;
    const items = [e];
    while (this.eat(',')) if (!['nl', 'end'].includes(this.t.k) && !this.is('=') && !this.is(':')) items.push(this.expr());
    return { t: 'list', items, tuple: true };
  }
  pyStatement() {
    const t = this.t;
    if (t.k === 'op' && t.v === '@') {
      let cached = false;
      while (this.t.k !== 'nl') { cached ||= /^(lru_cache|cache|memoize)$/.test(this.t.v); this.i++; }
      this.i++;
      const [f] = this.pyStatement();
      if (f?.t === 'func') f.cached ||= cached;
      return [f];
    }
    if (t.k === 'id') {
      switch (t.v) {
        case 'async': this.i++; return this.pyStatement();
        case 'def': {
          this.i++;
          const name = this.id();
          const params = this.params().filter((p) => p.name !== 'self' && p.name !== 'cls');
          if (this.eat('->')) this.expr();
          return [{ t: 'func', name, params, body: this.pyBlock(), line: t.line }];
        }
        case 'class': this.i++; { const name = this.id(); if (this.is('(')) this.i = this.closing(this.i); return [{ t: 'class', name, body: this.pyBlock(), line: t.line }]; }
        case 'if': {
          this.i++;
          const branches = [{ cond: this.expr(), body: this.pyBlock() }];
          while (this.skipLines(['elif', 'else'])) {
            if (this.eat('elif')) branches.push({ cond: this.expr(), body: this.pyBlock() });
            else { this.i++; branches.push({ cond: null, body: this.pyBlock() }); break; }
          }
          return [{ t: 'if', branches, line: t.line }];
        }
        case 'for': {
          this.i++;
          const vars = this.targets();
          this.need('in');
          const iter = this.pyTuple();
          const loop = { t: 'loop', kind: 'each', vars, iter, body: this.pyBlock(), line: t.line };
          return this.skipLines(['else']) ? (this.i++, [loop, ...this.pyBlock()]) : [loop];
        }
        case 'while': {
          this.i++;
          const cond = this.expr();
          const loop = { t: 'loop', kind: 'while', init: [], cond, update: null, body: this.pyBlock(), line: t.line };
          return this.skipLines(['else']) ? (this.i++, [loop, ...this.pyBlock()]) : [loop];
        }
        case 'try': case 'with': {
          this.i++;
          while (!this.is(':')) this.i++;
          const body = this.pyBlock();
          while (this.skipLines(['except', 'finally', 'else'])) { while (!this.is(':')) this.i++; body.push(...this.pyBlock()); }
          return [{ t: 'block', body, line: t.line }];
        }
        default:
      }
    }
    return this.pyLine();
  }
  skipLines(words) {
    let j = 0;
    while (this.peek(j).k === 'nl') j++;
    if (!words.includes(this.peek(j).v) || this.peek(j).k !== 'id') return false;
    this.i += j;
    return true;
  }
  pyLine() {
    const out = [];
    do {
      const t = this.t;
      if (['nl', 'end', 'out'].includes(t.k)) break;
      if (t.k === 'id' && ['pass', 'break', 'continue', 'import', 'from', 'global', 'nonlocal', 'raise', 'del', 'assert'].includes(t.v)) {
        const names = [];
        while (!['nl', 'end'].includes(this.t.k) && !this.is(';')) { if (this.t.k === 'id') names.push(this.t.v); this.i++; }
        out.push(t.v === 'global' || t.v === 'nonlocal' ? { t: 'outer', names: names.slice(1) } : { t: 'jump', v: t.v === 'raise' ? 'throw' : t.v, line: t.line });
      } else if (this.eat('return')) out.push({ t: 'ret', e: ['nl', 'end'].includes(this.t.k) ? null : this.pyTuple(), line: t.line });
      else {
        let e = this.pyTuple();
        let type = null;
        if (this.eat(':')) type = pyType(this.expr());
        const chain = [e];
        let op = null;
        while (this.t.k === 'op' && ASSIGN.has(this.t.v)) { op = this.t.v; this.i++; chain.push(this.pyTuple()); }
        if (op) { e = chain.pop(); for (const a of chain) { out.push({ t: 'expr', e: { t: 'asg', op, a, b: e, type, line: t.line }, line: t.line }); } } else if (!type) out.push({ t: 'expr', e, line: t.line });
      }
    } while (this.eat(';'));
    return out;
  }

  program() {
    if (this.py) return this.pyStatements();
    const out = [];
    while (this.t.k !== 'end') { out.push(...this.statements('}')); this.eat('}'); }
    return out;
  }
}

// List[List[int]] and Optional[TreeNode] as the same shape as a Java or C++ type.
function pyType(e) {
  if (!e) return null;
  if (e.t === 'bin' && e.op === '|') return pyType(e.a);
  if (e.t === 'str') return { name: e.v.replace(/\W.*$/, ''), args: [], dims: 0 };
  if (e.t === 'mem') return pyType({ t: 'id', n: e.p });
  if (e.t === 'id') return { name: e.n, args: [], dims: 0 };
  if (e.t !== 'idx') return null;
  const args = (e.i.t === 'list' ? e.i.items : [e.i]).map(pyType).filter(Boolean);
  const name = pyType(e.o)?.name;
  return name === 'Optional' ? args[0] || null : { name, args, dims: 0 };
}

export function parseCode(src, lang) {
  const p = new Parser(src, lang);
  const body = p.program();
  return { body, skipped: [...new Set(p.skipped)], unclosed: !!p.unclosed };
}
