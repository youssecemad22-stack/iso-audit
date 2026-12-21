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


/* ---------- analysis slides: the dashboard's own analyses, drawn as slide shapes ---------- */
function dashed(s,x1,y1,x2,y2,color){
  const up=y2<y1;
  s.addShape('line',{x:x1,y:up?y2:y1,w:Math.abs(x2-x1),h:Math.abs(y2-y1),
    line:{color:color||C.red,width:0.9,dashType:'dash'},flipV:up});
}
function solid(s,x1,y1,x2,y2,color,width){
  const up=y2<y1;
  s.addShape('line',{x:x1,y:up?y2:y1,w:Math.abs(x2-x1),h:Math.abs(y2-y1),
    line:{color:color||C.acc,width:width||1.6},flipV:up});
}
function dot(s,cx,cy,r,color){
  s.addShape('ellipse',{x:cx-r,y:cy-r,w:2*r,h:2*r,fill:R(color||C.acc),line:{color:color||C.acc,width:0}});
}
function panelTitle(s,x,y,w,title,sub,fig){
  text(s,title,{x,y,w:w-1.2,h:0.24,size:11,bold:true,color:C.deep});
  if(sub) text(s,sub,{x,y:y+0.24,w:w-1.2,h:0.2,size:8,color:C.mut});
  if(fig) text(s,fig,{x:x+w-1.2,y,w:1.2,h:0.24,size:8.5,bold:true,color:C.deep,align:'right'});
}
function lineChart(s,m,x,y,w,h){
  const a=m.analytics.trend, pts=a.points;
  const padL=0.42, padB=0.30, padT=0.16, padR=0.12;
  const px=x+padL, py=y+padT, pw=w-padL-padR, ph=h-padT-padB;
  const X=i=>px+(pts.length>1?pw*i/(pts.length-1):0);
  const Y=v=>py+ph*(1-v/100);
  [0,25,50,75,100].forEach(v=>{
    solid(s,px,Y(v),px+pw,Y(v),'E6EDEF',0.6);
    text(s,String(v)+'%',{x:x,y:Y(v)-0.10,w:padL-0.04,h:0.18,size:7,color:C.mut,align:'right'});
  });
  dashed(s,px,Y(a.target),px+pw,Y(a.target),C.red);
  text(s,'target '+a.target+'%',{x:px+pw-1.1,y:Y(a.target)-0.22,w:1.1,h:0.18,size:7,color:C.red,align:'right'});
  if(a.avg!=null){
    dashed(s,px,Y(a.avg),px+pw,Y(a.avg),'8FA3AB');
    text(s,'avg '+a.avg+'%',{x:px+pw-1.0,y:Y(a.avg)+0.03,w:1.0,h:0.18,size:7,color:C.mut,align:'right'});
  }
  for(let i=1;i<pts.length;i++){
    if(pts[i-1].value==null||pts[i].value==null) continue;
    solid(s,X(i-1),Y(pts[i-1].value),X(i),Y(pts[i].value),C.acc,1.8);
  }
  pts.forEach((p,i)=>{
    if(p.value!=null){
      dot(s,X(i),Y(p.value),0.045,C.acc);
      text(s,String(p.value),{x:X(i)-0.35,y:Y(p.value)-0.26,w:0.7,h:0.2,size:8,bold:true,color:C.deep,align:'center'});
    }
    text(s,p.label,{x:X(i)-0.42,y:y+h-0.22,w:0.84,h:0.2,size:7.5,color:p.value==null?'9AACB2':C.ink,align:'center'});
  });
}
function analysisTrend(pptx,m,n){
  const s=pptx.addSlide(); const a=m.analytics;
  header(s,m,'Analysis','Conformity against the target','The same measure the dashboard draws, month by month.');
  panelTitle(s,L,1.78,7.9,'Conformity by month','each month in the window, with the target and the average','');
  lineChart(s,m,L,2.06,7.9,3.42);
  text(s,a.trend.line,{x:L,y:5.60,w:7.9,h:0.46,size:9,color:C.ink,line:1.25});
  /* the split, on the right */
  const sx=L+8.25, sw=CW-8.25, sp=a.split;
  panelTitle(s,sx,1.78,sw,'How the points fell','conforming, minor, major',sp.total?sp.total+' points':'');
  if(sp.empty){
    text(s,sp.line,{x:sx,y:2.30,w:sw,h:0.5,size:9,color:C.ink,line:1.25});
  } else {
    const tot=sp.total||1; let bx=sx;
    const segs=[[sp.conforming,'1F9D62'],[sp.minor,'E8A317'],[sp.major,'D64545'],[sp.unclassified,'8FA3AB']];
    segs.forEach(([v,col])=>{ if(!v) return; const wd=sw*v/tot; rect(s,bx,2.34,wd,0.42,col);
      if(wd>0.34) text(s,String(v),{x:bx,y:2.42,w:wd,h:0.26,size:9,bold:true,color:v===sp.conforming?'14262D':'FFFFFF',align:'center'});
      bx+=wd; });
    const legend=[[C.grn,'Conforming '+sp.conforming],['B97A08','Minor '+sp.minor],[C.red,'Major '+sp.major]];
    if(sp.unclassified) legend.push(['8FA3AB','Unclassified '+sp.unclassified]);
    legend.forEach(([col,lab],i)=>{
      rect(s,sx,2.94+i*0.24+0.05,0.12,0.12,col);
      text(s,lab,{x:sx+0.18,y:2.94+i*0.24,w:sw-0.2,h:0.2,size:8,color:C.ink});
    });
    const ly=2.94+legend.length*0.24+0.06;
    text(s,'Conformity '+sp.conf+'%',{x:sx,y:ly,w:sw,h:0.26,size:9.5,bold:true,color:C.deep});
    text(s,sp.line,{x:sx,y:ly+0.28,w:sw,h:0.6,size:9,color:C.ink,line:1.25});
  }
  footer(s,m,n);
}
function analysisMatrix(pptx,m,n){
  const s=pptx.addSlide(); const a=m.analytics, mx=a.matrix;
  header(s,m,'Analysis','Process by site, and what moved','Conformity for each process at each site audited this month, then the change since the previous period.');
  panelTitle(s,L,1.78,CW,'Process by site','conformity % for each process at each audited site',m.period.label);
  if(mx.empty){
    text(s,mx.line,{x:L,y:2.32,w:CW,h:0.4,size:9,color:C.ink});
  } else {
    const labelW=1.0, gridX=L+labelW, gridW=CW-labelW;
    const cw=Math.min(1.05,gridW/Math.max(1,mx.cols.length)), ch=0.40, top=2.58;
    mx.cols.forEach((c,i)=>{
      text(s,c.label,{x:gridX+i*cw+0.02,y:top-0.34,w:cw-0.04,h:0.32,size:7,bold:true,color:C.mut,align:'center',line:1.0});
    });
    mx.rows.forEach((r,ri)=>{
      const ry=top+ri*(ch+0.08);
      text(s,r.label,{x:L,y:ry+0.10,w:labelW-0.08,h:0.24,size:9.5,bold:true,color:C.ink});
      r.cells.forEach((c,ci)=>{
        const cx=gridX+ci*cw+0.02;
        if(c.off) return;
        if(c.value==null){ rect(s,cx,ry,cw-0.04,ch,'F2F6F7');
          text(s,'–',{x:cx,y:ry+0.09,w:cw-0.04,h:0.24,size:9,color:'9AACB2',align:'center'}); return; }
        rect(s,cx,ry,cw-0.04,ch,a.colour(c.value).replace('#',''));
        text(s,String(c.value),{x:cx,y:ry+0.08,w:cw-0.04,h:0.26,size:9,bold:true,
          color:(c.value>=55&&c.value<85)?C.ink:C.white,align:'center'});
      });
    });
    const ly=top+mx.rows.length*(ch+0.08)+0.06;
    const leg=[['D64545','under 55'],['E08A3C','55-64'],['E8B83B','65-74'],['5CB87F','75-84'],['1F9D62','85+']];
    text(s,'Conformity',{x:L,y:ly,w:0.9,h:0.2,size:7.5,color:C.mut});
    leg.forEach(([col,lab],i)=>{ rect(s,L+0.95+i*1.15,ly+0.04,0.12,0.12,col);
      text(s,lab,{x:L+1.12+i*1.15,y:ly,w:1.0,h:0.2,size:7.5,color:C.ink}); });
    text(s,mx.line,{x:L,y:ly+0.28,w:CW,h:0.3,size:9,color:C.ink});
  }
  /* movement: names on the left, a diverging chart to their right, the conclusion under it */
  const mv=a.movement, my=4.30;
  panelTitle(s,L,my,CW,'Movement since '+(mv.against||'the previous period'),'conformity points gained or lost, same process both periods',(mv.gains+mv.falls)+' moved');
  if(mv.empty){
    text(s,mv.line,{x:L,y:my+0.58,w:CW,h:0.36,size:9,color:C.ink,line:1.25});
  } else {
    const nameW=2.8, chartX=L+nameW+0.15, chartW=4.4, mid=chartX+chartW/2, half=chartW/2;
    const rowH=0.30, y0=my+0.62;
    solid(s,mid,y0,mid,y0+mv.rows.length*rowH,'C9D6DA',0.8);
    mv.rows.forEach((r,i)=>{
      const ry=y0+i*rowH;
      text(s,r.name,{x:L,y:ry,w:nameW,h:0.24,size:8.5,color:C.ink});
      const wd=Math.abs(r.delta)/mv.max*half;
      if(r.delta>0) rect(s,mid,ry+0.05,wd,0.18,C.grn);
      else rect(s,mid-wd,ry+0.05,wd,0.18,C.red);
      text(s,(r.delta>0?'+':'')+r.delta,{x:mid+half+0.08,y:ry,w:0.7,h:0.24,size:8.5,bold:true,
        color:r.delta>0?C.grn:C.red,align:'left'});
    });
    if(mv.hidden) text(s,mv.hidden+' more not shown',{x:L,y:y0+mv.rows.length*rowH,w:nameW,h:0.2,size:7.5,color:C.mut});
    text(s,mv.line,{x:L,y:y0+Math.max(1,mv.rows.length)*rowH+0.10,w:CW,h:0.3,size:9,color:C.ink});
  }
  footer(s,m,n);
}
function analysisBacklog(pptx,m,n){
  const s=pptx.addSlide(); const a=m.analytics;
  header(s,m,'Analysis','Findings that repeat, and the backlog','Which findings keep coming back, how long open corrective actions have waited, and who holds them.');
  /* repeats */
  panelTitle(s,L,1.74,CW,'Repeat findings','the same audit point failing in more than one month',a.repeats.rows.length?a.repeats.rows.length+' repeating':'');
  if(a.repeats.empty){
    text(s,a.repeats.line,{x:L,y:2.24,w:CW,h:0.30,size:9,color:C.ink,line:1.25});
  } else {
    a.repeats.rows.forEach((r,i)=>{
      const ry=2.26+i*0.28;
      text(s,r.text,{x:L,y:ry,w:8.6,h:0.24,size:8.5,color:C.ink});
      for(let k=0;k<6;k++) rect(s,L+8.9+k*0.14,ry+0.06,0.10,0.14,k<r.months?'D64545':'E6EDEF');
      text(s,r.months+'m',{x:L+9.85,y:ry,w:0.4,h:0.22,size:8,bold:true,color:C.deep,align:'right'});
    });
    text(s,a.repeats.line,{x:L,y:2.30+a.repeats.rows.length*0.28,w:CW,h:0.28,size:9,color:C.ink,line:1.25});
  }
  /* ageing */
  const ay=3.10;
  panelTitle(s,L,ay,CW,'CAR ageing','how long each open corrective action has waited',a.ageing.open?a.ageing.open+' open':'');
  if(a.ageing.empty){
    text(s,a.ageing.line,{x:L,y:ay+0.50,w:CW,h:0.30,size:9,color:C.ink});
  } else {
    const max=Math.max(1,...a.ageing.bands.map(b=>b[1]));
    a.ageing.bands.forEach((b,i)=>{
      const ry=ay+0.54+i*0.28;
      text(s,b[0],{x:L,y:ry+0.02,w:1.1,h:0.22,size:8.5,color:C.ink});
      bar(s,L+1.15,ry+0.04,6.4,0.17,b[1]/max,C.deep);
      text(s,String(b[1]),{x:L+7.65,y:ry,w:0.5,h:0.22,size:9,bold:true,color:C.deep,align:'right'});
    });
    text(s,a.ageing.line,{x:L,y:ay+0.58+a.ageing.bands.length*0.28,w:CW,h:0.28,size:9,color:C.ink,line:1.25});
  }
  /* by department */
  const dy=5.16;
  panelTitle(s,L,dy,CW,'Open CARs by department','who holds them, and how long the oldest has waited',a.byDept.total?a.byDept.total+' open':'');
  if(a.byDept.empty){
    text(s,a.byDept.line,{x:L,y:dy+0.50,w:CW,h:0.30,size:9,color:C.ink});
  } else {
    a.byDept.rows.forEach((r,i)=>{
      const ry=dy+0.54+i*0.28;
      text(s,r.name,{x:L,y:ry+0.02,w:3.0,h:0.22,size:8.5,color:C.ink});
      bar(s,L+3.1,ry+0.04,4.4,0.17,r.n/a.byDept.max,C.deep);
      text(s,String(r.n),{x:L+7.65,y:ry,w:0.5,h:0.22,size:9,bold:true,color:C.deep,align:'right'});
      text(s,'oldest '+r.oldest+'d',{x:L+8.3,y:ry,w:1.2,h:0.22,size:8,color:C.mut,align:'left'});
    });
    if(a.byDept.hidden) text(s,a.byDept.hidden+' more not shown',{x:L+9.7,y:dy+0.54,w:2.6,h:0.2,size:7.5,color:C.mut});
    text(s,a.byDept.line,{x:L,y:dy+0.58+a.byDept.rows.length*0.28,w:CW,h:0.28,size:9,color:C.ink,line:1.25});
  }
  footer(s,m,n);
}

