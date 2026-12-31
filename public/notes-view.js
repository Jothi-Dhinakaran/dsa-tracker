import { html, useState, useEffect, Plus, Trash2, Search, ChevronLeft, NotebookPen } from './vendor/ui.js';
import { useData, dispatch, newId, go, toast, problemOf } from './store.js';
import { dayOf } from './rules.js';
import { Note, ProblemPage, niceDay, relativeDay } from './parts.js';

const now = () => new Date().toISOString();
export function noteTitle(d, note) {
  if (note.id.startsWith('p-')) return problemOf(d, note.id.slice(2))?.title || 'Problem';
  if (note.id.startsWith('d-')) return niceDay(note.id.slice(2), { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' });
  return note.title || 'Untitled';
}

// The new tab makes its own page, so nothing depends on this tab having saved first.
export const NEW_NOTE = '#/notes/new';
function createNote() {
  const id = `n-${newId()}`;
  dispatch({ type: 'note.save', id, title: '', at: now() });
  location.replace(`#/notes/${id}`); // Back must not make another page
}

const KINDS = [['all', 'All'], ['n-', 'Pages'], ['p-', 'Problems'], ['d-', 'Days']];

export function Notes({ arg }) {
  const d = useData();
  const [query, setQuery] = useState('');
  const [kind, setKind] = useState('all');
  const q = query.trim().toLowerCase();
  const list = Object.values(d.state.notes)
    .filter((n) => (n.text || n.id.startsWith('n-')) && (kind === 'all' || n.id.startsWith(kind)))
    .filter((n) => !q || `${noteTitle(d, n)} ${n.text}`.toLowerCase().includes(q))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const note = arg && d.state.notes[arg];
  useEffect(() => { if (arg === 'new') createNote(); }, [arg]);

  return html`<div className=${`notes ${note ? 'has-note' : ''}`}>
    <aside className="notes-list">
      <header><h1>Notes</h1><a className="btn small" href=${NEW_NOTE} target="_blank"><${Plus} size=${15} /> New page</a></header>
      <label className="search"><${Search} size=${15} /><input type="search" value=${query} onChange=${(e) => setQuery(e.target.value)} placeholder="Search notes" aria-label="Search notes" /></label>
      <div className="tabs" role="group" aria-label="Show">${KINDS.map(([k, name]) => html`<button key=${k} type="button" aria-pressed=${kind === k} onClick=${() => setKind(k)}>${name}</button>`)}</div>
      ${list.map((n) => html`<a key=${n.id} className=${`note-link ${n.id === arg ? 'on' : ''}`} href=${`#/notes/${n.id}`} aria-current=${n.id === arg ? 'page' : undefined}>
        <b>${noteTitle(d, n)}</b><span>${relativeDay(dayOf(n.updatedAt))}${n.text ? `  ${n.text.slice(0, 80).replace(/\s+/g, ' ')}` : ''}</span></a>`)}
      ${!list.length && html`<p className="empty">${q || kind !== 'all' ? 'No notes match.' : 'Notes you write on problems, days and pages all show up here.'}</p>`}
    </aside>
    <div className="notes-main">
      ${note
        ? html`<button type="button" className="text-btn back" onClick=${() => go('notes')}><${ChevronLeft} size=${15} /> All notes</button>
          <${OpenNote} key=${note.id} note=${note} />`
        : html`<div className="blank-page"><${NotebookPen} size=${30} strokeWidth=${1.6} /><h2>${list.length ? 'Pick a note to open it' : 'Nothing here yet'}</h2>
            <p>${list.length ? 'Or start a fresh page for anything you want to keep.' : 'Open any problem and start typing, or make a new page.'}</p>
            <a className="btn primary" href=${NEW_NOTE} target="_blank"><${Plus} size=${15} /> New page</a></div>`}
    </div>
  </div>`;
}

function OpenNote({ note }) {
  const d = useData();
  const [title, setTitle] = useState(note.title);
  const saveTitle = () => title !== note.title && dispatch({ type: 'note.save', id: note.id, title, at: now() });
  useEffect(() => {
    const timer = setTimeout(saveTitle, 400);
    return () => clearTimeout(timer);
  }, [title]);
  if (note.id.startsWith('p-')) return html`<${ProblemPage} id=${note.id.slice(2)} />`;

  const remove = () => {
    dispatch({ type: 'note.delete', id: note.id });
    go('notes');
    toast('Note deleted', () => dispatch({ type: 'note.save', id: note.id, title: note.title, blocks: note.blocks, text: note.text, at: note.updatedAt }));
  };
  return html`<article className="problem">
    <div className="note-head">
      ${note.id.startsWith('n-')
        ? html`<input className="title-edit" value=${title} placeholder="Untitled" aria-label="Page title" autoFocus=${!note.title && !note.text} maxLength=${300}
            onChange=${(e) => setTitle(e.target.value)} onBlur=${saveTitle} />`
        : html`<h1>${noteTitle(d, note)}</h1>`}
      <button type="button" className="icon-btn" title="Delete note" aria-label="Delete note" onClick=${remove}><${Trash2} size=${16} /></button>
    </div>
    <${Note} id=${note.id} />
  </article>`;
}
