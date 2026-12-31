import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
export function readGit(repo, requestsFile, windowEnd) {
  const git = (...args) => execFileSync('git', ['-C', repo, ...args], {encoding:'utf8', maxBuffer:64*1024*1024});
  const raw = git('log','HEAD','--format=%H%x00%cI%x00%s%x00%b%x00');
  const fields = raw.split('\0'), changes=[];
  for (let i=0;i+3<fields.length;i+=4) {
    const sha=fields[i].trim(); if (sha) changes.push({sha, merged_at:fields[i+1], subject:fields[i+2], body:fields[i+3]});
  }
  const head = new Set(changes.map(c=>c.sha));
  const releases = [];
  for (const name of git('tag','--list').split('\n').filter(Boolean)) {
    let sha;
    try { sha=git('rev-parse', `${name}^{commit}`).trim(); } catch { continue; }
    if (!head.has(sha)) continue;
    const tagger = git('for-each-ref', `refs/tags/${name}`, '--format=%(taggerdate:iso-strict)').trim();
    const released_at = tagger || git('show','-s','--format=%cI',sha).trim();
    releases.push({name, released_at, shas:git('rev-list',sha).trim().split('\n').filter(Boolean)});
  }
  let requests = requestsFile ? JSON.parse(readFileSync(requestsFile,'utf8')) : [];
  if (!Array.isArray(requests)) requests=requests.requests;
  return {window_end:windowEnd || new Date().toISOString(), changes, releases, requests};
}
