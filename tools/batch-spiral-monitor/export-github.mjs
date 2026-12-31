#!/usr/bin/env node
// Export aggregates only; actor identities are used in memory solely to filter self/bot actions.
import {execFileSync} from 'node:child_process';
const usage='Usage: node export-github.mjs --repo owner/repo [--limit 100] > prs.jsonl\nRequires authenticated gh; customer linkage uses closing issue references.';
try {
  const args=process.argv.slice(2); if(args.includes('--help')) {console.log(usage);process.exit(0)}
  let repo,limit=100;
  for(let i=0;i<args.length;i++){if(args[i]==='--repo' && args[i+1]) repo=args[++i];else if(args[i]==='--limit' && args[i+1]) limit=Number(args[++i]);else throw Error('Invalid arguments');}
  if(!repo||!/^[\w.-]+\/[\w.-]+$/.test(repo)||!Number.isInteger(limit)||limit<1) throw Error('Specify --repo owner/repo and a positive --limit');
  function gh(args){return JSON.parse(execFileSync('gh',args,{encoding:'utf8',stdio:['ignore','pipe','pipe'],maxBuffer:100*1024*1024}));}
  const pulls=gh(['pr','list','--repo',repo,'--state','merged','--limit',String(limit),'--json','number,createdAt,mergedAt,additions,deletions,changedFiles,author,closingIssuesReferences']);
  const records=[];
  for(const pr of pulls){
    const fetch=endpoint=>gh(['api','--paginate','--slurp',`repos/${repo}/${endpoint}?per_page=100`]).flat();
    const reviews=fetch(`pulls/${pr.number}/reviews`).map(e=>({actor:e.user,at:e.submitted_at}));
    const reviewComments=fetch(`pulls/${pr.number}/comments`).map(e=>({actor:e.user,at:e.created_at}));
    const comments=fetch(`issues/${pr.number}/comments`).map(e=>({actor:e.user,at:e.created_at}));
    const times=[...reviews,...reviewComments,...comments].filter(e=>e.actor && e.actor.type==='User' && e.actor.login!==pr.author?.login && e.at && Date.parse(e.at)>=Date.parse(pr.createdAt) && Date.parse(e.at)<=Date.parse(pr.mergedAt)).map(e=>e.at).sort((a,b)=>Date.parse(a)-Date.parse(b));
    records.push({opened_at:pr.createdAt,first_human_touch_at:times[0]||null,merged_at:pr.mergedAt,lines_changed:pr.additions+pr.deletions,files_changed:pr.changedFiles,customer_linked:pr.closingIssuesReferences.length>0});
  }
  process.stdout.write(records.map(r=>JSON.stringify(r)).join('\n')+(records.length?'\n':''));
} catch { console.error('Export failed. Check gh authentication, repository access, API permissions and arguments.'); process.exitCode=1; }
