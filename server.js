import http from 'node:http';
import { createHash } from 'node:crypto';
import { createReadStream, existsSync } from 'node:fs';
import { mkdir, stat, writeFile } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import { apply, cleanLeetcodeUser, leetcodeOps, takeuforwardPush } from './public/rules.js';
import { openStore, readJson, writeJson } from './lib/store.js';
import { fetchSheet, diffSheets } from './lib/sheet.js';
import { fetchAccepted } from './lib/leetcode.js';

const here = fileURLToPath(new URL('.', import.meta.url));
const PUBLIC = join(here, 'public');
const DATA = process.env.DSA_TRACKER_DATA || join(here, 'data');
const FILES = join(DATA, 'files');
const PORT = Number(process.env.PORT) || 4747;
const HOUR = 3_600_000;
const SHEET_EVERY = 12 * HOUR;
const LEETCODE_EVERY = 5 * 60_000;

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif',
};
const IMAGE_EXT = { 'image/png': '.png', 'image/jpeg': '.jpg', 'image/webp': '.webp', 'image/gif': '.gif' };

const MAC_CHROME = '/Applications/Google Chrome.app';
const openBrowser = () => {
  if (!process.argv.includes('--open')) return;
  const url = `http://localhost:${PORT}`;
  // Prefer Chrome, where the takeUforward extension lives; otherwise the default browser.
  const chrome = [process.env.ProgramFiles, process.env['ProgramFiles(x86)'], process.env.LOCALAPPDATA]
    .filter(Boolean).map((dir) => join(dir, 'Google/Chrome/Application/chrome.exe')).find(existsSync);
  const [cmd, args] = chrome ? [chrome, [url]] : process.platform === 'win32' ? ['cmd', ['/c', 'start', '', url]]
    : process.platform === 'darwin' ? ['open', existsSync(MAC_CHROME) ? ['-a', MAC_CHROME, url] : [url]] : ['xdg-open', [url]];
  spawn(cmd, args, { stdio: 'ignore', detached: true }).on('error', () => {}).unref();
};

await mkdir(FILES, { recursive: true });
const store = await openStore(DATA);
let sheet = await readJson(join(DATA, 'sheet.json')).catch(() => null);
const savedSync = (await readJson(join(DATA, 'sync.json')).catch(() => null)) || {};
const sync = {
  sheet: { checkedAt: null, error: null, added: [], removed: [], changedAt: null, ...savedSync.sheet },
  leetcode: { checkedAt: null, error: null, user: '', ...savedSync.leetcode },
};
let rev = Date.now(); // changes on every save, so open tabs know when to reload

const saveSync = () => writeJson(join(DATA, 'sync.json'), sync);
const reason = (e, site) => (e.name === 'TimeoutError' || e.message === 'fetch failed' ? `Could not reach ${site}.` : e.message);

async function syncSheet() {
  try {
    const next = await fetchSheet(sheet);
    const diff = diffSheets(sheet, next);
    if (sheet && (diff.added.length || diff.removed.length)) {
      const name = (from) => (id) => ({ id, title: from.problems[id].title });
      Object.assign(sync.sheet, { added: diff.added.map(name(next)), removed: diff.removed.map(name(sheet)), changedAt: new Date().toISOString() });
    }
    // Keep details of problems that left the sheet, so notes and history still have a title.
    next.retired = { ...sheet?.retired, ...Object.fromEntries(diff.removed.map((id) => [id, sheet.problems[id]])) };
    for (const id of Object.keys(next.problems)) delete next.retired[id];
    sheet = next;
    await writeJson(join(DATA, 'sheet.json'), sheet);
    sync.sheet.error = null;
    sync.sheet.checkedAt = new Date().toISOString();
  } catch (e) {
    sync.sheet.error = reason(e, 'takeUforward');
  }
}

