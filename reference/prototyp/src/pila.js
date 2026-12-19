
/* ================= PILA – seznam k řezání + kmen + nesting ================= */
const LS_PILA='palety-pila', LS_PILALOG='palety-pila-log';
const PILA_DEF={kerfPas:2,kerfRoz:4,trim:20,poskozena:30,minSeg:1000,kapacita:1.1,cil:'kc',pasovka:0,boky:1,balik:5,kcHod:450,casPruj:40,shluk:1};
/* srážka na kůru podle ČSN 48 0009: 2k = p0 + p1 · d^p2 (cm), d = průměr s kůrou v cm (parametry z vaší Kalkulačky kulatiny) */
const DREVINY={sm:{n:'SM, JD (smrk, jedle)',k:'SM, JD',p:[0.577230,0.0068968,1.31230]},bo:{n:'BO-kůra, VJ, DG (borovice kůra, vejmutovka, douglaska)',k:'BO-kůra, VJ, DG',p:[0.250170,0.0019147,1.78660]},
  bod:{n:'BO-oddenky, MD (borovice oddenky, modřín)',k:'BO-oddenky, MD',p:[1.701500,0.0087620,1.45680]},bk:{n:'BK, JV, HB, JŘ, LP, OS (buk, javor, habr, jeřáb, lípa, osika)',k:'BK, JV, HB, JŘ, LP, OS',p:[-0.040877,0.1663400,0.56076]},
  db:{n:'DB, JL, JS, BŘ, OL, TP (dub, jilm, jasan, bříza, olše, topol)',k:'DB, JL, JS, BŘ, OL, TP',p:[1.247400,0.0426230,1.06230]}};
const dvaK=(dcm,dr)=>{const [a,b,c]=DREVINY[dr||'sm'].p;return Math.max(0,a+b*Math.pow(dcm,c))};
function pilaOpt(){try{return Object.assign({},PILA_DEF,JSON.parse(localStorage.getItem(LS_PILA)||'{}'))}catch(e){return {...PILA_DEF}}}
function setPilaOpt(o){try{localStorage.setItem(LS_PILA,JSON.stringify(o))}catch(e){}}
function pilaLog(){try{return JSON.parse(localStorage.getItem(LS_PILALOG)||'[]')}catch(e){return []}}
function setPilaLog(l){try{localStorage.setItem(LS_PILALOG,JSON.stringify(l))}catch(e){}}
let kmen={d0:'',dm:'',d1:'',L:'',kval:'stavebni',dr:'sm'}, pilaRes=null;

/* řádky poptávky ze všech work orderů, seřazené podle naléhavosti */
/* kolik kusů daného dílu z trvalého příkazu leží na skladě (nespotřebované v montáži / nevydané na DL) */
function zasobaKus(w,n){const cut=(w.vyrezano||{})[n.key]||0, used=(w.spotreba||{})[n.key]||0;
  const vyd=(typeof expedovano==='function'&&!isPalWO(w))?expedovano(w)*n.per:0;return Math.max(0,cut-used-vyd)}
function zasobaStav(w){if(!(w.zasoba>0))return null;const ns=woNeeds(w);if(!ns.length)return null;
  const ks=Math.floor(Math.min(...ns.map(n=>zasobaKus(w,n)/n.per)));return {ks,cil:w.zasoba,plna:ks>=w.zasoba}}
function cutLines(){
  const out=[];
  wos.slice().sort(woSort).forEach((w,wi)=>{
    woNeeds(w).forEach(n=>{
      // trvalá poptávka s cílovou zásobou: řeže se jen do doplnění zásoby (vyřezáno − spotřebováno − vydáno)
      const rem=n.need===Infinity?(w.zasoba>0?Math.max(0,Math.round(w.zasoba*n.per-zasobaKus(w,n))):Infinity):n.need-n.cut;
      const c=cards.find(x=>x.id===w.cardId),mt=c?material(c):null;
      if(rem>0)out.push({woId:w.id,cislo:w.cislo,nazev:w.nazev,key:n.key,t:n.t,w:n.w,L:n.L,rem,jakost:w.jakost||2,termin:w.termin,prio:w.prio||2,rank:wi,dily:n.nazvy,
        kul:w.kulatina||(mt?mt.kul:'any'),cena:+w.cenaM3||(mt?mt.kcM3:6500)});
    });
  });
  return out;
}
function cutSummary(lines){
  const m={};
  lines.forEach(l=>{const k=l.key+'|'+l.jakost;
    const a=m[k]=m[k]||{key:l.key,t:l.t,w:l.w,L:l.L,jakost:l.jakost,rem:0,termin:null,prio:9,wos:new Set(),rank:l.rank};
    a.rem+=l.rem;if(l.termin&&(!a.termin||l.termin<a.termin))a.termin=l.termin;a.prio=Math.min(a.prio,l.prio);a.wos.add(l.cislo);a.rank=Math.min(a.rank,l.rank)});
  return Object.values(m).sort((a,b)=>a.rank-b.rank);
}

/* naléhavost řádku: pořadí work orderu (termín → priorita) má přednost před objemem */
const urg=l=>(l.termin?2:1)*(1+8*Math.pow(0.6,l.rank))*(l.prio===1?1.5:l.prio===3?0.8:1);
/* cíl optimalizace: 'vytez' = co nejvíc řeziva z kmene (naléhavost jen rozhoduje mezi rovnocennými variantami), 'nal' = naléhavé příkazy první */
/* váha kusu pro rozhodování uvnitř průřezu: 'kc' = hodnota řeziva (Kč/m³ skupiny), 'vytez' = objem, 'nal' = naléhavost */
const W8=o=>o.cil==='nal'?urg:o.cil==='vytez'?(l=>1+0.004*urg(l)):(l=>((+l.cena||6500)/6500)*(1+0.004*urg(l)));
/* cena času pily na jeden průjezd (Kč): provoz pily Kč/h × průměrný čas průjezdu */
const kcPruj=o=>(+o.kcHod||0)*(+o.casPruj||0)/3600;
/* ---- geometrie kmene ---- */
function logModel(k,o){
  const L=+k.L*1000, dk=[+k.d0,+k.dm,+k.d1];
  const k2=dk.map(v=>dvaK(v,k.dr)); // 2k v cm pro každé místo měření
  const d=dk.map((v,i)=>(v-k2[i])*10); // mm bez kůry
  const lin=(arr,x)=>{const h=L/2;return x<=h?arr[0]+(arr[1]-arr[0])*x/h:arr[1]+(arr[2]-arr[1])*(x-h)/h};
  const r=x=>lin(d,x)/2, kAt=x=>lin(k2,x)*5; // kůra na stranu v mm
  const frust=(r1,r2,l)=>Math.PI*l*(r1*r1+r1*r2+r2*r2)/3;
  const V=(frust(d[0]/2,d[1]/2,L/2)+frust(d[1]/2,d[2]/2,L/2))/1e9;
  const Vk=(frust(dk[0]*5,dk[1]*5,L/2)+frust(dk[1]*5,dk[2]*5,L/2))/1e9;
  // nedokonalý kmen: průhyb (cm na celé délce) a zploštění (menší průměr ve středu)
  const pr=Math.max(0,(+k.pruhyb||0)*10), ov=(+k.dmin>0&&+k.dm>0)?Math.min(1,(+k.dmin)/(+k.dm)):1;
  return {L,d,r,V,Vk,kAt,k2,pr,ov};
}
/* dosažená jakost pozice: nejlepší třída, jejíž pravidla kus splní (u paleťáku I./II. jen ze zdravého jádra) */
function gradeOf(p,R,Rc){
  for(const g of [1,2,3]){const core=g<=2&&Rc<R;if(fits(p.x0,p.x1,p.y0,p.y1,core?Rc:R,core?0:JAKOST[g].oblina))return g}
  return 3;
}
/* poloměr válce, který se do výřezu [a,b] vejde: nejmenší průměr × zploštění, minus polovina průhybu na délce výřezu
   (oblouk: průhyb úseku = průhyb kmene × (délka úseku / délka kmene)²) */
