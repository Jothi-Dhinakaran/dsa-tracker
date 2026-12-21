import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, readdir, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { apply, emptyState, leetcodeOps, takeuforwardPush, cleanLeetcodeUser, isLinked, addDays, dayOf } from '../public/rules.js';
import { parseSheet, diffSheets, SheetFormatError } from '../lib/sheet.js';
import { openStore } from '../lib/store.js';

const run = (...ops) => ops.reduce(apply, emptyState());
const at = (day, time = '12:00') => new Date(`${day}T${time}`).toISOString();
const unix = (day) => String(Date.parse(at(day)) / 1000);

// A page in the same shape takeUforward serves: split chunks, per-shape fields, shared values.
function page(rows, fields = [
  ['id', 'slug', 'type', 'label', 'children'],
  ['id', 'slug', 'type', 'layoutType', 'label', 'duration', 'redirectTo', 'leetcode_link', 'topic_tags', 'difficulty'],
]) {
  const data = `5:{"title":"a } tricky \\" string","sheet_syllabus":${JSON.stringify({ fields, rows, roots: [0] })},"after":1}`;
  const cut = Math.floor(data.length / 2);
  return [data.slice(0, cut), data.slice(cut)].map((s) => `<script>self.__next_f.push(${JSON.stringify([1, s])})</script>`).join('');
}
const go = (slug) => ({ layoutType: 'practice', contentType: 'dsa', itemSlug: slug });
const ROWS = [
  [0, 1, 'arrays', 'category', 'Arrays', [1, 4]],
  [0, 2, 'easy', 'category', 'Easy', [2, 3]],
  [1, 10, 'two-sum', 'item', 'practice', 'Two Sum', '12 min', go('two-sum'), 'https://leetcode.com/problems/two-sum/', [{ name: 'Arrays' }], 'core'],
  [1, 11, 'evil', 'item', 'practice', 'Odd link', '3 min', go('evil'), 'javascript:alert(1)', '$3:props:data:sheet:sheet_syllabus:rows:2:9', 'basic'],
  [0, 10, 'contest', 'contest', 'Contest', []],
];

test('reads sections, links and shared values from the sheet page', () => {
  const sheet = parseSheet(page(ROWS));
  assert.equal(sheet.total, 2);
  assert.deepEqual(sheet.sections[0].groups.map((g) => [g.label, g.items]), [['Easy', ['10', '11']]]);
  assert.equal(sheet.problems[10].title, 'Two Sum', 'a contest with the same id must not replace the problem');
  assert.equal(sheet.problems[10].minutes, 12);
  assert.deepEqual(sheet.problems[11].topics, ['Arrays']);
  assert.equal(sheet.problems[11].leetcode, null, 'only web links are kept');
});

test('reports a changed page instead of returning an empty sheet', () => {
  assert.throws(() => parseSheet('<html></html>'), SheetFormatError);
  assert.throws(() => parseSheet(page([[0, 1, 'a', 'category', 'Empty', []]])), SheetFormatError);
});

test('lists problems added to and removed from the sheet', () => {
  const diff = diffSheets({ problems: { 1: {}, 2: {} } }, { problems: { 2: {}, 3: {} } });
  assert.deepEqual(diff, { added: ['3'], removed: ['1'] });
});

test('the extension reads the same page: only solved problems, once each', async () => {
  const source = await readFile(new URL('../extension/read-ticks.js', import.meta.url), 'utf8');
  const readTicks = new Function(`${source}; return readTicks;`)();
  const fields = [['id', 'type', 'label', 'children'], ['id', 'type', 'layoutType', 'status', 'label']];
  const rows = [[0, 1, 'category', 'A', [1, 2, 3, 4]], [1, 10, 'item', 'practice', 'solved', 'x'], [1, 11, 'item', 'practice', 'unsolved', 'solved'],
    [1, 12, 'item', 'learning', 'solved', 'y'], [1, 12, 'item', 'learning', 'solved', 'y']];
  const scripts = page(rows, fields).split('</script>').map((s) => s.replace('<script>', ''));
  assert.deepEqual(readTicks(['var x = 1', ...scripts]), ['10', '12']);
  assert.equal(readTicks(['var x = 1']), null);
});

const ticks = (done, day) => ({ type: 'takeuforward.sync', done, at: at(day), reviewable: done.filter((id) => id !== '99') });