async function syncLeetcode() {
  const user = store.state.settings.leetcodeUser;
  if (!user || !sheet) return;
  try {
    const accepted = await fetchAccepted(user);
    if (store.state.settings.leetcodeUser !== user) return; // changed while we waited
    const changes = leetcodeOps(store.state, sheet, accepted);
    if (changes.length) await store.commit(changes.reduce(apply, store.state));
    Object.assign(sync.leetcode, { error: null, user, checkedAt: new Date().toISOString() });
  } catch (e) {
    Object.assign(sync.leetcode, { error: reason(e, 'LeetCode'), user });
  }
}

const jobs = { sheet: syncSheet, leetcode: syncLeetcode };
const running = {};
const lastTry = {};
// Runs one sync at a time per source; callers that arrive meanwhile share its result.
function runSync(name) {
  lastTry[name] = Date.now();
  return (running[name] ??= jobs[name]().then(() => { rev++; return saveSync(); })
    .catch((e) => console.error(`${name} sync:`, e.message))
    .finally(() => { running[name] = null; }));
}
// After the LeetCode name changed: forget the old account's result and check the new one.
async function restartLeetcode() {
  Object.assign(sync.leetcode, { checkedAt: null, error: null });
  await running.leetcode;
  return runSync('leetcode');
}
const age = (iso) => (iso ? Date.now() - Date.parse(iso) : Infinity);
function syncIfStale(minLeetcodeAge = LEETCODE_EVERY) {
  const quiet = (name) => Date.now() - (lastTry[name] || 0) > 60_000;
  if (age(sync.sheet.checkedAt) > SHEET_EVERY && quiet('sheet')) runSync('sheet');
  if (store.state.settings.leetcodeUser && age(sync.leetcode.checkedAt) > minLeetcodeAge && quiet('leetcode')) runSync('leetcode');
}

const snapshot = () => ({ rev, sheet, extensionPath: join(here, 'extension'), state: store.state, sync: { ...sync, busy: Object.keys(running).filter((k) => running[k]) } });

async function body(req, limit) {
  const chunks = [];
  let size = 0;
  for await (const c of req) {
    if ((size += c.length) > limit) throw Object.assign(new Error('That is too large to save.'), { status: 413 });
    chunks.push(c);
  }
  return Buffer.concat(chunks);
}
const json = (res, status, value) => {
  res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(value));
};

async function sendFile(res, root, path, cache) {
  const file = normalize(join(root, path));
  const type = TYPES[extname(file)];
  const info = file.startsWith(normalize(root + sep)) && type ? await stat(file).catch(() => null) : null;
  if (!info?.isFile()) { res.writeHead(404).end('Not found'); return; }
  res.writeHead(200, { 'Content-Type': type, 'Content-Length': info.size, 'Cache-Control': cache });
  createReadStream(file).pipe(res);
}

