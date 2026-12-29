/* Alfaz Sistem — Closing kedai: kira baki bahan, tahu apa perlu ditambah (admin & semua staff).
   Senarai bahan (⚙ Urus bahan) hanya boleh diubah oleh admin & manager.
   Data dalam Firestore:
   bahan/{id}   = {name, unit, min, target, shop, ord}
   closing/{tarikh} = {date, by, at, counts:{idBahan: baki}} */
(function(){
'use strict';
if(!window.firebase||!window.FIREBASE_CONFIG) return;
const $=s=>document.querySelector(s);
const E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

const css=document.createElement('style');
css.textContent=`
.cl-head{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:10px}
.cl-head h2{margin:0}
.cl-bar{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:10px}
.cl-bar input[type=date]{width:auto;flex:1;min-width:150px}
.cl-list{border:1px solid var(--line);border-radius:14px;overflow:hidden;background:var(--card)}
.cl-it{display:grid;grid-template-columns:minmax(0,1fr) 98px 92px;gap:2px 10px;align-items:center;padding:9px 10px 9px 12px;border-top:1px solid var(--line)}
.cl-it:first-child{border-top:0}
.cl-nm{font-weight:600;min-width:0;overflow:hidden;text-overflow:ellipsis}
.cl-sub{grid-column:1;font-size:12px;color:var(--muted)}
.cl-in{display:flex;align-items:center;gap:4px;grid-row:span 2;grid-column:2}
.cl-in input{width:58px;flex:none;padding:8px 6px;text-align:center;font-size:16px;font-variant-numeric:tabular-nums}
.cl-in span{font-size:12px;color:var(--muted);min-width:0;overflow:hidden;text-overflow:ellipsis}
.cl-st{grid-row:span 2;font-size:12px;font-weight:700;padding:4px 9px;border-radius:999px;white-space:nowrap;text-align:center;grid-column:3;justify-self:end}
.cl-st.ok{background:color-mix(in srgb,var(--ok) 15%,transparent);color:var(--ok)}
.cl-st.add{background:color-mix(in srgb,#f59e0b 18%,transparent);color:#b45309}
.cl-st.out{background:color-mix(in srgb,var(--bad) 15%,transparent);color:var(--bad)}
.cl-st.na{color:var(--muted)}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]) .cl-st.add{color:#fbbf24}}
:root[data-theme="dark"] .cl-st.add{color:#fbbf24}
.cl-sum{margin:12px 2px 8px;font-size:14px}
.cl-act{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.cl-act .btn{padding:11px 6px;min-width:0;white-space:normal;line-height:1.2}
.cl-meta{font-size:12px;color:var(--muted);margin-top:8px}
.cl-empty{color:var(--muted);text-align:center;padding:18px;font-size:14px}
.cl-ed{border:1px solid var(--line);border-radius:12px;padding:10px;margin-bottom:8px;background:var(--bg);display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px 8px}
.cl-ed .full{grid-column:1/-1}
.cl-ed label{margin:0 0 2px;font-size:12px}
.cl-ed input{padding:8px 10px}
.cl-ed .row{grid-column:1/-1;display:flex;gap:6px;justify-content:flex-end}
.cl-ed .row .btn{padding:6px 12px}
.cl-upd{border-radius:12px;padding:10px 12px;margin-bottom:10px;font-size:13.5px;background:color-mix(in srgb,#f59e0b 14%,transparent)}
.cl-upd.ok{background:color-mix(in srgb,var(--ok) 13%,transparent)}
.cl-upd .m{color:var(--muted);font-size:13px;margin-top:3px}
.cl-note{font-size:12px;color:var(--muted);margin:-4px 2px 10px}`;
document.head.appendChild(css);

let okCl=false; window.alfazStok={has:d=>closings.has(d),ready:()=>okCl,day:()=>cday(Date.now()),go:()=>{ const b=document.getElementById('closeBoxM'), sg=document.querySelector('button[data-s="closeBoxM"]'); if(window.alfazPortal) window.alfazPortal.go('work','closeBoxM'); else if(sg) sg.click(); if(b) setTimeout(()=>b.scrollIntoView({behavior:'smooth',block:'start'}),50); else { const n=document.querySelector('#nav [data-t="closing"]'); n&&n.click(); } }};
let fs=null, who='', bahan=new Map(), closings=new Map(), unsubB=null, unsubC=null, boxes=new Set(), mode='count', day='', draft={}, dirty=false, okB=false, canEdit=true, canSend=true;
// Hari closing bertukar pukul 9 malam (MYT): closing dari 9 malam hingga sebelum 9 malam esok dikira untuk tarikh mula (closing dibuat selepas 9 malam)
const cday=ms=>new Date((+ms||0)+(8-21)*3600e3).toISOString().slice(0,10);
let autoDay=''; // tarikh 'hari ini' yang dipilih automatik (bukan dipilih sendiri)
const ddmm=d=>d?d.slice(8,10)+'/'+d.slice(5,7):'';
const HARI=['Ahad','Isnin','Selasa','Rabu','Khamis','Jumaat','Sabtu'];
const dayName=d=>HARI[new Date(d+'T00:00').getDay()];
const fmtT=ms=>ms?new Date(ms).toLocaleTimeString('ms-MY',{hour:'2-digit',minute:'2-digit',hour12:false}):'';
const num=v=>v===''||v==null||isNaN(+v)?null:+v;
const bList=()=>[...bahan.values()].sort((a,b)=>(a.ord||0)-(b.ord||0)||String(a.name).localeCompare(b.name,'ms'));
const errTxt=err=>err.code==='permission-denied'?'Tiada kebenaran. Kemas kini peraturan Firebase (firestore.rules).':err.message;
// Status: berapa perlu ditambah supaya cukup sampai sasaran
function status(b,v){
  if(v==null) return {k:'na',t:'–',need:0};
  const min=+b.min||0, tg=Math.max(+b.target||0,min);
  if(v<=0) return {k:'out',t:tg?`⛔ Habis · ${tg}`:'⛔ Habis',need:tg};
  if(v<min) return {k:'add',t:`⚠ Tambah ${+(tg-v).toFixed(2)}`,need:+(tg-v).toFixed(2)};
  return {k:'ok',t:'✓ Cukup',need:0};
}
// Stok tidak kosong setiap hari: baki dibawa dari kiraan terakhir sebelum tarikh ini, staff kemaskini yang berubah sahaja
const prevRec=()=>{ let best=null; closings.forEach((v,k)=>{ if(k<day&&(!best||k>best.date)) best={...v,date:k}; }); return best; };
const baseCounts=()=>{ const sv=closings.get(day), pv=prevRec(); return {...(pv?.counts||{}),...(sv?.counts||{})}; };
const curCounts=()=>({...baseCounts(),...draft});
const whenTxt=r=>{ if(!r||!r.at) return ''; const x=new Date(r.at); return `${HARI[x.getDay()]} ${String(x.getDate()).padStart(2,'0')}/${String(x.getMonth()+1).padStart(2,'0')}, ${fmtT(r.at)}`; };

function countHTML(){
  const L=bList(), c=curCounts(), saved=closings.get(day);
  if(!L.length) return `<div class="cl-empty">Belum ada bahan untuk stok harian.<br>${canEdit?'<button type="button" class="btn pri" data-mode="edit" style="margin-top:10px">+ Tambah bahan</button>':'Admin / manager perlu tambah senarai bahan dahulu.'}</div>`;
  const rows=L.map(b=>{ const v=num(c[b.id]), s=status(b,v);
    return `<div class="cl-it"><div class="cl-nm">${E(b.name)}</div>
      <div class="cl-in"><input type="number" inputmode="decimal" min="0" step="any" data-cnt="${b.id}" value="${v==null?'':v}" aria-label="Baki ${E(b.name)}"><span>${E(b.unit||'')}</span></div>
      <div class="cl-st ${s.k}" data-st="${b.id}">${E(s.t)}</div>
      <div class="cl-sub">min ${+b.min||0}${b.target?` · sasaran ${+b.target}`:''}${b.shop?` · ${E(b.shop)}`:''}</div></div>`; }).join('');
  const pv=!saved&&prevRec(), last=saved||pv;
  const upd=last?`<div class="cl-upd ${saved?'ok':''}"><div><b>${saved?'✔ Dikemaskini':'Kemaskini terakhir'}:</b> ${E(whenTxt(last))}${last.by?' · '+E(last.by):''}</div>
      ${saved?'':`<div class="m">⏰ Semasa tutup kedai: semak baki di bawah (dibawa dari ${E(dayName(last.date))} ${ddmm(last.date)}), ubah yang berubah — <b>disimpan automatik</b>.</div>`}</div>`
    :'<div class="cl-upd"><div class="m">Belum ada kiraan stok. Isi baki setiap bahan semasa tutup kedai.</div></div>';
  return `${upd}<div class="cl-list">${rows}</div><div class="cl-sum" data-sum="1">${sumHTML()}</div>
    <div class="cl-meta" data-meta="1">${metaHTML()}</div>`;
}
function metaHTML(){ const saved=closings.get(day);
  if(saveErr) return `<b style="color:var(--bad)">⚠ Gagal simpan: ${E(saveErr)}</b> · <button type="button" class="btn sm" data-save="1">Cuba lagi</button>`;
  if(saving||dirty) return '⏳ Menyimpan…';
  return saved?`✔ Disimpan automatik · ${E(saved.by||'')} · ${E(whenTxt(saved))}`:'Isi baki — disimpan automatik.'; }
function sumHTML(){
  const L=bList(), c=curCounts(); let n=0, out=0, blank=0;
  L.forEach(b=>{ const v=num(c[b.id]); if(v==null){ blank++; return; } const s=status(b,v); if(s.k!=='ok'){ n++; if(s.k==='out') out++; } });
  return (n?`<b>${n} bahan perlu ditambah</b>${out?` (${out} habis)`:''}`:(blank===L.length?'Isi baki setiap bahan.':'<b>✓ Semua bahan cukup</b>'))+(blank&&blank<L.length?` · ${blank} belum diisi`:'');
}
const UNITS=['kg','g','pek','bekas','botol','tin','beg','kotak','tray','liter','biji','papan','tong','ikat','unit'];
// Unit: pilih dari senarai (boleh tukar bila-bila, cth. kg → pek, botol → bekas) atau taip sendiri
const unitOpts=cur=>{ const L=[...UNITS]; if(cur&&!L.includes(cur)) L.unshift(cur);
  return `<option value="">– pilih –</option>${L.map(u=>`<option value="${E(u)}" ${u===cur?'selected':''}>${E(u)}</option>`).join('')}<option value="__lain">Lain-lain…</option>`; };
function editHTML(){
  const L=bList(), shops=[...new Set([...(window.alfazShops?window.alfazShops():[]),...L.map(b=>b.shop).filter(Boolean)])].sort();
  const row=(b,i)=>`<form class="cl-ed" data-bf="${b?b.id:'new'}">
    <div class="full"><label>Nama bahan</label><input name="name" required maxlength="60" value="${E(b?.name||'')}" placeholder="cth: Sos cili"></div>
    <div><label>Unit</label><select name="unit" data-unit="1">${unitOpts(b?.unit)}</select></div>
    <div><label>Minimum</label><input name="min" type="number" inputmode="decimal" min="0" step="any" value="${b?.min??''}" placeholder="0"></div>
    <div><label>Sasaran</label><input name="target" type="number" inputmode="decimal" min="0" step="any" value="${b?.target??''}" placeholder="0"></div>
    <div class="full"><label>Kedai (untuk Perlu beli)</label><input name="shop" maxlength="40" list="clShops" value="${E(b?.shop||'')}" placeholder="cth: KY"></div>
    <div class="row">${b?`<button type="button" class="btn" data-bup="${b.id}" ${i===0?'disabled':''} aria-label="Naik">⬆</button><button type="button" class="btn bad" data-bdel="${b.id}">Padam</button>`:''}<button class="btn pri">${b?'Simpan':'+ Tambah'}</button></div></form>`;
  return `<div class="cl-note">Minimum: kurang dari ini perlu ditambah. Sasaran: jumlah yang patut ada (sistem kira berapa perlu dibeli).</div>
    ${row(null,-1)}${L.map(row).join('')}
    <datalist id="clShops">${shops.map(s=>`<option value="${E(s)}">`).join('')}</datalist>
    <button type="button" class="btn" data-mode="count" style="width:100%;margin-top:4px">✓ Siap — kembali ke stok harian</button>`;
}
function boxHTML(){
  return `<div class="cl-head"><h2>📦 Stok harian</h2>${mode==='count'&&bahan.size&&canEdit?'<button type="button" class="btn sm" data-mode="edit">⚙ Urus bahan</button>':''}</div>
    ${mode==='count'?`<div class="cl-bar"><input type="date" data-day="1" value="${day}" max="${cday(Date.now())}" aria-label="Tarikh stok"><span class="muted" style="font-size:14px">${dayName(day)}</span></div>`:''}
    <div class="cl-body">${!okB?'<div class="cl-empty">Memuatkan…</div>':mode==='edit'?editHTML():countHTML()}</div>`;
}
// Lukis semula tanpa memadam nombor yang sedang ditaip
function renderAll(full){
  boxes.forEach(b=>{
    const a=document.activeElement, focus=a&&b.contains(a)&&a.dataset.cnt;
    if(!full&&mode==='edit'&&b.querySelector('.cl-ed input:focus')) return; // sedang isi borang bahan
    b.innerHTML=boxHTML();
    if(focus){ const i=b.querySelector(`[data-cnt="${focus}"]`); if(i){ i.focus(); const v=i.value; i.value=''; i.value=v; } }
  });
}
function refreshRow(b,id){
  const x=bahan.get(id); if(!x) return;
  const s=status(x,num(curCounts()[id])), st=b.querySelector(`[data-st="${id}"]`);
  if(st){ st.className='cl-st '+s.k; st.textContent=s.t; }
  const sm=b.querySelector('[data-sum]'); if(sm) sm.innerHTML=sumHTML();
  const mt=b.querySelector('[data-meta]'); if(mt) mt.innerHTML=metaHTML();
}
async function saveClosing(){
  const counts={}; Object.entries(curCounts()).forEach(([k,v])=>{ const n=num(v); if(n!=null&&bahan.has(k)) counts[k]=n; });
  if(!Object.keys(counts).length){ alert('Isi baki sekurang-kurangnya satu bahan.'); return false; }
  if(autoDay&&day===autoDay&&cday(Date.now())!==day){ day=autoDay=cday(Date.now()); } // borang dibuka sebelum 9 malam, disimpan selepasnya
  const snap={...draft};
  await fs.doc('closing/'+day).set({date:day,by:who,at:Date.now(),counts});
  Object.keys(snap).forEach(k=>{ if(draft[k]===snap[k]) delete draft[k]; }); dirty=Object.keys(draft).length>0; return true;
}
// Simpan automatik: 1.2 saat selepas berhenti menaip, atau terus bila keluar dari kotak / tutup app
let saveT=0, saving=false, saveErr='', again=false;
const metaAll=()=>boxes.forEach(b=>{ const mt=b.querySelector('[data-meta]'); if(mt) mt.innerHTML=metaHTML(); });
function autoSave(now){ clearTimeout(saveT); if(!dirty) return; if(now) flush(); else saveT=setTimeout(flush,1200); }
async function flush(){
  clearTimeout(saveT); if(!dirty||!fs) return; if(saving){ again=true; return; }
  const counts=Object.entries(curCounts()).filter(([k,v])=>num(v)!=null&&bahan.has(k));
  if(!counts.length){ dirty=false; draft={}; metaAll(); return; }
  saving=true; saveErr=''; metaAll();
  try{ await saveClosing(); }catch(err){ saveErr=errTxt(err); }
  saving=false; metaAll(); if(again){ again=false; if(dirty) flush(); }
}
document.addEventListener('visibilitychange',()=>{ if(document.visibilityState==='hidden') autoSave(true); });
window.addEventListener('pagehide',()=>autoSave(true));
// Masukkan bahan yang kurang ke Senarai barang (Perlu dibeli), guna barang sedia ada jika nama & kedai sama
async function sendToShop(){
  const c=curCounts(), L=bList().map(b=>({b,s:status(b,num(c[b.id]))})).filter(x=>x.s.k==='add'||x.s.k==='out');
  if(!L.length){ alert('Tiada bahan perlu ditambah.'); return; }
  if(!confirm(`Masukkan ${L.length} bahan ke Perlu beli?\n\n`+L.map(x=>`• ${x.b.name}${x.s.need?' '+x.s.need+' '+(x.b.unit||''):''}`).join('\n'))) return;
  const snap=await fs.collection('shop').get(), ex=snap.docs.map(d=>({id:d.id,...d.data()})), now=Date.now(), b=fs.batch();
  const low=s=>String(s||'').trim().toLowerCase();
  L.forEach(({b:x,s},i)=>{
    const qty=s.need||0, unit=x.unit||'', f=ex.find(y=>!y.daily&&low(y.name)===low(x.name)&&low(y.shop)===low(x.shop));
    const p={need:true,needBy:who,needAt:now+i,done:false,doneBy:'',doneAt:0,qty,unit};
    if(f) b.update(fs.doc('shop/'+f.id),p);
    else b.set(fs.collection('shop').doc(),{name:x.name,shop:x.shop||'',note:'',urgent:false,daily:false,by:who,at:now+i,...p});
  });
  await b.commit();
  alert(`${L.length} bahan dimasukkan ke Perlu beli.`);
}
function attach(box){
  boxes.add(box); box.innerHTML=boxHTML();
  box.addEventListener('input',e=>{
    const id=e.target.dataset.cnt; if(!id) return;
    draft[id]=e.target.value; dirty=true; refreshRow(box,id); autoSave();
  });
  box.addEventListener('focusout',e=>{ if(e.target.dataset&&e.target.dataset.cnt) autoSave(true); });
  box.addEventListener('change',e=>{
    if(!e.target.dataset.day) return;
    const v=e.target.value||cday(Date.now());
    if(dirty||saving){ e.target.value=day; autoSave(true); alert('Sedang menyimpan baki — cuba tukar tarikh sekali lagi.'); return; }
    day=v; autoDay=v===cday(Date.now())?v:''; draft={}; dirty=false; renderAll(true);
  });
  box.addEventListener('change',e=>{
    const sel=e.target; if(!sel.dataset.unit||sel.value!=='__lain') return;
    const v=(prompt('Unit baru (cth: bekas, tray, pek kecil):')||'').trim().slice(0,20);
    if(!v){ sel.value=''; return; }
    const o=document.createElement('option'); o.value=v; o.textContent=v; sel.insertBefore(o,sel.options[1]); sel.value=v;
  });
  box.addEventListener('keydown',e=>{ // Enter: terus ke bahan seterusnya
    if(e.key!=='Enter'||!e.target.dataset.cnt) return; e.preventDefault();
    const all=[...box.querySelectorAll('[data-cnt]')], i=all.indexOf(e.target); if(all[i+1]) all[i+1].focus(); else e.target.blur();
  });
  box.addEventListener('click',async e=>{
    const t=e.target.closest('button'); if(!t) return;
    if(t.dataset.mode){ if(t.dataset.mode==='edit'&&!canEdit) return; mode=t.dataset.mode; renderAll(true); if(mode==='edit') box.querySelector('[data-bf="new"] input')?.focus(); return; }
    try{
      if(t.dataset.save){ dirty=true; await flush(); return; }
      if(t.dataset.send){ t.disabled=true; if(dirty) await flush(); await sendToShop(); renderAll(true); return; }
      if(t.dataset.bdel){ const x=bahan.get(t.dataset.bdel); if(x&&confirm(`Padam bahan "${x.name}" dari stok harian?`)) await fs.doc('bahan/'+x.id).delete(); return; }
      if(t.dataset.bup){ const L=bList(), i=L.findIndex(x=>x.id===t.dataset.bup); if(i<1) return; [L[i-1],L[i]]=[L[i],L[i-1]];
        const b=fs.batch(); L.forEach((x,n)=>{ if(x.ord!==n+1) b.update(fs.doc('bahan/'+x.id),{ord:n+1}); }); await b.commit(); return; }
    }catch(err){ t.disabled=false; alert('Gagal: '+errTxt(err)); }
  });
  box.addEventListener('submit',async e=>{
    const f=e.target; if(!f.dataset.bf) return; e.preventDefault();
    const g=n=>f.elements[n].value.trim(), name=g('name'); if(!name) return;
    const id=f.dataset.bf, dup=bList().find(x=>x.id!==id&&x.name.toLowerCase()===name.toLowerCase());
    if(dup){ alert(`Bahan "${dup.name}" sudah ada.`); return; }
    const data={name,unit:g('unit'),min:num(g('min'))||0,target:num(g('target'))||0,shop:g('shop')};
    const btn=f.querySelector('.pri'); btn.disabled=true;
    try{
      if(id==='new'){ await fs.collection('bahan').add({...data,ord:bList().reduce((m,x)=>Math.max(m,+x.ord||0),0)+1}); f.reset(); f.elements.name.focus(); btn.disabled=false; }
      else { await fs.doc('bahan/'+id).update(data); btn.textContent='✓ Disimpan'; setTimeout(()=>{ btn.disabled=false; btn.textContent='Simpan'; },1200); }
    }catch(err){ btn.disabled=false; alert('Gagal simpan: '+errTxt(err)); }
  });
}
function start(name){
  who=name; fs=fs||firebase.firestore(); if(!day) day=autoDay=cday(Date.now());
  if(unsubB) return;
  const fail=err=>boxes.forEach(b=>{ const el=b.querySelector('.cl-body'); if(el) el.innerHTML=`<div class="err">Tidak dapat membaca stok harian: ${E(errTxt(err))}</div>`; });
  unsubB=fs.collection('bahan').onSnapshot(s=>{ s.docChanges().forEach(c=>c.type==='removed'?bahan.delete(c.doc.id):bahan.set(c.doc.id,{id:c.doc.id,...c.doc.data()})); okB=true; renderAll(); },fail);
  unsubC=fs.collection('closing').orderBy('date','desc').limit(60).onSnapshot(s=>{ s.docChanges().forEach(c=>c.type==='removed'?closings.delete(c.doc.id):closings.set(c.doc.id,c.doc.data())); okCl=true; renderAll(); window.dispatchEvent(new Event('alfaz:stok')); },fail);
}
// Tukar ke hari closing baru secara automatik pukul 9 malam (jika tiada perubahan belum disimpan)
setInterval(()=>{ const c=cday(Date.now()); if(autoDay&&day===autoDay&&c!==day&&!dirty){ day=autoDay=c; renderAll(true); } },30000);
function stop(){ if(unsubB){ unsubB(); unsubB=null; } if(unsubC){ unsubC(); unsubC=null; } bahan.clear(); closings.clear(); okB=false; }

/* Admin: tab Closing */
let ownerReady=false;
window.addEventListener('alfaz:owner',()=>{
  if(ownerReady) return; ownerReady=true;
  const nav=$('#nav'); if(nav&&!nav.querySelector('[data-t="closing"]')){ const b=document.createElement('button'); b.dataset.t='closing'; b.textContent='Stok harian'; nav.querySelector('[data-t="set"]').before(b); }
  const sec=document.createElement('section'); sec.id='t-closing'; sec.className='hide'; sec.innerHTML='<div class="card" id="closeBoxO"></div>';
  $('main').appendChild(sec); attach($('#closeBoxO'));
  start('Admin');
  if(location.hash==='#closing'){ const b=$('#nav [data-t="closing"]'); b&&b.click(); }
});
/* Staff (termasuk manager): kad dalam portal staff (selepas senarai barang). Hanya manager boleh urus bahan. */
window.addEventListener('alfaz:staff',e=>{
  const me=e.detail||{}, old=$('#closeBoxM'), ce=!!me.manager;
  if(me.close===false){ if(old){ boxes.delete(old); old.remove(); stop(); } $('#mgrNav [data-j=closeBoxM]')?.remove(); return; } // admin tutup akses
  const cs=me.shop!==false; if(cs!==canSend){ canSend=cs; if(old) renderAll(true); }
  if(ce!==canEdit){ canEdit=ce; if(!ce&&mode==='edit') mode='count'; if(old) renderAll(true); }
  if(old&&document.body.contains(old)) return;
  const host=$('#shopBoxM')||document.querySelector('#gate .card'); if(!host) return;
  const c=document.createElement('div'); c.className='card'; c.id='closeBoxM';
  setTimeout(()=>{ (($('#shopBoxM'))||host).after(c); attach(c); start(me.name||'Staff'); mgrNav(host); });
});
// Butang lompat di atas portal staff: terus ke Senarai barang / Closing tanpa scroll panjang
function mgrNav(host){
  let n=$('#mgrNav'); if(n&&document.body.contains(n)) return;
  n=document.createElement('div'); n.id='mgrNav'; n.className='card';
  n.style.cssText='display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:10px';
  n.innerHTML=($('#shopBoxM')?'<button type="button" class="btn" data-j="shopBoxM" style="padding:10px 4px;min-width:0">🛒 Perlu beli</button>':'')+'<button type="button" class="btn" data-j="closeBoxM" style="padding:10px 4px;min-width:0">📦 Stok harian</button>';
  n.onclick=e=>{ const b=e.target.closest('[data-j]'); const t=b&&document.getElementById(b.dataset.j); if(t) t.scrollIntoView({behavior:'smooth',block:'start'}); };
  const sb=$('#shopBoxM'); sb?sb.before(n):($('#closeBoxM')||host).before(n);
}
})();
