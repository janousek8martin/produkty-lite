"use strict";
/* ================= Geometrie ================= */
const ZKOS=10; // mm – pevná velikost zkosení pro zobrazení
function geom(p){
  if(isRez(p)){const t=+p.t,w=+p.w,L=+p.L;
    return {n:0,k:0,L,W:w,H:t,z1:0,z2:0,z3:0,z4:t,centers:[],kx:[],gap:0,sum:0,m:0,vzor:'',spodek:'bez',fz:0,kz:0,rz:0,desky:[],
      boxes:[{kind:'rez',x0:0,x1:L,y0:0,y1:w,z0:0,z1:t}],rez:true}}
  const n=clamp(+p.nohy||3,2,5), k=clamp(+p.kostek||3,2,5);
  const L=+p.L, W=+p.W, sb=p.spodni, ko=p.kostka, sv=p.svlak, vr=p.vrch;
  const spodek=p.spodek||'nohy', bez=spodek==='bez';
  const side=i=>(i===0||i===n-1)?'Out':'In';
  const envOut=bez?+ko.wOut:Math.max(+sb.wOut,+ko.wOut);
  const c0=envOut/2, cN=W-envOut/2;
  const centers=[...Array(n)].map((_,i)=>c0+(cN-c0)*i/(n-1));
  const z1=bez?0:+sb.t, z2=z1+ +ko.h, z3=z2+ +sv.t, z4=z3+ +vr.t;
  const kx=[...Array(k)].map((_,j)=>(L-ko.l)*j/(k-1));
  const wR=+sb.wRam||+sb.wOut||100;
  const boxes=[];
  centers.forEach((c,i)=>{
    const o=side(i), bw=+sb['w'+o], kw=+ko['w'+o];
    if(!bez){
      const inner=spodek==='ram'&&o==='In';
      boxes.push({kind:'spodni',noha:i,outer:o==='Out',x0:inner?wR:0,x1:inner?L-wR:L,y0:c-bw/2,y1:c+bw/2,z0:0,z1:z1});
    }
    kx.forEach((x,j)=>boxes.push({kind:'kostka',noha:i,rada:j,outer:o==='Out',x0:x,x1:x+ +ko.l,y0:c-kw/2,y1:c+kw/2,z0:z1,z1:z2}));
  });
  if(spodek==='ram'){
    const sp=boxes.filter(b=>b.kind==='spodni');
    const yA=sp[0].y1, yB=sp[sp.length-1].y0;
    [0,L-wR].forEach(x=>boxes.push({kind:'ram',x0:x,x1:x+wR,y0:yA,y1:yB,z0:0,z1:z1}));
  }
  kx.forEach((x,j)=>{
    const cx=x+ko.l/2;let a=cx-sv.w/2,b=cx+ +sv.w/2;
    if(a<0){b-=a;a=0} if(b>L){a-=b-L;b=L}
    boxes.push({kind:'svlak',rada:j,x0:a,x1:b,y0:0,y1:W,z0:z2,z1:z3});
  });
  const vzor=(vr.vzor||'S').toUpperCase().replace(/[^SU]/g,'')||'S';
  const ws=[...vzor].map(ch=>ch==='U'?+vr.wU:+vr.wS);
  const sum=ws.reduce((a,b)=>a+b,0), m=ws.length;
  const gap=m>1?(W-sum)/(m-1):0;
  let y=m>1?0:(W-sum)/2;
  ws.forEach((w,i)=>{boxes.push({kind:'vrch',typ:vzor[i],x0:0,x1:L,y0:y,y1:y+w,z0:z3,z1:z4});y+=w+gap});
  // ---- zkosení (pevná velikost ZKOS; nastavitelná velikost je úkol na později) ----
  const fz=sb.frez&&!bez?Math.min(ZKOS,z1*0.9):0, rz=p.rohy?ZKOS:0, kz=0;
  const X=[1,0,0],Y=[0,1,0],Z=[0,0,1],neg=v=>v.map(t=>-t);
  const desky=boxes.filter(b=>b.kind==='spodni'||b.kind==='ram').map(b=>({...b}));
  if(fz>0){
    // spodní desky: zkosení horních podélných hran jen v úsecích mezi kostkami (EPAL/UIC)
    const kos=boxes.filter(b=>b.kind==='kostka');
    const split=(b,ax)=>{ // ax: 'x' deska podél x, 'y' deska podél y
      const lo=ax==='x'?b.x0:b.y0, hi=ax==='x'?b.x1:b.y1;
      const iv=kos.filter(k=>Math.min(k.x1,b.x1)-Math.max(k.x0,b.x0)>0.5&&Math.min(k.y1,b.y1)-Math.max(k.y0,b.y0)>0.5)
        .map(k=>ax==='x'?[Math.max(k.x0,lo),Math.min(k.x1,hi)]:[Math.max(k.y0,lo),Math.min(k.y1,hi)]).sort((a,c)=>a[0]-c[0]);
      const segs=[];let t=lo;
      iv.forEach(([a,c])=>{if(a>t+0.5)segs.push([t,a,true]);segs.push([Math.max(a,t),c,false]);t=Math.max(t,c)});
      if(hi>t+0.5)segs.push([t,hi,true]);
      return segs.map(([a,c,f])=>{const nb=ax==='x'?{...b,x0:a,x1:c}:{...b,y0:a,y1:c};
        if(f)nb.cuts=ax==='x'?[cham(Z,neg(Y),[0,b.y0,b.z1],fz),cham(Z,Y,[0,b.y1,b.z1],fz)]:[cham(Z,neg(X),[b.x0,0,b.z1],fz),cham(Z,X,[b.x1,0,b.z1],fz)];
        return nb});
    };
    const out=[];
    boxes.forEach(b=>{if(b.kind==='spodni')out.push(...split(b,'x'));else if(b.kind==='ram')out.push(...split(b,'y'));else out.push(b)});
    boxes.length=0;out.forEach(b=>boxes.push(b));
  }
  boxes.forEach(b=>{
    const c=(b.cuts||[]).slice();
    if(rz>0)c.push(cham(neg(X),neg(Y),[0,0,0],rz),cham(X,neg(Y),[L,0,0],rz),cham(X,Y,[L,W,0],rz),cham(neg(X),Y,[0,W,0],rz));
    if(c.length){let f=boxFaces(b);c.forEach(pl=>f=clipSolid(f,pl));b.faces=f}
  });
  return {n,k,L,W,H:z4,z1,z2,z3,z4,centers,kx,gap,sum,m,vzor,boxes,desky,spodek,fz,kz,rz};
}
/* rovina zkosení hrany mezi stěnami s normálami a, b (hrana prochází bodem e), velikost c */
function cham(a,b,e,c){const s=Math.SQRT1_2,n=[(a[0]+b[0])*s,(a[1]+b[1])*s,(a[2]+b[2])*s];return {n,d:n[0]*e[0]+n[1]*e[1]+n[2]*e[2]-c*s}}
function boxFaces(b){return [
  {n:[-1,0,0],q:[[b.x0,b.y0,b.z0],[b.x0,b.y1,b.z0],[b.x0,b.y1,b.z1],[b.x0,b.y0,b.z1]]},
  {n:[1,0,0],q:[[b.x1,b.y0,b.z0],[b.x1,b.y1,b.z0],[b.x1,b.y1,b.z1],[b.x1,b.y0,b.z1]]},
  {n:[0,-1,0],q:[[b.x0,b.y0,b.z0],[b.x1,b.y0,b.z0],[b.x1,b.y0,b.z1],[b.x0,b.y0,b.z1]]},
  {n:[0,1,0],q:[[b.x0,b.y1,b.z0],[b.x1,b.y1,b.z0],[b.x1,b.y1,b.z1],[b.x0,b.y1,b.z1]]},
  {n:[0,0,-1],q:[[b.x0,b.y0,b.z0],[b.x1,b.y0,b.z0],[b.x1,b.y1,b.z0],[b.x0,b.y1,b.z0]]},
  {n:[0,0,1],q:[[b.x0,b.y0,b.z1],[b.x1,b.y0,b.z1],[b.x1,b.y1,b.z1],[b.x0,b.y1,b.z1]]}]}
