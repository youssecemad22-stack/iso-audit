/* Monthly report: the PowerPoint output. Same model as the A4 print pages, so
   the deck and the PDF cannot disagree. 16:9, Inter, native editable text. */
(function(){
'use strict';
const M=window.MonthlyReportModel;
const H=M.helpers;

const C={ink:'14262D',mut:'5D7078',line:'DFE6E9',hair:'E6EDEF',deep:'0F3D4C',acc:'14A38B',red:'C0392B',amb:'B97A08',grn:'1F7A55',bg:'F3F6F7',white:'FFFFFF'};
const FONT='Inter';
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
  /* drawn as rows of text on a banded background rather than a native table:
     a native table's graphicFrame takes an id the shape counter then reuses,
     which is what makes PowerPoint offer to repair the file.
     o.autoRow lets a row grow when its text wraps, so no cell can run into the
     row below it. */
  o=o||{};
  const x0=(o.colX==null?L:o.colX), y0=o.y||1.80, rowH=o.rowH||0.30;
  const xs=[]; let x=x0;
  cols.forEach(c=>{ xs.push(x); x+=c[1]; });
  const cellOf=(cell)=>(cell&&typeof cell==='object'&&!Array.isArray(cell)&&cell.text!==undefined)?cell:{text:cell};
  const heightOf=(row)=>{
    if(!o.autoRow) return rowH;
    let h=rowH;
    row.forEach((cell,ci)=>{
      const c=cellOf(cell), sz=c.size||o.size||9;
      const w=Math.max(0.3,cols[ci][1]-0.14);
      const cpl=Math.max(6,(w)/(sz*0.0068));
      const n=Math.max(1,Math.ceil(String(c.text==null?'':c.text).length/cpl));
      h=Math.max(h,n*sz*1.32/72);
    });
    return h;
  };
  rect(slide,x0,y0,CW,rowH,C.bg);
  cols.forEach((c,i)=>{
    text(slide,String(c[0]),{x:xs[i]+0.06,y:y0,w:Math.max(0.2,c[1]-0.12),h:rowH,size:o.hdrSize||7.5,
      bold:true,color:C.mut,align:c[2]||'left',anchor:'middle'});
  });
  let y=y0+rowH;
  rows.forEach((row,ri)=>{
    const rh=heightOf(row);
    if(o.band!==false&&ri%2===1) rect(slide,x0,y,CW,rh,C.bg);
    row.forEach((cell,ci)=>{
      const c=cellOf(cell);
      const al=c.align||(cols[ci]&&cols[ci][2])||'left';
      text(slide,String(c.text==null?'':c.text),{x:xs[ci]+0.06,y:y,w:Math.max(0.2,cols[ci][1]-0.12),h:rh,
        size:c.size||o.size||9,bold:!!c.bold,color:c.color||C.ink,align:al,anchor:o.autoRow?'top':'middle',line:1.1});
    });
    y+=rh;
  });
  return y;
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
  let x=rx; const segs=[[t.conforming,C.acc],[t.minor,'9FB3B8'],[t.major,C.deep]];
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
/* ---------- 4. the nonconformity register: one card per department ----------
   The deck carries the shape of the register, not every row: each card shows its own
   counts and its first rows, majors first, and says how many more the full report holds. */
const NC_MAXROWS=4, NC_ROW=0.42, NC_HEAD=0.64, NC_MORE=0.20;
function ncCardRows(g){ return g.rows.slice(0,NC_MAXROWS); }
function ncCardHeight(g,w){
  const textW=w-0.92, sz=7.8;
  const cpl=Math.max(12,textW/(sz*0.0068));
  let h=NC_HEAD;
  ncCardRows(g).forEach(f=>{
    const n=Math.max(1,Math.ceil(String(f.point).length/cpl));
    h+=NC_ROW+(n-1)*0.13;
  });
  if(g.rows.length>NC_MAXROWS) h+=NC_MORE;
  return h;
}
function ncCard(s,x,y,w,g){
  const h=ncCardHeight(g,w), textW=w-0.92, sz=7.8;
  const cpl=Math.max(12,textW/(sz*0.0068));
  s.addShape('roundRect',{x,y,w,h,rectRadius:0.07,fill:{color:'FFFFFF'},line:{color:C.line,width:0.75}});
  /* the department, its site, and its counts as figures: the size of the problem first */
  text(s,g.dept,{x:x+0.18,y:y+0.11,w:w-1.85,h:0.26,size:12,bold:true,color:C.ink});
  text(s,g.site,{x:x+0.18,y:y+0.36,w:w-1.85,h:0.19,size:7.5,color:C.mut});
  const fx=x+w-0.18;
  text(s,String(g.major.length),{x:fx-1.32,y:y+0.10,w:0.56,h:0.28,size:14,bold:true,
    color:g.major.length?C.amb:C.ink,align:'right'});
  text(s,'major',{x:fx-1.32,y:y+0.38,w:0.56,h:0.17,size:6.4,color:C.mut,align:'right'});
  text(s,String(g.minor.length),{x:fx-0.60,y:y+0.10,w:0.60,h:0.28,size:14,bold:true,color:C.ink,align:'right'});
  text(s,'minor',{x:fx-0.60,y:y+0.38,w:0.60,h:0.17,size:6.4,color:C.mut,align:'right'});
  rule(s,x+0.18,y+0.60,w-0.36,C.hair,0.008);
  let ry=y+NC_HEAD;
  ncCardRows(g).forEach((f,ri)=>{
    const n=Math.max(1,Math.ceil(String(f.point).length/cpl));
    const th=n*(sz*1.28/72);
    const rh=NC_ROW+(n-1)*0.13;
    let tx=x+0.18;
    if(f.sev==='major'){
      rect(s,x+0.18,ry+0.07,0.035,rh-0.16,C.amb);
      const bw=0.46,bh=0.145;
      s.addShape('roundRect',{x:tx+0.10,y:ry+0.05,w:bw,h:bh,rectRadius:0.07,fill:{color:C.amb},line:{color:C.amb,width:0}});
      text(s,'MAJOR',{x:tx+0.10,y:ry+0.052,w:bw,h:bh-0.01,size:5.4,bold:true,color:'FFFFFF',align:'center',anchor:'middle'});
      tx+=0.10+bw+0.10;
    }
    text(s,f.point,{x:tx,y:ry+0.05,w:x+w-0.18-tx,h:th+0.04,size:sz,color:C.ink,
      bold:f.sev==='major',line:1.1});
    const my=ry+0.05+th+0.02;
    const meta=[f.iso?'ISO '+f.iso:'',f.car_no,f.due?'due '+H.dmy(f.due):''].filter(Boolean).join('  ·  ');
    text(s,meta,{x:x+0.18,y:my,w:w-1.05,h:0.16,size:6.6,color:C.mut});
    if(f.status){
      const open=f.status==='open', pw=0.50;
      s.addShape('roundRect',{x:x+w-0.18-pw,y:my-0.005,w:pw,h:0.155,rectRadius:0.077,
        fill:{color:open?'E7F5F1':'F1F5F6'},line:{color:open?'E7F5F1':'F1F5F6',width:0}});
      text(s,f.status,{x:x+w-0.18-pw,y:my,w:pw,h:0.15,size:6,color:open?'0D6B58':C.mut,align:'center',anchor:'middle'});
    }
    ry+=rh;
    if(ri<ncCardRows(g).length-1) rule(s,x+0.18,ry-0.03,w-0.36,C.hair,0.006);
  });
  if(g.rows.length>NC_MAXROWS){
    const more=g.rows.length-NC_MAXROWS;
    text(s,more+' more in the full register',{x:x+0.18,y:y+h-NC_MORE+0.02,w:w-0.36,h:0.16,size:6.4,color:C.mut});
  }
  return h;
}
function nonconformities(pptx,m,n){
  if(!m.nc_total){
    const s=pptx.addSlide();
    header(s,m,'Findings','Nonconformities','Every failed point is recorded as a finding and carries a corrective action request.');
    text(s,'No nonconformity was raised in '+m.period.label+'.',{x:L,y:2.2,w:CW,h:0.5,size:11,color:C.mut});
    footer(s,m,n); return 1;
  }
  const GAP=0.30, COLW=(CW-GAP)/2, BUD=5.02, VGAP=0.18;
  /* the site holds its departments: every slide belongs to one site, and the site's own
     counts stand in the lede before any card is read */
  const slides=[];
  m.nc_sites.forEach(site=>{
    const all=site.depts.map(g=>({g,h:ncCardHeight(g,COLW)}));
    /* four cards fit a slide; when a site needs two slides, its departments are split evenly
       between them (three and two, not four and one) so no slide carries a single card */
    const per=4, k=Math.max(1,Math.ceil(all.length/per)), base=Math.floor(all.length/k), rem=all.length%k;
    let at=0;
    for(let ci=0;ci<k;ci++){
      const take=base+(ci<rem?1:0);
      const cards=all.slice(at,at+take); at+=take;
      /* one card in each column before two in either, so two departments never sit stacked
         on the left with an empty column beside them */
      const half=Math.ceil(cards.length/2);
      const sum=a=>a.reduce((t,c)=>t+c.h+VGAP,0);
      let cols;
      if(sum(cards.slice(0,half))<=BUD&&sum(cards.slice(half))<=BUD){
        cols=[cards.slice(0,half),cards.slice(half)];
      }else{
        cols=[[],[]]; let i=0;
        for(let c=0;c<2&&i<cards.length;c++){
          let used=0;
          while(i<cards.length){
            const h=cards[i].h;
            if(cols[c].length&&used+h>BUD) break;
            cols[c].push(cards[i]); used+=h+VGAP; i++;
          }
        }
      }
      slides.push({site,cols,first:ci===0});
    }
  });
  slides.forEach((pg,si)=>{
    const s=pptx.addSlide();
    header(s,m,'Findings','Nonconformities · '+pg.site.site,
      pg.first
        ? (pg.site.site+': '+pg.site.major+' major, '+pg.site.minor+' minor across '+pg.site.dept_count+' '
           +(pg.site.dept_count===1?'department':'departments')+'. The figures in each card are that department\'s own count.')
        : (pg.site.site+' continued.'));
    pg.cols.forEach((col,ci)=>{
      let y=1.80;
      col.forEach(c=>{ ncCard(s,L+ci*(COLW+GAP),y,COLW,c.g); y+=c.h+VGAP; });
    });
    footer(s,m,n+si);
  });
  return slides.length;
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
    ['Overdue',{text:c.with_due?String(c.overdue):'not measurable',bold:true,color:C.mut}],
    ['Oldest open CAR',c.oldest_age==null?'—':c.oldest_age+' days'],
    ['Median open CAR',c.median_age==null?'—':c.median_age+' days'],
    ["Share of the month's CARs closed in-month",pctClosed==null?'—':pctClosed+'%']];
  table(s,cols,rows,{y:1.80,rowH:0.36,hdrSize:7.5,size:9.5});
  const rx=6.55, rw=W-L-rx;
  text(s,'The '+c.raised+' CARs raised in '+m.period.label,{x:rx,y:1.80,w:rw,h:0.22,size:8,bold:true,color:C.mut,caps:true});
  const frac=c.raised?c.closed/c.raised:0;
  rect(s,rx,2.10,rw,0.42,C.acc);
  if(frac<1) rect(s,rx+rw*frac,2.10,rw*(1-frac),0.42,'9FB3B8');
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
    line:{color:color||C.ink,width:0.9,dashType:'dash'},flipV:up});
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
  dashed(s,px,Y(a.target),px+pw,Y(a.target),C.ink);
  text(s,'target '+a.target+'%',{x:px+pw-1.1,y:Y(a.target)-0.22,w:1.1,h:0.18,size:7,color:C.ink,align:'right'});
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
  header(s,m,'Analysis','Conformity against the target','The same measure the dashboard draws, month by month, with the target and the average.');
  lineChart(s,m,L,1.95,CW-1.6,3.55);
  text(s,a.trend.line,{x:L,y:5.72,w:CW-1.0,h:0.6,size:12,color:C.ink,line:1.3});
  footer(s,m,n);
}
function analysisSplit(pptx,m,n){
  const s=pptx.addSlide(); const sp=m.analytics.split;
  header(s,m,'Analysis','How the audited points fell','Every point checked this month, by result.');
  if(sp.empty){
    text(s,sp.line,{x:L,y:2.2,w:CW,h:0.6,size:12,color:C.ink});
    footer(s,m,n); return;
  }
  text(s,sp.conf==null?'—':sp.conf+'%',{x:L,y:2.05,w:4.2,h:1.35,size:64,bold:true,color:C.deep});
  text(s,'conformity across '+sp.total+' audited points',{x:L,y:3.40,w:4.6,h:0.3,size:11,color:C.mut});
  const bx=L+4.9, bw=W-L-bx, tot=sp.total||1;
  const segs=[[sp.conforming,C.acc,'Conforming'],[sp.minor,'9FB3B8','Minor'],[sp.major,C.deep,'Major'],[sp.unclassified,'C9D6DA','Unclassified']];
  let x=bx;
  segs.forEach(([v,col])=>{ if(!v) return; const wd=bw*v/tot; rect(s,x,2.35,wd,0.62,col);
    if(wd>0.5) text(s,String(v),{x,y:2.52,w:wd,h:0.3,size:14,bold:true,color:col===C.acc?'FFFFFF':(col==='9FB3B8'||col==='C9D6DA'?C.ink:'FFFFFF'),align:'center'});
    x+=wd; });
  let ly=3.30;
  segs.forEach(([v,col,lab])=>{ if(!v) return;
    rect(s,bx,ly+0.06,0.14,0.14,col);
    text(s,lab+'  '+v,{x:bx+0.24,y:ly,w:3.4,h:0.24,size:11,color:C.ink});
    ly+=0.30; });
  text(s,sp.line,{x:L,y:5.60,w:CW,h:0.6,size:12,color:C.ink,line:1.3});
  footer(s,m,n);
}
function analysisMatrix(pptx,m,n){
  const s=pptx.addSlide(); const a=m.analytics, mx=a.matrix;
  header(s,m,'Analysis','Process by site','Conformity for each process at each site audited this month.');
  if(mx.empty){
    text(s,mx.line,{x:L,y:2.2,w:CW,h:0.5,size:12,color:C.ink});
    footer(s,m,n); return;
  }
  const labelW=1.15, gridX=L+labelW, gridW=CW-labelW;
  const cw=Math.min(1.35,gridW/Math.max(1,mx.cols.length)), ch=0.46, top=2.15;
  mx.cols.forEach((c,i)=>{
    text(s,c.label,{x:gridX+i*cw+0.02,y:top-0.40,w:cw-0.04,h:0.36,size:8,bold:true,color:C.mut,align:'center',line:1.0});
  });
  mx.rows.forEach((r,ri)=>{
    const ry=top+ri*(ch+0.10);
    text(s,r.label,{x:L,y:ry+0.12,w:labelW-0.10,h:0.26,size:11,bold:true,color:C.ink});
    r.cells.forEach((c,ci)=>{
      const cx=gridX+ci*cw+0.02;
      if(c.off) return;
      if(c.value==null){ rect(s,cx,ry,cw-0.04,ch,'F2F6F7');
        text(s,'–',{x:cx,y:ry+0.11,w:cw-0.04,ch:0.26,size:11,color:'9AACB2',align:'center'}); return; }
      rect(s,cx,ry,cw-0.04,ch,a.colour(c.value).replace('#',''));
      text(s,String(c.value),{x:cx,y:ry+0.10,w:cw-0.04,h:0.28,size:11,bold:true,
        color:c.value<75?C.ink:C.white,align:'center'});
    });
  });
  const ly=top+mx.rows.length*(ch+0.10)+0.18;
  const leg=[['CFE9E3','under 55'],['A8DCD1','55-64'],['6EC6B5','65-74'],['2FAE97','75-84'],['0B7A68','85+']];
  text(s,'Conformity',{x:L,y:ly,w:1.0,h:0.22,size:8,color:C.mut});
  leg.forEach(([col,lab],i)=>{ rect(s,L+1.05+i*1.25,ly+0.05,0.14,0.14,col);
    text(s,lab,{x:L+1.24+i*1.25,y:ly,w:1.1,h:0.22,size:8.5,color:C.ink}); });
  text(s,'– no audit this month · blank: not a process of that site',{x:L+6.6,y:ly,w:5.4,h:0.22,size:8,color:C.mut});
  text(s,mx.line,{x:L,y:ly+0.38,w:CW,h:0.5,size:12,color:C.ink,line:1.3});
  footer(s,m,n);
}
function analysisMovement(pptx,m,n){
  const s=pptx.addSlide(); const mv=m.analytics.movement;
  header(s,m,'Analysis','Movement since '+(mv.against||'the previous period'),
    'Conformity points gained or lost by the same process, against the most recent earlier month that holds an audit.');
  if(mv.empty){
    text(s,mv.line,{x:L,y:2.2,w:CW,h:0.6,size:12,color:C.ink});
    footer(s,m,n); return;
  }
  const nameW=3.6, chartX=L+nameW+0.2, chartW=CW-nameW-1.4, mid=chartX+chartW/2, half=chartW/2;
  const rowH=Math.min(0.62,4.2/Math.max(1,mv.rows.length)), y0=2.20;
  solid(s,mid,y0,mid,y0+mv.rows.length*rowH,'C9D6DA',0.8);
  mv.rows.forEach((r,i)=>{
    const ry=y0+i*rowH;
    text(s,r.name,{x:L,y:ry+0.04,w:nameW,h:0.28,size:11,color:C.ink});
    const wd=Math.abs(r.delta)/mv.max*half;
    if(r.delta>0) rect(s,mid,ry+0.09,wd,0.26,C.acc);
    else rect(s,mid-wd,ry+0.09,wd,0.26,C.red);
    text(s,(r.delta>0?'+':'')+r.delta,{x:mid+half+0.14,y:ry+0.04,w:1.0,h:0.28,size:11,bold:true,
      color:r.delta>0?C.deep:C.red,align:'left'});
  });
  if(mv.hidden) text(s,mv.hidden+' more not shown',{x:L,y:y0+mv.rows.length*rowH+0.06,w:nameW,h:0.22,size:8,color:C.mut});
  text(s,mv.line,{x:L,y:5.75,w:CW,h:0.6,size:12,color:C.ink,line:1.3});
  footer(s,m,n);
}
function analysisRepeats(pptx,m,n){
  const s=pptx.addSlide(); const rp=m.analytics.repeats;
  header(s,m,'Analysis','Repeat findings','The same audit point failing in more than one month.');
  if(rp.empty){
    text(s,rp.line,{x:L,y:2.2,w:CW,h:0.6,size:12,color:C.ink});
    footer(s,m,n); return;
  }
  rp.rows.forEach((r,i)=>{
    const ry=2.05+i*0.46;
    text(s,r.text,{x:L,y:ry,w:8.4,h:0.3,size:11,color:C.ink});
    for(let k=0;k<6;k++) rect(s,L+8.7+k*0.20,ry+0.07,0.15,0.18,k<r.months?'14A38B':'E6EDEF');
    text(s,r.months+'m',{x:L+10.0,y:ry,w:0.5,h:0.26,size:11,bold:true,color:C.deep,align:'right'});
  });
  text(s,rp.line,{x:L,y:5.70,w:CW,h:0.6,size:12,color:C.ink,line:1.3});
  footer(s,m,n);
}
function analysisAgeing(pptx,m,n){
  const s=pptx.addSlide(); const a=m.analytics.ageing;
  header(s,m,'Analysis','CAR ageing','How long each open corrective action has waited at the report date.');
  if(a.empty){
    text(s,a.line,{x:L,y:2.2,w:CW,h:0.6,size:12,color:C.ink});
    footer(s,m,n); return;
  }
  const max=Math.max(1,...a.bands.map(b=>b[1]));
  a.bands.forEach((b,i)=>{
    const ry=2.10+i*0.62;
    text(s,b[0],{x:L,y:ry+0.06,w:1.8,h:0.28,size:12,color:C.ink});
    bar(s,L+1.95,ry+0.08,7.4,0.28,b[1]/max,C.acc);
    text(s,String(b[1]),{x:L+9.55,y:ry+0.04,w:0.7,h:0.3,size:13,bold:true,color:C.deep,align:'right'});
  });
  text(s,'Open at the report date '+a.open+'  ·  closed this month '+a.closed+'  ·  oldest '+a.oldest+' days'
    +(a.with_due?'  ·  past action date '+a.overdue:'  ·  no action date recorded'),
    {x:L,y:5.30,w:CW,h:0.3,size:11,color:C.mut});
  text(s,a.line,{x:L,y:5.75,w:CW,h:0.6,size:12,color:C.ink,line:1.3});
  footer(s,m,n);
}
function analysisByDept(pptx,m,n){
  const s=pptx.addSlide(); const bd=m.analytics.byDept;
  header(s,m,'Analysis','Open CARs by department','Who holds the backlog, and how long the oldest has waited.');
  if(bd.empty){
    text(s,bd.line,{x:L,y:2.2,w:CW,h:0.6,size:12,color:C.ink});
    footer(s,m,n); return;
  }
  bd.rows.forEach((r,i)=>{
    const ry=2.10+i*0.58;
    text(s,r.name,{x:L,y:ry+0.04,w:4.2,h:0.28,size:12,color:C.ink});
    bar(s,L+4.3,ry+0.07,5.2,0.26,r.n/bd.max,C.acc);
    text(s,String(r.n),{x:L+9.65,y:ry+0.02,w:0.7,h:0.3,size:13,bold:true,color:C.deep,align:'right'});
    text(s,'oldest '+r.oldest+'d',{x:L+10.45,y:ry+0.04,w:1.6,h:0.28,size:10,color:C.mut});
  });
  if(bd.hidden) text(s,bd.hidden+' more not shown',{x:L,y:5.20,w:CW,h:0.24,size:9,color:C.mut});
  text(s,bd.line,{x:L,y:5.75,w:CW,h:0.6,size:12,color:C.ink,line:1.3});
  footer(s,m,n);
}
function analysisPhotos(pptx,m,n){
  const s=pptx.addSlide();
  header(s,m,'Evidence','Photo evidence',
    m.photos_count?(m.photos_count+' photograph'+(m.photos_count===1?'':'s')+' recorded with '+m.photos.length+' finding'+(m.photos.length===1?'':'s')+' in '+m.period.label+'.')
      :'Photographs recorded against findings in '+m.period.label+'.');
  const shots=[];
  m.photos.forEach(g=>g.photos.forEach(p=>{ if(shots.length<6) shots.push({src:p,g}); }));
  if(!shots.length){
    text(s,'No photo is attached to any finding in '+m.period.label+'. Photos are added on the audit form and are kept with the finding.',
      {x:L,y:2.2,w:CW,h:0.6,size:12,color:C.ink,line:1.3});
    footer(s,m,n); return;
  }
  const cw=(CW-2*0.18)/3, chh=2.15, y0=1.95;
  shots.forEach((sh,i)=>{
    const cx=L+(i%3)*(cw+0.18), cy=y0+Math.floor(i/3)*(chh+0.55);
    try{ s.addImage({data:sh.src,x:cx,y:cy,w:cw,h:chh,sizing:{type:'cover',w:cw,h:chh}}); }catch(e){ rect(s,cx,cy,cw,chh,C.bg); }
    text(s,sh.g.dept+' · '+sh.g.site,{x:cx,y:cy+chh+0.04,w:cw,h:0.22,size:9,bold:true,color:C.ink});
    text(s,sh.g.point,{x:cx,y:cy+chh+0.24,w:cw,h:0.22,size:8,color:C.mut});
  });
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
    const weakest=Math.min.apply(null,r.rows.slice(0,10).map(x=>x.conf==null?100:x.conf));
    r.rows.slice(0,10).forEach((row,i)=>{
      const y=y0+i*step;
      text(s,row.name,{x:x0,y:y,w:3.4,h:0.3,size:10,color:C.ink});
      rect(s,xb,y+0.07,bw,0.18,'EEF3F4');
      rect(s,xb,y+0.07,Math.max(0.04,bw*(row.conf||0)/100),0.18,row.conf===weakest?C.red:C.acc);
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
      rect(s,x+0.1,y0+h-hr,wr,hr,'CFE9E3');
      rect(s,x+0.16+wr,y0+h-hc,wr,hc,'14A38B');
      if(row.raised) text(s,String(row.raised),{x:x+0.05,y:y0+h-hr-0.3,w:wr+0.1,h:0.26,size:8.5,align:'center',color:C.mut});
      if(row.closed) text(s,String(row.closed),{x:x+0.16+wr,y:y0+h-hc-0.3,w:wr+0.1,h:0.26,size:8.5,align:'center',color:C.mut});
      text(s,row.label,{x:x,y:y0+h+0.06,w:bw,h:0.26,size:9,align:'center',color:C.mut});
    });
    rect(s,x0,y0+h,w,0.012,'DFE6E9');
    rect(s,L,5.35,0.12,0.12,'CFE9E3'); text(s,'Raised',{x:L+0.2,y:5.31,w:1.2,h:0.24,size:9,color:C.mut});
    rect(s,L+1.6,5.35,0.12,0.12,'14A38B'); text(s,'Closed',{x:L+1.8,y:5.31,w:1.2,h:0.24,size:9,color:C.mut});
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
  /* one section, one slide: switching a section off never drags its neighbour with it */
  if(sel.trend){ analysisTrend(pptx,m,n); n++; }
  if(sel.split){ analysisSplit(pptx,m,n); n++; }
  if(sel.matrix){ analysisMatrix(pptx,m,n); n++; }
  if(sel.movement){ analysisMovement(pptx,m,n); n++; }
  if(sel.repeats){ analysisRepeats(pptx,m,n); n++; }
  if(sel.ageing){ analysisAgeing(pptx,m,n); n++; }
  if(sel.bydept){ analysisByDept(pptx,m,n); n++; }
  if(sel.plan){ analysisPlan(pptx,m,n); n++; }
  if(sel.qoq){ analysisQoq(pptx,m,n); n++; }
  if(sel.rank){ analysisRank(pptx,m,n); n++; }
  if(sel.closure){ analysisClosure(pptx,m,n); n++; }
  if(sel.sites){ analysisSites(pptx,m,n); n++; }
  if(sel.closeavg){ analysisCloseavg(pptx,m,n); n++; }
  if(sel.res){ departments(pptx,m,n); n++; }
  if(sel.nc){ n+=nonconformities(pptx,m,n); }
  if(sel.cars){ cars(pptx,m,n); n++; }
  if(sel.cmp){ comparison(pptx,m,n); n++; }
  /* the photo slide prints only when there is a real photograph to show: an
     empty state belongs in the app's picker, not in a document he sends out */
  if(sel.photos&&m.photos&&m.photos.length){ analysisPhotos(pptx,m,n); n++; }
  read(pptx,m,n);
  return pptx;
}
function fileName(m){ return 'monthly-audit-report-'+m.period.key+'.pptx'; }

async function download(m){
  const pptx=build(m);
  await pptx.writeFile({fileName:fileName(m)});
  return fileName(m);
}

window.MonthlyReportPptx=Object.assign(window.MonthlyReportPptx||{},{build,download,fileName,nonconformities,cars,comparison,read,analysisTrend,analysisSplit,analysisMatrix,analysisMovement,analysisRepeats,analysisAgeing,analysisByDept,analysisPhotos});
})();
