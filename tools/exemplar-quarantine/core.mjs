/* Exemplar Quarantine Radar — pure core (no fs, no network, no clock reads except Date parsing).
 *
 * CRT chain: C20 (agents copy workarounds present in the repo) -> C21 (the imitation
 * surface) -> E10 (exemplars compound) -> U13 (failure demand in review) -> E11 (defects
 * escape to customers).
 *
 * Everything in this file works on plain strings and plain objects so the same logic can be
 * called from cli.mjs, test.mjs and mirrored in the browser engine inside index.html.
 *
 * Measurement neutrality: the corpus is described by patterns, directories, files and diffs.
 * `git log -p` Author/Date/Commit identity lines are dropped at parse time and never echoed.
 */

export const SCHEMAS = {
  census: 'xq.census.v1',
  gate: 'xq.gate.v1',
  overlay: 'xq.overlay.v1',
  check: 'xq.emit-check.v1',
  rules: 'xq.rules.v1',
};

export class InputError extends Error {
  constructor(message) {
    super(message);
    this.name = 'InputError';
  }
}

export const SOURCE_EXTENSIONS = ['js', 'mjs', 'cjs', 'jsx', 'ts', 'tsx', 'py'];
export const DEFAULT_EXCLUDED_DIRS = ['.git', 'node_modules', 'dist', 'build', 'coverage'];
export const DEFAULT_EXCLUDED_NAMES = [/\.md$/i, /\.min\.[^/]+$/i];
export const ASSERTION_TOKENS = ['assert', 'expect(', 'throw new', 'process.exit(1)'];
export const TREND_BAND = 0.25;
export const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
export const CRT_TARGETS = ['C20', 'C21', 'E10', 'E11'];

/** Built-in exemplar catalog. `--rules` replaces by id and appends new ids. */
export const BUILTIN_PATTERNS = [
  {
    id: 'suppression-directive',
    title: 'Lint/type suppression directive',
    regex: 'eslint-disable(-next-line|-line)?|@ts-ignore|@ts-expect-error|#\\s*type:\\s*ignore|#\\s*noqa|//\\s*nolint',
    flags: '',
    in_comment: true,
    globs: ['js', 'mjs', 'cjs', 'jsx', 'ts', 'tsx', 'py'],
    guard_rule_names: ['no-inline-config', '@typescript-eslint/ban-ts-comment'],
    guard_test_regex: 'eslint-disable|@ts-ignore|@ts-expect-error|#\\s*type:\\s*ignore|#\\s*noqa|//\\s*nolint',
    alternative: 'Fix the underlying diagnostic or add a justified config-level exception with an expiry.',
    remediation: 'Remove the inline suppression and fix the root diagnostic, or move the exception into the lint config with an expiry.',
    alternative_example: "// fixed the widening at the boundary instead of suppressing it\nconst id: string = String(input.id ?? '');",
    eslint_selector: 'Program:has(Comment) > :matches(Program)',
  },
  {
    id: 'swallowed-error',
    title: 'Swallowed / empty error handler',
    regex: 'catch\\s*(\\([^)]*\\))?\\s*\\{\\s*\\}|\\.catch\\(\\s*\\(?[^)]*\\)?\\s*=>\\s*\\{\\s*\\}\\s*\\)|except[^:]*:\\s*pass',
    flags: '',
    in_comment: false,
    globs: ['js', 'mjs', 'cjs', 'jsx', 'ts', 'tsx', 'py'],
    guard_rule_names: ['no-empty', 'no-empty-pattern'],
    guard_test_regex: 'catch\\s*\\([^)]*\\)\\s*\\{\\s*\\}|except[^:]*:\\s*pass',
    alternative: 'Log with correlation id and rethrow, or narrow the catch to the expected error type.',
    remediation: 'Replace the empty handler with a typed handler that logs a correlation id and rethrows.',
    alternative_example: "catch (err) {\n  log.error({ err, correlationId }, 'refund failed');\n  throw err;\n}",
    eslint_selector: 'CatchClause > BlockStatement:not(:has(*))',
  },
  {
    id: 'unowned-todo',
    title: 'TODO/FIXME/HACK with no issue link or owner',
    regex: '(TODO|FIXME|HACK)\\b(?![^\\n]*(?:\\(#\\d+\\)|#\\d+|owner=|until=\\d{4}-\\d{2}-\\d{2}))',
    flags: '',
    in_comment: true,
    globs: ['js', 'mjs', 'cjs', 'jsx', 'ts', 'tsx', 'py'],
    guard_rule_names: [],
    guard_test_regex: 'TODO|FIXME|HACK',
    alternative: 'Reference an issue (`TODO(#412): ...`) or attach `until=YYYY-MM-DD`.',
    remediation: 'Attach an issue link or an `until=` expiry so the note can be retired.',
    alternative_example: '// TODO(#412): idempotency key',
    eslint_selector: 'Program:has(Comment)',
  },
  {
    id: 'sleep-synchronization',
    title: 'Sleep / timer used as synchronization',
    regex: 'await\\s+new\\s+Promise\\s*\\([^)]*setTimeout|\\bsetTimeout\\(\\s*resolve|\\bsleep\\(\\s*\\d|time\\.sleep\\(\\s*\\d',
    flags: '',
    in_comment: false,
    globs: ['js', 'mjs', 'cjs', 'jsx', 'ts', 'tsx', 'py'],
    guard_rule_names: ['no-restricted-syntax', 'no-restricted-globals'],
    guard_test_regex: 'setTimeout\\(\\s*resolve|\\bsleep\\(\\s*\\d|time\\.sleep',
    alternative: 'Await the real signal (event, condition variable, promise-returning API, or clock-injected scheduler).',
    remediation: 'Replace the fixed pause with the real completion signal.',
    alternative_example: 'await waitFor(() => ready, { signal, timeoutMs: 5000 });',
    eslint_selector: "CallExpression[callee.name='setTimeout']",
  },
  {
    id: 'loose-any',
    title: 'Escape-hatch `any` in typed code',
    regex: ':\\s*any\\b|\\bas\\s+any\\b|<any>',
    flags: '',
    in_comment: false,
    globs: ['ts', 'tsx'],
    guard_rule_names: ['@typescript-eslint/no-explicit-any'],
    guard_test_regex: '@typescript-eslint/no-explicit-any|no-explicit-any',
    alternative: 'Model the boundary with `unknown` + a parse/schema function.',
    remediation: 'Replace `any` with `unknown` and validate the shape at the boundary.',
    alternative_example: 'const payload: unknown = JSON.parse(raw);\nconst refund = RefundSchema.parse(payload);',
    eslint_selector: 'TSAnyKeyword',
  },
];

/* ------------------------------------------------------------------ options */