const minR=(lm,a,b)=>{const r0=Math.min(lm.r(a),lm.r(b),(a<lm.L/2&&b>lm.L/2)?lm.r(lm.L/2):Infinity);
  const sag=(lm.pr||0)*Math.pow((b-a)/lm.L,2);return Math.max(0,r0*(lm.ov||1)-sag/2)};

/* je kus [x0,x1]×[y0,y1] přípustný v kruhu rmax s oblinou f? (oblina na ploše = součet na obou hranách) */
function fits(x0,x1,y0,y1,rmax,f){
  const C=[[x0,y0],[x1,y0],[x1,y1],[x0,y1]], R2=rmax*rmax;
  for(const [x,y] of C){if(Math.abs(x)>rmax||Math.abs(y)>rmax)return false}
  const w=x1-x0,t=y1-y0;
  const out=([x,y])=>x*x+y*y>R2+1e-6;
  if(f===0)return !C.some(out);
  const dx=([x,y])=>Math.max(0,Math.abs(x)-Math.sqrt(Math.max(0,R2-y*y)));
  const dy=([x,y])=>Math.max(0,Math.abs(y)-Math.sqrt(Math.max(0,R2-x*x)));
  for(const face of [[C[0],C[1]],[C[3],C[2]]]){const s=face.reduce((a,c)=>a+(out(c)?dx(c):0),0);if(s>f*w+1e-6)return false}
  for(const face of [[C[0],C[3]],[C[1],C[2]]]){const s=face.reduce((a,c)=>a+(out(c)?dy(c):0),0);if(s>f*t+1e-6)return false}
  return true;
}

