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
function buildReport(data, month, asOf, target){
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
    majors, majors_closed:majorsClosed, minors, not_audited:notAudited, legacy_used:legacyUsed,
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

window.MonthlyReportModel={buildReport, helpers:{dmy,longDate,dayMonth,pct,fp,words,joinList,MONTHS}};
})();
