import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
const dir = resolve(process.argv[2] ?? 'fixture-repo'); mkdirSync(dir, {recursive:true});
const env = {...process.env, GIT_AUTHOR_NAME:'Fixture', GIT_AUTHOR_EMAIL:'fixture@example.invalid', GIT_COMMITTER_NAME:'Fixture', GIT_COMMITTER_EMAIL:'fixture@example.invalid', GIT_AUTHOR_DATE:'2020-01-01T00:00:00Z', GIT_COMMITTER_DATE:'2020-01-01T00:00:00Z'};
const git = (...args) => execFileSync('git', ['-C', dir, ...args], {env, encoding:'utf8'}).trim();
git('init', '-q');
function commit(content, message) { writeFileSync(resolve(dir, 'app.txt'), content); git('add', 'app.txt'); git('commit', '-qm', message); return git('rev-parse', 'HEAD'); }
const base = commit('base\n', 'base'), one = commit('base\n  existing feature\n', 'first'), two = commit('base\n    existing   feature\n', 'reindent'), three = commit('base\n    existing   feature\ngenuine fix\n', 'fix');
const rounds = [one,two,three].map((head_sha,i) => ({round:i+1, review_requested_at:`2020-01-0${i+1}T00:00:00Z`, head_sha, change_requested_at:i<2 ? `2020-01-0${i+1}T01:00:00Z` : null, reviewer_area:'Product'}));
writeFileSync(resolve(dir,'review_events.json'), JSON.stringify({prs:[{pr_id:42,base_sha:base,customer_request_id:'REQ-1',rounds},{pr_id:43,base_sha:base,customer_request_id:null,rounds:[rounds[0]]}]},null,2)+'\n');
