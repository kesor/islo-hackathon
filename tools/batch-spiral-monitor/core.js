(function (root) {
  'use strict';
  const DAY = 86400000;
  const thresholds = {window_days:14, large_batch_lines:240, min_windows:8, min_prs_per_compared_window:30, share_increase_points:10, t1_increase_percent:25, lagged_spearman:0.3};
  function median(a) { if (!a.length) return null; const s = [...a].sort((x,y)=>x-y), i = Math.floor(s.length/2); return s.length%2 ? s[i] : (s[i-1]+s[i])/2; }
  function ranks(a) { const s = a.map((v,i)=>({v,i})).sort((x,y)=>x.v-y.v), out=[]; for(let i=0;i<s.length;) { let j=i+1; while(j<s.length && s[j].v===s[i].v) j++; for(let k=i;k<j;k++) out[s[k].i]=(i+j-1)/2; i=j; } return out; }
  function correlation(a,b) { const x=ranks(a), y=ranks(b), mx=x.reduce((p,q)=>p+q,0)/x.length, my=y.reduce((p,q)=>p+q,0)/y.length; let n=0,dx=0,dy=0; x.forEach((v,i)=>{ n+=(v-mx)*(y[i]-my); dx+=(v-mx)**2; dy+=(y[i]-my)**2; }); return dx && dy ? n/Math.sqrt(dx*dy) : null; }
  function parse(text) { return text.split(/\r?\n/).filter(s=>s.trim()).map((line,i)=>{ try { return JSON.parse(line); } catch { throw Error(`Invalid JSON on nonempty line ${i+1}`); } }); }
  function analyze(rows, days=14) {
    if(!Number.isInteger(days)||days<1||days>365) throw Error('window-days must be an integer from 1 to 365');
    if(!Array.isArray(rows)) throw Error('Input must be JSONL records');
    let excluded=0;
    const clean=[];
    for (const r of rows) {
      if(!r || typeof r!=='object' || Array.isArray(r)) throw Error('Each record must be an object');
      const opened=Date.parse(r.opened_at), merged=Date.parse(r.merged_at), touch=Date.parse(r.first_human_touch_at);
      if (!Number.isFinite(opened)||!Number.isFinite(merged)||merged<opened||typeof r.customer_linked!=='boolean'||!Number.isFinite(r.lines_changed)||r.lines_changed<0||!Number.isFinite(r.files_changed)||r.files_changed<0) throw Error('Invalid required record fields');
      // Null means no verified human touch; bot markers also invalidate the touch.
      if (r.first_human_touch_at == null || r.first_human_touch_is_bot === true || r.touch_is_bot === true || r.first_touch_is_bot === true || r.bot_only === true || r.first_human_touch_type === 'Bot') { excluded++; continue; }
      if(!Number.isFinite(touch)||touch<opened||touch>merged) throw Error('Invalid human touch timestamp');
      clean.push({merged, t1:(touch-opened)/3600000, large:r.lines_changed>=240, linked:r.customer_linked});
    }
    const span=days*DAY;
    // Epoch-aligned windows are deterministic and independent of row order and segment.
    const min=clean.length?Math.min(...clean.map(r=>r.merged)):null, max=clean.length?Math.max(...clean.map(r=>r.merged)):null;
    const start=min===null?0:Math.floor(min/span)*span, count=min===null?0:Math.floor((max-start)/span)+1;
    if(count>10000) throw Error('Date range contains too many windows');
    function segment(subset) {
      const buckets=Array.from({length:count},()=>[]);
      subset.forEach(r=>buckets[Math.floor((r.merged-start)/span)].push(r));
      const windows=buckets.map((b,i)=>({start:new Date(start+i*span).toISOString(), end:new Date(start+(i+1)*span).toISOString(), pr_count:b.length, large_batch_share:b.length?b.filter(r=>r.large).length/b.length:null, median_t1_hours:median(b.map(r=>r.t1))}));
      const compared=[...windows.slice(0,4),...windows.slice(-4)];
      let verdict='INCONCLUSIVE', reason='At least 8 windows and 30 PRs in each compared window are required.', share_change_points=null, t1_change_percent=null, lagged_spearman=null;
      if(count>=8 && compared.every(w=>w.pr_count>=30)) {
        const first=windows.slice(0,4), last=windows.slice(-4), avg=(a,key)=>a.reduce((s,w)=>s+w[key],0)/a.length;
        const oldT=avg(first,'median_t1_hours'), newT=avg(last,'median_t1_hours');
        share_change_points=(avg(last,'large_batch_share')-avg(first,'large_batch_share'))*100;
        t1_change_percent=oldT===0 ? (newT>0 ? null : 0) : (newT-oldT)/oldT*100;
        const pairs=windows.slice(0,-1).map((w,i)=>[w.large_batch_share,windows[i+1].median_t1_hours]).filter(p=>p[0]!==null && p[1]!==null);
        lagged_spearman=pairs.length>=2?correlation(pairs.map(p=>p[0]),pairs.map(p=>p[1])):null;
        if(oldT===0 && newT>0) reason='Baseline T1 is zero; percentage increase is undefined.';
        else { verdict=share_change_points>=10-1e-10 && t1_change_percent>=25-1e-10 && lagged_spearman!==null && lagged_spearman>=0.3-1e-10?'SPIRAL':'NO_SPIRAL'; reason=lagged_spearman===null?'Rank correlation is undefined for a constant series; no positive spiral evidence.':'Compared first and last four windows with lagged rank correlation.'; }
      }
      return {verdict,reason,pr_count:subset.length,window_count:count,share_change_points,t1_change_percent,lagged_spearman,windows};
    }
    return {thresholds:{...thresholds,window_days:days}, constraint:'Review queue', recommendation:'Pace release of new work to review capacity; prioritize clearing the queue.', excluded_no_verified_human_touch:excluded, overall:segment(clean), customer_linked:segment(clean.filter(r=>r.linked)), customer_unlinked:segment(clean.filter(r=>!r.linked)), interpretation:{customer_linked:'A linked spiral suggests customer value demand is starved.',customer_unlinked:'An unlinked spiral may indicate failure-demand inflation; missing linkage alone does not prove rework.'}};
  }
  const api={parse,analyze}; if(typeof module!=='undefined' && module.exports) module.exports=api; else root.BatchSpiral=api;
})(typeof window==='undefined'?globalThis:window);
