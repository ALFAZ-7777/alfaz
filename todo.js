/* Alfaz Sistem — TO DO LIST (admin sahaja).
   Disimpan dalam db.settings.todos = [{id, t, due, at}] (ikut data admin, state/main).
   Popup di tengah skrin sekali setiap kali app admin dibuka jika ada tugasan. */
(function(){
'use strict';
const $=s=>document.querySelector(s);
const E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const td=()=>typeof today==='function'?today():new Date(Date.now()+8*36e5).toISOString().slice(0,10);
const HR=['Ahad','Isnin','Selasa','Rabu','Khamis','Jumaat','Sabtu'];
const dmy=d=>d?HR[new Date(d+'T00:00').getDay()]+', '+d.slice(8,10)+'/'+d.slice(5,7)+'/'+d.slice(0,4):'';
const fs=null;
const local=()=>{ if(typeof db==='undefined'||!db.settings) return []; if(!Array.isArray(db.settings.todos)) db.settings.todos=[]; return db.settings.todos; };
const all=()=>local();
const list=()=>local().filter(x=>!x.done);   // belum siap
// tugasan selesai disimpan 14 hari, kemudian dibuang
function prune(){ const L=local(), lim=Date.now()-14*864e5, n=L.length; for(let i=L.length-1;i>=0;i--) if(L[i].done&&(L[i].doneAt||0)<lim) L.splice(i,1); if(L.length!==n) save(); }
function setDone(id,v){ const x=local().find(b=>b.id===id); if(!x) return; if(v){ x.done=true; x.doneAt=Date.now(); } else { delete x.done; delete x.doneAt; } save(); }
function add(r){ local().push({id:(typeof uid==='function'?uid():Date.now().toString(36)),...r,at:Date.now()}); save(); }
function del(id){ const L=local(), i=L.findIndex(b=>b.id===id); if(i>=0){ L.splice(i,1); save(); } }

const css=document.createElement('style');
css.textContent=`
#tdPop{position:fixed;inset:0;z-index:90;background:rgba(0,0,0,.5);display:grid;place-items:center;padding:16px}
#tdPop[hidden]{display:none}
#tdPop .in{background:var(--card);color:var(--text);width:100%;max-width:420px;max-height:86vh;overflow:auto;border-radius:22px;padding:16px 16px 14px;box-shadow:0 10px 40px rgba(0,0,0,.3);overscroll-behavior:contain}
#tdPop .grab{display:none}
#tdPop .td-h{display:flex;align-items:center;gap:10px;margin:4px 0 10px}
#tdPop .td-h b{font-size:19px;flex:1}
#tdPop .td-x{width:36px;height:36px;border-radius:50%;border:0;background:var(--bg);color:var(--text);font-size:17px;cursor:pointer}
#tdPop .td-tot{display:flex;justify-content:space-between;align-items:baseline;background:var(--bad-soft,var(--warn-soft));border-radius:14px;padding:10px 14px;margin-bottom:6px}
#tdPop .td-tot span{color:var(--muted);font-size:13px}#tdPop .td-tot b{font-size:17px;color:var(--bad)}
#tdPop .td-r{display:flex;align-items:center;gap:10px;padding:11px 0;border-top:1px solid var(--line)}
#tdPop .td-r:first-of-type{border-top:0}
#tdPop .td-tx{flex:1;min-width:0}#tdPop .td-tx b{display:block}#tdPop .td-tx small{display:block;color:var(--muted);font-size:12.5px}
#tdPop .td-tx em{font-style:normal;font-weight:700;color:var(--text)}
#tdPop .td-r.late .td-tx small span{color:var(--bad);font-weight:700}
#tdPop .td-r.now .td-tx small span{color:var(--warn);font-weight:700}
#tdPop .td-ck{width:28px;height:28px;border-radius:50%;border:2px solid var(--muted);background:none;flex:none;cursor:pointer;position:relative}
#tdPop .td-ck.on{background:var(--ok);border-color:var(--ok)}#tdPop .td-ck.on:after{content:"✓";color:#fff;font-weight:800;position:absolute;inset:0;display:grid;place-items:center}
#tdPop .td-r.done .td-tx b{text-decoration:line-through;color:var(--muted)}
#tdPop .td-del{border:0;background:none;color:var(--muted);font-size:15px;cursor:pointer;padding:4px}
#tdPop .td-dh{font-size:12px;font-weight:700;color:var(--muted);margin:14px 2px 2px;letter-spacing:.3px}
#tdPop .td-r.done{opacity:.7}
#tdPop .td-none{color:var(--ok);padding:14px 2px;text-align:center}
#tdPop .td-f{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px;background:var(--bg);border-radius:16px;padding:12px}
#tdPop .td-f>div:first-child{grid-column:1/-1}
#tdPop .td-f label{font-size:12.5px;color:var(--muted)}
#tdPop .td-btns{display:flex;gap:8px;margin-top:12px}#tdPop .td-btns .btn{flex:1;padding:12px;font-weight:700}
`;
document.head.appendChild(css);

let pop=null, adding=false;
function draw(){
  if(!pop) return;
  const T=td(), L=list().slice().sort((a,b)=>(a.due||'9999').localeCompare(b.due||'9999')||(a.at||0)-(b.at||0));
  const late=L.filter(x=>x.due&&x.due<T).length, D=all().filter(x=>x.done).sort((a,b)=>(b.doneAt||0)-(a.doneAt||0));
  const dd=ms=>{ const d=new Date(ms); return HR[d.getDay()]+', '+String(d.getDate()).padStart(2,'0')+'/'+String(d.getMonth()+1).padStart(2,'0'); };
  pop.innerHTML=`<div class="in" role="dialog" aria-label="To do list"><div class="grab"></div>
    <div class="td-h"><span style="font-size:22px">📝</span><b>To do list${L.length?` (${L.length})`:''}</b><button type="button" class="td-x" data-td="close" aria-label="Tutup">✕</button></div>
    ${late?`<div class="td-tot"><span>Lewat tarikh</span><b>${late} tugasan</b></div>`:''}
    ${L.length?L.map(x=>{ const st=!x.due?'':x.due<T?'late':x.due===T?'now':'';
        return `<div class="td-r ${st}"><button type="button" class="td-ck" data-ok="${x.id}" aria-label="Tanda siap"></button><div class="td-tx"><b>${E(x.t)}</b><small>${x.due?`<span>${st==='late'?'Lewat · ':st==='now'?'Hari ini · ':''}${dmy(x.due)}</span>`:''}</small></div>
          <button type="button" class="td-del" data-del="${x.id}" aria-label="Padam">🗑</button></div>`; }).join('')
      :'<div class="td-none">✔ Semua tugasan selesai.</div>'}
    ${D.length?`<div class="td-dh">SELESAI (${D.length})</div>${D.map(x=>`<div class="td-r done"><button type="button" class="td-ck on" data-un="${x.id}" aria-label="Batal siap"></button><div class="td-tx"><b>${E(x.t)}</b><small>Siap ${dd(x.doneAt)} · tekan ✓ untuk batal</small></div>
      <button type="button" class="td-del" data-del="${x.id}" aria-label="Padam">🗑</button></div>`).join('')}`:''}
    ${adding?`<form class="td-f" id="tdF"><div><label>Tugasan</label><input name="t" required maxlength="80" placeholder="cth: Servis peti sejuk"></div>
        <div style="grid-column:1/-1"><label>Tarikh akhir (pilihan)</label><input name="due" type="date"></div>
        <div class="td-btns" style="grid-column:1/-1;margin-top:4px"><button type="button" class="btn" data-td="cancel">Batal</button><button class="btn pri">Simpan</button></div></form>`
      :`<div class="td-btns"><button type="button" class="btn" data-td="close">Tutup</button><button type="button" class="btn pri" data-td="add">+ Tambah</button></div>`}
  </div>`;
  const f=pop.querySelector('#tdF'); if(f){ setTimeout(()=>f.t.focus(),50);
    f.onsubmit=ev=>{ ev.preventDefault(); const v=Object.fromEntries(new FormData(f));
      add({t:v.t.trim(),due:v.due||''}); adding=false; draw(); badge(); }; }
}
function open(){
  prune();
  if(!pop){ pop=document.createElement('div'); pop.id='tdPop'; document.body.appendChild(pop);
    pop.onclick=e=>{ if(e.target===pop) return close();
      const a=e.target.closest('[data-td]'), ok=e.target.closest('[data-ok]'), rmb=e.target.closest('[data-del]'), un=e.target.closest('[data-un]');
      if(un){ setDone(un.dataset.un,false); draw(); badge(); return; }
      if(a){ const k=a.dataset.td; if(k==='close') return close(); if(k==='add'){ adding=true; draw(); } if(k==='cancel'){ adding=false; draw(); } return; }
      const id=(ok||rmb||{}).dataset; if(!id) return;
      const b=all().find(x=>x.id===(id.ok||id.del)); if(!b) return;
      if(ok){ ok.classList.add('on'); ok.closest('.td-r').classList.add('done'); return setTimeout(()=>{ setDone(b.id,true); draw(); badge(); },350); }
      if(rmb&&!confirm(`Padam "${b.t}" dari senarai?`)) return;
      del(b.id); if(!fs){ draw(); badge(); } }; }
  adding=false; draw(); pop.hidden=false;
}
function close(){ if(pop) pop.hidden=true; adding=false; }
// bilangan untuk menu
function badge(){ window.alfazTodoN=list().length; window.dispatchEvent(new CustomEvent('alfaz:todo')); }
window.alfazTodo={open, count:()=>list().length};

let shown=false;
function boot(mode){
  badge();
  if(shown) return; shown=true;
  const k='alfaz.tdSeen.'+mode; let seen=false; try{ seen=sessionStorage.getItem(k)==='1'; sessionStorage.setItem(k,'1'); }catch(_){}
  if(!seen&&list().length){ const go=()=>{ const b=document.getElementById('blPop'); if(b&&!b.hidden) return setTimeout(go,500); open(); }; setTimeout(go,1200); }
}
window.addEventListener('alfaz:owner',()=>setTimeout(()=>boot('admin'),300));
// mod luar talian (tiada Firebase): terus mula selepas halaman dimuat
if(!window.firebase||!window.FIREBASE_CONFIG||!window.FIREBASE_CONFIG.projectId) window.addEventListener('load',()=>setTimeout(()=>boot('admin'),300));
})();
