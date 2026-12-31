import { html, React, useState, useMemo, useEffect, ChevronRight, Search, X, ArrowRight } from './vendor/ui.js';
import { useData, sectionCount, layout, upNext, openProblem } from './store.js';
import { ProblemRow, ago, LEVELS } from './parts.js';
import { Fold, Ring, Segmented, useTip } from './fluid.js';

const savedOpen = () => { try { return JSON.parse(localStorage.getItem('open-sections')); } catch { return null; } };
// Sections take turns with the six colours.
export const hue = (sheet, section) => `h${sheet.sections.indexOf(section) % 6}`;
// Filters stay as you left them while you look at other pages.
let kept = { query: '', status: 'all', level: 'all' };

export function Sheet() {
  const d = useData();
  const { sheet, state, sync } = d;
  const [query, setQuery] = useState(kept.query);
  const [status, setStatus] = useState(kept.status);
  const [level, setLevel] = useState(kept.level);
  const [tipOn, tip] = useTip();
  const next = upNext(d, 1)[0];
  const [open, setOpen] = useState(() => new Set(savedOpen() || (next ? [layout(sheet).place[next].section.id] : [])));
  useEffect(() => localStorage.setItem('open-sections', JSON.stringify([...open])), [open]);
  useEffect(() => { kept = { query, status, level }; }, [query, status, level]);

  // The controls answer at once; the long list below catches up a moment later.
  const [wanted, wantStatus, wantLevel] = [query, status, level].map((x) => React.useDeferredValue(x));
  const q = wanted.trim().toLowerCase();
  const filtering = !!q || wantStatus !== 'all' || wantLevel !== 'all';
  const shown = useMemo(() => {
    const matches = (id, section) => {
      const p = sheet.problems[id];
      return (wantStatus === 'all' || (state.progress[id]?.status || 'todo') === wantStatus)
        && (wantLevel === 'all' || p.level === wantLevel)
        && (!q || `${p.title} ${p.topics.join(' ')} ${p.patterns.join(' ')} ${section.label}`.toLowerCase().includes(q));
    };
    return sheet.sections.map((section) => ({
      section,
      groups: section.groups.map((g) => ({ ...g, items: g.items.filter((id) => matches(id, section)) })).filter((g) => g.items.length),
    })).filter((s) => s.groups.length);
  }, [sheet, state.progress, q, wantStatus, wantLevel]);
  const found = shown.reduce((n, s) => n + s.groups.reduce((m, g) => m + g.items.length, 0), 0);
  const toggle = (id) => setOpen((was) => {
    const now = new Set(was);
    if (!now.delete(id)) now.add(id);
    return now;
  });
  const clear = () => { setQuery(''); setStatus('all'); setLevel('all'); };
  const jump = (id) => {
    clear();
    setOpen((was) => new Set(was).add(id));
    setTimeout(() => document.getElementById(`s-${id}`)?.scrollIntoView({ behavior: 'smooth' }), 60);
  };

  return html`<div className="page">
    <header className="head with-side">
      <div><h1>A2Z sheet</h1>
        <p className="sub">${sheet.total} problems. ${sync.sheet.error
          ? `${sync.sheet.error} Showing the copy from ${ago(sync.sheet.checkedAt)}.`
          : `Checked against takeUforward ${ago(sync.sheet.checkedAt)}.`}</p></div>
      ${next && html`<button type="button" className="btn primary" onClick=${() => openProblem(next)}><span className="t">Continue: ${sheet.problems[next].title}</span> <${ArrowRight} size=${15} /></button>`}
    </header>
    <nav className="strip" aria-label="Jump to a section" ...${tipOn}>${sheet.sections.map((s) => {
      const { done, total } = sectionCount(state, s);
      return html`<button key=${s.id} type="button" className=${hue(sheet, s)} style=${{ flexGrow: total }} data-tip=${`${s.label}, ${done} of ${total}`} aria-label=${`${s.label}, ${done} of ${total} done`} onClick=${() => jump(s.id)}>
        <i><i style=${{ transform: `translateX(${(done / total) * 100 - 100}%)` }} /></i></button>`;
    })}</nav>${tip}
    <div className="tools">
      <label className="search"><${Search} size=${15} /><input type="search" value=${query} onChange=${(e) => setQuery(e.target.value)}
        onKeyDown=${(e) => { if (e.key === 'Escape') { e.preventDefault(); if (query) setQuery(''); else e.target.blur(); } }} placeholder="Problem, topic or pattern" aria-label="Search the sheet" /></label>
      <${Segmented} label="Status" value=${status} onChange=${setStatus} options=${[['all', 'All'], ['todo', 'To do'], ['doing', 'Doing'], ['done', 'Done']]} />
      <select value=${level} onChange=${(e) => setLevel(e.target.value)} aria-label="Level">
        <option value="all">Any level</option>${Object.entries(LEVELS).map(([k, v]) => html`<option key=${k} value=${k}>${v}</option>`)}</select>
      ${filtering && html`<button type="button" className="text-btn" onClick=${clear}><${X} size=${14} /> Clear, ${found} shown</button>`}
    </div>
    ${!found && html`<p className="empty">No problems match. Try a shorter search or clear the filters.</p>`}
    ${shown.map(({ section, groups }) => {
      const { done, total } = sectionCount(state, section);
      const isOpen = filtering || open.has(section.id);
      return html`<section key=${section.id} id=${`s-${section.id}`} className=${`fold ${hue(sheet, section)}`}>
        <button type="button" className="fold-head" aria-expanded=${isOpen} disabled=${filtering} onClick=${() => toggle(section.id)}>
          <${Ring} done=${done} total=${total} /><span className="fold-name">${section.label}</span>
          <span className="count">${done} / ${total}</span><${ChevronRight} size=${16} className=${isOpen ? 'turn' : ''} />
        </button>
        <${Fold} key=${filtering ? 'f' : 'o'} open=${isOpen}>${() => groups.map((g) => html`<div key=${g.id} className="group">
          <h3>${g.label}</h3>
          ${g.items.map((id) => html`<${ProblemRow} key=${id} id=${id} />`)}
        </div>`)}<//>
      </section>`;
    })}
  </div>`;
}
