import {
  html, useState, useEffect, useRef, Plus, Trash2, ChevronLeft, ChevronRight, Repeat, ArrowRight, Sparkles, Flame,
} from './vendor/ui.js';
import {
  useData, dispatch, newId, go, toast, problemOf, isDone, taskDone, layout, upNext, routinesOn, dueReviews, activity, streak, planProblem, openProblem,
} from './store.js';
import { dayOf, addDays, weekday, dayNoteId, isDay } from './rules.js';
import { Tick, ProblemRow, Note, niceDay, relativeDay, plural } from './parts.js';
import { LeetcodeForm } from './link.js';
import { Flow } from './fluid.js';

const REPEATS = [
  ['once', 'Just this day', () => null],
  ['daily', 'Every day', () => [0, 1, 2, 3, 4, 5, 6]],
  ['weekdays', 'Monday to Friday', () => [1, 2, 3, 4, 5]],
  ['weekly', 'Every week', (day) => [weekday(day)]],
];
const repeatLabel = (days) => (days.length === 7 ? 'Every day' : days.length === 5 ? 'Monday to Friday' : 'Every week');
const now = () => new Date().toISOString();

function Composer({ day }) {
  const [text, setText] = useState('');
  const [repeat, setRepeat] = useState('once');
  const add = (e) => {
    e.preventDefault();
    const value = text.trim();
    if (!value) return;
    const days = REPEATS.find((r) => r[0] === repeat)[2](day);
    if (days) dispatch({ type: 'routine.add', routine: { id: newId(), text: value, from: day, days } });
    else dispatch({ type: 'task.add', task: { id: newId(), date: day, text: value } });
    setText('');
    setRepeat('once');
  };
  return html`<form className="composer" onSubmit=${add}>
    <${Plus} size=${17} className="faint" />
    <input value=${text} onChange=${(e) => setText(e.target.value)} placeholder="Add a task" aria-label="Add a task" maxLength=${500} />
    ${text.trim() && html`<select value=${repeat} onChange=${(e) => setRepeat(e.target.value)} aria-label="Repeat">
        ${REPEATS.map(([key, name]) => html`<option key=${key} value=${key}>${name}</option>`)}</select>
      <button className="btn small primary">Add</button>`}
  </form>`;
}

function RemoveTask({ task, name }) {
  return html`<button type="button" className="icon-btn reveal" title="Remove" aria-label=${`Remove ${name}`} onClick=${() => {
    dispatch({ type: 'task.delete', id: task.id });
    toast('Task removed', () => dispatch({ type: 'task.add', task }));
  }}><${Trash2} size=${15} /></button>`;
}

function TaskRow({ task }) {
  const [text, setText] = useState(task.text);
  useEffect(() => setText(task.text), [task.text]);
  const save = () => {
    const value = text.trim();
    if (value && value !== task.text) dispatch({ type: 'task.edit', id: task.id, text: value });
    else setText(task.text);
  };
  return html`<div className=${`row ${task.done ? 'done' : ''}`}>
    <${Tick} checked=${task.done} label=${`Done: ${task.text}`} onChange=${(done) => dispatch({ type: 'task.toggle', id: task.id, done, at: now() })} />
    <input className="row-edit" value=${text} aria-label="Task" maxLength=${500} onChange=${(e) => setText(e.target.value)} onBlur=${save}
      onKeyDown=${(e) => { if (e.key === 'Enter') e.target.blur(); if (e.key === 'Escape') setText(task.text); }} />
    <span className="row-side"><${RemoveTask} task=${task} name=${task.text} /></span>
  </div>`;
}

