"use strict";

/* ================= Návod na sestavení šablony (přípravku) ================= */
const ROWS='ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const rowLabel=i=>i<26?ROWS[i]:ROWS[Math.floor(i/26)-1]+ROWS[i%26];
const TYP={
  O:{nazev:'Obrysová opěra',barva:'#2f6fb0'},
  K:{nazev:'Rohový jekl ke kostce',barva:'#c56a1b'},
  D:{nazev:'Distanční kostka',barva:'#2f8a4a'},
};

/* Výpočet plánu přípravku.
   Souřadnice palety: x podél noh (délka L), y napříč (šířka W). Paleta se staví bez spodních desek
   (kostky na mříži → svlaky → vrchní desky), spodní desky se přibijí po otočení.
   Každý díl má díru ve středu profilu; uzel mříže = střed díry. */
function planJig(p,opt){
  const e=eff(p), g=geom(e);
  const r=+opt.roztec, h=(+opt.profil)/2, tol=+opt.tol;
  const ko=g.boxes.filter(b=>b.kind==='kostka'), sv=g.boxes.filter(b=>b.kind==='svlak'), vr=g.boxes.filter(b=>b.kind==='vrch');
  const req=[]; // fixX/fixY: osa, kde musí díl přesně dosednout; dirX/dirY: na kterou stranu od výrobku díl stojí (0 = na střed)
  // 1) obrysové opěry – kratší strany (x=0, x=L): jedna na každou vrchní desku; y volné v rozsahu desky
  vr.forEach(b=>{
    [[-h,-1,'čelo A'],[g.L+h,1,'čelo B']].forEach(([x,d,s])=>req.push({typ:'O',x,fixX:true,dirX:d,y:(b.y0+b.y1)/2,yMin:b.y0+h,yMax:b.y1-h,strana:s}));
  });
  // delší strany (y=0, y=W): u každého svlaku; x volné v rozsahu svlaku
  sv.forEach(b=>{
    [[-h,-1,'bok A'],[g.W+h,1,'bok B']].forEach(([y,d,s])=>req.push({typ:'O',y,fixY:true,dirY:d,x:(b.x0+b.x1)/2,xMin:b.x0+h,xMax:b.x1-h,strana:s}));
  });
  // 2) rohové jekly ke kostkám – rohy mimo obvod; při 4 volných rozích stačí úhlopříčka
  const onX=x=>Math.abs(x)<0.5||Math.abs(x-g.L)<0.5, onY=y=>Math.abs(y)<0.5||Math.abs(y-g.W)<0.5;
  ko.forEach(b=>{
    let c=[[b.x0,b.y0,-1,-1],[b.x1,b.y0,1,-1],[b.x1,b.y1,1,1],[b.x0,b.y1,-1,1]].filter(([x,y])=>!onX(x)&&!onY(y));
    if(c.length===4)c=[c[0],c[2]];
    c.forEach(([x,y,sx,sy])=>req.push({typ:'K',x:x+sx*h,y:y+sy*h,fixX:true,fixY:true,dirX:sx,dirY:sy,roh:[sx,sy]}));
  });
  // 3) distanční kostky – v každé mezeře mezi vrchními deskami, mezi svlaky (díl na míru: šířka = mezera)
  for(let i=1;i<vr.length;i++){
    const y0=vr[i-1].y1, y1=vr[i].y0, gap=y1-y0; if(gap<=0.5)continue;
    for(let j=1;j<sv.length;j++){
      const a=sv[j-1].x1+h, b=sv[j].x0-h; if(b<a)continue;
      req.push({typ:'D',y:(y0+y1)/2,fixY:true,dirY:0,x:(a+b)/2,xMin:a,xMax:b,sirka:gap});
    }
  }
  const md=(v,m)=>((v%m)+m)%m;
  // podložka mezi dílem a výrobkem (díl stojí vně): s = vzdálenost k nejbližšímu uzlu „za“ požadovanou polohou
  const shim=(v,o,dir)=>md(dir*(o-v),r);
  const cost=(vals,o)=>vals.reduce((s,[v,d])=>{
    if(d===0){const q=md(v-o,r),dd=Math.min(q,r-q);return s+(dd>tol?100:0)}
    const t=shim(v,o,d);return s+(t>tol?1000:0)+t},0);
  const best=vals=>{let bo=0,bs=1e18;for(let o=0;o<r;o+=0.5){const c=cost(vals,o);if(c<bs){bs=c;bo=o}}return bo};
  const ox=best(req.filter(q=>q.fixX).map(q=>[q.x,q.dirX])), oy=best(req.filter(q=>q.fixY).map(q=>[q.y,q.dirY]));
  const i0=Math.floor((-h-ox)/r)-2, i1=Math.ceil((g.L+h-ox)/r)+2;
  const j0=Math.floor((-h-oy)/r)-2, j1=Math.ceil((g.W+h-oy)/r)+2;
  const axis=(v,o,fix,dir,mn,mx)=>{
    if(fix){
      if(dir===0){const i=Math.round((v-o)/r);return {i,ok:true,off:v-(o+i*r),s:0}}
      const s=shim(v,o,dir);const i=Math.round((v+dir*s-o)/r);return {i,ok:true,off:0,s:s>tol?Math.round(s):0};
    }
    let i=Math.round((v-o)/r);const a=Math.ceil((mn-o)/r-1e-9),b=Math.floor((mx-o)/r+1e-9);
    if(a<=b)return {i:clamp(i,a,b),ok:true,off:0,s:0};
    return {i,ok:false,off:0,s:0};
  };
  const parts=[];const cnt={O:0,K:0,D:0};
  req.forEach(q=>{
    const ax=axis(q.x,ox,q.fixX,q.dirX,q.xMin,q.xMax), ay=axis(q.y,oy,q.fixY,q.dirY,q.yMin,q.yMax);
    const nx=ox+ax.i*r, ny=oy+ay.i*r;
    cnt[q.typ]++;
    parts.push({...q,id:q.typ+cnt[q.typ],ci:ax.i-i0+1,rj:ay.i-j0,nx,ny,
      sx:ax.s,sy:ay.s,offY:Math.round(ay.off*2)/2,fail:!ax.ok||!ay.ok,
      // kreslí se na uzlu, podložka vyplní mezeru k výrobku
      px:nx,py:ny});
  });
  parts.forEach(pt=>pt.uzel=`${rowLabel(pt.rj)}${pt.ci}`);
  const seen={};parts.forEach(pt=>{(seen[pt.uzel]=seen[pt.uzel]||[]).push(pt.id)});
  const kolize=Object.entries(seen).filter(([u,a])=>a.length>1);
  return {g,e,r,h,ox,oy,i0,i1,j0,j1,parts,kolize,cols:i1-i0+1,rows:j1-j0+1};
}