export function normalizeOptions(raw = {}) {
  const opts = {
    includeExtensions: [...SOURCE_EXTENSIONS],
    includeGlobs: [],
    excludedDirs: [...DEFAULT_EXCLUDED_DIRS],
    excludedNames: [...DEFAULT_EXCLUDED_NAMES],
    teachInstances: 2,
    teachFiles: 2,
    windowWeeks: 12,
    failOn: 'quarantine',
  };
  if (raw.include !== undefined && raw.include !== null && String(raw.include).trim() !== '') {
    const ext = [];
    const globs = [];
    for (const tokenRaw of String(raw.include).split(',')) {
      const token = tokenRaw.trim().toLowerCase();
      if (!token) continue;
      if (token.includes('*')) globs.push(globToRegExp(token));
      else ext.push(token.replace(/^\./, ''));
    }
    opts.includeExtensions = ext;
    opts.includeGlobs = globs;
  }
  for (const key of ['teachInstances', 'teachFiles', 'windowWeeks']) {
    const v = raw[key];
    if (v === undefined || v === null || v === '') continue;
    const n = Number(v);
    if (!Number.isFinite(n) || n < 0) throw new InputError(`--${camelToFlag(key)} must be a non-negative number`);
    opts[key] = Math.floor(n);
  }
  if (opts.windowWeeks < 1) throw new InputError('--window-weeks must be at least 1');
  if (raw.failOn !== undefined && raw.failOn !== null) {
    const f = String(raw.failOn);
    if (!['quarantine', 'warn', 'never'].includes(f)) {
      throw new InputError('--fail-on must be one of: quarantine, warn, never');
    }
    opts.failOn = f;
  }
  return opts;
}

function camelToFlag(key) {
  return key.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase());
}

export function globToRegExp(glob) {
  let re = '';
  for (let i = 0; i < glob.length; i++) {
    const ch = glob[i];
    if (ch === '*') {
      if (glob[i + 1] === '*') {
        re += '.*';
        i++;
        if (glob[i + 1] === '/') i++;
      } else re += '[^/]*';
    } else if (ch === '?') re += '[^/]';
    else if ('.+^${}()|[]\\'.includes(ch)) re += '\\' + ch;
    else re += ch;
  }
  return new RegExp('(?:^|/)' + re + '$');
}

export function extOf(path) {
  const base = String(path).split('/').pop() || '';
  const idx = base.lastIndexOf('.');
  if (idx <= 0) return '';
  return base.slice(idx + 1).toLowerCase();
}

export function basename(path) {
  return String(path).split('/').pop() || '';
}

export function dirname(path) {
  const idx = String(path).lastIndexOf('/');
  return idx < 0 ? '.' : String(path).slice(0, idx);
}

export function isExcludedPath(path, opts) {
  const segments = String(path).split('/');
  if (segments.some((s) => opts.excludedDirs.includes(s))) return true;
  return opts.excludedNames.some((re) => re.test(path));
}

export function isIncluded(path, opts) {
  if (!path) return false;
  if (isExcludedPath(path, opts)) return false;
  if (opts.includeGlobs.some((re) => re.test(path))) return true;
  return opts.includeExtensions.includes(extOf(path));
}

export function listSourceFiles(fileMap, opts) {
  return Object.keys(fileMap)
    .filter((p) => typeof fileMap[p] === 'string' && isIncluded(p, opts))
    .sort();
}

/* ------------------------------------------------------------ rule handling */

function validateRegex(source, flags, label) {
  try {
    // eslint-disable-next-line no-new
    new RegExp(source, String(flags || '').replace(/g/g, ''));
  } catch (err) {
    throw new InputError(`invalid regex for ${label}: ${err.message}`);
  }
}

export function mergeRules(builtins, rulesJson) {
  if (rulesJson === null || rulesJson === undefined) return builtins.map((p) => ({ ...p }));
  const incoming = Array.isArray(rulesJson)
    ? rulesJson
    : rulesJson && Array.isArray(rulesJson.patterns)
      ? rulesJson.patterns
      : null;
  if (!incoming) throw new InputError('rules file must be JSON with a "patterns" array');
  const out = builtins.map((p) => ({ ...p }));
  for (const raw of incoming) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new InputError('each rule must be an object');
    if (typeof raw.id !== 'string' || !raw.id.trim()) throw new InputError('each rule needs a non-empty string id');
    if (typeof raw.regex !== 'string' || !raw.regex) throw new InputError(`rule "${raw.id}" needs a regex string`);
    validateRegex(raw.regex, raw.flags || '', `rule "${raw.id}"`);
    if (raw.guard_test_regex) validateRegex(raw.guard_test_regex, 'm', `rule "${raw.id}" guard_test_regex`);
    const idx = out.findIndex((p) => p.id === raw.id);
    const merged =
      idx >= 0
        ? { ...out[idx], ...raw }
        : {
            title: raw.title || raw.id,
            in_comment: false,
            globs: [...SOURCE_EXTENSIONS],
            guard_rule_names: [],
            alternative: '',
            remediation: '',
            ...raw,
          };
    merged.id = String(merged.id);
    merged.flags = String(merged.flags || '').replace(/g/g, '');
    if (idx >= 0) out[idx] = merged;
    else out.push(merged);
  }
  return out;
}

export function compilePatterns(patterns) {
  return patterns.map((p) => ({
    ...p,
    re: new RegExp(p.regex, String(p.flags || '').replace(/g/g, '')),
    guardRe: p.guard_test_regex ? new RegExp(p.guard_test_regex, 'm') : null,
    assertionTokens: Array.isArray(p.assertion_tokens) && p.assertion_tokens.length ? p.assertion_tokens : ASSERTION_TOKENS,
  }));
}

/* --------------------------------------------------------------- masking */

/** Replace string-literal interiors with spaces (quotes kept, offsets preserved). */
export function maskLiterals(line) {
  const out = line.split('');
  let i = 0;
  while (i < line.length) {
    const ch = line[i];
    if (ch === '"' || ch === "'" || ch === '`') {
      const quote = ch;
      i++;
      while (i < line.length) {
        if (line[i] === '\\') {
          out[i] = ' ';
          i++;
          if (i < line.length) {
            out[i] = ' ';
            i++;
          }
          continue;
        }
        if (line[i] === quote) break;
        out[i] = ' ';
        i++;
      }
      if (i < line.length) i++;
    } else {
      i++;
    }
  }
  return out.join('');
}

