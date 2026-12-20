"use strict";
/* Oprava oproti prototypu (20. 12. 2026): „unese“ se zaokrouhlovalo dolů i kvůli chybě počítače v 16. desetinném místě (EUR paleta při své 1500 kg vyšla 1490). Přidána tolerance 1e-9. Čísla před a po: docs/opravy.md. */
/* ================= Nosnost palety → doporučené tloušťky desek (model v2, 17. 12. 2026) =================
   Princip: srovnání s EUR paletou (EPAL 1), jejíž nosnost je ověřená zkouškami a praxí.
   1) Pro každý díl se spočítá ohybové napětí σ = M/W a průhyb δ (nosník o účinném rozpětí, rovnoměrné zatížení).
   2) Dovolené napětí σdov = napětí, které má EUR paleta ve stejném způsobu uložení při své jmenovité nosnosti
      (na zemi 1500 kg – EPAL; v regálu 1000 kg – běžně uváděná hodnota [O]). Do nosnosti EUR palety je už započtena
      bezpečnost 2× proti zlomení (ISO 8611). Model tedy jen přepočítává, o kolik je tvoje paleta slabší/silnější než EUR.
   3) Průhyb max 2 % rozpětí (mezní hodnota ISO 8611 pro regál i podlahu).
   4) Jiné dřevo (jakost) a vlhko: σdov × fm,k(třída)/fm,k(C24) × kmod(venku)/kmod(kryté) – ČSN EN 338, ČSN EN 1995-1-1 tab. 3.1. */
const PEVT={1:{tr:'C30',fm:30,E:12000,fc90:2.7},2:{tr:'C24',fm:24,E:11000,fc90:2.5},3:{tr:'C16',fm:16,E:8000,fc90:2.2}}; // ČSN EN 338 (MPa); přiřazení jakostí [O]
const NOS_PROST={kryte:1,venku:0.55/0.7};       // kmod tř. provozu 3 / tř. 2, dlouhodobě (ČSN EN 1995-1-1 tab. 3.1)
const NOS_NEROV=1.5;                           // EPAL: 1500 kg rovnoměrně / 1000 kg nerovnoměrně
const NOS_TOL=1.10;                            // do 110 % = na úrovni EUR (rozdíl pod přesností modelu) [O]
const NOS_PRUH=0.02;                           // průhyb max 2 % rozpětí (ISO 8611)
const NOS_REF={zem:1500,regal_d:1000,regal_s:1000}; // jmenovitá nosnost EUR: zem EPAL; regál [O] (CHEP B1208A uvádí 1000 kg i pro regál)
const REF_EUR={L:1200,W:800,nohy:3,kostek:3,ruzne:true,spodek:'nohy',rohy:false,jakost:2,
  spodni:{t:22,wOut:100,wIn:145,frez:false},kostka:{l:145,wOut:100,wIn:145,h:78},svlak:{w:145,t:22},
  vrch:{t:22,wS:145,wU:100,vzor:'SUSUS'},hreb:{nadS:3,nadU:3,mimoS:2,mimoU:2,spodni:3,svlak:0}}; // rozměry EPAL 1
const TSTD=[16,18,19,20,22,25,28,30,32,35,40,45,50,60,70,80,100];
const ULOZ={zem:'Na zemi / ve stohu',regal_d:'V regálu – podepřeno pod kratšími stranami (rozpětí po délce)',regal_s:'V regálu – podepřeno pod delšími stranami (rozpětí po šířce)'};
const NOS_DEF={kg:'',uloz:'zem',zat:'rov',prost:'kryte',rez:0};
// podíl reakcí spojitého nosníku o n stejných polích na n+1 podporách (rovnoměrné zatížení)
const REAKCE={2:[.5,.5],3:[.1875,.625,.1875],4:[.1333,.3667,.3667,.1333],5:[.0982,.2857,.2321,.2857,.0982]};
const reakce=n=>REAKCE[n]||Array(n).fill(1/n);
const n0=v=>Math.round(v).toLocaleString('cs-CZ'), n1=v=>fmt(v), nn2=v=>(Math.round(v*100)/100).toLocaleString('cs-CZ');

