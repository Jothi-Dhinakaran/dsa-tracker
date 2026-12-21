import { html, useState, useMemo, useEffect, ChevronRight, Search, X } from './vendor/ui.js';
import { useData, sectionCount, layout, upNext } from './store.js';
import { ProblemRow, Bar, ago, LEVELS } from './parts.js';

const savedOpen = () => { try { return JSON.parse(localStorage.getItem('open-sections')); } catch { return null; } };

export function Sheet() {
  const d = useData();
  const { sheet, state, sync } = d;
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('all');
  const [level, setLevel] = useState('all');
  const [open, setOpen] = useState(() => {
    const next = upNext(d, 1)[0];
    return new Set(savedOpen() || (next ? [layout(sheet).place[next].section.id] : []));
  });
  useEffect(() => localStorage.setItem('open-sections', JSON.stringify([...open])), [open]);

  const q = query.trim().toLowerCase();
  const filtering = !!q || status !== 'all' || level !== 'all';
  const shown = useMemo(() => {
    const matches = (id, section) => {
      const p = sheet.problems[id];
      return (status === 'all' || (state.progress[id]?.status || 'todo') === status)
        && (level === 'all' || p.level === level)
        && (!q || `${p.title} ${p.topics.join(' ')} ${p.patterns.join(' ')} ${section.label}`.toLowerCase().includes(q));
    };
    return sheet.sections.map((section) => ({
      section,
      groups: section.groups.map((g) => ({ ...g, items: g.items.filter((id) => matches(id, section)) })).filter((g) => g.items.length),
    })).filter((s) => s.groups.length);
  }, [sheet, state.progress, q, status, level]);
  const found = shown.reduce((n, s) => n + s.groups.reduce((m, g) => m + g.items.length, 0), 0);
  const toggle = (id) => setOpen((was) => {
    const next = new Set(was);
    if (!next.delete(id)) next.add(id);
    return next;
  });
  const clear = () => { setQuery(''); setStatus('all'); setLevel('all'); };

  return html`<div className="page">
    <header className="head">
      <h1>A2Z sheet</h1>
      <p className="sub">${sheet.total} problems. ${sync.sheet.error
        ? `${sync.sheet.error} Showing the copy from ${ago(sync.sheet.checkedAt)}.`
        : `Checked against takeUforward ${ago(sync.sheet.checkedAt)}.`}</p>
    </header>
    <div className="tools">
      <label className="search"><${Search} size=${15} /><input type="search" value=${query} onChange=${(e) => setQuery(e.target.value)} placeholder="Search by problem, topic or pattern" aria-label="Search the sheet" /></label>
      <select value=${status} onChange=${(e) => setStatus(e.target.value)} aria-label="Status">
        <option value="all">Any status</option><option value="todo">To do</option><option value="doing">In progress</option><option value="done">Done</option></select>
      <select value=${level} onChange=${(e) => setLevel(e.target.value)} aria-label="Level">
        <option value="all">Any level</option>${Object.entries(LEVELS).map(([k, v]) => html`<option key=${k} value=${k}>${v}</option>`)}</select>
      ${filtering && html`<button type="button" className="text-btn" onClick=${clear}><${X} size=${14} /> Clear, ${found} shown</button>`}
    </div>
    ${!found && html`<p className="empty">No problems match. Try a shorter search or clear the filters.</p>`}
    ${shown.map(({ section, groups }) => {
      const { done, total } = sectionCount(state, section);
      const isOpen = filtering || open.has(section.id);
      return html`<section key=${section.id} className="fold">
        <button type="button" className="fold-head" aria-expanded=${isOpen} disabled=${filtering} onClick=${() => toggle(section.id)}>
          <${ChevronRight} size=${16} className=${isOpen ? 'turn' : ''} /><span className="fold-name">${section.label}</span>
          <${Bar} done=${done} total=${total} label=${`${section.label} progress`} /><span className="count">${done} / ${total}</span>
        </button>
        ${isOpen && groups.map((g) => html`<div key=${g.id} className="group">
          <h3>${g.label}</h3>
          <div className="list">${g.items.map((id) => html`<${ProblemRow} key=${id} id=${id} />`)}</div>
        </div>`)}
      </section>`;
    })}
  </div>`;
}
