import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyse, detectLanguage } from '../public/complexity.js';
import { SOLUTIONS } from './solutions.js';

const last = (code, lang) => { const r = analyse(code, lang); assert.ok(r.ok, r.error); return r.results.at(-1); };

test(`time and space of ${SOLUTIONS.length} known solutions`, () => {
  const wrong = [];
  for (const [name, lang, time, space, code] of SOLUTIONS) {
    const r = last(code, lang);
    if (r.time !== `O(${time})` || r.space !== `O(${space})`) wrong.push(`${name}: got ${r.time}, ${r.space}, want O(${time}), O(${space})`);
  }
  assert.deepEqual(wrong, []);
});

test('says where the answer comes from', () => {
  const r = last('int pairs(int[] nums) {\n  int c = 0;\n  for (int i = 0; i < nums.length; i++)\n    for (int j = i + 1; j < nums.length; j++) c++;\n  return c;\n}', 'java');
  assert.deepEqual(r.why.map((w) => w.line), [3, 4]);
  assert.deepEqual(r.symbols, [{ name: 'n', means: 'the length of nums' }]);
  assert.equal(r.shape, 'n²');
});

test('code pasted without its function still works', () => {
  assert.equal(last('for (int i = 0; i < n; i++)\n  for (int j = 1; j < n; j *= 2) sum++;', 'java').time, 'O(n log n)');
});

test('a class with several operations gives one result for each', () => {
  const r = analyse('class MinHeap { PriorityQueue<Integer> pq = new PriorityQueue<>(); public void add(int x) { pq.add(x); } public int top() { return pq.peek(); } }', 'java');
  assert.deepEqual(r.results.map((x) => [x.name, x.time]), [['add', 'O(log n)'], ['top', 'O(1)']]);
});

test('admits it when it has to guess', () => {
  assert.ok(last('int f(int n) { int c = 0; while (magic(n, c)) { c = other(c); } return c; }', 'java').doubts.length);
});

test('half-typed and odd input never throws', () => {
  for (const code of ['', 'hello', '((((', '}}}}', 'SELECT * FROM t WHERE (a = 1)']) assert.doesNotThrow(() => analyse(code));
  for (const [, lang, , , code] of SOLUTIONS) for (const part of [0.3, 0.6, 0.9]) assert.doesNotThrow(() => analyse(code.slice(0, code.length * part), lang));
  assert.ok(last('int f(int[] a) { for (int x : a) { g(x);', 'java').doubts.some((d) => d.text.includes('missing')));
});

test('tells languages apart', () => {
  assert.equal(detectLanguage('def f(nums):\n    return 1'), 'python');
  assert.equal(detectLanguage('vector<int> f(vector<int>& a) { return a; }'), 'cpp');
  assert.equal(detectLanguage('const f = (a) => a.length'), 'javascript');
  assert.equal(detectLanguage('Arrays.sort(a, (x, y) -> x[0] - y[0]); int[] b = new int[n];'), 'java');
});
