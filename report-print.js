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
    +'<h1>'+esc(title)+'</h1>'
    +(lede?'<p class="lede">'+esc(lede)+'</p>':'')
    +inner
    +'<div class="rf"><span>Monthly Audit Report &nbsp;·&nbsp; '+esc(m.period.label)
    +' &nbsp;·&nbsp; Prepared by Youssef Emad, QHSE</span><span>'+n+'</span></div></div>';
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

/* ---------- document ---------- */
function documentHtml(m){
  const pages=[cover(m),summary(m),departments(m)]
    .concat(majors(m)).concat(minors(m)).concat([cars(m),comparison(m),read(m)]);
  // renumber: cover carries no page number
  const numbered=pages.map((p,i)=>p);
  return '<div class="rep-doc">'+pages.join('')+'</div>';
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

window.MonthlyReportPrint=Object.assign(window.MonthlyReportPrint||{},{cover,summary,departments,majors,minors,cars,comparison,read,document,render,printReport,page,esc,bar});
})();
