import { html, useMemo } from './vendor/ui.js';
import { useData, activity, streak, layout, isDone, sectionCount, openProblem } from './store.js';
import { dayOf, addDays, weekday } from './rules.js';
import { Bar, LEVELS, niceDay, plural } from './parts.js';
import { useTip } from './fluid.js';
import { hue } from './sheet-view.js';

const WEEKS = 26;
const shade = (n) => (n === 0 ? 0 : n === 1 ? 1 : n <= 3 ? 2 : n <= 5 ? 3 : 4);
const shortDate = (day) => niceDay(day, { day: 'numeric', month: 'short', year: 'numeric' });
const daysBetween = (a, b) => Math.round((new Date(`${b}T12:00`) - new Date(`${a}T12:00`)) / 864e5);

function Heatmap({ days }) {
  const [on, tip] = useTip();
  const today = dayOf();
  const start = addDays(today, -((weekday(today) + 6) % 7) - (WEEKS - 1) * 7);
  const weeks = Array.from({ length: WEEKS }, (_, w) => Array.from({ length: 7 }, (_, i) => addDays(start, w * 7 + i)));
  const describe = (day) => {
    const a = days[day];
    const parts = a ? [a.solved.length && plural(a.solved.length, 'problem'), a.reviewed && `${a.reviewed} revised`, a.tasks && plural(a.tasks, 'task')].filter(Boolean) : [];
    return `${shortDate(day)}: ${parts.join(', ') || 'nothing recorded'}`;
  };
  const newMonth = (w) => w > 0 && weeks[w][0].slice(0, 7) !== weeks[w - 1][0].slice(0, 7);
  return html`<figure className="heat">
    <div className="heat-scroll"><div className="heat-grid" role="img" aria-label=${`Activity over the last ${WEEKS} weeks: ${plural(Object.keys(days).length, 'active day')}.`} ...${on}>
      ${weeks.map((week, w) => html`<div key=${week[0]} className="heat-week">
        <span className="month">${newMonth(w) ? niceDay(week[0], { month: 'short' }) : ''}</span>
        ${week.map((day) => (day > today ? html`<i key=${day} className="blank" />`
          : html`<i key=${day} data-n=${shade((days[day]?.solved.length || 0) + (days[day]?.reviewed || 0))} data-tip=${describe(day)} />`))}
      </div>`)}
    </div></div>${tip}
    <figcaption><span>Problems finished and revised each day</span>
      <span className="key">0 ${[0, 1, 2, 3, 4].map((n) => html`<i key=${n} data-n=${n} />`)} 6+</span></figcaption>
  </figure>`;
}

// Every problem in the sheet as one square, in order.
const STATE = { todo: 'to do', doing: 'in progress', done: 'done' };
function SheetMap({ sheet, state }) {
  const [on, tip] = useTip();
  const cells = useMemo(() => sheet.sections.map((s) => {
    const { done, total } = sectionCount(state, s);
    return html`<div key=${s.id} className=${`patch ${hue(sheet, s)}`}><h3>${s.label} <span className="count">${done} / ${total}</span></h3>
      <div>${s.groups.flatMap((g) => g.items.map((id) => {
        const status = state.progress[id]?.status || 'todo';
        return html`<i key=${`${g.id}/${id}`} data-problem=${id} className=${status} data-tip=${`${sheet.problems[id].title}, ${STATE[status]}`} />`;
      }))}</div></div>`;
  }), [sheet, state.progress]);
  const open = (e) => { const { problem } = e.target.dataset; if (problem) openProblem(problem); };
  return html`<figure className="map"><div className="patches" ...${on} onClick=${open}>${cells}</div>${tip}
    <figcaption><span>Click a square to open its problem</span>
      <span className="key h5"><i className="done" /> Done <i className="doing" /> In progress <i className="todo" /> To do</span></figcaption></figure>`;
}

const Meter = ({ name, done, total }) => html`<div className="meter"><span>${name}</span><${Bar} done=${done} total=${total} label=${name} /><span className="count">${done} / ${total}</span></div>`;

export function Progress() {
  const d = useData();
  const { state, sheet } = d;
  const today = dayOf();
  const days = activity(state);
  const { entries } = layout(sheet);
  const total = entries.length;
  const done = entries.filter((id) => isDone(state, id)).length;
  const solvedSince = (from) => Object.entries(days).reduce((n, [day, a]) => n + (day >= from && day <= today ? a.solved.length : 0), 0);

  // Recent pace needs a week of history to mean anything; until then project from the daily goal.
  const first = Object.keys(days).sort()[0];
  const span = first ? Math.min(28, daysBetween(first, today) + 1) : 0;
  const pace = span >= 7 ? solvedSince(addDays(today, 1 - span)) / span : 0;
  const left = total - done;
  const finish = left ? shortDate(addDays(today, Math.ceil(left / (pace || state.settings.dailyGoal)))) : 'Finished';

  return html`<div className="page wide">
    <header className="hero overall">
      <div className="hero-text"><h1>Progress</h1><p className="goal"><b>${done}</b> of ${total} done</p></div>
      <dl className="stats">
        <div><dt>Current streak</dt><dd>${plural(streak(days, today), 'day')}</dd></div>
        <div><dt>Last 7 days</dt><dd>${plural(solvedSince(addDays(today, -6)), 'problem')}</dd></div>
        <div><dt>${pace ? 'Finish at your recent pace' : `Finish at ${state.settings.dailyGoal} a day`}</dt><dd>${finish}</dd></div>
      </dl>
      <${Bar} done=${done} total=${total} label="Whole sheet" />
    </header>
    <section><h2>The whole sheet</h2><${SheetMap} sheet=${sheet} state=${state} /></section>
    <div className="pair">
      <section><h2>Activity</h2><${Heatmap} days=${days} /></section>
      <section><h2>By level</h2><div className="meters">${Object.entries(LEVELS).map(([key, name]) => {
        const ids = entries.filter((id) => sheet.problems[id].level === key);
        return html`<${Meter} key=${key} name=${name} done=${ids.filter((id) => isDone(state, id)).length} total=${ids.length} />`;
      })}</div></section>
    </div>
  </div>`;
}