/* mechanika bez kalibrace: σ (MPa), δ (mm) pro jednotlivé díly */
function nosMech(p,N){
  const e=eff(p),g=geom(e),mat=PEVT[+p.jakost||2];
  const rez=1+(+N.rez||0)/100, ner=N.zat==='nerov'?NOS_NEROV:1, kg=+N.kg;
  const F=kg*9.81*rez*ner; // N
  const B=k=>g.boxes.filter(b=>b.kind===k);
  const zat=`Zatížení F = ${n0(kg)} kg × 9,81${rez>1?` × rezerva ${nn2(rez)}`:''}${ner>1?` × nerovnoměrně ${nn2(ner)}`:''} = ${nn2(F/1000)} kN`;
  const nosnik=(b,t,q,sl,nb=1)=>{const s=sl+t,W=nb*b*t*t/6,I=nb*b*t*t*t/12,M=q*s*s/8;return {s,W,I,M,sig:M/W,del:5*q*Math.pow(s,4)/(384*mat.E*I)}};
  const out=[];
  if(N.uloz==='zem'){
    const sv=B('svlak').sort((a,b)=>a.x0-b.x0), vr=B('vrch');
    if(sv.length>1&&vr.length){
      const sl=Math.max(...sv.slice(1).map((x,i)=>x.x0-sv[i].x1));
      const bmin=Math.min(...vr.map(v=>v.y1-v.y0)), bsum=vr.reduce((a,v)=>a+(v.y1-v.y0),0), share=bmin/bsum;
      const q=F*share/g.L, f=t=>nosnik(bmin,t,q,sl), t0=vr[0].z1-vr[0].z0, r=f(t0);
      out.push({dil:'Vrchní desky',klic:'p.vrch.t',t:t0,f,typ:'ohyb',...r,kroky:[zat,
        `Nejužší deska ${bmin} mm nese svůj podíl šířky ${bmin}/${bsum} = ${n0(share*100)} % → ${nn2(F*share/1000)} kN rozložených po délce ${g.L} mm → q = ${nn2(q)} N/mm`,
        `Rozpětí mezi svlaky: světlost ${n0(sl)} + tloušťka ${t0} = ${n0(r.s)} mm`,
        `Moment M = q·s²/8 = ${nn2(q)}·${n0(r.s)}²/8 = ${n0(r.M)} Nmm`,
        `Průřez W = b·t²/6 = ${bmin}·${t0}²/6 = ${n0(r.W)} mm³ → napětí σ = M/W = ${nn2(r.sig)} MPa`,
        `Průhyb δ = 5·q·s⁴/(384·E·I) = ${nn2(r.del)} mm (E = ${n0(mat.E)} MPa)`]});
    }
    const ko=B('kostka'), legY=[...new Set(ko.map(k=>Math.round((k.y0+k.y1)/2)))].sort((a,b)=>a-b);
    if(sv.length&&legY.length>1){
      const rr=Math.max(...reakce(sv.length)), legs=legY.map(y=>ko.filter(k=>Math.round((k.y0+k.y1)/2)===y)[0]);
      const sl=Math.max(...legs.slice(1).map((k,i)=>k.y0-legs[i].y1));
      const b=sv[0].x1-sv[0].x0, t0=sv[0].z1-sv[0].z0, q=F*rr/g.W;
      const f=(t,bb=b)=>nosnik(bb,t,q,sl), r=f(t0);
      out.push({dil:'Svlaky (nosné desky)',klic:'p.svlak.t',t:t0,b,f,typ:'ohyb',...r,kroky:[zat,
        `Vrchní desky leží spojitě přes ${sv.length} svlaky → nejvíc nese ${sv.length===3?'prostřední':'nejzatíženější'} svlak: ${n0(rr*100)} % → ${nn2(F*rr/1000)} kN po šířce ${g.W} mm → q = ${nn2(q)} N/mm`,
        `Rozpětí mezi kostkami: světlost ${n0(sl)} + tloušťka ${t0} = ${n0(r.s)} mm`,
        `Moment M = q·s²/8 = ${n0(r.M)} Nmm`,
        `Průřez W = ${b}·${t0}²/6 = ${n0(r.W)} mm³ → napětí σ = ${nn2(r.sig)} MPa`,
        `Průhyb δ = ${nn2(r.del)} mm`]});
      const kk=ko[0], R=F*rr*Math.max(...reakce(legY.length)), A=Math.min(b,kk.x1-kk.x0)*Math.min(...ko.map(k=>k.y1-k.y0));
      out.push({dil:'Kostky – otlačení',klic:null,t:null,typ:'tlak',sig:R/A,del:0,s:0,kroky:[zat,
        `Nejzatíženější kostka (prostřední svlak × prostřední noha): ${n0(rr*100)} % × ${n0(Math.max(...reakce(legY.length))*100)} % → ${nn2(R/1000)} kN`,
        `Styčná plocha ${n0(A)} mm² → tlak napříč vlákny σ = ${nn2(R/A)} MPa`]});
    }
  }else{
    const podel=N.uloz==='regal_d';
    const sl=podel?g.L-((+p.kostka.l)||100):g.W-((+p.kostka.wOut)||100);
    const prut=podel?[...B('vrch').map(v=>({b:v.y1-v.y0,t:v.z1-v.z0})),...(g.desky||[]).filter(d=>d.kind==='spodni').map(d=>({b:d.y1-d.y0,t:d.z1-d.z0}))]
                    :B('svlak').map(v=>({b:v.x1-v.x0,t:v.z1-v.z0}));
    if(prut.length){
      const bs=prut.reduce((a,x)=>a+x.b,0), q=F/sl, t0=prut[0].t;
      const f=t=>{const s=sl,W=bs*t*t/6,I=bs*t*t*t/12,M=q*s*s/8;return {s,W,I,M,sig:M/W,del:5*q*Math.pow(s,4)/(384*mat.E*I)}}, r=f(t0);
      out.push({dil:podel?'Vrchní + spodní desky (celá paleta)':'Svlaky (celá paleta)',klic:podel?'p.vrch.t+p.spodni.t':'p.svlak.t',t:t0,f,typ:'ohyb',...r,kroky:[zat,
        `Rozpětí mezi nosníky regálu: ${n0(sl)} mm (${podel?'délka':'šířka'} palety − kostka na podpoře), q = ${nn2(q)} N/mm`,
        `Moment M = q·s²/8 = ${n0(r.M)} Nmm`,
        `Nesou ${podel?'vrchní a spodní desky':'svlaky'} vedle sebe (celková šířka ${n0(bs)} mm${podel?', spodní stejně silné jako vrchní':''}): W = ${n0(bs)}·${t0}²/6 = ${n0(r.W)} mm³ → σ = ${nn2(r.sig)} MPa`,
        `Průhyb δ = ${nn2(r.del)} mm`]});
    }
  }
  return {g,mat,out};
}
/* dovolené napětí = napětí v EUR paletě při její jmenovité nosnosti (cache podle uložení) */
const _nosRef={};
function nosRef(uloz){
  if(_nosRef[uloz])return _nosRef[uloz];
  const m=nosMech(REF_EUR,{kg:NOS_REF[uloz],uloz,zat:'rov',rez:0});
  const oh=m.out.filter(o=>o.typ==='ohyb'), gov=oh.reduce((a,o)=>o.sig>a.sig?o:a,oh[0]);
  return _nosRef[uloz]={sig:gov.sig,dil:gov.dil,kg:NOS_REF[uloz]};
}
function nosVypocet(p){
  const N={...NOS_DEF,...(p.nos||{})};if(!(+N.kg>0)||missing(p).length)return null;
  const {mat,out}=nosMech(p,N), ref=nosRef(N.uloz), C24=PEVT[2], kp=NOS_PROST[N.prost]||1;
  const sigDov=ref.sig*mat.fm/C24.fm*kp, fc90=mat.fc90*kp;
  const hod=(o,r)=>{const uo=r.sig/sigDov, up=r.del/(NOS_PRUH*r.s);return {uOhyb:uo,uPruh:up,u:Math.max(uo,up)}};
  out.forEach(o=>{
    if(o.typ==='tlak'){o.u=o.sig/fc90;o.uOhyb=o.u;o.uPruh=0;
      o.kroky.push(`Pevnost v tlaku napříč vlákny ${mat.tr}: f<sub>c,90,k</sub> = ${n1(mat.fc90)} MPa${kp<1?` × venku ${nn2(kp)}`:''} → využití ${pct(o.u)}`);
      o.pozn=o.u>NOS_TOL?'zvětšit kostky nebo šířku svlaku':'tlak napříč vlákny';return}
    Object.assign(o,hod(o,o));
    o.kroky.push(`Dovolené napětí σ<sub>dov</sub> = ${nn2(ref.sig)} MPa (tolik má EUR paleta při ${n0(ref.kg)} kg – ${ref.dil.toLowerCase()})${mat.tr!=='C24'?` × ${mat.tr}/C24 ${nn2(mat.fm/C24.fm)}`:''}${kp<1?` × venku ${nn2(kp)}`:''} = ${nn2(sigDov)} MPa → ohyb ${pct(o.uOhyb)}`);
    o.kroky.push(`Průhyb max 2 % rozpětí = ${n1(NOS_PRUH*o.s)} mm → ${pct(o.uPruh)}`);
    const T=TSTD.find(t=>hod(o,o.f(t)).u<=NOS_TOL)||null; o.doporuc=T;
    if(o.b&&o.u>NOS_TOL){const wa=[];for(let w=o.b+5;w<=250;w+=5)if(hod(o,o.f(o.t,w)).u<=NOS_TOL){wa.push(w);break}o.alt=wa[0]?`nebo při ${o.t} mm šířka ${wa[0]} mm`:''}
    o.pozn=`rozpětí ${n0(o.s)} mm${o.alt?' · '+o.alt:''}`;
  });
  const umax=Math.max(...out.map(o=>o.u));
  return {N,mat,ref,sigDov,out,ok:umax<=NOS_TOL,maxKg:umax>0?Math.floor(+N.kg/umax/10+1e-9)*10:null};
}
const pct=u=>Math.round(u*100)+' %';
function nosTab(v,edit){
  return `<table class="xt nost ${edit?'nosed':''}"><thead><tr><th>Díl</th><th class="n">Teď</th><th class="n">Využití</th><th class="n">Stačí</th>${edit?'':'<th>Pozn.</th>'}</tr></thead><tbody>${v.out.map(o=>`<tr class="${o.u>NOS_TOL?'bad':o.u>0.9?'mid':''}">
    <td>${o.dil}${edit?`<small>${o.pozn}</small>`:''}</td><td class="n">${o.t?o.t+' mm':''}</td><td class="n"><b>${pct(o.u)}</b>${o.u>1&&o.u<=NOS_TOL?'<small>na úrovni EUR</small>':''}<small>${o.klic?(edit?`ohyb ${pct(o.uOhyb)}<br>průhyb ${pct(o.uPruh)}`:` ohyb ${pct(o.uOhyb)} · průhyb ${pct(o.uPruh)}`):''}</small></td>
    <td class="n">${o.klic?(o.doporuc?(o.doporuc<o.t?`<span style="color:var(--muted)">${o.doporuc} mm</span>`:`<b>${o.doporuc} mm</b>`):'<b style="color:#b42318">nevyhoví</b>'):''}</td>${edit?'':`<td><small>${o.pozn}</small></td>`}</tr>`).join('')}</tbody></table>
    ${v.maxKg?`<div class="hint"><b>Tahle paleta unese odhadem ${n0(v.maxKg)} kg</b> (při stejném uložení${+v.N.rez?' a rezervě '+v.N.rez+' %':''}) – na úrovni bezpečnosti EUR palety.</div>`:''}
    <div class="hint">Srovnání s EUR paletou (EPAL 1): díl smí mít nejvýš takové napětí jako EUR paleta při ${n0(v.ref.kg)} kg ${v.N.uloz==='zem'?'(EPAL)':'(v regálu – běžně uváděná hodnota, odhad)'}; v ní je už 2× bezpečnost proti zlomení podle ISO 8611. Dřevo ${v.mat.tr} podle jakosti karty (přiřazení je odhad). Průhyb max 2 % rozpětí. Do 110 % = na úrovni EUR (rozdíl je menší než přesnost modelu). „Stačí“ = nejtenčí běžná tloušťka, která vyhoví na nosnost; šedá = tenčí než teď – tenčí desky neber jen podle výpočtu (nárazy vidlí, držení hřebíků se nepočítají). Rezerva ${v.N.rez} % je navíc. Hřebíky a vady dřeva se nepočítají; platí pro palety podobné konstrukce jako EUR – skutečnou nosnost ověří zkouška ISO 8611.</div>
    ${edit&&v.out.some(o=>o.klic&&o.doporuc&&o.doporuc>o.t)?`<button class="primary" onclick="nosPouzij()">Zesílit desky, které nevyhoví</button>`:''}`;
}
function nosForm(){
  const N={...NOS_DEF,...(cur.p.nos||{})};
  const sel=(k,o)=>`<select data-nos="${k}">${Object.entries(o).map(([a,b])=>`<option value="${a}" ${String(N[k])===a?'selected':''}>${b}</option>`).join('')}</select>`;
  return `<div class="sec nossec"><h4>Nosnost – návrh tlouštěk desek</h4><div class="hint">Orientační údaj jen pro nás. Nezaručujeme ho a zákazníkovi se netiskne.</div>
    <div class="fg"><label>Nosnost (kg)<input type="number" min="0" step="50" data-nos="kg" value="${N.kg}" placeholder="např. 1500"></label>
      <label>Rezerva navíc (nad EUR)<select data-nos="rez">${[0,10,25,50].map(r=>`<option value="${r}" ${+N.rez===r?'selected':''}>${r} %</option>`).join('')}</select></label>
      <label class="full">Uložení${sel('uloz',ULOZ)}</label>
      <label>Zatížení${sel('zat',{rov:'Rovnoměrně rozložené',nerov:'Nerovnoměrné / bodové'})}</label>
      <label>Prostředí${sel('prost',{kryte:'Pod střechou',venku:'Venku, vlhko'})}</label></div>
    <div id="nosRes" style="margin-top:8px"></div></div>`;
}
function nosRefresh(){const el=document.getElementById('nosRes');if(!el||!cur)return;const v=nosVypocet(cur.p);
  el.innerHTML=v?nosTab(v,true):'<div class="hint">Zadej nosnost v kg – program spočítá využití desek a doporučí tloušťky.</div>'}
