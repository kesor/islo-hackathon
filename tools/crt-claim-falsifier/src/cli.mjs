import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const base = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const metrics = ['rework_rate', 'mean_rework_rounds', 'correction_rate', 'check_coverage', 'manual_resolve_rate', 'head_drift_rate'];
const fail = message => { throw new Error(message); };
const string = x => typeof x === 'string' && x.length > 0;
const date = x => string(x) && !Number.isNaN(Date.parse(x));
const labels = x => Array.isArray(x) && x.every(string);
function validate(merges, checks, claims) {
  if (![merges, checks, claims].every(Array.isArray)) fail('inputs must be arrays');
  for (const m of merges) if (!m || !string(m.id) || !date(m.mergedAt) || !['low','standard','high'].includes(m.riskTier) || !['agent','human'].includes(m.originClass) || !Number.isInteger(m.reworkRounds) || m.reworkRounds < 0 || !labels(m.correctionKinds) || typeof m.postApprovalManualResolve !== 'boolean' || !string(m.approvedHeadSha) || !string(m.mergedHeadSha)) fail('invalid merge');
  for (const c of checks) if (!c || !string(c.id) || !date(c.mergedAt) || !labels(c.matchesCorrectionKinds)) fail('invalid check');
  const keys = new Set();
  for (const c of claims) {
    if (!c || !/^([A-Z][A-Z0-9]{0,15})$/.test(c.crtKey) || !string(c.text) || !metrics.includes(c.metric) || !['above','below'].includes(c.direction) || !Number.isFinite(c.threshold) || c.threshold < 0 || !Number.isInteger(c.minSamplePerSide) || c.minSamplePerSide < 1 || !string(c.falseIf) || keys.has(c.crtKey)) fail('invalid claim');
    keys.add(c.crtKey);
  }
}
function value(m, metric, checks) {
  switch(metric) {
    case 'rework_rate': return Number(m.reworkRounds > 0);
    case 'mean_rework_rounds': return m.reworkRounds;
    case 'correction_rate': return Number(m.correctionKinds.length > 0);
    case 'manual_resolve_rate': return Number(m.postApprovalManualResolve);
    case 'head_drift_rate': return Number(m.approvedHeadSha !== m.mergedHeadSha);
    case 'check_coverage': return Number(m.correctionKinds.some(k => checks.some(c => Date.parse(c.mergedAt) <= Date.parse(m.mergedAt) && c.matchesCorrectionKinds.includes(k))));
  }
}
export function evaluate(merges, checks, claims, generatedFrom) {
  validate(merges, checks, claims);
  const cohorts = Object.fromEntries(['low','standard','high'].map(t => [t, {agent: merges.filter(m => m.riskTier === t && m.originClass === 'agent').length, human: merges.filter(m => m.riskTier === t && m.originClass === 'human').length}]));
  const claimVerdicts = claims.map(c => {
    const a = merges.filter(m => m.originClass === 'agent'), h = merges.filter(m => m.originClass === 'human');
    const mean = items => items.reduce((sum, m) => sum + value(m, c.metric, checks), 0) / items.length;
    const sufficient = a.length >= c.minSamplePerSide && h.length >= c.minSamplePerSide && (c.metric !== 'check_coverage' || checks.length > 0);
    const observed = sufficient ? mean(a) : null;
    const human = sufficient ? mean(h) : null;
    const boundary = sufficient ? human * c.threshold : null;
    const supported = sufficient && (c.direction === 'above' ? observed > boundary : observed < boundary);
    return {crtKey:c.crtKey, verdict: !sufficient ? 'insufficient_data' : supported ? 'supported' : 'contradicted', observed, threshold:c.threshold, nAgent:a.length, nHuman:h.length, nTotal:merges.length, humanObserved:human, comparisonBoundary:boundary, metric:c.metric, direction:c.direction};
  });
  const report = {schema:'crt-claim-report/1', claimVerdicts, cohorts, generatedFrom};
  const overlay = {schema:'crt-claim-overlay/1', proposals:claimVerdicts.filter(v => v.verdict !== 'insufficient_data').map(v => ({targetKey:v.crtKey, kind:'falseIf-evidence', text:`${v.crtKey}: ${v.verdict} (${v.metric})`, evidence:{verdict:v.verdict, metric:v.metric, observed:v.observed, humanObserved:v.humanObserved, threshold:v.threshold, comparisonBoundary:v.comparisonBoundary, nAgent:v.nAgent, nHuman:v.nHuman, nTotal:v.nTotal}}))};
  return {report, overlay};
}
const usage = `Usage: node cli.mjs --demo [--json] [--overlay out.json]\n       node cli.mjs --merges file --checks file --claims file [--json] [--overlay out.json]\nExit: 0 no contradictions, 1 contradiction, 2 input error.\n`;
export function main(args) {
  try {
    if (args.includes('--help')) { process.stdout.write(usage); return 0; }
    const options = {};
    for (let i=0;i<args.length;i++) {
      const key=args[i];
      if (!['--demo','--json','--merges','--checks','--claims','--overlay'].includes(key) || key in options) fail(`unknown or repeated option: ${key}`);
      if (['--demo','--json'].includes(key)) options[key]=true;
      else { if (!args[i+1] || args[i+1].startsWith('--')) fail(`missing value for ${key}`); options[key]=args[++i]; }
    }
    if (options['--demo'] && ['--merges','--checks','--claims'].some(k => options[k])) fail('--demo cannot be combined with input paths');
    const raw = {}, data = {}, hashes = {};
    for (const name of ['merges','checks','claims']) {
      const path = options['--demo'] ? resolve(base,'fixtures',`${name}.json`) : options[`--${name}`];
      if (!path) fail(`missing --${name}`);
      raw[name]=readFileSync(path); data[name]=JSON.parse(raw[name]); hashes[name]=createHash('sha256').update(raw[name]).digest('hex');
    }
    const {report,overlay}=evaluate(data.merges,data.checks,data.claims,hashes);
    if (options['--overlay']) writeFileSync(options['--overlay'], JSON.stringify(overlay,null,2)+'\n');
    if (options['--json']) process.stdout.write(JSON.stringify(report,null,2)+'\n');
    else for (const v of report.claimVerdicts) process.stdout.write(`${v.crtKey}: ${v.verdict}; agent=${v.observed ?? 'n/a'}, human=${v.humanObserved ?? 'n/a'}, boundary=${v.comparisonBoundary ?? 'n/a'}; n=${v.nAgent}/${v.nHuman}\n`);
    return report.claimVerdicts.some(v => v.verdict === 'contradicted') ? 1 : 0;
  } catch (error) { process.stderr.write(`error: ${error.message}\n`); return 2; }
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode=main(process.argv.slice(2));