test('first takeUforward import is undated and spreads out revision', () => {
  const ids = ['1', '2', '3', '4', '99'];
  const state = run(
    { type: 'progress.set', id: '1', status: 'done', at: at('2026-02-01') },
    { type: 'progress.set', id: '2', status: 'done', at: at('2026-02-01') },
    { type: 'progress.set', id: '2', status: 'todo', at: at('2026-02-02') },
    ticks([...ids, '5', '6'], '2026-03-01'),
  );
  assert.equal(dayOf(state.progress[1].doneAt), '2026-02-01', 'what you already marked is left alone');
  assert.equal(state.progress[2].status, 'todo', 'what you un-ticked here stays un-ticked');
  assert.ok(state.progress[3].undated);
  assert.equal(state.progress[99].review, null);
  assert.deepEqual([3, 4, 5, 6].map((id) => state.progress[id].review.due), ['2026-03-04', '2026-03-04', '2026-03-04', '2026-03-05']);
});

test('later takeUforward changes are dated and follow un-ticks, but not mass ones', () => {
  let state = run(ticks(['3'], '2026-03-01'), ticks(['3', '4'], '2026-03-02'));
  assert.ok(!state.progress[4].undated);
  assert.equal(state.progress[4].review.due, '2026-03-05');
  state = apply(state, { type: 'progress.set', id: '4', status: 'todo', at: at('2026-03-02', '13:00') });
  state = apply(state, ticks(['3', '4'], '2026-03-03'));
  assert.equal(state.progress[4].status, 'todo', 'un-ticked here, still ticked there');
  assert.ok(apply(state, ticks(['3', '4', '5'], '2026-03-09')).progress[5].undated, 'a long gap means the day is unknown');
  assert.equal(apply(state, ticks(['4'], '2026-03-03')).progress[3].status, 'todo');
  assert.equal(apply(state, ticks([], '2026-03-03')), state, 'signed out changes nothing');
  const many = Array.from({ length: 20 }, (_, i) => String(100 + i));
  state = run(ticks(many, '2026-03-01'), ticks(['100'], '2026-03-02'));
  assert.equal(state.progress[119].status, 'done');
  assert.ok(state.takeuforward.paused);
  assert.deepEqual(takeuforwardPush(state, sheetOf(many)), [], 'nothing is sent while paused');
  assert.ok(!apply(state, ticks(many, '2026-03-02')).takeuforward.paused, 'resumes when the ticks are back');
  state = [{ type: 'takeuforward.merge' }, ticks(['100'], '2026-03-02')].reduce(apply, state);
  assert.equal(takeuforwardPush(state, sheetOf(many)).length, 19, 'after choosing to merge, both sides keep everything');
});

const sheetOf = (items) => ({ sections: [{ label: 'Arrays', groups: [{ label: 'Easy', items }] }] });

test('tracker changes are sent to takeUforward, and both sides settle', () => {
  const sheet = sheetOf(['1', '2', '3', '4']);
  const push = (s) => takeuforwardPush(s, sheet).map((c) => `${c.tick ? '+' : '-'}${c.id}`);
  assert.deepEqual(push(run({ type: 'progress.set', id: '1', status: 'done', at: at('2026-03-01') })), [], 'never before the first look');
  let state = run(ticks(['2', '3'], '2026-03-01'),
    { type: 'progress.set', id: '1', status: 'done', at: at('2026-03-01') }, { type: 'progress.set', id: '2', status: 'todo', at: at('2026-03-01') });
  assert.deepEqual(takeuforwardPush(state, sheet)[0], { id: '1', tick: true, section: 'Arrays', group: 'Easy' });
  assert.deepEqual(push(state), ['+1', '-2']);
  state = apply(state, ticks(['3', '1'], '2026-03-01'));
  assert.deepEqual(push(state), [], 'settled');
  state = apply(state, ticks(['3'], '2026-03-02'));
  assert.equal(state.progress[1].status, 'todo', 'un-ticking there reaches here even if it was ticked here first');
  assert.deepEqual(push(state), [], 'and is not sent back');
});

const SHEET = { problems: {
  10: { id: '10', leetcode: 'https://leetcode.com/problems/two-sum/' },
  12: { id: '12', leetcode: 'https://leetcode.com/problems/two-sum/description/' },
  13: { id: '13', leetcode: null },
} };

test('a LeetCode solve ticks every matching problem, dated when it was solved', () => {
  const ops = leetcodeOps(emptyState(), SHEET, [
    { titleSlug: 'two-sum', timestamp: unix('2026-03-05') }, { titleSlug: 'two-sum', timestamp: unix('2026-03-02') }, { titleSlug: 'unrelated', timestamp: unix('2026-03-05') },
  ]);
  assert.deepEqual(ops.map((o) => o.id), ['10', '12']);
  const state = ops.reduce(apply, emptyState());
  assert.equal(dayOf(state.progress[10].doneAt), '2026-03-02');
  assert.equal(leetcodeOps(state, SHEET, [{ titleSlug: 'two-sum', timestamp: unix('2026-03-05') }]).length, 0, 'done problems are left alone');
});

