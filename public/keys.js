// Single-key shortcuts. They never fire while you are typing or a dialog is open.
import { current, go, setStatus, planProblem, problemOf, isDone, toast } from './store.js';
import { dayOf } from './rules.js';
import { step } from './parts.js';

export const typing = (e) => e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || !!document.querySelector('dialog[open]')
  || !!e.target.closest?.('input, textarea, select, [contenteditable=true], [contenteditable=""]');

export const SHORTCUTS = [
  ['Anywhere', [['Ctrl K', 'Search and commands'], ['1 to 6', 'Switch page'], ['/', 'Search this page'], ['N', 'Add a task for today'], ['?', 'Show these shortcuts']]],
  ['In a list of problems', [['J  K', 'Next, previous'], ['Enter', 'Open'], ['X', 'Tick or untick'], ['P', 'Plan for today']]],
  ['With a problem open', [['J  K', 'Next, previous problem'], ['X', 'Tick or untick'], ['Esc', 'Close']]],
  ['On Today and Revise', [['←  →', 'Previous, next day'], ['F  R', 'Forgot, Remembered']]],
];

const rows = () => [...document.querySelectorAll('main .row button.row-title')];
function moveRow(by) {
  const all = rows();
  if (!all.length) return;
  const at = all.indexOf(document.activeElement);
  const next = at < 0 ? all.find((el) => el.getBoundingClientRect().top > 60) || all[0] : all[at + by];
  if (!next) return;
  next.focus({ preventScroll: true });
  next.scrollIntoView({ block: 'nearest' });
}

// Returns true when the key did something.
export function shortcut(e, { route, pages, search, help, shiftDay }) {
  const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  if (pages[Number(key) - 1]) go(pages[Number(key) - 1]);
  else if (key === '?') help();
  else if (key === '/') {
    const box = document.querySelector('main input[type=search]');
    if (box && !route.open) { box.focus(); box.select(); } else search();
  } else if (key === 'n') {
    go('today');
    setTimeout(() => document.querySelector('.composer input')?.focus(), 60);
  } else if (key === 'j' || key === 'k') {
    if (route.open) step(route.open, key === 'j' ? 1 : -1); else moveRow(key === 'j' ? 1 : -1);
  } else if ((key === 'ArrowDown' || key === 'ArrowUp') && !route.open && rows().includes(document.activeElement)) moveRow(key === 'ArrowDown' ? 1 : -1);
  else if ((key === 'ArrowLeft' || key === 'ArrowRight') && route.view === 'today' && !route.open) shiftDay(key === 'ArrowRight' ? 1 : -1);
  else if ((key === 'x' || key === 'p') && !e.repeat) {
    const id = route.open || document.activeElement.closest?.('main .row')?.dataset.problem;
    if (!id) return false;
    const d = current();
    if (key === 'x') setStatus(id, isDone(d.state, id) ? 'todo' : 'done');
    else {
      const today = dayOf();
      if (d.state.tasks.some((t) => t.problemId === id && t.date === today)) return true;
      planProblem(id, today);
      toast(`Planned for today: ${problemOf(d, id).title}`);
    }
  } else return false;
  return true;
}
