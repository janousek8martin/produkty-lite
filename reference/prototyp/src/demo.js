
/* ================= DEMO: ukázková data + průvodce ================= */
(function(){
const SEEDED='demo-palety-seeded-v11';
const $=s=>document.querySelector(s);
const byText=(sel,t)=>[...document.querySelectorAll(sel)].find(e=>e.textContent.trim().startsWith(t));
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function waitFor(fn,ms=12000){const t0=Date.now();while(Date.now()-t0<ms){const r=fn();if(r)return r;await sleep(120)}return null}

function seedDemo(){
  cards.length=0;wos.length=0;kulatina.length=0;pohyby.length=0;vedOut.length=0;saveVed();
  seedZakladni();
  const ap=['EUR 1200×800','Standardka 1200×800','Fošna 50×150×4000','Fošna 50×200×5000','Trám 140×200×6000','Hranol 100×100×4000','Střešní lať 40×60×4000','Prkno 25×150×4000','Paletová kostka 78×100×140'];
  // EUR: ukázka předchozí verze starší než měsíc (program se zeptá, co s ní)
  const eurC=cards.find(c=>c.nazev==='EUR 1200×800');eurC.p.nos={kg:'1500',uloz:'zem',zat:'rov',prost:'kryte',rez:0};odbKarty={};odbKarty[eurC.id]=['Odběratel Alfa (demo)','Odběratel Beta (demo)','Odběratel Gama (demo)','Odběratel Delta (demo)'];{const st=cards.find(c=>c.nazev==='Standardka 1200×800');if(st)odbKarty[st.id]=['Odběratel Beta (demo)','Odběratel Epsilon (demo)']}saveOdb();const old=clone(eurC.p);old.vrch.t=20;
  eurC.verze=[{rev:1,nazev:eurC.nazev,kod:eurC.kod,popis:eurC.popis,poznamka:'',p:old,ulozeno:Date.now()-35*864e5}];eurC.rev=2;
  const stdC=cards.find(c=>c.nazev==='Standardka 1200×800');if(stdC)stdC.poznamka='Lze vyrábět i z řeziva II. a III. jakosti podle domluvy se zákazníkem.';
  save(true);
  const by=n=>cards.find(c=>c.nazev===n);
  const d=n=>{const x=new Date();x.setDate(x.getDate()+n);return x.toISOString().slice(0,10)};
  const mk=(n,ks,termin,prio,jakost,st)=>{const c=by(n);const w={id:uid(),cislo:nextWO(),cardId:c.id,nazev:c.nazev,kod:c.kod,rev:c.rev,stav:c.stav,kat:c.kat,p:clone(c.p),ks,termin,prio,jakost,vyrezano:{},st:st||{},ts:Date.now()};wos.push(w);return w};
  mk('Fošna 50×150×4000',80,d(12),1,1);
  mk('Hranol 100×100×4000',40,d(15),2,2,{prizmy:true});
  const eur=mk('EUR 1200×800',150,d(24),2,3,{prizmy:true});
  mk('Trám 140×200×6000',12,d(40),2,2);
  mk('Střešní lať 40×60×4000',300,d(45),3,2);
  const kost=mk('Paletová kostka 78×100×140',0,'',3,3);kost.zasoba=300;
  // EUR: část dílů už vyřezaná, 40 ks smontováno
  eur.spotreba={};woNeeds(eur).forEach(n=>{eur.vyrezano[n.key]=Math.round(n.per*95);eur.spotreba[n.key]=n.per*40;
    pohyby.push({ts:Date.now()-86400000,key:n.key,grade:3,woId:eur.id,n:Math.round(n.per*95),kmen:null})});
  eur.vyrobeno=40;saveWO();saveMov();
  const L=[['K-0001','6','45','36','31','stavebni'],['K-0002','4.2','42','38','34','paletak'],['K-0003','8','52','44','36','stavebni'],['K-0004','5','36','32','28','paletak'],['K-0005','12','47','40','33','stavebni'],['K-0006','6.5','34','30','26','stavebni'],['K-0007','4.5','30','27','24','paletak']];
  L.forEach(([ev,Lm,a,m,b,druh],i)=>kulatina.push({id:uid(),ev,datum:d(-(i%5+1)),dodavatel:'Dodavatel '+(i%2?'B':'A'),druh,dr:'sm',L:Lm,d0:a,dm:m,d1:b,stav:'skladem',ts:Date.now()-i*1000}));
  kulatina[2].pruhyb='6';kulatina[2].dmin='41'; // K-0003: banánový a trochu zploštělý
  [['K-0008','6','38','34','30',{H:200,W:200,S:4020,ts:[22]}],['K-0009','5','36','32','29',{H:176,W:160,S:4020,ts:[22]}]].forEach(([ev,Lm,a,m,b,pz],i)=>kulatina.push({id:uid(),ev,datum:d(-6),dodavatel:'Dodavatel A',druh:'stavebni',dr:'sm',L:Lm,d0:a,dm:m,d1:b,stav:'prizma',prizmy:[pz],ts:Date.now()-9000-i}));
  saveKul();
  pasy=[{id:'pas1',cislo:'P-12',pozn:'Wood-Mizer, nabroušený',nasazen:Date.now()-5*864e5}];savePas();
  setPilaLog([{ts:Date.now()-2*86400000,ev:'K-0000',L:'6',dm:'34',V:0.62,vol:0.34,kdo:'Karel Dvořák',pruchody:38,casMin:24,pas:'pas1',bil:{rezivo:0.34,piliny:0.045,odrezky:0.235,kura:0.07,Vk:0.69}},
    {ts:Date.now()-86400000,ev:'K-00A1',L:'8',dm:'41',V:0.91,vol:0.52,kdo:'Karel Dvořák',pruchody:52,casMin:33,pas:'pas1',bil:{rezivo:0.52,piliny:0.07,odrezky:0.32,kura:0.1,Vk:1.01}}]);
  const mm=new Date().toISOString().slice(0,7)+'-0';
  naklady=[['1','Dodavatel A','FA 2026-118',4800,'kulatina'],['2','Mzdy (podíl)','',380,'mzdy_pila'],['3','Distributor energie','',110,'energie'],['3','Brusírna','FA 77',60,'pasy'],['4','Železářství','FA 512',300,'material']]
    .map(([den,dod,dok,c,sk])=>({id:uid(),datum:mm+den,dodavatel:dod,doklad:dok,castka:c,sk,pozn:'',ts:Date.now(),kdo:'Lenka Malá'}));saveNak();
  uzivatele=[{id:'u1',jmeno:'Administrátor',role:'jednatel',admin:true,moduly:MODULY.map(m=>m.id)},
    {id:'u2',jmeno:'Eva Svobodová',role:'obchodní zástupkyně',ceny:true,odb:true,moduly:['produkty','prikazy','sklad','dodaci','pokladna','zpravy']},
    {id:'u3',jmeno:'Karel Dvořák',role:'pilař',moduly:['pila','sklad','zpravy']},
    {id:'u5',jmeno:'Lenka Malá',role:'fakturantka',moduly:['naklady','dodaci','pokladna','zpravy']},
    {id:'u4',jmeno:'Josef Černý',role:'mistr výroby',moduly:['produkty','prikazy','vyroba','sklad','dodaci','zpravy']}];saveUsr();
  // dodací list a pokladna
  dodaci=[];pokladna={pocatek:15000,pocatekDatum:d(-30),pol:[]};
  const dl={id:uid(),cislo:nextCis('DL',dodaci),datum:d(-1),odb:{nazev:'Odběratel s.r.o.',adresa:'Průmyslová 1, Frýdek-Místek',ico:''},doprava:'rozvoz',spz:'',platba:'hot',poznamka:'',
    pol:[{nazev:'EUR 1200×800',mn:20,j:'ks',cena:260,woId:eur.id,cardId:eur.cardId}],ts:Date.now()-864e5,vystavil:'Eva Svobodová'};
  const pp=pokNova('prijem',{datum:d(-1),castka:5200,popis:'Úhrada '+dl.cislo,partner:dl.odb.nazev,kat:'Prodej palet a řeziva',dlId:dl.id});dl.pokId=pp.id;dodaci.push(dl);saveDL();
  pokNova('vydaj',{datum:d(-2),castka:3600,popis:'Výkup 40 ks použitých palet',partner:'Fyzická osoba',kat:'Výkup palet'});
  pokNova('vydaj',{datum:d(-1),castka:1850,popis:'Nafta do vozíku',partner:'Čerpací stanice',kat:'Pohonné hmoty'});svJ(LS_SES,{uid:'u1',last:Date.now()});try{localStorage.removeItem(LS_PRAC)}catch(e){}
  zpravy=[{id:uid(),od:'u2',komu:'vsichni',text:'Zákazník potvrdil 150 ks EUR palet na konec měsíce, příkaz je zadaný.',ts:Date.now()-26*3600e3,precetli:['u2']},
    {id:uid(),od:'u3',komu:'u1',text:'Dnes přišla kulatina od dodavatele A, 3 kmeny mají hnilobu u paty – dávám je na paleťák.',ts:Date.now()-3*3600e3,precetli:['u3']}];saveMsg();
  try{localStorage.setItem(SEEDED,'1')}catch(e){}
}
window.resetDemo=function(){if(!confirm('Obnovit demo do výchozího stavu? Tvoje změny v demu se smažou.'))return;
  try{Object.keys(localStorage).filter(k=>k.startsWith('demo-')).forEach(k=>localStorage.removeItem(k))}catch(e){}
  pilaRes=null;seedDemo();location.hash='uvod';route();tour.go(0)};

/* ---------- příklady nestingu ---------- */
const EX=[
 {id:'A',t:'Silný stavební kmen',km:{d0:'52',dm:'44',d1:'36',L:'8.2',kval:'stavebni',dr:'sm'},
  lines:[['50×150×4000',50,150,4000,2,'',1,0],['140×200×6000',140,200,6000,2,'',2,1],['40×60×4000',40,60,4000,3,'',3,2],['25×150×4000',25,150,4000,2,'',3,3]],
  txt:'Fošny, trámy, latě i prkna najednou – program hledá kombinaci, ze které vyjde nejvíc řeziva.'},
 {id:'B',t:'Paleťák – vše na palety',km:{d0:'42',dm:'38',d1:'34',L:'4.2',kval:'paletak',dr:'sm'},
  lines:[['100×100×4000',100,100,4000,2,'+8',1,0],['22×140×1200',22,140,1200,3,'+24',2,1],['22×100×1200',22,100,1200,3,'+24',2,1],['78×100×140',78,100,140,3,'+24',2,1],['22×140×800',22,140,800,3,'+24',2,1]],
  txt:'Poškozený povrch: hranol a lepší jakost jen ze zdravého jádra, zbytek na paletové desky a kostky.'},
 {id:'C',t:'Kombinace: fošny + paletové díly',km:{d0:'46',dm:'37',d1:'31',L:'6',kval:'stavebni',dr:'sm'},
  lines:[['50×150×4000',50,150,4000,1,'+12',1,0],['22×140×1200',22,140,1200,3,'+24',2,1],['22×100×1200',22,100,1200,3,'+24',2,1],['78×100×140',78,100,140,3,'+24',2,1]],
  txt:'Fošny i paletové díly – program sám rozhodne, jak kmen nakrátit, aby vyšlo co nejvíc.'},
 {id:'D',t:'Tenký kmen – latě',km:{d0:'30',dm:'27',d1:'24',L:'4.5',kval:'paletak',dr:'sm'},
  lines:[['40×60×4000',40,60,4000,3,'+45',3,0],['30×50×4000',30,50,4000,3,'+45',3,0],['22×100×1200',22,100,1200,3,'+24',2,1],['78×100×140',78,100,140,3,'',3,2]],
  txt:'Slabý kmen na latě a drobné díly. Jakost se třídí podle toho, kolik obliny má každý kus.'}
];
async function runEx(i){
  if(!location.hash.startsWith('#pila')){location.hash='pila';await waitFor(()=>$('#pilaRes'))}
  const e=EX[i], d=n=>{const x=new Date();x.setDate(x.getDate()+n);return x.toISOString().slice(0,10)};
  const lines=e.lines.map(([key,t,w,L,j,ter,prio,rank],k)=>({woId:'demo'+k,cislo:'WO-'+(rank+1),nazev:key,key,t,w,L,rem:ter?400:Infinity,jakost:j,termin:ter?d(+ter.slice(1)):'',prio,rank,dily:[key]}));
  const P=planLog({...e.km},lines,pilaOpt());if(!P)return;pilaRes=P;P.kmen={...e.km};showLogRes();
  const box=$('#pilaRes');
  box.querySelectorAll('button').forEach(b=>{if(/Zapsat|Export/.test(b.textContent))b.remove()});
  box.insertAdjacentHTML('afterbegin',`<div class="demo-exhead">Příklad ${e.id}: ${e.t} · Ø ${e.km.d0}/${e.km.dm}/${e.km.d1} cm · ${e.km.L.replace('.',',')} m · ${e.km.kval==='paletak'?'paleťák':'stavební'}</div>`);
  hl('#pilaRes');
  document.querySelectorAll('.demo-ex button').forEach((b,k)=>b.classList.toggle('on',k===i));
  const cnt={};P.segs.forEach(sg=>sg.pl.forEach(p=>p.items.forEach(it=>cnt[it.line.key]=(cnt[it.line.key]||0)+it.n)));
  if($('#demoExTxt'))$('#demoExTxt').innerHTML=esc(e.txt)+`<br><b>Výtěžnost ${Math.round(P.vol/P.lm.V*100)} %</b> · dělení ${P.seq.map(v=>fmt(v)).join(' + ')} mm · `+Object.entries(cnt).map(([k,n])=>`${n}× ${k}`).join(', ');
}

/* ---------- kroky průvodce ---------- */
const eurId=()=>(cards.find(c=>c.nazev==='EUR 1200×800')||{}).id;
const closeModal=()=>document.querySelectorAll('.modal').forEach(m=>m.remove());
const S=[
 {t:'Jak to funguje',x:'Krátká prohlídka: úvodní okno s dlaždicemi, karta produktu, výrobní příkaz, přejímka kulatiny, plán řezu na pile, montáž palet, zprávy a oprávnění. Data jsou smyšlená, můžeš na všechno klikat – „Obnovit demo“ vrátí výchozí stav.',go:'uvod',hl:'.tiles'},
 {t:'Přihlášení',x:'Každý se přihlásí pod sebou: klepne na svou dlaždici a zadá heslo (poprvé si ho vymyslí). Kdo v seznamu není, klepne na Přidat se. Po 45 minutách bez dotyku se program sám odhlásí (nastavitelné). V demu jsi přihlášený jako Administrátor – vpravo nahoře je Odhlásit.',go:'uvod',login:true,act:()=>showLogin(true),hl:'#login .lbox'},
 {t:'Hledání: napiš, co chceš udělat',x:'Pole nahoře rozumí jednoduchým českým větám: „chci zaevidovat příjem kulatiny od Lesy XY“ otevře přejímku s vyplněným dodavatelem, „nový příkaz EUR 150 ks“ předvyplní příkaz, „výdaj 3600 nafta“ zapíše do pokladny, „K-0005“ ukáže plán řezu kmene. Zkratka Ctrl+K nebo /.',go:'uvod',act:async()=>{const i=$('#qIn');if(!i)return;i.focus();i.value='chci zaevidovat příjem kulatiny od Lesy XY';i.dispatchEvent(new Event('input',{bubbles:true}))},hl:'.qbox',leave:()=>{const i=$('#qIn');if(i){i.value='';i.dispatchEvent(new Event('input',{bubbles:true}));i.blur()}}},
 {t:'1 · Produkty',x:'Každý výrobek má jednu kartu: palety i řezivo. Filtr podle kategorie a hledání nahoře. Nová karta jde ze šablony (EUR, standardka…), z prázdné karty nebo kopií existující. Žlutý pruh: předchozí verze karty je starší než měsíc – program se ptá, jestli ji archivovat, nebo smazat.',go:'produkty',hl:'.filters'},
 {t:'2 · Karta palety',x:'Náhled karty: údaje o produktu, malý 3D model (dá se otáčet myší), čelní a boční pohled s kótami. Tohle se i tiskne.',go:()=>'karta-'+eurId(),hl:'.vtop'},
 {t:'Cena materiálu',x:'Admin a obchod (právo „Ceny“) vidí na kartě jen výsledky: cenu dřeva a hřebíků a součet – bez práce a bez přirážky. Cena dřeva = objem × Kč/m³ skupiny řeziva, kterou má karta nastavenou (stavební, paletové, fošny…); karta určuje i z jaké kulatiny se smí řezat.',go:()=>'karta-'+eurId(),hl:'.cena'},
 {t:'Kdo produkt bere',x:'Nahoře na kartě běží lišta s firmami, které tenhle produkt odebírají. Je jen pro interní použití: nejde do exportu ani do tisku a vidí ji jen ti, kdo mají v Nastavení zaškrtnuté právo Odběratelé (tady obchodní zástupkyně a vlastník). Seznam se mění tlačítkem Upravit.',go:()=>'karta-'+eurId(),hl:'.odbs'},
 {t:'Nosnost palety',x:'Na kartě palety zadáš požadovanou nosnost, uložení (zem / regál), způsob zatížení, prostředí a případnou rezervu. Program porovná napětí v deskách s EUR paletou při její ověřené nosnosti a doporučí nejtenčí desky, které vyhoví. Ukáže i odhad, kolik kg paleta unese. V úpravě karty tlačítko Zesílit desky, které nevyhoví.',go:()=>'karta-'+eurId(),hl:'.nost'},
 {t:'3 · Kusovník a hřebíky',x:'Kusovník a počet hřebíků se dopočítají samy z rozměrů palety.',go:()=>'karta-'+eurId(),hl:'.vwrap .tables'},
 {t:'4 · Úprava a verze',x:'Tlačítko Upravit otevře formulář s živým náhledem. Uložit = nová verze karty. Předchozí verze se drží měsíc, pak se program zeptá, jestli ji archivovat, nebo smazat. Jakost se nastavuje u každé karty (např. standardka může jít i z II. jakosti).',go:()=>'karta-'+eurId()+'-edit',hl:'.form',leave:()=>{if(typeof cancelEdit==='function'&&editing){restoreBak();editing=false;editBak=null}}},
 {t:'5 · Plán šablony',x:'Z karty se rovnou spočítá, jak sestavit univerzální mřížkový přípravek: očíslované uzly (řada + sloupec), kam dát opěry, distanční kostky a podložky. Krok za krokem.',go:()=>'karta-'+eurId()+'-plan',hl:'.diag'},
 {t:'6 · Výrobní příkazy',x:'Seznam zakázek s termínem nebo trvalou poptávkou a prioritou. Nahoře vytížení pily na příštích 20 pracovních dní, u každého příkazu postup v %.',go:'prikazy',hl:'.bar'},
 {t:'7 · Nový příkaz',x:'Obchodník vybere produkt, počet a termín. Ještě před uložením vidí, o kolik % to pilu vytíží a kdy by řezání bylo hotové.',go:'prikazy',act:async()=>{const b=byText('button','+ Nový výrobní příkaz');if(!b)return;b.click();await sleep(150);const q=$('.modal .fq');if(q){q.value='Trám 100';q.dispatchEvent(new Event('input',{bubbles:true}))}await sleep(150);const p=$('.modal .prod:not(.dis)');if(p)p.click();await sleep(100);const k=$('#woKs');if(k){k.value='30';k.dispatchEvent(new Event('input',{bubbles:true}))}},hl:'.modal .box',leave:closeModal},
 {t:'8 · Přejímka kulatiny',x:'Jako kalkulačka kulatiny: datum a dodavatel nahoře, pak řádek po řádku. Evidenční číslo se předvyplní (dá se přepsat), dřevina, druh, délka, průměry s kůrou a počet kusů. Objem podle ČSN 48 0009 se počítá hned, další řádek přibude sám. Ve skladu je pak tlačítko Výčetka – přehled kulatiny podle délek a tloušťkových tříd.',go:'sklad',act:async()=>{const b=byText('button','+ Přejímka kulatiny');if(!b)return;b.click();await sleep(150);const m=$('.modal .prij');if(!m)return;
   const set=(el,v)=>{el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}))};set(m.querySelector('#pS'),'Dodavatel A');
   const data=[['10','49','45','41','1'],['10','46','42','38','2'],['8','56','53','50','1']];data.forEach((x,i)=>{const r=[...m.querySelectorAll('.pr')][i];
     ['l','d0','d','d1','n'].forEach((f,j)=>set(r.querySelector('[data-f='+f+']'),x[j]))})},hl:'.modal .box',leave:closeModal},
 {t:'9 · Pila – co řezat teď',x:'Pila vezme otevřené příkazy (urgentní první) a projde kmeny na skladě. Doporučí ten, ze kterého se nejlépe pokryje poptávka. Jde vybrat i ručně nebo zadat kmen mimo sklad.',go:'pila',hl:'#dopor',wait:()=>$('.dop.best button')},
 {t:'10 · Plán řezu',x:'Program hledá rozdělení a rozřez s největší výtěžností. Ukáže kužel kmene, průřezy s pořadím řezů, bilanci (řezivo, odřezky, piliny, kůra) a kusy s dosaženou jakostí. Pilař pak klikne „Zapsat jako vyřezané“ a kusy se připíšou k příkazům a na sklad.',go:'pila',act:async()=>{const b=await waitFor(()=>$('.dop.best button'));if(b)b.click();await sleep(500)},hl:'#pilaRes'},
 {t:'11 · Příklady nestingu',x:'Čtyři různé kmeny a poptávky. Klikni na příklad – plán se spočítá živě.',go:'pila',ex:true,act:()=>runEx(0)},
 {t:'Pracovní režim pily (tablet)',x:'Tlačítko Pracovní režim v okně Pila přepne tablet do dotykového zobrazení: velké záložky Práce, Co řezat, Kmeny, Plán řezu, Postup, Zapsané kmeny a Nastavení pily. Tablet si režim pamatuje – po přihlášení pilaře naskočí rovnou.',go:'pila',prac:true,act:async()=>{if(!prac)pracStart();prac.wz=null;prac.tab='prace';pracDraw()},hl:'.pgo'},
 {t:'Shluk prizem',x:'Prizmy z více kmenů, kde na sebe pasují tloušťky desek (tady K-0008 a K-0009, desky 22 mm), program nabídne jako dávku: zkrátit na stejnou délku, položit vedle sebe a rozřezat najednou – výška se může lišit. Funkce jde vypnout v Nastavení pily.',go:'pila',prac:true,act:async()=>{if(!prac)pracStart();prac.tab='prace';prac.wz={step:2};pracDraw();await sleep(300)},hl:'.ph3'},
 {t:'Práce: co řezat → kmen',x:'Začít práci ukáže nejdřív, co se musí vyřezat. Po OK nabídne kmeny: u každého je vidět, co z něj vyjde a s jakou výtěžností. Nahoře je doporučený, rozpracované prizmy jsou první.',go:'pila',prac:true,act:async()=>{if(!prac)pracStart();prac.tab='prace';prac.wz={step:2};pracDraw();await waitFor(()=>$('#wzKmeny .pcard.best'),15000)},hl:'#wzKmeny'},
 {t:'Práce: pořezové schéma',x:'Po klepnutí na kmen naskočí pořezové schéma: nakrácení, výtěžnost, podélný pohled a průřezy s pořadím řezů.',go:'pila',prac:true,act:async()=>{if(!prac)pracStart();if(!prac.wz||prac.wz.step<2){prac.tab='prace';prac.wz={step:2};pracDraw()}const b=await waitFor(()=>$('#wzKmeny .pcard.best'),15000);if(b)b.click();await sleep(200)},hl:'.pcone'},
 {t:'Práce: co skutečně vypadlo',x:'Pilař potvrdí skutečné počty velkými tlačítky − / +, klepnutím změní jakost. Nebo zvolí Zůstalo jako prizma – kmen se pak nabídne k dokončení. Po zápisu naskočí znovu výběr kmene.',go:'pila',prac:true,act:async()=>{if(prac&&prac.wz&&prac.wz.P){wzGo(4);const a=prac.wz.act;if(a&&a[0]){a[0].n=Math.max(0,a[0].n-2);pracDraw()}}},hl:'.pact'},
 {t:'12 · Výroba',x:'Z vyřezaných dílů program spočítá, kolik palet jde hned smontovat a co chybí. Montáž se odepisuje ze skladu dílů a posouvá postup příkazu.',go:'vyroba',hl:'.board .panel'},
 {t:'13 · Sklad řeziva a dílů',x:'Co je nařezané, pro který příkaz a v jaké jakosti. Hotové výrobky na třetí záložce.',go:'sklad',act:async()=>{const b=byText('button','Řezivo a díly');if(b)b.click()},hl:'.board table'},
 {t:'14 · Piliny, odřezky, kůra',x:'Z každého zapsaného kmene se dopočítá, kolik vzniklo pilin, odřezků a kůry (m³ plného dřeva). Odvoz nebo prodej se odepíše tlačítkem.',go:'sklad',act:async()=>{const b=byText('button','Piliny, odřezky');if(b)b.click()},hl:'.board .stats'},
 {t:'15 · Dodací listy',x:'Vystavení dodacího listu: odběratel (pamatuje si předchozí), zboží z hotových výrobků nebo z produktů, množství a ceny. Vydané kusy se odepíšou ze skladu. Při platbě hotově se příjem zapíše sám do pokladny. Tisk na A4 s podpisy.',go:'dodaci',act:async()=>{const b=byText('button','+ Nový dodací list');if(b)b.click()},hl:'.modal .box',leave:closeModal},
 {t:'16 · Pokladna',x:'Pokladní kniha: příjmy a výdaje s automatickým číslem dokladu (PPD/VPD), kategorie (výkup palet, nafta, prodej…), zůstatek a měsíční přehled. Hlídá limit hotovostních plateb 270 000 Kč na partnera za den.',go:'pokladna',hl:'.board .ptot'},
 {t:'17 · Zprávy',x:'Krátké zprávy uvnitř firmy – všem, nebo konkrétnímu člověku. Nepřečtené svítí v liště i na dlaždici.',go:'zpravy',hl:'.zlist'},
 {t:'Ceník řeziva',x:'Admin tu spravuje skupiny řeziva s cenou za m³ a cenu hřebíku. Karty se na skupiny odkazují; výrobní příkaz si při zadání uloží kopii ceny a druhu kulatiny.',go:'nastaveni',hl:'table.cent'},
 {t:'Náklady',x:'Fakturantka zapisuje faktury a výdaje podle skupin (kulatina, mzdy pila, energie, pásy…). Program k tomu dopočítá náklad kulatiny a provozu pily na m³ řeziva a na hodinu řezání – a hodinovou sazbu jde jedním tlačítkem přenést do plánu řezu.',go:'naklady',hl:'.nakg'},
 {t:'Výrobní data pily',x:'Jen pro administrátora: každý zapsaný kmen s pilařem, výtěžností, odhadem průjezdů a časem řezu; evidence pilových pásů (kolik kmenů, m³ a hodin vydržel). Z toho se spočítá skutečný čas průjezdu a výkon pily.',go:'vyrdata',hl:'.board .stats'},
 {t:'18 · Kdo co vidí',x:'Admin zaškrtá, které části programu kdo vidí. Pilař třeba jen Pilu, Sklad a Zprávy. Vpravo nahoře si můžeš v demu přepnout uživatele a podívat se, jak to vidí on.',go:'nastaveni',hl:'table.perm'},
 {t:'Co dál',x:'Tohle je prototyp v prohlížeči (data jen v tomto počítači). Ostrá verze: server ve firmě, sdílená databáze, účty pro obchod / pilu / výrobu, záloha na Google Disk. Další krok: vyzkoušet nesting s pilařem na skutečných kmenech.',go:'uvod'}
];