/* nesting jednoho průřezu (tenký konec dílu): vodorovné vrstvy (pás), v nich kusy vedle sebe (rozmítačka) */
function nestSection(R,Rc,S,pool,o){
  const place=[];
  const nLen=l=>Math.floor((S+1e-6)/(l.L+o.trim));
  const lim=l=>l.jakost<=2&&Rc<R?[Rc,0]:[R,JAKOST[l.jakost].oblina];
  const avail=l=>l.left>0&&nLen(l)>=1;
  const wgt=W8(o);
  // pás (jedna pozice v průřezu) po délce výřezu: hlavní kus + zbytek délky doplnit kratšími kusy stejné tloušťky (užší se dořízne na rozmítačce)
  const strip=(x0,x1,y0,y1,l0,strict)=>{
    const cand=pool.filter(l=>l.left>0&&l.t===l0.t&&(l===l0||(strict?l.w===l0.w:l.w<=l0.w))&&l.L+o.trim<=S+1e-6&&(()=>{const [rm,f]=lim(l);return fits(x0,x1,y0,y1,rm,f)})());
    let best=null;
    for(const m of cand.filter(c=>c.w===l0.w)){
      const left=new Map(cand.map(c=>[c,c.left]));let rem=S;const items=[];let val=0;
      const take=c=>{const k=Math.min(Math.floor((rem+1e-6)/(c.L+o.trim)),left.get(c));if(k<1)return;
        items.push({line:c,n:k});left.set(c,left.get(c)-k);rem-=k*(c.L+o.trim);val+=k*c.L*c.t*c.w*wgt(c)};
      take(m);
      cand.filter(c=>c!==m).sort((a,b)=>wgt(b)-wgt(a)||b.L-a.L).forEach(take);
      if(items.length&&(!best||val>best.val))best={items,val};
    }
    return best?best.items:[];
  };
  // vrstva: kusy stejné tloušťky vedle sebe; start uprostřed kusem ('c') nebo řezem ('s')
  const fillRow=(y0,y1,t,mode)=>{
    const row=[];let right=mode==='s'?-o.kerfRoz/2:null,left=mode==='s'?o.kerfRoz/2:null,side=1,fails=0;
    while(fails<2){
      let ok=false,bestP=null;const seenW=new Set();
      for(const l of pool){
        if(!avail(l)||l.t!==t||seenW.has(l.w))continue;
        const [rm,f]=lim(l);let x0,x1;
        if(right===null){x0=-l.w/2;x1=l.w/2}
        else if(side>0){x0=right+o.kerfRoz;x1=x0+l.w}else{x1=left-o.kerfRoz;x0=x1-l.w}
        if(!fits(x0,x1,y0,y1,rm,f))continue;
        seenW.add(l.w);
        const items=strip(x0,x1,y0,y1,l);if(!items.length)continue;
        const v=items.reduce((a,it)=>a+it.line.t*it.line.w*it.line.L*it.n*wgt(it.line),0);
        if(!bestP||v>bestP.v)bestP={x0,x1,items,v};
      }
      if(bestP){const {x0,x1,items}=bestP;
        items.forEach(it=>it.line.left-=it.n);
        row.push({x0,x1,y0,y1,items,line:items[0].line,n:items[0].n});
        if(right===null){right=x1;left=x0}else if(side>0)right=x1;else left=x0;
        ok=true;
      }
      if(right===null)return row;
      fails=ok?0:fails+1;side=-side;
    }
    return row;
  };
  const rowVal=row=>row.reduce((a,p)=>a+p.items.reduce((b,it)=>b+it.line.w*it.line.t*it.n*it.line.L*wgt(it.line),0),0);
  const tryRow=(yA,dir,force)=>{ // dir +1 nahoru, -1 dolů, 0 středová – vybere tloušťku a start s nejvyšší hodnotou
    let best=null;const ts=force?[force.t]:[...new Set(pool.filter(avail).map(l=>l.t))];
    for(const t of ts)for(const mode of force?[force.mode]:['c','s']){
      const y0=dir===0?-t/2:dir>0?yA:yA-t, y1=y0+t;
      const snap=pool.map(p=>p.left);
      const row=fillRow(y0,y1,t,mode), v=rowVal(row);
      pool.forEach((p,i)=>p.left=snap[i]);
      if(row.length&&(!best||v>best.v))best={t,mode,y0,y1,v};
    }
    if(!best)return null;
    return {row:fillRow(best.y0,best.y1,best.t,best.mode),y0:best.y0,y1:best.y1};
  };
  // středová vrstva rozhoduje o celém průřezu → vyzkoušet každou tloušťku a start uprostřed a vzít nejlepší celek
  const build=force=>{
    const pl=[];const c=tryRow(0,0,force);if(!c)return pl;pl.push(...c.row);
    let top=c.y1,bot=c.y0,up=true,down=true;
    while(up||down){
      if(up){const r=tryRow(top+o.kerfPas,1);if(r){pl.push(...r.row);top=r.y1}else up=false}
      if(down){const r=tryRow(bot-o.kerfPas,-1);if(r){pl.push(...r.row);bot=r.y0}else down=false}
    }
    return pl;
  };
  /* ---- režim pásovka: prizma se stejnými sloupci a vrstvami v celém průřezu (mřížka) ----
     Každý řez jde přes celou šířku/výšku prizmy → hotový kus vypadne rovnou, nic se nemusí rozmítat. */
  if(o.pasovka){
    const ws=[...new Set(pool.filter(avail).map(l=>l.w))].sort((a,b)=>b-a);
    const lays=[];ws.forEach(w=>{for(let k=1;k<=4;k++)if(k*w<=2*R)lays.push(Array(k).fill(w))});
    ws.slice(0,6).forEach((a,i)=>ws.slice(i+1,6).forEach(b=>{if(a+b<=2*R)lays.push([a,b]);if(2*b+a<=2*R)lays.push([b,a,b])}));
    const gridFor=(cols,dry)=>{
      const tot=cols.reduce((a,b)=>a+b,0)+o.kerfRoz*(cols.length-1);let x=-tot/2;const xs=cols.map(w=>{const r=[x,x+w];x+=w+o.kerfRoz;return r});
      const rowAt=(y0,t)=>{const y1=y0+t,row=[];
        xs.forEach(([x0,x1])=>{const w=x1-x0;let bi=null,bv=0;
          for(const l of pool){if(!avail(l)||l.t!==t||l.w!==w)continue;const [rm,f]=lim(l);if(!fits(x0,x1,y0,y1,rm,f))continue;
            const it=strip(x0,x1,y0,y1,l,true);if(!it.length)continue;const v=it.reduce((a,q)=>a+q.line.t*q.line.w*q.line.L*q.n*wgt(q.line),0);if(v>bv){bv=v;bi=it}}
          if(bi){bi.forEach(q=>q.line.left-=q.n);row.push({x0,x1,y0,y1,items:bi,line:bi[0].line,n:bi[0].n,grid:1})}});
        return row};
      const best=(yA,dir)=>{let b=null;for(const t of [...new Set(pool.filter(l=>avail(l)&&cols.includes(l.w)).map(l=>l.t))]){
          const y0=dir===0?-t/2:dir>0?yA:yA-t;const snap=pool.map(p=>p.left);const r=rowAt(y0,t);const v=rowVal(r);pool.forEach((p,i)=>p.left=snap[i]);
          if(r.length&&(!b||v>b.v))b={t,y0,v}}return b};
      const out=[];
      for(const center of ['row','cut']){
        const snap=pool.map(p=>p.left);const pl=[];let top,bot;
        if(center==='row'){const c=best(0,0);if(!c){pool.forEach((p,i)=>p.left=snap[i]);continue}pl.push(...rowAt(c.y0,c.t));top=c.y0+c.t;bot=c.y0}
        else{top=-o.kerfPas/2;bot=o.kerfPas/2}
        let up=true,dn=true;
        while(up||dn){if(up){const b=best(top+o.kerfPas,1);if(b){pl.push(...rowAt(b.y0,b.t));top=b.y0+b.t}else up=false}
          if(dn){const b=best(bot-o.kerfPas,-1);if(b){pl.push(...rowAt(b.y0,b.t));bot=b.y0}else dn=false}}
        const v=rowVal(pl);pool.forEach((p,i)=>p.left=snap[i]);out.push({center,v,cols});
      }
      return out.sort((a,b)=>b.v-a.v)[0];
    };
    let bestG=null;
    for(const cols of lays){const g=gridFor(cols);if(!g)continue;const v=g.v*(1-0.015*(cols.length-1));if(!bestG||v>bestG.v)bestG={...g,v}}
    if(bestG){ // skutečné umístění nejlepší mřížky
      const cols=bestG.cols,tot=cols.reduce((a,b)=>a+b,0)+o.kerfRoz*(cols.length-1);let x=-tot/2;const xs=cols.map(w=>{const r=[x,x+w];x+=w+o.kerfRoz;return r});
      const rowAt=(y0,t)=>{const y1=y0+t,row=[];xs.forEach(([x0,x1])=>{const w=x1-x0;let bi=null,bv=0;
          for(const l of pool){if(!avail(l)||l.t!==t||l.w!==w)continue;const [rm,f]=lim(l);if(!fits(x0,x1,y0,y1,rm,f))continue;
            const it=strip(x0,x1,y0,y1,l,true);if(!it.length)continue;const v=it.reduce((a,q)=>a+q.line.t*q.line.w*q.line.L*q.n*wgt(q.line),0);if(v>bv){bv=v;bi=it}}
          if(bi){bi.forEach(q=>q.line.left-=q.n);row.push({x0,x1,y0,y1,items:bi,line:bi[0].line,n:bi[0].n,grid:1})}});return row};
      const pick=(yA,dir)=>{let b=null;for(const t of [...new Set(pool.filter(l=>avail(l)&&cols.includes(l.w)).map(l=>l.t))]){
          const y0=dir===0?-t/2:dir>0?yA:yA-t;const snap=pool.map(p=>p.left);const r=rowAt(y0,t);const v=rowVal(r);pool.forEach((p,i)=>p.left=snap[i]);
          if(r.length&&(!b||v>b.v))b={t,y0,v}}return b};
      let top,bot;
      if(bestG.center==='row'){const c=pick(0,0);place.push(...rowAt(c.y0,c.t));top=c.y0+c.t;bot=c.y0}else{top=-o.kerfPas/2;bot=o.kerfPas/2}
      let up=true,dn=true;
      while(up||dn){if(up){const b=pick(top+o.kerfPas,1);if(b){place.push(...rowAt(b.y0,b.t));top=b.y0+b.t}else up=false}
        if(dn){const b=pick(bot-o.kerfPas,-1);if(b){place.push(...rowAt(b.y0,b.t));bot=b.y0}else dn=false}}
    }
  }
  let bestC=null;
  if(!o.pasovka)for(const t of [...new Set(pool.filter(avail).map(l=>l.t))])for(const mode of ['c','s']){
    const snap=pool.map(p=>p.left);const pl=build({t,mode});const v=rowVal(pl);
    pool.forEach((p,i)=>p.left=snap[i]);
    if(pl.length&&(!bestC||v>bestC.v))bestC={t,mode,v};
  }
  if(!o.pasovka){if(!bestC)return place;place.push(...build(bestC))}
  if(!place.length)return place;
  if(o.pasovka&&o.boky===0)return place;
  // boční řezivo: kmen se otočí o 90° a z boků mimo hranol se řežou svislé vrstvy (stejná logika, osy prohozené)
  const swap=row=>row.map(p=>({x0:p.y0,x1:p.y1,y0:p.x0,y1:p.x1,items:p.items,line:p.line,n:p.n,bok:true}));
  const fitsOrig=fits;
  let right=Math.max(...place.map(p=>p.x1)), left=Math.min(...place.map(p=>p.x0));
  const colTry=(xA,dir)=>{ // dočasně prohodit osy: vrstva leží „svisle“
    const r=tryRow(xA,dir);return r?{row:swap(r.row),x0:r.y0,x1:r.y1}:null;
  };
  let goR=true,goL=true;
  while(goR||goL){
    if(goR){const r=colTry(right+o.kerfPas,1);if(r){place.push(...r.row);right=r.x1}else goR=false}
    if(goL){const r=colTry(left-o.kerfPas,-1);if(r){place.push(...r.row);left=r.x0}else goL=false}
  }
  return place;
}

