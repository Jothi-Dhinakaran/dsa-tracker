// Shows the estimate from complexity.js: a panel on each problem, and a page to paste code into.
import { html, useState, useEffect, useMemo, X, CircleAlert } from './vendor/ui.js';
import { useData } from './store.js';
import { problemNoteId } from './rules.js';
import { analyse, detectLanguage, LANGUAGES } from './complexity.js';

export const CurveIcon = ({ size = 17, className }) => html`<svg className=${className} width=${size} height=${size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
  strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 3v16a2 2 0 0 0 2 2h16" /><path d="M7 16c7 0 11-3 12-11" /></svg>`;

// ---- the chart ---------------------------------------------------------------------
const fact = (n) => Math.sqrt(2 * Math.PI * n) * (n / Math.E) ** n * (1 + 1 / (12 * n)); // Stirling, for a smooth curve
const CURVES = [
  ['1', () => 1], ['log n', (n) => Math.log2(n)], ['√n', (n) => Math.sqrt(n)], ['n', (n) => n], ['n log n', (n) => n * Math.log2(n)],
  ['n²', (n) => n * n], ['2^n', (n) => 2 ** n], ['n!', fact], ['n³', (n) => n ** 3],
];
const W = 330, H = 168, LEFT = 6, TOP = 20, RIGHT = 272, BOTTOM = 158, TO = 10, HIGH = 38;
const px = (n) => LEFT + ((n - 1) / (TO - 1)) * (RIGHT - LEFT);
const py = (v) => BOTTOM - (Math.min(v, HIGH) / HIGH) * (BOTTOM - TOP);

function Chart({ mine }) {
  const shown = CURVES.filter(([name]) => (mine === '√n' ? name !== 'log n' : name !== '√n')).map(([name, f]) => {
    const pts = [];
    let end = null;
    for (let n = 1; n <= TO + 0.001; n += 0.1) {
      const v = f(n);
      if (v > HIGH) { end = [px(n), TOP]; pts.push(end); break; }
      pts.push([px(n), py(v)]);
    }
    const [x, y] = end || pts.at(-1);
    return { name, d: `M${pts.map((p) => p.map((c) => c.toFixed(1)).join(' ')).join('L')}`, x, y, top: !!end };
  });
  // Muted first, so the curve that matters is drawn over the others.
  shown.sort((a, b) => (a.name === mine) - (b.name === mine));
  return html`<svg className="curves" viewBox=${`0 0 ${W} ${H}`} role="img" aria-label=${`Growth curves. Yours grows like ${mine}.`}>
    <path className="axis" d=${`M${LEFT} ${TOP}V${BOTTOM}H${RIGHT}`} />
    ${shown.map((c) => html`<g key=${c.name} className=${c.name === mine ? 'mine' : ''}><path d=${c.d} />
      <text x=${c.top ? c.x : RIGHT + 6} y=${c.top ? TOP - 6 : c.y + (c.name === '1' ? 7 : 2)} textAnchor=${c.top ? 'middle' : 'start'}>${c.name}</text></g>`)}
  </svg>`;
}

// Input sizes that stay near 10^8 simple steps, the usual rule of thumb for a one second limit.
const LIMITS = { 'n log n': '1,000,000', 'n²': '10,000', 'n³': '400', '2^n': '25', 'n!': '11' };

// ---- one result ----------------------------------------------------------------------
function Lines({ title, items, code }) {
  if (!items.length) return null;
  const at = (n) => code[n - 1]?.trim();
  return html`<div className="reasons"><h3>${title}</h3><ul>${items.map((w, i) => html`<li key=${i}>
    ${w.line && at(w.line) && html`<code title=${at(w.line)}><i>${w.line}</i>${at(w.line)}</code>`}<span>${w.text}</span></li>`)}</ul></div>`;
}

export function Result({ code, language }) {
  const answer = useMemo(() => analyse(code, language), [code, language]);
  const [pick, setPick] = useState(0);
  if (!answer.ok) return html`<p className="hint">${answer.error}</p>`;
  const { results, skipped } = answer;
  const r = results[pick] || results[0];
  const lines = code.split('\n');
  const doubts = [...r.doubts, ...(skipped.length ? [{ text: `could not read line ${skipped.join(', ')}, so it was left out` }] : [])];
  const legend = r.symbols.filter((s) => s.means !== `the value of ${s.name}`);
  const single = r.symbols.length === 1 && LIMITS[r.shape];
  return html`<div className="result">
    ${results.length > 1 && html`<div className="tabs" role="group" aria-label="Function">${results.map((x, i) => html`<button key=${i} type="button"
      aria-pressed=${r === x} onClick=${() => setPick(i)}>${x.name || 'Code'}</button>`)}</div>`}
    <div className="result-top">
      <dl className="big-o" aria-live="polite">
        <div><dt>Time</dt><dd>${r.time}</dd></div>
        <div><dt>Space</dt><dd>${r.space}</dd>${r.output && html`<p>plus ${r.output} for the answer it returns</p>`}</div>
      </dl>
      <figure><${Chart} mine=${r.shape} /></figure>
    </div>
    ${doubts.length > 0 && html`<div className="doubt"><${CircleAlert} size=${16} /><div><b>Not sure about this one</b>
      ${doubts.map((x, i) => html`<p key=${i}>${x.line ? `Line ${x.line}: ` : ''}${x.text}.</p>`)}</div></div>`}
    ${(legend.length > 0 || single) && html`<p className="legend">${legend.map((s) => html`<span key=${s.name}><b>${s.name}</b> is ${`${s.means}. `}</span>`)}
      ${single && html`<span>Usually fast enough up to about ${r.symbols[0].name} = ${LIMITS[r.shape]}.</span>`}</p>`}
    <${Lines} title="Where the time goes" items=${r.why} code=${lines} />
    <${Lines} title="Where the space goes" items=${r.memory} code=${lines} />
    ${r.notes.map((n) => html`<p key=${n} className="hint">${n}</p>`)}
    <p className="hint">An estimate from reading your code, which can be wrong. The code is not run and stays on this computer.</p>
  </div>`;
}

