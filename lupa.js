/* Alfaz Sistem — Lupa punch.
   Staff: mohon betulkan punch (lupa keluar / masuk / kedua-dua) + banner bila terlupa punch keluar.
   Admin (app penuh) & manager (portal): lulus / tolak. Bila lulus, rekod jam dikemas kini / ditambah dan ditanda "✎ Lupa punch".
   Manager tidak boleh lulus permohonan sendiri. Data: koleksi punchreq. */
(function(){
'use strict';
if(!window.firebase||!window.FIREBASE_CONFIG) return;
const $=s=>document.querySelector(s);
const E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const HR=['Ahad','Isnin','Selasa','Rabu','Khamis','Jumaat','Sabtu'];
const dl=d=>d?HR[new Date(d+'T00:00').getDay()]+' '+d.slice(8,10)+'/'+d.slice(5,7):'';
const KIND={out:'Lupa punch keluar',in:'Lupa punch masuk',both:'Lupa punch masuk & keluar'};
const ST={P:['Menunggu','warn'],A:['Lulus','ok'],R:['Ditolak','bad']};
const mins=x=>{ const [a,b]=String(x||'').split(':').map(Number); return a*60+b; };
const span=(i,o)=>(mins(o)-mins(i)+1440)%1440/60;
const brkOf=(i,o)=>span(i,o)>=5?((typeof db!=='undefined'&&db&&db.settings&&+db.settings.punchBrk)||0):0;
const errTxt=e=>String(e&&e.code||'').includes('permission-denied')?'tiada kebenaran — pastikan rules Firestore terkini sudah ditampal.':(e&&e.message)||String(e);
const STALE=16*36e5;
const startMs=t=>Date.parse(t.date+'T'+(t.in||'00:00')+':00+08:00');
let fs=null;
const F=()=>fs||(fs=firebase.firestore());

const css=document.createElement('style');
css.textContent=`
.lp-d{max-width:440px;width:calc(100% - 24px);border:0;border-radius:16px;padding:18px;background:var(--card);color:var(--text)}
.lp-d h3{margin:0 0 4px}
.lp-d label{display:block;font-size:13px;color:var(--muted);margin:10px 0 4px}
.lp-k{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}
.lp-k button{border:1px solid var(--line);background:var(--bg);color:var(--text);border-radius:10px;padding:9px 4px;font:600 13px system-ui,sans-serif;cursor:pointer}
.lp-k button.on{background:var(--pri);border-color:var(--pri);color:#fff}
.lp-g2{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.lp-info{background:var(--bg);border-radius:10px;padding:8px 10px;font-size:13px;margin-top:8px}
.lp-ban{background:var(--warn-soft);border:1px solid color-mix(in srgb,var(--warn) 40%,transparent)}
.lp-ban .lp-r{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:6px 0;border-top:1px solid color-mix(in srgb,var(--warn) 25%,transparent)}
.lp-ban .lp-r:first-of-type{border-top:0}
.lp-ban .lp-r>span{flex:1;min-width:160px;font-size:14px}
.lp-l{border:1px solid var(--line);border-radius:12px;overflow:hidden}
.lp-it{padding:10px 12px;border-top:1px solid var(--line)}
.lp-it:first-child{border-top:0}
.lp-top{display:flex;justify-content:space-between;gap:8px;align-items:center}
.lp-sub{font-size:13px;color:var(--muted);margin-top:2px}
.lp-btns{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}
.lp-empty{color:var(--muted);font-size:14px;text-align:center;padding:12px}
`;
document.head.appendChild(css);

/* ---------- Senarai permohonan (dipakai admin & manager) ---------- */
function itemHTML(r,canDecide,who){
  const [s,c]=ST[r.status]||['?',''];
  const tm=r.kind==='out'?`keluar <b>${E(r.out)}</b>`:r.kind==='in'?`masuk <b>${E(r.in)}</b>`:`<b>${E(r.in)} – ${E(r.out)}</b>`;
  return `<div class="lp-it"><div class="lp-top"><b>${E(who||r.name||'?')}</b><span class="tag ${c}">${s}</span></div>
    <div class="lp-sub">${dl(r.date)} · ${KIND[r.kind]||''} · ${tm}</div>
    ${r.reason?`<div class="lp-sub">💬 ${E(r.reason)}</div>`:''}
    ${r.status!=='P'&&r.decBy?`<div class="lp-sub">oleh ${E(r.decBy)}${r.remark?' · '+E(r.remark):''}</div>`:''}
    ${canDecide?`<div class="lp-btns"><button type="button" class="btn sm ok" data-pa="${r.id}">Lulus</button><button type="button" class="btn sm bad" data-pr="${r.id}">Tolak</button></div>`
      :r.status==='P'&&canDecide===false?'<div class="lp-sub">Permohonan anda sendiri — menunggu admin.</div>':''}</div>`;
}
// Tetingkap lulus / tolak. Lulus: boleh betulkan masa sebelum sahkan.
function decideDlg(r,ok){ return new Promise(res=>{
  const d=document.createElement('dialog'); d.className='lp-d';
  d.innerHTML=`<h3>${ok?'Luluskan':'Tolak'}: ${E(r.name||'')}</h3><div class="muted" style="font-size:13.5px">${dl(r.date)} · ${KIND[r.kind]}</div>
    ${r.reason?`<div class="lp-info">💬 ${E(r.reason)}</div>`:''}
    ${ok?`<div class="lp-g2">${r.kind!=='out'?`<div><label for="lpdI">Masa masuk</label><input id="lpdI" type="time" value="${E(r.in)}"></div>`:''}${r.kind!=='in'?`<div><label for="lpdO">Masa keluar</label><input id="lpdO" type="time" value="${E(r.out)}"></div>`:''}</div>`:''}
    <label for="lpdR">Catatan untuk staff (pilihan)</label><input id="lpdR" maxlength="150">
    <div id="lpdE"></div>
    <div class="row" style="margin-top:14px"><button type="button" class="btn ${ok?'ok':'bad'}" id="lpdOk">${ok?'Lulus':'Tolak'}</button><button type="button" class="btn" id="lpdNo">Batal</button></div>`;
  document.body.appendChild(d); let done=false; const fin=v=>{ if(done) return; done=true; d.close(); d.remove(); res(v); };
  d.addEventListener('close',()=>fin(null)); d.querySelector('#lpdNo').onclick=()=>fin(null);
  d.querySelector('#lpdOk').onclick=()=>{ const v={remark:d.querySelector('#lpdR').value.trim(),in:r.in||'',out:r.out||''};
    if(ok){ const i=d.querySelector('#lpdI'), o=d.querySelector('#lpdO'); if(i) v.in=i.value; if(o) v.out=o.value;
      if((i&&!v.in)||(o&&!v.out)){ d.querySelector('#lpdE').innerHTML='<div class="err" style="margin-top:8px">Isi masa.</div>'; return; } }
    fin(v); };
  d.showModal();
});}

/* =====================================================================
   STAFF
   ===================================================================== */
let me=null, mine=new Map(), unsubMine=null, mineErr='';
const M=()=>window.alfazMine;
function recsOn(date){ const m=M(); if(!m) return []; return [...m.T()].map(([id,d])=>m.norm(id,d)).filter(t=>t.date===date).sort((a,b)=>a.in.localeCompare(b.in)); }

// Borang "Mohon betulkan punch"
function openForm(date,kind,tid){
  if(!me) return;
  const m=M(), td=m?m.today():new Date().toISOString().slice(0,10);
  const d=document.createElement('dialog'); d.className='lp-d';
  d.innerHTML=`<h3>✎ Mohon betulkan punch</h3><div class="muted" style="font-size:13.5px">Permohonan dihantar kepada admin / manager untuk diluluskan.</div>
    <label for="lpD">Tarikh</label><input id="lpD" type="date" max="${td}" value="${E(date||td)}">
    <label>Apa yang terlupa?</label><div class="lp-k" id="lpK"><button type="button" data-k="out">Punch keluar</button><button type="button" data-k="in">Punch masuk</button><button type="button" data-k="both">Kedua-dua</button></div>
    <div id="lpInfo" class="lp-info"></div>
    <div class="lp-g2"><div id="lpIw"><label for="lpI">Masa masuk</label><input id="lpI" type="time"></div><div id="lpOw"><label for="lpO">Masa keluar</label><input id="lpO" type="time"></div></div>
    <label for="lpW">Sebab <span style="color:var(--bad)">*</span></label><input id="lpW" maxlength="150" placeholder="cth. telefon habis bateri">
    <div id="lpE"></div>
    <div class="row" style="margin-top:14px"><button type="button" class="btn pri" id="lpGo">Hantar kepada admin</button><button type="button" class="btn" id="lpX">Batal</button></div>`;
  document.body.appendChild(d);
  let k=kind||'', target=null;
  const q=s=>d.querySelector(s);
  const sync=()=>{
    const dt=q('#lpD').value, R=recsOn(dt), open=R.filter(t=>t.punch&&!t.out);
    if(!k) k=open.length?'out':R.length?'out':'both';
    d.querySelectorAll('#lpK [data-k]').forEach(b=>b.classList.toggle('on',b.dataset.k===k));
    target=null; let info='', err='';
    if(k==='out'){ target=(tid&&R.find(t=>t.id===tid))||open[open.length-1]||R[R.length-1]||null;
      if(!target) err='Tiada rekod punch masuk pada tarikh ini. Pilih "Kedua-dua".'; }
    else if(k==='in'){ target=R[0]||null; if(!target) err='Tiada rekod pada tarikh ini. Pilih "Kedua-dua".'; }
    else if(R.length) info='Sudah ada rekod pada tarikh ini — rekod baru akan ditambah.';
    if(target) info=`Rekod tarikh ini: masuk <b>${E(target.in)}</b> – ${target.out?'<b>'+E(target.out)+'</b>':'<span style="color:var(--bad)">belum keluar</span>'}`;
    q('#lpInfo').innerHTML=err?`<span style="color:var(--bad)">${err}</span>`:info||'Tiada rekod jam pada tarikh ini.';
    q('#lpIw').hidden=k==='out'; q('#lpOw').hidden=k==='in';
    if(target&&k==='in'&&!q('#lpI').value) q('#lpI').value=target.in;
    q('#lpGo').disabled=!!err;
  };
  q('#lpK').onclick=e=>{ const b=e.target.closest('[data-k]'); if(b){ k=b.dataset.k; tid=null; sync(); } };
  q('#lpD').onchange=()=>{ tid=null; k=''; sync(); };
  q('#lpX').onclick=()=>{ d.close(); };
  d.addEventListener('close',()=>d.remove());
  q('#lpGo').onclick=async()=>{
    const dt=q('#lpD').value, iv=q('#lpI').value, ov=q('#lpO').value, why=q('#lpW').value.trim(), er=q('#lpE');
    const bad=t=>{ er.innerHTML=`<div class="err" style="margin-top:8px">${t}</div>`; };
    er.innerHTML='';
    if(!dt||dt>td) return bad('Pilih tarikh yang betul.');
    if(k!=='out'&&!iv) return bad('Isi masa masuk.');
    if(k!=='in'&&!ov) return bad('Isi masa keluar.');
    if(k==='both'&&iv===ov) return bad('Masa masuk dan keluar sama.');
    if(!why) return bad('Tulis sebab.');
    const tg=k==='both'?'':target?target.id:'';
    if([...mine.values()].some(r=>r.status==='P'&&r.date===dt&&r.kind===k&&(r.tid||'')===tg)) return bad('Permohonan yang sama sedang menunggu kelulusan.');
    if(k==='out'&&target&&target.in&&span(target.in,ov)>16) return bad('Masa keluar lebih 16 jam selepas masuk — semak semula.');
    q('#lpGo').disabled=true;
    try{
      await F().collection('punchreq').add({emp:me.empId,name:me.name||'',date:dt,kind:k,in:k==='out'?'':iv,out:k==='in'?'':ov,tid:tg,reason:why,status:'P',at:Date.now()});
      d.close(); toast('✔ Permohonan dihantar. Tunggu kelulusan.');
    }catch(e){ q('#lpGo').disabled=false; bad('Gagal hantar: '+E(errTxt(e))); }
  };
  sync(); setTimeout(()=>q('#lpW').focus(),50);
  d.showModal();
}
function toast(t){ const x=document.createElement('div'); x.textContent=t; x.style.cssText='position:fixed;left:50%;bottom:96px;transform:translateX(-50%);background:var(--ok);color:#06240f;padding:10px 16px;border-radius:12px;font-weight:600;z-index:99;box-shadow:0 4px 18px rgba(0,0,0,.25)';
  document.body.appendChild(x); setTimeout(()=>x.remove(),2600); }
window.alfazLupa={open:(d,k,t)=>openForm(d,k,t)};

function drawStaff(){
  if(!me) return; const m=M(); const host=$('#pIn')&&$('#pIn').closest('.card'); if(!host||!m) return;
  // ① Banner: terlupa punch keluar (rekod terbuka lebih 16 jam)
  const S=m.stale().map(([id,d])=>m.norm(id,d)).sort((a,b)=>a.date.localeCompare(b.date));
  let b=$('#lpBan');
  if(S.length){ if(!b){ b=document.createElement('div'); b.className='card lp-ban'; b.id='lpBan'; host.after(b);
      b.onclick=e=>{ const x=e.target.closest('[data-lpo]'); if(x) openForm(x.dataset.d,'out',x.dataset.lpo); }; }
    const html=`<h2 style="margin:0 0 6px;font-size:16px">⚠️ Anda tidak punch keluar</h2>`+S.map(t=>{ const pend=[...mine.values()].some(r=>r.status==='P'&&r.tid===t.id);
      return `<div class="lp-r"><span><b>${dl(t.date)}</b> · masuk ${E(t.in)}</span>${pend?'<span class="tag warn">⏳ Menunggu kelulusan</span>':`<button type="button" class="btn sm pri" data-lpo="${t.id}" data-d="${t.date}">Isi masa keluar</button>`}</div>`; }).join('')+
      `<div class="muted" style="font-size:12.5px;margin-top:6px">Anda masih boleh punch masuk hari ini seperti biasa.</div>`;
    if(b.dataset.h!==html){ b.dataset.h=html; b.innerHTML=html; } }
  else if(b) b.remove();
  // ② Kad "Lupa punch" + permohonan saya
  let c=$('#lpCard');
  if(!c){ c=document.createElement('div'); c.className='card'; c.id='lpCard'; const st=$('#stTimes'); (st?st.closest('.card'):host).after(c);
    c.onclick=e=>{ if(e.target.closest('#lpNew')) return openForm('',''); const x=e.target.closest('[data-lpc]'); if(x) cancel(x.dataset.lpc); }; }
  const L=[...mine.values()].sort((a,b)=>(b.at||0)-(a.at||0)).slice(0,8);
  const html=`<h2 style="margin-top:0;display:flex;justify-content:space-between;align-items:center;gap:8px">✎ Lupa punch ${L.some(r=>r.status==='P')?`<span class="tag warn">${L.filter(r=>r.status==='P').length} menunggu</span>`:''}</h2>
    <div class="muted" style="font-size:13.5px;margin-bottom:10px">Terlupa punch masuk atau keluar? Mohon di sini — admin / manager akan semak dan luluskan.</div>
    <button type="button" class="btn pri" id="lpNew" style="width:100%">+ Mohon betulkan punch</button>
    ${mineErr?`<div class="err" style="margin-top:8px">${E(mineErr)}</div>`:''}
    ${L.length?`<div class="ml-sec" style="font-size:12px;font-weight:700;color:var(--muted);margin:14px 2px 6px">PERMOHONAN SAYA</div><div class="lp-l">${L.map(r=>{ const [s,cl]=ST[r.status]||['?',''];
      const tm=r.kind==='out'?'keluar '+E(r.out):r.kind==='in'?'masuk '+E(r.in):E(r.in)+' – '+E(r.out);
      return `<div class="lp-it"><div class="lp-top"><b>${dl(r.date)}</b><span class="tag ${cl}">${s}</span></div><div class="lp-sub">${KIND[r.kind]||''} · ${tm}</div>
        ${r.status!=='P'&&r.decBy?`<div class="lp-sub">oleh ${E(r.decBy)}${r.remark?' · 💬 '+E(r.remark):''}</div>`:''}
        ${r.status==='P'?`<div class="lp-btns"><button type="button" class="btn sm" data-lpc="${r.id}">Batal</button></div>`:''}</div>`; }).join('')}</div>`:''}`;
  if(c.dataset.h!==html){ c.dataset.h=html; c.innerHTML=html; }
}
async function cancel(id){ if(!confirm('Batalkan permohonan ini?')) return; try{ await F().doc('punchreq/'+id).delete(); }catch(e){ alert('Gagal: '+errTxt(e)); } }

/* ---------- Manager: lulus / tolak di portal (tab Cuti) ---------- */
let mbox=null, allReq=new Map(), unsubAll=null, info={}, unsubInfo=null, mErr='';
const nmM=r=>(info[r.emp]&&info[r.emp].name)||r.name||'?';
function drawMgr(){
  if(!me||!me.manager) return;
  if(!mbox||!document.body.contains(mbox)){ const lb=$('#leaveBoxM')||$('#stLeaves')?.closest('.card'); if(!lb) return;
    mbox=document.createElement('div'); mbox.className='card'; mbox.id='prBoxM'; lb.after(mbox);
    mbox.onclick=e=>{ const a=e.target.closest('[data-pa]'), r=e.target.closest('[data-pr]'); if(a) mgrDecide(a.dataset.pa,true); else if(r) mgrDecide(r.dataset.pr,false); }; }
  const A=[...allReq.values()], P=A.filter(r=>r.status==='P').sort((a,b)=>a.date.localeCompare(b.date));
  const lim=Date.now()-30*864e5, D=A.filter(r=>r.status!=='P'&&(r.decAt||r.at||0)>=lim).sort((a,b)=>(b.decAt||0)-(a.decAt||0)).slice(0,10);
  const html=`<h2 style="margin:0 0 6px">✎ Lupa punch staff</h2>${mErr?`<div class="err">${E(mErr)}</div>`:''}
    <div style="font-size:12px;font-weight:700;color:var(--muted);margin:10px 2px 6px">MENUNGGU KELULUSAN (${P.filter(r=>r.emp!==me.empId).length})</div>
    ${P.length?`<div class="lp-l">${P.map(r=>itemHTML(r,r.emp!==me.empId,nmM(r))).join('')}</div>`:'<div class="lp-empty">Tiada permohonan menunggu. 👍</div>'}
    ${D.length?`<div style="font-size:12px;font-weight:700;color:var(--muted);margin:14px 2px 6px">30 HARI LEPAS</div><div class="lp-l">${D.map(r=>itemHTML(r,null,nmM(r))).join('')}</div>`:''}`;
  if(mbox.dataset.h!==html){ mbox.dataset.h=html; mbox.innerHTML=html; }
}
function startMgr(){
  if(unsubAll) return;
  const fail=e=>{ mErr='Tidak dapat membaca permohonan: '+errTxt(e); drawMgr(); };
  unsubAll=F().collection('punchreq').onSnapshot(q=>{ q.docChanges().forEach(c=>c.type==='removed'?allReq.delete(c.doc.id):allReq.set(c.doc.id,{...c.doc.data(),id:c.doc.id})); mErr=''; drawMgr(); },fail);
  unsubInfo=F().doc('mgr/staff').onSnapshot(s=>{ info=(s.exists&&s.data().emps)||{}; drawMgr(); },()=>{});
}
async function mgrDecide(id,ok){
  const r=allReq.get(id); if(!r||r.status!=='P'||r.emp===me.empId) return;
  const v=await decideDlg({...r,name:nmM(r)},ok); if(!v) return;
  const by=me.name||'Manager', fs_=F(), bt=fs_.batch(), ref=fs_.doc('punchreq/'+id);
  try{
    if(ok){
      if(r.tid){ const tr=fs_.doc('times/'+r.tid);
        const u={fix:'lupa',req:id}; if(r.kind!=='out') u.in=v.in; if(r.kind!=='in') u.out=v.out; bt.update(tr,u); }
      else { const type=typeof dayTypeOf==='function'?dayTypeOf(r.date):'normal';
        bt.set(fs_.collection('times').doc(),{emp:r.emp,date:r.date,type,in:v.in,out:v.out,brk:brkOf(v.in,v.out),fix:'lupa',req:id}); }
      bt.update(ref,{status:'A',in:r.kind==='out'?r.in||'':v.in,out:r.kind==='in'?r.out||'':v.out,remark:v.remark,decBy:by,decAt:Date.now()});
    } else bt.update(ref,{status:'R',remark:v.remark,decBy:by,decAt:Date.now()});
    await bt.commit();
  }catch(e){ alert('Gagal: '+(String(e&&e.code).includes('not-found')?'rekod jam asal sudah tiada. Minta admin semak.':errTxt(e))); }
}

window.addEventListener('alfaz:staff',e=>{
  me=e.detail||{}; if(!me.empId) return;
  if(!unsubMine) unsubMine=F().collection('punchreq').where('emp','==',me.empId).onSnapshot(q=>{
    q.docChanges().forEach(c=>c.type==='removed'?mine.delete(c.doc.id):mine.set(c.doc.id,{...c.doc.data(),id:c.doc.id})); mineErr=''; drawStaff(); },
    err=>{ mineErr='Lupa punch belum aktif: '+errTxt(err); drawStaff(); });
  if(me.manager) setTimeout(()=>{ startMgr(); drawMgr(); },80);
  else if(mbox){ mbox.remove(); mbox=null; }
  drawStaff();
});
window.addEventListener('alfaz:mine',()=>{ drawStaff(); if(me&&me.manager) drawMgr(); });

/* =====================================================================
   ADMIN (app penuh): kad di tab Jam + item "Perlu tindakan"
   ===================================================================== */
let req=new Map(), oErr='';
function staleList(){
  const now=Date.now(); return (db.times||[]).filter(t=>t.punch&&!t.out&&t.in&&now-startMs(t)>=STALE).sort((a,b)=>a.date.localeCompare(b.date));
}
const empName=id=>(typeof emp==='function'&&emp(id)&&emp(id).name)||'?';
function ownerItems(){
  const it=[], P=[...req.values()].filter(r=>r.status==='P');
  if(P.length) it.push(['lp:req',`✎ <b>${P.length} permohonan lupa punch</b>`,P.slice(0,3).map(r=>E(String(empName(r.emp)).split(' ')[0])+' ('+r.date.slice(8,10)+'/'+r.date.slice(5,7)+')').join(', ')+(P.length>3?'…':'')]);
  const S=staleList(); if(S.length){ const ppl=[...new Set(S.map(t=>t.emp))];
    it.push(['lp:open',`⏰ <b>${ppl.length} staff belum punch keluar</b>`,S.slice(0,4).map(t=>E(String(empName(t.emp)).split(' ')[0])+' ('+t.date.slice(8,10)+'/'+t.date.slice(5,7)+')').join(', ')+(S.length>4?'…':'')]); }
  return it;
}
function ownerCard(){
  const host=$('#t-time'); if(!host) return;
  let c=$('#prCard'); const P=[...req.values()].filter(r=>r.status==='P').sort((a,b)=>a.date.localeCompare(b.date));
  if(!P.length&&!oErr){ if(c) c.remove(); return; }
  if(!c){ c=document.createElement('div'); c.className='card'; c.id='prCard';
    c.onclick=e=>{ const a=e.target.closest('[data-pa]'), r=e.target.closest('[data-pr]'); if(a) ownerDecide(a.dataset.pa,true); else if(r) ownerDecide(r.dataset.pr,false); }; }
  if(host.firstElementChild!==c) host.prepend(c);
  const html=`<h2 style="margin:0 0 8px">✎ Permohonan lupa punch <span class="tag warn">${P.length}</span></h2>${oErr?`<div class="err">${E(oErr)}</div>`:''}
    ${P.length?`<div class="lp-l">${P.map(r=>itemHTML(r,true,empName(r.emp))).join('')}</div>`:''}`;
  if(c.dataset.h!==html){ c.dataset.h=html; c.innerHTML=html; }
}
async function ownerDecide(id,ok){
  const r=req.get(id); if(!r||r.status!=='P') return;
  const v=await decideDlg({...r,name:empName(r.emp)},ok); if(!v) return;
  try{
    if(ok){
      if(r.tid){ const t=db.times.find(x=>x.id===r.tid); if(!t) throw new Error('Rekod jam asal sudah tiada (mungkin dipadam). Tambah jam secara manual di tab Jam.');
        if(r.kind!=='out') t.in=v.in; if(r.kind!=='in') t.out=v.out; t.fix='lupa'; }
      else db.times.push({id:uid(),emp:r.emp,date:r.date,type:typeof dayTypeOf==='function'?dayTypeOf(r.date):'normal',in:v.in,out:v.out,brk:brkOf(v.in,v.out),fix:'lupa'});
      save(); render();
      await F().doc('punchreq/'+id).update({status:'A',in:r.kind==='out'?r.in||'':v.in,out:r.kind==='in'?r.out||'':v.out,remark:v.remark,decBy:'Admin',decAt:Date.now()});
    } else await F().doc('punchreq/'+id).update({status:'R',remark:v.remark,decBy:'Admin',decAt:Date.now()});
  }catch(e){ alert('Gagal: '+errTxt(e)); }
}
function showOwner(k){
  if(!window.dlg) return;
  if(k==='lp:req'){
    const P=[...req.values()].filter(r=>r.status==='P').sort((a,b)=>a.date.localeCompare(b.date));
    $('#dlgBody').innerHTML=`<h2 style="margin-top:0">✎ Permohonan lupa punch</h2>${P.length?`<div class="lp-l">${P.map(r=>itemHTML(r,true,empName(r.emp))).join('')}</div>`:'<div class="lp-empty">Tiada permohonan menunggu.</div>'}
      <div class="row" style="margin-top:14px"><button type="button" class="btn" onclick="dlg.close()">Tutup</button></div>`;
    $('#dlgBody').onclick=e=>{ const a=e.target.closest('[data-pa]'), r=e.target.closest('[data-pr]'); if(!a&&!r) return; dlg.close(); ownerDecide((a||r).dataset[a?'pa':'pr'],!!a); };
  } else {
    const S=staleList();
    $('#dlgBody').innerHTML=`<h2 style="margin-top:0">⏰ Belum punch keluar</h2><div class="muted" style="font-size:13.5px;margin-bottom:12px">Punch masuk lebih 16 jam lalu tanpa punch keluar. Staff boleh mohon "Lupa punch", atau tekan <b>Isi keluar</b> untuk betulkan sendiri.</div>
      ${S.length?`<div class="ms-l">${S.map(t=>`<div class="ms-r"><span><b>${E(empName(t.emp))}</b><br><small class="muted">${dl(t.date)} · masuk ${E(t.in)}</small></span><span></span><button type="button" class="btn sm" data-ed="${t.id}">Isi keluar</button></div>`).join('')}</div>`:'<div class="lp-empty">Tiada.</div>'}
      <div class="row" style="margin-top:14px"><button type="button" class="btn" onclick="dlg.close()">Tutup</button></div>`;
    $('#dlgBody').onclick=e=>{ const b=e.target.closest('[data-ed]'); if(!b) return; dlg.close();
      const nb=$('#nav [data-t="time"]'); if(nb) nb.click(); const bb=$('#botnav [data-b="time"]'); if(bb) bb.click();
      if(typeof editTime==='function') editTime(b.dataset.ed);
      const a=$('#t-time .m-add'); if(a&&a.offsetParent) a.click(); setTimeout(()=>{ const o=$('#timeForm [name=out]'); if(o) o.focus(); },150); };
  }
  dlg.showModal();
}
window.alfazPR={items:ownerItems,show:showOwner};
let oStarted=false;
window.addEventListener('alfaz:owner',()=>{
  if(oStarted) return; oStarted=true;
  F().collection('punchreq').onSnapshot(q=>{ q.docChanges().forEach(c=>c.type==='removed'?req.delete(c.doc.id):req.set(c.doc.id,{...c.doc.data(),id:c.doc.id})); oErr=''; ownerCard(); window.dispatchEvent(new Event('alfaz:pr')); },
    e=>{ oErr='Lupa punch: '+errTxt(e); ownerCard(); });
  if(typeof window.renderTime==='function'){ const o=window.renderTime; window.renderTime=function(){ const r=o.apply(this,arguments); try{ ownerCard(); }catch(_){} return r; }; }
});
})();
