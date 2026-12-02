/* Alfaz Sistem — Senarai barang perlu dibeli (admin & manager sahaja).
   Data dalam Firestore: shop/{id} = {name, qty, unit, note, urgent, done, by, at, doneBy, doneAt} */
(function(){
'use strict';
if(!window.firebase||!window.FIREBASE_CONFIG) return;
const $=s=>document.querySelector(s);
const E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

const css=document.createElement('style');
css.textContent=`
.sh-head{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:10px}
.sh-head h2{margin:0}
.sh-sec{font-size:12px;font-weight:700;letter-spacing:.04em;color:var(--muted);margin:14px 2px 6px;display:flex;justify-content:space-between;align-items:center}
.sh-list{border:1px solid var(--line);border-radius:12px;overflow:hidden;background:var(--card)}
.sh-it{display:grid;grid-template-columns:auto 1fr auto;gap:2px 10px;align-items:center;padding:10px 12px;border-top:1px solid var(--line)}
.sh-it:first-child{border-top:0}
.sh-ck{width:30px;height:30px;border-radius:8px;border:2px solid var(--line);background:none;display:flex;align-items:center;justify-content:center;font-size:18px;color:#fff;cursor:pointer;grid-row:span 2}
.sh-it.done .sh-ck{background:var(--ok);border-color:var(--ok)}
.sh-it.done .sh-nm{text-decoration:line-through;color:var(--muted)}
.sh-nm{font-weight:600;min-width:0;overflow:hidden;text-overflow:ellipsis}
.sh-q{font-weight:600;color:var(--pri);white-space:nowrap;font-variant-numeric:tabular-nums}
.sh-sub{grid-column:2/4;font-size:12px;color:var(--muted);display:flex;flex-wrap:wrap;gap:2px 8px;align-items:center}
.sh-sub .tag{font-size:11px;padding:1px 7px}
.sh-tools{grid-column:3;grid-row:1/3;display:flex;gap:2px}
.sh-tools button{border:0;background:none;color:var(--muted);font-size:16px;padding:6px;cursor:pointer;border-radius:8px}
.sh-tools button:hover{background:var(--bg)}
.sh-form{display:grid;grid-template-columns:2fr 1fr 1fr;gap:8px;margin-bottom:10px;padding:12px;border:1px solid var(--line);border-radius:12px;background:var(--bg)}
.sh-form .full{grid-column:1/-1}
.sh-form label{margin-bottom:2px}
.sh-form .row{grid-column:1/-1}
@media (max-width:560px){.sh-form{grid-template-columns:1fr 1fr}.sh-form .nm{grid-column:1/-1}}
.sh-empty{color:var(--muted);text-align:center;padding:18px;font-size:14px}`;
document.head.appendChild(css);

const UNITS=['unit','kg','g','liter','botol','tin','beg','kotak','pek','tong','ikat','biji','dozen','papan'];
let fs=null, items=new Map(), unsub=null, who='', boxes=new Set(), editing=null, showForm=false, showAllDone=false;
const fmtT=ms=>{ if(!ms) return ''; const d=new Date(ms), n=new Date(); const same=d.toDateString()===n.toDateString();
  return same?d.toLocaleTimeString('ms-MY',{hour:'2-digit',minute:'2-digit',hour12:false}):String(d.getDate()).padStart(2,'0')+'/'+String(d.getMonth()+1).padStart(2,'0'); };
const qtyTxt=x=>(x.qty?(+x.qty)+' ':'')+(x.unit&&x.unit!=='unit'?x.unit:(x.qty?'unit':''));

function start(name){
  who=name; fs=fs||firebase.firestore();
  if(unsub) return;
  unsub=fs.collection('shop').onSnapshot(s=>{
    s.docChanges().forEach(c=>c.type==='removed'?items.delete(c.doc.id):items.set(c.doc.id,{id:c.doc.id,...c.doc.data()}));
    renderAll();
  },e=>{ boxes.forEach(b=>{const el=b.querySelector('.sh-body'); if(el) el.innerHTML=`<div class="err">Tidak dapat membaca senarai barang: ${E(e.code==='permission-denied'?'Tiada kebenaran — kemas kini peraturan Firebase (firestore.rules).':e.message)}</div>`;}); });
}
function stop(){ if(unsub){ unsub(); unsub=null; } items.clear(); }

function listHTML(){
  const all=[...items.values()];
  const todo=all.filter(x=>!x.done).sort((a,b)=>(b.urgent?1:0)-(a.urgent?1:0)||(b.at||0)-(a.at||0));
  const done=all.filter(x=>x.done).sort((a,b)=>(b.doneAt||0)-(a.doneAt||0));
  const doneShown=showAllDone?done:done.slice(0,10);
  const it=x=>`<div class="sh-it ${x.done?'done':''}">
      <button type="button" class="sh-ck" data-tg="${x.id}" aria-label="${x.done?'Tandakan belum dibeli':'Tandakan dah dibeli'}">${x.done?'✓':''}</button>
      <div class="sh-nm">${E(x.name)}</div>
      <div class="sh-tools"><span class="sh-q">${E(qtyTxt(x))}</span>${x.done?'':`<button type="button" data-ed="${x.id}" aria-label="Edit">✎</button>`}<button type="button" data-rm="${x.id}" aria-label="Padam">✕</button></div>
      <div class="sh-sub">${x.urgent&&!x.done?'<span class="tag bad">⚡ Segera</span>':''}${x.note?`<span>“${E(x.note)}”</span>`:''}<span>${x.done?'dibeli '+E(x.doneBy||'')+' '+fmtT(x.doneAt):'· '+E(x.by||'')+', '+fmtT(x.at)}</span></div></div>`;
  return `<div class="sh-sec"><span>PERLU DIBELI (${todo.length})</span></div>
    ${todo.length?`<div class="sh-list">${todo.map(it).join('')}</div>`:'<div class="sh-empty">Tiada barang perlu dibeli. 👍</div>'}
    ${done.length?`<div class="sh-sec"><span>DAH DIBELI (${done.length})</span><button type="button" class="btn sm" data-clear="1">Kosongkan</button></div><div class="sh-list">${doneShown.map(it).join('')}</div>
      ${done.length>10?`<button type="button" class="btn sm" data-more="1" style="margin-top:8px">${showAllDone?'Tunjuk 10 terkini':'Lihat semua ('+done.length+')'}</button>`:''}`:''}`;
}
function formHTML(){
  const x=editing?items.get(editing):null;
  return `<form class="sh-form" data-form="1">
    <div class="nm"><label>Nama barang</label><input name="name" required maxlength="80" value="${E(x?.name||'')}" placeholder="cth: Ayam"></div>
    <div><label>Kuantiti</label><input name="qty" type="number" min="0" step="any" inputmode="decimal" value="${E(x?.qty??'')}"></div>
    <div><label>Unit</label><input name="unit" list="shUnits" maxlength="20" value="${E(x?.unit||'')}" placeholder="kg / beg / botol"></div>
    <div class="full"><label>Catatan</label><input name="note" maxlength="120" value="${E(x?.note||'')}" placeholder="cth: jenama, kedai"></div>
    <label class="full" style="display:flex;align-items:center;gap:8px;margin:0;color:var(--text)"><input type="checkbox" name="urgent" style="width:auto" ${x?.urgent?'checked':''}> ⚡ Segera</label>
    <div class="row"><button class="btn pri">${x?'Simpan':'Tambah'}</button><button type="button" class="btn" data-cancel="1">Batal</button></div>
  </form><datalist id="shUnits">${UNITS.map(u=>`<option value="${u}">`).join('')}</datalist>`;
}
function boxHTML(){
  const n=[...items.values()].filter(x=>!x.done).length;
  return `<div class="sh-head"><h2>🛒 Senarai barang${n?` <span class="tag warn">${n}</span>`:''}</h2>${showForm?'':'<button type="button" class="btn pri" data-add="1">+ Tambah barang</button>'}</div>
    ${showForm?formHTML():''}<div class="sh-body">${listHTML()}</div>`;
}
function renderAll(){
  boxes.forEach(b=>{ const keep=b.querySelector('[data-form]'); if(keep&&b.contains(document.activeElement)){ const body=b.querySelector('.sh-body'); if(body) body.innerHTML=listHTML(); } else b.innerHTML=boxHTML(); });
  dashCard();
}
function attach(box){
  boxes.add(box); box.innerHTML=boxHTML();
  box.addEventListener('click',async e=>{
    const t=e.target.closest('button'); if(!t) return;
    if(t.dataset.add){ showForm=true; editing=null; box.innerHTML=boxHTML(); box.querySelector('input[name=name]').focus(); return; }
    if(t.dataset.cancel){ showForm=false; editing=null; renderAll(); return; }
    if(t.dataset.ed){ showForm=true; editing=t.dataset.ed; box.innerHTML=boxHTML(); box.querySelector('input[name=name]').focus(); return; }
    if(t.dataset.more){ showAllDone=!showAllDone; renderAll(); return; }
    try{
      if(t.dataset.tg){ const x=items.get(t.dataset.tg); if(!x) return;
        await fs.doc('shop/'+x.id).update(x.done?{done:false,doneBy:'',doneAt:0}:{done:true,doneBy:who,doneAt:Date.now()}); }
      if(t.dataset.rm){ const x=items.get(t.dataset.rm); if(x&&confirm(`Padam "${x.name}" dari senarai?`)) await fs.doc('shop/'+x.id).delete(); }
      if(t.dataset.clear){ const d=[...items.values()].filter(x=>x.done); if(d.length&&confirm(`Buang ${d.length} barang yang dah dibeli dari senarai?`)){ const b=fs.batch(); d.forEach(x=>b.delete(fs.doc('shop/'+x.id))); await b.commit(); } }
    }catch(err){ alert('Gagal: '+(err.code==='permission-denied'?'Tiada kebenaran. Kemas kini peraturan Firebase.':err.message)); }
  });
  box.addEventListener('submit',async e=>{
    if(!e.target.dataset.form) return; e.preventDefault();
    const f=Object.fromEntries(new FormData(e.target)), name=f.name.trim();
    if(!name) return;
    const data={name,qty:f.qty===''?0:+f.qty,unit:(f.unit||'').trim(),note:(f.note||'').trim(),urgent:!!f.urgent};
    const btn=e.target.querySelector('.pri'); btn.disabled=true;
    try{
      if(editing) await fs.doc('shop/'+editing).update(data);
      else await fs.collection('shop').add({...data,done:false,by:who,at:Date.now(),doneBy:'',doneAt:0});
      showForm=!!0; editing=null; renderAll();
    }catch(err){ btn.disabled=false; alert('Gagal simpan: '+(err.code==='permission-denied'?'Tiada kebenaran. Kemas kini peraturan Firebase.':err.message)); }
  });
}

/* Admin: tab Barang + kad di Utama */
let ownerReady=false;
function dashCard(){
  if(!ownerReady) return;
  let c=$('#shopDash'); const todo=[...items.values()].filter(x=>!x.done), urg=todo.filter(x=>x.urgent).length;
  if(!todo.length){ if(c) c.remove(); return; }
  if(!c){ c=document.createElement('div'); c.id='shopDash'; c.className='card'; c.style.cursor='pointer';
    c.onclick=()=>{ const b=document.querySelector('#nav button[data-t="shop"]'); if(b){ b.click(); window.scrollTo(0,0); } };
    const st=$('#dashStats'); st&&st.after(c); }
  c.innerHTML=`<div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><div><b>🛒 ${todo.length} barang perlu dibeli</b>${urg?` <span class="tag bad">⚡ ${urg} segera</span>`:''}
    <div class="muted" style="font-size:13px;margin-top:2px">${E(todo.slice(0,4).map(x=>x.name).join(', '))}${todo.length>4?'…':''}</div></div><span class="muted" style="font-size:20px">›</span></div>`;
}
window.addEventListener('alfaz:owner',()=>{
  if(ownerReady) return; ownerReady=true;
  const nav=$('#nav'); if(nav&&!nav.querySelector('[data-t="shop"]')){ const b=document.createElement('button'); b.dataset.t='shop'; b.textContent='Barang'; nav.querySelector('[data-t="set"]').before(b); }
  const sec=document.createElement('section'); sec.id='t-shop'; sec.className='hide'; sec.innerHTML='<div class="card" id="shopBoxO"></div>';
  $('main').appendChild(sec); attach($('#shopBoxO'));
  start('Admin');
  // buka terus jika pautan #shop
  if(location.hash==='#shop'){ const b=$('#nav [data-t="shop"]'); b&&b.click(); }
});

/* Manager: kad dalam portal staff */
window.addEventListener('alfaz:staff',e=>{
  const me=e.detail||{}, old=$('#shopBoxM');
  if(!me.manager){ if(old){ boxes.delete(old); old.remove(); stop(); } return; }
  if(old&&document.body.contains(old)) return;
  const host=document.querySelector('#gate .card'); if(!host) return;
  const c=document.createElement('div'); c.className='card'; c.id='shopBoxM'; host.after(c);
  attach(c); start(me.name||'Manager');
});
})();
