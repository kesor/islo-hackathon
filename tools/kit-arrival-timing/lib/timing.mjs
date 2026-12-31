export const ELEMENTS = ['intent', 'test_delta', 'verification', 'blast_radius'];
const TYPES = ['opened','body_edited','pushed','check_completed','review_requested','human_touch','approved','merged','released'];
export const DEFAULT_RULES = {test_path_patterns:['(^|/)(test|tests|__tests__)/','\\.(test|spec)\\.'], tier_map:[{pattern:'^src/',tier:'application'},{pattern:'^lib/',tier:'library'}]};
const fail = s => { throw new Error(s); };
export function validateRules(r) {
  if (!r || !Array.isArray(r.test_path_patterns) || !r.test_path_patterns.every(x => typeof x === 'string') || !Array.isArray(r.tier_map) || !r.tier_map.every(x => x && typeof x.pattern === 'string' && typeof x.tier === 'string')) fail('rules: expected test_path_patterns and tier_map');
  try { [...r.test_path_patterns,...r.tier_map.map(x=>x.pattern)].forEach(x=>new RegExp(x)); } catch { fail('rules: invalid pattern'); }
  return r;
}
export function sanitize(input) {
  if (!Array.isArray(input)) fail('events: expected array');
  return input.map((p, pi) => {
    const id = p && (typeof p.pr_id === 'string' || typeof p.pr_id === 'number') ? String(p.pr_id) : `index ${pi}`;
    const err = s => fail(`PR ${id}: ${s}`);
    const date = x => typeof x === 'string' && Number.isFinite(Date.parse(x));
    if (!p || !['string','number'].includes(typeof p.pr_id) || !String(p.pr_id).trim() || !date(p.opened_at) || !(p.landed_at == null || date(p.landed_at)) || !(p.customer_request_id == null || typeof p.customer_request_id === 'string') || !Array.isArray(p.events)) err('invalid PR schema');
    const events = p.events.map((e,i) => {
      const bad = s => err(`event ${i}: ${s}`);
      if (!e || !date(e.at)) bad('invalid or missing at');
      if (!TYPES.includes(e.type)) bad('unknown type');
      if (typeof e.is_author !== 'boolean' || typeof e.is_human !== 'boolean') bad('is_author and is_human must be booleans');
      if (e.pr_body_sections != null && (typeof e.pr_body_sections !== 'object' || Array.isArray(e.pr_body_sections))) bad('invalid pr_body_sections');
      if (e.paths_changed != null && (!Array.isArray(e.paths_changed) || !e.paths_changed.every(x=>typeof x==='string'))) bad('invalid paths_changed');
      for (const k of ['check_status','artifact_ref','head_sha','check_name']) if (e[k] != null && typeof e[k] !== 'string') bad(`invalid ${k}`);
      const sections = {}; for (const [k,v] of Object.entries(e.pr_body_sections || {})) { if (typeof v !== 'string') bad('section values must be strings'); if (['intent','blast radius'].includes(k.toLowerCase().trim())) sections[k.toLowerCase().trim()] = v; }
      return {at:e.at,type:e.type,is_author:e.is_author,is_human:e.is_human,pr_body_sections:sections,paths_changed:e.paths_changed ?? null,check_status:e.check_status || '',artifact_ref:e.artifact_ref || '',head_sha:e.head_sha || '',check_name:e.check_name || '',index:i};
    }).sort((a,b)=>Date.parse(a.at)-Date.parse(b.at)||a.index-b.index);
    return {pr_id:id,opened_at:p.opened_at,landed_at:p.landed_at || null,customer_linked:!!(p.customer_request_id && p.customer_request_id.trim()),events};
  });
}
export function analyze(input, rules=DEFAULT_RULES) {
  validateRules(rules); const prs=sanitize(input); const test=rules.test_path_patterns.map(x=>new RegExp(x)); const tiers=rules.tier_map.map(x=>new RegExp(x.pattern));
  const lanes=prs.map(p=>{
    let intent=false, blast=false, paths=[], head='', testCheck=false, verified=false, request=null, firstTouch=null, completeAt=null, completeAtRequest=false; const arrivals=Object.fromEntries(ELEMENTS.map(k=>[k,null])); const touches=[];
    for (const e of p.events) {
      if (e.type==='pushed') { testCheck=false; verified=false; head=e.head_sha; }
      if (e.paths_changed !== null) paths=e.paths_changed;
      if (Object.hasOwn(e.pr_body_sections,'intent')) intent=!!e.pr_body_sections.intent.trim();
      if (Object.hasOwn(e.pr_body_sections,'blast radius')) blast=!!e.pr_body_sections['blast radius'].trim();
      if (e.type==='check_completed' && (!head || !e.head_sha || head===e.head_sha) && ['success','passed','passing'].includes(e.check_status.toLowerCase())) { if (/test/i.test(e.check_name)) testCheck=true; if (e.artifact_ref.trim()) verified=true; }
      const state={intent,test_delta:paths.some(x=>test.some(r=>r.test(x)))||testCheck,verification:verified,blast_radius:blast||paths.some(x=>tiers.some(r=>r.test(x)))};
      for (const k of ELEMENTS) if (state[k] && arrivals[k]===null) arrivals[k]=e.at;
      const complete=ELEMENTS.every(k=>state[k]);
      if (complete && completeAt===null) completeAt=e.at;
      if (e.type==='review_requested' && request===null) { request=e.at; completeAtRequest=complete; }
      if (['human_touch','approved'].includes(e.type) && e.is_human && !e.is_author) { if (firstTouch===null) firstTouch=e.at; touches.push({at:e.at,complete}); }
    }
    const late=ELEMENTS.filter(k=>firstTouch && arrivals[k] && Date.parse(arrivals[k])>Date.parse(firstTouch));
    return {pr_id:p.pr_id,request,first_touch:firstTouch,complete_at:completeAt,complete_at_request:completeAtRequest,arrivals,late,touches_before_complete:touches.filter(t=>!t.complete).length,touch_count:touches.length,landed:!!p.landed_at,customer_linked:p.customer_linked,events:p.events.map(e=>({at:e.at,type:e.type}))};
  });
  const requested=lanes.filter(x=>x.request), touched=lanes.filter(x=>x.first_touch), linked=lanes.filter(x=>x.landed&&x.customer_linked), untraced=lanes.filter(x=>x.landed&&!x.customer_linked);
  const ratio=(n,d)=>d?n/d:null; const durations=touched.filter(x=>x.complete_at&&Date.parse(x.complete_at)>Date.parse(x.first_touch)).map(x=>(Date.parse(x.complete_at)-Date.parse(x.first_touch))/3600000).sort((a,b)=>a-b); const mid=Math.floor(durations.length/2);
  const summary={kit_first_pass_yield:ratio(requested.filter(x=>x.complete_at_request).length,requested.length),late_element_share:ratio(touched.reduce((n,x)=>n+x.late.length,0),touched.length*ELEMENTS.length),late_elements_ranked:ELEMENTS.map(element=>({element,count:touched.filter(x=>x.late.includes(element)).length})).sort((a,b)=>b.count-a.count||a.element.localeCompare(b.element)),median_hours_first_touch_to_kit_complete:durations.length?(durations.length%2?durations[mid]:(durations[mid-1]+durations[mid])/2):null,touches_before_kit_complete:lanes.reduce((n,x)=>n+x.touches_before_complete,0),customer_linked_landings:linked.length,untraced_landings:untraced.map(x=>x.pr_id),customer_linked_kit_complete_at_request_share:ratio(linked.filter(x=>x.complete_at_request).length,linked.length),touches_per_customer_linked_landing:ratio(linked.reduce((n,x)=>n+x.touch_count,0),linked.length)};
  return {summary,lanes};
}