/* ---------- build ---------- */

/* ---------- the six sections that need the quarter and the whole history ---------- */
function analysisPlan(pptx,m,n){
  const s=pptx.addSlide(), p=m.more.plan;
  header(s,m,'Analysis','Audit plan completion','What the '+p.q+' plan asked for, against what actually ran.');
  panelTitle(s,L,1.72,7.4,'Planned against done','per site, '+p.q,p.done+' of '+p.planned);
  if(p.empty){ text(s,p.line,{x:L,y:2.30,w:11.6,h:0.5,size:11,color:C.ink}); }
  else{
    table(s,[['Site',4.4],['Planned',1.8,'right'],['Ran',1.8,'right'],['Not run',1.8,'right']],
      p.rows.map(r=>[r.site,String(r.planned),String(r.done),String(r.planned-r.done)]),{y:2.10,rowH:0.34,size:11});
    text(s,(p.due?'Plan dated '+p.due+'. ':'')+'Audits that ran outside the plan: '+p.extra+'.',{x:L,y:4.6,w:11.6,h:0.4,size:10,color:C.mut});
  }
  text(s,p.line,{x:L,y:5.35,w:11.6,h:0.6,size:12,color:C.ink,line:1.25});
  footer(s,m,n);
}
function analysisQoq(pptx,m,n){
  const s=pptx.addSlide(), q=m.more.qoq;
  header(s,m,'Analysis','Quarter against quarter','The quarter this month sits in, against the one before it.');
  panelTitle(s,L,1.72,11.6,'The same measures, two quarters',q.cur+' against '+q.prev,'');
  if(q.empty){ text(s,q.line,{x:L,y:2.30,w:11.6,h:0.5,size:11,color:C.ink}); }
  else{
    table(s,[['Measure',5.0],[q.cur,3.0,'right'],[q.prev,3.0,'right']],
      q.rows.map(r=>[r[0],String(r[1]),String(r[2])]),{y:2.10,rowH:0.38,size:11.5});
  }
  text(s,q.line,{x:L,y:5.30,w:11.6,h:0.6,size:12,color:C.ink,line:1.25});
  footer(s,m,n);
}
function analysisRank(pptx,m,n){
  const s=pptx.addSlide(), r=m.more.rank;
  header(s,m,'Analysis','Department ranking across sites','Conformity per department this month, highest first.');
  panelTitle(s,L,1.72,11.6,'Ranked by conformity','the same measure as the matrix',r.rows.length+' ranked');
  if(r.empty){ text(s,r.line,{x:L,y:2.30,w:11.6,h:0.5,size:11,color:C.ink}); }
  else{
    const x0=L, xb=L+3.5, bw=5.2, y0=2.12, step=0.42;
    r.rows.slice(0,10).forEach((row,i)=>{
      const y=y0+i*step;
      text(s,row.name,{x:x0,y:y,w:3.4,h:0.3,size:10,color:C.ink});
      rect(s,xb,y+0.07,bw,0.18,'EEF3F4');
      rect(s,xb,y+0.07,Math.max(0.04,bw*(row.conf||0)/100),0.18,row.conf>=85?'1F9D62':row.conf>=75?'5CB87F':row.conf>=65?'E8B83B':row.conf>=55?'E08A3C':'D64545');
      text(s,row.conf==null?'—':row.conf.toFixed(1)+'%',{x:xb+bw+0.12,y:y,w:1.0,h:0.3,size:10,bold:true,color:C.ink});
      text(s,row.points+' pts · '+row.sites+(row.sites===1?' site':' sites'),{x:xb+bw+1.15,y:y,w:2.6,h:0.3,size:9,color:C.mut});
    });
  }
  text(s,r.line,{x:L,y:6.10,w:11.6,h:0.5,size:11,color:C.ink,line:1.2});
  footer(s,m,n);
}
function analysisClosure(pptx,m,n){
  const s=pptx.addSlide(), c=m.more.closure;
  header(s,m,'Analysis','CAR closures over time','Corrective actions raised and closed, month by month.');
  panelTitle(s,L,1.72,11.6,'Raised and closed','six months to '+m.period.label,'');
  if(c.empty){ text(s,c.line,{x:L,y:2.30,w:11.6,h:0.5,size:11,color:C.ink}); }
  else{
    const x0=L+0.6, w=10.4, h=2.9, y0=2.15, n2=c.rows.length, bw=w/n2;
    c.rows.forEach((row,i)=>{
      const x=x0+i*bw, wr=(bw-0.5)*0.42;
      const hr=row.raised/c.max*h, hc=row.closed/c.max*h;
      rect(s,x+0.1,y0+h-hr,wr,hr,'B97A08');
      rect(s,x+0.16+wr,y0+h-hc,wr,hc,'1F7A55');
      text(s,String(row.raised),{x:x+0.05,y:y0+h-hr-0.3,w:wr+0.1,h:0.26,size:8.5,align:'center',color:C.mut});
      text(s,String(row.closed),{x:x+0.16+wr,y:y0+h-hc-0.3,w:wr+0.1,h:0.26,size:8.5,align:'center',color:C.mut});
      text(s,row.label,{x:x,y:y0+h+0.06,w:bw,h:0.26,size:9,align:'center',color:C.mut});
    });
    rect(s,x0,y0+h,w,0.012,'DFE6E9');
    rect(s,L,5.35,0.12,0.12,'B97A08'); text(s,'Raised',{x:L+0.2,y:5.31,w:1.2,h:0.24,size:9,color:C.mut});
    rect(s,L+1.6,5.35,0.12,0.12,'1F7A55'); text(s,'Closed',{x:L+1.8,y:5.31,w:1.2,h:0.24,size:9,color:C.mut});
  }
  text(s,c.line,{x:L,y:5.70,w:11.6,h:0.6,size:11,color:C.ink,line:1.2});
  footer(s,m,n);
}
function analysisSites(pptx,m,n){
  const s=pptx.addSlide(), v=m.more.sites;
  header(s,m,'Analysis','Site against site','Every site audited this month, side by side.');
  panelTitle(s,L,1.72,11.6,'Conformity, volume and backlog','',v.rows.length+(v.rows.length===1?' site':' sites'));
  if(v.empty){ text(s,v.line,{x:L,y:2.30,w:11.6,h:0.5,size:11,color:C.ink}); }
  else{
    table(s,[['Site',4.0],['Audits',1.5,'right'],['Points',1.5,'right'],['Conformity',2.0,'right'],['NCs',1.5,'right'],['Open CARs',2.0,'right']],
      v.rows.map(r=>[r.site,String(r.audits),String(r.points),r.conf==null?'—':r.conf.toFixed(1)+'%',String(r.nc),String(r.open)]),
      {y:2.10,rowH:0.40,size:11.5});
  }
  text(s,v.line,{x:L,y:5.40,w:11.6,h:0.6,size:12,color:C.ink,line:1.25});
  footer(s,m,n);
}
function analysisCloseavg(pptx,m,n){
  const s=pptx.addSlide(), c=m.more.closeavg;
  header(s,m,'Analysis','Average time to close a CAR','From the day it was raised to the day it closed.');
  panelTitle(s,L,1.72,11.6,'Days to close','measured on closed corrective actions','');
  if(c.empty){ text(s,c.line,{x:L,y:2.30,w:11.6,h:0.5,size:11,color:C.ink}); }
  else{
    text(s,String(c.avg),{x:L,y:2.10,w:3.0,h:1.2,size:64,bold:true,color:C.deep});
    text(s,'days on average',{x:L,y:3.30,w:3.4,h:0.3,size:11,color:C.mut});
    table(s,[['Measure',3.6],['Days',1.6,'right']],
      [['Median',String(c.med)],['Fastest',String(c.fast)],['Slowest',String(c.slow)],['Closed CARs measured',String(c.n)]],
      {y:2.20,rowH:0.40,size:11.5,colX:5.6});
  }
  text(s,c.line,{x:L,y:5.30,w:11.6,h:0.6,size:12,color:C.ink,line:1.25});
  footer(s,m,n);
}

