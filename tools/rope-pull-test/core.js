/* Shared, dependency-free analysis; also embedded in index.html. */
(function (root) {
  'use strict';
  const DAY = 86400000;
  function date(s) {
    if (typeof s !== 'string' || !/^\d{4}-\d\d-\d\d(?:T\d\d:\d\d:\d\d(?:\.\d{1,3})?Z)?$/.test(s)) throw Error('Dates must be ISO-8601 UTC');
    const t = Date.parse(s); if (!Number.isFinite(t) || new Date(t).toISOString().slice(0,10) !== s.slice(0,10)) throw Error('Invalid date'); return t;
  }
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = (t + Math.imul(t ^ t >>> 7, 61 | t)) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function corr(a,b) { let ma = a.reduce((x,y)=>x+y,0)/a.length, mb = b.reduce((x,y)=>x+y,0)/b.length, xy=0, xx=0, yy=0; for(let i=0;i<a.length;i++){const x=a[i]-ma,y=b[i]-mb;xy+=x*y;xx+=x*x;yy+=y*y;} return xx && yy ? xy/Math.sqrt(xx*yy) : 0; }
  function analyze(data, opts={}) {
    const o={windowDays:28,maxLag:14,targetLeadDays:5,permutations:999,seed:42,...opts};
    for(const k of ['windowDays','maxLag','permutations']) if(!Number.isSafeInteger(o[k]) || o[k]<1 || o[k]>10000) throw Error('Invalid '+k);
    if(!Number.isFinite(o.targetLeadDays)||o.targetLeadDays<=0||o.targetLeadDays>10000||!Number.isSafeInteger(o.seed)||o.seed<0||o.seed>4294967295) throw Error('Invalid target lead days or seed');
    if(!data || data.schema!=='rope-events/1' || !data.window || !Array.isArray(data.events)) throw Error('Expected rope-events/1 schema');
    const from=Math.floor(date(data.window.from)/DAY)*DAY, to=Math.floor(date(data.window.to)/DAY)*DAY;
    if(to<from || (to-from)/DAY>100000) throw Error('Invalid window');
    const first=Math.max(from,to-(o.windowDays-1)*DAY), n=(to-first)/DAY+1, allN=(to-from)/DAY+1;
    const starts=Array(n).fill(0), lands=Array(n).fill(0), values=Array(n).fill(0), deltas=Array(allN).fill(0);
    let failure=0, total=0;
    for(const e of data.events){
      if(!e || typeof e.stream!=='string' || !e.stream || !['start','land'].includes(e.type) || !['value','failure'].includes(e.kind) || typeof e.customer_visible!=='boolean' || typeof e.at!=='string' || !/^\d{4}-\d\d-\d\dT/.test(e.at)) throw Error('Invalid event');
      const t=Math.floor(date(e.at)/DAY)*DAY; if(t<from||t>to) throw Error('Event outside window');
      deltas[(t-from)/DAY]+=e.type==='start'?1:-1;
      if(t<first) continue; const i=(t-first)/DAY;
      if(e.type==='start') starts[i]++; else { lands[i]++; total++; if(e.kind==='failure') failure++; if(e.kind==='value'&&e.customer_visible) values[i]++; }
    }
    // With no opening balance in the schema, infer the smallest nonnegative balance compatible with observed events.
    let running=0, min=0; for(const d of deltas){running+=d;min=Math.min(min,running);} running=-min;
    const w=[]; for(let i=0;i<allN;i++){running+=deltas[i];if(i >= (first-from)/DAY) w.push(running);}
    const mean=w.reduce((a,b)=>a+b,0)/n, xm=(n-1)/2; let xy=0,xx=0; for(let i=0;i<n;i++){xy+=(i-xm)*(w[i]-mean);xx+=(i-xm)**2;} const slope=xx?7*xy/xx:0;
    const random=rng(o.seed), xcorr=[];
    for(let lag=1;lag<=Math.min(o.maxLag,n-2);lag++) { const a=lands.slice(0,n-lag), b=starts.slice(lag), r=corr(a,b); let count=0; for(let p=0;p<o.permutations;p++){const sh=a.slice();for(let i=sh.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[sh[i],sh[j]]=[sh[j],sh[i]];} if(corr(sh,b)>=r-1e-12)count++;} xcorr.push({lag,r,p_adj:Math.min(1, (count+1)/(o.permutations+1)*Math.min(o.maxLag,n-2))}); }
    const strongest=xcorr.reduce((a,b)=>!a||b.r>a.r?b:a,null), significant=!!strongest && strongest.r>=0.3 && strongest.p_adj<=0.05;
    const verdict=n<28 || starts.reduce((a,b)=>a+b,0)<20 ? 'insufficient-data' : significant && slope<=0 ? 'pull' : !significant && slope>0 ? 'push' : 'mixed';
    const value=values.reduce((a,b)=>a+b,0), rate=value/n;
    return {verdict,xcorr,wip:{current:w[n-1],mean,slope_per_week:slope},littles:{landings_per_day_value:rate,avg_wip:mean,lead_time_days:rate?mean/rate:null},rope_cap:verdict==='pull'?Math.ceil(rate*o.targetLeadDays):null,value_share:total?value/total:null,failure_landings_excluded:failure,seed:o.seed,series:{dates:Array.from({length:n},(_,i)=>new Date(first+i*DAY).toISOString().slice(0,10)),starts,value_landings:values,wip:w}};
  }
  root.RopePull={analyze};
})(globalThis);