/* plán celého kmene: zkusí několik délek dělení a vybere nejlepší podle naléhavosti a objemu */
function planLog(k,lines,o){
  // kus smí jen z povolené kulatiny (karta produktu: jen stavební / jen paleťák / libovolná)
  lines=lines.filter(l=>!l.kul||l.kul==='any'||l.kul===k.kval);
  const lm=logModel(k,o);
  if(!(lm.L>0)||lm.d.some(v=>!(v>0)))return null;
  const wgt=W8(o);
  // délky výřezů: násobek délky kusu (+ přídavek), aby výřez nebyl kratší než minimální délka (krátké kusy = hranolek, pak krátit)
  const minS=Math.min(+o.minSeg||1000,lm.L);
  const cand=[...new Set([lm.L,...lines.map(l=>{const b=l.L+o.trim;return Math.ceil(minS/b)*b})])].filter(S=>S<=lm.L+1e-6).sort((a,b)=>b-a).slice(0,8);
  if(!cand.length)return null;
  const memo=new Map();
  // kritérium: 'kc' = hodnota řeziva (m³ × Kč/m³ skupiny) minus čas pily (průjezdy × Kč za průjezd)
  const KC=o.cil!=='vytez'&&o.cil!=='nal', CP=kcPruj(o);
  const run=seq=>{ // seq = délky dílů od paty
    const pool=lines.map(l=>({...l,left:l.rem}));
    // otočený průřez (např. 22×100 nastojato): stejný kus, jen jinak položený v průřezu – sdílí počet s originálem
    if(o.otacet!==0)pool.filter(l=>l.t!==l.w).forEach(l=>{const r=Object.create(l);r.t=l.w;r.w=l.t;r.rot=true;
      Object.defineProperty(r,'left',{get(){return l.left},set(v){l.left=v},enumerable:true});pool.push(r)});
    const segs=[];let score=0,vol=0,hod=0,a=0;
    for(const S of seq){
      const b=a+S, R=minR(lm,a,b), Rc=k.kval==='paletak'?Math.max(0,R-o.poskozena):R;
      const key=S+'|'+Math.round(R)+'|'+Math.round(Rc)+'|'+pool.map(p=>p.left).join(',');
      let pl;const hit=memo.get(key);
      if(hit){pl=hit.pl;pool.forEach((p,i)=>p.left=hit.left[i])}
      else{pl=nestSection(Math.round(R),Math.round(Rc),S,pool,o);memo.set(key,{pl,left:pool.map(p=>p.left)})}
      if(!hit)pl.forEach(p=>p.grade=gradeOf(p,Math.round(R),Math.round(Rc)));
      pl.forEach(p=>p.items.forEach(it=>{const v=it.line.t*it.line.w*it.line.L*it.n/1e9;vol+=v;hod+=v*(+it.line.cena||0);score+=KC?v*(+it.line.cena||0)*(1+0.004*urg(it.line)):v*wgt(it.line)}));
      if(!hit)pl.forEach(p=>{p.kerf=(o.kerfPas*(p.x1-p.x0)+o.kerfRoz*(p.y1-p.y0))*S/1e9});
      const pr=pruchody(pl,o);if(KC)score-=pr*CP;
      segs.push({a,b,R:Math.round(R),Rc:Math.round(Rc),pl,pruchody:pr});a=b;
    }
    const prc=segs.reduce((x,s)=>x+s.pruchody,0)+Math.max(0,seq.length-1); // + krácení kmene
    return {segs,score,vol,hod,lm,S:seq[0],nSeg:seq.length,seq,zbytek:lm.L-a,pruchody:prc,casKc:prc*CP,prinos:hod-prc*CP};
  };
  let best=null;
  const consider=seq=>{if(!seq.length)return;const r=run(seq);if(!best||r.score>best.score)best=r};
  // kombinace dvou délek: k1 dílů délky A od paty, zbytek dílů délky B (pokrývá i dělení jednou délkou)
  for(const A of cand)for(const B of cand){
    const maxA=Math.floor((lm.L+1e-6)/A);
    for(let k1=1;k1<=maxA;k1++){
      const rest=lm.L-k1*A, kB=Math.floor((rest+1e-6)/B);
      const seq=[...Array(k1).fill(A),...Array(kB).fill(B)];
      let left=lm.L-seq.reduce((a,v)=>a+v,0); // zbytek doplnit nejdelším výřezem, který se vejde
      for(;;){const c=cand.find(S=>S<=left+1e-6);if(!c)break;seq.push(c);left-=c}
      consider(seq);
      if(A===B)break;
    }
  }
  if(best)best.bil=bilance(best);
  return best;
}
/* odhad počtu průjezdů pásovky v jednom výřezu: vodorovné řezy mezi vrstvami + svislé řezy;
   kusy ve stejné vrstvě, které nesdílí svislé řezy s ostatními vrstvami, se musí dořezat zvlášť (olemovat) */
function pruchody(pl,o){
  if(!pl.length)return 0;o=o||pilaOpt();
  const ys=new Set();pl.forEach(p=>{ys.add(Math.round(p.y0));ys.add(Math.round(p.y1))});
  if(+o.pasovka){ // prizma (mřížka): každá vodorovná i svislá hranice = jeden průjezd přes celou prizmu
    const xs=new Set();pl.filter(p=>!p.bok).forEach(p=>{xs.add(Math.round(p.x0));xs.add(Math.round(p.x1))});
    return ys.size+xs.size+pl.filter(p=>p.bok).length;
  }
  // desky v balíku: vodorovné řezy dělí kmen na desky/prizmy; ty se postaví nastojato po ~N kusech a podélné řezy se dělají pro celý balík najednou
  const rows={};pl.forEach(p=>{const k=Math.round(p.y0)+(p.bok?'b':'');(rows[k]=rows[k]||[]).push(p)});
  const rip=Object.values(rows).reduce((a,r)=>a+r.length+1,0);
  return ys.size+Math.ceil(rip/Math.max(1,+o.balik||5));
}
/* bilance kmene: řezivo, piliny (prořezy – odhad), odřezky (krajiny, boky, zbytky délky), kůra */
function bilance(P){
  const piliny=P.segs.reduce((a,s)=>a+s.pl.reduce((b,p)=>b+(p.kerf||0),0),0);
  const kura=Math.max(0,P.lm.Vk-P.lm.V);
  return {rezivo:P.vol,piliny,odrezky:Math.max(0,P.lm.V-P.vol-piliny),kura,Vk:P.lm.Vk};
}
const m3=v=>v.toFixed(3).replace('.',',');
function bilHtml(b){
  const parts=[['Řezivo',b.rezivo,'#c8964f'],['Odřezky',b.odrezky,'#d9c29a'],['Piliny',b.piliny,'#efe3c4'],['Kůra',b.kura,'#7a5532']];
  return `<div class="bil"><div class="bilbar">${parts.map(([n,v,c])=>`<i style="width:${v/b.Vk*100}%;background:${c}" title="${n}"></i>`).join('')}</div>
    <div class="billeg">${parts.map(([n,v,c])=>`<span><b style="background:${c}"></b>${n} ${m3(v)} m³ · ${Math.round(v/b.Vk*100)} %</span>`).join('')}<span class="hint" style="margin:0">z kulatiny s kůrou ${m3(b.Vk)} m³; piliny = prořezy pily (odhad)</span></div></div>`;
}