/* ořízne konvexní těleso (seznam stěn) rovinou n·p ≤ d */
function clipSolid(faces,pl){
  const {n,d}=pl, ev=p=>p[0]*n[0]+p[1]*n[1]+p[2]*n[2]-d, E=1e-7;
  const out=[], cap=[];
  for(const f of faces){
    const q=f.q,res=[];
    for(let i=0;i<q.length;i++){
      const A=q[i],B=q[(i+1)%q.length],da=ev(A),db=ev(B);
      if(da<=E)res.push(A);
      if(Math.abs(da)<=E)cap.push(A);
      if((da<-E&&db>E)||(da>E&&db<-E)){const t=da/(da-db);const P=[A[0]+(B[0]-A[0])*t,A[1]+(B[1]-A[1])*t,A[2]+(B[2]-A[2])*t];res.push(P);cap.push(P)}
    }
    if(res.length>=3)out.push({n:f.n,q:res});
  }
  const uniq=[];cap.forEach(p=>{if(!uniq.some(u=>Math.hypot(u[0]-p[0],u[1]-p[1],u[2]-p[2])<1e-4))uniq.push(p)});
  if(uniq.length>=3){
    const c=[0,1,2].map(i=>uniq.reduce((s,p)=>s+p[i],0)/uniq.length);
    const t=Math.abs(n[0])<0.9?[1,0,0]:[0,1,0];
    const u=[n[1]*t[2]-n[2]*t[1],n[2]*t[0]-n[0]*t[2],n[0]*t[1]-n[1]*t[0]];
    const v=[n[1]*u[2]-n[2]*u[1],n[2]*u[0]-n[0]*u[2],n[0]*u[1]-n[1]*u[0]];
    const ang=p=>{const w=[p[0]-c[0],p[1]-c[1],p[2]-c[2]];return Math.atan2(w[0]*v[0]+w[1]*v[1]+w[2]*v[2],w[0]*u[0]+w[1]*u[1]+w[2]*u[2])};
    uniq.sort((a,b)=>ang(a)-ang(b));
    out.push({n:n.slice(),q:uniq});
  }
  return out;
}

