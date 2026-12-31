/* Monthly report: the PowerPoint output, direction "the numbers are the design".
   Same model, same numbers, same sentences as the deck it replaces. White pages,
   one ink rule, figures at poster scale, no cards, no shadows. 16:9, Calibri. */
(function(){
'use strict';
const M=window.MonthlyReportModel;
const H=M.helpers;
const W=13.333,Hh=7.5,F='Calibri';
const L=0.90,RGT=W-0.90,CW=RGT-L;
const C={ink:'251F21',mut:'585254',line:'EAE9EA',hair:'F0EFEF',sage:'73A89A',deep:'3F7266',
  pale:'E2EDE8',pale2:'EAF2F0',white:'FFFFFF',red:'A8473F',amb:'A87A2A',
  ghost:'F4F3F3',bar:'F1F0F0',grid:'E6EDEF',mid:'B9B4B3'};
const R=h=>({color:h});

function T(s,body,o){
  o=o||{};
  const opt={x:o.x,y:o.y,w:o.w,h:o.h,fontFace:F,fontSize:o.size||10,bold:!!o.bold,
    color:o.color||C.ink,align:o.align||'left',valign:o.anchor||'top',margin:0,
    lineSpacingMultiple:o.line||1.15};
  if(o.caps) opt.charSpacing=o.track||1.0;
  s.addText(o.caps?String(body).toUpperCase():body,opt);
}
function rule(s,x,y,w,color,th){
  s.addShape('rect',{x,y,w,h:th||0.008,fill:R(color||C.line),line:{color:color||C.line,width:0}});
}
function rect(s,x,y,w,h,color){
  if(w<=0||h<=0) return;
  s.addShape('rect',{x,y,w,h,fill:R(color),line:{color:color,width:0}});
}
function bar(s,x,y,w,h,frac,color){
  rect(s,x,y,w,h,C.bar);
  const fw=Math.max(0,Math.min(1,frac))*w;
  if(fw>0.01) rect(s,x,y,fw,h,color||C.sage);
}

function headerB(s,m,eyebrow,title,lede){
  T(s,eyebrow,{x:L,y:0.58,w:7,h:0.22,size:8.5,bold:true,color:C.sage,caps:true,track:2.0});
  T(s,title,{x:L-0.03,y:0.84,w:CW+0.1,h:0.52,size:27,bold:true,color:C.ink});
  if(lede) T(s,lede,{x:L,y:1.40,w:CW,h:0.32,size:10.5,color:C.mut,line:1.1});
  rule(s,L,1.80,CW,C.ink,0.014);
}
function footer(s,m,n){
  rule(s,L,7.02,CW,C.hair,0.008);
  T(s,'Monthly Audit Report · '+m.period.label+' · Prepared by Youssef Emad, QHSE',
    {x:L,y:7.12,w:8.4,h:0.22,size:8,color:C.mut});
  if(n) T(s,String(n),{x:RGT-0.6,y:7.12,w:0.6,h:0.22,size:8,color:C.mut,align:'right'});
}

/* ruled table: small caps labels over an ink rule, hairlines between rows,
   numbers right aligned. No fills except a pale band for a group row. */
function tableB(s,cols,rows,o){
  o=o||{};
  const x0=o.colX==null?L:o.colX, y0=o.y||2.04, rowH=o.rowH||0.34, sz=o.size||9.5, hh=o.hdrH||0.27;
  const maxW=o.w||CW, total=cols.reduce((a,c)=>a+c[1],0), k=total>maxW?maxW/total:1;
  const WID=cols.map(c=>c[1]*k), TW=total*k, xs=[]; let x=x0;
  WID.forEach(w=>{xs.push(x);x+=w;});
  const cellOf=c=>(c&&typeof c==='object'&&!Array.isArray(c)&&c.text!==undefined)?c:{text:c};
  cols.forEach((c,i)=>{
    T(s,String(c[0]),{x:xs[i],y:y0,w:WID[i]-0.08,h:hh-0.04,size:o.hdrSize||7.5,bold:true,
      color:C.mut,align:c[2]||'left',caps:true,track:1.2,line:1.0});
  });
  rule(s,x0,y0+hh,TW,C.ink,0.014);
  let y=y0+hh+0.06;
  rows.forEach(row=>{
    const c0=cellOf(row[0]);
    if(c0.group){
      rect(s,x0,y,TW,rowH,C.pale2);
      T(s,String(c0.text),{x:x0+0.10,y,w:TW-0.2,h:rowH,size:8,bold:true,color:C.deep,anchor:'middle',caps:true,track:1.0});
      y+=rowH; return;
    }
    row.forEach((cell,ci)=>{
      const c=cellOf(cell);
      T(s,String(c.text==null?'':c.text),{x:xs[ci],y,w:WID[ci]-0.08,h:rowH,size:c.size||sz,
        bold:!!c.bold,color:c.color||C.ink,align:c.align||cols[ci][2]||'left',anchor:'middle'});
    });
    y+=rowH; rule(s,x0,y,TW,C.hair,0.008);
  });
  return y;
}

/* ---------- 1. cover: the month's conformity, at poster scale ---------- */
function cover(pptx,m){
  const s=pptx.addSlide();
  s.background={color:C.white};
  T(s,H.fp(m.totals.conf),{x:2.55,y:0.16,w:11.4,h:4.34,size:250,bold:true,color:C.pale});
  if(window.MR_LOGO) s.addImage({data:window.MR_LOGO,x:L,y:0.72,w:2.35,h:0.81});
  T(s,'Monthly audit report',{x:L,y:4.62,w:7,h:0.24,size:9,bold:true,color:C.sage,caps:true,track:2.2});
  T(s,m.period.label,{x:L-0.04,y:4.90,w:9,h:0.66,size:38,bold:true,color:C.ink});
  rule(s,L,5.72,3.0,C.sage,0.03);
  T(s,m.audits_count+' audits  ·  '+m.totals.items+' points checked  ·  target '+Math.round(m.target)+'%',
    {x:L,y:5.94,w:9,h:0.26,size:10.5,color:C.mut});
  T(s,'Prepared by Youssef Emad, QHSE  ·  data as at '+m.period.as_of_label,{x:L,y:6.62,w:8,h:0.24,size:9,color:C.mut});
  T(s,'Figures computed from the audit system database.',{x:RGT-5,y:6.62,w:5,h:0.24,size:8,color:C.mut,align:'right'});
  return s;
}

/* ---------- 2. summary: eight figures, one rule, the read ---------- */
function summary(pptx,m,n){
  const s=pptx.addSlide(); const t=m.totals,c=m.cars;
  s.background={color:C.white};
  headerB(s,m,'Month at a glance',m.period.label+' in one page','What ran, what it found, and what is still open.');
  const cw=(CW-3*0.30)/4;
  const big=[[String(m.audits_count),'AUDITS COMPLETED',C.ink],[String(t.items),'POINTS CHECKED',C.ink],
    [H.fp(t.conf),'CONFORMITY',C.ink],[String(c.open),'CARS STILL OPEN',C.red]];
  big.forEach((k,i)=>{
    const x=L+i*(cw+0.30);
    T(s,k[0],{x,y:1.94,w:cw,h:1.02,size:76,bold:true,color:k[2],anchor:'bottom'});
    T(s,k[1],{x,y:3.00,w:cw,h:0.22,size:8,bold:true,color:C.mut,caps:true,track:1.4});
    if(i<3) rect(s,x+cw+0.145,1.98,0.008,1.10,C.line);
  });
  rule(s,L,3.32,CW,C.ink,0.02);
  const sw=CW/5;
  const small=[[String(t.major),'MAJOR NCS'],[String(t.minor),'MINOR NCS'],[String(c.raised),'CARS RAISED'],
    [String(c.closed),'CARS CLOSED'],[H.fp(m.prev_quarter.conf),'LAST QUARTER']];
  small.forEach((k,i)=>{
    const x=L+i*sw;
    T(s,k[0],{x,y:3.44,w:sw-0.2,h:0.52,size:33,bold:true,color:C.deep});
    T(s,k[1],{x,y:4.00,w:sw-0.2,h:0.22,size:7.5,color:C.mut,caps:true,track:1.2});
  });
  rule(s,L,4.28,CW,C.hair,0.008);
  /* left: conformity against target */
  const pw=5.4;
  T(s,'CONFORMITY AGAINST THE '+Math.round(m.target)+'% TARGET',{x:L,y:4.42,w:pw,h:0.2,size:7.5,bold:true,color:C.mut,caps:true,track:1.2});
  bar(s,L,4.66,pw,0.30,(t.conf||0)/100,C.sage);
  const tx=L+pw*m.target/100;
  rect(s,tx-0.008,4.60,0.016,0.42,C.ink);
  T(s,'target '+Math.round(m.target)+'%',{x:Math.min(tx+0.06,L+pw-1.0),y:4.98,w:0.95,h:0.2,size:7.5,color:C.ink});
  T(s,H.fp(t.conf)+' this month  ·  '+H.fp(m.prev_quarter.conf)+' last quarter',{x:L,y:4.98,w:pw,h:0.2,size:8.5,color:C.mut});
  /* right: how the points fell */
  const rx=L+pw+0.6, rw=RGT-rx;
  T(s,'HOW THE '+t.items+' AUDITED POINTS FELL',{x:rx,y:4.42,w:rw,h:0.2,size:7.5,bold:true,color:C.mut,caps:true,track:1.2});
  let x=rx;
  [[t.conforming,C.sage],[t.minor,C.mid],[t.major,C.deep]].forEach(sg=>{
    const wd=t.items?rw*sg[0]/t.items:0; rect(s,x,4.66,Math.max(wd,0.04),0.30,sg[1]); x+=wd;
  });
  T(s,'Conforming '+t.conforming+'   ·   Minor '+t.minor+'   ·   Major '+t.major,{x:rx,y:4.98,w:rw,h:0.2,size:8.5,color:C.mut});
  rule(s,L,5.36,CW,C.hair,0.008);
  T(s,'THE READ',{x:L,y:5.46,w:2,h:0.2,size:7.5,bold:true,color:C.mut,caps:true,track:1.4});
  T(s,m.narrative.summary.join('  '),{x:L,y:5.64,w:CW,h:1.30,size:9.5,color:C.ink,line:1.35});
  footer(s,m,n);
}

/* ---------- section divider: the number is the design ---------- */
function divider(pptx,no,title,sub,items){
  const s=pptx.addSlide();
  s.background={color:C.white};
  T(s,no,{x:L-0.12,y:-0.42,w:6,h:3.8,size:236,bold:true,color:C.pale});
  T(s,title,{x:L,y:3.62,w:9.8,h:0.78,size:40,bold:true,color:C.ink});
  rule(s,L,4.52,2.4,C.sage,0.03);
  T(s,sub,{x:L,y:4.72,w:8.8,h:0.5,size:12,color:C.mut,line:1.25});
  T(s,items,{x:L,y:5.30,w:10.8,h:0.9,size:8.5,color:C.mut,line:1.45});
  return s;
}

/* ---------- 3. departments: a ruled ledger, conformity set large ---------- */
function departments(pptx,m,n){
  const s=pptx.addSlide(); s.background={color:C.white};
  headerB(s,m,'Results','Results by department',
    'Conformity is conforming points divided by all audited points. A point that failed is either minor or major, nothing is left out.');
  if(!m.rows.length){
    T(s,'No audit was recorded in '+m.period.label+', so there is no department result to show.',
      {x:L,y:2.2,w:CW,h:0.5,size:11,color:C.mut});
    footer(s,m,n); return;
  }
  const cols=[['Department',4.10,'left'],['Points',0.85,'right'],['Conforming',1.10,'right'],
    ['Minor',0.80,'right'],['Major',0.80,'right'],['Conformity',1.25,'right'],['vs target',1.00,'right'],['Audited',1.10,'right']];
  const rows=[]; const seen=[];
  m.rows.forEach(r=>{
    if(seen.indexOf(r.site)<0){ seen.push(r.site); const v=m.by_site[r.site];
      rows.push([{group:true,text:r.site+'  ·  '+v.audits+' audits, '+v.items+' points, conformity '+H.fp(v.conf)}]);
    }
    rows.push([{text:r.dept,size:11.5},String(r.items),String(r.conforming),String(r.minor),String(r.major),
      {text:H.fp(r.conf),bold:true,size:15,color:C.ink},
      {text:r.vs_target==null?'—':(r.vs_target>0?'+':'')+r.vs_target.toFixed(1),color:C.mut,size:9},
      {text:H.dmy(r.date),color:C.mut,size:9}]);
  });
  const y=tableB(s,cols,rows,{y:2.02,rowH:0.325,hdrSize:7.5,size:10});
  T(s,m.narrative.departments.join('\n\n'),{x:L,y:y+0.14,w:7.0,h:1.45,size:9,color:C.ink,line:1.28});
  if(m.narrative.not_audited) T(s,m.narrative.not_audited,{x:7.55,y:y+0.20,w:RGT-7.55,h:1.35,size:9,color:C.mut,line:1.3});
  footer(s,m,n);
}

/* ---------- 4. the nonconformity register: one ruled block per department ---------- */
const NC_MAXROWS=4, NC_ROW=0.42, NC_HEAD=0.70, NC_MORE=0.20;
function ncCardRows(g){ return g.rows.slice(0,NC_MAXROWS); }
function ncCardHeight(g,w,k){
  k=k||1;
  const textW=w-0.92*k, sz=7.8*k;
  const cpl=Math.max(12,textW/(sz*0.0068));
  let h=NC_HEAD*k;
  ncCardRows(g).forEach(f=>{
    const n=Math.max(1,Math.ceil(String(f.point).length/cpl));
    h+=(NC_ROW+(n-1)*0.13)*k;
  });
  if(g.rows.length>NC_MAXROWS) h+=NC_MORE*k;
  return h;
}
/* a department block: the name, its site, its two counts set as figures, then its first rows */
function ncCard(s,x,y,w,g,k){
  k=k||1;
  const h=ncCardHeight(g,w,k), textW=w-0.92*k, sz=7.8*k;
  const cpl=Math.max(12,textW/(sz*0.0068));
  const px=v=>v*k;
  rule(s,x,y,w,C.ink,0.012);
  T(s,g.dept,{x,y:y+px(0.11),w:w-px(1.95),h:px(0.28),size:12.5*k,bold:true,color:C.ink});
  T(s,g.site,{x,y:y+px(0.40),w:w-px(1.95),h:px(0.19),size:7.5*k,color:C.mut});
  T(s,String(g.major.length),{x:x+w-px(1.40),y:y+px(0.05),w:px(0.60),h:px(0.34),size:20*k,bold:true,
    color:g.major.length?C.amb:C.ink,align:'right'});
  T(s,'major',{x:x+w-px(1.40),y:y+px(0.42),w:px(0.60),h:px(0.17),size:6.4*k,color:C.mut,align:'right'});
  T(s,String(g.minor.length),{x:x+w-px(0.66),y:y+px(0.05),w:px(0.66),h:px(0.34),size:20*k,bold:true,color:C.ink,align:'right'});
  T(s,'minor',{x:x+w-px(0.66),y:y+px(0.42),w:px(0.66),h:px(0.17),size:6.4*k,color:C.mut,align:'right'});
  rule(s,x,y+px(0.64),w,C.hair,0.008);
  let ry=y+px(NC_HEAD);
  ncCardRows(g).forEach((f,ri)=>{
    const n=Math.max(1,Math.ceil(String(f.point).length/cpl));
    const th=n*(sz*1.28/72);
    const rh=(NC_ROW+(n-1)*0.13)*k;
    let tx=x;
    if(f.sev==='major'){
      T(s,'MAJOR',{x:tx,y:ry+px(0.06),w:px(0.62),h:px(0.16),size:5.6*k,bold:true,color:C.amb,caps:true,track:1.2});
      tx+=px(0.62);
    }
    T(s,f.point,{x:tx,y:ry+px(0.05),w:x+w-tx,h:th+px(0.04),size:sz,color:C.ink,bold:f.sev==='major',line:1.1});
    const my=ry+px(0.05)+th+px(0.02);
    const meta=[f.iso?'ISO '+f.iso:'',f.car_no,f.due?'due '+H.dmy(f.due):''].filter(Boolean).join('  ·  ');
    T(s,meta,{x:x,y:my,w:w-px(0.90),h:px(0.16),size:6.6*k,color:C.mut});
    if(f.status) T(s,f.status,{x:x+w-px(0.86),y:my-px(0.005),w:px(0.86),h:px(0.16),size:6.4*k,
      color:f.status==='open'?C.deep:C.mut,align:'right',caps:true,track:0.8});
    ry+=rh;
    if(ri<ncCardRows(g).length-1) rule(s,x,ry-px(0.04),w,C.hair,0.006);
  });
  if(g.rows.length>NC_MAXROWS){
    const more=g.rows.length-NC_MAXROWS;
    T(s,more+' more in the full register',{x,y:y+h-px(NC_MORE)+px(0.02),w,h:px(0.16),size:6.4*k,color:C.mut});
  }
  return h;
}
function nonconformities(pptx,m,n){
  if(!m.nc_total){
    const s=pptx.addSlide(); s.background={color:C.white};
    headerB(s,m,'Findings','Nonconformities','Every failed point is recorded as a finding and carries a corrective action request.');
    T(s,'No nonconformity was raised in '+m.period.label+'.',{x:L,y:2.2,w:CW,h:0.5,size:11,color:C.mut});
    footer(s,m,n); return 1;
  }
  const GAP=0.50, COLW=(CW-GAP)/2, BUD=5.00, VGAP=0.26;
  const slides=[];
  m.nc_sites.forEach(site=>{
    const all=site.depts.map(g=>({g,h:ncCardHeight(g,COLW)}));
    const per=4, k=Math.max(1,Math.ceil(all.length/per)), base=Math.floor(all.length/k), rem=all.length%k;
    let at=0;
    for(let ci=0;ci<k;ci++){
      const take=base+(ci<rem?1:0);
      const cards=all.slice(at,at+take); at+=take;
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
    const s=pptx.addSlide(); s.background={color:C.white};
    headerB(s,m,'Findings','Nonconformities · '+pg.site.site,
      pg.first
        ? (pg.site.site+': '+pg.site.major+' major, '+pg.site.minor+' minor across '+pg.site.dept_count+' '
           +(pg.site.dept_count===1?'department':'departments')+'. The figures in each block are that department\'s own count.')
        : (pg.site.site+' continued.'));
    /* one or two departments on a page: a single full-width register at a larger scale,
       so a thin month does not leave a page that is three quarters white */
    const flat=[]; pg.cols.forEach(col=>col.forEach(c=>flat.push(c)));
    const sparse=flat.length<=2, k=sparse?1.55:1, w=sparse?CW:COLW;
    const cols=sparse?[flat]:pg.cols;
    cols.forEach((col,ci)=>{
      let y=1.98;
      col.forEach(c=>{ ncCard(s,L+ci*(w+GAP),y,w,c.g,k); y+=ncCardHeight(c.g,w,k)+VGAP; });
    });
    footer(s,m,n+si);
  });
  return slides.length;
}

/* ---------- 5. CAR status ---------- */
function cars(pptx,m,n){
  const s=pptx.addSlide(); const c=m.cars;
  s.background={color:C.white};
  headerB(s,m,'Corrective actions','CAR status',
    'Every nonconformity is tracked to a corrective action request. This page is the state of that queue at '+m.period.as_of_label+'.');
  const pctClosed=c.raised?Math.round(100*c.closed/c.raised):null;
  const cols=[['Measure',4.10,'left'],['Value',1.30,'right']];
  const rows=[['Raised in '+m.period.label,{text:String(c.raised),bold:true}],
    ['Closed in '+m.period.label,{text:String(c.closed),bold:true}],
    ['Open at report date',{text:String(c.open),bold:true}],
    ['Open and major',String(c.open_major)],
    ['Open with a due date',String(c.with_due)],
    ['Overdue',{text:c.with_due?String(c.overdue):'not measurable',bold:true,color:C.mut}],
    ['Oldest open CAR',c.oldest_age==null?'—':c.oldest_age+' days'],
    ['Median open CAR',c.median_age==null?'—':c.median_age+' days'],
    ["Share of the month's CARs closed in-month",pctClosed==null?'—':pctClosed+'%']];
  tableB(s,cols,rows,{y:2.02,rowH:0.38,hdrSize:7.5,size:10});
  const rx=6.55, rw=RGT-rx;
  const fw=(rw-0.30)/2;
  T(s,String(c.raised),{x:rx,y:1.88,w:rw,h:0.98,size:60,bold:true,color:C.ink});
  T(s,'RAISED IN '+m.period.label.toUpperCase(),{x:rx,y:2.92,w:rw,h:0.2,size:7.5,color:C.mut,caps:true,track:1.2});
  T(s,String(c.closed),{x:rx,y:3.16,w:fw,h:0.66,size:40,bold:true,color:C.deep});
  T(s,'CLOSED',{x:rx,y:3.84,w:fw,h:0.2,size:7.5,color:C.mut,caps:true,track:1.2});
  T(s,String(c.open),{x:rx+fw+0.30,y:3.16,w:fw,h:0.66,size:40,bold:true,color:C.red});
  T(s,'STILL OPEN',{x:rx+fw+0.30,y:3.84,w:fw,h:0.2,size:7.5,color:C.mut,caps:true,track:1.2});
  rule(s,rx,4.24,rw,C.hair,0.008);
  T(s,m.narrative.cars.join('\n\n'),{x:rx,y:4.36,w:rw,h:2.4,size:9.5,color:C.ink,line:1.35});
  footer(s,m,n);
}

/* ---------- 6. comparison ---------- */
function comparison(pptx,m,n){
  const s=pptx.addSlide(); const t=m.totals, pm=m.prev_month, pq=m.prev_quarter;
  s.background={color:C.white};
  headerB(s,m,'Comparison','Against the previous period',
    'The same measures, applied to the periods either side of '+m.period.label+'. Where a period had no audits, that is stated rather than compared.');
  const cols=[['Period',1.75,'left'],['Audits',0.80,'right'],['Points',0.80,'right'],['Conforming',1.10,'right'],
    ['Minor',0.80,'right'],['Major',0.80,'right'],['Conformity',1.20,'right']];
  const row=(label,audits,items,minor,major,conf)=>[label,String(audits),String(items),String(minor),String(major),
    {text:H.fp(conf),bold:true,size:14,color:conf==null?C.mut:C.ink}];
  tableB(s,cols,[row(m.period.label,m.audits_count,t.items,t.minor,t.major,t.conf),
    row(pm.label,pm.audits,pm.items,pm.minor,pm.major,pm.conf),
    row(pq.label,pq.audits,pq.items,pq.minor,pq.major,pq.conf)],{y:2.02,rowH:0.36,hdrSize:7.5,size:10});
  const rx=8.55, rw=RGT-rx;
  T(s,'WHAT CHANGED',{x:rx,y:2.02,w:rw,h:0.2,size:7.5,bold:true,color:C.mut,caps:true,track:1.4});
  T(s,m.narrative.comparison.join('\n\n'),{x:rx,y:2.28,w:rw,h:1.7,size:9,color:C.ink,line:1.35});
  if(m.narrative.plan){
    rule(s,rx,4.06,rw,C.hair,0.008);
    T(s,'AUDIT PLAN',{x:rx,y:4.16,w:rw,h:0.2,size:7.5,bold:true,color:C.mut,caps:true,track:1.4});
    T(s,m.narrative.plan,{x:rx,y:4.40,w:rw,h:1.2,size:9,color:C.ink,line:1.35});
  }

  const c=m.cars;
  T(s,'CORRECTIVE ACTIONS BY PERIOD',{x:L,y:3.60,w:7,h:0.2,size:7.5,bold:true,color:C.mut,caps:true,track:1.4});
  tableB(s,[['',3.0,'left'],[pm.label,2.0,'right'],[m.period.label,2.0,'right']],
    [['Raised',String(c.prev_raised),String(c.raised)],
     ['Closed',String(c.prev_closed),String(c.closed)],
     ['Still open at report date','—',String(c.open)]],{y:3.84,rowH:0.32,hdrSize:7.5,size:9.5});

  const sites=Object.keys(m.quarter_sites);
  if(sites.length){
    T(s,'BY SITE',{x:L,y:5.30,w:7,h:0.2,size:7.5,bold:true,color:C.mut,caps:true,track:1.4});
    const rows=sites.map(k=>{const v=m.quarter_sites[k];
      return [k,String(v.q_audits),H.fp(v.q_conf),String(v.m_audits),H.fp(v.m_conf),
        {text:v.delta==null?'—':(v.delta>0?'+':'')+v.delta.toFixed(1),color:C.mut}];});
    tableB(s,[['Site',2.4,'left'],[pq.label+' audits',1.30,'right'],[pq.label+' conformity',1.50,'right'],
      [m.period.label+' audits',1.30,'right'],[m.period.label+' conformity',1.55,'right'],['Change',0.90,'right']],
      rows,{y:5.54,rowH:0.30,hdrH:0.38,hdrSize:6.8,size:9.5});
  }
  footer(s,m,n);
}

/* ---------- 7. the read ---------- */
function read(pptx,m,n){
  const s=pptx.addSlide(); const t=m.totals, c=m.cars;
  s.background={color:C.white};
  headerB(s,m,'The read','What '+m.period.label+' says','In plain sentences, for a reader who will not open the tables.');
  T(s,m.narrative.closing.join('\n\n'),{x:L,y:1.98,w:CW,h:2.3,size:11.5,color:C.ink,line:1.35});
  if(m.recommendations.length){
    rule(s,L,4.66,CW,C.ink,0.012);
    T(s,'What would make the next month stronger',{x:L,y:4.78,w:CW,h:0.28,size:14,bold:true,color:C.ink});
    T(s,m.recommendations.map((r,i)=>(i+1)+'.  '+r).join('\n'),{x:L,y:5.14,w:CW,h:1.0,size:9.5,color:C.ink,line:1.3});
  }
  T(s,'Basis of this report. Figures are computed from the audit system database on '+m.period.as_of_label+': '
    +m.audits_count+' audits, '+t.items+' audit points, '+c.by_dep.length+' departments with open CARs. '
    +'Conformity is conforming points divided by conforming + minor + major points. N/A points and observations are excluded. No figure in this report is estimated.',
    {x:L,y:6.30,w:CW,h:0.6,size:8,color:C.mut,line:1.3});
  footer(s,m,n);
}

/* ---------- analysis slides ---------- */
function dashed(s,x1,y1,x2,y2,color){
  const up=y2<y1;
  s.addShape('line',{x:x1,y:up?y2:y1,w:Math.abs(x2-x1),h:Math.abs(y2-y1),
    line:{color:color||C.ink,width:0.9,dashType:'dash'},flipV:up});
}
function solid(s,x1,y1,x2,y2,color,width){
  const up=y2<y1;
  s.addShape('line',{x:x1,y:up?y2:y1,w:Math.abs(x2-x1),h:Math.abs(y2-y1),
    line:{color:color||C.sage,width:width||1.8},flipV:up});
}
function dot(s,cx,cy,r,color){
  s.addShape('ellipse',{x:cx-r,y:cy-r,w:2*r,h:2*r,fill:R(color||C.sage),line:{color:color||C.sage,width:0}});
}
function panelTitle(s,x,y,w,title,sub,fig){
  const runs=[{text:title,options:{bold:true,color:C.ink,fontSize:11,fontFace:F}}];
  if(sub) runs.push({text:'    '+sub,options:{color:C.mut,fontSize:8,fontFace:F}});
  s.addText(runs,{x,y,w:w-(fig?1.4:0),h:0.26,align:'left',valign:'middle',margin:0});
  if(fig) T(s,fig,{x:x+w-1.35,y,w:1.35,h:0.24,size:8.5,bold:true,color:C.deep,align:'right'});
}
function lineChart(s,m,x,y,w,h){
  const a=m.analytics.trend, pts=a.points;
  const padL=0.46, padB=0.30, padT=0.16, padR=0.12;
  const px=x+padL, py=y+padT, pw=w-padL-padR, ph=h-padT-padB;
  const X=i=>px+(pts.length>1?pw*i/(pts.length-1):0);
  const Y=v=>py+ph*(1-v/100);
  [0,25,50,75,100].forEach(v=>{
    solid(s,px,Y(v),px+pw,Y(v),C.grid,0.6);
    T(s,String(v)+'%',{x:x,y:Y(v)-0.10,w:padL-0.06,h:0.18,size:7,color:C.mut,align:'right'});
  });
  dashed(s,px,Y(a.target),px+pw,Y(a.target),C.ink);
  T(s,'target '+a.target+'%',{x:px+0.06,y:Y(a.target)-0.20,w:1.1,h:0.18,size:7,color:C.ink});
  if(a.avg!=null){
    dashed(s,px,Y(a.avg),px+pw,Y(a.avg),'8FA3AB');
    T(s,'avg '+a.avg+'%',{x:px+0.06,y:Y(a.avg)+0.03,w:1.0,h:0.18,size:7,color:C.mut});
  }
  for(let i=1;i<pts.length;i++){
    if(pts[i-1].value==null||pts[i].value==null) continue;
    solid(s,X(i-1),Y(pts[i-1].value),X(i),Y(pts[i].value),C.sage,2.0);
  }
  pts.forEach((p,i)=>{
    if(p.value!=null){
      dot(s,X(i),Y(p.value),0.048,C.sage);
      T(s,String(p.value),{x:X(i)-0.35,y:Y(p.value)-0.26,w:0.7,h:0.2,size:8.5,bold:true,color:C.ink,align:'center'});
    }
    T(s,p.label,{x:X(i)-0.42,y:y+h-0.22,w:0.84,h:0.2,size:7.5,color:p.value==null?'A9A3A2':C.ink,align:'center'});
  });
}
function analysisTrend(pptx,m,n){
  const s=pptx.addSlide(); const a=m.analytics; s.background={color:C.white};
  headerB(s,m,'Analysis','Conformity against the target','The same measure the dashboard draws, month by month, with the target and the average.');
  lineChart(s,m,L,2.05,CW-1.6,3.55);
  T(s,a.trend.line,{x:L,y:5.80,w:CW-1.0,h:0.6,size:12,color:C.ink,line:1.3});
  footer(s,m,n);
}
function analysisSplit(pptx,m,n){
  const s=pptx.addSlide(); const sp=m.analytics.split; s.background={color:C.white};
  headerB(s,m,'Analysis','How the audited points fell','Every point checked this month, by result.');
  if(sp.empty){
    T(s,sp.line,{x:L,y:2.2,w:CW,h:0.6,size:12,color:C.ink});
    footer(s,m,n); return;
  }
  T(s,sp.conf==null?'—':sp.conf+'%',{x:L-0.04,y:1.98,w:4.4,h:1.58,size:112,bold:true,color:C.ink,anchor:'bottom'});
  T(s,'conformity across '+sp.total+' audited points',{x:L,y:3.66,w:4.6,h:0.3,size:11,color:C.mut});
  const bx=L+4.9, bw=RGT-bx, tot=sp.total||1;
  const segs=[[sp.conforming,C.sage,'Conforming'],[sp.minor,C.mid,'Minor'],[sp.major,C.deep,'Major'],[sp.unclassified,'D9D4D3','Unclassified']];
  let x=bx;
  segs.forEach(([v,col])=>{ if(!v) return; const wd=bw*v/tot; rect(s,x,2.35,wd,0.62,col);
    if(wd>0.5) T(s,String(v),{x,y:2.52,w:wd,h:0.3,size:14,bold:true,color:col===C.sage||col===C.deep?'FFFFFF':C.ink,align:'center'});
    x+=wd; });
  let ly=3.30;
  segs.forEach(([v,col,lab])=>{ if(!v) return;
    rect(s,bx,ly+0.06,0.14,0.14,col);
    T(s,lab+'  '+v,{x:bx+0.24,y:ly,w:3.4,h:0.24,size:11,color:C.ink});
    ly+=0.30; });
  T(s,sp.line,{x:L,y:5.60,w:CW,h:0.6,size:12,color:C.ink,line:1.3});
  footer(s,m,n);
}
function analysisMatrix(pptx,m,n){
  const s=pptx.addSlide(); const a=m.analytics, mx=a.matrix; s.background={color:C.white};
  headerB(s,m,'Analysis','Process by site','Conformity for each process at each site audited this month.');
  if(mx.empty){
    T(s,mx.line,{x:L,y:2.2,w:CW,h:0.5,size:12,color:C.ink});
    footer(s,m,n); return;
  }
  const labelW=1.15, gridX=L+labelW, gridW=CW-labelW;
  const cw=Math.min(1.35,gridW/Math.max(1,mx.cols.length)), ch=0.46, top=2.38;
  mx.cols.forEach((c,i)=>{
    T(s,c.label,{x:gridX+i*cw+0.02,y:top-0.40,w:cw-0.04,h:0.36,size:8,bold:true,color:C.mut,align:'center',line:1.0});
  });
  mx.rows.forEach((r,ri)=>{
    const ry=top+ri*(ch+0.10);
    T(s,r.label,{x:L,y:ry+0.12,w:labelW-0.10,h:0.26,size:11,bold:true,color:C.ink});
    r.cells.forEach((c,ci)=>{
      const cx=gridX+ci*cw+0.02;
      if(c.off) return;
      if(c.value==null){ rect(s,cx,ry,cw-0.04,ch,C.ghost);
        T(s,'–',{x:cx,y:ry+0.11,w:cw-0.04,h:0.26,size:11,color:'A9A3A2',align:'center'}); return; }
      rect(s,cx,ry,cw-0.04,ch,a.colour(c.value).replace('#',''));
      T(s,String(c.value),{x:cx,y:ry+0.10,w:cw-0.04,h:0.28,size:11,bold:true,
        color:c.value<75?C.ink:C.white,align:'center'});
    });
  });
  const ly=top+mx.rows.length*(ch+0.10)+0.18;
  const leg=[['DCEBE6','under 55'],['C6DFD8','55-64'],['9CC9BE','65-74'],['73A89A','75-84'],['3F7266','85+']];
  T(s,'Conformity',{x:L,y:ly,w:1.0,h:0.22,size:8,color:C.mut});
  leg.forEach(([col,lab],i)=>{ rect(s,L+1.05+i*1.25,ly+0.05,0.14,0.14,col);
    T(s,lab,{x:L+1.24+i*1.25,y:ly,w:1.1,h:0.22,size:8.5,color:C.ink}); });
  T(s,'– no audit this month · blank: not a process of that site',{x:L+6.6,y:ly,w:5.4,h:0.22,size:8,color:C.mut});
  T(s,mx.line,{x:L,y:ly+0.38,w:CW,h:0.5,size:12,color:C.ink,line:1.3});
  footer(s,m,n);
}
function analysisMovement(pptx,m,n){
  const s=pptx.addSlide(); const mv=m.analytics.movement; s.background={color:C.white};
  headerB(s,m,'Analysis','Movement since '+(mv.against||'the previous period'),
    'Conformity points gained or lost by the same process, against the most recent earlier month that holds an audit.');
  if(mv.empty){
    T(s,mv.line,{x:L,y:2.2,w:CW,h:0.6,size:12,color:C.ink});
    footer(s,m,n); return;
  }
  const nameW=3.6, chartX=L+nameW+0.2, chartW=CW-nameW-1.4, mid=chartX+chartW/2, half=chartW/2;
  const rowH=Math.min(0.62,4.2/Math.max(1,mv.rows.length)), y0=2.20;
  solid(s,mid,y0,mid,y0+mv.rows.length*rowH,'D9D4D3',0.8);
  mv.rows.forEach((r,i)=>{
    const ry=y0+i*rowH;
    T(s,r.name,{x:L,y:ry+0.04,w:nameW,h:0.28,size:11,color:C.ink});
    const wd=Math.abs(r.delta)/mv.max*half;
    if(r.delta>0) rect(s,mid,ry+0.09,wd,0.26,C.sage);
    else rect(s,mid-wd,ry+0.09,wd,0.26,C.red);
    T(s,(r.delta>0?'+':'')+r.delta,{x:mid+half+0.14,y:ry+0.04,w:1.0,h:0.28,size:11,bold:true,
      color:r.delta>0?C.deep:C.red,align:'left'});
  });
  if(mv.hidden) T(s,mv.hidden+' more not shown',{x:L,y:y0+mv.rows.length*rowH+0.06,w:nameW,h:0.22,size:8,color:C.mut});
  T(s,mv.line,{x:L,y:5.80,w:CW,h:0.6,size:12,color:C.ink,line:1.3});
  footer(s,m,n);
}
function analysisRepeats(pptx,m,n){
  const s=pptx.addSlide(); const rp=m.analytics.repeats; s.background={color:C.white};
  headerB(s,m,'Analysis','Repeat findings','The same audit point failing in more than one month.');
  if(rp.empty){
    T(s,rp.line,{x:L,y:2.2,w:CW,h:0.6,size:12,color:C.ink});
    footer(s,m,n); return;
  }
  rp.rows.forEach((r,i)=>{
    const ry=2.05+i*0.46;
    T(s,r.text,{x:L,y:ry,w:8.4,h:0.3,size:11,color:C.ink});
    for(let k=0;k<6;k++) rect(s,L+8.7+k*0.20,ry+0.07,0.15,0.18,k<r.months?C.sage:C.grid);
    T(s,r.months+'m',{x:L+10.0,y:ry,w:0.5,h:0.26,size:11,bold:true,color:C.deep,align:'right'});
  });
  T(s,rp.line,{x:L,y:5.70,w:CW,h:0.6,size:12,color:C.ink,line:1.3});
  footer(s,m,n);
}
function analysisAgeing(pptx,m,n){
  const s=pptx.addSlide(); const a=m.analytics.ageing; s.background={color:C.white};
  headerB(s,m,'Analysis','CAR ageing','How long each open corrective action has waited at the report date.');
  if(a.empty){
    T(s,a.line,{x:L,y:2.2,w:CW,h:0.6,size:12,color:C.ink});
    footer(s,m,n); return;
  }
  const max=Math.max(1,...a.bands.map(b=>b[1]));
  a.bands.forEach((b,i)=>{
    const ry=2.10+i*0.62;
    T(s,b[0],{x:L,y:ry+0.06,w:1.8,h:0.28,size:12,color:C.ink});
    bar(s,L+1.95,ry+0.08,7.4,0.28,b[1]/max,C.sage);
    T(s,String(b[1]),{x:L+9.55,y:ry+0.02,w:0.7,h:0.32,size:15,bold:true,color:C.ink,align:'right'});
  });
  T(s,'Open at the report date '+a.open+'  ·  closed this month '+a.closed+'  ·  oldest '+a.oldest+' days'
    +(a.with_due?'  ·  past action date '+a.overdue:'  ·  no action date recorded'),
    {x:L,y:5.30,w:CW,h:0.3,size:11,color:C.mut});
  T(s,a.line,{x:L,y:5.75,w:CW,h:0.6,size:12,color:C.ink,line:1.3});
  footer(s,m,n);
}
function analysisByDept(pptx,m,n){
  const s=pptx.addSlide(); const bd=m.analytics.byDept; s.background={color:C.white};
  headerB(s,m,'Analysis','Open CARs by department','Who holds the backlog, and how long the oldest has waited.');
  if(bd.empty){
    T(s,bd.line,{x:L,y:2.2,w:CW,h:0.6,size:12,color:C.ink});
    footer(s,m,n); return;
  }
  bd.rows.forEach((r,i)=>{
    const ry=2.10+i*0.58;
    T(s,r.name,{x:L,y:ry+0.04,w:4.2,h:0.28,size:12,color:C.ink});
    bar(s,L+4.3,ry+0.07,5.2,0.26,r.n/bd.max,C.sage);
    T(s,String(r.n),{x:L+9.65,y:ry,w:0.7,h:0.32,size:15,bold:true,color:C.ink,align:'right'});
    T(s,'oldest '+r.oldest+'d',{x:L+10.45,y:ry+0.04,w:1.6,h:0.28,size:10,color:C.mut});
  });
  if(bd.hidden) T(s,bd.hidden+' more not shown',{x:L,y:2.10+bd.rows.length*0.58+0.10,w:CW,h:0.24,size:9,color:C.mut});
  T(s,bd.line,{x:L,y:5.80,w:CW,h:0.6,size:12,color:C.ink,line:1.3});
  footer(s,m,n);
}

function analysisPhotos(pptx,m,n){
  const s=pptx.addSlide(); s.background={color:C.white};
  headerB(s,m,'Evidence','Photo evidence',
    m.photos_count?(m.photos_count+' photograph'+(m.photos_count===1?'':'s')+' recorded with '+m.photos.length+' finding'+(m.photos.length===1?'':'s')+' in '+m.period.label+'.')
      :'Photographs recorded against findings in '+m.period.label+'.');
  const shots=[];
  m.photos.forEach(g=>g.photos.forEach(p=>{ if(shots.length<6) shots.push({src:p,g}); }));
  if(!shots.length){
    T(s,'No photo is attached to any finding in '+m.period.label+'. Photos are added on the audit form and are kept with the finding.',
      {x:L,y:2.2,w:CW,h:0.6,size:12,color:C.ink,line:1.3});
    footer(s,m,n); return;
  }
  const cw=(CW-2*0.20)/3, chh=2.15, y0=2.02;
  shots.forEach((sh,i)=>{
    const cx=L+(i%3)*(cw+0.20), cy=y0+Math.floor(i/3)*(chh+0.62);
    try{ s.addImage({data:sh.src,x:cx,y:cy,w:cw,h:chh,sizing:{type:'cover',w:cw,h:chh}}); }catch(e){ rect(s,cx,cy,cw,chh,C.ghost); }
    T(s,sh.g.dept+' · '+sh.g.site,{x:cx,y:cy+chh+0.06,w:cw,h:0.22,size:9,bold:true,color:C.ink});
    T(s,sh.g.point,{x:cx,y:cy+chh+0.26,w:cw,h:0.22,size:8,color:C.mut});
  });
  footer(s,m,n);
}

function analysisPlan(pptx,m,n){
  const s=pptx.addSlide(), p=m.more.plan; s.background={color:C.white};
  headerB(s,m,'Analysis','Audit plan completion','What the '+p.q+' plan asked for, against what actually ran.');
  panelTitle(s,L,1.96,7.4,'Planned against done','per site, '+p.q,p.done+' of '+p.planned);
  if(p.empty){ T(s,p.line,{x:L,y:2.34,w:11.4,h:0.5,size:11,color:C.ink}); }
  else{
    tableB(s,[['Site',4.2,'left'],['Planned',1.6,'right'],['Ran',1.6,'right'],['Not run',1.6,'right']],
      p.rows.map(r=>[r.site,String(r.planned),String(r.done),String(r.planned-r.done)]),{y:2.34,rowH:0.36,size:10.5});
    T(s,(p.due?'Plan dated '+p.due+'. ':'')+'Audits that ran outside the plan: '+p.extra+'.',{x:L,y:4.60,w:11.4,h:0.4,size:10,color:C.mut});
  }
  T(s,p.line,{x:L,y:5.40,w:11.4,h:0.6,size:12,color:C.ink,line:1.25});
  footer(s,m,n);
}
function analysisQoq(pptx,m,n){
  const s=pptx.addSlide(), q=m.more.qoq; s.background={color:C.white};
  headerB(s,m,'Analysis','Quarter against quarter','The quarter this month sits in, against the one before it.');
  panelTitle(s,L,1.96,11.4,'The same measures, two quarters',q.cur+' against '+q.prev,'');
  if(q.empty){ T(s,q.line,{x:L,y:2.34,w:11.4,h:0.5,size:11,color:C.ink}); }
  else{
    tableB(s,[['Measure',5.0,'left'],[q.cur,2.8,'right'],[q.prev,2.8,'right']],
      q.rows.map(r=>[r[0],String(r[1]),String(r[2])]),{y:2.34,rowH:0.40,size:11});
  }
  T(s,q.line,{x:L,y:5.35,w:11.4,h:0.6,size:12,color:C.ink,line:1.25});
  footer(s,m,n);
}
function analysisRank(pptx,m,n){
  const s=pptx.addSlide(), r=m.more.rank; s.background={color:C.white};
  headerB(s,m,'Analysis','Department ranking across sites','Conformity per department this month, highest first.');
  panelTitle(s,L,1.96,11.4,'Ranked by conformity','the same measure as the matrix',r.rows.length+' ranked');
  if(r.empty){ T(s,r.line,{x:L,y:2.34,w:11.4,h:0.5,size:11,color:C.ink}); }
  else{
    const x0=L, xb=L+3.5, bw=5.2, y0=2.20, step=0.42;
    const weakest=Math.min.apply(null,r.rows.slice(0,10).map(x=>x.conf==null?100:x.conf));
    r.rows.slice(0,10).forEach((row,i)=>{
      const y=y0+i*step;
      T(s,row.name,{x:x0,y,w:3.4,h:0.3,size:10,color:C.ink});
      rect(s,xb,y+0.07,bw,0.18,C.bar);
      rect(s,xb,y+0.07,Math.max(0.04,bw*(row.conf||0)/100),0.18,row.conf===weakest?C.red:C.sage);
      T(s,row.conf==null?'—':row.conf.toFixed(1)+'%',{x:xb+bw+0.12,y,w:1.0,h:0.3,size:10,bold:true,color:C.ink});
      T(s,row.points+' pts · '+row.sites+(row.sites===1?' site':' sites'),{x:xb+bw+1.15,y,w:2.6,h:0.3,size:9,color:C.mut});
    });
  }
  T(s,r.line,{x:L,y:6.10,w:11.4,h:0.5,size:11,color:C.ink,line:1.2});
  footer(s,m,n);
}
function analysisClosure(pptx,m,n){
  const s=pptx.addSlide(), c=m.more.closure; s.background={color:C.white};
  headerB(s,m,'Analysis','CAR closures over time','Corrective actions raised and closed, month by month.');
  panelTitle(s,L,1.96,11.4,'Raised and closed','six months to '+m.period.label,'');
  if(c.empty){ T(s,c.line,{x:L,y:2.34,w:11.4,h:0.5,size:11,color:C.ink}); }
  else{
    const x0=L+0.6, w=10.4, h=2.9, y0=2.20, n2=c.rows.length, bw=w/n2;
    c.rows.forEach((row,i)=>{
      const x=x0+i*bw, wr=(bw-0.5)*0.42;
      const hr=row.raised/c.max*h, hc=row.closed/c.max*h;
      rect(s,x+0.1,y0+h-hr,wr,hr,'DCEBE6');
      rect(s,x+0.16+wr,y0+h-hc,wr,hc,C.sage);
      if(row.raised) T(s,String(row.raised),{x:x+0.05,y:y0+h-hr-0.3,w:wr+0.1,h:0.26,size:8.5,align:'center',color:C.mut});
      if(row.closed) T(s,String(row.closed),{x:x+0.16+wr,y:y0+h-hc-0.3,w:wr+0.1,h:0.26,size:8.5,align:'center',color:C.mut});
      T(s,row.label,{x:x,y:y0+h+0.06,w:bw,h:0.26,size:9,align:'center',color:C.mut});
    });
    rect(s,x0,y0+h,w,0.012,'DFE6E9');
    rect(s,L,5.40,0.12,0.12,'DCEBE6'); T(s,'Raised',{x:L+0.2,y:5.36,w:1.2,h:0.24,size:9,color:C.mut});
    rect(s,L+1.6,5.40,0.12,0.12,C.sage); T(s,'Closed',{x:L+1.8,y:5.36,w:1.2,h:0.24,size:9,color:C.mut});
  }
  T(s,c.line,{x:L,y:5.75,w:11.4,h:0.6,size:11,color:C.ink,line:1.2});
  footer(s,m,n);
}
function analysisSites(pptx,m,n){
  const s=pptx.addSlide(), v=m.more.sites; s.background={color:C.white};
  headerB(s,m,'Analysis','Site against site','Every site audited this month, side by side.');
  panelTitle(s,L,1.96,11.4,'Conformity, volume and backlog','',v.rows.length+(v.rows.length===1?' site':' sites'));
  if(v.empty){ T(s,v.line,{x:L,y:2.34,w:11.4,h:0.5,size:11,color:C.ink}); }
  else{
    tableB(s,[['Site',3.8,'left'],['Audits',1.3,'right'],['Points',1.3,'right'],['Conformity',1.8,'right'],['NCs',1.3,'right'],['Open CARs',1.8,'right']],
      v.rows.map(r=>[r.site,String(r.audits),String(r.points),r.conf==null?'—':r.conf.toFixed(1)+'%',String(r.nc),String(r.open)]),
      {y:2.34,rowH:0.42,size:11});
  }
  T(s,v.line,{x:L,y:5.45,w:11.4,h:0.6,size:12,color:C.ink,line:1.25});
  footer(s,m,n);
}
function analysisCloseavg(pptx,m,n){
  const s=pptx.addSlide(), c=m.more.closeavg; s.background={color:C.white};
  headerB(s,m,'Analysis','Average time to close a CAR','From the day it was raised to the day it closed.');
  panelTitle(s,L,1.96,11.4,'Days to close','measured on closed corrective actions','');
  if(c.empty){ T(s,c.line,{x:L,y:2.34,w:11.4,h:0.5,size:11,color:C.ink}); }
  else{
    T(s,String(c.avg),{x:L,y:2.00,w:3.0,h:1.34,size:110,bold:true,color:C.ink,anchor:'bottom'});
    T(s,'days on average',{x:L,y:3.48,w:3.4,h:0.3,size:11,color:C.mut});
    tableB(s,[['Measure',3.4,'left'],['Days',1.4,'right']],
      [['Median',String(c.med)],['Fastest',String(c.fast)],['Slowest',String(c.slow)],['Closed CARs measured',String(c.n)]],
      {y:2.24,rowH:0.42,size:11,colX:5.6});
  }
  T(s,c.line,{x:L,y:5.35,w:11.4,h:0.6,size:12,color:C.ink,line:1.25});
  footer(s,m,n);
}

/* ---------- build ---------- */
function build(m){
  const p=new PptxGenJS();
  p.defineLayout({name:'MR16x9',width:W,height:Hh});
  p.layout='MR16x9';
  p.author='Youssef Emad, QHSE';
  p.company='Raya Smart Buildings';
  p.title='Monthly Audit Report';
  const sel=m.sections||{};
  let n=1;
  cover(p,m); n++;
  summary(p,m,n); n++;
  const anyAnalysis=sel.trend||sel.split||sel.matrix||sel.movement||sel.repeats||sel.ageing||sel.bydept||sel.plan||sel.qoq||sel.rank||sel.closure||sel.sites||sel.closeavg;
  if(anyAnalysis){ divider(p,'01','Analysis','The dashboard measures, one to a slide, drawn at document scale.','Conformity against the target · how the points fell · process by site · movement · repeats · CAR ageing · open CARs by department · plan completion · quarter against quarter · ranking · closures · site against site · time to close'); n++; }
  if(sel.trend){ analysisTrend(p,m,n); n++; }
  if(sel.split){ analysisSplit(p,m,n); n++; }
  if(sel.matrix){ analysisMatrix(p,m,n); n++; }
  if(sel.movement){ analysisMovement(p,m,n); n++; }
  if(sel.repeats){ analysisRepeats(p,m,n); n++; }
  if(sel.ageing){ analysisAgeing(p,m,n); n++; }
  if(sel.bydept){ analysisByDept(p,m,n); n++; }
  if(sel.plan){ analysisPlan(p,m,n); n++; }
  if(sel.qoq){ analysisQoq(p,m,n); n++; }
  if(sel.rank){ analysisRank(p,m,n); n++; }
  if(sel.closure){ analysisClosure(p,m,n); n++; }
  if(sel.sites){ analysisSites(p,m,n); n++; }
  if(sel.closeavg){ analysisCloseavg(p,m,n); n++; }
  if(sel.res){ divider(p,'02','Results','What each department was measured against, and how it did.','Results by department, with the points checked, the conformity reached and the distance from target.'); n++; }
  if(sel.res){ departments(p,m,n); n++; }
  if(sel.nc||sel.cars){ divider(p,'03','Findings and actions','Every failed point, and the corrective action it opened.','The nonconformity register by department · CAR status and ageing'); n++; }
  if(sel.nc){ n+=nonconformities(p,m,n); }
  if(sel.cars){ cars(p,m,n); n++; }
  if(sel.cmp){ divider(p,'04','Comparison','The same measures, on the periods either side of this one.','Against the previous period, with the quarters lined up beside each other.'); n++; }
  if(sel.cmp){ comparison(p,m,n); n++; }
  if(sel.photos&&m.photos&&m.photos.length){ analysisPhotos(p,m,n); n++; }
  read(p,m,n);
  return p;
}
function fileName(m){ return 'monthly-audit-report-'+m.period.key+'.pptx'; }

/* ---------- motion ----------
   PptxGenJS cannot write transitions or timing, so the finished package is opened
   again and each slide gets a fade plus one entrance sequence: the shapes in draw
   order, in up to seven groups, 260ms apart, from a single click. Nothing here
   touches geometry, text or data. */
function timingXml(chunks){
  if(!chunks.length) return '';
  let id=5;
  const effects=chunks.map((chunk,ci)=>{
    return chunk.map((spid,i)=>{
      const node=i===0?(ci===0?'clickEffect':'afterEffect'):'withEffect';
      const delay=i===0?(ci===0?0:260):0;
      const a=id++, b=id++, c=id++;
      return '<p:par><p:cTn id="'+a+'" presetID="10" presetClass="entr" presetSubtype="0" fill="hold" grpId="0" nodeType="'+node+'">'
        +'<p:stCondLst><p:cond delay="'+delay+'"/></p:stCondLst><p:childTnLst>'
        +'<p:set><p:cBhvr><p:cTn id="'+b+'" dur="1" fill="hold"><p:stCondLst><p:cond delay="0"/></p:stCondLst></p:cTn>'
        +'<p:tgtEl><p:spTgt spid="'+spid+'"/></p:tgtEl><p:attrNameLst><p:attrName>style.visibility</p:attrName></p:attrNameLst></p:cBhvr>'
        +'<p:to><p:strVal val="visible"/></p:to></p:set>'
        +'<p:animEffect transition="in" filter="fade"><p:cBhvr><p:cTn id="'+c+'" dur="420"/>'
        +'<p:tgtEl><p:spTgt spid="'+spid+'"/></p:tgtEl></p:cBhvr></p:animEffect>'
        +'</p:childTnLst></p:cTn></p:par>';
    }).join('');
  }).join('');
  return '<p:timing><p:tnLst><p:par><p:cTn id="1" dur="indefinite" restart="never" nodeType="tmRoot"><p:childTnLst>'
    +'<p:seq concurrent="1" nextAc="seek"><p:cTn id="2" dur="indefinite" nodeType="mainSeq"><p:childTnLst>'
    +'<p:par><p:cTn id="3" fill="hold"><p:stCondLst><p:cond delay="indefinite"/></p:stCondLst><p:childTnLst>'
    +'<p:par><p:cTn id="4" fill="hold"><p:stCondLst><p:cond delay="0"/></p:stCondLst><p:childTnLst>'
    +effects
    +'</p:childTnLst></p:cTn></p:par>'
    +'</p:childTnLst></p:cTn></p:par>'
    +'</p:childTnLst></p:cTn></p:seq></p:childTnLst></p:cTn></p:par></p:tnLst></p:timing>';
}
async function animated(blob){
  if(!window.JSZip) return blob;
  const zip=await JSZip.loadAsync(blob);
  const slides=Object.keys(zip.files).filter(f=>/^ppt\/slides\/slide\d+\.xml$/.test(f))
    .sort((a,b)=>parseInt(a.replace(/\D+/g,''))-parseInt(b.replace(/\D+/g,'')));
  for(const f of slides){
    let xml=await zip.file(f).async('string');
    const tree=xml.slice(0,xml.indexOf('</p:spTree>'));
    const ids=[]; const re=/<p:cNvPr id="(\d+)"/g; let mm;
    while((mm=re.exec(tree))) ids.push(+mm[1]);
    if(!ids.length) continue;
    const groups=Math.min(7,ids.length), per=Math.ceil(ids.length/groups);
    const chunks=[]; for(let i=0;i<ids.length;i+=per) chunks.push(ids.slice(i,i+per));
    xml=xml.replace('</p:sld>','<p:transition spd="med"><p:fade/></p:transition>'+timingXml(chunks)+'</p:sld>');
    zip.file(f,xml);
  }
  return zip.generateAsync({type:'blob',mimeType:'application/vnd.openxmlformats-officedocument.presentationml.presentation',compression:'DEFLATE'});
}
function saveBlob(blob,name){
  const a=document.createElement('a');
  a.href=URL.createObjectURL(blob); a.download=name;
  document.body.appendChild(a); a.click();
  setTimeout(()=>{ URL.revokeObjectURL(a.href); a.remove(); }, 4000);
}
async function download(m){
  const pptx=build(m);
  const name=fileName(m);
  let blob=await pptx.write({outputType:'blob'});
  try{ blob=await animated(blob); }catch(e){ /* a deck without motion still opens */ }
  saveBlob(blob,name);
  return name;
}
window.MonthlyReportPptx=Object.assign(window.MonthlyReportPptx||{},{build,download,fileName,animated,timingXml,nonconformities,cars,comparison,read,analysisTrend,analysisSplit,analysisMatrix,analysisMovement,analysisRepeats,analysisAgeing,analysisByDept,analysisPhotos});
})();
