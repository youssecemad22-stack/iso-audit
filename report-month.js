/* Monthly audit report: one model, two renderers (A4 print + PowerPoint).
   Reads the rows the app already has in memory (S.data). No extra queries, no
   second source of truth: the PDF and the deck both come from buildReport(). */
(function(){
'use strict';
const MONTHS=['January','February','March','April','May','June','July','August','September','October','November','December'];
const WORDS={0:'no',1:'one',2:'two',3:'three',4:'four',5:'five',6:'six',7:'seven',8:'eight',9:'nine',10:'ten'};
const CONF=['conforming','minor','major'];

const pad=n=>String(n).padStart(2,'0');
const iso=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const ymd=s=>s?s.slice(0,10):'';
function dmy(s){ if(!s) return '—'; const p=ymd(s).split('-'); return p[2]+' '+MONTHS[+p[1]-1].slice(0,3)+' '+p[0]; }
function longDate(s){ if(!s) return '—'; const p=ymd(s).split('-'); return (+p[2])+' '+MONTHS[+p[1]-1]+' '+p[0]; }
function dayMonth(s){ if(!s) return '—'; const p=ymd(s).split('-'); return (+p[2])+' '+MONTHS[+p[1]-1]; }
const words=n=>WORDS[n]||String(n);
const pct=(n,d)=>d?Math.round(n/d*1000)/10:null;
const fp=v=>v==null?'—':v.toFixed(1)+'%';
function days(a,b){ const x=new Date(a+'T00:00:00'), y=new Date(b+'T00:00:00'); return Math.round((y-x)/86400000); }
function monthEnd(y,m){ return iso(new Date(y,m,0)); }
function joinList(a,sep){ a=a.filter(Boolean); if(!a.length) return ''; if(a.length===1) return a[0];
  return a.slice(0,-1).join(', ')+sep+a[a.length-1]; }

/* ---------- the model ---------- */
function buildReport(data, month, asOf, target, opts){
  const y=+month.slice(0,4), mo=+month.slice(5,7);
  const start=iso(new Date(y,mo-1,1)), end=monthEnd(y,mo);
  const asof=asOf||iso(new Date());
  const label=MONTHS[mo-1]+' '+y;

  const sitesById={}, depsById={};
  (data.sites||[]).forEach(s=>sitesById[s.id]=s);
  (data.departments||[]).forEach(d=>depsById[d.id]=d);
  const siteName=id=>(sitesById[id]&&sitesById[id].name)||('Site '+id);
  const depName=id=>(depsById[id]&&depsById[id].name)||('Department '+id);
  const byAudit={};
  (data.findings||[]).forEach(f=>{ (byAudit[f.audit_id]=byAudit[f.audit_id]||[]).push(f); });
  const cars=data.cars||[];
  const carByFinding={};
  cars.forEach(c=>{ if(c.finding_id!=null) carByFinding[c.finding_id]=c; });

  const inRange=(a,s,e)=>a.audit_date>=s&&a.audit_date<=e;
  const monthAudits=(data.audits||[]).filter(a=>inRange(a,start,end))
      .sort((a,b)=>String(a.audit_date).localeCompare(String(b.audit_date))||a.id-b.id);

  function counts(audits){
    let c=0,m=0,j=0;
    audits.forEach(a=>(byAudit[a.id]||[]).forEach(f=>{
      if(f.result==='conforming') c++; else if(f.result==='minor') m++; else if(f.result==='major') j++;
    }));
    const t=c+m+j;
    return {conforming:c,minor:m,major:j,items:t,conf:pct(c,t)};
  }
  const totals=counts(monthAudits);

  const rows=monthAudits.map(a=>{
    const c=counts([a]);
    return {audit_id:a.id,date:ymd(a.audit_date),site:siteName(a.site_id),site_id:a.site_id,
      dept:depName(a.department_id),dept_id:a.department_id,
      items:c.items,conforming:c.conforming,minor:c.minor,major:c.major,conf:c.conf,
      vs_target:c.conf==null?null:Math.round((c.conf-target)*10)/10};
  });

  /* previous month and the quarter that closed before this month */
  const pm=new Date(y,mo-2,1), pstart=iso(pm), pend=iso(new Date(y,mo-1,0));
  const prevAudits=(data.audits||[]).filter(a=>inRange(a,pstart,pend));
  const prev=counts(prevAudits);
  const q=Math.floor((mo-1)/3)+1;
  const curQStart=iso(new Date(y,(q-1)*3,1));
  const qEnd=iso(new Date(y,(q-1)*3,0));
  const pqStartD=new Date(y,(q-1)*3-3,1), pqYear=pqStartD.getFullYear(), pqMonth=pqStartD.getMonth()+1;
  const qAudits=(data.audits||[]).filter(a=>inRange(a,iso(pqStartD),qEnd));
  const qPrev=counts(qAudits);
  const qLabel='Q'+(Math.floor((pqMonth-1)/3)+1)+' '+pqYear;

  function findingRows(kind){
    const out=[];
    monthAudits.forEach(a=>(byAudit[a.id]||[]).slice().sort((x,z)=>(x.sn||0)-(z.sn||0)).forEach(f=>{
      if(f.result!==kind) return;
      const car=carByFinding[f.id]||{};
      out.push({point:f.audit_point,iso:f.iso_refs||'',site:siteName(a.site_id),dept:depName(a.department_id),
        date:ymd(a.audit_date),car_no:f.car_no||car.car_no||'',
        due:car.action_date||f.due_date||'',status:car.status||'',close_date:car.close_date||'',
        action:car.corrective_action||''});
    }));
    return out;
  }
  const majors=findingRows('major'), minors=findingRows('minor');
  const majorsClosed=majors.filter(x=>x.status==='closed').length;

  /* One register, grouped by department. The majors are not a table of their own: they sit
     at the top of their department's group, marked on the row, so three findings cannot
     carry the same weight on the page as sixty-two. */
  const ncGroups=(function(){
    const order=[], map={};
    const add=(f,kind)=>{
      const k=f.site+' · '+f.dept;
      let g=map[k];
      if(!g){ g=map[k]={key:k,site:f.site,dept:f.dept,major:[],minor:[]}; order.push(g); }
      g[kind].push(Object.assign({},f,{sev:kind}));
    };
    majors.forEach(f=>add(f,'major'));
    minors.forEach(f=>add(f,'minor'));
    order.forEach(g=>{ g.n=g.major.length+g.minor.length; g.rows=g.major.concat(g.minor); });
    order.sort((a,b)=>b.major.length-a.major.length||b.n-a.n||a.key.localeCompare(b.key));
    return order;
  })();

  /* The site is the level above the department: he thinks in sites, so the register opens
     with a site and holds its departments inside it. A site carries its own counts so the
     weight of the problem is legible before a single department card is read. */
  const ncSites=(function(){
    const order=[], map={};
    ncGroups.forEach(g=>{
      let s=map[g.site];
      if(!s){ s=map[g.site]={site:g.site,depts:[],major:0,minor:0,n:0}; order.push(s); }
      s.depts.push(g); s.major+=g.major.length; s.minor+=g.minor.length; s.n+=g.n;
    });
    order.forEach(s=>{ s.dept_count=s.depts.length; });
    order.sort((a,b)=>b.major-a.major||b.n-a.n||a.site.localeCompare(b.site));
    /* Two columns, split at one index so the reading order never changes: the left column
       holds the first departments, the right the rest, and the split is placed where the
       two sides come out closest in height. A site with one 18-row department therefore
       does not leave the column beside it empty. */
    order.forEach(s=>{
      const w=g=>g.rows.length+1;
      const n=s.depts.length;
      let best=Math.ceil(n/2), bestDiff=Infinity;
      for(let k=1;k<n;k++){
        let a=0,b=0;
        s.depts.forEach((g,i)=>{ if(i<k) a+=w(g); else b+=w(g); });
        const d=Math.abs(a-b);
        if(d<bestDiff){ bestDiff=d; best=k; }
      }
      s.cols=[s.depts.slice(0,best),s.depts.slice(best)];
    });
    return order;
  })();

  const inMonth=s=>!!s&&ymd(s).slice(0,7)===month;
  const inPrev=s=>!!s&&ymd(s).slice(0,7)===pstart.slice(0,7);
  const raised=cars.filter(c=>inMonth(c.date_raised));
  const closed=cars.filter(c=>inMonth(c.close_date));
  const openNow=cars.filter(c=>c.status==='open');
  const openMajor=openNow.filter(c=>c.classification==='major');
  const withDue=openNow.filter(c=>c.action_date);
  const overdue=withDue.filter(c=>ymd(c.action_date)<asof);
  const age=c=>c.date_raised?days(ymd(c.date_raised),asof):null;
  const ages=openNow.map(age).filter(x=>x!=null).sort((a,b)=>a-b);
  const carDep={};
  openNow.forEach(c=>{ const k=depName(c.department_id); const e=carDep[k]=carDep[k]||{n:0,oldest:0};
    e.n++; e.oldest=Math.max(e.oldest,age(c)||0); });
  const carRows=Object.keys(carDep).map(k=>[k,carDep[k]]).sort((a,b)=>b[1].n-a[1].n||b[1].oldest-a[1].oldest);

  const auditedSites=[...new Set(monthAudits.map(a=>a.site_id))];
  const inScope=(data.departments||[]).filter(d=>d.kind==='process'&&(d.site_ids||[]).some(s=>auditedSites.indexOf(s)>=0));
  const auditedDepIds={}; monthAudits.forEach(a=>auditedDepIds[a.department_id]=1);
  const notAudited=inScope.filter(d=>!auditedDepIds[d.id]).map(d=>d.name).sort();
  const legacyUsed=[...new Set(monthAudits.map(a=>depName(a.department_id))
      .filter(n=>{const d=(data.departments||[]).find(x=>x.name===n); return d&&d.kind==='legacy';}))].sort();

  const plan=(data.audit_plan||[]);
  const planQ=plan.filter(p=>p.year===y&&p.quarter===q);
  const planDue=planQ.filter(p=>(p.planned_date||'')>=start&&(p.planned_date||'')<=end);

  const bySite={};
  rows.forEach(r=>{ const e=bySite[r.site]=bySite[r.site]||{items:0,conforming:0,minor:0,major:0,audits:0,conf:null};
    ['items','conforming','minor','major'].forEach(k=>e[k]+=r[k]); e.audits++; });
  Object.keys(bySite).forEach(k=>{ bySite[k].conf=pct(bySite[k].conforming,bySite[k].items); });

  const m={
    period:{key:month,label,start,end,as_of:asof,as_of_label:longDate(asof)},
    target:target,
    totals, rows, by_site:bySite, sites:Object.keys(bySite),
    audit_dates:[...new Set(monthAudits.map(a=>ymd(a.audit_date)))].sort(),
    audits_count:monthAudits.length, all_audits:(data.audits||[]).length,
    majors, majors_closed:majorsClosed, minors, nc_groups:ncGroups, nc_sites:ncSites,
    nc_total:majors.length+minors.length, nc_count:ncGroups.length,
    not_audited:notAudited, legacy_used:legacyUsed,
    prev_month:Object.assign({label:MONTHS[pm.getMonth()]+' '+pm.getFullYear(),audits:prevAudits.length},prev),
    prev_quarter:Object.assign({label:qLabel,audits:qAudits.length},qPrev),
    cars:{total:cars.length,raised:raised.length,closed:closed.length,open:openNow.length,
      prev_raised:cars.filter(c=>inPrev(c.date_raised)).length,
      closed_same_month:closed.filter(c=>inMonth(c.date_raised)).length,
      prev_closed:cars.filter(c=>inPrev(c.close_date)).length,
      open_major:openMajor.length,with_due:withDue.length,overdue:overdue.length,
      median_age:ages.length?ages[Math.floor(ages.length/2)]:null,
      oldest_age:ages.length?ages[ages.length-1]:null,
      by_dep:carRows,
      open_dates:[...new Set(openNow.map(c=>c.date_raised&&ymd(c.date_raised)).filter(Boolean))].sort()},
    plan:{q:'Q'+q+' '+y,count:planQ.length,due_in_month:planDue.length,
      due_dates:[...new Set(planQ.map(p=>p.planned_date).filter(Boolean))].sort()}
  };

  /* site level: the closed quarter against this month */
  const qs={};
  const touch=name=>qs[name]=qs[name]||{q_audits:0,q_items:0,q_conf_items:0,m_audits:0,m_items:0,m_conf_items:0};
  qAudits.forEach(a=>{ const e=touch(siteName(a.site_id)); e.q_audits++;
    (byAudit[a.id]||[]).forEach(f=>{ if(CONF.indexOf(f.result)>=0){ e.q_items++; if(f.result==='conforming') e.q_conf_items++; } }); });
  monthAudits.forEach(a=>{ const e=touch(siteName(a.site_id)); e.m_audits++;
    (byAudit[a.id]||[]).forEach(f=>{ if(CONF.indexOf(f.result)>=0){ e.m_items++; if(f.result==='conforming') e.m_conf_items++; } }); });
  Object.keys(qs).forEach(k=>{ const e=qs[k]; e.q_conf=pct(e.q_conf_items,e.q_items); e.m_conf=pct(e.m_conf_items,e.m_items);
    e.delta=(e.q_conf!=null&&e.m_conf!=null)?Math.round((e.m_conf-e.q_conf)*10)/10:null; });
  m.quarter_sites=qs;

  m.analytics=analytics(data,month,asof,target);
  m.more=more(data,month,asof,target);

  /* ---- the colour rule ----
     Every bar is the one accent. Red is spent on two things only: the single weakest
     department row on the page, and any department that has got worse since the
     comparison period. Both are computed here so the screen, the PDF and the deck
     cannot disagree about which row is red. */
  const mvRows=m.analytics.movement.rows||[];
  const downIds={}; mvRows.forEach(r=>{ if(r.delta<0&&r.id!=null) downIds[r.id]=1; });
  let weak=null; rows.forEach(r=>{ if(r.conf==null) return; if(!weak||r.conf<weak.conf) weak=r; });
  rows.forEach(r=>{ r.down=!!downIds[r.dept_id]; r.weak=!!(weak&&r===weak); });
  m.risk={declining:Object.keys(downIds).map(Number),weakest:weak?weak.dept_id:null,
    weakest_row:weak,weakest_label:weak?(weak.dept+' at '+weak.site):null,
    any:!!(weak||mvRows.some(r=>r.delta<0))};

  /* ---- photo evidence: the photos array the app writes on a finding ---- */
  const photoRows=[];
  monthAudits.forEach(a=>(byAudit[a.id]||[]).slice().sort((x,z)=>(x.sn||0)-(z.sn||0)).forEach(f=>{
    const ps=(f.photos||[]).filter(Boolean); if(!ps.length) return;
    photoRows.push({point:f.audit_point||'',dept:depName(a.department_id),site:siteName(a.site_id),
      date:ymd(a.audit_date),result:f.result||'',
      car_no:f.car_no||((carByFinding[f.id]||{}).car_no)||'',photos:ps});
  }));
  m.photos=photoRows;
  m.photos_count=photoRows.reduce((n,p)=>n+p.photos.length,0);
  m.target_pct=Math.round(target);
  m.sections=resolveSections(opts&&opts.sections);
  m.recommendations=recommendations(m);
  m.narrative=narrative(m);
  return m;
}

function recommendations(m){
  const c=m.cars, out=[];
  if(c.open){
    const sites=[...new Set(m.minors.concat(m.majors).map(x=>x.site))];
    out.push('Close the '+c.open+' open CAR'+(c.open===1?'':'s')+' raised on '
      +joinList(c.open_dates.map(dayMonth),' and ')+(sites.length?' at '+joinList(sites,' and '):'')
      +'; '+(c.open===1?'it is':'they are')+' the whole backlog'
      +(c.oldest_age!=null&&c.oldest_age<=31?' and none is older than a month':'')+'.');
  }
  if(c.with_due===0&&c.open) out.push('Put an action date on every open CAR. Without one, overdue cannot be measured and the next report will say the same thing.');
  if(m.not_audited.length) out.push('Cover the process departments at the audited sites that had no audit in '+m.period.label+': '+m.not_audited.join(', ')+'.');
  if(m.plan.count) out.push('Confirm the '+m.plan.count+' audits dated '+joinList(m.plan.due_dates.map(longDate),', ')+' in the '+m.plan.q+' plan actually ran; the next report opens with that answer.');
  return out;
}

function narrative(m){
  const t=m.totals, c=m.cars, n={};
  if(!m.audits_count){
    n.summary=[
      'No internal audit was recorded in '+m.period.label+'. The database holds '+(m.all_audits||'')+' audits in total, none of them dated inside this month, so this report states the gap rather than printing a score.',
      'Conformity cannot be measured for a month with no audited points, so no figure is given for '+m.period.label+'. The last quarter with audits was '+m.prev_quarter.label+' at '+fp(m.prev_quarter.conf)+' across '+m.prev_quarter.audits+' audits.',
      'No major or minor nonconformity was raised, because no checklist was run.',
      c.raised+' corrective action requests were raised in the month and '+c.closed+' were closed. '+c.open+' remain open at the report date'+(c.open?(c.with_due===0?', none of them carrying a due date, so overdue cannot be counted':'')+'.':'.')
    ];
    n.departments=[];
    n.cars=c.open?['The open backlog is '+c.open+' CARs carried from earlier rounds; nothing was raised in '+m.period.label+'.'+(c.with_due===0?' No open CAR has an action date recorded, so this report does not claim an overdue figure.':'')]:['No CAR is open and none was raised in '+m.period.label+'.'];
    n.comparison=[
      m.prev_month.audits===0?(m.prev_month.label+': no audits were recorded either.'):(m.prev_month.label+': '+m.prev_month.audits+' audits, conformity '+fp(m.prev_month.conf)+'.'),
      m.prev_quarter.label+': '+m.prev_quarter.audits+' audits, '+m.prev_quarter.items+' points, conformity '+fp(m.prev_quarter.conf)+'.'
    ];
    n.plan=(m.plan.due_in_month===0&&m.plan.count)
      ? ('The '+m.plan.q+' audit plan holds '+m.plan.count+' planned audits'+(m.plan.due_dates.length?', all dated '+joinList(m.plan.due_dates.map(longDate),', '):'')+'. None of them fell due inside '+m.period.label+'.')
      : (m.plan.due_in_month+' of '+m.plan.count+' planned audits fell due inside '+m.period.label+'.');
    n.closing=[
      m.period.label+' has no audit on record. That is a fact about the month, not a gap in this report: the pages that follow show what the database holds for the periods either side of it.',
      'With no audited points there is no conformity figure and no finding to list. The last measured result was '+m.prev_quarter.label+' at '+fp(m.prev_quarter.conf)+' across '+m.prev_quarter.audits+' audits.',
      c.open?(c.open+' CARs are still open from earlier rounds; '+c.closed+' were closed in '+m.period.label+'.'):'No CAR is open at the report date.',
      'The next report should open with the audits that were due in the gap, and whether they ran.'
    ];
    n.not_audited='';
    return n;
  }
  const sites=joinList(m.sites,' and ')||'no site';
  const dates=joinList(m.audit_dates.map(dayMonth),' and ');
  const pm=m.prev_month, pq=m.prev_quarter;

  n.summary=[
    m.audits_count+' internal audits ran in '+m.period.label+', at '+sites+', on '+dates+'. '+t.items
      +' audit points were checked: '+t.conforming+' conformed, '+t.minor+' were minor nonconformities and '+t.major+' were major.',
    'Conformity for the month is '+fp(t.conf)+', against a target of '+Math.round(m.target)+'%.'
      +(pq.conf!=null&&t.conf!=null?(' The previous quarter closed at '+fp(pq.conf)+', so the month is '
        +Math.abs(Math.round((t.conf-pq.conf)*10)/10)+' points '+(t.conf>=pq.conf?'ahead':'behind')+' on '
        +t.items+' points checked against '+pq.items+'.'):'')
      +(pm.audits===0?(' '+pm.label+' had no audits, so there is no month-on-month comparison.'):''),
    m.majors.length
      ? ('All '+words(t.major)+' major nonconformities were raised on '+dayMonth(m.majors[0].date)+', in '
         +[...new Set(m.majors.map(x=>x.dept))].sort().join(', ')+'.')
      : 'No major nonconformity was raised this month.',
    c.raised+' corrective action requests were raised in the month and '+c.closed+' were closed. '+c.open
      +' remain open'+(c.open===1?'':'')+(c.open?', all of them '+(c.open_major?'mixed, '+c.open_major+' major':'minor'):'')+'.'
      +(c.with_due===0&&c.open?' None of the open CARs carries a due date, so overdue cannot be counted; that is a data gap to close before the next cycle.':'')
  ];

  const worst=m.rows.slice().sort((a,b)=>(a.conf==null?999:a.conf)-(b.conf==null?999:b.conf));
  const best=m.rows.slice().sort((a,b)=>(b.conf==null?-1:b.conf)-(a.conf==null?-1:a.conf));
  const parts=[];
  if(worst.length) parts.push('The weakest result is '+worst[0].dept+' at '+worst[0].site+', '+fp(worst[0].conf)+' on '+worst[0].items+' points ('+worst[0].minor+' minor, '+worst[0].major+' major).');
  if(best.length&&(!worst.length||best[0].dept!==worst[0].dept)) parts.push('The strongest is '+best[0].dept+' at '+best[0].site+', '+fp(best[0].conf)+' on '+best[0].items+' points.');
  const ss=Object.keys(m.by_site).sort((a,b)=>(m.by_site[a].conf==null?999:m.by_site[a].conf)-(m.by_site[b].conf==null?999:m.by_site[b].conf));
  if(ss.length>1){ const lo=m.by_site[ss[0]], hi=m.by_site[ss[ss.length-1]];
    parts.push('Between sites, '+ss[0]+' sits at '+fp(lo.conf)+' across '+lo.audits+' audits and '+ss[ss.length-1]+' at '+fp(hi.conf)+' across '+hi.audits+'.'); }
  n.departments=parts;

  if(m.not_audited.length) n.not_audited=m.not_audited.length+' process departments set up for the audited sites had no audit this month: '+m.not_audited.join(', ')+'.';

  n.cars=[];
  if(c.open) n.cars.push('The open backlog is '+c.open+' CARs'+(c.open_major?', '+c.open_major+' of them major':', all minor')+', raised on '
    +joinList(c.open_dates.map(dayMonth),', ')+'. The oldest has been open '+c.oldest_age+' days at the report date and the median '+c.median_age+' days.');
  if(c.with_due===0&&c.open) n.cars.push('No open CAR has an action date recorded, so this report does not claim an overdue figure. Setting a due date on each open CAR is the single change that would make the next report stronger.');
  if(c.closed){
    const same=c.closed_same_month||0;
    n.cars.push(same===c.closed
      ? ('All '+c.closed+' CARs closed in '+m.period.label+' were raised that same month; the '+pq.label+' round\'s CARs were all closed by the end of '+pm.label+'.')
      : ('Of the '+c.closed+' CARs closed in '+m.period.label+', '+same+' were raised that same month and '+(c.closed-same)+' carried over from earlier rounds.'));
  }
  if(c.by_dep.length) n.cars.push(c.by_dep[0][0]+' holds the largest share of the backlog, '+c.by_dep[0][1].n+' CARs, oldest '+c.by_dep[0][1].oldest+' days.');

  n.comparison=[
    pm.audits===0 ? (pm.label+': no audits were recorded, so there is nothing to compare against.')
      : (pm.label+': '+pm.audits+' audits, conformity '+fp(pm.conf)+'.'),
    pq.label+': '+pq.audits+' audits, '+pq.items+' points, conformity '+fp(pq.conf)
      +(t.conf!=null&&pq.conf!=null?('. '+m.period.label+' is '+Math.abs(Math.round((t.conf-pq.conf)*10)/10)+' points '+(t.conf>=pq.conf?'higher':'lower')+'.'):'.')
  ];

  n.plan = (m.plan.due_in_month===0&&m.plan.count)
    ? ('The '+m.plan.q+' audit plan holds '+m.plan.count+' planned audits'+(m.plan.due_dates.length?', all dated '+joinList(m.plan.due_dates.map(longDate),', '):'')+'. None of them fell due inside '+m.period.label+'.')
    : (m.plan.due_in_month+' of '+m.plan.count+' planned audits fell due inside '+m.period.label+'.');

  const gaps=[];
  if(pm.audits===0) gaps.push(pm.label+' had no audits');
  if(c.with_due===0&&c.open) gaps.push('no open CAR carries a due date');
  if(m.not_audited.length) gaps.push(words(m.not_audited.length)+' process departments at the audited sites were not covered this month');
  n.closing=[
    m.period.label+' put '+t.items+' audit points under review across '+m.audits_count+' audits and '+words(m.sites.length)+' site'+(m.sites.length===1?'':'s')+'. Conformity of '+fp(t.conf)+' is the honest starting line for the quarter: it is measured, not estimated'
      +(pq.conf!=null&&t.conf!=null?', and it is '+Math.abs(Math.round((t.conf-pq.conf)*10)/10)+' points above the '+pq.label+' result':'.'),
    'The weight sits in the minor findings: '+t.minor+' of '+t.items+' points failed, and '+c.open+' corrective actions are still open. Closing them is the work of the next month, not new audits.',
    t.major ? ('All '+t.major+' majors carry their own CARs and '+m.majors_closed+' of them '+(m.majors_closed===1?'is':'are')+' already closed.')
            : 'No major was raised this month.',
    'The report states plainly where the data is thin: '+(gaps.length?joinList(gaps,', and '):'nothing had to be left out')+'.'
  ];
  return n;
}


/* ---------- the dashboard's analyses, computed here from the same rows ----------
   Every figure below uses the dashboard's own definitions, so a chart in the report
   and the same chart on screen cannot disagree:
   conformity = conforming / (conforming + minor + major); a point is a nonconformity
   when its result is minor, major, or a value the form no longer offers; ages are
   whole days to the report date; movement only counts a process with at least three
   audited points in both months; a cell exists only where the process belongs to the
   site and an audit ran. */
const MON_S=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const RES_KNOWN={'conforming':1,'na':1,'ofi':1,'minor':1,'major':1};
const resNorm=r=>String(r==null?'':r).trim().toLowerCase();
const isNCres=r=>{ const v=resNorm(r); return v==='minor'||v==='major'||(v!==''&&!RES_KNOWN[v]); };
const isUncRes=r=>{ const v=resNorm(r); return v!==''&&!RES_KNOWN[v]; };
const scOf=fs=>{ const c=fs.filter(f=>f.result==='conforming').length, n=fs.filter(f=>isNCres(f.result)).length;
  return (c+n)?Math.round(c*1000/(c+n))/10:null; };
const normPt=s=>String(s||'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const clipT=(s,n)=>{ s=String(s||'').replace(/\s+/g,' ').trim(); return s.length>n?s.slice(0,n-1).replace(/[,;:.\s]+$/,'')+'…':s; };
const pKey=iso=>{ const y=+iso.slice(0,4), mo=+iso.slice(5,7); return y*12+(mo-1); };
const pLabel=k=>MONTHS[k%12]+' '+Math.floor(k/12);
const pShort=k=>MON_S[k%12]+' '+Math.floor(k/12);
const plural=(n,w)=>n+' '+w+(n===1?'':'s');
const pEnd=k=>{ const y=Math.floor(k/12), mo=(k%12)+1; return iso(new Date(y,mo,0)); };

function analytics(data, month, asOf, target){
  const y=+month.slice(0,4), mo=+month.slice(5,7);
  const cur=pKey(month+'-01'), prev=cur-1;
  const asof=asOf||iso(new Date());
  const sitesById={}, depsById={};
  (data.sites||[]).forEach(s=>sitesById[s.id]=s);
  (data.departments||[]).forEach(d=>depsById[d.id]=d);
  const siteName=id=>(sitesById[id]&&sitesById[id].name)||('Site '+id);
  const depName=id=>(depsById[id]&&depsById[id].name)||('Department '+id);
  const audits=data.audits||[], findings=data.findings||[], cars=data.cars||[];
  const auditById={}; audits.forEach(a=>auditById[a.id]=a);
  const fsOfMonth=k=>findings.filter(f=>{ const a=auditById[f.audit_id]; return a&&a.audit_date&&pKey(a.audit_date)===k; });
  const audOfMonth=k=>audits.filter(a=>a.audit_date&&pKey(a.audit_date)===k);

  /* 1. conformity trend: six months ending with this one, gaps kept as gaps */
  const trendPts=[];
  for(let i=5;i>=0;i--){ const k=cur-i; const fs=fsOfMonth(k);
    trendPts.push({key:k,label:pShort(k),full:pLabel(k),value:scOf(fs),points:fs.length}); }
  const tVals=trendPts.filter(p=>p.value!=null);
  const trendAvg=tVals.length?Math.round(tVals.reduce((s,p)=>s+p.value,0)/tVals.length*10)/10:null;
  const lastTwo=tVals.slice(-2);
  const trend={
    points:trendPts, target:Math.round(target), avg:trendAvg,
    scored:tVals.length,
    empty:tVals.length===0,
    line: !tVals.length
      ? 'No month in the last six has an audited point, so there is no trend to draw.'
      : (()=>{
          const last=tVals[tVals.length-1];
          const before=trendPts.filter(p=>p.key<last.key&&p.value!=null).slice(-1)[0];
          const prevMonthHad=trendPts.some(p=>p.key===last.key-1&&p.value!=null);
          if(prevMonthHad){
            const pv=trendPts.filter(p=>p.key===last.key-1)[0];
            return pv.value===last.value
              ? (last.full+' is level with '+pv.full+' at '+last.value+'%, against a target of '+Math.round(target)+'%.')
              : (last.full+' is '+Math.round(Math.abs(last.value-pv.value)*10)/10+' points '
                 +(last.value>pv.value?'above':'below')+' '+pv.full+', at '+last.value+'% against a target of '+Math.round(target)+'%.');
          }
          return last.full+' sits at '+last.value+'%, against a target of '+Math.round(target)+'%; the month before it had no audit to compare with'
            +(before?', so the last comparison point is '+before.full+' at '+before.value+'%.':'.');
        })()
  };

  /* 2. the split of the audited points */
  const curF=fsOfMonth(cur);
  const split={conforming:0,minor:0,major:0,unclassified:0,total:0};
  curF.forEach(f=>{ if(f.result==='conforming') split.conforming++;
    else if(f.result==='minor') split.minor++;
    else if(f.result==='major') split.major++;
    else if(isUncRes(f.result)) split.unclassified++; });
  split.total=split.conforming+split.minor+split.major+split.unclassified;
  split.conf=split.total?Math.round(split.conforming*1000/split.total)/10:null;
  split.empty=!split.total;
  split.line= split.empty
    ? 'No audit point was recorded in '+pLabel(cur)+', so there is nothing to split.'
    : (split.conforming+' of '+split.total+' points conformed ('+split.conf+'%); '
      +split.minor+' were minor'+(split.major?', '+split.major+' major':' and none was major')
      +(split.unclassified?', '+split.unclassified+' unclassified':'')+'.');

  /* 3. CAR ageing and the open backlog at the report date */
  const openCars=cars.filter(c=>c.date_raised&&c.date_raised<=asof&&(!c.close_date||c.close_date>asof));
  const closedInMonth=cars.filter(c=>c.close_date&&pKey(c.close_date)===cur);
  const ageDays=c=>c.date_raised?days(c.date_raised,asof):0;
  const ages=openCars.map(ageDays);
  const bands=[['0-30 days',ages.filter(d=>d<=30).length],['31-60 days',ages.filter(d=>d>30&&d<=60).length],
               ['61-90 days',ages.filter(d=>d>60&&d<=90).length],['over 90 days',ages.filter(d=>d>90).length]];
  const overdue=openCars.filter(c=>c.action_date&&c.action_date<asof).length;
  const withDue=openCars.filter(c=>c.action_date).length;
  const oldest=ages.length?Math.max(...ages):null;
  const ageing={bands, open:openCars.length, closed:closedInMonth.length, overdue, with_due:withDue,
    oldest, empty:!openCars.length&&!closedInMonth.length,
    line: (!openCars.length&&!closedInMonth.length)
      ? 'No corrective action is open at the report date and none closed in '+pLabel(cur)+'.'
      : (openCars.length
          ? (overdue? overdue+' of the '+openCars.length+' open CARs are past their action date; the oldest has waited '+oldest+' days.'
                    : (withDue? 'None of the '+openCars.length+' open CARs is past its action date; the oldest has waited '+oldest+' days.'
                              : openCars.length+' CARs are open, the oldest '+oldest+' days, and none carries an action date, so overdue cannot be counted.'))
          : 'No CAR is open; '+closedInMonth.length+' closed in '+pLabel(cur)+'.') };

  /* 4. process by site, this month */
  const curAud=audOfMonth(cur);
  const sitesIn=[...new Set(curAud.map(a=>a.site_id))].map(id=>({id,name:siteName(id)}))
    .sort((a,b)=>(sitesById[a.id]&&sitesById[a.id].id||0)-(sitesById[b.id]&&sitesById[b.id].id||0));
  const depsIn=[...new Set(curAud.map(a=>a.department_id))].map(id=>depsById[id]||{id,name:depName(id)})
    .sort((a,b)=>(a.sort||0)-(b.sort||0)||a.id-b.id);
  const cellOf=(dep,site)=>{ const fs=curF.filter(f=>{ const a=auditById[f.audit_id];
    return a&&a.department_id===dep.id&&a.site_id===site.id; }); return fs.length?scOf(fs):null; };
  const belongs=(dep,site)=>!dep.site_ids||dep.site_ids.indexOf(site.id)>=0;
  const matrix={rows:sitesIn.map(s=>({id:s.id,label:shortSiteName(s.name),
      cells:depsIn.map(d=>{ const off=!belongs(d,s); return {label:procLabel(d),off,value:off?null:cellOf(d,s)}; })})),
    cols:depsIn.map(d=>({id:d.id,label:procLabel(d)})), empty:!curAud.length};
  matrix.legend=[{v:90,label:'90+'},{v:75,label:'75-89'},{v:65,label:'65-74'},{v:55,label:'55-64'},{v:0,label:'under 55'}];
  const scored=[];
  matrix.rows.forEach(r=>r.cells.forEach(c=>{ if(!c.off&&c.value!=null) scored.push({site:r.label,proc:c.label,v:c.value}); }));
  const lowest=scored.length?Math.min(...scored.map(x=>x.v)):null;
  const lowCells=scored.filter(x=>x.v===lowest);
  matrix.line = !curAud.length ? 'No audit ran in '+pLabel(cur)+', so there is no process-by-site view.'
    : !scored.length ? 'No process carried a scored point in '+pLabel(cur)+'.'
    : (lowCells.length===1
        ? ('The weakest cell is '+lowCells[0].proc+' at '+lowCells[0].site+', '+lowCells[0].v+'%; the strongest is '
           +Math.max(...scored.map(x=>x.v))+'%.')
        : (lowCells.map(x=>x.proc+' at '+x.site).join(', ')+' sit level at the bottom on '+lowest+'%.'));

  /* 5. movement against the previous period, per process. The comparison period is the
     most recent month before this one that holds an audit, and the line names it, so a
     quiet month is skipped rather than reported as "nothing moved". */
  const prevK=(()=>{ const ks=[...new Set(audits.map(a=>a.audit_date&&pKey(a.audit_date)).filter(k=>k!=null&&k<cur))].sort((a,b)=>b-a);
    return ks.length?ks[0]:null; })();
  const prevF=prevK==null?[]:fsOfMonth(prevK);
  const prevLbl=prevK==null?'':pLabel(prevK);
  const mvAll=depsIn.map(d=>{
    const cf=curF.filter(f=>{ const a=auditById[f.audit_id]; return a&&a.department_id===d.id; });
    const pf=prevF.filter(f=>{ const a=auditById[f.audit_id]; return a&&a.department_id===d.id; });
    const cs=scOf(cf), ps=scOf(pf);
    if(cf.length<3||pf.length<3||cs==null||ps==null) return null;
    return {id:d.id,name:procLabel(d),delta:Math.round((cs-ps)*10)/10,cs,ps};
  }).filter(x=>x&&x.delta!==0).sort((a,b)=>Math.abs(b.delta)-Math.abs(a.delta));
  const mvTop=mvAll.slice(0,8);
  const gains=mvAll.filter(x=>x.delta>0).length, falls=mvAll.filter(x=>x.delta<0).length;
  const movement={rows:mvTop,hidden:mvAll.length-mvTop.length,gains,falls,unit:'process',
    max:Math.max(10,...mvTop.map(x=>Math.abs(x.delta))),
    empty:!mvTop.length,
    against:prevLbl,
    line: mvTop.length
      ? ((prevK!==cur-1?'The month before '+pLabel(cur)+' had no audit, so this compares with '+prevLbl+'. ':'')
        +(gains&&falls? plural(gains,'process')+' up, '+falls+' down against '+prevLbl+'.'
        : gains? plural(gains,'process')+' up, none down against '+prevLbl+'.'
        : 'None up, '+plural(falls,'process')+' down against '+prevLbl+'.'))
      : (prevK==null? 'No audit ran before '+pLabel(cur)+', so there is no earlier period to measure movement against.'
        : 'No process carried three audited points in both '+pLabel(cur)+' and '+prevLbl+', so no movement can be measured.')};

  /* 6. findings that repeat across months */
  const groups=new Map();
  findings.forEach(f=>{ if(!isNCres(f.result)) return; const a=auditById[f.audit_id]; if(!a||!a.audit_date) return;
    const k=a.site_id+'|'+a.department_id+'|'+normPt(f.audit_point);
    if(!groups.has(k)) groups.set(k,{text:f.audit_point,site:a.site_id,dep:a.department_id,items:[]});
    groups.get(k).items.push({f,a,k:pKey(a.audit_date)}); });
  const reps=[...groups.values()].map(g=>{ const ks=[...new Set(g.items.map(i=>i.k))].sort((a,b)=>a-b);
    return {text:g.text,site:g.site,dep:g.dep,months:ks,last:ks[ks.length-1],n:g.items.length}; });
  const repsNow=reps.filter(r=>r.last===cur&&r.months.length>=2).sort((a,b)=>b.months.length-a.months.length||b.n-a.n);
  const repTop=repsNow.slice(0,5);
  const repeats={rows:repTop.map(r=>({text:clipT(r.text,70),full:r.text,months:r.months.length,site:siteName(r.site),dept:depName(r.dep)})),
    hidden:repsNow.length-repTop.length, empty:!repTop.length,
    line: repTop.length
      ? (repsNow.length+(repsNow.length===1?' finding repeats':' findings repeat')+' across months; the worst has failed in '+repTop[0].months+' of them.')
      : (curF.length? 'No finding in '+pLabel(cur)+' repeats one raised in an earlier month.' : 'No audit ran in '+pLabel(cur)+', so no repeat can be found.')};

  /* 7. open CARs by the department that holds them */
  const m=new Map();
  openCars.forEach(c=>{ const k=String(c.department_id); let r=m.get(k);
    if(!r){ r={name:depName(c.department_id),n:0,oldest:0}; m.set(k,r); }
    r.n++; const ag=ageDays(c); if(ag>r.oldest) r.oldest=ag; });
  const carDep=[...m.values()].sort((a,b)=>b.n-a.n||b.oldest-a.oldest);
  const cdTop=carDep.slice(0,6);
  const cdOldest=carDep.length?Math.max(...carDep.map(d=>d.oldest)):null;
  const cdOldDept=carDep.slice().sort((a,b)=>b.oldest-a.oldest)[0];
  const byDept={rows:cdTop,hidden:carDep.length-cdTop.length,total:openCars.length,max:Math.max(1,...carDep.map(d=>d.n)),
    empty:!cdTop.length,
    line: !carDep.length ? 'No corrective action is open, so no department holds a backlog.'
      : carDep.length===1 ? ('Every open CAR sits with '+carDep[0].name+'; the oldest has waited '+carDep[0].oldest+' days.')
      : (carDep[0].name===cdOldDept.name
          ? (carDep[0].name+' holds most ('+carDep[0].n+'); its oldest has waited '+cdOldest+' days.')
          : (carDep[0].name+' holds most ('+carDep[0].n+'); '+cdOldDept.name+' has the oldest, '+cdOldest+' days.'))};

  return {trend,split,ageing,matrix,movement,repeats,byDept,
    colour:v=>v>=85?'#0b7a68':v>=75?'#2fae97':v>=65?'#6ec6b5':v>=55?'#a8dcd1':'#cfe9e3'};
}
function shortSiteName(n){
  if(n==='Galleria40') return 'G40 Mall';
  if(n==='Edge Galleria40') return 'G40 Edge';
  return String(n).replace(/^Edge\s+/,'');
}
const PROC_LBL={LF:'Lost & found',LS:'Leasing',SH:'SP housekeeping',SM:'SP maintenance',PC:'Procurement',BP:'Edge process',MK:'Marketing',EM:'Energy mgmt',PI:'Inspection',HO:'Handover',MO:'Move-outs',SC:'Scrap',OM:'Op. manual',GT:'Grease trap',TG:'Relations',RD:'RDD',PK:'Parking',SE:'Security',ITP:'IT'};
function procLabel(d){ return PROC_LBL[d.code]||d.name||d.code||('Department '+d.id); }


/* ---------- what the report can carry ----------
   One list, used by the picker in the app and by both renderers. A section that cannot be
   produced from the data is not in this list at all, so the picker can never offer a
   choice that prints nothing. Cover, summary and the closing read are structural: they
   are not sections and cannot be switched off. */
const SECTIONS=[
  {k:'res',label:'Results by department',group:'Pages',tab:'results'},
  {k:'nc',label:'Nonconformities',group:'Pages',tab:'results'},
  {k:'cars',label:'CAR status',group:'Pages',tab:'actions'},
  {k:'cmp',label:'Against the previous period',group:'Pages',tab:'compare'},
  {k:'photos',label:'Photo evidence',group:'Pages',tab:'evidence',off:true},
  {k:'trend',label:'Conformity against the target',group:'Analyses',tab:'analysis'},
  {k:'split',label:'How the audited points fell',group:'Analyses',tab:'analysis'},
  {k:'matrix',label:'Process by site',group:'Analyses',tab:'analysis'},
  {k:'movement',label:'Movement since the previous period',group:'Analyses',tab:'analysis'},
  {k:'repeats',label:'Repeat findings',group:'Analyses',tab:'analysis'},
  {k:'ageing',label:'CAR ageing',group:'Analyses',tab:'actions'},
  {k:'bydept',label:'Open CARs by department',group:'Analyses',tab:'actions'},
  {k:'plan',label:'Audit plan completion',group:'Analyses',tab:'evidence'},
  {k:'qoq',label:'Quarter against quarter',group:'Analyses',tab:'compare'},
  {k:'rank',label:'Department ranking across sites',group:'Analyses',tab:'compare'},
  {k:'closure',label:'CAR closures over time',group:'Analyses',tab:'actions'},
  {k:'sites',label:'Site against site',group:'Analyses',tab:'compare'},
  {k:'closeavg',label:'Average time to close a CAR',group:'Analyses',tab:'actions'}
];
/* the tabs the page is read through; a tab only appears when it still holds a section */
const TABS=[
  {k:'results',label:'Results'},
  {k:'analysis',label:'Analyses'},
  {k:'actions',label:'Corrective actions'},
  {k:'compare',label:'Comparison'},
  {k:'evidence',label:'Plan and evidence'}
];
const SECTION_KEYS=SECTIONS.map(x=>x.k);
function resolveSections(pick){
  const out={};
  SECTION_KEYS.forEach(k=>{ out[k]=!(pick&&pick[k]===false); });
  return out;
}

/* ---------- the analyses that need the quarter and the whole history ---------- */
function more(data, month, asOf, target){
  const audits=(data.audits||[]).slice(), findings=(data.findings||[]).slice(), cars=(data.cars||[]).slice();
  const sites=data.sites||[], deps=data.departments||[];
  const siteName=id=>{ const s=sites.find(x=>String(x.id)===String(id)); return s?s.name:'Site '+id; };
  const depName=id=>{ const d=deps.find(x=>String(x.id)===String(id)); return d?d.name:'Department '+id; };
  const auditById={}; audits.forEach(a=>auditById[a.id]=a);
  const fsOf=ids=>findings.filter(f=>ids.has(f.audit_id));
  const conf=fs=>scOf(fs);
  const [yy,mm]=month.split('-').map(Number);
  const q=Math.floor((mm-1)/3)+1;
  const qStart=iso(new Date(yy,(q-1)*3,1)), qEnd=iso(new Date(yy,(q-1)*3+3,0));
  const pQ=q===1?4:q-1, pY=q===1?yy-1:yy;
  const pqStart=iso(new Date(pY,(pQ-1)*3,1)), pqEnd=iso(new Date(pY,(pQ-1)*3+3,0));
  const qLbl='Q'+q+' '+yy, pQLbl='Q'+pQ+' '+pY;
  const inQ=(d,s,e)=>d&&d>=s&&d<=e&&d<=asOf;

  /* 1. audit plan completion: what the quarter planned, per site, against what ran */
  const planRows=(data.audit_plan||[]).filter(p=>p.year===yy&&p.quarter===q);
  const qAud=audits.filter(a=>inQ(a.audit_date,qStart,qEnd));
  const pair=a=>String(a.site_id)+'|'+String(a.department_id);
  const ranPairs=new Set(qAud.map(pair));
  const planPairs=new Set(planRows.map(p=>String(p.site_id)+'|'+String(p.department_id)));
  const planDone=planRows.filter(p=>ranPairs.has(String(p.site_id)+'|'+String(p.department_id)));
  const extra=qAud.filter(a=>!planPairs.has(pair(a)));
  const dueDates=[...new Set(planRows.map(p=>p.planned_date).filter(Boolean))].sort();
  const planSites=[...new Set(planRows.map(p=>String(p.site_id)))];
  const plan={
    q:qLbl, planned:planRows.length, done:planDone.length, extra:extra.length,
    due:dueDates.length===1?longDate(dueDates[0]):null, dueDates,
    rows:planSites.map(id=>({site:siteName(id),
      planned:planRows.filter(p=>String(p.site_id)===id).length,
      done:planDone.filter(p=>String(p.site_id)===id).length})),
    empty:!planRows.length,
    line: !planRows.length
      ? 'No audit plan is recorded for '+qLbl+', so planned against done cannot be measured.'
      : (planDone.length===0
          ? ('None of the '+plural(planRows.length,'audit')+' in the '+qLbl+' plan'+(dueDates.length===1?' dated '+longDate(dueDates[0]):'')
             +' has run by '+longDate(asOf)+'; '+plural(qAud.length,'audit')+' ran outside the plan.')
          : (planDone.length+' of the '+plural(planRows.length,'planned audit')+' ran by '+longDate(asOf)
             +(extra.length?'; '+plural(extra.length,'audit')+' ran outside the plan.':'.')))
  };

  /* 2. quarter against quarter */
  const mk=qAuds=>{ const fs=fsOf(new Set(qAuds.map(a=>a.id)));
    return {audits:qAuds.length, points:fs.filter(f=>CONF.indexOf(f.result)>=0).length,
      conf:scOf(fs), nc:fs.filter(f=>isNCres(f.result)).length,
      carsClosed:cars.filter(c=>c.close_date&&inQ(c.close_date,qStart,qEnd)).length}; };
  const cq=mk(qAud), pq=mk(audits.filter(a=>inQ(a.audit_date,pqStart,pqEnd)));
  const qoq={cur:qLbl,prev:pQLbl,curV:cq,prevV:pq,
    rows:[['Audits',cq.audits,pq.audits],['Audited points',cq.points,pq.points],
      ['Conformity',fp(cq.conf),fp(pq.conf)],['Nonconformities',cq.nc,pq.nc],['CARs closed',cq.carsClosed,pq.carsClosed]],
    empty:!cq.audits&&!pq.audits,
    line: (!cq.audits&&!pq.audits) ? 'Neither '+qLbl+' nor '+pQLbl+' holds an audit, so there is nothing to compare.'
      : !cq.audits ? (pQLbl+' ran '+plural(pq.audits,'audit')+' at '+fp(pq.conf)+'; '+qLbl+' had none by '+longDate(asOf)+'.')
      : !pq.audits ? (qLbl+' is at '+fp(cq.conf)+' over '+plural(cq.points,'point')+'; '+pQLbl+' held no audit.')
      : (qLbl+' is at '+fp(cq.conf)+' over '+plural(cq.points,'point')+', against '+fp(pq.conf)+' in '+pQLbl+'.')};

  /* 3. departments ranked across the sites that audited them */
  const mAud=audits.filter(a=>a.audit_date&&a.audit_date.slice(0,7)===month);
  const depMap=new Map();
  mAud.forEach(a=>{ const k=String(a.department_id); let r=depMap.get(k);
    if(!r){ r={name:depName(a.department_id),sites:new Set(),items:0,conf:null,fs:[]}; depMap.set(k,r); }
    r.sites.add(a.site_id); });
  const depFs=new Map();
  mAud.forEach(a=>{ const k=String(a.department_id); const fs=(depFs.get(k)||[]); 
    findings.filter(f=>f.audit_id===a.id).forEach(f=>fs.push(f)); depFs.set(k,fs); });
  const rankAll=[...depMap.entries()].map(([k,r])=>{ const fs=depFs.get(k)||[];
    return {name:r.name,conf:scOf(fs),points:fs.filter(f=>CONF.indexOf(f.result)>=0).length,sites:r.sites.size}; })
    .filter(r=>r.conf!=null).sort((a,b)=>b.conf-a.conf||b.points-a.points);
  const rank={rows:rankAll.slice(0,10),hidden:Math.max(0,rankAll.length-10),empty:!rankAll.length,
    line: !rankAll.length ? 'No department carried a scored point in '+pLabel(pKey(month+'-01'))+', so nothing can be ranked.'
      : rankAll.length===1 ? (rankAll[0].name+' is the only department scored this month, at '+fp(rankAll[0].conf)+'.')
      : (rankAll[0].name+' leads at '+fp(rankAll[0].conf)+'; '+rankAll[rankAll.length-1].name+' is lowest at '+fp(rankAll[rankAll.length-1].conf)+'.')};

  /* 4. CAR closures month by month */
  const mStart=pKey(month+'-01');
  const months=[]; for(let i=5;i>=0;i--) months.push(mStart-i);
  const closRows=months.map(k=>({k,label:pShort(k),
    closed:cars.filter(c=>c.close_date&&pKey(c.close_date)===k&&c.close_date<=asOf).length,
    raised:cars.filter(c=>c.date_raised&&pKey(c.date_raised)===k&&c.date_raised<=asOf).length}));
  const closedNow=closRows[closRows.length-1].closed, raisedNow=closRows[closRows.length-1].raised;
  const closedAll=closRows.reduce((a,b)=>a+b.closed,0);
  const closure={rows:closRows,max:Math.max(1,...closRows.map(r=>Math.max(r.closed,r.raised))),
    empty:!closedAll&&!closRows.some(r=>r.raised),
    line: (!closedAll&&!closRows.some(r=>r.raised)) ? 'No CAR was raised or closed in the six months to '+pLabel(mStart)+'.'
      : (plural(closedNow,'CAR')+' closed in '+pLabel(mStart)+' against '+raisedNow+' raised; '+closedAll+' closed over the six months shown.')};

  /* 5. site against site */
  const siteMap=new Map();
  mAud.forEach(a=>{ const k=String(a.site_id); if(!siteMap.has(k)) siteMap.set(k,[]); });
  const siteRows=[...siteMap.keys()].map(id=>{ const ids=new Set(mAud.filter(a=>String(a.site_id)===id).map(a=>a.id));
    const fs=fsOf(ids); const open=cars.filter(c=>String(c.site_id)===id&&c.status==='open');
    return {site:siteName(id),audits:ids.size,conf:scOf(fs),
      points:fs.filter(f=>CONF.indexOf(f.result)>=0).length,
      nc:fs.filter(f=>isNCres(f.result)).length,open:open.length}; }).sort((a,b)=>(b.conf==null?-1:b.conf)-(a.conf==null?-1:a.conf));
  const siteC=siteRows.filter(r=>r.conf!=null);
  const siteCmp={rows:siteRows,empty:!siteRows.length,
    line: !siteRows.length ? 'No site was audited in '+pLabel(mStart)+', so there is nothing to compare.'
      : siteC.length<2 ? (siteRows[0].site+' is the only site audited this month, at '+fp(siteRows[0].conf)+'.')
      : (siteC[0].site+' leads at '+fp(siteC[0].conf)+'; '+siteC[siteC.length-1].site+' is lowest at '+fp(siteC[siteC.length-1].conf)+'.')};

  /* 6. how long a CAR takes to close */
  const done=cars.filter(c=>c.close_date&&c.date_raised&&c.close_date<=asOf);
  const durs=done.map(c=>days(ymd(c.date_raised),ymd(c.close_date))).filter(x=>x>=0).sort((a,b)=>a-b);
  const avg=durs.length?Math.round(durs.reduce((a,b)=>a+b,0)/durs.length*10)/10:null;
  const med=durs.length?durs[Math.floor(durs.length/2)]:null;
  const closeavg={n:durs.length,avg,med,fast:durs.length?durs[0]:null,slow:durs.length?durs[durs.length-1]:null,
    empty:!durs.length,
    line: !durs.length ? 'No CAR carries both a raised date and a close date, so closure time cannot be measured.'
      : (plural(durs.length,'CAR')+' closed, taking '+avg+' days on average and '+med+' at the median'
         +(durs.length>1?' (fastest '+durs[0]+', slowest '+durs[durs.length-1]+')':'')+'.')};

  return {plan,qoq,rank,closure,sites:siteCmp,closeavg};
}

window.MonthlyReportModel={buildReport, analytics, SECTIONS, TABS, resolveSections, more, helpers:{dmy,longDate,dayMonth,pct,fp,words,joinList,MONTHS,MON_S,pShort,pLabel}};
})();
