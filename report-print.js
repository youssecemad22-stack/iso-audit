/* Monthly report: the A4 print layout. Builds the same 10 pages as the approved
   November sample, from whatever month is selected. */
(function(){
'use strict';
const M=window.MonthlyReportModel;
const H=M.helpers;
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pct=H.pct, fp=H.fp, dmy=H.dmy, longDate=H.longDate, dayMonth=H.dayMonth;

function page(m,n,kicker,title,lede,inner,cls){
  return '<div class="page'+(cls?' '+cls:'')+'">'
    +'<div class="rh"><img src="'+(window.MR_LOGO||'')+'" alt="Raya Smart Buildings">'
    +'<div class="rt">'+esc(kicker)+' &nbsp;·&nbsp; '+esc(m.period.label)+'</div></div>'
    +'<div class="kicker">'+esc(kicker)+'</div>'
    +(title?'<h1>'+esc(title)+'</h1>':'')
    +(lede?'<p class="lede">'+esc(lede)+'</p>':'')
    +inner
    +'<div class="rf"><span>Monthly Audit Report &nbsp;·&nbsp; '+esc(m.period.label)
    +' &nbsp;·&nbsp; Prepared by Youssef Emad, QHSE</span><span class="pnum">'+n+'</span></div></div>';
}

function bar(p,opts){
  const o=opts||{}, h=o.height||'';
  return '<div class="bar"'+(h?' style="height:'+h+'"':'')+'><i style="width:'+Math.max(0,Math.min(100,p)).toFixed(1)+'%"></i></div>';
}

/* ---------- 1. cover ---------- */
function cover(m){
  const t=m.totals;
  const sub=(m.audits_count
    ? 'Internal audits across '+H.joinList(m.sites,' and ')+': '+m.audits_count+' audits, '+t.items
      +' audit points, '+t.major+' major and '+t.minor+' minor nonconformities.'
    : 'No audits were recorded in '+m.period.label+'. This report states that plainly rather than filling the page.');
  return '<div class="page cover">'
    +'<div class="top"><img src="'+(window.MR_LOGO||'')+'" alt="Raya Smart Buildings">'
    +'<div class="rt" style="text-align:right;font-size:8pt;color:#5d7078">Quality, Health, Safety &amp; Environment<br>Internal audit function</div></div>'
    +'<div class="mid"><div class="rule"></div><div class="big">Monthly Audit Report</div>'
    +'<div class="mon">'+esc(m.period.label)+'</div>'
    +'<div class="sub">'+esc(sub)+'</div></div>'
    +'<div class="foot"><div class="who">Prepared by<b>Youssef Emad</b>QHSE — Internal Audit</div>'
    +'<div class="meta">Issued '+esc(longDate(m.period.as_of))+'<br>Source: audit system database<br>Target conformity '+Math.round(m.target)+'%</div></div></div>';
}

/* ---------- 2. month in one page ---------- */
function summary(m){
  const t=m.totals, c=m.cars;
  const confCol=t.conf==null?'amb':(t.conf>=m.target?'grn':'amb');
  const kpis=[
    ['deep',m.audits_count,'audits completed'],
    ['deep',t.items,'audit points checked'],
    [confCol,fp(t.conf),'conformity · target '+Math.round(m.target)+'%'],
    ['red',t.major,'major nonconformities'],
    ['amb',t.minor,'minor nonconformities'],
    ['deep',c.raised,'CARs raised this month'],
    ['grn',c.closed,'CARs closed this month'],
    [c.open?'amb':'grn',c.open,'CARs still open'],
    ['deep',fp(m.prev_quarter.conf),'conformity in '+m.prev_quarter.label]
  ].map(k=>'<div class="kpi '+k[0]+'"><b>'+esc(k[1])+'</b><span>'+esc(k[2])+'</span></div>').join('');

  const confBar='<div style="margin:1mm 0 6mm">'
    +'<div style="display:flex;justify-content:space-between;font-size:7.6pt;color:#5d7078;margin-bottom:1.2mm">'
    +'<span>Conformity against the '+Math.round(m.target)+'% target</span>'
    +'<span>'+fp(t.conf)+' this month · '+fp(m.prev_quarter.conf)+' last quarter</span></div>'
    +'<div style="position:relative;height:5mm;background:#f3f6f7;border-radius:2.4mm">'
    +'<div style="position:absolute;left:0;top:0;bottom:0;width:'+(t.conf||0)+'%;background:#14a38b;border-radius:2mm"></div>'
    +(m.prev_quarter.conf!=null?'<div style="position:absolute;left:'+m.prev_quarter.conf+'%;top:-1mm;bottom:-1mm;width:0.5mm;background:#5d7078"></div>':'')
    +'<div style="position:absolute;left:'+m.target+'%;top:-1.6mm;bottom:-1.6mm;width:0.7mm;background:#0f3d4c"></div>'
    +'</div></div>';

  const seg=(v,col)=>t.items?'<div style="width:'+(v/t.items*100).toFixed(1)+'%;background:'+col+';height:100%"></div>':'';
  const split='<div style="margin:0 0 6mm">'
    +'<div style="display:flex;justify-content:space-between;font-size:7.6pt;color:#5d7078;margin-bottom:1.2mm">'
    +'<span>How the '+t.items+' audited points fell</span>'
    +'<span>'+t.conforming+' conforming · '+t.minor+' minor · '+t.major+' major</span></div>'
    +'<div style="display:flex;height:5mm;border-radius:2mm;overflow:hidden;background:#f3f6f7">'
    +seg(t.conforming,'#1f7a55')+seg(t.minor,'#b97a08')+seg(t.major,'#c0392b')+'</div></div>';

  const paras=m.narrative.summary.map(s=>'<p>'+esc(s)+'</p>').join('');
  return page(m,2,'Month summary',m.period.label+' in one page',
    'Everything a reader needs if they read only this page: what ran, what it found, and what is still open.',
    '<div class="kpis">'+kpis+'</div>'+confBar+split+'<div class="read">'+paras+'</div>');
}

/* ---------- 3. results by department ---------- */
function departments(m){
  const seen=[];
  let body='';
  m.rows.forEach(r=>{
    if(seen.indexOf(r.site)<0){
      seen.push(r.site);
      const v=m.by_site[r.site];
      body+='<tr class="grp"><td colspan="9">'+esc(r.site+' — '+v.audits+' audits, '+v.items+' points, conformity '+fp(v.conf))+'</td></tr>';
    }
    body+='<tr><td>'+esc(r.dept)+'</td><td class="num">'+r.items+'</td><td class="num">'+r.conforming+'</td>'
      +'<td class="num">'+r.minor+'</td><td class="num">'+r.major+'</td>'
      +'<td class="num"><b>'+fp(r.conf)+'</b></td><td style="width:22mm">'+(r.conf==null?'<span class="small">no points</span>':bar(r.conf))+'</td>'
      +'<td class="num">'+(r.vs_target==null?'—':(r.vs_target>0?'+':'')+r.vs_target.toFixed(1))+'</td>'
      +'<td class="num">'+esc(dmy(r.date).slice(0,6))+'</td></tr>';
  });
  const inner=body
    ? '<table><thead><tr><th>Department</th><th class="num">Points</th><th class="num">Conforming</th><th class="num">Minor</th>'
      +'<th class="num">Major</th><th class="num">Conformity</th><th></th><th class="num">vs target</th><th class="num">Audited</th></tr></thead><tbody>'
      +body+'</tbody></table>'
      +'<div class="read" style="margin-top:5mm">'+m.narrative.departments.map(s=>'<p>'+esc(s)+'</p>').join('')+'</div>'
      +(m.narrative.not_audited?'<div class="note" style="margin-top:4mm">'+esc(m.narrative.not_audited)+'</div>':'')
    : '<div class="note">No audit was recorded in '+esc(m.period.label)+', so there is no department result to show. The month summary states what that means.</div>';
  return page(m,3,'Results',(m.audits_count?'Results by department':'No results to show'),
    'Conformity is conforming points divided by all audited points. A point that failed is either minor or major; nothing is left out.',inner);
}

/* ---------- 4. majors ---------- */
function majors(m){
  if(!m.majors.length){
    return page(m,4,'Nonconformities','Major nonconformities',
      'A major nonconformity is a failure that stops the process from controlling what it is meant to control.',
      '<div class="note">No major nonconformity was raised in '+esc(m.period.label)+'. '+(m.minors.length?('The '+m.minors.length+' minor findings raised in the month are listed on the pages that follow.'):'No finding of either class was recorded.')+'</div>');
  }
  const rows=m.majors.map((f,i)=>'<tr><td class="num" style="width:7mm">'+(i+1)+'</td>'
    +'<td><b>'+esc(f.point)+'</b></td><td>'+esc(f.dept)+'</td><td class="num" style="width:14mm">'+esc(f.iso)+'</td>'
    +'<td style="width:24mm">'+esc(f.car_no)+'</td><td class="num" style="width:16mm">'+esc(dmy(f.date).slice(0,6))+'</td>'
    +'<td class="num" style="width:16mm">'+(f.close_date?esc(dmy(f.close_date).slice(0,6)):'—')+'</td>'
    +'<td class="num" style="width:14mm">'+(f.status?'<span class="tag '+esc(f.status)+'">'+esc(f.status)+'</span>':'—')+'</td></tr>').join('');
  const act=m.majors.map((f,i)=>'<p><b>'+(i+1)+'.</b> '+esc(f.action||'No corrective action recorded.')+'</p>').join('');
  const closed=m.majors.filter(f=>f.close_date);
  const line=closed.length
    ? closed.length+' of '+m.majors.length+' majors were closed on '+H.joinList([...new Set(closed.map(f=>dmy(f.close_date)))],' and ')+', inside the corrective action window.'
    : 'None of the majors raised in '+m.period.label+' has been closed yet.';
  return page(m,4,'Nonconformities','Major nonconformities',
    'Every major raised in the month, the corrective action recorded against it, and where it stands.',
    '<table><thead><tr><th class="num">#</th><th>Nonconformity</th><th>Department</th><th class="num">ISO ref</th><th>CAR</th><th class="num">Raised</th><th class="num">Closed</th><th class="num">Status</th></tr></thead><tbody>'+rows+'</tbody></table>'
    +'<h2 style="margin-top:6mm">Corrective action recorded</h2><div class="read">'+act+'</div>'
    +'<div class="note" style="margin-top:4mm">'+esc(line)+'</div>');
}

/* ---------- 5-7. minors ---------- */
function minors(m){
  const per=24, out=[];
  const items=m.minors;
  if(!items.length){
    return [page(m,5,'Nonconformities','Minor nonconformities',
      'Every failed point is recorded as a finding and carries a CAR.',
      '<div class="note">No minor nonconformity was raised in '+esc(m.period.label)+'.</div>')];
  }
  const chunks=[]; for(let i=0;i<items.length;i+=per) chunks.push(items.slice(i,i+per));
  chunks.forEach((chunk,ci)=>{
    let body='', last='';
    chunk.forEach((f,k)=>{
      const key=f.site+' · '+f.dept;
      if(key!==last){
        last=key;
        const n=items.filter(x=>x.site===f.site&&x.dept===f.dept).length;
        body+='<tr class="grp"><td colspan="6">'+esc(key+' — '+n+' minor nonconformit'+(n===1?'y':'ies'))+'</td></tr>';
      }
      body+='<tr><td class="num" style="width:7mm">'+(ci*per+k+1)+'</td><td>'+esc(f.point)+'</td>'
        +'<td class="num" style="width:15mm">'+esc(f.iso)+'</td><td style="width:24mm">'+esc(f.car_no)+'</td>'
        +'<td style="width:15mm">'+(f.due?esc(dmy(f.due).slice(0,6)):'—')+'</td>'
        +'<td style="width:14mm">'+(f.status?'<span class="tag '+esc(f.status)+'">'+esc(f.status)+'</span>':'—')+'</td></tr>';
    });
    out.push(page(m,5+ci,ci?'Minor nonconformities (continued)':'Minor nonconformities',
      ci?'Minor nonconformities (continued)':'Minor nonconformities',
      'Every failed point below is recorded as a finding and carries a CAR. The wording is the auditor\'s own, from the checklist point that failed.',
      '<table><thead><tr><th class="num">#</th><th>Nonconformity</th><th class="num">ISO ref</th><th>CAR</th><th>Due</th><th>Status</th></tr></thead><tbody>'+body+'</tbody></table>'));
  });
  return out;
}


/* ---------- 8. CAR status ---------- */
function cars(m){
  const c=m.cars, t=m.totals;
  const rows=[
    ['Raised in '+m.period.label,c.raised],
    ['Closed in '+m.period.label,c.closed],
    ['Open at report date',c.open],
    ['Open and major',c.open_major],
    ['Open with a due date',c.with_due],
    ['Overdue',c.with_due?(c.overdue+' overdue'):'not measurable'],
    ['Oldest open CAR',c.oldest_age==null?'—':c.oldest_age+' days'],
    ['Median open CAR',c.median_age==null?'—':c.median_age+' days']
  ].map(r=>'<tr><td>'+esc(r[0])+'</td><td class="num"><b>'+esc(r[1])+'</b></td></tr>').join('');

  const byDep=c.by_dep.length
    ? '<table style="margin-top:4mm"><thead><tr><th>Department</th><th class="num">Open</th><th class="num">Oldest</th></tr></thead><tbody>'
      +c.by_dep.slice(0,8).map(d=>'<tr><td>'+esc(d[0])+'</td><td class="num">'+d[1].n+'</td><td class="num">'+d[1].oldest+' days</td></tr>').join('')
      +(c.by_dep.length>8?'<tr><td colspan="3" class="small">'+(c.by_dep.length-8)+' more departments not shown</td></tr>':'')
      +'</tbody></table>'
    : '';

  const flow=c.raised
    ? '<div style="margin:2mm 0 5mm"><div style="display:flex;justify-content:space-between;font-size:7.6pt;color:#5d7078;margin-bottom:1.2mm">'
      +'<span>The '+c.raised+' CARs raised in '+esc(m.period.label)+'</span><span>'+c.closed+' closed · '+c.open+' still open</span></div>'
      +'<div style="display:flex;height:6mm;border-radius:2mm;overflow:hidden;background:#f3f6f7">'
      +'<div style="width:'+(c.closed/c.raised*100).toFixed(1)+'%;background:#1f7a55"></div>'
      +'<div style="width:'+(c.open/c.raised*100).toFixed(1)+'%;background:#b97a08"></div></div></div>'
    : '';

  const inner='<div class="two"><div><table>'+rows+'</table>'
    +(c.with_due===0&&c.open?'<div class="note" style="margin-top:4mm">No open CAR has a due date recorded, so an overdue count would be invented. The figure is left out rather than estimated.</div>':'')
    +'</div><div>'+byDep+'</div></div>'
    +flow
    +'<div class="read">'+m.narrative.cars.map(s=>'<p>'+esc(s)+'</p>').join('')+'</div>';
  return page(m,8,'Corrective actions','CAR status',
    'Every nonconformity is tracked to a corrective action request. This page is the state of that queue at '+m.period.as_of_label+'.',inner);
}

/* ---------- 9. comparison ---------- */
function comparison(m){
  const t=m.totals, pm=m.prev_month, pq=m.prev_quarter;
  const prow=(label,audits,items,minor,major,conf)=>
    '<tr><td>'+esc(label)+'</td><td class="num">'+audits+'</td><td class="num">'+items+'</td>'
    +'<td class="num">'+minor+'</td><td class="num">'+major+'</td>'
    +'<td style="width:40mm">'+(conf==null?'<span class="small">no audits</span>':bar(conf,{height:'3mm'}))+'</td>'
    +'<td class="num"><b>'+fp(conf)+'</b></td></tr>';
  const ptable='<table><thead><tr><th>Period</th><th class="num">Audits</th><th class="num">Points</th>'
    +'<th class="num">Minor</th><th class="num">Major</th><th></th><th class="num">Conformity</th></tr></thead><tbody>'
    +prow(m.period.label,m.audits_count,t.items,t.minor,t.major,t.conf)
    +prow(pm.label,pm.audits,pm.items,pm.minor,pm.major,pm.conf)
    +prow(pq.label,pq.audits,pq.items,pq.minor,pq.major,pq.conf)+'</tbody></table>';

  const c=m.cars;
  const ctable='<table style="margin-top:5mm"><thead><tr><th>Corrective actions</th><th class="num">'+esc(pm.label)+'</th><th class="num">'+esc(m.period.label)+'</th></tr></thead><tbody>'
    +'<tr><td>Raised</td><td class="num">'+c.prev_raised+'</td><td class="num">'+c.raised+'</td></tr>'
    +'<tr><td>Closed</td><td class="num">'+c.prev_closed+'</td><td class="num">'+c.closed+'</td></tr>'
    +'<tr><td>Still open at report date</td><td class="num">—</td><td class="num">'+c.open+'</td></tr>'
    +'</tbody></table>';

  const sites=Object.keys(m.quarter_sites);
  const stable=sites.length
    ? '<table style="margin-top:5mm"><thead><tr><th>Site</th><th class="num">'+esc(pq.label)+' audits</th><th class="num">'+esc(pq.label)+' conformity</th>'
      +'<th class="num">'+esc(m.period.label)+' audits</th><th class="num">'+esc(m.period.label)+' conformity</th><th class="num">Change</th></tr></thead><tbody>'
      +sites.map(s=>{const v=m.quarter_sites[s];
        return '<tr><td>'+esc(s)+'</td><td class="num">'+v.q_audits+'</td><td class="num">'+fp(v.q_conf)+'</td>'
          +'<td class="num">'+v.m_audits+'</td><td class="num">'+fp(v.m_conf)+'</td>'
          +'<td class="num">'+(v.delta==null?'—':(v.delta>0?'+':'')+v.delta.toFixed(1))+'</td></tr>';}).join('')
      +'</tbody></table>'
    : '';

  const inner=ptable
    +'<div class="two" style="margin-top:5mm"><div><h2>What changed</h2><div class="read">'+m.narrative.comparison.map(s=>'<p>'+esc(s)+'</p>').join('')+'</div></div><div>'+ctable+'</div></div>'
    +stable
    +'<div class="note" style="margin-top:5mm"><b>Audit plan.</b> '+esc(m.narrative.plan)+'</div>';
  return page(m,9,'Comparison','Against the previous period',
    'The same measures, applied to the periods either side of '+m.period.label+'. Where a period had no audits, that is stated rather than compared.',inner);
}

/* ---------- 10. the read ---------- */
function read(m){
  const t=m.totals, c=m.cars;
  const recs=m.recommendations.length
    ? '<h2 style="margin-top:6mm">What would make the next month stronger</h2><ol style="margin:2mm 0 0;padding-left:5mm;font-size:9.2pt;line-height:1.5">'
      +m.recommendations.map(r=>'<li>'+esc(r)+'</li>').join('')+'</ol>'
    : '';
  const inner='<div class="read">'+m.narrative.closing.map(s=>'<p>'+esc(s)+'</p>').join('')+'</div>'+recs
    +'<div class="note" style="margin-top:6mm"><b>Basis of this report.</b> Figures are computed from the audit system database on '
    +esc(m.period.as_of_label)+': '+m.audits_count+' audits, '+t.items+' audit points, '+c.by_dep.length
    +' departments with open CARs. Conformity is conforming points divided by conforming + minor + major points. '
    +'N/A points and observations are excluded. No figure in this report is estimated.</div>';
  return page(m,10,'The read','What '+m.period.label+' says',
    'In plain sentences, for a reader who will not open the tables.',inner);
}


/* ---------- analysis pages: the dashboard's own analyses ---------- */
function anPanel(title,sub,fig,body,line,empty){
  return '<div class="an-panel'+(empty?' an-empty':'')+'">'
    +'<div class="an-head"><div><h3>'+esc(title)+'</h3><span class="an-sub">'+esc(sub)+'</span></div>'
    +(fig?'<span class="an-fig">'+esc(fig)+'</span>':'')+'</div>'
    +body+'<p class="an-line">'+esc(line)+'</p></div>';
}
function trendSvg(m,w,h){
  const a=m.analytics.trend, pts=a.points;
  const sel=(()=>{ const t=String(m.period.key||''); const y=+t.slice(0,4), mo=+t.slice(5,7); return (y&&mo)?y*12+(mo-1):null; })();
  w=w||500; h=h||264;
  const pad={l:30,r:12,t:14,b:38};
  const X=i=>pad.l+(i*(w-pad.l-pad.r))/(pts.length-1);
  const Y=v=>pad.t+(h-pad.t-pad.b)-(v/100)*(h-pad.t-pad.b);
  const grid=[0,25,50,75,100].map(v=>'<line class="gl" x1="'+pad.l+'" x2="'+(w-pad.r)+'" y1="'+Y(v).toFixed(1)+'" y2="'+Y(v).toFixed(1)+'"/>'
    +'<text class="ax" x="'+(pad.l-5)+'" y="'+(Y(v)+3).toFixed(1)+'" text-anchor="end">'+v+'%</text>').join('');
  const tgt='<line class="tgt" x1="'+pad.l+'" x2="'+(w-pad.r)+'" y1="'+Y(a.target).toFixed(1)+'" y2="'+Y(a.target).toFixed(1)+'"/>'
    +'<text class="ax" x="'+(w-pad.r)+'" y="'+(Y(a.target)-5).toFixed(1)+'" text-anchor="end" fill="#d64545">target '+a.target+'%</text>';
  const avg=a.avg!=null?'<line class="avgl" x1="'+pad.l+'" x2="'+(w-pad.r)+'" y1="'+Y(a.avg).toFixed(1)+'" y2="'+Y(a.avg).toFixed(1)+'"/>'
    +'<text class="ax" x="'+(w-pad.r)+'" y="'+(Y(a.avg)+11).toFixed(1)+'" text-anchor="end">avg '+a.avg+'%</text>':'';
  let segs=[],run=[];
  pts.forEach((p,i)=>{ if(p.value==null){ if(run.length>1) segs.push(run); run=[]; } else run.push([X(i),Y(p.value)]); });
  if(run.length>1) segs.push(run);
  const paths=segs.map(r=>'<path class="ser" d="'+r.map((c,i)=>(i?'L':'M')+c[0].toFixed(1)+','+c[1].toFixed(1)).join(' ')+'"/>').join('');
  const dots=pts.map((p,i)=>p.value==null?''
    :'<circle class="dot" cx="'+X(i).toFixed(1)+'" cy="'+Y(p.value).toFixed(1)+'" r="3.2"/>'
     +'<text class="vl" x="'+X(i).toFixed(1)+'" y="'+(Y(p.value)-7).toFixed(1)+'" text-anchor="middle">'+p.value+'</text>').join('');
  const none=pts.map((p,i)=>p.value==null
    ?'<line x1="'+X(i).toFixed(1)+'" x2="'+X(i).toFixed(1)+'" y1="'+(pad.t)+'" y2="'+(h-pad.b)+'" stroke="#eef2f4" stroke-width="1"/>':'').join('');
  const labels=pts.map((p,i)=>{ const an=i===0?'start':(i===pts.length-1?'end':'middle');
    const x=X(i)+(i===0?2:(i===pts.length-1?-2:0));
    return '<text class="ax" x="'+x.toFixed(1)+'" y="'+(h-19)+'" text-anchor="'+an+'" fill="'+(p.value==null?'#9aacb2':'#14262d')+'" font-weight="'+(sel&&p.key===sel?'700':'400')+'">'+esc(p.label)+'</text>'; }).join('');
  /* the month this page is about is marked, and if it holds no audit it says so under its own label */
  const selI=sel?pts.findIndex(p=>p.key===sel):-1;
  const step=(w-pad.l-pad.r)/(pts.length-1);
  const band=selI>=0?'<rect x="'+(X(selI)-step/2).toFixed(1)+'" y="'+pad.t+'" width="'+step.toFixed(1)+'" height="'+(h-pad.t-pad.b)+'" fill="#eef4f6"/>':'';
  const selTag=selI>=0&&pts[selI].value==null
    ?'<text class="ax" x="'+X(selI).toFixed(1)+'" y="'+(h-5)+'" text-anchor="middle" fill="#8a5a00">no audit</text>':'';
  return '<svg class="an-svg" viewBox="0 0 '+w+' '+h+'" width="100%" style="height:auto" aria-hidden="true">'
    +band+grid+none+tgt+avg+paths+dots+labels+selTag+'</svg>';
}
function splitPanel(m){
  const s=m.analytics.split;
  if(s.empty) return anPanel('How the audited points fell','conforming, minor and major','', '', s.line, true);
  const tot=s.total||1;
  const seg=(n,cls,label,colour)=>n?'<div class="'+cls+'" style="width:'+(n/tot*100).toFixed(2)+'%;background:'+colour+'">'+(n/tot>0.08?n:'')+'</div>':'';
  const body='<div class="an-split">'
    +seg(s.conforming,'lite','Conforming','#1f9d62')
    +seg(s.minor,'','Minor','#e8a317')
    +seg(s.major,'','Major','#d64545')
    +seg(s.unclassified,'lite','Unclassified','#8fa3ab')+'</div>'
    +'<div class="an-legend"><span><i style="background:#1f9d62"></i>Conforming <b>'+s.conforming+'</b></span>'
    +'<span><i style="background:#e8a317"></i>Minor <b>'+s.minor+'</b></span>'
    +'<span><i style="background:#d64545"></i>Major <b>'+s.major+'</b></span>'
    +(s.unclassified?'<span><i style="background:#8fa3ab"></i>Unclassified <b>'+s.unclassified+'</b></span>':'')
    +'<span>'+s.total+' points · conformity <b>'+s.conf+'%</b></span></div>';
  return anPanel('How the audited points fell','every point checked this month, by result',s.total+' points',body,s.line);
}
function matrixPanel(m){
  const mx=m.analytics.matrix, col=m.analytics.colour;
  if(mx.empty) return anPanel('Process by site','conformity % for each audited process at each site','', '', mx.line, true);
  const head='<tr><th class="rowh">Site</th>'+mx.cols.map(c=>'<th>'+esc(c.label)+'</th>').join('')+'</tr>';
  const body=mx.rows.map(r=>'<tr><td class="rowl">'+esc(r.label)+'</td>'
    +r.cells.map(c=>{
      if(c.off) return '<td class="off"></td>';
      if(c.value==null) return '<td class="na">–</td>';
      return '<td class="'+(c.value>=55&&c.value<85?'dk':'')+'" style="background:'+col(c.value)+'">'+c.value+'</td>';
    }).join('')+'</tr>').join('');
  const legend='<div class="an-legend"><span>Conformity</span>'
    +'<span><i style="background:#d64545"></i>under 55</span><span><i style="background:#e08a3c"></i>55-64</span>'
    +'<span><i style="background:#e8b83b"></i>65-74</span><span><i style="background:#5cb87f"></i>75-84</span>'
    +'<span><i style="background:#1f9d62"></i>85+</span><span>– no audit this month</span>'
    +'<span>blank: not a process of that site</span></div>';
  return anPanel('Process by site','conformity % for each process at each audited site',m.period.label,
    '<table class="an-mx">'+head+body+'</table>'+legend,mx.line);
}
function movementPanel(m){
  const mv=m.analytics.movement;
  if(mv.empty) return anPanel('Movement since the previous period','points gained or lost per process','', '', mv.line, true);
  const rows=mv.rows.map(r=>{
    const w=Math.abs(r.delta)/mv.max*50;
    return '<div class="an-row"><span class="nm">'+esc(r.name)+'</span>'
      +'<span class="bar"><span class="zero"></span><i class="'+(r.delta>0?'pos':'neg')+'" style="width:'+w.toFixed(1)+'%"></i></span>'
      +'<span class="v '+(r.delta>0?'up':'down')+'">'+(r.delta>0?'+':'')+r.delta+'</span></div>';
  }).join('');
  return anPanel('Movement since '+(mv.against||'the previous period'),'conformity points gained or lost, same process both periods',
    (mv.gains+mv.falls)+' moved','<div class="an-rows">'+rows+'</div>'
    +(mv.hidden?'<div class="an-more">'+mv.hidden+' more not shown</div>':''),mv.line);
}
function repeatsPanel(m){
  const rp=m.analytics.repeats;
  if(rp.empty) return anPanel('Repeat findings','the same point failing in more than one month','', '', rp.line, true);
  const rows=rp.rows.map(r=>'<div class="an-row"><span class="nm">'+esc(r.text)+'</span>'
    +'<span class="an-months">'+[0,1,2,3,4,5].map(i=>'<i class="'+(i<r.months?'on':'')+'"></i>').join('')+'</span>'
    +'<span class="cnt">'+r.months+'m</span></div>').join('');
  return anPanel('Repeat findings','the same audit point failing in more than one month',rp.rows.length+' repeating',
    '<div class="an-rows">'+rows+'</div>'+(rp.hidden?'<div class="an-more">'+rp.hidden+' more not shown</div>':''),rp.line);
}
function ageingPanel(m){
  const ag=m.analytics.ageing;
  if(ag.empty) return anPanel('CAR ageing and the open backlog','how long open CARs have waited','', '', ag.line, true);
  const max=Math.max(1,...ag.bands.map(b=>b[1]));
  const rows=ag.bands.map(b=>'<div class="an-row"><span class="nm">'+esc(b[0])+'</span>'
    +'<span class="bar"><i class="fill" style="width:'+(b[1]/max*100).toFixed(1)+'%"></i></span>'
    +'<span class="cnt">'+b[1]+'</span></div>').join('');
  const body='<div class="an-rows">'+rows+'</div>'
    +'<div class="an-legend"><span>Open at the report date <b>'+ag.open+'</b></span>'
    +'<span>Closed this month <b>'+ag.closed+'</b></span>'
    +'<span>Oldest <b>'+ag.oldest+' days</b></span>'
    +'<span>'+(ag.with_due?'Past action date <b>'+ag.overdue+'</b>':'No action date recorded')+'</span></div>';
  return anPanel('CAR ageing and the open backlog','how long each open corrective action has waited',ag.open+' open',body,ag.line);
}
function byDeptPanel(m){
  const bd=m.analytics.byDept;
  if(bd.empty) return anPanel('Open CARs by department','who holds the backlog','', '', bd.line, true);
  const rows=bd.rows.map(r=>'<div class="an-row"><span class="nm">'+esc(r.name)+'</span>'
    +'<span class="bar"><i class="fill" style="width:'+(r.n/bd.max*100).toFixed(1)+'%"></i></span>'
    +'<span class="cnt">'+r.n+'</span><span class="age">oldest '+r.oldest+'d</span></div>').join('');
  return anPanel('Open CARs by department','who holds them, and how long the oldest has waited',bd.total+' open',
    '<div class="an-rows">'+rows+'</div>'+(bd.hidden?'<div class="an-more">'+bd.hidden+' more not shown</div>':''),bd.line);
}
function analysisPages(m){
  const a=m.analytics;
  const basis='<div class="note"><b>How these pages are computed.</b> Every figure here comes from the same model that builds the '
    +'dashboard, applied to the same rows at the report date: conformity is conforming points divided by conforming + minor + major points, '
    +'rounded to one decimal; a CAR is open when it was raised on or before the report date and not closed by it; movement compares against '
    +'the most recent earlier month that holds an audit. Where an analysis has nothing to show, its panel says so in one line instead of '
    +'drawing an empty frame.</div>';
  const counted=[a.trend.empty?'trend':'trend',a.matrix.empty?'':'process by site',a.movement.empty?'':'movement',
    a.repeats.empty?'':'repeat findings',a.ageing.empty?'':'CAR ageing',a.byDept.empty?'':'backlog by department'].filter(Boolean);
  const note=(a.trend.empty||a.matrix.empty||a.movement.empty||a.repeats.empty)
    ? '<div class="note" style="margin-top:4mm"><b>What could not be shown.</b> '
      +[a.trend.empty?'no month in the window carries an audited point':null,a.matrix.empty?'no audit ran this month':null,
        a.movement.empty?'no process has enough audited points in both periods to measure movement':null,
        a.repeats.empty?'no finding repeats one from an earlier month':null].filter(Boolean).join('; ')+'.</div>'
    : '';
  return [
    page(m,0,'Analysis','Conformity against the target',
      (m.analytics.split.total
        ? 'The same measure the dashboard draws, month by month, with the target he sets and the average of the months that have audits.'
        : esc(m.period.label)+' holds no audit. The line shows the months around it, the month this page is about is marked, and the conclusion names the month it quotes.'),
      trendSvg(m)+'<p class="an-line" style="margin:3mm 0 0">'+esc(m.analytics.trend.line)+'</p>'
      +'<div style="height:5mm"></div>'+splitPanel(m)+basis+note),
    page(m,0,'Analysis','Process by site, and what moved',
      'Conformity for each process at each site audited this month, then the change against the previous period that holds audits.',
      matrixPanel(m)+movementPanel(m)),
    page(m,0,'Analysis','Repeat findings, and the open backlog',
      'How long open corrective actions have waited, and which departments hold them.',
      repeatsPanel(m)+ageingPanel(m)+byDeptPanel(m))
  ];
}
/* ---------- document ---------- */

/* ---------- the analyses that need the quarter and the whole history ---------- */
function planPanel(m){
  const p=m.more.plan;
  if(p.empty) return anPanel('Audit plan completion','planned against done, '+p.q,'', '', p.line, true);
  const rows=p.rows.map(r=>'<tr><td>'+esc(r.site)+'</td><td class="num">'+r.planned+'</td><td class="num">'+r.done+'</td>'
    +'<td class="num">'+(r.planned-r.done)+'</td><td style="width:34mm">'+bar(r.planned?r.done/r.planned*100:0,{height:'3mm'})+'</td></tr>').join('');
  const body='<table><thead><tr><th>Site</th><th class="num">Planned</th><th class="num">Ran</th><th class="num">Not run</th><th></th></tr></thead><tbody>'
    +rows+'</tbody></table>'
    +'<div class="an-more">'+(p.due?'Plan dated '+esc(p.due)+'. ':'')+'Audits that ran outside the plan: '+p.extra+'.</div>';
  return anPanel('Audit plan completion','what the '+p.q+' plan asked for against what ran by '+m.period.as_of_label,
    p.done+' of '+p.planned,body,p.line);
}
function qoqPanel(m){
  const q=m.more.qoq;
  if(q.empty) return anPanel('Quarter against quarter',q.cur+' against '+q.prev,'','',q.line,true);
  const rows=q.rows.map(r=>{ const a=String(r[1]), b=String(r[2]);
    return '<tr><td>'+esc(r[0])+'</td><td class="num"><b>'+esc(a)+'</b></td><td class="num">'+esc(b)+'</td></tr>'; }).join('');
  const body='<table><thead><tr><th>Measure</th><th class="num">'+esc(q.cur)+'</th><th class="num">'+esc(q.prev)+'</th></tr></thead><tbody>'
    +rows+'</tbody></table>';
  return anPanel('Quarter against quarter','the quarter this month sits in, against the one before',q.cur,body,q.line);
}
function rankColour(v){ return v==null?'#c9d4d8':v>=85?'#1f9d62':v>=75?'#5cb87f':v>=65?'#e8b83b':v>=55?'#e08a3c':'#d64545'; }
function rankPanel(m){
  const r=m.more.rank;
  if(r.empty) return anPanel('Department ranking across sites','conformity per department this month','','',r.line,true);
  const rows=r.rows.map(x=>'<div class="an-row"><span class="nm">'+esc(x.name)+'</span>'
    +'<span class="bar"><i class="fill" style="width:'+Math.max(1,x.conf||0)+'%;background:'+rankColour(x.conf)+'"></i></span>'
    +'<span class="v">'+fp(x.conf)+'</span>'
    +'<span class="cnt">'+x.points+'</span><span class="age">'+x.sites+(x.sites===1?' site':' sites')+'</span></div>').join('');
  return anPanel('Department ranking across sites','conformity per department, highest first',r.rows.length+' ranked',
    rows+(r.hidden?'<p class="an-fine">'+r.hidden+' more not shown.</p>':''),r.line);
}
function closurePanel(m){
  const c=m.more.closure;
  if(c.empty) return anPanel('CAR closures over time','corrective actions raised and closed, month by month','','',c.line,true);
  const w=470,h=132,pad={l:8,r:8,t:10,b:26}, n=c.rows.length;
  const bw=(w-pad.l-pad.r)/n;
  const Y=v=>pad.t+(h-pad.t-pad.b)-(v/c.max)*(h-pad.t-pad.b);
  const bars=c.rows.map((r,i)=>{ const x=pad.l+i*bw;
    const wr=(bw-10)*0.44;
    return '<rect x="'+(x+3).toFixed(1)+'" y="'+Y(r.raised).toFixed(1)+'" width="'+wr.toFixed(1)+'" height="'+Math.max(0,pad.t+(h-pad.t-pad.b)-Y(r.raised)).toFixed(1)+'" fill="#b97a08"/>'
      +'<rect x="'+(x+5+wr).toFixed(1)+'" y="'+Y(r.closed).toFixed(1)+'" width="'+wr.toFixed(1)+'" height="'+Math.max(0,pad.t+(h-pad.t-pad.b)-Y(r.closed)).toFixed(1)+'" fill="#1f7a55"/>'
      +'<text class="ax" x="'+(x+bw/2).toFixed(1)+'" y="'+(h-9)+'" text-anchor="middle">'+esc(r.label)+'</text>'
      +'<text class="ax" x="'+(x+3+wr/2).toFixed(1)+'" y="'+(Y(r.raised)-3).toFixed(1)+'" text-anchor="middle">'+r.raised+'</text>'
      +'<text class="ax" x="'+(x+5+wr+wr/2).toFixed(1)+'" y="'+(Y(r.closed)-3).toFixed(1)+'" text-anchor="middle">'+r.closed+'</text>'; }).join('');
  const legend='<div class="an-legend"><span><i style="background:#b97a08"></i>Raised</span><span><i style="background:#1f7a55"></i>Closed</span></div>';
  const body='<svg class="an-svg" viewBox="0 0 '+w+' '+h+'" width="100%" style="height:auto" aria-hidden="true">'+bars+'</svg>'+legend;
  return anPanel('CAR closures over time','corrective actions raised and closed, month by month','6 months',body,c.line);
}
function sitesPanel(m){
  const s=m.more.sites;
  if(s.empty) return anPanel('Site against site','every site audited this month, side by side','','',s.line,true);
  const rows=s.rows.map(r=>'<tr><td><b>'+esc(r.site)+'</b></td><td class="num">'+r.audits+'</td><td class="num">'+r.points+'</td>'
    +'<td class="num"><b>'+fp(r.conf)+'</b></td><td style="width:30mm">'+bar(r.conf||0,{height:'3mm'})+'</td>'
    +'<td class="num">'+r.nc+'</td><td class="num">'+r.open+'</td></tr>').join('');
  const body='<table><thead><tr><th>Site</th><th class="num">Audits</th><th class="num">Points</th><th class="num">Conformity</th><th></th>'
    +'<th class="num">NCs</th><th class="num">Open CARs</th></tr></thead><tbody>'+rows+'</tbody></table>';
  return anPanel('Site against site','conformity, volume and backlog at each site audited this month','',body,s.line);
}
function closeavgPanel(m){
  const c=m.more.closeavg;
  if(c.empty) return anPanel('Average time to close a CAR','from the day it was raised to the day it closed','','',c.line,true);
  const big='<table><tbody>'
    +'<tr><td>Average</td><td class="num"><b>'+c.avg+' days</b></td></tr>'
    +'<tr><td>Median</td><td class="num"><b>'+c.med+' days</b></td></tr>'
    +'<tr><td>Fastest</td><td class="num">'+c.fast+' days</td></tr>'
    +'<tr><td>Slowest</td><td class="num">'+c.slow+' days</td></tr>'
    +'<tr><td>Closed CARs measured</td><td class="num">'+c.n+'</td></tr></tbody></table>';
  return anPanel('Average time to close a CAR','from the day it was raised to the day it closed',c.n+' closed',big,c.line);
}

/* every section that is a panel, by key: the dashboard and the print pages both
   render these exact strings, so a chart on screen and in the PDF cannot differ */
function panelFor(key,m){
  switch(key){
    case 'trend': return trendPanel(m);
    case 'split': return splitPanel(m);
    case 'matrix': return matrixPanel(m);
    case 'movement': return movementPanel(m);
    case 'repeats': return repeatsPanel(m);
    case 'ageing': return ageingPanel(m);
    case 'bydept': return byDeptPanel(m);
    case 'plan': return planPanel(m);
    case 'qoq': return qoqPanel(m);
    case 'rank': return rankPanel(m);
    case 'closure': return closurePanel(m);
    case 'sites': return sitesPanel(m);
    case 'closeavg': return closeavgPanel(m);
  }
  return '';
}
function trendPanel(m){
  const a=m.analytics.trend;
  return '<div class="an-panel"><div class="an-head"><div><h3>Conformity against the target</h3>'
    +'<span class="an-sub">each month in the window, with the target and the average</span></div>'
    +(a.avg!=null?'<span class="an-fig">avg '+a.avg+'%</span>':'')+'</div>'
    +trendSvg(m)+'<p class="an-line">'+esc(a.line)+'</p></div>';
}


/* ---------- the document: only what the reader selected ---------- */
const ANALYSIS_W={trend:126,split:40,matrix:76,movement:58,repeats:42,ageing:68,bydept:58,
  plan:66,qoq:50,rank:74,closure:84,sites:58,closeavg:52};

function stripHead(html){
  const at=html.indexOf('<div class="an-head">');
  if(at<0) return html;
  let i=at, depth=0;
  while(i<html.length){
    const o=html.indexOf('<div',i+1), c=html.indexOf('</div>',i+1);
    if(c<0) return html;
    if(o>=0&&o<c){ depth++; i=o; }
    else { if(depth===0) return html.slice(0,at)+html.slice(c+6); depth--; i=c; }
  }
  return html;
}
function analysisPagesFor(m){
  const sel=m.sections||{};
  const units=(M.SECTIONS||[]).filter(x=>x.group==='Analyses'&&sel[x.k]);
  const pages=[]; let cur=[],h=0;
  const BUDGET=212;
  units.forEach(u=>{
    const w=(ANALYSIS_W[u.k]||70)+5;
    if(cur.length&&h+w>BUDGET){ pages.push(cur); cur=[]; h=0; }
    cur.push(u); h+=w;
  });
  if(cur.length) pages.push(cur);
  return pages.map(group=>{
    const htmls=group.map(u=>panelFor(u.k,m)).filter(Boolean);
    const one=htmls.length===1;
    let title='';
    if(one){ const mm=htmls[0].match(/<h3>([\s\S]*?)<\/h3>/); if(mm) title=mm[1]; }
    const body=one?stripHead(htmls[0]):htmls.join('');
    return page(m,0,'Analysis',title,'',body);
  });
}

function documentHtml(m){
  const sel=m.sections||M.resolveSections(null);
  let pages=[cover(m),summary(m)].concat(analysisPagesFor(m));
  if(sel.res) pages.push(departments(m));
  if(sel.maj) pages=pages.concat(majors(m));
  if(sel.min) pages=pages.concat(minors(m));
  if(sel.cars) pages.push(cars(m));
  if(sel.cmp) pages.push(comparison(m));
  pages.push(read(m));
  /* the footer number comes from the page's place in the document, so adding a page
     never leaves two pages numbered the same */
  const numbered=pages.map((p,i)=>p.replace(/<span class="pnum">\d+<\/span>/,'<span class="pnum">'+(i+1)+'</span>'));
  return '<div class="rep-doc">'+numbered.join('')+'</div>';
}

function render(m){
  const host=document.getElementById('rep-print');
  if(!host) return;
  host.innerHTML=documentHtml(m);
}

function printReport(m){
  const host=document.getElementById('rep-print');
  if(!host) return;
  render(m);
  /* the browser suggests the page title as the PDF file name, so name it for him */
  const wasTitle=document.title;
  const name='Monthly Audit Report - '+m.period.label;
  document.title=name;
  const restore=()=>{ document.title=wasTitle; window.removeEventListener('afterprint',restore); };
  window.addEventListener('afterprint',restore);
  setTimeout(()=>{ try{ window.print(); }catch(e){} setTimeout(restore,60000); },60);
}

window.MonthlyReportPrint=Object.assign(window.MonthlyReportPrint||{},{panelFor,planPanel,qoqPanel,rankPanel,closurePanel,sitesPanel,closeavgPanel,cover,summary,departments,majors,minors,cars,comparison,read,analysisPages,document,render,printReport,page,esc,bar,trendSvg,splitPanel,matrixPanel,movementPanel,repeatsPanel,ageingPanel,byDeptPanel});
})();
