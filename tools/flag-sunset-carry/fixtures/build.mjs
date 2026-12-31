import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
export function buildFixture() {
 const repo=mkdtempSync(join(tmpdir(),'flag-carry-')); const git=(args,date)=>execFileSync('git',['-C',repo,...args],{stdio:'ignore',env:{...process.env,GIT_AUTHOR_NAME:'Fixture',GIT_AUTHOR_EMAIL:'fixture@example.invalid',GIT_COMMITTER_NAME:'Fixture',GIT_COMMITTER_EMAIL:'fixture@example.invalid',GIT_AUTHOR_DATE:date||'2026-01-01T12:00:00Z',GIT_COMMITTER_DATE:date||'2026-01-01T12:00:00Z'}});
 git(['init','-q']); mkdirSync(join(repo,'src')); const commit=(file,content,subject,date)=>{writeFileSync(join(repo,file),content);git(['add',file]);git(['commit','-qm',subject],date+'T12:00:00Z');};
 commit('src/alpha.js','FLAG(alpha) sunset:2026-02-01\n','add alpha','2026-01-01');
 commit('src/beta.js','FLAG(beta) sunset:2026-02-01\n','add beta','2026-01-02');
 commit('src/gamma.js','FLAG(gamma)\n','add gamma','2026-01-03');
 commit('src/delta.js','FLAG(delta) sunset:2027-01-15\n','add delta','2026-01-04');
 commit('src/alpha.js','// retired\n','remove alpha','2026-02-02');
 commit('src/beta.js','FLAG(beta) sunset:2026-02-01\n// fix one\n','fix beta one','2026-02-03');
 commit('src/beta.js','FLAG(beta) sunset:2026-02-01\n// fix two\n','hotfix beta two','2026-02-04');
 commit('src/unrelated.js','// unrelated\n','fix unrelated','2026-02-05');
 const config=join(repo,'config.json'); writeFileSync(config,JSON.stringify({detect:[{name:'fixture',regex:'FLAG\\(([^)]+)\\)'}],sunset_regex:'sunset:(\\d{4}-\\d{2}-\\d{2})',scan_globs:['src/**/*.js'],area_depth:1})); return {repo,config};
}