/* SVG mříže s díly; krok = který krok je aktivní (díly dalších kroků se nekreslí) */
const KROKY=[
  {typ:'O',t:'Obrysové opěry',txt:'Nasaď opěry na obvod. Určují vnější rozměr palety.'},
  {typ:'K',t:'Rohové jekly ke kostkám',txt:'Nasaď jekly ke kostkám. Roh jeklu směřuje do rohu kostky (viz šipka).'},
  {typ:'D',t:'Distanční kostky',txt:'Nasaď distanční kostky do mezer mezi vrchními deskami. Hlídej šířku.'},
];
function jigSvg(J,krok,opts={}){
  const {g,r,h,ox,oy,i0,i1,j0,j1}=J;
  const xA=ox+i0*r, xB=ox+i1*r, yA=oy+j0*r, yB=oy+j1*r;
  const fs=r*0.42, pad=r*1.1;
  let s='';
  // mříž
  for(let i=i0;i<=i1;i++){const x=ox+i*r;s+=`<line x1="${x}" y1="${yA}" x2="${x}" y2="${yB}" stroke="#b9b6ad" stroke-width="${r*0.12}"/>`}
  for(let j=j0;j<=j1;j++){const y=oy+j*r;s+=`<line x1="${xA}" y1="${y}" x2="${xB}" y2="${y}" stroke="#b9b6ad" stroke-width="${r*0.12}"/>`}
  // popisky sloupců a řad
  for(let i=i0;i<=i1;i++){const x=ox+i*r, n=i-i0+1, strong=n%5===0;
    s+=`<text x="${x}" y="${yA-r*0.45}" font-size="${fs}" text-anchor="middle" fill="${strong?'#222':'#777'}" font-weight="${strong?700:400}">${n}</text>`;
    s+=`<text x="${x}" y="${yB+r*0.45+fs*0.8}" font-size="${fs}" text-anchor="middle" fill="${strong?'#222':'#777'}" font-weight="${strong?700:400}">${n}</text>`}
  for(let j=j0;j<=j1;j++){const y=oy+j*r, l=rowLabel(j-j0);
    s+=`<text x="${xA-r*0.5}" y="${y+fs*0.35}" font-size="${fs}" text-anchor="end" fill="#444" font-weight="600">${l}</text>`;
    s+=`<text x="${xB+r*0.5}" y="${y+fs*0.35}" font-size="${fs}" text-anchor="start" fill="#444" font-weight="600">${l}</text>`}
  // obrys palety + kostky + mezery desek (orientační)
  s+=`<rect x="0" y="0" width="${g.L}" height="${g.W}" fill="rgba(240,220,185,.35)" stroke="#8a6a3f" stroke-width="${r*0.05}" stroke-dasharray="${r*0.3} ${r*0.2}"/>`;
  g.boxes.filter(b=>b.kind==='vrch').forEach(b=>s+=`<rect x="${b.x0}" y="${b.y0}" width="${b.x1-b.x0}" height="${b.y1-b.y0}" fill="none" stroke="#c9ad83" stroke-width="${r*0.03}"/>`);
  g.boxes.filter(b=>b.kind==='kostka').forEach(b=>s+=`<rect x="${b.x0}" y="${b.y0}" width="${b.x1-b.x0}" height="${b.y1-b.y0}" fill="${krok>=1?'#d9b47e':'rgba(217,180,126,.35)'}" stroke="#6b4a22" stroke-width="${r*0.04}"/>`);
  // díly
  J.parts.forEach(pt=>{
    const ks=KROKY.findIndex(k=>k.typ===pt.typ);if(!opts.all&&ks>krok)return;
    const act=opts.all||ks===krok, col=pt.fail?'#c00':TYP[pt.typ].barva, op=act?1:0.35;
    const x=pt.px, y=pt.py;
    // podložky (šedě) mezi dílem a výrobkem
    if(pt.typ==='O'&&pt.sx)s+=`<rect x="${pt.dirX>0?x-h-pt.sx:x+h}" y="${y-h}" width="${pt.sx}" height="${2*h}" fill="#9aa3ad" opacity="${op}"/>`;
    if(pt.typ==='O'&&pt.sy)s+=`<rect x="${x-h}" y="${pt.dirY>0?y-h-pt.sy:y+h}" width="${2*h}" height="${pt.sy}" fill="#9aa3ad" opacity="${op}"/>`;
    if(pt.typ==='D'){const w=pt.sirka;s+=`<rect x="${x-h}" y="${pt.y-w/2}" width="${2*h}" height="${w}" fill="${col}" opacity="${op}" rx="${r*0.05}"/>`}
    else if(pt.typ==='K'){ // L-profil obepíná roh kostky z vnější strany
      const [sx,sy]=pt.roh, cx=x-sx*h, cy=y-sy*h, t=2*h, Lg=3*h; // roh dílu (podložky ho oddělují od kostky)
      const P=[[cx,cy],[cx-sx*Lg,cy],[cx-sx*Lg,cy+sy*t],[cx+sx*t,cy+sy*t],[cx+sx*t,cy-sy*Lg],[cx,cy-sy*Lg]];
      s+=`<polygon points="${P.map(q=>q.join(',')).join(' ')}" fill="${col}" opacity="${op}"/>`;
      if(pt.sx)s+=`<rect x="${Math.min(cx,cx-sx*pt.sx)}" y="${Math.min(cy,cy-sy*Lg)}" width="${pt.sx}" height="${Lg}" fill="#9aa3ad" opacity="${op}"/>`;
      if(pt.sy)s+=`<rect x="${Math.min(cx,cx-sx*Lg)}" y="${Math.min(cy,cy-sy*pt.sy)}" width="${Lg}" height="${pt.sy}" fill="#9aa3ad" opacity="${op}"/>`;
    } else s+=`<rect x="${x-h}" y="${y-h}" width="${2*h}" height="${2*h}" fill="${col}" opacity="${op}" rx="${r*0.05}"/>`;
    // díra / uzel
    s+=`<circle cx="${pt.nx}" cy="${pt.ny}" r="${r*0.11}" fill="#fff" stroke="${act?'#000':'#666'}" stroke-width="${r*0.04}" opacity="${act?1:0.6}"/>`;
    if(act){
      const lx=pt.nx, ly=pt.ny-(pt.typ==='D'?pt.sirka/2+r*0.25:h+r*0.25);
      s+=`<g><rect x="${lx-fs*1.25}" y="${ly-fs*0.95}" width="${fs*2.5}" height="${fs*1.15}" rx="${fs*0.2}" fill="${pt.fail?'#fff0f0':'#fff'}" stroke="${pt.fail?'#c00':'#333'}" stroke-width="${r*0.03}"/><text x="${lx}" y="${ly-fs*0.05}" font-size="${fs*0.82}" text-anchor="middle" font-weight="700" fill="#111">${pt.uzel}</text></g>`;
    }
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${xA-pad} ${yA-pad} ${xB-xA+2*pad} ${yB-yA+2*pad}" font-family="system-ui,sans-serif">${s}</svg>`;
}