function RoutineRow({ routine, day }) {
  const done = !!routine.done[day];
  const stop = () => {
    dispatch({ type: 'routine.stop', id: routine.id, day });
    toast('Stopped repeating', () => dispatch({ type: 'routine.restore', routine }));
  };
  return html`<div className=${`row ${done ? 'done' : ''}`}>
    <${Tick} checked=${done} label=${`Done: ${routine.text}`} onChange=${(v) => dispatch({ type: 'routine.toggle', id: routine.id, day, done: v })} />
    <span className="row-title static"><span className="t">${routine.text}</span><span className="context"><${Repeat} size=${12} /> ${repeatLabel(routine.days)}</span></span>
    <span className="row-side"><button type="button" className="icon-btn reveal" title="Stop repeating" aria-label=${`Stop repeating ${routine.text}`} onClick=${stop}><${Trash2} size=${15} /></button></span>
  </div>`;
}

function Week({ day, days, goal }) {
  const today = dayOf();
  const start = addDays(day, -((weekday(day) + 6) % 7));
  const open = (d) => go(d === today ? 'today' : `today/${d}`);
  return html`<nav className="week" aria-label="Days">
    <button type="button" className="icon-btn" aria-label="Previous week" title="Previous week" onClick=${() => open(addDays(day, -7))}><${ChevronLeft} size=${17} /></button>
    <div className="days" key=${start}>${[0, 1, 2, 3, 4, 5, 6].map((i) => {
      const d = addDays(start, i);
      const solved = days[d]?.solved.length || 0;
      return html`<button key=${d} type="button" className=${`day ${d === day ? 'on' : ''} ${d === today ? 'now' : d > today ? 'ahead' : ''}`} aria-current=${d === day ? 'date' : undefined}
        aria-label=${`${niceDay(d)}, ${plural(solved, 'problem')} done`} onClick=${() => open(d)}>
        <span>${niceDay(d, { weekday: 'short' })}</span>
        <i className="cap"><i style=${{ transform: `translateY(${100 - Math.min(1, solved / goal) * 100}%)` }} />${solved > 0 && html`<em className=${solved / goal > 0.45 ? 'met' : ''}>${solved}</em>`}</i>
        <b>${Number(d.slice(8))}</b></button>`;
    })}</div>
    <button type="button" className="icon-btn" aria-label="Next week" title="Next week" onClick=${() => open(addDays(day, 7))}><${ChevronRight} size=${17} /></button>
  </nav>`;
}

function ConnectLeetcode() {
  const d = useData();
  const [hidden, setHidden] = useState(() => !!localStorage.getItem('skip-leetcode'));
  if (d.state.settings.leetcodeUser || hidden) return null;
  return html`<div className="connect">
    <div><b>Connect LeetCode</b><p>Problems you solve there get ticked off here. Only your public username is needed.</p></div>
    <${LeetcodeForm} primary />
    <button type="button" className="btn ghost" onClick=${() => { localStorage.setItem('skip-leetcode', '1'); setHidden(true); }}>Not now</button>
  </div>`;
}

