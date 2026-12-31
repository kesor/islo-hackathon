import {writeFileSync} from 'node:fs';
const d=n=>`2026-01-${String(n).padStart(2,'0')}T00:00:00Z`;
const ev=(n,type,extra={})=>({at:d(n),type,...extra});
const pr=(events,extra={})=>({id:1,opened_at:d(1),draft_intervals:[],customer_key:'customer',events,...extra});
const cases={
 'clean-single-round':pr([ev(2,'approved')]),
 'three-round-author-bound':pr([ev(2,'changes_requested'),ev(6,'push',{head_sha:'a'}),ev(7,'changes_requested'),ev(11,'push',{head_sha:'b'}),ev(12,'changes_requested'),ev(16,'push',{head_sha:'c'}),ev(17,'approved')]),
 'reviewer-bound':pr([ev(2,'changes_requested'),ev(3,'push',{head_sha:'a'}),ev(12,'approved')]),
 'draft-paused':pr([ev(2,'changes_requested'),ev(8,'push',{head_sha:'a'}),ev(9,'approved')],{draft_intervals:[{start:d(3),end:d(7)}]}),
 'bot-only-reviews':pr([ev(2,'changes_requested',{login:'ci-bot'}),ev(3,'approved',{login:'ci-bot'})]),
 'force-push-same-tree':pr([ev(2,'changes_requested'),ev(3,'push',{head_sha:'new',tree_sha:'tree'}),ev(4,'push',{head_sha:'newer',tree_sha:'different'}),ev(5,'approved')],{head_sha:'old',tree_sha:'tree'}),
 'open-loop-censored':pr([ev(2,'changes_requested')])
};
for(const [name,value] of Object.entries(cases))writeFileSync(new URL(`fixtures/${name}.json`,import.meta.url),JSON.stringify([value],null,2)+'\n');
