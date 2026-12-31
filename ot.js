/* Alfaz Sistem — Mohon OT tambahan.
   Staff: mohon OT pada hari bertugas (ada rekod punch) dengan nota kerja; tiada jam.
   Admin (app penuh) & manager (portal): isi jam OT & lulus / tolak. Manager tidak boleh lulus permohonan sendiri.
   Jam diluluskan ditambah ke "OT tambahan" (otAdd) rekod jam hari itu oleh app admin (sekali sahaja, tanda applied).
   Data: koleksi otreq/{id} = {emp, name, date, tid, note, status P|A|R, hrs, remark, decBy, decAt, at, applied} */
(function(){
'use strict';
if(!window.firebase||!window.FIREBASE_CONFIG||!window.FIREBASE_CONFIG.projectId) return;
const $=s=>document.querySelector(s);
const E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const HR=['Ahd','Isn','Sel','Rab','Kha','Jum','Sab'];
const dl=d=>d?HR[new Date(d+'T00:00').getDay()]+' '+d.slice(8,10)+'/'+d.slice(5,7):'';
const ST={P:['Menunggu','warn'],A:['Lulus','ok'],R:['Ditolak','bad']};
const jam=h=>(+h||0).toLocaleString('en-MY',{maximumFractionDigits:2})+' jam';
const errTxt=e=>String(e&&e.code||'').includes('permission-denied')?'tiada kebenaran — pastikan rules Firestore terkini sudah ditampal.':(e&&e.message)||String(e);
let fs=null; const F=()=>fs||(fs=firebase.firestore());
const rmx=n=>'RM '+(+n||0).toFixed(2);

const css=document.createElement('style');
css.textContent=`
.ot-chips{display:flex;gap:6px;flex-wrap:wrap;margin-top:4px}
.ot-chips button{flex:1;min-width:52px;border:1px solid var(--line);background:var(--bg);color:var(--text);border-radius:10px;padding:8px 4px;font:700 13.5px system-ui,sans-serif;cursor:pointer}
.ot-chips button.on{background:var(--pri);border-color:var(--pri);color:#fff}
.ot-pay{background:var(--bg);border-radius:10px;padding:8px 10px;font-size:13px;margin-top:8px}
#otCard textarea,#otCard input{width:100%}
`;
document.head.appendChild(css);

function itemHTML(r,canDecide,who){
  const [s,c]=ST[r.status]||['?',''];
  return `<div class="lp-it"><div class="lp-top"><b>${E(who||r.name||'?')}</b><span class="tag ${c}">${s}${r.status==='A'?' · '+jam(r.hrs):''}</span></div>
    <div class="lp-sub">${dl(r.date)} · 💬 ${E(r.note)}</div>
    ${r.status!=='P'&&r.decBy?`<div class="lp-sub">oleh ${E(r.decBy)}${r.remark?' · '+E(r.remark):''}</div>`:''}
    ${canDecide?`<div class="lp-btns"><button type="button" class="btn sm ok" data-oa="${r.id}">Isi jam &amp; lulus</button><button type="button" class="btn sm bad" data-or="${r.id}">Tolak</button></div>`
      :r.status==='P'&&canDecide===false?'<div class="lp-sub">Permohonan anda sendiri — menunggu admin.</div>':''}</div>`;
}
// Tetingkap isi jam & lulus / tolak
function decideDlg(r,ok,ctx){ return new Promise(res=>{
  const d=document.createElement('dialog'); d.className='lp-d';
  d.innerHTML=`<h3>${ok?'Lulus OT':'Tolak OT'}: ${E(r.name||'')}</h3><div class="muted" style="font-size:13.5px">${dl(r.date)}${ctx&&ctx.punch?' · '+ctx.punch:''}</div>
    <div class="lp-info">💬 ${E(r.note)}</div>
    ${ok?`<label>Jam OT diluluskan</label><div class="ot-chips" id="otC">${[1,1.5,2,3].map(h=>`<button type="button" data-h="${h}">${h}</button>`).join('')}</div>
      <input id="otH" type="number" min="0.25" max="12" step="0.25" inputmode="decimal" placeholder="atau taip jam, cth: 2.5" style="margin-top:8px;width:100%">
      ${ctx&&ctx.rate?`<div class="ot-pay" id="otP"></div>`:''}`:''}
    <label for="otR">Catatan untuk staff (pilihan)</label><input id="otR" maxlength="120" style="width:100%">
    <div id="otE"></div>
    <div class="row" style="margin-top:14px"><button type="button" class="btn ${ok?'ok':'bad'}" id="otOk">${ok?'Lulus':'Tolak'}</button><button type="button" class="btn" id="otNo">Batal</button></div>`;
  document.body.appendChild(d); let done=false; const fin=v=>{ if(done) return; done=true; d.close(); d.remove(); res(v); };
  const q=s=>d.querySelector(s), H=q('#otH');
  const sync=()=>{ const h=+(H&&H.value)||0; d.querySelectorAll('#otC [data-h]').forEach(b=>b.classList.toggle('on',+b.dataset.h===h));
    const p=q('#otP'); if(p) p.innerHTML=h?`Bayaran OT: <b>${jam(h)} × ${rmx(ctx.rate)} = ${rmx(h*ctx.rate)}</b>`:'Pilih jam OT.';
    const b=q('#otOk'); if(ok&&b) b.textContent=h?'✔ Lulus '+jam(h):'Lulus'; };
  if(ok){ q('#otC').onclick=e=>{ const b=e.target.closest('[data-h]'); if(b){ H.value=b.dataset.h; sync(); } }; H.oninput=sync; sync(); }
  d.addEventListener('close',()=>fin(null)); q('#otNo').onclick=()=>fin(null);
  q('#otOk').onclick=()=>{ const v={remark:q('#otR').value.trim()};
    if(ok){ const h=Math.round((+H.value||0)*100)/100; if(!(h>0&&h<=12)){ q('#otE').innerHTML='<div class="err" style="margin-top:8px">Isi jam OT (0.25 – 12).</div>'; return; } v.hrs=h; }
    fin(v); };
  d.showModal();
});}
function toast(t){ const x=document.createElement('div'); x.textContent=t; x.style.cssText='position:fixed;left:50%;bottom:96px;transform:translateX(-50%);background:var(--ok);color:#06240f;padding:10px 16px;border-radius:12px;font-weight:600;z-index:99;box-shadow:0 4px 18px rgba(0,0,0,.25)';
  document.body.appendChild(x); setTimeout(()=>x.remove(),2600); }

/* =====================================================================
   STAFF
   ===================================================================== */
let me=null, mine=new Map(), unsubMine=null, mineErr='', sel='';
const M=()=>window.alfazMine;
// hari bertugas yang boleh dimohon: hari ini & semalam (ada rekod punch)
function workDays(){
  const m=M(); if(!m) return [];
  const td=m.today(), yd=new Date(Date.parse(td+'T00:00:00Z')-864e5).toISOString().slice(0,10);
  const R=[...m.T()].map(([id,d])=>m.norm(id,d)).filter(t=>t.date===td||t.date===yd);
  return [td,yd].filter(d=>R.some(t=>t.date===d)).map(d=>({d,t:R.filter(t=>t.date===d).sort((a,b)=>a.in.localeCompare(b.in))[0]}));
}
function drawStaff(force){
  if(!me) return; const host=$('#pIn')&&$('#pIn').closest('.card'); if(!host) return;
  const W=workDays(), L=[...mine.values()].sort((a,b)=>(b.at||0)-(a.at||0)).slice(0,6);
  let c=$('#otCard');
  if(!W.length&&!L.length){ if(c) c.remove(); return; }
  if(!c){ c=document.createElement('div'); c.className='card'; c.id='otCard'; host.after(c);
    c.addEventListener('click',e=>{ const s=e.target.closest('[data-od]'); if(s){ sel=s.dataset.od; drawStaff(true); return; }
      if(e.target.closest('#otGo')) send(); const x=e.target.closest('[data-oc]'); if(x) cancel(x.dataset.oc); }); }
  const draw=force=>{
    const pend=d=>[...mine.values()].some(r=>r.status==='P'&&r.date===d);
    if(!W.some(w=>w.d===sel)) sel=W.length?W[0].d:'';
    const keep=c.querySelector('#otN')?c.querySelector('#otN').value:'';
    const html=`<h2 style="margin:0 0 4px;display:flex;justify-content:space-between;align-items:center;gap:8px">⏱ Mohon OT ${L.some(r=>r.status==='P')?`<span class="tag warn">${L.filter(r=>r.status==='P').length} menunggu</span>`:''}</h2>
      ${W.length?`<div class="muted" style="font-size:13px">Jam OT akan diisi oleh admin / manager.</div>
        ${W.length>1?`<div class="ot-chips" style="margin-top:8px">${W.map(w=>`<button type="button" data-od="${w.d}" class="${w.d===sel?'on':''}">${w===W[0]?'Hari ini':'Semalam'} · ${dl(w.d)}</button>`).join('')}</div>`:''}
        ${pend(sel)?`<div class="lp-info">⏳ Permohonan OT untuk ${dl(sel)} sedang menunggu.</div>`
          :`<label for="otN" style="display:block;font-size:13px;color:var(--muted);margin:10px 0 4px">Kerja OT${W.length>1?'':' · '+dl(sel)}</label><input id="otN" maxlength="120" placeholder="cth: tutup kedai lewat, event katering">
          <button type="button" class="btn pri" id="otGo" style="width:100%;margin-top:10px">Hantar permohonan OT</button>`}
        <div id="otM"></div>`:''}
      ${mineErr?`<div class="err" style="margin-top:8px">${E(mineErr)}</div>`:''}
      ${L.length?`<div style="font-size:12px;font-weight:700;color:var(--muted);margin:14px 2px 6px">PERMOHONAN OT SAYA</div><div class="lp-l">${L.map(r=>{ const [s,cl]=ST[r.status]||['?',''];
        return `<div class="lp-it"><div class="lp-top"><b>${dl(r.date)}</b><span class="tag ${cl}">${s}${r.status==='A'?' · '+jam(r.hrs):''}</span></div><div class="lp-sub">💬 ${E(r.note)}</div>
          ${r.status!=='P'&&r.decBy?`<div class="lp-sub">oleh ${E(r.decBy)}${r.remark?' · '+E(r.remark):''}</div>`:''}
          ${r.status==='P'?`<div class="lp-btns"><button type="button" class="btn sm" data-oc="${r.id}">Batal</button></div>`:''}</div>`; }).join('')}</div>`:''}`;
    if(!force&&c.contains(document.activeElement)&&document.activeElement.id==='otN') return; // jangan ganggu semasa menaip
    if(c.dataset.h!==html){ c.dataset.h=html; c.innerHTML=html; const n=c.querySelector('#otN'); if(n&&keep) n.value=keep; }
  };
  draw(force);
}
async function send(){
  const c=$('#otCard'), n=c&&c.querySelector('#otN'), m=c&&c.querySelector('#otM'); if(!n) return;
  const note=n.value.trim(), w=workDays().find(x=>x.d===sel);
  const bad=t=>{ if(m) m.innerHTML=`<div class="err" style="margin-top:8px">${t}</div>`; };
  if(!w) return bad('Tiada rekod punch pada hari ini.');
  if(!note) return bad('Tulis kerja OT.');
  if([...mine.values()].some(r=>r.status==='P'&&r.date===w.d)) return bad('Permohonan untuk hari ini sedang menunggu.');
  const b=c.querySelector('#otGo'); b.disabled=true;
  try{ await F().collection('otreq').add({emp:me.empId,name:me.name||'',date:w.d,tid:w.t.id,note,status:'P',at:Date.now()}); toast('✔ Permohonan OT dihantar.'); }
  catch(e){ b.disabled=false; bad('Gagal hantar: '+E(errTxt(e))); }
}
async function cancel(id){ if(!confirm('Batalkan permohonan OT ini?')) return; try{ await F().doc('otreq/'+id).delete(); }catch(e){ alert('Gagal: '+errTxt(e)); } }

/* ---------- Manager (portal, tab Cuti) ---------- */
let mbox=null, all=new Map(), unsubAll=null, mErr='', info={};
const nmM=r=>(info[r.emp]&&info[r.emp].name)||r.name||'?';
function drawMgr(){
  if(!me||!me.manager) return;
  if(!mbox||!document.body.contains(mbox)){ const lb=$('#prBoxM')||$('#leaveBoxM'); if(!lb) return;
    mbox=document.createElement('div'); mbox.className='card'; mbox.id='otBoxM'; lb.after(mbox);
    mbox.onclick=e=>{ const a=e.target.closest('[data-oa]'), r=e.target.closest('[data-or]'); if(a) mgrDecide(a.dataset.oa,true); else if(r) mgrDecide(r.dataset.or,false); }; }
  const A=[...all.values()], P=A.filter(r=>r.status==='P').sort((a,b)=>a.date.localeCompare(b.date));
  const lim=Date.now()-30*864e5, D=A.filter(r=>r.status!=='P'&&(r.decAt||r.at||0)>=lim).sort((a,b)=>(b.decAt||0)-(a.decAt||0)).slice(0,10);
  const html=`<h2 style="margin:0 0 6px">⏱ Permohonan OT staff</h2>${mErr?`<div class="err">${E(mErr)}</div>`:''}
    <div style="font-size:12px;font-weight:700;color:var(--muted);margin:10px 2px 6px">MENUNGGU (${P.filter(r=>r.emp!==me.empId).length})</div>
    ${P.length?`<div class="lp-l">${P.map(r=>itemHTML(r,r.emp!==me.empId,nmM(r))).join('')}</div>`:'<div class="lp-empty">Tiada permohonan OT menunggu. 👍</div>'}
    ${D.length?`<div style="font-size:12px;font-weight:700;color:var(--muted);margin:14px 2px 6px">30 HARI LEPAS</div><div class="lp-l">${D.map(r=>itemHTML(r,null,nmM(r))).join('')}</div>`:''}`;
  if(mbox.dataset.h!==html){ mbox.dataset.h=html; mbox.innerHTML=html; }
}
async function mgrDecide(id,ok){
  const r=all.get(id); if(!r||r.status!=='P'||r.emp===me.empId) return;
  const v=await decideDlg({...r,name:nmM(r)},ok); if(!v) return;
  const u=ok?{status:'A',hrs:v.hrs,remark:v.remark,decBy:me.name||'Manager',decAt:Date.now()}:{status:'R',remark:v.remark,decBy:me.name||'Manager',decAt:Date.now()};
  try{ await F().doc('otreq/'+id).update(u); }catch(e){ alert('Gagal: '+errTxt(e)); }
}

window.addEventListener('alfaz:staff',e=>{
  me=e.detail||{}; if(!me.empId) return;
  if(!unsubMine) unsubMine=F().collection('otreq').where('emp','==',me.empId).onSnapshot(q=>{
    q.docChanges().forEach(c=>c.type==='removed'?mine.delete(c.doc.id):mine.set(c.doc.id,{...c.doc.data(),id:c.doc.id})); mineErr=''; drawStaff(); },
    err=>{ mineErr='Mohon OT belum aktif: '+errTxt(err); drawStaff(); });
  if(me.manager&&!unsubAll){
    unsubAll=F().collection('otreq').onSnapshot(q=>{ q.docChanges().forEach(c=>c.type==='removed'?all.delete(c.doc.id):all.set(c.doc.id,{...c.doc.data(),id:c.doc.id})); mErr=''; drawMgr(); },
      e=>{ mErr='Tidak dapat membaca permohonan OT: '+errTxt(e); drawMgr(); });
    F().doc('mgr/staff').onSnapshot(s=>{ info=(s.exists&&s.data().emps)||{}; drawMgr(); },()=>{});
  }
  if(!me.manager&&mbox){ mbox.remove(); mbox=null; }
  setTimeout(()=>{ drawStaff(); drawMgr(); },80);
});
window.addEventListener('alfaz:mine',()=>{ drawStaff(); if(me&&me.manager) drawMgr(); });

/* =====================================================================
   ADMIN (app penuh)
   ===================================================================== */
let req=new Map(), oErr='', busy=new Set();
const empOf=id=>typeof emp==='function'?emp(id):null;
const empName=id=>(empOf(id)&&empOf(id).name)||'?';
function recOf(r){ return (db.times||[]).find(t=>t.id===r.tid)||(db.times||[]).filter(t=>t.emp===r.emp&&t.date===r.date).sort((a,b)=>String(a.in).localeCompare(String(b.in)))[0]||null; }
// Masukkan jam diluluskan ke rekod jam (sekali sahaja — ditanda applied dalam transaksi)
async function applyAll(){
  for(const r of req.values()){
    if(r.status!=='A'||r.applied||busy.has(r.id)) continue;
    const t=recOf(r); if(!t) continue; busy.add(r.id);
    try{
      const ref=F().doc('otreq/'+r.id);
      const go=await F().runTransaction(async tx=>{ const s=await tx.get(ref); if(!s.exists||s.data().applied||s.data().status!=='A') return false; tx.update(ref,{applied:true,tid:t.id}); return true; });
      if(go){ const x=recOf(r); if(x){ x.otAdd=Math.round(((+x.otAdd||0)+(+r.hrs||0))*100)/100; save(); if(typeof render==='function') render(); } }
    }catch(e){ console.warn('otreq apply',e); }
    busy.delete(r.id);
  }
}
function punchTxt(r){ const t=recOf(r); return t?`punch ${t.in||'?'} – ${t.out||'belum keluar'}`:''; }
async function ownerDecide(id,ok){
  const r=req.get(id); if(!r||r.status!=='P') return;
  const e=empOf(r.emp), rate=e&&typeof otXRate==='function'?otXRate(e):0;
  const v=await decideDlg({...r,name:empName(r.emp)},ok,{punch:punchTxt(r),rate}); if(!v) return;
  const u=ok?{status:'A',hrs:v.hrs,remark:v.remark,decBy:'Admin',decAt:Date.now()}:{status:'R',remark:v.remark,decBy:'Admin',decAt:Date.now()};
  try{ await F().doc('otreq/'+id).update(u); }catch(err){ alert('Gagal: '+errTxt(err)); }
}
function ownerCard(){
  const host=$('#t-time'); if(!host) return;
  let c=$('#otCardA'); const P=[...req.values()].filter(r=>r.status==='P').sort((a,b)=>a.date.localeCompare(b.date));
  if(!P.length&&!oErr){ if(c) c.remove(); return; }
  if(!c){ c=document.createElement('div'); c.className='card'; c.id='otCardA';
    c.onclick=e=>{ const a=e.target.closest('[data-oa]'), r=e.target.closest('[data-or]'); if(a) ownerDecide(a.dataset.oa,true); else if(r) ownerDecide(r.dataset.or,false); }; }
  if(!c.parentElement) host.prepend(c);
  const html=`<h2 style="margin:0 0 8px">⏱ Permohonan OT <span class="tag warn">${P.length}</span></h2>${oErr?`<div class="err">${E(oErr)}</div>`:''}
    ${P.length?`<div class="lp-l">${P.map(r=>itemHTML(r,true,empName(r.emp))).join('')}</div>`:''}`;
  if(c.dataset.h!==html){ c.dataset.h=html; c.innerHTML=html; }
}
function ownerItems(){
  const P=[...req.values()].filter(r=>r.status==='P'); if(!P.length) return [];
  return [['ot:req',`⏱ <b>${P.length} permohonan OT</b>`,P.slice(0,3).map(r=>E(String(empName(r.emp)).split(' ')[0])+' ('+r.date.slice(8,10)+'/'+r.date.slice(5,7)+')').join(', ')+(P.length>3?'…':'')]];
}
function showOwner(){
  if(!window.dlg) return;
  const P=[...req.values()].filter(r=>r.status==='P').sort((a,b)=>a.date.localeCompare(b.date));
  $('#dlgBody').innerHTML=`<h2 style="margin-top:0">⏱ Permohonan OT</h2>${P.length?`<div class="lp-l">${P.map(r=>itemHTML(r,true,empName(r.emp))+`<div class="lp-sub" style="padding:0 12px 8px">${E(punchTxt(r))}</div>`).join('')}</div>`:'<div class="lp-empty">Tiada permohonan menunggu.</div>'}
    <div class="row" style="margin-top:14px"><button type="button" class="btn" onclick="dlg.close()">Tutup</button></div>`;
  $('#dlgBody').onclick=e=>{ const a=e.target.closest('[data-oa]'), r=e.target.closest('[data-or]'); if(!a&&!r) return; dlg.close(); ownerDecide((a||r).dataset[a?'oa':'or'],!!a); };
  dlg.showModal();
}
window.alfazOT={items:ownerItems,show:showOwner};
let oStarted=false;
window.addEventListener('alfaz:owner',()=>{
  if(oStarted) return; oStarted=true;
  F().collection('otreq').onSnapshot(q=>{ q.docChanges().forEach(c=>c.type==='removed'?req.delete(c.doc.id):req.set(c.doc.id,{...c.doc.data(),id:c.doc.id})); oErr=''; ownerCard(); applyAll(); window.dispatchEvent(new Event('alfaz:pr')); },
    e=>{ oErr='Mohon OT: '+errTxt(e); ownerCard(); });
  if(typeof window.renderTime==='function'){ const o=window.renderTime; window.renderTime=function(){ const r=o.apply(this,arguments); try{ ownerCard(); }catch(_){} return r; }; }
});
})();