export function Today({ arg }) {
  const d = useData();
  const { state, sheet } = d;
  const today = dayOf();
  const day = arg && isDay(arg) ? arg : today;
  const days = activity(state);
  const solved = days[day]?.solved || [];
  const goal = state.settings.dailyGoal;
  const { place } = layout(sheet);

  const tasks = state.tasks.filter((t) => t.date === day && (!t.problemId || problemOf(d, t.problemId)));
  const planned = new Set(tasks.filter((t) => t.problemId).map((t) => t.problemId));
  const routines = routinesOn(state, day);
  const extra = solved.filter((id) => !planned.has(id) && problemOf(d, id)); // finished without being planned
  const late = day === today ? state.tasks.filter((t) => t.date < today && !taskDone(state, t) && !(t.problemId && planned.has(t.problemId))) : [];
  const due = day === today ? dueReviews(state, today) : [];
  const left = Math.max(0, goal - solved.length - [...planned].filter((id) => !isDone(state, id)).length);
  const next = day >= today ? upNext(d, Math.max(3, goal), planned) : [];
  const run = streak(days, today);
  const where = (id) => place[id]?.section.label;
  const empty = !tasks.length && !routines.length && !extra.length;
  const target = relativeDay(day).toLowerCase();

  // Which way the page slides when you change the day.
  const shown = useRef({ day, from: 0 });
  if (shown.current.day !== day) shown.current = { day, from: day > shown.current.day ? 28 : -28 };

  const row = (t) => (t.problemId
    ? html`<${ProblemRow} key=${t.id} id=${t.problemId} day=${day} context=${where(t.problemId)} plan=${false}><${RemoveTask} task=${t} name=${problemOf(d, t.problemId)?.title} /><//>`
    : html`<${TaskRow} key=${t.id} task=${t} />`);

  return html`<div className="page wide">
    <header className="hero day-head">
      <div className="hero-text">
        <h1>${day === today ? 'Today' : niceDay(day, { weekday: 'long' })}</h1>
        <p className="sub">${day === today ? niceDay(day) : niceDay(day, { day: 'numeric', month: 'long', year: 'numeric' })}
          ${day !== today && html` <button type="button" className="text-btn" onClick=${() => go('today')}>Back to today</button>`}</p>
        <p className="goal"><b>${solved.length}</b> ${solved.length >= goal ? `${solved.length === 1 ? 'problem' : 'problems'} done, goal reached` : `of ${plural(goal, 'problem')}`}</p>
        ${run > 0 && html`<p className="run"><${Flame} size=${15} /> ${plural(run, 'day')} in a row</p>`}
      </div>
      <${Week} day=${day} days=${days} goal=${goal} />
    </header>
    <${ConnectLeetcode} />

    <div className="split" key=${day} style=${{ '--from': `${shown.current.from}px` }}>
      <div className="a-tasks">
        <section>
          <h2>Tasks</h2>
          <${Flow} className="list">
            ${routines.map((r) => html`<${RoutineRow} key=${r.id} routine=${r} day=${day} />`)}
            ${tasks.map(row)}
            ${extra.map((id) => html`<${ProblemRow} key=${`x${id}`} id=${id} day=${day} context=${where(id)} plan=${false} />`)}
            <${Composer} key="add" day=${day} />
          <//>
          ${empty && html`<p className="hint">${day < today ? 'Nothing was recorded on this day.' : 'Add your own tasks, or plan problems from the sheet.'}</p>`}
        </section>
        ${late.length > 0 && html`<section>
          <h2>Left from earlier <button type="button" className="text-btn" onClick=${() => dispatch({ type: 'task.move', ids: late.map((t) => t.id), date: today })}>Move all to today</button></h2>
          <${Flow} className="list">${late.map(row)}<//>
        </section>`}
      </div>
      <div className="a-notes">
        <section>
          <h2>Notes for the day</h2>
          <${Note} key=${day} id=${dayNoteId(day)} />
        </section>
      </div>

      <div className="side a-side">
        ${next.length > 0 && html`<section>
          <h2>Next in the sheet</h2>
          <${Flow} as="ul" className="next">${next.map((id) => html`<li key=${id} data-problem=${id}>
            <button type="button" className="row-title" onClick=${() => openProblem(id)}><span className="t">${problemOf(d, id).title}</span><span className="context">${place[id].group.label || where(id)}</span></button>
            <button type="button" className="icon-btn" title=${`Add to ${target}`} aria-label=${`Add ${problemOf(d, id).title} to ${target}`} onClick=${() => planProblem(id, day)}><${Plus} size=${16} /></button>
          </li>`)}<//>
          ${left > 0 && html`<button type="button" className="btn primary" onClick=${() => upNext(d, left, planned).forEach((id) => planProblem(id, day))}><${Sparkles} size=${15} /> Plan ${plural(left, 'problem')}</button>`}
        </section>`}
        ${day === today && html`<section>
          <h2>Revise</h2>
          ${due.length ? html`<p>${plural(due.length, 'problem')} due today</p><a className="btn" href="#/revise">Start revising <${ArrowRight} size=${15} /></a>`
            : html`<p className="hint">Nothing due. Problems come back here 3 days after you finish them.</p>`}
        </section>`}
      </div>
    </div>
  </div>`;
}