function nosPouzij(){const v=nosVypocet(cur.p);if(!v)return;
  v.out.forEach(o=>{if(!o.klic||!o.doporuc||o.doporuc<=o.t)return;o.klic.split('+').forEach(k=>setPath(cur,k,o.doporuc))});
  detail.querySelectorAll('[data-k]').forEach(el=>{const x=getPath(cur,el.dataset.k);if(el.type!=='checkbox')el.value=x??''});refresh();toast('Tloušťky upraveny podle výpočtu')}
function nosView(c){if(isRez(c.p))return '';const v=nosVypocet(c.p);if(!v)return '';
  return `<section class="panel"><h3>Nosnost ${(+v.N.kg).toLocaleString('cs-CZ')} kg <small style="font-weight:400;color:var(--muted)">${ULOZ[v.N.uloz]} · ${v.N.zat==='nerov'?'nerovnoměrně':'rovnoměrně'} · ${v.N.prost==='venku'?'venku':'pod střechou'}${+v.N.rez?' · rezerva '+v.N.rez+' %':''}</small> ${v.ok?'<span class="pill st-Platná">vyhoví</span>':'<span class="pill st-Ke-schválení">nevyhoví</span>'}</h3>${nosTab(v,false)}<div class="hint"><b>Jen orientační a jen pro nás.</b> Nosnost nezaručujeme. Do tisku ani CSV pro zákazníka se nedostává.</div></section>`}
/* napojení na formulář karty (volá bindFields v ui.js): změna pole nosnosti se uloží do p.nos a přepočítá */
function bindNos(){
  detail.querySelectorAll('[data-nos]').forEach(el=>el.addEventListener(el.tagName==='SELECT'?'change':'input',()=>{
    cur.p.nos={...NOS_DEF,...(cur.p.nos||{})};cur.p.nos[el.dataset.nos]=el.value;nosRefresh();
  }));
  nosRefresh();
}