/* ---------- UI ---------- */
const css=`.demo-bar{position:fixed;left:0;right:0;bottom:0;z-index:9000;pointer-events:none;display:flex;justify-content:flex-end;padding:16px}
.demo-p{pointer-events:auto;width:380px;max-width:calc(100vw - 32px);background:#1E2420;color:#F5F2EC;border-radius:12px;box-shadow:0 10px 30px rgba(0,0,0,.3);padding:16px 18px;font-size:14px;line-height:1.45}
.demo-p h4{margin:0 0 6px;font-size:16px;color:#fff}.demo-p .k{font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:#C9A36B;margin-bottom:4px;display:flex;justify-content:space-between}
.demo-p p{margin:0 0 12px}.demo-p .nav{display:flex;gap:8px;align-items:center}.demo-p .nav button{background:#2F5D3A;color:#fff;border:0;border-radius:6px;padding:7px 14px;font:inherit;cursor:pointer}
.demo-p .nav button.g{background:transparent;color:#cfd6cf;border:1px solid #4a544c}.demo-p .nav .sp{flex:1}.demo-p .prog{height:3px;background:#3a433c;border-radius:2px;margin-bottom:12px}.demo-p .prog i{display:block;height:100%;background:#B9803F;border-radius:2px}
.demo-ex{display:flex;gap:6px;margin:0 0 10px;flex-wrap:wrap}.demo-ex button{flex:1;background:#2d352f;color:#F5F2EC;border:1px solid #4a544c;border-radius:6px;padding:6px 4px;font:inherit;font-size:12px;cursor:pointer}.demo-ex button.on{background:#B9803F;border-color:#B9803F;color:#1E2420;font-weight:600}
#demoExTxt{font-size:13px;color:#dfe4df;min-height:3.5em}
.demo-min{pointer-events:auto;background:#1E2420;color:#fff;border:0;border-radius:20px;padding:10px 16px;font:inherit;font-size:14px;cursor:pointer;box-shadow:0 6px 18px rgba(0,0,0,.25)}
.demo-hl{outline:3px solid #B9803F!important;outline-offset:4px;border-radius:6px;animation:demoPulse 1.6s ease-in-out 3}
@keyframes demoPulse{50%{outline-color:rgba(185,128,63,.25)}}
.demo-ribbon{background:#B9803F;color:#1E2420;font-size:12px;font-weight:600;padding:3px 10px;border-radius:12px;margin-left:10px;cursor:pointer;border:0}
@media (min-width:1100px){body.demo-on .modal{padding-right:416px;justify-content:flex-end}}
body.prac-on.demo-on .pfoot{padding-right:400px}
.demo-exhead{background:#1E2420;color:#fff;padding:8px 12px;border-radius:8px;margin-bottom:10px;font-weight:600}
@media print{.demo-bar,.demo-ribbon{display:none!important}}`;
document.head.insertAdjacentHTML('beforeend','<style>'+css+'</style>');
const brand=$('header.top .brand');if(brand)brand.insertAdjacentHTML('beforeend',` <button class="demo-ribbon" onclick="tour.open()">DEMO · průvodce</button><button class="demo-ribbon" style="background:#ECE6DA" onclick="resetDemo()">Obnovit demo</button>`);
const bar=document.createElement('div');bar.className='demo-bar';document.body.appendChild(bar);