function warnings(p,g){
  const w=[];if(g.rez)return w;
  if(g.gap<0)w.push(`Vrchní desky se nevejdou: součet šířek ${fmt(g.sum)} mm > šířka palety ${fmt(g.W)} mm.`);
  else if(g.m>1&&g.gap>160)w.push(`Mezera mezi vrchními deskami je ${fmt(g.gap)} mm – zkontroluj počet/šířku desek.`);
  const sp=(g.desky||[]).filter(b=>b.kind==='spodni');
  for(let i=1;i<sp.length;i++){if(sp[i].y0<sp[i-1].y1-0.01){w.push('Nohy (spodní desky) se překrývají – zmenši šířku nebo počet noh.');break}}
  if(g.k*p.kostka.l>g.L)w.push('Kostky se v noze překrývají – součet délek kostek je větší než délka palety.');
  if(g.spodek!=='bez'&&(+p.kostka.wOut>+p.spodni.wOut||+p.kostka.wIn>+p.spodni.wIn))w.push('Kostka je širší než spodní deska (přesahuje).');
  if(+p.svlak.w<+p.kostka.l)w.push('Svlak je užší než délka kostky – kostka přesahuje pod svlakem.');
  return w;
}

/* ================= Kusovník a hřebíky ================= */
function kusovnik(p,g){
  const rows=[];
  if(g.rez)return [{dil:'Řezivo',d:g.L,s:g.W,t:g.H,ks:1,pozn:''}];
  const add=(dil,d,s,t,ks,pozn='')=>{
    const f=rows.find(r=>r.dil===dil&&r.d===d&&r.s===s&&r.t===t&&r.pozn===pozn);
    if(f)f.ks+=ks;else rows.push({dil,d,s,t,ks,pozn});
  };
  const nS=[...g.vzor].filter(c=>c==='S').length, nU=g.m-nS;
  if(nS)add(nU?'Vrchní deska široká':'Vrchní deska',g.L,+p.vrch.wS,+p.vrch.t,nS);
  if(nU)add('Vrchní deska úzká',g.L,+p.vrch.wU,+p.vrch.t,nU);
  add('Svlak (nosná deska)',g.W,+p.svlak.w,+p.svlak.t,g.k);
  const fr=g.fz>0?'frézované hrany mezi kostkami':'';
  const sp=g.desky.filter(b=>b.kind==='spodni');
  const same=sp.every(b=>b.x1-b.x0===sp[0].x1-sp[0].x0&&b.y1-b.y0===sp[0].y1-sp[0].y0);
  sp.forEach(b=>add(same?'Spodní deska':(b.outer?'Spodní deska krajní':'Spodní deska vnitřní'),b.x1-b.x0,b.y1-b.y0,+p.spodni.t,1,fr));
  g.desky.filter(b=>b.kind==='ram').forEach(b=>add('Spodní příčná deska (rám)',b.y1-b.y0,b.x1-b.x0,+p.spodni.t,1,fr));
  const sameK=+p.kostka.wOut===+p.kostka.wIn, kz='';
  add(sameK?'Kostka':'Kostka krajní',+p.kostka.l,+p.kostka.wOut,+p.kostka.h,2*g.k,kz);
  if(g.n>2)add(sameK?'Kostka':'Kostka vnitřní',+p.kostka.l,+p.kostka.wIn,+p.kostka.h,(g.n-2)*g.k,kz);
  return rows;
}
function hrebiky(p,g){
  if(g.rez)return [];
  const h=p.hreb||{};
  const kostY=g.boxes.filter(b=>b.kind==='kostka'&&b.rada===0);
  let nadS=0,nadU=0,mimoS=0,mimoU=0;
  g.boxes.filter(b=>b.kind==='vrch').forEach(t=>{
    const over=kostY.some(r=>Math.min(t.y1,r.y1)-Math.max(t.y0,r.y0)>1);
    if(t.typ==='U'){over?nadU+=g.k:mimoU+=g.k}else{over?nadS+=g.k:mimoS+=g.k}
  });
  const rows=[
    {misto:'Vrch → svlak → kostka (nad nohou)',typ:h.typNad,kriz:nadS+nadU,ks:nadS*(+h.nadS||0)+nadU*(+h.nadU||0)},
    {misto:'Vrch → svlak (mezi nohami)',typ:h.typMimo,kriz:mimoS+mimoU,ks:mimoS*(+h.mimoS||0)+mimoU*(+h.mimoU||0)},
  ];
  if(g.spodek!=='bez')rows.push({misto:'Spodní deska → kostka',typ:h.typSpodni,kriz:g.n*g.k,ks:g.n*g.k*(+h.spodni||0)});
  if(+h.svlak)rows.push({misto:'Svlak → kostka (navíc)',typ:h.typSvlak,kriz:g.n*g.k,ks:g.n*g.k*(+h.svlak||0)});
  return rows;
}