function build(m){
  const pptx=newDeck();
  const sel=m.sections||{};
  let n=1;
  cover(pptx,m); n++;
  summary(pptx,m,n); n++;
  if(sel.trend||sel.split){ analysisTrend(pptx,m,n); n++; }
  if(sel.matrix||sel.movement){ analysisMatrix(pptx,m,n); n++; }
  if(sel.ageing||sel.bydept||sel.repeats){ analysisBacklog(pptx,m,n); n++; }
  if(sel.plan){ analysisPlan(pptx,m,n); n++; }
  if(sel.qoq){ analysisQoq(pptx,m,n); n++; }
  if(sel.rank){ analysisRank(pptx,m,n); n++; }
  if(sel.closure){ analysisClosure(pptx,m,n); n++; }
  if(sel.sites){ analysisSites(pptx,m,n); n++; }
  if(sel.closeavg){ analysisCloseavg(pptx,m,n); n++; }
  if(sel.res){ departments(pptx,m,n); n++; }
  if(sel.maj){ majors(pptx,m,n); n++; }
  if(sel.min){ const mn=m.minors.length?Math.ceil(m.minors.length/21):1; minors(pptx,m,n); n+=mn; }
  if(sel.cars){ cars(pptx,m,n); n++; }
  if(sel.cmp){ comparison(pptx,m,n); n++; }
  read(pptx,m,n);
  return pptx;
}
function fileName(m){ return 'monthly-audit-report-'+m.period.key+'.pptx'; }

async function download(m){
  const pptx=build(m);
  await pptx.writeFile({fileName:fileName(m)});
  return fileName(m);
}

window.MonthlyReportPptx=Object.assign(window.MonthlyReportPptx||{},{build,download,fileName,minors,cars,comparison,read,analysisTrend,analysisMatrix,analysisBacklog});
})();