test('un-ticking sticks until the problem is solved again', () => {
  const state = run(
    { type: 'progress.set', id: '10', status: 'done', at: at('2026-03-02'), source: 'leetcode' },
    { type: 'progress.set', id: '10', status: 'todo', at: at('2026-03-04') },
    { type: 'progress.set', id: '12', status: 'done', at: at('2026-03-02') },
  );
  assert.equal(leetcodeOps(state, SHEET, [{ titleSlug: 'two-sum', timestamp: unix('2026-03-02') }]).length, 0);
  assert.deepEqual(leetcodeOps(state, SHEET, [{ titleSlug: 'two-sum', timestamp: unix('2026-03-06') }]).map((o) => o.id), ['10']);
});

test('revision spacing grows when remembered and restarts when forgotten', () => {
  let state = run({ type: 'progress.set', id: '10', status: 'done', at: at('2026-03-01') });
  assert.equal(state.progress[10].review.due, '2026-03-04');
  const grade = (day, remembered) => { state = apply(state, { type: 'review.grade', id: '10', remembered, day }); return state.progress[10].review; };
  assert.equal(grade('2026-03-02', true).due, '2026-03-04', 'not due yet, so nothing changes');
  assert.equal(grade('2026-03-04', true).due, '2026-03-11');
  assert.equal(grade('2026-03-04', true).due, '2026-03-11', 'a repeated click counts once');
  assert.equal(grade('2026-03-11', false).due, '2026-03-12');
  assert.equal(grade('2026-03-12', true).due, '2026-03-19');
  assert.equal(grade('2026-03-19', true).due, '2026-04-09');
  assert.equal(grade('2026-04-09', true).due, '2026-06-08');
  assert.equal(grade('2026-06-08', true), null, 'finished after the last interval');
});

test('lessons are not scheduled for revision', () => {
  assert.equal(run({ type: 'progress.set', id: '1', status: 'done', at: at('2026-03-01'), reviewable: false }).progress[1].review, null);
});

test('the same problem is planned once per day, and stopping a repeat keeps its past', () => {
  const state = run(
    { type: 'task.add', task: { id: 'a', date: '2026-03-01', problemId: '10' } },
    { type: 'task.add', task: { id: 'b', date: '2026-03-01', problemId: '10' } },
    { type: 'routine.add', routine: { id: 'r', text: 'Revise', from: '2026-03-01', days: [0, 1] } },
    { type: 'routine.toggle', id: 'r', day: '2026-03-01', done: true },
    { type: 'routine.stop', id: 'r', day: '2026-03-05' },
  );
  assert.equal(state.tasks.length, 1);
  assert.deepEqual([state.routines[0].until, state.routines[0].done], ['2026-03-05', { '2026-03-01': true }]);
});

test('rejects unknown changes and cleans settings', () => {
  assert.throws(() => run({ type: 'constructor' }));
  assert.throws(() => run({ type: 'note.save', id: '__proto__', title: 'x', at: at('2026-03-01') }));
  const { settings } = run({ type: 'settings.set', patch: { dailyGoal: 999, leetcodeUser: 'https://leetcode.com/u/some_one/', other: 1 } });
  assert.deepEqual(settings, { leetcodeUser: 'some_one', dailyGoal: 20, theme: 'system' });
  assert.equal(cleanLeetcodeUser('two words'), '');
});

test('an account is linked by either site, and stays linked while ticks are re-read', () => {
  assert.equal(isLinked(emptyState()), false);
  assert.equal(isLinked(run({ type: 'settings.set', patch: { leetcodeUser: 'someone' } })), true);
  const synced = run(ticks(['1'], '2026-03-01'));
  assert.equal(isLinked(synced), true);
  assert.equal(isLinked(apply(synced, { type: 'takeuforward.merge' })), true);
  assert.equal(isLinked({ ...synced, takeuforward: { seen: ['1'], checkedAt: null, paused: false } }), true, 'data saved before links were recorded');
});

test('day arithmetic crosses months and years', () => {
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(addDays('2028-03-01', -1), '2028-02-29');
});

test('saves survive a restart, keep a backup, and never overwrite damaged data', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'tracker-'));
  const store = await openStore(dir);
  await Promise.all([1, 2, 3].map((n) => store.commit(apply(store.state, { type: 'task.add', task: { id: `t${n}`, date: '2026-03-01', text: `Task ${n}` } }))));
  assert.equal((await openStore(dir)).state.tasks.length, 3);
  assert.equal((await readdir(join(dir, 'backups'))).length, 1);
  await writeFile(join(dir, 'state.json'), '{"broken');
  await assert.rejects(openStore(dir), /could not be read/);
  assert.equal(await readFile(join(dir, 'state.json'), 'utf8'), '{"broken');
});