// ---- on a problem ------------------------------------------------------------------------
// Every code block in a note, named after the heading above it.
export function codeBlocks(blocks) {
  const out = [];
  let heading = '';
  const text = (b) => (Array.isArray(b.content) ? b.content.map((c) => c.text ?? c.content?.map((x) => x.text).join('') ?? '').join('') : '');
  const visit = (list) => {
    for (const b of list || []) {
      if (b.type === 'heading') heading = text(b).trim();
      if (b.type === 'codeBlock' && text(b).trim()) out.push({ name: heading || 'Code', code: text(b), language: b.props?.language });
      visit(b.children);
    }
  };
  visit(blocks);
  return out.map((b, i) => {
    const same = out.filter((x) => x.name === b.name);
    return same.length > 1 ? { ...b, name: `${b.name} ${same.indexOf(out[i]) + 1}` } : b;
  });
}

export function ComplexityPanel({ id }) {
  const d = useData();
  const [open, setOpen] = useState(false);
  const [pick, setPick] = useState(0);
  const blocks = useMemo(() => (open ? codeBlocks(d.state.notes[problemNoteId(id)]?.blocks) : []), [open, d.state.notes, id]);
  if (!open) return html`<button type="button" className="btn small analyse" onClick=${() => setOpen(true)}><${CurveIcon} size=${14} /> Analyse complexity</button>`;
  const block = blocks[pick] || blocks[0];
  return html`<section className="complexity" aria-label="Complexity">
    <header><h2>Complexity</h2><button type="button" className="icon-btn" title="Close" aria-label="Close complexity" onClick=${() => setOpen(false)}><${X} size=${16} /></button></header>
    ${blocks.length > 1 && html`<div className="tabs" role="group" aria-label="Solution">${blocks.map((b, i) => html`<button key=${i} type="button"
      aria-pressed=${b === block} onClick=${() => setPick(i)}>${b.name}</button>`)}</div>`}
    ${!block ? html`<p className="hint">Put your solution in a code block in the note below. The result appears here and updates as you edit.</p>`
      : block.language === 'sql' ? html`<p className="hint">SQL cannot be analysed. Java, C++, C, Python and JavaScript can.</p>`
        : html`<${Result} key=${pick} code=${block.code} language=${block.language} />`}
  </section>`;
}

// ---- the page ------------------------------------------------------------------------------
const EXAMPLE = `class Solution {
    public int[] twoSum(int[] nums, int target) {
        Map<Integer, Integer> seen = new HashMap<>();
        for (int i = 0; i < nums.length; i++) {
            int need = target - nums[i];
            if (seen.containsKey(need)) return new int[]{seen.get(need), i};
            seen.put(nums[i], i);
        }
        return new int[]{-1, -1};
    }
}`;
const saved = () => { try { return JSON.parse(localStorage.getItem('complexity-draft')) || {}; } catch { return {}; } };

export function Complexity() {
  const [code, setCode] = useState(() => saved().code || '');
  const [language, setLanguage] = useState(() => saved().language || 'auto');
  const [settled, setSettled] = useState(code);
  useEffect(() => {
    const timer = setTimeout(() => { setSettled(code); localStorage.setItem('complexity-draft', JSON.stringify({ code, language })); }, 250);
    return () => clearTimeout(timer);
  }, [code, language]);
  const found = useMemo(() => LANGUAGES[detectLanguage(settled)], [settled]);
  const rows = Math.min(34, Math.max(14, code.split('\n').length + 1));
  return html`<div className="page wide">
    <header className="head"><h1>Complexity</h1><p className="sub">Paste a solution to see its time and space, and which lines cause them. For code in a problem's note, use Analyse complexity on that problem.</p></header>
    <div className="lab">
      <div className="lab-in">
        <div className="lab-bar">
          <select value=${language} onChange=${(e) => setLanguage(e.target.value)} aria-label="Language">
            <option value="auto">${settled.trim() ? `Detected: ${found}` : 'Detect language'}</option>
            ${Object.entries(LANGUAGES).map(([key, name]) => html`<option key=${key} value=${key}>${name}</option>`)}
          </select>
          ${code ? html`<button type="button" className="btn small ghost" onClick=${() => { setCode(''); setSettled(''); }}>Clear</button>`
            : html`<button type="button" className="btn small" onClick=${() => { setCode(EXAMPLE); setSettled(EXAMPLE); }}>Try an example</button>`}
        </div>
        <textarea value=${code} rows=${rows} onChange=${(e) => setCode(e.target.value)} aria-label="Your code" placeholder="Paste your code here"
          spellCheck="false" autoCapitalize="off" autoCorrect="off" wrap="off" />
      </div>
      <div>${settled.trim() ? html`<${Result} code=${settled} language=${language === 'auto' ? undefined : language} />` : html`<p className="hint">The result shows up here as you type.</p>`}</div>
    </div>
  </div>`;
}