/* ---- obrazovka Pila ---- */
function renderPila(){
  board.className='board vyroba';
  const o=pilaOpt(), lines=cutLines(), sum=cutSummary(lines);
  const log=pilaLog();
  board.innerHTML=`<div class="vhead"><h2>Pila</h2><span class="c">${sum.length} položek k řezání z ${wos.filter(w=>!woHotovo(w)).length} výrobních příkazů</span>
    <span style="margin-left:auto;display:flex;gap:8px"><button onclick="exportCut()">Export seznamu (CSV)</button><button class="primary pracbtn" onclick="pracStart()" title="Zjednodušené dotykové ovládání pro tablet u pily">${ico('pila',20)} Pracovní režim</button></span></div>
  <div class="pila">
    <section class="panel"><h3>Co řezat – podle termínu a priority</h3>${sum.length?`<table><thead><tr><th>Řezivo T × Š × D (mm)</th><th>Jakost</th><th class="n">Zbývá</th><th>Termín</th><th>Příkaz</th></tr></thead><tbody>${
      sum.map(a=>`<tr><td><b>${a.key}</b></td><td>${JAKOST[a.jakost].n}</td><td class="n">${a.rem===Infinity?'∞':a.rem.toLocaleString('cs-CZ')}</td><td>${a.termin?new Date(a.termin+'T00:00:00').toLocaleDateString('cs-CZ'):'trvalá'} <span class="prio p${a.prio}">${PRIO[a.prio]}</span></td><td><small>${[...a.wos].join(', ')}</small></td></tr>`).join('')
    }</tbody></table>`:'<div class="hint">Nic k řezání – zadej výrobní příkaz.</div>'}
      ${(()=>{const act=wos.filter(w=>w.termin&&!woHotovo(w)).sort(woSort);return act.length?`<h3 style="margin-top:14px">Postup – odklikni, co je hotové</h3><table><tbody>${act.map(w=>{const st=w.st||{},c=cutComplete(w),g=woStage(w);
        return `<tr><td class="u">${esc(w.cislo)}</td><td>${esc(w.nazev)}<div class="bar"><i style="width:${g.pct}%"></i></div><small style="color:var(--muted)">${g.label} · ${g.pct} %</small></td>
        <td class="n postup"><button class="${st.prizmy?'on':''}" onclick="setStage('${w.id}','prizmy')">${st.prizmy?'✔ ':''}Prizmy</button> <button class="${st.rozmitani||c?'on':''}" onclick="setStage('${w.id}','rozmitani')">${st.rozmitani||c?'✔ ':''}Rozmítání</button></td></tr>`}).join('')}</tbody></table>`:''})()}</section>
    <section class="panel"><h3>Kmen</h3>
      <h4 class="sub">Doporučený kmen ze skladu</h4><div id="dopor"></div>
      <h4 class="sub">Přivezený kmen ze skladu</h4>
      <div class="fg" style="grid-template-columns:1fr auto"><select id="kSel"><option value="">— vyber evidenční číslo —</option>${kulatina.filter(k=>k.stav==='skladem'||k.stav==='prizma').map(k=>`<option value="${k.id}" ${kmen.logId===k.id?'selected':''}>${esc(k.ev)} · ${DRUH[k.druh]} · ${fmt(+k.L)} m · ⌀ ${k.d0}/${k.dm}/${k.d1} cm</option>`).join('')}</select><button onclick="pickLog(board.querySelector('#kSel').value)">Spočítat</button></div>
      <details class="more" style="margin-top:10px" ${kmen.logId?'':'open'}><summary>Ruční zadání (kmen není ve skladu)</summary>
      <div class="fg kmenf" style="margin-top:6px">
        <label>Průměr u paty s kůrou (cm)<input type="number" step="0.5" data-km="d0" value="${kmen.logId?'':kmen.d0}"></label>
        <label>Průměr uprostřed s kůrou (cm)<input type="number" step="0.5" data-km="dm" value="${kmen.logId?'':kmen.dm}"></label>
        <label>Průměr na konci s kůrou (cm)<input type="number" step="0.5" data-km="d1" value="${kmen.logId?'':kmen.d1}"></label>
        <label>Délka (m)<input type="number" step="0.1" data-km="L" value="${kmen.logId?'':kmen.L}"></label>
        <label title="Největší mezera mezi napnutou šňůrou (pata–konec) a kmenem">Průhyb (cm, nepovinné)<input type="number" step="0.5" data-km="pruhyb" value="${kmen.logId?'':kmen.pruhyb||''}"></label>
        <label title="Zploštění: menší průměr uprostřed, měřený kolmo na první">Menší Ø uprostřed (cm, nepovinné)<input type="number" step="0.5" data-km="dmin" value="${kmen.logId?'':kmen.dmin||''}"></label>
        <label class="full">Dřevina<select data-km="dr">${Object.entries(DREVINY).map(([k,v])=>`<option value="${k}" ${kmen.dr===k?'selected':''}>${v.n}</option>`).join('')}</select></label>
        <label class="full">Kvalita kmene<select data-km="kval"><option value="stavebni" ${kmen.kval==='stavebni'?'selected':''}>Stavební kulatina</option><option value="paletak" ${kmen.kval==='paletak'?'selected':''}>Paleťák – poškozený povrch (kůrovec, zbarvení)</option></select></label>
      </div>
      <div class="row" style="justify-content:flex-start;margin-top:8px"><button class="primary" onclick="kmen.logId=null;calcLog()">Spočítat plán řezu</button></div></details>
      <details class="more" style="margin-top:8px"><summary>Nastavení pily</summary><div class="fg" style="margin-top:6px">
        <label>Prořez pásu (mm)<input type="number" step="0.5" data-po="kerfPas" value="${o.kerfPas}"></label>
        <label>Prořez rozmítačky (mm)<input type="number" step="0.5" data-po="kerfRoz" value="${o.kerfRoz}"></label>
        <label>Přídavek na délku (mm)<input type="number" data-po="trim" value="${o.trim}"></label>
        <label>Poškozená vrstva u paleťáku (mm)<input type="number" data-po="poskozena" value="${o.poskozena}"></label>
        <label>Minimální délka výřezu (mm)<input type="number" data-po="minSeg" value="${o.minSeg}"></label>
        <label class="full">Způsob řezu<select data-po="pasovka"><option value="0" ${+o.pasovka?'':'selected'}>Desky v balíku – nařezat desky/prizmy, postavit nastojato a podélně řezat najednou</option><option value="1" ${+o.pasovka?'selected':''}>Prizma – mřížka, řezy přes celou šířku</option></select></label>
        <label>Desek v balíku (ks)<input type="number" step="1" data-po="balik" value="${o.balik}" title="Kolik desek/prizem se postaví nastojato vedle sebe a podélně se řeže najednou"></label>
        <label>Boční řezivo ze zbytků<select data-po="boky"><option value="1" ${+o.boky?'selected':''}>Ano</option><option value="0" ${+o.boky?'':'selected'}>Ne</option></select></label>
        <label title="Pilař + elektřina + opotřebení pásu, na hodinu řezání (odhad, později z výrobních dat a nákladů)">Provoz pily (Kč/h)<input type="number" step="10" data-po="kcHod" value="${o.kcHod}"></label>
        <label title="Průměrný čas jednoho průjezdu pásovky včetně vrácení vozíku (odhad, později z výrobních dat)">Čas průjezdu (s)<input type="number" step="5" data-po="casPruj" value="${o.casPruj}"></label>
        <label>Shlukování prizem<select data-po="shluk"><option value="1" ${+o.shluk?'selected':''}>Zapnuto</option><option value="0" ${+o.shluk?'':'selected'}>Vypnuto</option></select></label>
        <label class="full">Cíl plánu řezu<select data-po="cil"><option value="kc" ${o.cil!=='vytez'&&o.cil!=='nal'?'selected':''}>Nejvyšší přínos v Kč (hodnota řeziva − čas pily)</option><option value="vytez" ${o.cil==='vytez'?'selected':''}>Maximální výtěžnost (bez ohledu na čas)</option><option value="nal" ${o.cil==='nal'?'selected':''}>Přednost naléhavým příkazům</option></select></label>
        <label class="full">Kapacita pily (m³ řeziva / den) – dokud není historie<input type="number" step="0.1" data-po="kapacita" value="${o.kapacita}"></label>
      </div><div class="hint">Prořez pásu 2 mm je z vašich podkladů (Wood-Mizer). Rozmítačka, přídavek, poškozená vrstva a minimální délka výřezu jsou odhady – přepiš. Kapacita 1,1 m³/den = cca 33,7 m³ kulatiny/měs. × výtěž 68 % / 21 dní (z vašich podkladů, odhad); po 5 dnech zápisů se počítá z historie.</div></details>
      <div id="kmenErr" class="hint" style="color:#a32020"></div>
    </section>
  </div>
  <div id="pilaRes"></div>
  ${log.length?`<div class="panel" style="margin-top:14px"><h3>Poslední zapsané kmeny</h3><table><tbody>${log.slice(-5).reverse().map(x=>`<tr><td>${fmtTs(x.ts)}</td><td>${x.ev?`<b>${esc(x.ev)}</b> · `:''}${x.kval==='paletak'?'paleťák':'stavební'} · ${x.d0}/${x.dm}/${x.d1} cm · ${x.L} m</td><td class="n">${x.V.toFixed(3).replace('.',',')} m³ kulatiny</td><td class="n">${x.vol.toFixed(3).replace('.',',')} m³ řeziva</td><td class="n"><b>${Math.round(x.vol/x.V*100)} %</b></td></tr>`).join('')}</tbody></table></div>`:''}`;
  board.querySelectorAll('[data-km]').forEach(el=>el.addEventListener('input',()=>{kmen[el.dataset.km]=el.value}));
  board.querySelectorAll('[data-po]').forEach(el=>el.addEventListener(el.tagName==='SELECT'?'change':'input',()=>{const n=pilaOpt();n[el.dataset.po]=el.tagName==='SELECT'&&el.dataset.po==='cil'?el.value:+el.value;setPilaOpt(n);dopCache=null}));
  if(pilaRes)showLogRes();
  doporucit();
}
function calcLog(){
  const err=board.querySelector('#kmenErr');
  if(!kmen.logId)board.querySelectorAll('[data-km]').forEach(el=>kmen[el.dataset.km]=el.value);
  if(['d0','dm','d1','L'].some(k=>!(+kmen[k]>0))){err.textContent='Vyplň všechny tři průměry a délku.';return}
  const o=pilaOpt(), lines=cutLines();
  if(!lines.length){err.textContent='Není co řezat – zadej výrobní příkaz.';return}
  err.textContent='';
  pilaRes=planLog(kmen,lines,o);if(!pilaRes){err.textContent='Kmen je kratší než všechny požadované kusy.';return}pilaRes.kmen={...kmen};
  showLogRes();board.querySelector('#pilaRes').scrollIntoView({behavior:'smooth'});
}
const PCOL=['#e3b778','#9fc5a8','#9cb8d9','#e7a3a3','#c8b2df','#e9d27a','#8fcfcf','#d9a77a'];
function showLogRes(){
  const P=pilaRes, box=board.querySelector('#pilaRes');if(!P||!box)return;
  const keys=[...new Set(P.segs.flatMap(s=>s.pl.flatMap(p=>p.items.map(it=>it.line.key))))], col=k=>PCOL[keys.indexOf(k)%PCOL.length];
  const tot={};P.segs.forEach(s=>s.pl.forEach(p=>p.items.forEach(it=>{const k=it.line.key+'|'+it.line.cislo+'|'+p.grade;(tot[k]=tot[k]||{l:it.line,n:0,g:p.grade}).n+=it.n})));
  const V=P.lm.V, y=P.vol/V;
  box.innerHTML=`<div class="panel" style="margin-top:14px">
    <h3>Plán řezu</h3>
    <div class="stats"><div class="stat"><small>Kmen bez kůry</small><b>${V.toFixed(3).replace('.',',')} m³</b></div>
      <div class="stat"><small>Řezivo</small><b>${P.vol.toFixed(3).replace('.',',')} m³</b></div>
      <div class="stat"><small>Výtěžnost</small><b>${Math.round(y*100)} %</b></div>
      ${P.hod?`<div class="stat"><small>Hodnota řeziva</small><b>${Math.round(P.hod).toLocaleString('cs-CZ')} Kč</b></div>`:''}
      <div class="stat"><small>Dělení kmene</small><b>${segTxt(P)}</b></div></div>
    ${P.bil?bilHtml(P.bil):''}
    <div class="hint">${P.nSeg>1?`Kmen nakrátit od paty: ${P.seq.map(v=>fmt(v)).join(' + ')} mm (vč. přídavku)`:'Kmen řezat vcelku'}${P.zbytek>50?`, zbytek ${fmt(P.zbytek)} mm`:''}. Každý díl se plánuje podle průměru na svém tenčím konci. Kusy po stranách hranolu (boční řezivo) se řežou po otočení kmene o 90°.</div>
    ${coneSvg(P,col)}
    <div class="xsecs">${P.segs.map((s,i)=>`<div class="xs"><h4>Díl ${i+1} · tenčí konec ⌀ ${fmt(2*s.R)} mm bez kůry</h4>${xsecSvg(s,P,col)}</div>`).join('')}</div>
    <h3 style="margin-top:12px">Co z kmene vyjde</h3>
    <table><thead><tr><th>Řezivo</th><th>Vyšlo v jakosti</th><th>Požadováno</th><th class="n">ks</th><th>Pro</th></tr></thead><tbody>${
      Object.values(tot).sort((a,b)=>a.l.rank-b.l.rank||a.l.key.localeCompare(b.l.key)||a.g-b.g).map(x=>`<tr><td><span class="sw" style="background:${col(x.l.key)}"></span><b>${x.l.key}</b></td><td><span class="gr g${x.g}">${ROM[x.g]}</span></td><td>${JAKOST[x.l.jakost].n} a lepší</td><td class="n"><b>${x.n}</b></td><td>${esc(x.l.cislo)} · ${esc(x.l.nazev||'')}</td></tr>`).join('')
    }</tbody></table>
    <div class="hint">Jakost je podle polohy v kmeni (oblina, u paleťáku zdravé jádro). Kusy rozřaď po řezu podle sloupce „Vyšlo v jakosti“; suky a vady program nevidí.</div>
    <div class="row" style="justify-content:flex-start;margin-top:10px"><button class="primary" onclick="commitLog()">Zapsat jako vyřezané</button><span class="hint" style="margin:0 0 0 8px">Připíše kusy k výrobním příkazům, kmen ze skladu označí jako rozřezaný a uloží ho do historie.</span></div>
  </div>`;
}
function segTxt(P){const g={};P.seq.forEach(v=>g[v]=(g[v]||0)+1);return Object.entries(g).map(([v,c])=>`${c} × ${fmt(v/1000)} m`).join(' + ')}
function coneSvg(P,col){
  const lm=P.lm,L=lm.L,ys=3; // výška zvětšená 3×, ať je kužel vidět
  const R0=lm.r(0),Rm=lm.r(L/2),R1=lm.r(L);
  const kk=[lm.kAt(0),lm.kAt(L/2),lm.kAt(L)], poly=(o,b)=>{const a=b?kk:[0,0,0];return `${0},${-(R0+o+a[0])*ys} ${L/2},${-(Rm+o+a[1])*ys} ${L},${-(R1+o+a[2])*ys} ${L},${(R1+o+a[2])*ys} ${L/2},${(Rm+o+a[1])*ys} 0,${(R0+o+a[0])*ys}`};
  const H=(Math.max(R0+kk[0],R1+kk[2],Rm+kk[1]))*ys, pad=L*0.03;
  // podélný pohled na nesting: každá vrstva průřezu jako pás, kusy po délce dílu (výška 3× zvětšená)
  const o=pilaOpt();let pcs='';
  P.segs.forEach(sg=>{
    const seen=new Set();
    // řez osou: z každé vrstvy jen kus nejblíž středu (boční řezivo v řezu osou není)
    sg.pl.filter(p=>!p.bok).sort((a,b)=>Math.abs(a.x0+a.x1)-Math.abs(b.x0+b.x1)).forEach(p=>{
      const k=[p.y0,p.y1].join('|');if(seen.has(k))return;seen.add(k);
      const inRow=sg.pl.filter(q=>!q.bok&&q.y0===p.y0).length;
      let x=sg.a;const y=-p.y1*ys, h=(p.y1-p.y0)*ys;
      p.items.forEach((it,ii)=>{for(let i=0;i<it.n;i++){
        pcs+=`<rect x="${x}" y="${y}" width="${it.line.L}" height="${h}" fill="${col(it.line.key)}" stroke="#3b2a17" stroke-width="${L*0.0008}"/>`;
        if(ii===0&&i===0&&it.line.L>L*0.06&&h>L*0.012)pcs+=`<text x="${x+it.line.L/2}" y="${y+h/2+L*0.006}" text-anchor="middle" font-size="${Math.min(h*0.75,L*0.018)}" fill="#222">${it.line.key.split('×').slice(0,2).join('×')}${it.line.rot?' nastojato':''}${inRow>1?` (${inRow} ${inRow<5?'kusy':'kusů'} ve vrstvě)`:''}</text>`;
        x+=it.line.L+o.trim;
      }});
    });
  });
  let cuts='';
  P.segs.forEach((s,i)=>{if(i>0)cuts+=`<line x1="${s.a}" y1="${-H}" x2="${s.a}" y2="${H}" stroke="#b00" stroke-width="${L*0.003}" stroke-dasharray="${L*0.01}"/>`;
    cuts+=`<text x="${(s.a+s.b)/2}" y="${H+L*0.03}" text-anchor="middle" font-size="${L*0.016}" fill="#333">díl ${i+1}</text>`});
  return `<svg viewBox="${-pad} ${-H-pad} ${L+2*pad} ${2*H+2*pad+L*0.05}" style="width:100%;max-height:340px;display:block;margin:8px 0">
    <polygon points="${poly(0,true)}" fill="#7a5532"/><polygon points="${poly(0)}" fill="#e9cf9f" stroke="#6b4a22" stroke-width="${L*0.0015}"/>${pcs}
    ${P.kmen.kval==='paletak'?`<polygon points="${poly(-pilaOpt().poskozena)}" fill="none" stroke="#5b7a99" stroke-width="${L*0.002}" stroke-dasharray="${L*0.008}"/>`:''}
    ${cuts}<text x="0" y="${-H-pad*0.2}" font-size="${L*0.015}" fill="#555">pata ⌀ ${fmt(2*R0)}</text><text x="${L}" y="${-H-pad*0.2}" font-size="${L*0.015}" fill="#555" text-anchor="end">konec ⌀ ${fmt(2*R1)} mm · podélný řez osou (bez kůry, výška 3× zvětšená)</text></svg>`;
}
let xsId=0;
function xsecSvg(s,P,col){
  const k=P.lm.kAt(s.b>P.lm.L/2?s.b:s.a)*0+Math.min(P.lm.kAt(s.a),P.lm.kAt(s.b)),Rb=s.R+k,id='cw'+(xsId++),fs=Rb*0.075;
  const pcs=s.pl.map(p=>{const x=p.x0,y=-p.y1,w=p.x1-p.x0,h=p.y1-p.y0;
    return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${col(p.line.key)}" clip-path="url(#${id})"/>
      <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" stroke="#3b2a17" stroke-width="${Rb*0.006}" stroke-dasharray="${Rb*0.02}"/>
      ${w>fs*1.2&&h>fs*0.9?`<text x="${x+w-fs*0.25}" y="${y+h-fs*0.25}" font-size="${Math.min(fs*0.75,h*0.5)}" text-anchor="end" fill="${p.grade===1?'#1d5c2e':p.grade===2?'#6b5a00':'#8a1c1c'}" font-weight="700">${ROM[p.grade]}</text>`:''}
      ${w>fs*2.2&&h>fs*0.9?`<text x="${x+w/2}" y="${y+h/2+fs*0.35}" font-size="${Math.min(fs,h*0.7)}" text-anchor="middle" fill="#222">${p.line.key.split('×').slice(0,2).join('×')}${(()=>{const n=p.items.reduce((a,it)=>a+it.n,0);return n>1?` ×${n}`:''})()}</text>`:''}`}).join('');
  return `<svg viewBox="${-Rb*1.05} ${-Rb*1.05} ${Rb*2.1} ${Rb*2.1}" style="width:100%;max-width:340px;display:block">
    <defs><clipPath id="${id}"><circle r="${s.R}"/></clipPath></defs>
    <circle r="${Rb}" fill="#7a5532"/><circle r="${s.R}" fill="#f3e2c2"/>
    ${s.Rc<s.R?`<circle r="${s.R}" fill="#b9c7d6"/><circle r="${s.Rc}" fill="#f3e2c2"/>`:''}
    ${pcs}</svg>`;
}
function commitLog(){
  const P=pilaRes;if(!P)return;
  const add={};P.segs.forEach(s=>s.pl.forEach(p=>p.items.forEach(it=>{const k=it.line.woId+'|'+it.line.key;add[k]=(add[k]||0)+it.n})));
  Object.entries(add).forEach(([k,n])=>{const [wid,key]=k.split('|');const w=wos.find(x=>x.id===wid);if(!w)return;
    w.vyrezano=w.vyrezano||{};w.vyrezano[key]=(w.vyrezano[key]||0)+n});
  saveWO();
  const ts=Date.now();
  P.segs.forEach(s=>s.pl.forEach(p=>p.items.forEach(it=>pohyby.push({ts,key:it.line.key,grade:p.grade,woId:it.line.woId,n:it.n,kmen:P.kmen.logId||null}))));saveMov();
  const lg=P.kmen.logId&&kulatina.find(k=>k.id===P.kmen.logId);if(lg){lg.stav='rozrezano';lg.rezano=ts;saveKul()}
  const l=pilaLog();l.push({ts,...P.kmen,ev:lg?lg.ev:'',V:P.lm.V,vol:P.vol,bil:P.bil||bilance(P),kdo:ja().jmeno,pruchody:P.pruchody||0,casMin:null,pas:aktPas()});setPilaLog(l);
  pilaRes=null;kmen.logId=null;dopCache=null;toast('Zapsáno – kusy připsány k výrobním příkazům'+(lg?`, kmen ${lg.ev} rozřezán`:'')+'.');renderPila();
}
function exportCut(){
  const sum=cutSummary(cutLines());
  const rows=[['Tloušťka mm','Šířka mm','Délka mm','Jakost','Zbývá ks','Termín','Priorita','WO']]
    .concat(sum.map(a=>[fmt(a.t),fmt(a.w),fmt(a.L),JAKOST[a.jakost].n,a.rem===Infinity?'trvale':a.rem,a.termin||'trvalá',PRIO[a.prio],[...a.wos].join(' ')]));
  const csv='﻿'+rows.map(r=>r.map(v=>`"${String(v).replace(/"/g,'""')}"`).join(';')).join('\r\n');
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));
  a.download='k-rezani-'+new Date().toISOString().slice(0,10)+'.csv';document.body.appendChild(a);a.click();a.remove();
}

