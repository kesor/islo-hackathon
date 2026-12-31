(function (root) {
'use strict';
const DAY = 86400000;
function fail(s) { throw new Error(s); }
function validatePeople(value, id) {
  if (!value || typeof value !== 'object') return;
  for (const [key, v] of Object.entries(value)) {
    if (/^(author|authors|author_.*|.*_author)$/i.test(key)) fail(`author-bearing record ${id}`);
    validatePeople(v, id);
  }
}
function date(s, id) { if (typeof s !== 'string' || !/^\d{4}-\d\d-\d\d(?:T.*Z)?$/.test(s) || !Number.isFinite(Date.parse(s))) fail(`invalid date in ${id}`); return Date.parse(s); }
function str(v, field, id) { if (typeof v !== 'string' || !v.trim()) fail(`invalid ${field} in ${id}`); }
function glob(pattern) {
  let out = '^';
  for (let i=0; i<pattern.length; i++) {
    const c=pattern[i];
    if (c==='*' && pattern[i+1]==='*') { i++; if (pattern[i+1]==='/') { i++; out+='(?:.*/)?'; } else out+='.*'; }
    else if (c==='*') out+='[^/]*'; else if (c==='?') out+='[^/]'; else out+=c.replace(/[\\^$+?.()|{}\[\]]/g,'\\$&');
  }
  return new RegExp(out+'$');
}
// A deliberately language-neutral lexer: comments, strings, numbers, identifiers, operators.
function shape(line) {
  const tokens = line.match(/\/\/.*|\/\*[\s\S]*?\*\/|#.*|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`|\b\d+(?:\.\d+)?\b|[A-Za-z_$][\w$]*|===|!==|=>|==|!=|<=|>=|&&|\|\||\S/g) || [];
  return tokens.filter(t=>!t.startsWith('//')&&!t.startsWith('/*')&&!t.startsWith('#')).map(t=>/^["'`]/.test(t)||/^\d/.test(t)?'$LIT':/^[A-Za-z_$]/.test(t)?'$ID':t);
}
function contains(hay, needle) { return needle.length>0 && hay.some((_,i)=>needle.every((t,j)=>hay[i+j]===t)); }
function census(input, windowDays=90) {
  if (!Number.isInteger(windowDays)||windowDays<1) fail('window-days must be a positive integer');
  for (const name of ['corrections','checks','history']) if (!Array.isArray(input[name])) fail(`${name} must be an array`);
  for (const name of ['corrections','checks','history']) {
    const ids=new Set();
    for (const r of input[name]) { if (!r || typeof r !== 'object' || Array.isArray(r)) fail(`invalid ${name} record`); str(r.id,'id',name); validatePeople(r,r.id); if(ids.has(r.id)) fail(`duplicate id ${r.id}`); ids.add(r.id); }
  }
  const corrections=new Map(input.corrections.map(c=>{ date(c.codified_at,c.id); if (!Array.isArray(c.removed_lines)||!c.removed_lines.length||c.removed_lines.some(x=>typeof x!=='string')||!c.removed_lines.some(x=>shape(x).length)) fail(`invalid removed_lines in ${c.id}`); return [c.id,c]; }));
  for (const h of input.history) {
    date(h.merged_at,h.id); str(h.release,'release',h.id);
    if(typeof h.customer_linked!=='boolean'||!Array.isArray(h.files)) fail(`invalid history ${h.id}`);
    if(h.gate_hours!==undefined && (typeof h.gate_hours!=='number'||!Number.isFinite(h.gate_hours)||h.gate_hours<0)) fail(`invalid gate_hours in ${h.id}`);
    for (const f of h.files) { str(f.path,'path',h.id); if(!Array.isArray(f.added_lines)||f.added_lines.some(x=>typeof x!=='string')||!Array.isArray(f.removed_lines)||f.removed_lines.some(x=>typeof x!=='string')) fail(`invalid lines in ${h.id}`); }
  }
  const releases=new Map();
  for (const h of input.history) {
    let r=releases.get(h.release); if(!r) releases.set(h.release,r={release:h.release, merged_lines:0, escaped_lines:0, gate_hours:0, gate_hours_missing:0, customer_linked_commits:0, merged_commits:0, escaped_rework_share:null});
    r.merged_commits++; if(h.customer_linked) r.customer_linked_commits++; if(h.gate_hours===undefined) r.gate_hours_missing++; else r.gate_hours+=h.gate_hours;
    r.merged_lines+=h.files.reduce((n,f)=>n+f.added_lines.length,0);
  }
  const escapedKeys=new Set();
  const checks=input.checks.map(ch=>{
    str(ch.correction_id,'correction_id',ch.id); str(ch.pattern,'pattern',ch.id); str(ch.scope_glob,'scope_glob',ch.id);
    const correction=corrections.get(ch.correction_id); if(!correction) fail(`unknown correction in ${ch.id}`);
    if(!['literal','regex'].includes(ch.kind)) fail(`invalid matcher kind in ${ch.id}`);
    let matcher; try { matcher=ch.kind==='regex'?new RegExp(ch.pattern):null; } catch { fail(`invalid regex in ${ch.id}`); }
    const scope=glob(ch.scope_glob), start=date(correction.codified_at,correction.id), shapes=correction.removed_lines.map(shape).filter(x=>x.length);
    const caught=[], escaped=[], out_of_scope=[];
    input.history.forEach(h=>{ const t=date(h.merged_at,h.id); if(t<=start||t>start+windowDays*DAY) return;
      h.files.forEach(f=>f.added_lines.forEach((line,i)=>{
        if(!shapes.some(s=>contains(shape(line),s))) return;
        const item={commit_id:h.id,release:h.release,path:f.path,line_number:i+1,line};
        if(!scope.test(f.path)) out_of_scope.push(item);
        else if(ch.kind==='literal'?line.includes(ch.pattern):matcher.test(line)) caught.push(item);
        else { escaped.push(item); escapedKeys.add(JSON.stringify([h.id,f.path,i])); }
      }));
    });
    const sample_size=caught.length+escaped.length;
    return {id:ch.id,correction_id:ch.correction_id,sample_size,escape_ratio:sample_size?escaped.length/sample_size:null,caught,escaped,out_of_scope};
  });
  for(const key of escapedKeys) { const [id]=JSON.parse(key); const h=input.history.find(x=>x.id===id); releases.get(h.release).escaped_lines++; }
  for(const r of releases.values()) r.escaped_rework_share=r.merged_lines?r.escaped_lines/r.merged_lines:null;
  return {window_days:windowDays,checks,releases:[...releases.values()]};
}
const api={census,shape}; if(typeof module!=='undefined'&&module.exports) module.exports=api; else root.VariantCensus=api;
})(typeof globalThis!=='undefined'?globalThis:this);
