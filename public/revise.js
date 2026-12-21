import { html } from './vendor/ui.js';
import { useData, dispatch, dueReviews, problemOf, openProblem, layout } from './store.js';
import { dayOf, REVIEW_DAYS } from './rules.js';
import { relativeDay, plural } from './parts.js';

const SHOWN = 30;

export function Revise() {
  const d = useData();
  const today = dayOf();
  const { place } = layout(d.sheet);
  const due = dueReviews(d.state, today).filter((id) => problemOf(d, id));
  const later = Object.entries(d.state.progress)
    .filter(([id, p]) => p.status === 'done' && p.review?.due > today && problemOf(d, id))
    .sort((a, b) => a[1].review.due.localeCompare(b[1].review.due));
  const grade = (id, remembered) => dispatch({ type: 'review.grade', id, remembered, day: today });

  return html`<div className="page">
    <header className="head"><h1>Revise</h1>
      <p className="sub">Try to recall the approach before you open your notes. Each problem returns after ${REVIEW_DAYS.slice(0, -1).join(', ')} and ${REVIEW_DAYS.at(-1)} days.</p></header>
    <section><h2>Due today${due.length ? ` (${due.length})` : ''}</h2>
      ${due.length
        ? html`<div className="list">${due.map((id) => html`<div key=${id} className="row review">
            <button type="button" className="row-title" onClick=${() => openProblem(id)}><span className="t">${problemOf(d, id).title}</span><span className="context">${place[id]?.section.label}</span></button>
            <span className="row-side"><button type="button" className="btn small" aria-label=${`Forgot ${problemOf(d, id).title}`} onClick=${() => grade(id, false)}>Forgot</button>
              <button type="button" className="btn small primary" aria-label=${`Remembered ${problemOf(d, id).title}`} onClick=${() => grade(id, true)}>Remembered</button></span>
          </div>`)}</div>`
        : html`<p className="empty">${later.length ? `All caught up. Next one: ${relativeDay(later[0][1].review.due)}.` : 'Finish a problem and it will be ready to revise in 3 days.'}</p>`}
    </section>
    ${later.length > 0 && html`<section><h2>Coming up</h2>
      <div className="list">${later.slice(0, SHOWN).map(([id, p]) => html`<div key=${id} className="row">
        <button type="button" className="row-title" onClick=${() => openProblem(id)}><span className="t">${problemOf(d, id).title}</span></button>
        <span className="count">${relativeDay(p.review.due)}</span></div>`)}</div>
      ${later.length > SHOWN && html`<p className="hint">And ${plural(later.length - SHOWN, 'more problem')} after that.</p>`}
    </section>`}
  </div>`;
}
