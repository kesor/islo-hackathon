import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import vm from 'node:vm';
import core from './core.js';
const dir=dirname(fileURLToPath(import.meta.url));
const load=n=>JSON.parse(readFileSync(join(dir,'fixtures',n+'.json'),'utf8'));
const fixture=()=>({corrections:load('corrections'),checks:load('checks'),history:load('git-history')});
const cli=(...args)=>spawnSync(process.execPath,[join(dir,'bin/census.mjs'),...args],{encoding:'utf8'});
test('caught, renamed escape, scope and time boundaries',()=>{
 const r=core.census(fixture()); const c=r.checks[0];
 assert.equal(c.escape_ratio,.5); assert.equal(c.sample_size,2); assert.equal(c.caught[0].commit_id,'after'); assert.equal(c.escaped[0].line,'unsafeCall(account);'); assert.equal(c.out_of_scope.length,1);
 assert.equal(r.releases[1].escaped_rework_share,.25); assert.equal(r.releases[1].customer_linked_commits,1); assert.equal(r.releases[1].gate_hours,2.5);
});
test('exact recurrence is caught and has zero ratio',()=>{const d=fixture(); d.history[1].files[0].added_lines=['unsafeCall(user);']; assert.equal(core.census(d).checks[0].escape_ratio,0)});
test('tokens, regex, end of window and deduplicated release lines',()=>{const d=fixture();d.checks[0].kind='regex';d.checks[0].pattern='unsafeCall\\('; d.checks.push({...d.checks[0],id:'second',pattern:'never'}); d.history[1].merged_at='2026-04-01T00:00:00Z';const r=core.census(d);assert.equal(r.checks[0].escape_ratio,0);assert.equal(r.releases[1].escaped_lines,2);assert.deepEqual(core.shape(' f("a", 12); // ignored'),['$ID','(','$LIT',',','$LIT',')',';']);d.history[1].merged_at='2026-04-01T00:00:01Z';assert.equal(core.census(d).checks[0].escape_ratio,null)});
test('CLI returns 3 with null ratio when no in-scope sample and 2 for author record',()=>{
 const temp=mkdtempSync(join(tmpdir(),'census-'));try{const d=fixture();d.history=d.history.slice(0,1);for(const [k,v] of Object.entries(d))writeFileSync(join(temp,k),JSON.stringify(v));const args=['--corrections',join(temp,'corrections'),'--checks',join(temp,'checks'),'--history',join(temp,'history'),'--format','json'];let r=cli(...args);assert.equal(r.status,3);assert.equal(JSON.parse(r.stdout).checks[0].escape_ratio,null);d.history[0].author='someone';writeFileSync(join(temp,'history'),JSON.stringify(d.history));r=cli(...args);assert.equal(r.status,2);assert.match(r.stderr,/before/)}finally{rmSync(temp,{recursive:true,force:true})}
});
test('demo bytes deterministic and invalid options rejected',()=>{const a=cli('--demo','--json'),b=cli('--demo','--json');assert.equal(a.status,0);assert.equal(a.stdout,b.stdout);assert.equal(cli('--demo','--window-days','0').status,2)});
test('offline HTML contains matching calculation and embedded demo',()=>{
 const html=readFileSync(join(dir,'index.html'),'utf8');assert.doesNotMatch(html,/<(?:script|link)[^>]+(?:src|href)=/i);
 const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]);const nodes={};function node(){return {children:[],textContent:'',value:'90',files:[],appendChild(x){this.children.push(x)},replaceChildren(){this.children=[]},addEventListener(k,f){this[k]=f}}} const document={getElementById(id){return nodes[id]??=node()},createElement(){return node()}};const context=vm.createContext({document});scripts.forEach(s=>vm.runInContext(s,context));nodes.demo.click();assert.match(nodes.status.textContent,/complete/);assert.match(nodes.results.children[0].children[1].textContent,/50.0% \(n=2/);
});
