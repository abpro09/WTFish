// The source is immutable. Only emit a table when the entire block parses.
export type MatchCell = { label: string; text: string };
export type MatchTable = {
  before: string;
  headings: string[];
  rows: (MatchCell | null)[][];
  after: string;
};
export type MatchResult = MatchTable | { review: string } | null;

const marked = /^(\((?:[a-z]|[ivx]+|\d+)\)|(?:[a-z]|[ivx]+|\d+)[.)](?=\s|$))/i;
const labelOnly = /^(?:\((?:[a-z]|[ivx]+|\d+)\)|(?:[a-z]|[ivx]+|\d+)[.)]?)$/i;
const heading = /^\(?(?:list|column|item|row)\s*[-–—:]?\s*['(]?(?:[ivx]+|[a-c]|\d+)\b/i;
const endPrompt = /^(?:\$\$\s*\\text\s*\{\s*)?(?:choose|select|(?:the )?correct (?:answer|match|option)|which of the following)\b/i;

function cell(s: string): MatchCell | null {
  const match = marked.exec(s);
  return match && { label: match[1], text: s.slice(match[0].length).trim() };
}

function valid({ headings, rows }: MatchTable) {
  if (rows.length < 2 || headings.length < 2 || headings.length > 3 || headings.some(h => !h)) return false;
  if (rows.some(row => row.length !== headings.length || !row.some(Boolean))) return false;
  return headings.every((_, col) => {
    const entries = rows.map(row => row[col]).filter((c): c is MatchCell => !!c);
    const labels = entries.map(c => c.label.replace(/[().]/g, ''));
    return entries.length >= 2 && entries.every(c => c.text && !/│|choose the correct answer/i.test(c.text)) &&
      (labels.every(l => !l) || (labels.every(Boolean) && new Set(labels).size === labels.length));
  });
}

// Stacked lists have separate headings and can have different lengths.
function stacked(lines: string[]): MatchTable | null {
  const starts = lines.flatMap((line, i) => heading.test(line) && marked.test(lines[i+1]) ? [i] : []);
  if (starts.length < 2) return null;
  const end = lines.findIndex((s, i) => i > starts[starts.length-1] && endPrompt.test(s));
  const stop = end < 0 ? lines.length : end;
  const columns = starts.map((at, i) => {
    const entries: (MatchCell | null)[] = [];
    for (const line of lines.slice(at+1, starts[i+1] ?? stop)) {
      const previous = entries[entries.length-1];
      // A labeled subfield can continue a multi-line entry (e.g. titrate and titrant).
      if (previous && /^\w+:\s/.test(previous.text) && /^\w+:\s/.test(line)) previous.text += '\n' + line;
      else entries.push(cell(line));
    }
    return entries;
  });
  if (columns.some(col => col.some(c => !c))) return null;
  return {
    before: lines.slice(0, starts[0]).join('\n'), after: lines.slice(stop).join('\n'),
    headings: starts.map(i => lines[i]),
    rows: Array.from({length: Math.max(...columns.map(c => c.length))}, (_, i) =>
      columns.map(col => col[i] ?? null)),
  };
}

function splitRow(line: string): (MatchCell | null)[] | null {
  const parts = line.split('│').map(s => s.trim());
  const row: (MatchCell | null)[] = [];
  if (parts.length === 4 || parts.length === 6) {
    for (let i = 0; i < parts.length; i += 2) {
      const label = parts[i], text = parts[i+1];
      if (!label && !text) row.push(null);
      else if (labelOnly.test(label) && text) row.push({ label, text });
      else return null;
    }
  } else if (parts.length === 2 || parts.length === 3) {
    for (const part of parts) {
      // Some scans have the label printed inside the figure.
      const entry = /^\[P?FIG_[A-Z0-9]+\]$/.test(part) ? {label: '', text: part} : cell(part);
      if (part && !entry) return null;
      row.push(entry);
    }
  } else return null;
  return row;
}

function headerCells(lines: string[], width: number) {
  if (!lines.length) return ['List I', 'List II', 'List III'].slice(0, width);
  function parse(line: string) {
    const parts = line.split('│').map(s => s.trim());
    if (parts.length === width * 2 && parts.every((s,i) => i%2 || !s || /^s\.no\.$/i.test(s)))
      return parts.filter((_,i) => i%2).map((s,i) => [parts[2*i], s].filter(Boolean).join(' '));
    return parts;
  }
  const first = parse(lines[0]);
  if (lines.length === 2 && first.length === width) {
    const subtitles = parse(lines[1]);
    if (subtitles.length === width) return first.map((title,i) => title + '\n' + subtitles[i]);
  }
  return parse(lines.join('\n'));
}

function rowStart(line: string) {
  const parts = line.split('│');
  const left = parts[0].trim();
  return marked.test(left) || (parts.length >= 2 && labelOnly.test(left) && (parts.length >= 4 || !labelOnly.test(parts[1].trim())))
    || (parts.length === 2 && /^\[P?FIG_[A-Z0-9]+\]$/.test(left) && marked.test(parts[1].trim()));
}

function separated(lines: string[]): MatchTable | null {
  const first = lines.findIndex(rowStart);
  if (first < 0) return null;
  let start = lines.slice(0, first).findIndex(s => s.includes('│'));
  if (start < 0) start = first;
  // A title or subtitle may precede the first separator on a separate line.
  if (!heading.test(lines[start]) && /^[^│]*│\s*\(?(?:list|column|item)\s*[-–]?\s*II\b/i.test(lines[start])) {
    const at = lines.slice(0,start).findLastIndex(s => heading.test(s) && !/\bwith\b/i.test(s));
    if (at >= 0) start = at;
  }
  const end = lines.findIndex((s, i) => i > first && endPrompt.test(s));
  const stop = end < 0 ? lines.length : end;
  const blocks: string[] = [];
  for (const line of lines.slice(first, stop)) {
    // A leading single separator can also continue a multi-line first entry.
    const extra = /^│\s*│/.test(line) || (line.startsWith('│') && line.split('│').length === 2 && marked.test(line.slice(1).trim()));
    if (rowStart(line) || extra) blocks.push(line);
    else if (blocks.length) blocks[blocks.length - 1] += '\n' + line;
    else return null;
  }
  const rows: MatchTable['rows'] = [];
  for (const block of blocks) {
    const row = splitRow(block);
    if (!row) return null;
    rows.push(row);
  }
  if (!rows.length) return null;
  const headings = headerCells(lines.slice(start, first), rows[0].length);
  return { before: lines.slice(0,start).join('\n'), headings, rows, after: lines.slice(stop).join('\n') };
}

// Restrict array conversion to explicit column tables with text labels.
// Nested arrays or unlabeled rows are left intact for review.
function arrayTable(source: string): MatchTable | null {
  const match = /\$\$\s*\\begin\{array\}\{[|lcr]+\}([\s\S]*?)\\end\{array\}\s*\$\$/.exec(source);
  if (!match || match[1].includes('\\begin')) return null;
  const before = source.slice(0, match.index).trim(), after = source.slice(match.index + match[0].length).trim();
  // Arrays without rules sometimes store the left marker in its own column.
  if (!match[1].includes('\\hline')) {
    const lines = match[1].split('\\\\').map(s => s.trim()).filter(s => s && !/^\\text\s*\{\s*\}$/.test(s));
    const [head, ...body] = lines.map(s => s.split('&').map(c => c.trim()));
    if (head?.length !== 3 || head[0]) return null;
    const headings = head.slice(1).map(s => s.replace(/^(?:\\text\s*)?\{\s*(List\s*-\s*I+)\s*\}$/, '$1'));
    if (!headings.every(h => heading.test(h))) return null;
    const rows = [];
    for (const parts of body) {
      if (parts.length !== 3) return null;
      const left = /^\\text\s*\{\s*(\(\w+\))\s*\}$/.exec(parts[0]);
      const entry = /^\\text\s*\{\s*([^{}]+?)\s*\}$/.exec(parts[1]);
      const right = /^\\text\s*\{\s*(\(\w+\))\s*\}\s*(.+)$/.exec(parts[2]);
      if (!left || !entry || !right) return null;
      rows.push([{label:left[1],text:entry[1]}, {label:right[1],text:'$'+right[2]+'$'}]);
    }
    return {before, after, headings, rows};
  }
  const groups = match[1].split('\\hline').map(s => s.trim()).filter(Boolean);
  const [head, ...body] = groups;
  if (!head || !body.length) return null;
  const titles = head.split('\\\\').map(s => s.trim()).filter(Boolean).map(line => line.split('&').map(s => s.trim()));
  if (!titles.length) return null;
  const headings = titles[0].map(h => h.replace(/^\\textbf\{(Column \d+)\}$/, '$1')
    .replace(/^\\text\{Column \}\s*\\mathbf\{([A-Z])\}$/, 'Column $1'));
  if (!headings.every(h => /^Column [A-Z0-9]+$/.test(h))) return null;
  for (const line of titles.slice(1)) {
    if (line.length !== headings.length) return null;
    line.forEach((s,i) => headings[i] += '\n$' + s + '$');
  }
  const rows = [];
  for (const block of body) {
    const lines = block.split('\\\\').map(s => s.trim()).filter(Boolean).map(line => line.split('&').map(c => c.trim()));
    if (lines.some(l => l.length !== headings.length)) return null;
    const row = [];
    for (let i = 0; i < headings.length; i++) {
      if (lines.slice(1).some(l => l[i].includes('\\text{('))) return null;
      const value = lines.map(line => line[i]).filter(Boolean).join(' ');
      const label = /^\\text\{(\(\w+\))\s*/.exec(value);
      if (!label) return null;
      const tex = value.slice(label[0].length).replace(/^}/, '').trim();
      const text = value[label[0].length] === '}' ? tex : '\\text{' + tex;
      if (!tex) return null;
      const plain = /^\\text\{([^{}\\]+)\}$/.exec(text);
      row.push({label: label[1], text: plain ? plain[1] : '$'+text+'$'});
    }
    rows.push(row);
  }
  return { before, after, headings, rows };
}

export function parseMatching(source?: string | null): MatchResult {
  if (!source) return null;
  const hint = /\b(?:list|column|row|item)\s*[-–—:]?\s*['(]?(?:I{1,3}|[123])\b/i.test(source)
    || /\bmatch(?:ing)?\b/i.test(source) && /│|list|column|row [i1]|match the following|\(ii\)/i.test(source);
  if (!hint && !source.includes('│')) return null;
  let table: MatchTable | null = null;
  if (source.includes('\\begin{array}') && /\\text(?:bf)?\s*\{\s*(?:Column|List)\b/i.test(source))
    table = arrayTable(source);
  else {
    // Only insulate formula line breaks. KaTeX receives the original expression.
    const lines = (source.match(/(?:\$\$[\s\S]*?\$\$|[^\r\n$]+|\$)+/g) ?? [])
      .map(s => s.trim()).filter(Boolean);
    if (source.includes('│')) table = separated(lines);
    else {
      table = stacked(lines);
      if (!table && hint) table = separated(lines.map(s => marked.test(s) ? s.replace(/\s{2,}(?=\(\w+\)\s)/, '│') : s));
    }
  }
  if (table && valid(table)) return table;
  if (!hint) return null;
  const image = /\[P?FIG_/.test(source) && !source.includes('│');
  return { review: image ? 'Check embedded figure for list boundaries' : 'Unclear list headings or row boundaries' };
}
