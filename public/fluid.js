// Small pieces that make the interface move: lists that glide, folds, dialogs, tooltips.
import { html, useEffect, useLayoutEffect, useRef, useState } from './vendor/ui.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const EASE = 'cubic-bezier(.2, .8, .2, 1)';

// Animates its children when one is added, removed or moved. Give a child `data-leave="left"`
// or "right" before it goes to send it off that way. Offsets are measured inside the list,
// so scrolling or changes elsewhere on the page never set it off.
export function Flow({ as = 'div', className = '', children, ...rest }) {
  const box = useRef(null);
  const seen = useRef(null);
  useLayoutEffect(() => {
    const was = seen.current;
    const now = new Map();
    for (const el of box.current.children) {
      if (!el.dataset.ghost) now.set(el, { x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight });
    }
    seen.current = now;
    if (!was || calm.matches || document.hidden) return;
    for (const [el, at] of now) {
      const old = was.get(el);
      if (!old) el.animate([{ opacity: 0, transform: 'translateY(-8px)' }, { opacity: 1, transform: 'none' }], { duration: 240, easing: EASE });
      else if (old.y !== at.y) el.animate([{ transform: `translateY(${old.y - at.y}px)` }, { transform: 'none' }], { duration: 260, easing: EASE });
    }
    for (const [el, old] of was) {
      if (now.has(el)) continue;
      const ghost = el.cloneNode(true);
      ghost.dataset.ghost = '1';
      ghost.inert = true;
      Object.assign(ghost.style, { position: 'absolute', left: `${old.x}px`, top: `${old.y}px`, width: `${old.w}px`, height: `${old.h}px`, margin: 0, pointerEvents: 'none' });
      box.current.append(ghost);
      const way = { left: 'translateX(-48px)', right: 'translateX(48px)' }[el.dataset.leave] || 'scale(.97)';
      ghost.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: way }], { duration: 200, easing: 'ease-out', fill: 'forwards' });
      setTimeout(() => ghost.remove(), 200); // a timer, as animations do not finish in a tab that is not drawn
    }
  });
  return html`<${as} ref=${box} className=${`flow ${className}`} ...${rest}>${children}<//>`;
}

// Keeps something on screen for `ms` after it is no longer wanted, so it can leave smoothly.
export function useLinger(value, ms = 220) {
  const [shown, setShown] = useState(value);
  if (value && value !== shown) setShown(value);
  useEffect(() => {
    if (value || !shown) return undefined;
    const timer = setTimeout(() => setShown(value), ms);
    return () => clearTimeout(timer);
  }, [value, shown, ms]);
  return [value || shown, !value];
}

// `children` is a function, so nothing is built for a section that stays closed.
export function Fold({ open, children }) {
  const [shown] = useLinger(open);
  const wasOpen = useRef(open); // open from the start: no need to unfold
  if (!shown) { wasOpen.current = false; return null; }
  return html`<div className=${`fold-body ${open ? 'open' : ''} ${wasOpen.current ? 'still' : ''}`} inert=${!open}><div>${children()}</div></div>`;
}

export function Segmented({ label, value, options, onChange }) {
  const at = options.findIndex(([key]) => key === value);
  const move = (e) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    e.stopPropagation();
    const next = (at + step + options.length) % options.length;
    e.currentTarget.querySelectorAll('button')[next].focus();
    onChange(options[next][0]);
  };
  return html`<div className="segmented" role="radiogroup" aria-label=${label} data-value=${value} style=${{ '--n': options.length, '--at': Math.max(0, at) }} onKeyDown=${move}>
    ${at >= 0 && html`<i className="thumb" />`}
    ${options.map(([key, name]) => html`<button key=${key} type="button" role="radio" aria-checked=${key === value} tabIndex=${key === value || (at < 0 && key === options[0][0]) ? 0 : -1}
      onClick=${() => key !== value && onChange(key)}>${name}</button>`)}</div>`;
}

export const Ring = ({ done, total }) => html`<i className=${`ring ${total && done >= total ? 'full' : ''}`} style=${{ '--p': total ? done / total : 0 }} aria-hidden="true" />`;

// `children(close)` gets a function that closes the dialog, then runs what it is given.
export function Dialog({ className, label, onClose, children }) {
  const box = useRef(null);
  const gone = useRef(false);
  useEffect(() => { box.current.showModal(); }, []);
  const close = (then) => {
    if (gone.current) return;
    gone.current = true;
    box.current.close();
    setTimeout(onClose, 170);
    if (typeof then === 'function') then();
  };
  return html`<dialog ref=${box} className=${className} aria-label=${label} onCancel=${(e) => { e.preventDefault(); close(); }}
    onClick=${(e) => e.target === box.current && close()}>${children(close)}</dialog>`;
}

// One tooltip for many small marks: put `data-tip` on each and spread the handlers on their parent.
export function useTip() {
  const [tip, setTip] = useState(null);
  const over = (e) => {
    const el = e.target.closest('[data-tip]');
    if (!el) return setTip(null);
    const r = el.getBoundingClientRect();
    return setTip({ text: el.dataset.tip, x: Math.min(innerWidth - 130, Math.max(130, r.left + r.width / 2)), y: r.top });
  };
  return [{ onMouseOver: over, onMouseLeave: () => setTip(null) }, tip && html`<div className="tip" aria-hidden="true" style=${{ left: tip.x, top: tip.y }}>${tip.text}</div>`];
}
