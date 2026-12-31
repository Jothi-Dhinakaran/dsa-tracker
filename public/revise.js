import { html, useEffect, FileText, ArrowRight, Check } from './vendor/ui.js';
import { useData, dueReviews, gradeReview, problemOf, openProblem, closeProblem, openId, layout } from './store.js';
import { dayOf, problemNoteId, REVIEW_DAYS } from './rules.js';
import { relativeDay, plural, Links } from './parts.js';
import { Flow } from './fluid.js';
import { typing } from './keys.js';

const SHOWN = 30;

// Sends the card or row off to one side before it goes.
function grade(id, remembered) {
  document.querySelectorAll(`main .flow > [data-problem="${CSS.escape(id)}"]`).forEach((el) => { el.dataset.leave = remembered ? 'right' : 'left'; });
  if (openId() === id) closeProblem();
  gradeReview(id, remembered);
}

export function Revise() {
  const d = useData();
  const today = dayOf();
  const { place } = layout(d.sheet);
  const due = dueReviews(d.state, today).filter((id) => problemOf(d, id));
  const later = Object.entries(d.state.progress)
    .filter(([id, p]) => p.status === 'done' && p.review?.due > today && problemOf(d, id))
    .sort((a, b) => a[1].review.due.localeCompare(b[1].review.due));
  const [first, ...rest] = due;
  const p = first && problemOf(d, first);
  const doneToday = Object.values(d.state.progress).filter((x) => x.reviews?.includes(today)).length;

  useEffect(() => {
    const key = (e) => {
      if (!first || e.repeat || typing(e) || (openId() && openId() !== first)) return;
      if (e.key.toLowerCase() === 'f') grade(first, false);
      if (e.key.toLowerCase() === 'r') grade(first, true);
    };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  }, [first]);

  return html`<div className="page">
    <header className="head"><h1>Revise</h1>
      <p className="sub">Recall the approach first, then check your notes. Each problem returns after ${REVIEW_DAYS.slice(0, -1).join(', ')} and ${REVIEW_DAYS.at(-1)} days.</p></header>
    ${first ? html`<${Flow} className="deck"><article key=${first} className="hero sun recall" data-problem=${first}>
        <p>${place[first]?.section.label || 'No longer in the sheet'}<span className="count">${doneToday ? `${doneToday} revised today, ${due.length} left` : `${due.length} due today`}</span></p>
        <h2>${p.title}</h2>
        <p>How would you solve it, and what does it cost in time and space?</p>
        <div className="answers">
          <button type="button" className="btn" title="F" onClick=${() => grade(first, false)}>Forgot</button>
          <button type="button" className="btn primary" title="R" onClick=${() => grade(first, true)}>Remembered</button>
          <button type="button" className="btn ghost" onClick=${() => openProblem(first)}><${FileText} size=${15} /> ${d.state.notes[problemNoteId(first)]?.text ? 'Check my notes' : 'Open problem'}</button>
          <span className="links"><${Links} p=${p} /></span>
        </div></article><//>`
      : html`<div className="hero calm"><${Check} size=${26} strokeWidth=${2.6} /><div><h2>${doneToday || later.length ? 'All caught up' : 'Nothing to revise yet'}</h2>
          <p>${later.length ? `Next one: ${problemOf(d, later[0][0]).title}, ${relativeDay(later[0][1].review.due).toLowerCase()}.` : 'Finish a problem and it will be ready to revise in 3 days.'}</p></div>
          <a className="btn" href="#/today">Go to today <${ArrowRight} size=${15} /></a></div>`}
    ${rest.length > 0 && html`<section><h2>After this <span className="faint">${rest.length}</span></h2>
      <${Flow} className="list">${rest.map((id) => html`<div key=${id} className="row review" data-problem=${id}>
        <button type="button" className="row-title" onClick=${() => openProblem(id)}><span className="t">${problemOf(d, id).title}</span><span className="context">${place[id]?.section.label}</span></button>
        <span className="row-side"><button type="button" className="btn small" aria-label=${`Forgot ${problemOf(d, id).title}`} onClick=${() => grade(id, false)}>Forgot</button>
          <button type="button" className="btn small" aria-label=${`Remembered ${problemOf(d, id).title}`} onClick=${() => grade(id, true)}>Remembered</button></span>
      </div>`)}<//></section>`}
    ${later.length > 0 && html`<section><h2>Coming up</h2>
      <${Flow} className="list">${later.slice(0, SHOWN).map(([id, x]) => html`<div key=${id} className="row" data-problem=${id}>
        <button type="button" className="row-title" onClick=${() => openProblem(id)}><span className="t">${problemOf(d, id).title}</span></button>
        <span className="count">${relativeDay(x.review.due)}</span></div>`)}<//>
      ${later.length > SHOWN && html`<p className="hint">And ${plural(later.length - SHOWN, 'more problem')} after that.</p>`}
    </section>`}
  </div>`;
}
