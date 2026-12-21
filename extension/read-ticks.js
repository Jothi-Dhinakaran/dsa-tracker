// Finds the problems you have finished in the sheet page's own data.
// Only problem ids leave this function; names, email and the rest of the page are ignored.
function readTicks(scripts) {
  let text = '';
  for (const script of scripts) {
    const m = /^self\.__next_f\.push\((\[[\s\S]*\])\)\s*$/.exec(script.trim());
    if (!m) continue;
    try {
      const chunk = JSON.parse(m[1]);
      if (typeof chunk[1] === 'string') text += chunk[1];
    } catch { /* not a data chunk */ }
  }
  const marker = '"sheet_syllabus":';
  const start = text.indexOf(marker) + marker.length;
  if (start < marker.length) return null;

  let depth = 0, inString = false, end = start;
  for (; end < text.length; end++) {
    const c = text[end];
    if (inString) {
      if (c === '\\') end++;
      else if (c === '"') inString = false;
    } else if (c === '"') inString = true;
    else if (c === '{' || c === '[') depth++;
    else if ((c === '}' || c === ']') && --depth === 0) break;
  }
  const { fields, rows } = JSON.parse(text.slice(start, end + 1));
  const done = new Set();
  for (const row of rows) {
    const value = (name) => row[fields[row[0]].indexOf(name) + 1];
    if (value('type') === 'item' && value('status') === 'solved') done.add(String(value('id')));
  }
  return [...done];
}
