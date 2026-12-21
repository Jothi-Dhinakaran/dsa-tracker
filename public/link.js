import { html, useState, Check, RefreshCw, ExternalLink } from './vendor/ui.js';
import { useData, linkLeetcode, dispatch, toast } from './store.js';
import { cleanLeetcodeUser, isLinked } from './rules.js';
import { plural } from './parts.js';

const SHEET_URL = 'https://takeuforward.org/prep-hub/strivers-a2z-dsa-sheet';

// The name is looked up on LeetCode before it is saved, so a typo cannot link nothing.
export function LeetcodeForm({ button = 'Link', primary }) {
  const linked = useData().state.settings.leetcodeUser;
  const [user, setUser] = useState(linked);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const save = async (e) => {
    e.preventDefault();
    setError('');
    if (!user.trim()) {
      if (!linked) return setError('Enter your LeetCode username or profile link.');
      dispatch({ type: 'settings.set', patch: { leetcodeUser: '' } });
      return toast('LeetCode disconnected');
    }
    const name = cleanLeetcodeUser(user);
    if (!name) return setError('That does not look like a LeetCode username.');
    setBusy(true);
    const problem = await linkLeetcode(name);
    setBusy(false);
    if (problem) return setError(problem);
    setUser(name);
    if (!primary) toast(`LeetCode linked: ${name}`); // the setup screen shows it itself
  };
  return html`<form className="link-form" onSubmit=${save}><span className="inline">
      <input value=${user} onChange=${(e) => { setUser(e.target.value); setError(''); }} placeholder="Username or profile link" aria-label="LeetCode username"
        aria-invalid=${!!error} autoComplete="off" spellCheck=${false} />
      <button className=${`btn ${primary ? 'primary' : ''}`} disabled=${busy || (!!linked && user.trim() === linked)}>${busy ? 'Checking' : button}</button></span>
    <span role="alert">${error && html`<span className="bad">${error}</span>`}</span></form>`;
}

export function ExtensionSteps() {
  const { extensionPath } = useData();
  return html`<ol className="steps">
    <li>In Chrome open <code>chrome://extensions</code>, or in Edge <code>edge://extensions</code>.</li>
    <li>Turn on Developer mode, then choose Load unpacked and pick this folder:<br /><code className="path">${extensionPath || 'extension, inside the tracker folder'}</code></li>
    <li>Refresh this page, so the extension can see it.</li>
    <li>Sign in to takeUforward in the same browser and <a href=${SHEET_URL} target="_blank" rel="noreferrer">open the A2Z sheet</a>. If nothing is ticked there yet, tick one problem.</li>
  </ol>`;
}

export function Setup({ onDone }) {
  const d = useData();
  const user = d.state.settings.leetcodeUser;
  const { seen } = d.state.takeuforward;
  const linked = isLinked(d.state);
  const mark = (on) => on && html`<span className="linked"><${Check} size=${14} strokeWidth=${3} /> Linked</span>`;
  return html`<main className="setup"><div className="page">
    <header className="head"><h1>Link your account</h1>
      <p className="sub">The tracker fills in your progress from your own accounts. Link at least one to start. You can add the other later in Settings.</p></header>
    <section className="account"><h2>LeetCode ${mark(user)}</h2>
      <p>Problems you solve on LeetCode are ticked off here. Only your public username is needed, never a password.</p>
      <${LeetcodeForm} primary=${!user} button=${user ? 'Change' : 'Link'} />
    </section>
    <section className="account"><h2>takeUforward ${mark(seen)}</h2>
      <p>${seen ? `${plural(seen.length, 'problem')} ticked on your A2Z sheet. Ticks now go both ways.`
        : 'Ticks on Striver’s sheet and here stay the same. This needs a small browser extension that comes with the tracker. It never reads your password.'}</p>
      ${!seen && (d.extension
        ? html`<p className="wait"><${RefreshCw} size=${14} className="spin" /> Extension found. Waiting for your sheet.</p>
          <p>Sign in to takeUforward and open the A2Z sheet in this browser. If nothing is ticked there yet, tick one problem.</p>
          <a className="btn" href=${SHEET_URL} target="_blank" rel="noreferrer"><${ExternalLink} size=${15} /> Open the A2Z sheet</a>`
        : html`<${ExtensionSteps} />`)}
    </section>
    <footer><button type="button" className="btn primary" disabled=${!linked} onClick=${onDone}>Open my tracker</button>
      <span className="faint">${linked ? 'Your notes and progress stay on this computer.' : 'Link an account first.'}</span></footer>
  </div></main>`;
}