/** Replace comments and string-literal interiors with spaces: code only survives. */
export function maskCode(line) {
  const out = line.split('');
  let i = 0;
  while (i < line.length) {
    const ch = line[i];
    if (ch === '"' || ch === "'" || ch === '`') {
      const quote = ch;
      i++;
      while (i < line.length) {
        if (line[i] === '\\') {
          out[i] = ' ';
          i++;
          if (i < line.length) {
            out[i] = ' ';
            i++;
          }
          continue;
        }
        if (line[i] === quote) break;
        out[i] = ' ';
        i++;
      }
      if (i < line.length) i++;
    } else if (ch === '/' && line[i + 1] === '/') {
      for (let j = i; j < line.length; j++) out[j] = ' ';
      break;
    } else if (ch === '/' && line[i + 1] === '*') {
      let j = i;
      while (j < line.length && !(line[j] === '*' && line[j + 1] === '/')) {
        out[j] = ' ';
        j++;
      }
      if (j < line.length) {
        out[j] = ' ';
        out[j + 1] = ' ';
        j += 2;
      }
      i = j;
    } else if (ch === '#' && (i === 0 || /\s/.test(line[i - 1]))) {
      for (let j = i; j < line.length; j++) out[j] = ' ';
      break;
    } else {
      i++;
    }
  }
  return out.join('');
}

/* ------------------------------------------------------- exceptions (decay) */

const EXCEPTION_RE =
  /xq-allow:\s*([a-zA-Z0-9][a-zA-Z0-9-]*)\s+until=(\d{4}-\d{2}-\d{2})(?:\s+reason=(?:"([^"]*)"|'([^']*)'|(\S+)))?/;

export function parseExceptionAnnotation(line) {
  if (!line || !line.includes('xq-allow')) return null;
  const m = EXCEPTION_RE.exec(line);
  if (!m) return null;
  return { patternId: m[1], until: m[2], reason: m[3] || m[4] || m[5] || '' };
}

/* -------------------------------------------------------------- matching */

export function clip(text, max = 200) {
  const s = String(text === undefined || text === null ? '' : text).trim();
  return s.length > max ? s.slice(0, max - 1) + '…' : s;
}

function patternApplies(p, ext) {
  return !(p.globs && p.globs.length) || p.globs.includes(ext);
}

/** Pattern ids matched on one added/present line, honouring exceptions and globs. */
export function matchLine(path, raw, prevRaw, patterns) {
  const ext = extOf(path);
  const rawLine = String(raw === undefined || raw === null ? '' : raw);
  if (!rawLine.trim()) return [];
  const annotation = parseExceptionAnnotation(rawLine) || parseExceptionAnnotation(prevRaw || '');
  let literalMasked = null;
  let codeMasked = null;
  const hits = [];
  for (const p of patterns) {
    if (!patternApplies(p, ext)) continue;
    let hay;
    if (p.in_comment) {
      if (literalMasked === null) literalMasked = maskLiterals(rawLine);
      hay = literalMasked;
    } else {
      if (codeMasked === null) codeMasked = maskCode(rawLine);
      hay = codeMasked;
    }
    if (!p.re.test(hay)) continue;
    if (annotation && annotation.patternId === p.id) continue;
    hits.push(p.id);
  }
  return hits;
}

export function scanFile(path, content, patterns) {
  const lines = String(content === undefined || content === null ? '' : content).split(/\r?\n/);
  const instances = [];
  const exceptions = [];
  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i];
    if (!raw.trim()) continue;
    const prev = i > 0 ? lines[i - 1] : '';
    const annotation = parseExceptionAnnotation(raw) || parseExceptionAnnotation(prev);
    const ext = extOf(path);
    let literalMasked = null;
    let codeMasked = null;
    for (const p of patterns) {
      if (!patternApplies(p, ext)) continue;
      let hay;
      if (p.in_comment) {
        if (literalMasked === null) literalMasked = maskLiterals(raw);
        hay = literalMasked;
      } else {
        if (codeMasked === null) codeMasked = maskCode(raw);
        hay = codeMasked;
      }
      if (!p.re.test(hay)) continue;
      if (annotation && annotation.patternId === p.id) {
        exceptions.push({
          pattern: p.id,
          path,
          line: i + 1,
          until: annotation.until,
          reason: annotation.reason,
          text: clip(raw),
        });
        continue;
      }
      instances.push({ pattern: p.id, path, line: i + 1, text: clip(raw) });
    }
  }
  return { instances, exceptions };
}

/* ---------------------------------------------------------- guard detection */

function jsonRules(cfg) {
  const names = [];
  const collect = (rules) => {
    if (!rules || typeof rules !== 'object') return;
    for (const [name, value] of Object.entries(rules)) {
      if (value === 0 || value === 'off' || value === false || value === null) continue;
      names.push(name);
    }
  };
  if (cfg && typeof cfg === 'object') {
    collect(cfg.rules);
    if (Array.isArray(cfg.overrides)) for (const ov of cfg.overrides) collect(ov && ov.rules);
  }
  return names;
}

