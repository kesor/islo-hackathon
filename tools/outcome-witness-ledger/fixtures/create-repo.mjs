import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
export function makeFixture(dir) {
 const git=(...a)=>execFileSync('git',['-C',dir,...a],{stdio:'ignore'});
 git('init','-q'); git('config','user.name','Fixture'); git('config','user.email','fixture@example.invalid');
 const commit=(message,date)=>{writeFileSync(join(dir,'work.txt'),message); execFileSync('git',['-C',dir,'add','.']); execFileSync('git',['-C',dir,'commit','-qm',message],{env:{...process.env,GIT_AUTHOR_DATE:date+'T12:00:00Z',GIT_COMMITTER_DATE:date+'T12:00:00Z'}});};
 writeFileSync(join(dir,'CHANGELOG.md'),'# Changelog\n\n## v3\n### Features\n- Delivered again (#1)\n- Feature six (#6)\n\n## v2\n### Features\n- Feature four (#4)\n- Feature five (#5)\n### Fixes\n- Fix feature one (#1)\n\n## v1\n### Features\n- Feature one (#1)\n- Feature two (#2)\n- Feature three (#3)\n');
 commit('feat: feature one (#1)','2024-01-01'); commit('feat: feature two (#2)','2024-01-02'); commit('feat: feature three (#3)','2024-01-03'); git('tag','v1');
 commit('fix: feature one (#1)','2024-02-01'); commit('feat: feature four (#4)','2024-02-02'); commit('feat: feature five (#5)','2024-02-03'); git('tag','v2');
 commit('revert: feature two (#2)','2024-03-01'); commit('feat: feature six (#6)','2024-03-02'); git('tag','v3');
}
