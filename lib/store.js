import { mkdir, readFile, writeFile, rename, readdir, rm, copyFile, access } from 'node:fs/promises';
import { join } from 'node:path';
import { emptyState, dayOf } from '../public/rules.js';

const BACKUPS_KEPT = 30;
const pause = (ms) => new Promise((r) => setTimeout(r, ms));

export async function readJson(file) {
  let text;
  try { text = await readFile(file, 'utf8'); } catch (e) { if (e.code === 'ENOENT') return null; throw e; }
  return JSON.parse(text);
}

// Write to a temp file, then swap it in, so a crash cannot leave a half-written file.
// OneDrive and antivirus briefly lock files on Windows, hence the retries.
export async function writeJson(file, value) {
  const temp = `${file}.tmp`;
  await writeFile(temp, JSON.stringify(value));
  for (let attempt = 1; ; attempt++) {
    try { return await rename(temp, file); } catch (e) {
      if (attempt >= 8 || !['EPERM', 'EBUSY', 'EACCES'].includes(e.code)) throw e;
      await pause(attempt * 60);
    }
  }
}

export async function openStore(dir) {
  const file = join(dir, 'state.json');
  const backups = join(dir, 'backups');
  await mkdir(backups, { recursive: true });

  let saved;
  try { saved = await readJson(file); } catch (e) {
    throw new Error(`Your saved data could not be read (${e.message}).\nIt has not been changed. Copy the newest file from ${backups} over ${file} and start again.`);
  }
  const base = emptyState();
  let state = saved ? { ...base, ...saved, settings: { ...base.settings, ...saved.settings } } : base;
  let writing = Promise.resolve();

  async function backup() {
    const target = join(backups, `state-${dayOf()}.json`);
    try { await access(target); return; } catch { /* first save today */ }
    try { await copyFile(file, target); } catch (e) { if (e.code !== 'ENOENT') throw e; }
    const old = (await readdir(backups)).filter((f) => /^state-.*\.json$/.test(f)).sort().slice(0, -BACKUPS_KEPT);
    await Promise.all(old.map((f) => rm(join(backups, f), { force: true })));
  }

  return {
    get state() { return state; },
    // Resolves only once the change is on disk.
    commit(next) {
      state = next;
      const save = writing.catch(() => {}).then(async () => { await backup(); await writeJson(file, state); });
      writing = save;
      return save;
    },
  };
}
