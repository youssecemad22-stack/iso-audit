/* Monthly report: the PowerPoint output. Same model as the A4 print pages, so
   the deck and the PDF cannot disagree. 16:9, Arial, native editable text. */
(function(){
'use strict';
const M=window.MonthlyReportModel;
const H=M.helpers;

const C={ink:'14262D',mut:'5D7078',line:'DFE6E9',deep:'0F3D4C',acc:'14A38B',red:'C0392B',amb:'B97A08',grn:'1F7A55',bg:'F3F6F7',white:'FFFFFF'};
const FONT='Arial';
const W=13.333, Hh=7.5, L=0.72, CW=W-2*L;

function newDeck(){
  const p=new PptxGenJS();
  p.defineLayout({name:'MR16x9',width:W,height:Hh});
  p.layout='MR16x9';
  p.author='Youssef Emad, QHSE';
  p.company='Raya Smart Buildings';
  p.title='Monthly Audit Report';
  return p;
}
const R=(hex)=>({color:hex});

function text(slide,body,o){
  o=o||{};
  const opts={x:o.x,y:o.y,w:o.w,h:o.h,fontFace:FONT,fontSize:o.size||11,bold:!!o.bold,
    color:o.color||C.ink,align:o.align||'left',valign:o.anchor||'top',margin:0,lineSpacingMultiple:o.line||1.15};
  if(o.caps) opts.charSpacing=0.6;
  slide.addText(o.caps?String(body).toUpperCase():body,opts);
}
function rule(slide,x,y,w,color,thick){
  slide.addShape('rect',{x,y,w,h:thick||0.008,fill:R(color||C.line),line:{color:color||C.line,width:0}});
}
function rect(slide,x,y,w,h,color){
  if(w<=0||h<=0) return;
  slide.addShape('rect',{x,y,w,h,fill:R(color),line:{color:color,width:0}});
}
function bar(slide,x,y,w,h,frac,color){
  rect(slide,x,y,w,h,C.bg);
  const fw=Math.max(0,Math.min(1,frac))*w;
  if(fw>0.01) rect(slide,x,y,fw,h,color||C.acc);
}
function footer(slide,m,n){
  rule(slide,L,7.02,CW,C.line,0.008);
  text(slide,'Monthly Audit Report · '+m.period.label+' · Prepared by Youssef Emad, QHSE',
    {x:L,y:7.10,w:8.4,h:0.22,size:8,color:C.mut});
  if(n) text(slide,String(n),{x:W-L-0.6,y:7.10,w:0.6,h:0.22,size:8,color:C.mut,align:'right'});
}
function header(slide,m,eyebrow,title,lede){
  text(slide,eyebrow,{x:L,y:0.42,w:6,h:0.22,size:8,bold:true,color:C.acc,caps:true});
  text(slide,title,{x:L,y:0.66,w:CW,h:0.52,size:26,bold:true,color:C.ink});
  if(lede) text(slide,lede,{x:L,y:1.20,w:CW,h:0.32,size:11.5,color:C.mut,line:1.1});
  rule(slide,L,1.60,CW,C.line,0.008);
}
function table(slide,cols,rows,o){
  o=o||{};
  const head=cols.map(c=>({text:c[0],options:{bold:true,color:C.mut,fontSize:o.hdrSize||7.5,align:c[2]||'left',fill:R(C.bg)}}));
  const body=rows.map((row,ri)=>row.map((cell,ci)=>{
    const c=(cell&&typeof cell==='object'&&!Array.isArray(cell)&&cell.text!==undefined)?cell:{text:cell};
    return {text:String(c.text==null?'':c.text),options:{
      fontSize:c.size||o.size||9,bold:!!c.bold,color:c.color||C.ink,
      align:c.align||(cols[ci]&&cols[ci][2])||'left',
      fill:R(c.fill||((o.band!==false&&ri%2===1)?C.bg:C.white)),valign:'middle'}};
  }));
  slide.addTable([head].concat(body),{
    x:L,y:o.y||1.80,colW:cols.map(c=>c[1]),
    border:{type:'none'},fontFace:FONT,margin:0.05,autoPage:false,
    rowH:o.rowH||0.30,valign:'middle'});
}

/* ---------- 1. cover ---------- */
function cover(pptx,m){
  const s=pptx.addSlide();
  if(window.MR_LOGO) s.addImage({data:window.MR_LOGO,x:L,y:0.58,w:2.25,h:0.81});
  text(s,'QHSE · Internal audit',{x:L,y:2.42,w:9,h:0.24,size:9,bold:true,color:C.acc,caps:true});
  text(s,'Monthly Audit Report',{x:L,y:2.72,w:10.5,h:1.0,size:42,bold:true,color:C.ink});
  text(s,m.period.label,{x:L,y:3.72,w:8,h:0.55,size:24,color:C.acc});
  rule(s,L,4.44,4.9,C.deep,0.014);
  text(s,'Prepared by Youssef Emad, QHSE',{x:L,y:4.62,w:8,h:0.28,size:13,color:C.ink});
  text(s,'Data as at '+m.period.as_of_label,{x:L,y:4.98,w:8,h:0.26,size:10.5,color:C.mut});
  const t=m.totals, c=m.cars;
  text(s,'Figures computed from the audit system database: '+m.audits_count+' audits, '+t.items
    +' audit points, '+t.minor+' minor and '+t.major+' major nonconformities, '+c.total+' corrective action requests on record.',
    {x:L,y:6.30,w:7.6,h:0.5,size:8.5,color:C.mut,line:1.3});
  footer(s,m,1);
}

/* ---------- 2. summary ---------- */
function summary(pptx,m,n){
  const s=pptx.addSlide(); const t=m.totals, c=m.cars;
  header(s,m,'Month at a glance',m.period.label+' in one page','What ran, what it found, and what is still open.');
  const kpis=[[String(m.audits_count),'audits completed'],[String(t.items),'audit points checked'],
    [H.fp(t.conf),'conformity · target '+Math.round(m.target)+'%'],[String(t.major),'major nonconformities'],
    [String(t.minor),'minor nonconformities'],[String(c.raised),'CARs raised this month'],
    [String(c.closed),'CARs closed this month'],[String(c.open),'CARs still open']];
  const x0=L,y0=1.82,tw=2.55,th=1.10,gap=0.13;
  kpis.forEach((k,i)=>{
    const cx=x0+(i%2)*(tw+0.22), cy=y0+Math.floor(i/2)*(th+gap);
    rect(s,cx,cy,tw,th,C.bg);
    text(s,k[0],{x:cx+0.18,y:cy+0.20,w:tw-0.3,h:0.46,size:25,bold:true,color:C.ink});
    text(s,k[1],{x:cx+0.18,y:cy+0.72,w:tw-0.3,h:0.26,size:7.5,color:C.mut,caps:true});
  });
  const rx=6.62, rw=W-L-rx;
  text(s,'Conformity against the '+Math.round(m.target)+'% target',{x:rx,y:1.82,w:rw,h:0.22,size:8,bold:true,color:C.mut,caps:true});
  bar(s,rx,2.12,rw,0.30,(t.conf||0)/100,C.acc);
  const tx=rx+rw*m.target/100;
  rect(s,tx-0.01,2.05,0.02,0.44,C.ink);
  text(s,'target '+Math.round(m.target)+'%',{x:Math.min(tx+0.06,rx+rw-0.9),y:2.50,w:0.95,h:0.22,size:8,color:C.ink});
  text(s,H.fp(t.conf)+' this month · '+H.fp(m.prev_quarter.conf)+' last quarter',{x:rx,y:2.50,w:rw-1.1,h:0.22,size:9,color:C.mut});

  text(s,'How the '+t.items+' audited points fell',{x:rx,y:3.06,w:rw,h:0.22,size:8,bold:true,color:C.mut,caps:true});
  let x=rx; const segs=[[t.conforming,C.grn],[t.minor,C.amb],[t.major,C.red]];
  segs.forEach(sg=>{ const w=t.items?rw*sg[0]/t.items:0; rect(s,x,3.36,Math.max(w,0.05),0.30,sg[1]); x+=w; });
  text(s,'Conforming '+t.conforming+'  ·  Minor '+t.minor+'  ·  Major '+t.major,{x:rx,y:3.74,w:rw,h:0.22,size:9,color:C.mut});

  rule(s,rx,4.22,0.028,C.acc,1.55);
  text(s,m.narrative.summary.join('\n\n'),{x:rx+0.20,y:4.16,w:rw-0.2,h:2.7,size:8.6,color:C.ink,line:1.25});
  footer(s,m,n);
}

/* ---------- 3. departments ---------- */
function departments(pptx,m,n){
  const s=pptx.addSlide();
  header(s,m,'Results','Results by department',
    'Conformity is conforming points divided by all audited points. A point that failed is either minor or major, nothing is left out.');
  const cols=[['Department',4.44,'left'],['Points',0.95,'right'],['Conforming',1.15,'right'],
    ['Minor',0.95,'right'],['Major',0.95,'right'],['Conformity',1.15,'right'],['vs target',1.15,'right'],['Audited',1.15,'right']];
  if(!m.rows.length){
    text(s,'No audit was recorded in '+m.period.label+', so there is no department result to show.',
      {x:L,y:2.2,w:CW,h:0.5,size:11,color:C.mut});
    footer(s,m,n); return;
  }
  const rows=[]; const seen=[];
  m.rows.forEach(r=>{
    if(seen.indexOf(r.site)<0){ seen.push(r.site); const v=m.by_site[r.site];
      rows.push([{text:r.site+'  ·  '+v.audits+' audits, '+v.items+' points, conformity '+H.fp(v.conf),bold:true,size:8.5,fill:C.bg},
        {text:'',fill:C.bg},{text:'',fill:C.bg},{text:'',fill:C.bg},{text:'',fill:C.bg},{text:'',fill:C.bg},{text:'',fill:C.bg},{text:'',fill:C.bg}]);
    }
    rows.push([r.dept,String(r.items),String(r.conforming),String(r.minor),String(r.major),
      {text:H.fp(r.conf),bold:true,color:C.acc},
      {text:r.vs_target==null?'—':(r.vs_target>0?'+':'')+r.vs_target.toFixed(1),color:C.mut},
      {text:H.dmy(r.date),color:C.mut}]);
  });
  table(s,cols,rows,{y:1.80,rowH:0.315,hdrSize:7.5,size:9});
  const y=1.80+0.30+0.315*rows.length+0.34;
  text(s,m.narrative.departments.join('\n\n'),{x:L,y,w:7.0,h:1.1,size:9.5,color:C.ink,line:1.35});
  if(m.narrative.not_audited) text(s,m.narrative.not_audited,{x:7.35,y,w:W-L-7.35,h:1.1,size:9,color:C.mut,line:1.35});
  footer(s,m,n);
}

/* ---------- 4. majors ---------- */
function majors(pptx,m,n){
  const s=pptx.addSlide();
  header(s,m,'Findings','Major nonconformities',
    m.majors.length?('All '+m.majors.length+' majors raised in the month, the action recorded against each, and where it stands.')
      :'A major nonconformity is a failure that stops the process from controlling what it is meant to control.');
  if(!m.majors.length){
    text(s,'No major nonconformity was raised in '+m.period.label+'.'+(m.minors.length?' The '+m.minors.length+' minor findings raised in the month are on the pages that follow.':' No finding of either class was recorded.'),
      {x:L,y:2.2,w:CW,h:0.6,size:11,color:C.mut});
    footer(s,m,n); return;
  }
  const cols=[['Nonconformity',2.85,'left'],['Department',1.75,'left'],['ISO ref',0.95,'left'],['CAR',1.15,'left'],
    ['Raised',1.05,'left'],['Closed',1.05,'left'],['Corrective action recorded',3.09,'left']];
  const rows=m.majors.map((f,i)=>[{text:(i+1)+'. '+f.point,bold:true},f.dept,f.iso,f.car_no,
    H.dmy(f.date),f.close_date?H.dmy(f.close_date):'—',{text:f.action||'—',size:8,color:C.mut}]);
  table(s,cols,rows,{y:1.80,rowH:0.95,hdrSize:7.5,size:9});
  const y=1.80+0.30+0.95*rows.length+0.40;
  const closed=m.majors.filter(f=>f.close_date);
  text(s,closed.length
    ? closed.length+' of '+m.majors.length+' majors were closed on '+H.joinList([...new Set(closed.map(f=>H.dmy(f.close_date)))],' and ')+', inside the corrective action window.'
    : 'None of the majors raised in '+m.period.label+' has been closed yet.',
    {x:L,y,w:CW,h:0.5,size:10,color:C.ink,line:1.3});
  text(s,'A major nonconformity is a failure that stops the process from controlling what it is meant to control. The '+m.totals.minor
    +' minor findings raised in the same audits are listed on the pages that follow.',
    {x:L,y:y+0.55,w:CW,h:0.5,size:9,color:C.mut,line:1.35});
  footer(s,m,n);
}


/* ---------- 5-7. minors ---------- */
function minors(pptx,m,n){
  const items=m.minors;
  if(!items.length){
    const s=pptx.addSlide();
    header(s,m,'Findings','Minor nonconformities','Every failed point is recorded as a finding and carries a CAR.');
    text(s,'No minor nonconformity was raised in '+m.period.label+'.',{x:L,y:2.2,w:CW,h:0.5,size:11,color:C.mut});
    footer(s,m,n); return;
  }
  const per=21;
  const cols=[['#',0.5,'right'],['Nonconformity',4.6,'left'],['ISO ref',0.95,'left'],
    ['Site · Department',2.55,'left'],['CAR',1.15,'left'],['Due',1.05,'left'],['Status',1.09,'left']];
  for(let ci=0;ci*per<items.length;ci++){
    const chunk=items.slice(ci*per,(ci+1)*per);
    const s=pptx.addSlide();
    const start=ci*per+1;
    header(s,m,'Findings',ci?'Minor nonconformities (continued)':'Minor nonconformities',
      'Findings '+start+' to '+(start+chunk.length-1)+' of '+items.length+'. Every one carries a corrective action request.');
    const rows=chunk.map((f,k)=>[{text:String(start+k),color:C.mut,size:7.5},f.point,
      {text:f.iso,color:C.mut,size:7.5},{text:f.site+' · '+f.dept,size:7.5,color:C.mut},
      {text:f.car_no,size:7.5},{text:f.due?H.dmy(f.due):'—',size:7.5,color:C.mut},
      {text:f.status||'—',size:7.5,bold:true,color:f.status==='closed'?C.grn:C.amb}]);
    table(s,cols,rows,{y:1.78,rowH:0.225,hdrSize:7,size:7.5});
    footer(s,m,n+ci);
  }
  return ci_count(items,per);
}
function ci_count(items,per){ return Math.ceil(items.length/per); }

/* ---------- 8. CAR status ---------- */
function cars(pptx,m,n){
  const s=pptx.addSlide(); const c=m.cars;
  header(s,m,'Corrective actions','CAR status',
    'Every nonconformity is tracked to a corrective action request. This page is the state of that queue at '+m.period.as_of_label+'.');
  const pctClosed=c.raised?Math.round(100*c.closed/c.raised):null;
  const cols=[['Measure',4.35,'left'],['Value',1.4,'right']];
  const rows=[['Raised in '+m.period.label,{text:String(c.raised),bold:true}],
    ['Closed in '+m.period.label,{text:String(c.closed),bold:true}],
    ['Open at report date',{text:String(c.open),bold:true}],
    ['Open and major',String(c.open_major)],
    ['Open with a due date',String(c.with_due)],
    ['Overdue',{text:c.with_due?String(c.overdue):'not measurable',bold:true,color:C.amb}],
    ['Oldest open CAR',c.oldest_age==null?'—':c.oldest_age+' days'],
    ['Median open CAR',c.median_age==null?'—':c.median_age+' days'],
    ["Share of the month's CARs closed in-month",pctClosed==null?'—':pctClosed+'%']];
  table(s,cols,rows,{y:1.80,rowH:0.36,hdrSize:7.5,size:9.5});
  const rx=6.55, rw=W-L-rx;
  text(s,'The '+c.raised+' CARs raised in '+m.period.label,{x:rx,y:1.80,w:rw,h:0.22,size:8,bold:true,color:C.mut,caps:true});
  const frac=c.raised?c.closed/c.raised:0;
  rect(s,rx,2.10,rw,0.42,C.grn);
  if(frac<1) rect(s,rx+rw*frac,2.10,rw*(1-frac),0.42,C.amb);
  text(s,c.closed+' closed  ·  '+c.open+' still open',{x:rx,y:2.62,w:rw,h:0.22,size:9,color:C.mut});
  rule(s,rx,3.10,0.028,C.acc,1.15);
  text(s,m.narrative.cars.join('\n\n'),{x:rx+0.20,y:3.10,w:rw-0.2,h:3.0,size:9.5,color:C.ink,line:1.35});
  footer(s,m,n);
}

/* ---------- 9. comparison ---------- */
function comparison(pptx,m,n){
  const s=pptx.addSlide(); const t=m.totals, pm=m.prev_month, pq=m.prev_quarter;
  header(s,m,'Comparison','Against the previous period',
    'The same measures, applied to the periods either side of '+m.period.label+'. Where a period had no audits, that is stated rather than compared.');
  const cols=[['Period',1.85,'left'],['Audits',0.85,'right'],['Points',0.85,'right'],['Conforming',1.15,'right'],
    ['Minor',0.85,'right'],['Major',0.85,'right'],['Conformity',1.4,'right']];
  const row=(label,audits,items,minor,major,conf)=>[label,String(audits),String(items),String(minor),String(major),
    {text:H.fp(conf),bold:true,color:conf==null?C.mut:C.acc}];
  table(s,cols,[row(m.period.label,m.audits_count,t.items,t.minor,t.major,t.conf),
    row(pm.label,pm.audits,pm.items,pm.minor,pm.major,pm.conf),
    row(pq.label,pq.audits,pq.items,pq.minor,pq.major,pq.conf)],{y:1.80,rowH:0.32,hdrSize:7.5,size:9});
  const rx=8.95, rw=W-L-rx;
  text(s,'What changed',{x:rx,y:1.80,w:rw,h:0.22,size:8,bold:true,color:C.mut,caps:true});
  text(s,m.narrative.comparison.join('\n\n'),{x:rx,y:2.08,w:rw,h:1.9,size:9,color:C.ink,line:1.35});

  const c=m.cars;
  text(s,'Corrective actions by period',{x:L,y:3.24,w:7,h:0.22,size:8,bold:true,color:C.mut,caps:true});
  table(s,[['',3.0,'left'],[pm.label,2.1,'right'],[m.period.label,2.1,'right']],
    [['Raised',String(c.prev_raised),String(c.raised)],
     ['Closed',String(c.prev_closed),String(c.closed)],
     ['Still open at report date','—',String(c.open)]],{y:3.50,rowH:0.30,hdrSize:7.5,size:9});

  const sites=Object.keys(m.quarter_sites);
  if(sites.length){
    text(s,'By site',{x:L,y:4.86,w:7,h:0.22,size:8,bold:true,color:C.mut,caps:true});
    const rows=sites.map(k=>{const v=m.quarter_sites[k];
      return [k,String(v.q_audits),H.fp(v.q_conf),String(v.m_audits),H.fp(v.m_conf),
        {text:v.delta==null?'—':(v.delta>0?'+':'')+v.delta.toFixed(1),color:C.mut}];});
    table(s,[['Site',2.4,'left'],[pq.label+' audits',1.35,'right'],[pq.label+' conformity',1.55,'right'],
      [m.period.label+' audits',1.35,'right'],[m.period.label+' conformity',1.6,'right'],['Change',1.0,'right']],
      rows,{y:5.12,rowH:0.30,hdrSize:7.5,size:9});
  }
  if(m.narrative.plan) text(s,'Audit plan. '+m.narrative.plan,{x:L,y:6.42,w:CW,h:0.5,size:8.5,color:C.mut,line:1.3});
  footer(s,m,n);
}

/* ---------- 10. the read ---------- */
function read(pptx,m,n){
  const s=pptx.addSlide(); const t=m.totals, c=m.cars;
  header(s,m,'The read','What '+m.period.label+' says','In plain sentences, for a reader who will not open the tables.');
  rule(s,L,1.80,0.028,C.acc,2.35);
  text(s,m.narrative.closing.join('\n\n'),{x:L+0.20,y:1.80,w:CW-0.2,h:2.4,size:10.5,color:C.ink,line:1.35});
  if(m.recommendations.length){
    text(s,'What would make the next month stronger',{x:L,y:4.30,w:CW,h:0.28,size:13,bold:true,color:C.deep});
    text(s,m.recommendations.map((r,i)=>(i+1)+'.  '+r).join('\n'),{x:L,y:4.64,w:CW,h:1.9,size:9.5,color:C.ink,line:1.3});
  }
  text(s,'Basis of this report. Figures are computed from the audit system database on '+m.period.as_of_label+': '
    +m.audits_count+' audits, '+t.items+' audit points, '+c.by_dep.length+' departments with open CARs. '
    +'Conformity is conforming points divided by conforming + minor + major points. N/A points and observations are excluded. No figure in this report is estimated.',
    {x:L,y:6.28,w:CW,h:0.6,size:8,color:C.mut,line:1.3});
  footer(s,m,n);
}

/* ---------- build ---------- */
function build(m){
  const pptx=newDeck();
  cover(pptx,m);
  summary(pptx,m,2);
  departments(pptx,m,3);
  majors(pptx,m,4);
  const mn=m.minors.length?Math.ceil(m.minors.length/21):1;
  minors(pptx,m,5);
  cars(pptx,m,5+mn);
  comparison(pptx,m,6+mn);
  read(pptx,m,7+mn);
  return pptx;
}

function fileName(m){ return 'monthly-audit-report-'+m.period.key+'.pptx'; }

async function download(m){
  const pptx=build(m);
  await pptx.writeFile({fileName:fileName(m)});
  return fileName(m);
}

window.MonthlyReportPptx=Object.assign(window.MonthlyReportPptx||{},{build,download,fileName,minors,cars,comparison,read});
})();
