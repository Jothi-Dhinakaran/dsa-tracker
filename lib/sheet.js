// Reads Striver's A2Z sheet from the public takeUforward page.
//
// The page ships its syllabus inside the HTML as { fields, rows, ... }: `fields` lists
// column names per row shape, and each row is [shapeIndex, ...values]. Reading columns
// by name means a reordered or added column does not break us.

export const SHEET_URL = 'https://takeuforward.org/prep-hub/strivers-a2z-dsa-sheet';
const SITE = 'https://takeuforward.org';

export class SheetFormatError extends Error {}

function flightText(html) {
  let out = '';
  for (const m of html.matchAll(/self\.__next_f\.push\((\[[\s\S]*?\])\)<\/script>/g)) {
    try {
      const chunk = JSON.parse(m[1]);
      if (typeof chunk[1] === 'string') out += chunk[1];
    } catch { /* not a data chunk */ }
  }
  return out;
}

// Returns the JSON object that starts at `start`, honouring strings and escapes.
function sliceObject(text, start) {
  let depth = 0, inString = false;
  for (let i = start; i < text.length; i++) {
    const c = text[i];
    if (inString) {
      if (c === '\\') i++;
      else if (c === '"') inString = false;
    } else if (c === '"') inString = true;
    else if (c === '{' || c === '[') depth++;
    else if ((c === '}' || c === ']') && --depth === 0) return text.slice(start, i + 1);
  }
  throw new SheetFormatError('The syllabus data on the page is cut off.');
}

export function extractSyllabus(html) {
  const text = flightText(html);
  const marker = '"sheet_syllabus":';
  const at = text.indexOf(marker);
  if (at < 0) throw new SheetFormatError('The sheet page no longer contains the syllabus where we expect it.');
  return JSON.parse(sliceObject(text, at + marker.length));
}

export function leetcodeSlug(url) {
  return /leetcode\.com\/problems\/([a-z0-9-]+)/i.exec(url || '')?.[1].toLowerCase() ?? null;
}

function webUrl(value) {
  if (typeof value !== 'string' || !value) return null;
  try {
    const url = new URL(value, SITE);
    return /^https?:$/.test(url.protocol) ? url.href : null;
  } catch { return null; }
}

// The page de-duplicates repeated values as "$<chunk>:...:rows:<row>:<column>[:<index>...]".
// References can sit inside arrays and can point at other references.
function follow(value, rows, hops = 0) {
  if (hops > 8) return null;
  if (Array.isArray(value)) return value.map((v) => follow(v, rows, hops + 1));
  if (typeof value !== 'string' || !value.startsWith('$')) return value;
  const ref = /:rows:([\w:]+)$/.exec(value);
  if (!ref) return null;
  let target = rows;
  for (const key of ref[1].split(':')) {
    target = target?.[key];
    if (typeof target === 'string' && target.startsWith('$')) target = follow(target, rows, hops + 1);
  }
  return follow(target, rows, hops + 1);
}

const tagNames = (value) => (Array.isArray(value) ? value.map((t) => t?.name).filter(Boolean) : []);

export function parseSheet(html) {
  const { fields, rows, roots } = extractSyllabus(html);
  if (!Array.isArray(fields) || !Array.isArray(rows) || !Array.isArray(roots)) {
    throw new SheetFormatError('The syllabus on the page has a new format.');
  }
  const records = rows.map((row) =>
    Object.fromEntries((fields[row[0]] || []).map((name, i) => [name, follow(row[i + 1], rows)])));

  const problems = {};
  const addProblem = (r) => {
    const id = String(r.id);
    const go = r.redirectTo || {};
    problems[id] = {
      id,
      title: String(r.label || r.slug).trim(),
      kind: r.layoutType === 'learning' ? 'lesson' : 'problem',
      level: r.difficulty || null,
      minutes: parseInt(r.duration, 10) || null,
      leetcode: webUrl(r.leetcode_link),
      video: webUrl(r.yt_video),
      article: webUrl(r.free_blog_link),
      page: go.itemSlug
        ? `${SITE}/${go.layoutType}/${go.contentType}/${encodeURIComponent(go.itemSlug)}?source=strivers-a2z-dsa-sheet`
        : null,
      plus: !!r.isPremium,
      topics: tagNames(r.topic_tags),
      patterns: tagNames(r.pattern_tags),
    };
    return id;
  };

  const sections = roots.map((root) => {
    const section = { id: String(records[root].id), label: records[root].label.trim(), groups: [] };
    const walk = (index, path) => {
      const items = [];
      for (const child of records[index].children || []) {
        const r = records[child];
        if (r.type === 'item') items.push(addProblem(r));
        // Contests are paid takeUforward events and are not part of the sheet's own total.
        else if (r.type === 'category') walk(child, [...path, r.label.trim()]);
      }
      if (items.length) section.groups.push({ id: String(records[index].id), label: path.join(' · '), items });
    };
    walk(root, []);
    return section;
  }).filter((s) => s.groups.length);

  const total = sections.reduce((n, s) => n + s.groups.reduce((m, g) => m + g.items.length, 0), 0);
  if (!total) throw new SheetFormatError('The sheet page came back with no problems in it.');
  return { sections, problems, total };
}

export function diffSheets(before, after) {
  if (!before) return { added: [], removed: [] };
  return {
    added: Object.keys(after.problems).filter((id) => !before.problems[id]),
    removed: Object.keys(before.problems).filter((id) => !after.problems[id]),
  };
}

export async function fetchSheet(previous) {
  const res = await fetch(SHEET_URL, {
    headers: { 'User-Agent': 'Mozilla/5.0 (personal DSA tracker)', Accept: 'text/html' },
    signal: AbortSignal.timeout(45_000),
  });
  if (!res.ok) throw new Error(`takeUforward answered with status ${res.status}.`);
  const sheet = parseSheet(await res.text());
  // A half-loaded or redesigned page must never wipe out a good copy.
  if (previous && sheet.total < previous.total * 0.6) {
    throw new SheetFormatError(`The page listed only ${sheet.total} problems (we had ${previous.total}), so the saved copy was kept.`);
  }
  return sheet;
}