/* ================= 3D (vlastní ortografický renderer) ================= */
const COL={spodni:'#d6ab72',ram:'#d0a46a',rez:'#e1bd88',kostka:'#b9864c',svlak:'#c99a5e',vrchS:'#e3bf8a',vrchU:'#efd3a6'};
function shade(hex,f){
  const n=parseInt(hex.slice(1),16);let r=n>>16,g=n>>8&255,b=n&255;
  return `rgb(${Math.round(r*f)},${Math.round(g*f)},${Math.round(b*f)})`;
}
function hull(pts){
  const p=pts.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
  const cr=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);
  const lo=[],up=[];
  for(const q of p){while(lo.length>=2&&cr(lo[lo.length-2],lo[lo.length-1],q)<=0)lo.pop();lo.push(q)}
  for(let i=p.length-1;i>=0;i--){const q=p[i];while(up.length>=2&&cr(up[up.length-2],up[up.length-1],q)<=0)up.pop();up.push(q)}
  up.pop();lo.pop();return lo.concat(up);
}
function polyOverlap(A,B){
  // SAT pro konvexní polygony; dotyk hranou se nepočítá jako překryv
  for(const P of [A,B]){
    for(let i=0;i<P.length;i++){
      const a=P[i],b=P[(i+1)%P.length];const nx=b[1]-a[1],ny=a[0]-b[0];const len=Math.hypot(nx,ny);if(len<1e-9)continue;
      let a0=1e18,a1=-1e18,b0=1e18,b1=-1e18;
      for(const q of A){const v=(q[0]*nx+q[1]*ny)/len;a0=Math.min(a0,v);a1=Math.max(a1,v)}
      for(const q of B){const v=(q[0]*nx+q[1]*ny)/len;b0=Math.min(b0,v);b1=Math.max(b1,v)}
      if(a1<=b0+0.05||b1<=a0+0.05)return false;
    }
  }
  return true;
}
function render3D(boxes,o){
  const {w,h,yaw,pitch}=o, pad=o.pad??12;
  const ca=Math.cos(yaw),sa=Math.sin(yaw),cb=Math.cos(pitch),sbp=Math.sin(pitch);
  const r=[ca,sa,0], d=[-sa*cb,ca*cb,sbp];
  const u=[r[1]*d[2]-r[2]*d[1],r[2]*d[0]-r[0]*d[2],r[0]*d[1]-r[1]*d[0]];
  let mn=[1e9,1e9,1e9],mx=[-1e9,-1e9,-1e9];
  boxes.forEach(b=>{mn=[Math.min(mn[0],b.x0),Math.min(mn[1],b.y0),Math.min(mn[2],b.z0)];mx=[Math.max(mx[0],b.x1),Math.max(mx[1],b.y1),Math.max(mx[2],b.z1)]});
  const c=[(mn[0]+mx[0])/2,(mn[1]+mx[1])/2,(mn[2]+mx[2])/2];
  const P=(x,y,z)=>{const q=[x-c[0],y-c[1],z-c[2]];return [q[0]*r[0]+q[1]*r[1]+q[2]*r[2],-(q[0]*u[0]+q[1]*u[1]+q[2]*u[2])]};
  const light=(()=>{const l=[0.35,-0.55,0.85];const m=Math.hypot(...l);return l.map(v=>v/m)})();
  const items=boxes.map((b,i)=>{
    const bb={i,b,lo:[b.x0,b.y0,b.z0],hi:[b.x1,b.y1,b.z1]};
    const pts=[];for(const x of [b.x0,b.x1])for(const y of [b.y0,b.y1])for(const z of [b.z0,b.z1])pts.push(P(x,y,z));
    bb.minX=Math.min(...pts.map(p=>p[0]));bb.maxX=Math.max(...pts.map(p=>p[0]));
    bb.minY=Math.min(...pts.map(p=>p[1]));bb.maxY=Math.max(...pts.map(p=>p[1]));
    bb.hull=hull(pts);
    return bb;
  });
  // pořadí kreslení: separační roviny os → topologické řazení
  const N=items.length, adj=[...Array(N)].map(()=>[]), indeg=Array(N).fill(0), eps=0.01;
  for(let a=0;a<N;a++)for(let b=a+1;b<N;b++){
    const A=items[a],B=items[b];
    if(A.maxX<=B.minX+0.01||B.maxX<=A.minX+0.01||A.maxY<=B.minY+0.01||B.maxY<=A.minY+0.01)continue;
    if(!polyOverlap(A.hull,B.hull))continue;
    let first=null;
    for(let ax=0;ax<3&&first===null;ax++){
      if(Math.abs(d[ax])<1e-6)continue;
      if(A.hi[ax]<=B.lo[ax]+eps)first=d[ax]>0?[a,b]:[b,a];
      else if(B.hi[ax]<=A.lo[ax]+eps)first=d[ax]>0?[b,a]:[a,b];
    }
    if(first){adj[first[0]].push(first[1]);indeg[first[1]]++}
  }
  const depth=i=>{const b=items[i].b;const q=[(b.x0+b.x1)/2-c[0],(b.y0+b.y1)/2-c[1],(b.z0+b.z1)/2-c[2]];return q[0]*d[0]+q[1]*d[1]+q[2]*d[2]};
  const order=[],used=Array(N).fill(false);
  let ready=[...Array(N).keys()].filter(i=>indeg[i]===0);
  while(order.length<N){
    if(!ready.length){const rest=[...Array(N).keys()].filter(i=>!used[i]).sort((x,y)=>depth(x)-depth(y));ready=[rest[0]]}
    ready.sort((x,y)=>depth(x)-depth(y));
    const i=ready.shift();if(used[i])continue;used[i]=true;order.push(i);
    adj[i].forEach(j=>{if(--indeg[j]===0&&!used[j])ready.push(j)});
  }
  // měřítko
  const minX=Math.min(...items.map(i=>i.minX)),maxX=Math.max(...items.map(i=>i.maxX));
  const minY=Math.min(...items.map(i=>i.minY)),maxY=Math.max(...items.map(i=>i.maxY));
  const s=Math.min((w-2*pad)/(maxX-minX||1),(h-2*pad)/(maxY-minY||1));
  const ox=(w-(maxX-minX)*s)/2-minX*s, oy=(h-(maxY-minY)*s)/2-minY*s;
  const S=pt=>`${(pt[0]*s+ox).toFixed(1)},${(pt[1]*s+oy).toFixed(1)}`;
  let out='';
  for(const i of order){
    const b=items[i].b;
    const base=b.kind==='vrch'?(b.typ==='U'?COL.vrchU:COL.vrchS):COL[b.kind];
    const F=b.faces||boxFaces(b);
    for(const f of F){
      if(f.n[0]*d[0]+f.n[1]*d[1]+f.n[2]*d[2]<=1e-6)continue;
      const lit=Math.max(0,f.n[0]*light[0]+f.n[1]*light[1]+f.n[2]*light[2]);
      out+=`<polygon points="${f.q.map(q=>S(P(...q))).join(' ')}" fill="${shade(base,0.62+0.38*lit)}" stroke="#5a3d1f" stroke-width="${o.sw??0.8}" stroke-linejoin="round"/>`;
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid meet">${out}</svg>`;
}

/* ================= 2D výkresy ================= */
function views(p,g){
  if(g.rez)return viewsRez(g);
  const fs=Math.max(g.L,g.W)*0.032, sw=Math.max(g.L,g.W)*0.0016;
  const tick=fs*0.28, gapExt=fs*0.25;
  function svg(w,h,pad,body){
    const [pl,pt,pr,pb]=pad;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-pl} ${-pt} ${w+pl+pr} ${h+pt+pb}" font-size="${fs.toFixed(1)}" stroke-width="${sw.toFixed(2)}">${body}</svg>`;
  }
  const R=(x,y,w,h,cls)=>`<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${Math.max(0,w).toFixed(1)}" height="${Math.max(0,h).toFixed(1)}" class="${cls}"/>`;
  const Ln=(x1,y1,x2,y2,cls='w-dim')=>`<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" class="${cls}"/>`;
  const T=(x,y,txt,rot,sz)=>`<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" class="w-dimt" text-anchor="middle" stroke="none"${sz?` font-size="${(fs*sz).toFixed(1)}"`:''}${rot?` transform="rotate(-90 ${x.toFixed(1)} ${y.toFixed(1)})"`:''}>${txt}</text>`;
  const DL=dimKit(fs,tick,gapExt);
  const B=k=>g.boxes.filter(b=>b.kind===k);
  const H=g.H, Y=z=>H-z;
  const sp=g.desky.filter(b=>b.kind==='spodni'), ko=B('kostka'), sv=B('svlak'), vr=B('vrch');
  const d1=fs*1.0, d2=fs*1.45;   // d1 kóty nahoře, d2 dole a vpravo (popisek je mezi výkresem a čarou)

  // --- Čelní pohled (pohled ze strany kratší hrany – řez nohami)
  let f='';
  const fz=g.fz, kz=g.kz;
  sp.forEach(b=>{
    f+=R(b.y0,Y(b.z1),b.y1-b.y0,b.z1-b.z0,'w-wood2');
    if(fz>0)f+=Ln(b.y0,Y(g.z1-fz),b.y0+fz,Y(g.z1),'w-thin')+Ln(b.y1,Y(g.z1-fz),b.y1-fz,Y(g.z1),'w-thin'); // zkosení mezi kostkami (za řezem)
  });
  g.desky.filter(b=>b.kind==='ram').slice(0,1).forEach(b=>f+=R(b.y0,Y(b.z1),b.y1-b.y0,b.z1-b.z0,'w-wood2'));
  ko.filter(b=>b.rada===0).forEach(b=>{f+=R(b.y0,Y(b.z1),b.y1-b.y0,b.z1-b.z0,'w-wood3');if(kz>0)f+=Ln(b.y0+kz,Y(b.z1),b.y0+kz,Y(b.z0),'w-thin')+Ln(b.y1-kz,Y(b.z1),b.y1-kz,Y(b.z0),'w-thin')});
  sv.slice(0,1).forEach(b=>f+=R(0,Y(b.z1),g.W,b.z1-b.z0,'w-wood'));
  vr.forEach(b=>f+=R(b.y0,Y(b.z1),b.y1-b.y0,b.z1-b.z0,'w-wood'));
  const fp=[0,0,0,0]; // ext: vlevo, nahoře, vpravo, dole
  const put=(r,i)=>{f+=r.s;fp[i]=Math.max(fp[i],r.ext);return r.ext};
  put(DL.line([0,g.W,...vr.flatMap(b=>[b.y0,b.y1])],'h',0,d1,-1),1);
  const eb=put(DL.line([0,g.W,...sp.flatMap(b=>[b.y0,b.y1])],'h',H,d2,1),3);
  put(DL.line([0,g.W],'h',H,eb+fs*1.15,1),3);
  const er=put(DL.line([0,g.z1,g.z2,g.z3,g.z4].map(Y),'v',g.W,d1*0.8,1),2);
  put(DL.line([0,H],'v',g.W,er+fs*0.35,1),2);

  // --- Boční pohled (podél nohy)
  let s='';const sp2=[0,0,0,0];
  const put2=(r,i)=>{s+=r.s;sp2[i]=Math.max(sp2[i],r.ext);return r.ext};
  if(g.spodek!=='bez'){s+=R(0,Y(g.z1),g.L,g.z1,'w-wood2');
    if(fz>0){const kk=ko.filter(b=>b.noha===0);for(let i=1;i<kk.length;i++)s+=Ln(kk[i-1].x1,Y(g.z1-fz),kk[i].x0,Y(g.z1-fz),'w-thin')}}
  ko.filter(b=>b.noha===0).forEach(b=>{s+=R(b.x0,Y(b.z1),b.x1-b.x0,b.z1-b.z0,'w-wood3');if(kz>0)s+=Ln(b.x0+kz,Y(b.z1),b.x0+kz,Y(b.z0),'w-thin')+Ln(b.x1-kz,Y(b.z1),b.x1-kz,Y(b.z0),'w-thin')});
  sv.forEach(b=>s+=R(b.x0,Y(b.z1),b.x1-b.x0,b.z1-b.z0,'w-wood'));
  s+=R(0,Y(g.z4),g.L,g.z4-g.z3,'w-wood');
  const svDiff=Math.abs(+p.svlak.w-+p.kostka.l)>0.5;
  if(svDiff)put2(DL.line([0,g.L,...sv.flatMap(b=>[b.x0,b.x1])],'h',0,d1,-1),1);
  const eb2=put2(DL.line([0,g.L,...ko.filter(b=>b.noha===0).flatMap(b=>[b.x0,b.x1])],'h',H,d2,1),3);
  put2(DL.line([0,g.L],'h',H,eb2+fs*1.15,1),3);
  const er2=put2(DL.line([0,g.z1,g.z2,g.z3,g.z4].map(Y),'v',g.L,d1*0.8,1),2);
  put2(DL.line([0,H],'v',g.L,er2+fs*0.35,1),2);
  const nahore=Math.max(fp[1],sp2[1])+fs*0.3, dole=Math.max(fp[3],sp2[3])+fs*0.3;
  const cel=svg(g.W,H,[fs*0.8,nahore,fp[2]+fs*0.3,dole],f);
  const bok=svg(g.L,H,[fs*0.8,nahore,sp2[2]+fs*0.3,dole],s);

  return [
    {t:'Čelní pohled (napříč nohami)',svg:cel},
    {t:'Boční pohled (podél nohy)',svg:bok},
  ];
}


/* kóty: popisky vždy vně kótovací čáry (žádné křížení s vynášecími čarami); když se popisky nevejdou vedle sebe, posunou se do další řady */
function dimKit(fs,tick,gapExt){
  const Ln=(x1,y1,x2,y2,cls='w-dim')=>`<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" class="${cls}"/>`;
  const rowH=fs*1.0, gap=fs*0.2, cap=fs*0.74, tw=(t,z)=>String(t).length*fs*z*0.58;
  function line(vals,axis,ref,off,dir){
    vals=[...new Set(vals.map(v=>Math.round(v*10)/10))].sort((a,b)=>a-b);
    if(vals.length<2)return {s:'',ext:off};
    const pos=ref+dir*off;let s='';
    const L=(a1,b1,a2,b2)=>axis==='h'?Ln(a1,b1,a2,b2):Ln(b1,a1,b2,a2); // (podél, kolmo)
    vals.forEach(v=>{s+=L(v,ref+dir*gapExt,v,pos+dir*tick)+L(v-tick,pos+tick,v+tick,pos-tick)});
    s+=L(vals[0],pos,vals[vals.length-1],pos);
    if(axis==='v'){   // svislé kóty: čísla vodorovně vedle čáry, písmo se zmenší, aby se vešlo mezi značky
      let sirka=0;
      for(let i=1;i<vals.length;i++){
        const span=vals[i]-vals[i-1], txt=fmt(span), z=Math.max(0.7,Math.min(1,span*0.9/cap));
        sirka=Math.max(sirka,tw(txt,z));
        s+=`<text x="${(pos+dir*gap*1.6).toFixed(1)}" y="${((vals[i]+vals[i-1])/2+cap*z/2).toFixed(1)}" class="w-dimt" text-anchor="${dir<0?'end':'start'}" stroke="none" font-size="${(fs*z).toFixed(1)}">${txt}</text>`;
      }
      return {s,ext:off+gap*1.6+sirka};
    }
    const rows=[];let maxR=0;
    for(let i=1;i<vals.length;i++){
      const a=vals[i-1],b=vals[i],span=b-a,txt=fmt(span);
      const z=Math.max(0.8,Math.min(1,span*0.85/tw(txt,1))), w=tw(txt,z), c=(a+b)/2, lo=c-w/2-fs*0.15, hi=c+w/2+fs*0.15;
      let r=0;while(rows[r]!==undefined&&rows[r]>lo)r++;rows[r]=hi;maxR=Math.max(maxR,r);
      /* účaří: popisek sedí na čáře. Když se nevejde vedle souseda, jde o řadu dál ven: u kót nahoře výš, u kót dole pod čáru. */
      const y=dir<0?pos-gap-r*rowH:r?pos+gap+cap+(r-1)*rowH:pos-gap;
      s+=`<text x="${c.toFixed(1)}" y="${y.toFixed(1)}" class="w-dimt" text-anchor="middle" stroke="none"${z<1?` font-size="${(fs*z).toFixed(1)}"`:''}>${txt}</text>`;
    }
    const vne=dir<0?gap+cap+maxR*rowH:maxR?gap+cap+(maxR-1)*rowH:tick;
    return {s,ext:off+vne+fs*0.1};
  }
  return {line};
}
function viewsRez(g){
  const t=g.H,w=g.W,fs=Math.max(t,w)*0.085,sw=Math.max(t,w)*0.006;
  const DL=dimKit(fs,fs*0.28,fs*0.25);
  const top=DL.line([0,w],'h',0,fs*1.1,-1), lf=DL.line([0,t],'v',0,fs*1.1,-1);
  const pl=lf.ext+fs*0.3, pt=top.ext+fs*0.3, pr=fs*0.6, pb=fs*0.6;
  const W=w+pl+pr, H=t+pt+pb;
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-pl} ${-pt} ${W} ${H}" font-size="${fs.toFixed(1)}" stroke-width="${sw.toFixed(2)}" style="display:block;width:100%;max-width:${Math.min(520,Math.round(W/H*230))}px;margin:0 auto">
    <rect x="0" y="0" width="${w}" height="${t}" class="w-wood2"/>${top.s}${lf.s}</svg>`;
  return [{t:`Průřez ${fmt(t)} × ${fmt(w)} mm · délka ${fmt(g.L)} mm`,svg}];
}