function hl(sel){document.querySelectorAll('.demo-hl').forEach(e=>e.classList.remove('demo-hl'));if(!sel)return;
  const el=$(sel);if(el){el.classList.add('demo-hl');el.scrollIntoView({behavior:'smooth',block:'center'})}}
let i=0,busy=false;
const tour={
  async go(n){if(busy)return;busy=true;const prev=S[i];if(prev&&prev.leave&&n!==i)prev.leave();
    i=Math.max(0,Math.min(S.length-1,n));const s=S[i];
    if(!s.prac&&prac&&prev&&prev.prac&&prev!==s){prac=null;document.getElementById('prac')?.remove();document.body.classList.remove('prac-on');try{localStorage.removeItem(LS_PRAC)}catch(e){}}
    if(!s.login&&prihlasenId())document.getElementById('login')?.remove();
    draw();
    const h=typeof s.go==='function'?s.go():s.go;
    if(h!==undefined&&location.hash.replace('#','')!==h){location.hash=h;await sleep(250)}
    else if(h===''&&!location.hash){route()}
    if(s.wait)await waitFor(s.wait);
    if(s.act)await s.act();
    if(s.hl){await waitFor(()=>$(s.hl),4000);hl(s.hl)}else if(!s.ex)hl(null);
    busy=false},
  open(){draw();},
  min(){document.body.classList.remove('demo-on');bar.innerHTML=`<button class="demo-min" onclick="tour.open()">▶ Průvodce demem (${i+1}/${S.length})</button>`;hl(null)}
};
window.tour=tour;window.runEx=runEx;
document.body.classList.add('demo-on');
function draw(){const s={...S[i],t:S[i].t.replace(/^\d+ · /,'')};document.body.classList.add('demo-on');
  bar.innerHTML=`<div class="demo-p"><div class="k"><span>Průvodce · ${i+1}/${S.length}</span><a href="#" onclick="tour.min();return false" style="color:#cfd6cf;text-decoration:none">skrýt ✕</a></div>
  <div class="prog"><i style="width:${(i+1)/S.length*100}%"></i></div><h4>${s.t}</h4><p>${s.x}</p>
  ${s.ex?`<div class="demo-ex">${EX.map((e,k)=>`<button onclick="runEx(${k})">${e.id} · ${e.t.split(' – ')[0].split(':')[0]}</button>`).join('')}</div><div id="demoExTxt"></div>`:''}
  <div class="nav">${i?'<button class="g" onclick="tour.go('+(i-1)+')">← Zpět</button>':''}<span class="sp"></span>${i<S.length-1?'<button onclick="tour.go('+(i+1)+')">'+(i?'Další →':'Začít prohlídku →')+'</button>':'<button onclick="tour.go(0)">Znovu od začátku</button>'}</div></div>`}

let seeded=false;try{seeded=!!localStorage.getItem(SEEDED)}catch(e){}
if(!seeded){seedDemo();location.hash='uvod';route()}
if(prihlasenId()){document.getElementById('login')?.remove();navUpd()}
tour.go(0);
})();
