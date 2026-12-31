import {execFileSync} from 'node:child_process';
export function readRepo(repo) {
 const git=(...args)=>execFileSync('git',['-C',repo,...args],{encoding:'utf8',maxBuffer:100*1024*1024,stdio:['ignore','pipe','pipe']});
 const revs=git('rev-list','--first-parent','--reverse','HEAD').trim().split('\n').filter(Boolean), commits=[], changelogs=[], bySha=new Map();
 for(const sha of revs) {
  const [at,subject,...body]=git('show','-s','--format=%cI%n%s%n%b',sha).trimEnd().split('\n');
  const parent=git('rev-list','--parents','-n','1',sha).trim().split(' ')[1];
  const stat=git('show','--format=','--numstat','--first-parent','--no-renames',sha);
  const paths=stat.split('\n').filter(Boolean).map(l=>{const [a,d,...p]=l.split('\t'); return {path:p.join('\t'),added:Number(a)||0,deleted:Number(d)||0};});
  const c={sha,mergedAt:at,subject,trailers:body.join('\n'),paths,removedOrigins:[]}; commits.push(c); bySha.set(sha,c);
  for(const p of paths) if(/(^|\/)(change.?log|release.?notes?)(\.|\/|$)/i.test(p.path)) {const dir=p.path.includes('/')?p.path.split('/')[0]:''; changelogs.push({path:dir?dir+'/':p.path,sha,at});}
  if(!parent || !(/^(revert|fix|hotfix|regress)/i.test(subject)||/^Reverts\s*:/im.test(c.trailers))) continue;
  const diff=git('diff','--no-ext-diff','--no-renames','--unified=0',parent,sha,'--'); let path='', old=0;
  for(const line of diff.split('\n')) {
   if(line.startsWith('--- a/')) path=line.slice(6);
   else if(line.startsWith('@@')) {const m=/^@@ -(\d+)(?:,\d+)? \+/.exec(line); if(m) old=+m[1];}
   else if(line.startsWith('-')&&!line.startsWith('---')) {
    try {const blame=git('blame','-w','--porcelain','-L',`${old},${old}`,parent,'--',path); const originSha=blame.split(' ')[0].replace(/^\^/,''); let merge=bySha.get(originSha);
     if(!merge) {for(const candidate of commits) {try {git('merge-base','--is-ancestor',originSha,candidate.sha); merge=candidate; break;} catch {}}}
     if(merge) c.removedOrigins.push({path,originSha,originMergeSha:merge.sha,originAt:merge.mergedAt});
    } catch {} old++;
   } else if(line.startsWith(' ')) old++;
  }
 }
 return {commits,changelogs};
}