/* ---------- doporučení kmene ze skladu ---------- */
let dopCache=null, dopRun=0;
const logToKmen=k=>({d0:k.d0,dm:k.dm,d1:k.d1,L:k.L,dr:k.dr,kval:k.druh,logId:k.id,pruhyb:k.pruhyb||'',dmin:k.dmin||''});
function pickLog(id){
  const k=kulatina.find(x=>x.id===id);if(!k){toast('Vyber kmen.');return}
  Object.assign(kmen,logToKmen(k));
  const c=dopCache&&dopCache.res.find(r=>r.k.id===id);
  if(c){pilaRes=c.P;pilaRes.kmen={...kmen};showLogRes();board.querySelector('#pilaRes').scrollIntoView({behavior:'smooth'})}else calcLog();
}
function doporucit(){
  const box=board.querySelector('#dopor');if(!box)return;
  const sk=kulatina.filter(k=>k.stav==='skladem'), lines=cutLines();
  if(!sk.length){box.innerHTML='<div class="hint">Sklad kulatiny je prázdný – přidej přejímku v záložce Sklad.</div>';return}
  if(!lines.length){box.innerHTML='<div class="hint">Není co řezat.</div>';return}
  const sig=JSON.stringify([sk.map(k=>k.id),lines.map(l=>[l.key,l.rem,l.rank]),pilaOpt()]);
  const show=()=>{
    const vy=pilaOpt().cil!=='nal', sc=x=>vy?x.P.vol/x.P.lm.V+0.02*x.P.score/Math.max(...dopCache.res.map(y=>y.P.score)):x.P.score;
    const r=dopCache.res.slice().sort((a,b)=>sc(b)-sc(a)).slice(0,3);
    box.innerHTML=r.map((x,i)=>{const P=x.P,top={};P.segs.forEach(s=>s.pl.forEach(p=>p.items.forEach(it=>top[it.line.cislo]=(top[it.line.cislo]||0)+it.n)));
      return `<div class="dop ${i===0?'best':''}"><div><b>${esc(x.k.ev)}</b> ${i===0?'<span class="pill st-Platná">nejlepší</span>':''}<br><small>${DRUH[x.k.druh]} · ${fmt(+x.k.L)} m · ⌀ ${x.k.d0}/${x.k.dm}/${x.k.d1} cm · výtěžnost ${Math.round(P.vol/P.lm.V*100)} %</small><br><small style="color:var(--muted)">pro ${Object.keys(top).join(', ')}</small></div><button class="${i===0?'primary':''}" onclick="pickLog('${x.k.id}')">Řezat</button></div>`}).join('')
      +(dopCache.done<sk.length?`<div class="hint">Počítám ${dopCache.done}/${sk.length}…</div>`:'')+(pilaOpt().cil!=='nal'?'<div class="hint">Doporučení = kmen s nejvyšší výtěžností pro aktuální poptávku (cíl lze změnit v Nastavení pily).</div>':'<div class="hint">Doporučení = kmen, který nejvíc pokryje nejnaléhavější příkazy (termín, priorita), pak objem.</div>');
  };
  if(dopCache&&dopCache.sig===sig){show();if(dopCache.done>=sk.length)return}
  else dopCache={sig,res:[],done:0};
  const run=++dopRun, o=pilaOpt();
  const step=()=>{
    if(run!==dopRun||!board.querySelector('#dopor'))return;
    const k=sk[dopCache.done];if(!k)return;
    const P=planLog(logToKmen(k),lines,o);if(P)dopCache.res.push({k,P});
    dopCache.done++;show();if(dopCache.done<sk.length)setTimeout(step,0);
  };
  setTimeout(step,0);
}
