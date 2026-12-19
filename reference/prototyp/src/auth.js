
/* ================= Přihlášení: Kdo jsi? → heslo; odhlášení po nečinnosti ================= */
const LS_SES='palety-relace-v1', LS_AUTHSET='palety-prihlaseni-nastaveni-v1';
const AVB=['#c9d9f5','#f7cc9e','#d6a7bf','#fde597','#b6a9d6','#fdf0cf','#a3c4c8','#b9d9a8','#f2cccc','#a7c1f2','#e89a9a','#d9cbb0'];
const authSet=()=>Object.assign({timeout:45},ldJ(LS_AUTHSET,{}));
const iniciály=j=>{const w=String(j||'?').trim().split(/\s+/);return (w.length>1?w[0][0]+w[w.length-1][0]:w[0].slice(0,2)).toUpperCase()};
const krestni=j=>String(j||'').trim().split(/\s+/)[0];
const avBarva=u=>u.barva||AVB[Math.abs([...u.id].reduce((a,c)=>a*31+c.charCodeAt(0)|0,7))%AVB.length];
async function hashPw(pw,salt){
  const s=salt+'|'+pw;
  try{if(crypto&&crypto.subtle){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}}catch(e){}
  let h=2166136261;for(const c of s){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return 'f'+(h>>>0).toString(16); // náhrada mimo zabezpečený kontext
}
const relace=()=>ldJ(LS_SES,null);
function prihlasenId(){const r=relace();if(!r)return null;if(Date.now()-r.last>authSet().timeout*60e3){svJ(LS_SES,null);return null}return r.uid}
let _actT=0;
function aktivita(){const r=relace();if(!r)return;const t=Date.now();if(t-_actT<10e3)return;_actT=t;r.last=t;svJ(LS_SES,r)}
['pointerdown','keydown','touchstart','wheel'].forEach(ev=>document.addEventListener(ev,aktivita,{passive:true,capture:true}));
setInterval(()=>{if(!document.getElementById('login')&&!prihlasenId())odhlasit(true)},20e3);
function odhlasit(auto){svJ(LS_SES,null);document.querySelectorAll('.modal').forEach(m=>m.remove());showLogin();if(auto)setTimeout(()=>toast('Odhlášeno po nečinnosti.'),100)}

function showLogin(nahled){
  let el=document.getElementById('login');if(el)el.remove();
  el=document.createElement('div');el.id='login';document.body.appendChild(el);
  const kdo=()=>{
    const list=uzivatele.slice().sort((a,b)=>krestni(a.jmeno).localeCompare(krestni(b.jmeno),'cs'));
    el.innerHTML=`<div class="lbox"><h2>Kdo jsi?</h2><p>Klikni na sebe. Kdo v seznamu není, klikne na Přidat se.</p>
      <div class="lgrid">${list.map(u=>`<button class="lu" data-u="${u.id}" style="background:${avBarva(u)}"><b>${esc(iniciály(u.jmeno))}</b><span>${esc(krestni(u.jmeno))}</span></button>`).join('')}
      <button class="lu add" data-a="add"><b>+</b><span>Přidat se</span></button></div>
      ${nahled?'<div class="row"><button data-a="zavrit">Zavřít náhled</button></div>':''}</div>`;
  };
  const heslo=u=>{
    const novy=!u.hash;
    el.innerHTML=`<div class="lbox pw"><div class="lchip" style="background:${avBarva(u)}"><i>${esc(iniciály(u.jmeno))}</i>${esc(krestni(u.jmeno))}</div>
      <h2>${novy?'Vymysli si heslo':'Zadej heslo'}</h2>${novy?'<p>Jsi tu poprvé. Stačí jednoduché slovo (aspoň 4 znaky), budeš ho zadávat při přihlášení.</p>':''}
      <div class="lpf"><label>Heslo</label><div class="pwi"><input type="password" id="lp1" autocomplete="${novy?'new-password':'current-password'}"><button data-a="ukaz" data-t="lp1">ukázat</button></div>
      ${novy?'<label>Heslo znovu</label><div class="pwi"><input type="password" id="lp2" autocomplete="new-password"><button data-a="ukaz" data-t="lp2">ukázat</button></div>':''}</div>
      <div class="lerr" id="lerr"></div>
      <div class="row"><button class="ghost" data-a="zpet">Nejsem to já</button><button class="primary" data-a="ok">${novy?'Uložit a přihlásit se':'Přihlásit se'}</button></div></div>`;
    const go=async()=>{
      const p1=el.querySelector('#lp1').value,err=t=>{el.querySelector('#lerr').textContent=t;el.querySelector('.lbox').classList.remove('shake');void el.offsetWidth;el.querySelector('.lbox').classList.add('shake')};
      if(nahled)return err('V náhledu se nepřihlašuje.');
      if(novy){if(p1.length<4)return err('Heslo musí mít aspoň 4 znaky.');if(p1!==el.querySelector('#lp2').value)return err('Hesla se neshodují.');
        u.salt=uid();u.hash=await hashPw(p1,u.salt);saveUsr()}
      else if(await hashPw(p1,u.salt)!==u.hash)return err('Špatné heslo.');
      svJ(LS_SES,{uid:u.id,last:Date.now()});el.remove();navUpd();renderMain();if(typeof pracAuto==='function')pracAuto();
    };
    el.querySelector('#lp1').focus();
    el.onkeydown=e=>{if(e.key==='Enter')go()};
    el.onclick=e=>{const a=e.target.closest('[data-a]');if(!a)return;
      if(a.dataset.a==='ukaz'){const i=el.querySelector('#'+a.dataset.t);i.type=i.type==='password'?'text':'password';a.textContent=i.type==='password'?'ukázat':'skrýt'}
      if(a.dataset.a==='zpet'){kdo();bind()}
      if(a.dataset.a==='ok')go()};
  };
  const bind=()=>{el.onkeydown=null;el.onclick=async e=>{
    const b=e.target.closest('[data-u],[data-a]');if(!b)return;
    if(b.dataset.a==='zavrit'){el.remove();return}
    if(b.dataset.u)return heslo(uzivatele.find(x=>x.id===b.dataset.u));
    if(b.dataset.a==='add'){if(nahled)return;
      const v=await dialog({title:'Přidat se',text:'Napiš své jméno a příjmení. Co v programu uvidíš, ti nastaví administrátor.',fields:[{k:'j',label:'Jméno a příjmení',req:true}],ok:'Pokračovat'});
      if(!v)return;const u={id:uid(),jmeno:v.j.trim(),role:'',moduly:['zpravy'],novy:true};uzivatele.push(u);saveUsr();
      zpravy.push({id:uid(),od:u.id,komu:'vsichni',text:`${u.jmeno} se přidal(a) do programu – administrátor mu nastaví, co uvidí.`,ts:Date.now(),precetli:[u.id]});saveMsg();
      heslo(u)}}};
  kdo();bind();
}
function authStart(){if(!prihlasenId())showLogin()}