function ruleNameInLine(line, name) {
  let from = 0;
  for (;;) {
    const idx = line.indexOf(name, from);
    if (idx < 0) return false;
    const before = idx === 0 ? '' : line[idx - 1];
    const after = line[idx + name.length] || '';
    const okBefore = before === '' || /['"\s{,]/.test(before);
    const okAfter = after === '' || /['"\s:,}]/.test(after);
    if (okBefore && okAfter) return true;
    from = idx + 1;
  }
}

/** Detect guards: lint config rules, guard tests with a real assertion, CI grep steps. */
export function detectGuards(fileMap, patterns) {
  const byId = {};
  for (const p of patterns) byId[p.id] = { refs: [], details: [], rejected: [] };
  const ruleHits = new Map();
  const addRule = (rule, ref) => {
    if (!ruleHits.has(rule)) ruleHits.set(rule, []);
    const list = ruleHits.get(rule);
    if (!list.includes(ref)) list.push(ref);
  };

  // 1) lint config: package.json eslintConfig / .eslintrc.json / eslint.config.*
  for (const path of Object.keys(fileMap).sort()) {
    const content = fileMap[path];
    if (typeof content !== 'string') continue;
    if (basename(path) === 'package.json') {
      try {
        const pkg = JSON.parse(content);
        for (const name of jsonRules(pkg && pkg.eslintConfig)) addRule(name, path);
      } catch {
        /* malformed config cannot guard anything */
      }
    } else if (/^(?:.*\/)?\.eslintrc(?:\.json)?$/.test(path)) {
      try {
        const cfg = JSON.parse(content);
        for (const name of jsonRules(cfg)) addRule(name, path);
      } catch {
        /* malformed config cannot guard anything */
      }
    } else if (/(?:^|\/)eslint\.config\.[cm]?js$/.test(path)) {
      for (const line of content.split(/\r?\n/)) {
        const re = /(['"]?)([@a-zA-Z0-9/_-]+)\1\s*:\s*['"]?(error|warn|2|1)['"]?/g;
        let m;
        while ((m = re.exec(line)) !== null) addRule(m[2], path);
      }
    }
  }

  for (const p of patterns) {
    for (const name of p.guard_rule_names || []) {
      for (const ref of ruleHits.get(name) || []) {
        if (!byId[p.id].refs.includes(ref)) byId[p.id].refs.push(ref);
        byId[p.id].details.push({ kind: 'config', path: ref, rule: name });
      }
    }
  }

  // 2) guard tests: a mention is not a guard, an assertion is
  for (const path of Object.keys(fileMap).sort()) {
    const content = fileMap[path];
    if (typeof content !== 'string') continue;
    if (!SOURCE_EXTENSIONS.includes(extOf(path))) continue;
    const guardPath = /(?:^|\/)guards\//.test(path) || /guard.*\.test\./i.test(basename(path));
    if (!guardPath) continue;
    for (const p of patterns) {
      if (!p.guardRe) continue;
      if (!p.guardRe.test(content)) continue;
      const token = p.assertionTokens.find((t) => content.includes(t));
      if (token) {
        if (!byId[p.id].refs.includes(path)) byId[p.id].refs.push(path);
        byId[p.id].details.push({ kind: 'guard-test', path, assertion: token });
      } else {
        byId[p.id].rejected.push({ kind: 'guard-test', path, reason: 'no assertion token' });
      }
    }
  }

  // 3) CI steps: a workflow run line that greps the guard pattern
  for (const path of Object.keys(fileMap).sort()) {
    const content = fileMap[path];
    if (typeof content !== 'string') continue;
    const isWorkflow = /(?:^|\/)\.github\/workflows\/[^/]+\.ya?ml$/.test(path) || /(?:^|\/)ci\.yml$/.test(path);
    if (!isWorkflow) continue;
    for (const line of content.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!/^(?:-\s*)?run:/.test(trimmed)) continue;
      if (!/\b(?:grep|rg)\b/.test(trimmed)) continue;
      for (const p of patterns) {
        if (!p.guardRe) continue;
        if (!p.guardRe.test(trimmed)) continue;
        if (!byId[p.id].refs.includes(path)) byId[p.id].refs.push(path);
        byId[p.id].details.push({ kind: 'ci-step', path });
      }
    }
  }

  for (const id of Object.keys(byId)) {
    const entry = byId[id];
    entry.refs = [...new Set(entry.refs)].sort();
    const seen = new Set();
    entry.details = entry.details.filter((d) => {
      const key = `${d.kind}|${d.path}|${d.rule || d.assertion || ''}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
    entry.guarded = entry.refs.length > 0;
  }
  return byId;
}

/* -------------------------------------------------------- history (git log -p) */

export function parsePatchStream(text) {
  const commits = [];
  let cur = null;
  let file = null;
  let inHunk = false;
  let prevLine = null;
  for (const line of String(text === undefined || text === null ? '' : text).split(/\r?\n/)) {
    if (line.startsWith('commit ')) {
      cur = { sha: line.slice(7).trim().split(/\s+/)[0].slice(0, 40), dateMs: null, added: [], removed: [] };
      commits.push(cur);
      file = null;
      inHunk = false;
      prevLine = null;
      continue;
    }
    if (!cur) continue;
    // identity lines are dropped at parse time: they never reach any output
    if (/^(?:Author|Commit|AuthorDate|CommitDate|Tagger):/.test(line)) continue;
    if (/^Date:/.test(line)) {
      const parsed = Date.parse(line.slice(5).trim());
      if (Number.isFinite(parsed)) cur.dateMs = parsed;
      continue;
    }
    if (line.startsWith('diff --git ')) {
      file = null;
      inHunk = false;
      prevLine = null;
      continue;
    }
    if (line.startsWith('--- ')) {
      const p = line.slice(4).trim();
      if (p !== '/dev/null') file = stripDiffPrefix(p);
      continue;
    }
    if (line.startsWith('+++ ')) {
      const p = line.slice(4).trim();
      if (p !== '/dev/null') file = stripDiffPrefix(p);
      continue;
    }
    if (line.startsWith('@@')) {
      inHunk = true;
      prevLine = null;
      continue;
    }
    if (!inHunk || !file) continue;
    if (line.startsWith('+')) {
      const body = line.slice(1);
      cur.added.push({ path: file, text: body, prev: prevLine });
      prevLine = body;
    } else if (line.startsWith('-')) {
      const body = line.slice(1);
      cur.removed.push({ path: file, text: body, prev: prevLine });
      prevLine = body;
    } else if (line.startsWith(' ') || line === '') {
      prevLine = line.slice(1);
    }
  }
  return commits;
}

function stripDiffPrefix(p) {
  let s = p;
  if (s.startsWith('"') && s.endsWith('"')) s = s.slice(1, -1);
  if (s.startsWith('a/') || s.startsWith('b/')) s = s.slice(2);
  return s;
}

function weekIndexOf(dateMs, nowMs, windowWeeks) {
  const age = nowMs - dateMs;
  const slot = Math.floor(age / WEEK_MS);
  if (age < 0) return windowWeeks - 1;
  const idx = windowWeeks - 1 - slot;
  return idx < 0 ? -1 : idx;
}

function weekStartOf(nowMs, idx, windowWeeks) {
  return new Date(nowMs - (windowWeeks - idx) * WEEK_MS).toISOString().slice(0, 10);
}

export function analyzeHistory(historyText, patterns, opts, time) {
  const parsed = parsePatchStream(historyText);
  const perPattern = new Map(patterns.map((p) => [p.id, { introduced: 0, removed: 0 }]));
  const weekly = [];
  for (let i = 0; i < opts.windowWeeks; i++) {
    weekly.push({
      week_index: i,
      week_start: weekStartOf(time.nowMs, i, opts.windowWeeks),
      introduced: 0,
      removed: 0,
      net: 0,
    });
  }
  let introduced = 0;
  let removed = 0;
  let commitsRecent = 0;
  for (const commit of parsed) {
    if (commit.dateMs === null) continue;
    const idx = weekIndexOf(commit.dateMs, time.nowMs, opts.windowWeeks);
    if (idx < 0) continue;
    commitsRecent++;
    for (const item of commit.added) {
      if (!isIncluded(item.path, opts)) continue;
      for (const id of matchLine(item.path, item.text, item.prev, patterns)) {
        perPattern.get(id).introduced++;
        introduced++;
        weekly[idx].introduced++;
      }
    }
    for (const item of commit.removed) {
      if (!isIncluded(item.path, opts)) continue;
      for (const id of matchLine(item.path, item.text, item.prev, patterns)) {
        perPattern.get(id).removed++;
        removed++;
        weekly[idx].removed++;
      }
    }
  }
  for (const w of weekly) w.net = w.introduced - w.removed;
  const net = introduced - removed;
  const netPerWeek = round(net / opts.windowWeeks, 3);
  const trend = netPerWeek > TREND_BAND ? 'compounding' : netPerWeek < -TREND_BAND ? 'shrinking' : 'flat';
  return {
    window_weeks: opts.windowWeeks,
    commits_recent: commitsRecent,
    introduced,
    removed,
    net,
    net_per_week: netPerWeek,
    trend,
    weekly,
    per_pattern: Object.fromEntries(
      [...perPattern.entries()].map(([id, v]) => [
        id,
        { introduced: v.introduced, removed: v.removed, net: v.introduced - v.removed },
      ]),
    ),
  };
}

/* --------------------------------------------------------------------- util */

export function round(value, digits = 3) {
  const f = 10 ** digits;
  return Math.round((value + Number.EPSILON) * f) / f;
}

export function resolveTime(now, generatedAt) {
  let nowMs;
  let evaluatedOn;
  let generatedAtIso;
  if (now !== null && now !== undefined && String(now).trim() !== '') {
    nowMs = Date.parse(String(now));
    if (!Number.isFinite(nowMs)) throw new InputError(`--now is not a valid ISO timestamp: ${now}`);
    generatedAtIso = generatedAt || new Date(nowMs).toISOString();
    evaluatedOn = new Date(nowMs).toISOString().slice(0, 10);
  } else {
    nowMs = Date.now();
    generatedAtIso = generatedAt || new Date(nowMs).toISOString();
    evaluatedOn = new Date(nowMs).toISOString().slice(0, 10);
  }
  return { nowMs, evaluatedOn, generatedAt: generatedAtIso };
}

function addDays(isoDate, days) {
  const ms = Date.parse(`${isoDate}T00:00:00Z`) + days * 24 * 60 * 60 * 1000;
  return new Date(ms).toISOString().slice(0, 10);
}

/* ------------------------------------------------------------------- census */

export function buildCensus(input = {}) {
  const opts = normalizeOptions(input.opts || {});
  const time = resolveTime(input.now, input.generatedAt);
  const patterns = compilePatterns(mergeRules(BUILTIN_PATTERNS, input.rules === undefined ? null : input.rules));
  const files = input.files && typeof input.files === 'object' ? input.files : {};
  const guards = detectGuards(files, patterns);
  const sourceFiles = listSourceFiles(files, opts);

  const instances = [];
  const exceptions = [];
  for (const path of sourceFiles) {
    const scanned = scanFile(path, files[path], patterns);
    instances.push(...scanned.instances);
    exceptions.push(...scanned.exceptions);
  }
  instances.sort((a, b) => a.path.localeCompare(b.path) || a.line - b.line || a.pattern.localeCompare(b.pattern));
  exceptions.sort((a, b) => a.path.localeCompare(b.path) || a.line - b.line || a.pattern.localeCompare(b.pattern));
  for (const ex of exceptions) ex.expired = ex.until < time.evaluatedOn;

  const history = analyzeHistory(input.history || '', patterns, opts, time);

  const stats = new Map();
  for (const p of patterns) {
    stats.set(p.id, { instances: 0, files: new Set(), exceptions: 0, expired: 0, pattern: p });
  }
  for (const inst of instances) {
    const s = stats.get(inst.pattern);
    if (!s) continue;
    s.instances++;
    s.files.add(inst.path);
  }
  for (const ex of exceptions) {
    const s = stats.get(ex.pattern);
    if (!s) continue;
    s.exceptions++;
    if (ex.expired) s.expired++;
  }

  const patternDocs = [];
  for (const p of patterns) {
    const s = stats.get(p.id);
    const guard = guards[p.id] || { refs: [], details: [], rejected: [], guarded: false };
    const guarded = guard.refs.length > 0;
    const hist = history.per_pattern[p.id] || { introduced: 0, removed: 0, net: 0 };
    const teaching = !guarded && s.instances >= opts.teachInstances && s.files.size >= opts.teachFiles;
    patternDocs.push({
      id: p.id,
      title: p.title,
      instances: s.instances,
      files: s.files.size,
      exceptions: s.exceptions,
      expired_exceptions: s.expired,
      guarded,
      guard_refs: guard.refs,
      guard_ref_details: guard.details,
      rejected_guards: guard.rejected,
      teaching,
      introduced_recent: hist.introduced,
      removed_recent: hist.removed,
      net_new_per_week: round((hist.introduced - hist.removed) / opts.windowWeeks, 3),
      alternative: p.alternative || '',
      remediation: p.remediation || '',
      eslint_selector: p.eslint_selector || null,
      globs: p.globs || [],
      in_comment: !!p.in_comment,
      _files: [...s.files].sort(),
    });
  }
  patternDocs.sort((a, b) => b.instances - a.instances || a.id.localeCompare(b.id));

  const dirIndex = new Map();
  for (const inst of instances) {
    const dir = dirname(inst.path);
    if (!dirIndex.has(dir)) {
      dirIndex.set(dir, { path: dir, instances: 0, patterns: new Map(), expired_exceptions: 0 });
    }
    const d = dirIndex.get(dir);
    d.instances++;
    d.patterns.set(inst.pattern, (d.patterns.get(inst.pattern) || 0) + 1);
  }
  for (const ex of exceptions) {
    if (!ex.expired) continue;
    const dir = dirname(ex.path);
    if (!dirIndex.has(dir)) {
      dirIndex.set(dir, { path: dir, instances: 0, patterns: new Map(), expired_exceptions: 0 });
    }
    dirIndex.get(dir).expired_exceptions++;
  }
  const teachingIds = new Set(patternDocs.filter((p) => p.teaching).map((p) => p.id));
  const directories = [...dirIndex.values()]
    .map((d) => ({
      path: d.path,
      instances: d.instances,
      patterns: [...d.patterns.entries()]
        .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
        .map(([id]) => id),
      teaching_patterns: [...d.patterns.keys()].filter((id) => teachingIds.has(id)).sort(),
      expired_exceptions: d.expired_exceptions,
    }))
    .sort((a, b) => b.instances - a.instances || a.path.localeCompare(b.path));

  const unguardedFiles = new Set();
  for (const inst of instances) {
    const p = patternDocs.find((x) => x.id === inst.pattern);
    if (p && !p.guarded) unguardedFiles.add(inst.path);
  }
  const teachingPatterns = patternDocs.filter((p) => p.teaching);

  // strip internal helper field from the emitted document
  const patternsOut = patternDocs.map(({ _files, ...rest }) => rest);

  const doc = {
    schema: SCHEMAS.census,
    generated_at: time.generatedAt,
    evaluated_on: time.evaluatedOn,
    repo: input.repo || '.',
    options: {
      teach_instances: opts.teachInstances,
      teach_files: opts.teachFiles,
      window_weeks: opts.windowWeeks,
      include_extensions: opts.includeExtensions,
    },
    patterns: patternsOut,
    directories,
    compounding: {
      window_weeks: history.window_weeks,
      commits_recent: history.commits_recent,
      introduced: history.introduced,
      removed: history.removed,
      net: history.net,
      net_per_week: history.net_per_week,
      trend: history.trend,
      weekly: history.weekly,
    },
    totals: {
      files_scanned: sourceFiles.length,
      instances: instances.length,
      exceptions: exceptions.length,
      expired_exceptions: exceptions.filter((e) => e.expired).length,
      teaching_patterns: teachingPatterns.length,
      teaching_instances: teachingPatterns.reduce((n, p) => n + p.instances, 0),
      unguarded_files: unguardedFiles.size,
      guarded_patterns: patternDocs.filter((p) => p.guarded).length,
    },
    teaching_ids: teachingPatterns.map((p) => p.id),
    instances,
    exceptions,
  };
  // internal lineage map for buildGate: non-enumerable so it never reaches --json output
  Object.defineProperty(doc, '_filesByPattern', {
    value: Object.fromEntries(patternDocs.map((p) => [p.id, p._files])),
    enumerable: false,
  });
  return doc;
}

/* --------------------------------------------------------------------- gate */

export function parseUnifiedDiff(text) {
  const files = [];
  let cur = null;
  let hunk = null;
  let newLine = 0;
  let prevText = null;
  for (const line of String(text === undefined || text === null ? '' : text).split(/\r?\n/)) {
    if (line.startsWith('diff --git ')) {
      cur = { path: null, oldPath: null, hunks: [] };
      files.push(cur);
      hunk = null;
      prevText = null;
      continue;
    }
    if (line.startsWith('--- ')) {
      if (!cur) {
        cur = { path: null, oldPath: null, hunks: [] };
        files.push(cur);
      }
      const p = line.slice(4).trim();
      if (p !== '/dev/null') cur.oldPath = stripDiffPrefix(p);
      continue;
    }
    if (line.startsWith('+++ ')) {
      if (!cur) {
        cur = { path: null, oldPath: null, hunks: [] };
        files.push(cur);
      }
      const p = line.slice(4).trim();
      if (p !== '/dev/null') cur.path = stripDiffPrefix(p);
      continue;
    }
    if (line.startsWith('@@')) {
      const m = /^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/.exec(line);
      if (!cur) {
        cur = { path: null, oldPath: null, hunks: [] };
        files.push(cur);
      }
      newLine = m ? Number(m[3]) : 1;
      hunk = { old_start: m ? Number(m[1]) : 0, new_start: newLine, lines: [] };
      cur.hunks.push(hunk);
      prevText = null;
      continue;
    }
    if (!hunk) continue;
    if (line === '') {
      hunk = null;
      prevText = null;
      continue;
    }
    const marker = line[0];
    const body = line.slice(1);
    if (marker === '+') {
      hunk.lines.push({ type: '+', text: body, new_line: newLine, prev: prevText });
      newLine++;
      prevText = body;
    } else if (marker === '-') {
      hunk.lines.push({ type: '-', text: body, new_line: null, prev: prevText });
      prevText = body;
    } else if (marker === ' ') {
      hunk.lines.push({ type: ' ', text: body, new_line: newLine, prev: prevText });
      newLine++;
      prevText = body;
    } else if (marker === '\\') {
      /* "\ No newline at end of file" */
    } else {
      hunk = null;
      prevText = null;
    }
  }
  return {
    files: files
      .map((f) => ({ path: f.path || f.oldPath || '', hunks: f.hunks }))
      .filter((f) => f.path && f.hunks.length > 0),
  };
}

const SEVERITY_RANK = { quarantine: 2, warn: 1, info: 0 };

export function severityLabel(rank) {
  return ['info', 'warn', 'quarantine'][rank] ?? 'info';
}

function codifyRecord(pattern, finding, exemplarFiles, evaluatedOn) {
  return {
    schema: 'xq.codify-check.v1',
    handoff_to: '#12 correction-to-check',
    created_on: evaluatedOn,
    pattern: pattern.id,
    title: pattern.title,
    regex: pattern.regex,
    in_comment: !!pattern.in_comment,
    globs: pattern.globs || [],
    eslint_selector: pattern.eslint_selector || null,
    guard_rule_names: pattern.guard_rule_names || [],
    guard_test_regex: pattern.guard_test_regex || null,
    sample: { path: finding.path, line: finding.line, text: finding.text },
    existing_exemplars: exemplarFiles,
    exit_criteria:
      'a guard (lint config rule, guard test with an assertion, or CI grep step) blocks this pattern and census reports teaching=false',
  };
}

export function buildGate(input = {}) {
  const opts = normalizeOptions(input.opts || {});
  const time = resolveTime(input.now, input.generatedAt);
  const rules = input.rules === undefined ? null : input.rules;
  const files = input.files && typeof input.files === 'object' ? input.files : {};
  const failOn = Object.prototype.hasOwnProperty.call(input, 'failOn') && input.failOn ? String(input.failOn) : opts.failOn;

  const corpus = buildCensus({ files, history: '', rules, repo: input.repo || '.', now: input.now, generatedAt: time.generatedAt, opts: input.opts || {} });
  const corpusFiles = corpus._filesByPattern || {};
  const compiled = compilePatterns(mergeRules(BUILTIN_PATTERNS, rules));
  const byId = new Map(corpus.patterns.map((p) => [p.id, p]));

  const parsed = parseUnifiedDiff(input.diff || '');
  const findings = [];
  for (const file of parsed.files) {
    if (!isIncluded(file.path, opts)) continue;
    for (const hunk of file.hunks) {
      for (const ln of hunk.lines) {
        if (ln.type !== '+') continue;
        for (const id of matchLine(file.path, ln.text, ln.prev, compiled)) {
          const p = byId.get(id);
          if (!p) continue;
          const severity = p.teaching ? 'quarantine' : p.guarded ? 'info' : 'warn';
          findings.push({
            pattern: id,
            path: file.path,
            line: ln.new_line,
            text: clip(ln.text),
            severity,
            guard_refs: p.guard_refs,
          });
        }
      }
    }
  }
  findings.sort(
    (a, b) =>
      a.path.localeCompare(b.path) ||
      (a.line ?? 0) - (b.line ?? 0) ||
      SEVERITY_RANK[b.severity] - SEVERITY_RANK[a.severity] ||
      a.pattern.localeCompare(b.pattern),
  );

  const counts = { quarantine: 0, warn: 0, info: 0, total: findings.length };
  for (const f of findings) counts[f.severity]++;

  const verdict = counts.quarantine > 0 ? 'quarantine' : findings.length > 0 ? 'warn' : 'pass';
  let exitCode = 0;
  if (failOn === 'quarantine' && counts.quarantine > 0) exitCode = 1;
  if (failOn === 'warn' && findings.length > 0) exitCode = 1;
  if (failOn === 'never') exitCode = 0;

  const findingPatterns = [...new Set(findings.map((f) => f.pattern))].sort((a, b) => {
    const ra = SEVERITY_RANK[findings.find((f) => f.pattern === a).severity];
    const rb = SEVERITY_RANK[findings.find((f) => f.pattern === b).severity];
    return rb - ra || a.localeCompare(b);
  });

  const copiedFrom = findingPatterns.map((id) => {
    const list = (corpusFiles[id] || []).slice().sort();
    return {
      pattern: id,
      count: list.length,
      files: list.slice(0, 12),
      sample_path: list.length ? list[0] : null,
    };
  });

  const until = addDays(time.evaluatedOn, 14);
  const remedies = [];
  for (const id of findingPatterns) {
    const patternDef = compiled.find((p) => p.id === id);
    const doc = byId.get(id);
    const first = findings.find((f) => f.pattern === id);
    if (!patternDef || !doc) continue;
    if (doc.teaching) {
      remedies.push({
        pattern: id,
        kind: 'codify-check',
        detail: 'Hand off a codify-check record to #12 so the class becomes machine-caught and stops being taught.',
        snippet: JSON.stringify(codifyRecord(patternDef, first, corpusFiles[id] || [], time.evaluatedOn), null, 2),
      });
    }
    remedies.push({
      pattern: id,
      kind: 'use-alternative',
      detail: doc.alternative,
      snippet: patternDef.alternative_example || doc.alternative,
    });
    remedies.push({
      pattern: id,
      kind: 'scoped-exception',
      detail: `Time-box the copy; the expiry forces a fresh decision on ${until}.`,
      snippet: `xq-allow: ${id} until=${until} reason="<why this one copy is safe>"`,
    });
  }

  return {
    schema: SCHEMAS.gate,
    generated_at: time.generatedAt,
    evaluated_on: time.evaluatedOn,
    repo: input.repo || '.',
    diff: input.diffPath || '<diff>',
    fail_on: failOn,
    verdict,
    counts,
    exit_code: exitCode,
    new_instances: findings,
    copied_from: copiedFrom,
    remedies,
  };
}

/* ------------------------------------------------------------------ overlay */

export function extractDiagramNodeIds(diagram) {
  if (!diagram || typeof diagram !== 'object') return [];
  const ids = new Set();
  const add = (v) => {
    if (typeof v === 'string' && v.trim()) ids.add(v.trim());
    else if (typeof v === 'number') ids.add(String(v));
  };
  const fromNode = (n) => {
    if (!n) return;
    if (typeof n === 'string' || typeof n === 'number') return add(n);
    if (typeof n !== 'object') return;
    for (const key of ['id', 'header', 'key', 'label', 'entity']) add(n[key]);
    if (n.source && typeof n.source === 'object') add(n.source.id);
  };
  const nodes = diagram.nodes;
  if (Array.isArray(nodes)) nodes.forEach(fromNode);
  else if (nodes && typeof nodes === 'object') {
    for (const [key, value] of Object.entries(nodes)) {
      add(key);
      fromNode(value);
    }
  }
  for (const alias of ['entities', 'boxes', 'items']) {
    if (Array.isArray(diagram[alias])) diagram[alias].forEach(fromNode);
  }
  return [...ids];
}

export function buildOverlay(input = {}) {
  const censusDoc = input.census;
  if (!censusDoc || censusDoc.schema !== SCHEMAS.census) {
    throw new InputError('overlay needs a census document (xq.census.v1) — run `census --out census.json` first');
  }
  const time = resolveTime(input.now, input.generatedAt);
  const capturedAt = time.generatedAt;
  const gateDoc = input.gate || null;
  if (gateDoc && gateDoc.schema !== SCHEMAS.gate) {
    throw new InputError('--gate must point to a gate document (xq.gate.v1)');
  }

  const teaching = censusDoc.patterns.filter((p) => p.teaching);
  const compounding = censusDoc.compounding || { net_per_week: 0, trend: 'flat', introduced: 0, removed: 0, window_weeks: 12 };
  const teachingIds = teaching.map((p) => p.id);
  const overlays = [
    {
      target: 'C20',
      badge: teaching.length > 0 ? 'alert' : 'clear',
      label: 'Workarounds the corpus currently teaches',
      value: teaching.length,
      unit: 'unguarded teaching patterns',
      detail: teachingIds.length ? teachingIds.join(', ') : 'no pattern crosses the teaching threshold',
      source: 'census',
      captured_at: capturedAt,
    },
    {
      target: 'C21',
      badge: (censusDoc.totals?.unguarded_files || 0) > 0 ? 'alert' : 'clear',
      label: 'Imitation surface an agent can read and copy',
      value: censusDoc.totals?.unguarded_files || 0,
      unit: 'files carrying teaching exemplars',
      detail: `${censusDoc.totals?.files_scanned || 0} files scanned · ${censusDoc.totals?.instances || 0} exemplar instances`,
      source: 'census',
      captured_at: capturedAt,
    },
    {
      target: 'E10',
      badge: compounding.trend === 'compounding' ? 'alert' : compounding.trend === 'flat' ? 'watch' : 'clear',
      label: 'Net exemplar compounding per week',
      value: compounding.net_per_week,
      unit: 'net exemplars/week',
      detail: `${compounding.introduced} added / ${compounding.removed} removed over ${compounding.window_weeks} weeks · trend ${compounding.trend}`,
      source: 'census.compounding',
      captured_at: capturedAt,
    },
  ];
  if (gateDoc) {
    const quarantined = gateDoc.counts?.quarantine || 0;
    overlays.push({
      target: 'E11',
      badge: quarantined > 0 ? 'alert' : gateDoc.verdict === 'warn' ? 'watch' : 'clear',
      label: 'Copies caught before review',
      value: quarantined,
      unit: 'quarantined copies',
      detail: `${quarantined} quarantined copies · ${gateDoc.counts?.warn || 0} advisory · ${gateDoc.counts?.info || 0} informational in ${gateDoc.diff} · verdict ${gateDoc.verdict}`,
      source: 'gate',
      captured_at: capturedAt,
    });
  }

  let nodesFound = null;
  let nodesMissing = [];
  let kept = overlays;
  if (input.diagram !== undefined && input.diagram !== null) {
    const ids = new Set(extractDiagramNodeIds(input.diagram));
    nodesFound = CRT_TARGETS.filter((t) => ids.has(t));
    nodesMissing = CRT_TARGETS.filter((t) => !ids.has(t));
    kept = overlays.filter((o) => ids.has(o.target));
  }

  return {
    schema: SCHEMAS.overlay,
    generated_at: time.generatedAt,
    evaluated_on: time.evaluatedOn,
    overlays: kept,
    crt_nodes_found: nodesFound === null ? [] : nodesFound,
    crt_nodes_missing: nodesMissing,
    diagram_validated: nodesFound !== null,
  };
}

/* ---------------------------------------------------------------- emit-check */

export function buildEmitCheck(censusDoc) {
  if (!censusDoc || censusDoc.schema !== SCHEMAS.census) {
    throw new InputError('emit-check needs a census document (xq.census.v1)');
  }
  const teaching = censusDoc.patterns.filter((p) => p.teaching);
  const selectors = teaching.map((p) => p.eslint_selector).filter(Boolean);
  return {
    version: 1,
    schema: SCHEMAS.check,
    evaluated_on: censusDoc.evaluated_on,
    ci_step:
      'node tools/exemplar-quarantine/cli.mjs gate --repo . --diff "$PR_DIFF" --fail-on quarantine',
    eslint_no_restricted_syntax: {
      'no-restricted-syntax': ['error', ...selectors],
    },
    manifest: {
      quarantined: teaching.map((p) => p.id),
      guards: censusDoc.patterns
        .filter((p) => p.guarded)
        .map((p) => ({ pattern: p.id, guard_refs: p.guard_refs })),
      exceptions: (censusDoc.exceptions || []).map((ex) => ({
        pattern: ex.pattern,
        path: ex.path,
        line: ex.line,
        until: ex.until,
        expired: !!ex.expired,
      })),
      expired_exceptions: censusDoc.totals?.expired_exceptions || 0,
    },
  };
}

/* ------------------------------------------------------------------ render */

function pad(value, width) {
  return String(value).padEnd(width, ' ');
}

function padStart(value, width) {
  return String(value).padStart(width, ' ');
}

export function renderCensusHuman(doc) {
  const lines = [];
  lines.push('Exemplar Quarantine Radar — corpus census (CRT C20 → E10 → E11)');
  lines.push(`repo ${doc.repo} · evaluated_on ${doc.evaluated_on}`);
  const t = doc.totals;
  lines.push(
    `${t.files_scanned} files scanned · ${t.instances} exemplar instances · ${doc.patterns.length} patterns · ${t.teaching_patterns} teaching · ${t.exceptions} exception(s) (${t.expired_exceptions} expired)`,
  );
  lines.push('');
  const teaching = doc.patterns.filter((p) => p.teaching);
  lines.push('TEACHING EXEMPLARS (unguarded, imitated by agents today)');
  if (!teaching.length) lines.push('  none — nothing crosses the teaching threshold');
  else {
    lines.push(`  ${pad('pattern', 24)}${padStart('inst', 5)}${padStart('files', 6)}${padStart('net/wk', 8)}  alternative`);
    for (const p of teaching) {
      lines.push(
        `  ${pad(p.id, 24)}${padStart(p.instances, 5)}${padStart(p.files, 6)}${padStart(fmtSigned(p.net_new_per_week), 8)}  ${p.alternative}`,
      );
    }
  }
  lines.push('');
  const guarded = doc.patterns.filter((p) => p.guarded);
  lines.push('GUARDED (a machine check already catches these)');
  if (!guarded.length) lines.push('  none');
  else {
    for (const p of guarded) {
      const refs = p.guard_refs.length ? p.guard_refs.join(', ') : '—';
      lines.push(`  ${pad(p.id, 24)}${padStart(p.instances, 3)} inst · guards: ${refs}`);
    }
  }
  const rejected = doc.patterns.flatMap((p) => (p.rejected_guards || []).map((r) => ({ ...r, pattern: p.id })));
  if (rejected.length) {
    lines.push('');
    lines.push('REJECTED GUARD CANDIDATES (a mention is not a guard)');
    for (const r of rejected) lines.push(`  ${pad(r.pattern, 24)}${r.path} — ${r.reason}`);
  }
  lines.push('');
  const c = doc.compounding;
  const arrow = c.trend === 'compounding' ? '▲' : c.trend === 'shrinking' ? '▼' : '▬';
  lines.push(
    `COMPOUNDING (last ${c.window_weeks} weeks): +${c.introduced} added / -${c.removed} removed = ${fmtSigned(c.net)} net (${fmtSigned(c.net_per_week)}/wk) ${arrow} ${c.trend}`,
  );
  lines.push(
    `CRT OVERLAY PREVIEW: C20=${teaching.length} teaching patterns · C21=${t.unguarded_files} files carrying them · E10=${fmtSigned(c.net_per_week)} net exemplars/week (${c.trend})`,
  );
  if (t.expired_exceptions > 0) {
    const ex = doc.exceptions.filter((e) => e.expired);
    lines.push('');
    lines.push(`DECAY CLOCK: ${ex.length} expired exception(s) force a fresh decision`);
    for (const e of ex) lines.push(`  ${e.pattern} at ${e.path}:${e.line} — expired ${e.until} (${e.reason || 'no reason recorded'})`);
  }
  return lines.join('\n');
}

export function renderGateHuman(doc) {
  const lines = [];
  lines.push('Exemplar Quarantine Radar — diff gate');
  lines.push(`diff ${doc.diff} · repo ${doc.repo} · fail_on ${doc.fail_on}`);
  const banner = doc.verdict.toUpperCase();
  lines.push(
    `VERDICT: ${banner} (${doc.counts.quarantine} quarantined · ${doc.counts.warn} advisory · ${doc.counts.info} informational)`,
  );
  lines.push('');
  if (!doc.new_instances.length) {
    lines.push('no copied exemplars in the added lines — the change enters review with a clean corpus surface');
  } else {
    lines.push('ADDED-LINE FINDINGS (only + lines inside hunks are evaluated)');
    for (const f of doc.new_instances) {
      const copied = doc.copied_from.find((c) => c.pattern === f.pattern);
      const origin = copied && copied.count ? `copied from ${copied.count} file(s), e.g. ${copied.sample_path}` : 'no existing exemplar in the repo';
      lines.push(`  ${f.path}:${f.line}  [${f.severity}] ${f.pattern}  ${f.text}`);
      lines.push(`      ${origin}`);
      if (f.guard_refs && f.guard_refs.length) lines.push(`      guarded by ${f.guard_refs.join(', ')}`);
    }
  }
  if (doc.remedies.length) {
    lines.push('');
    lines.push('REMEDIES (three exits: codify the check, adopt the alternative, or time-box an exception)');
    for (const r of doc.remedies) {
      lines.push(`  [${r.kind}] ${r.pattern} — ${r.detail}`);
    }
  }
  lines.push('');
  lines.push(`exit ${doc.exit_code}`);
  return lines.join('\n');
}

export function renderOverlayHuman(doc) {
  const lines = [];
  lines.push('Exemplar Quarantine Radar — CRT overlay sidecar (xq.overlay.v1)');
  lines.push(`evaluated_on ${doc.evaluated_on}`);
  for (const o of doc.overlays) {
    lines.push(`  ${pad(o.target, 4)} [${pad(o.badge, 5)}] ${padStart(o.value, 6)} ${pad(o.unit, 34)} ${o.label}`);
    lines.push(`       ${o.detail}`);
  }
  lines.push(
    doc.diagram_validated
      ? `diagram nodes found: ${doc.crt_nodes_found.join(', ') || 'none'} · missing: ${doc.crt_nodes_missing.join(', ') || 'none'}`
      : 'diagram not validated (no --diagram supplied) · the diagram file is never mutated by this tool',
  );
  return lines.join('\n');
}

function fmtSigned(n) {
  const v = Number(n);
  if (!Number.isFinite(v)) return '0';
  return (v > 0 ? '+' : v < 0 ? '-' : '') + (v === 0 ? '0' : String(Math.abs(v)));
}
