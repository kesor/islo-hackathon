import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { parsePolicy, parseChanges, replay } from './replay.mjs';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const usage = 'Usage: node cli.mjs --changes FILE --old FILE --new FILE [--out FILE] [--html FILE] [--since ISO] [--until ISO] [--fail-on self-downgrade|auth-downgrade|none]\n       node cli.mjs --demo [--json]';
try {
  const args = process.argv.slice(2), opt = {};
  for (let i=0; i<args.length; i++) { const k=args[i]; if (['--demo','--json','--help'].includes(k)) { opt[k]=true; continue; } if (!['--changes','--old','--new','--out','--html','--since','--until','--fail-on'].includes(k) || !args[i+1] || args[i+1].startsWith('--')) throw Error(`invalid option ${k}\n${usage}`); opt[k]=args[++i]; }
  if (opt['--help']) { console.log(usage); process.exit(0); }
  if (opt['--demo']) for (const [k,v] of Object.entries({'--changes':'changes.jsonl','--old':'policy-old.json','--new':'policy-clean.json'})) opt[k] ??= resolve(root,'fixtures',v);
  for (const k of ['--changes','--old','--new']) if (!opt[k]) throw Error(`missing ${k}\n${usage}`);
  for (const k of ['--since','--until']) if (opt[k] && (!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?(?:Z|[+-]\d\d:\d\d)$/.test(opt[k]) || !Number.isFinite(Date.parse(opt[k])))) throw Error(`${k}: invalid ISO timestamp`);
  if (opt['--since'] && opt['--until'] && Date.parse(opt['--since']) > Date.parse(opt['--until'])) throw Error('--since must not be after --until');
  const mode=opt['--fail-on'] || 'none'; if (!['none','self-downgrade','auth-downgrade'].includes(mode)) throw Error('invalid --fail-on');
  const inputs = Object.fromEntries(['changes','old','new'].map(k => [k,readFileSync(opt['--'+k],'utf8')]));
  const report = replay(parseChanges(inputs.changes,opt['--changes']), parsePolicy(inputs.old,opt['--old']), parsePolicy(inputs.new,opt['--new']),inputs,opt['--since'],opt['--until']);
  const json=JSON.stringify(report,null,2)+'\n';
  if (opt['--out']) writeFileSync(opt['--out'],json);
  if (opt['--html']) { const ui=readFileSync(resolve(root,'ui/index.html'),'utf8'); writeFileSync(opt['--html'],ui.replace('<!-- EMBEDDED_REPORT -->', `<script type="application/json" id="embedded-report">${JSON.stringify(report).replace(/</g,'\\u003c')}</script>`)); }
  if (!opt['--out'] || opt['--json']) process.stdout.write(json);
  if ((mode === 'self-downgrade' && report.verdict.self_downgrade) || (mode === 'auth-downgrade' && report.verdict.auth_downgrade)) process.exitCode=2;
} catch(e) { console.error(e.message); process.exitCode=1; }
