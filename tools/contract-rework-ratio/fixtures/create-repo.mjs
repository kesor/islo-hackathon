// Create a disposable six-release repository for integration tests.
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
const dir=process.argv[2]; if(!dir) throw Error('Pass an empty destination directory');
mkdirSync(dir,{recursive:true});
const git=(...args)=>execFileSync('git',['-C',dir,...args],{stdio:'ignore'});
git('init','-q'); git('config','user.email','fixture@example.invalid'); git('config','user.name','Fixture');
const releases=[
  {js:'export const alpha = 1;', json:'{"color":"red"}', help:'  --quiet  suppress output', notes:'### Added\n- alpha, color and --quiet'},
  {js:'export const alpha = 1;\nexport const beta = 1;', json:'{"color":"red"}', help:'  --quiet  suppress output', notes:'### Added\n- beta'},
  {js:'export const alpha = 2;\nexport const beta = 1;', json:'{"color":"red"}', help:'  --quiet  suppress output', notes:'### Changed\n- alpha'},
  {js:'export const alpha = 3;\nexport const beta = 1;\nexport const gamma = 1;', json:'{"color":"red"}', help:'  --quiet  suppress output', notes:'### Changed\n- alpha\n### Added\n- gamma'},
  {js:'export const alpha = 3;\nexport const beta = 2;\nexport const gamma = 1;', json:'{"color":"red"}', help:'  --quiet  suppress output', notes:'### Fixed\n- beta'},
  {js:'export const alpha = 3;\nexport const beta = 2;\nexport const delta = 1;', json:'{"color":"red"}', help:'  --quiet  suppress output', notes:'### Removed\n- gamma\n### Added\n- delta'}
];
let log='# Changelog\n';
for(let i=0;i<releases.length;i++) { const r=releases[i]; writeFileSync(`${dir}/api.js`,r.js+'\n'); writeFileSync(`${dir}/config.json`,r.json+'\n'); writeFileSync(`${dir}/help.txt`,r.help+'\n'); log=log.replace('# Changelog\n',`# Changelog\n\n## [v${i+1}]\n${r.notes}\n`); writeFileSync(`${dir}/CHANGELOG.md`,log); git('add','.'); git('commit','-qm',`release ${i+1}`); git('tag',`v${i+1}`); }