const api = {
  'GET /api/state': async (req, res, url) => {
    syncIfStale(url.searchParams.has('focus') ? 45_000 : undefined);
    if (Number(url.searchParams.get('rev')) === rev && !sync.busy) return json(res, 200, { rev, busy: snapshot().sync.busy });
    if (!sheet && running.sheet) await running.sheet; // first launch
    json(res, 200, snapshot());
  },
  'POST /api/ops': async (req, res) => {
    const list = JSON.parse(await body(req, 20e6));
    const user = store.state.settings.leetcodeUser;
    const before = rev;
    await store.commit(list.reduce(apply, store.state));
    rev++;
    if (store.state.settings.leetcodeUser && store.state.settings.leetcodeUser !== user) {
      restartLeetcode();
    }
    json(res, 200, { rev, before, busy: snapshot().sync.busy });
  },
  // Saves a LeetCode name only once LeetCode confirms it exists.
  'POST /api/link': async (req, res) => {
    const user = cleanLeetcodeUser(JSON.parse(await body(req, 1e4)).leetcodeUser);
    if (!user) return json(res, 400, { error: 'That does not look like a LeetCode username.' });
    try { await fetchAccepted(user); } catch (e) { return json(res, 422, { error: reason(e, 'LeetCode') }); }
    await store.commit(apply(store.state, { type: 'settings.set', patch: { leetcodeUser: user } }));
    rev++;
    await restartLeetcode();
    json(res, 200, snapshot());
  },
  'POST /api/sync': async (req, res) => {
    await Promise.all([runSync('sheet'), store.state.settings.leetcodeUser && runSync('leetcode')]);
    json(res, 200, snapshot());
  },
  'POST /api/takeuforward': async (req, res) => {
    const { done } = JSON.parse(await body(req, 1e6));
    if (!Array.isArray(done) || !done.every((id) => typeof id === 'string' && /^\d{1,12}$/.test(id))) return json(res, 400, { error: 'Expected a list of problem ids' });
    if (!sheet) return json(res, 503, { error: 'The sheet has not been downloaded yet' });
    const known = [...new Set(done)].filter((id) => sheet.problems[id]);
    const next = apply(store.state, {
      type: 'takeuforward.sync', done: known, at: new Date().toISOString(), reviewable: known.filter((id) => sheet.problems[id].kind === 'problem'),
    });
    if (next !== store.state) { await store.commit(next); rev++; }
    json(res, 200, { received: known.length, changes: takeuforwardPush(store.state, sheet) });
  },
  'POST /api/files': async (req, res) => {
    const ext = IMAGE_EXT[req.headers['content-type']];
    if (!ext) return json(res, 415, { error: 'Only PNG, JPEG, WebP and GIF images can be added.' });
    const data = await body(req, 10e6);
    const name = createHash('sha256').update(data).digest('hex').slice(0, 24) + ext;
    await writeFile(join(FILES, name), data);
    json(res, 200, { url: `/files/${name}` });
  },
  'GET /api/export': async (req, res) => {
    res.writeHead(200, { 'Content-Type': 'application/json', 'Content-Disposition': 'attachment; filename="dsa-tracker-export.json"' });
    res.end(JSON.stringify(store.state, null, 2));
  },
};

// Fixed by the "key" in extension/manifest.json.
const EXTENSION = 'chrome-extension://hjomlchcbbdpjcnndhbpnogcfbfckfjl';
const HOSTS = new Set([`localhost:${PORT}`, `127.0.0.1:${PORT}`]);
const server = http.createServer(async (req, res) => {
  try {
    // Only this computer's own page may talk to the tracker, not other websites you have open.
    const origin = req.headers.origin;
    const fromExtension = origin === EXTENSION && req.method === 'POST' && req.url === '/api/takeuforward';
    if (!HOSTS.has(req.headers.host) || (origin && !fromExtension && !HOSTS.has(origin.replace(/^http:\/\//, '')))) return json(res, 403, { error: 'Not allowed' });
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Security-Policy', "default-src 'self'; style-src 'self' 'unsafe-inline'; script-src 'self' 'wasm-unsafe-eval'; img-src 'self' data: blob: https:; font-src 'self' data:; frame-ancestors 'self'");
    const url = new URL(req.url, `http://${req.headers.host}`);
    const route = api[`${req.method} ${url.pathname}`];
    if (route) return await route(req, res, url);
    if (req.method !== 'GET' || url.pathname.startsWith('/api/')) return json(res, 404, { error: 'Not found' });
    const path = decodeURIComponent(url.pathname);
    if (path.startsWith('/files/')) return await sendFile(res, FILES, path.slice(7), 'private, max-age=31536000, immutable');
    await sendFile(res, PUBLIC, path === '/' ? 'index.html' : path, 'no-cache');
  } catch (e) {
    if (!e.status) console.error(e);
    if (!res.headersSent) json(res, e.status || 500, { error: e.message });
    else res.destroy();
  }
});

server.on('error', (e) => {
  if (e.code !== 'EADDRINUSE') throw e;
  console.log(`The tracker is already running at http://localhost:${PORT}`);
  openBrowser();
  setTimeout(() => process.exit(0), 500);
});
server.listen(PORT, '127.0.0.1', () => {
  console.log(`DSA Tracker is running at http://localhost:${PORT}\nKeep this window open while you use it. Close it to stop.`);
  openBrowser();
  syncIfStale();
  setInterval(syncIfStale, 60_000);
});
