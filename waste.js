/* Alfaz Sistem — Wastage: rekod bahan terbuang & laporan kerugian (admin & manager).
   waste/{id}    = {date, name, unit, qty, cost, amt, reason, note, by, uid, at, pic?}
   wastePic/{id} = {data, type, at}   (gambar bukti, pilihan) */
(function(){
'use strict';
if(!window.firebase||!window.FIREBASE_CONFIG) return;
const $=s=>document.querySelector(s);
const E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const RM=n=>'RM '+(+n||0).toLocaleString('ms-MY',{minimumFractionDigits:2,maximumFractionDigits:2});
const SEBAB=['Rosak / basi','Tamat tempoh','Hangus','Terjatuh','Lebihan jualan','Order batal','Lain-lain'];
const BLN=['Jan','Feb','Mac','Apr','Mei','Jun','Jul','Ogo','Sep','Okt','Nov','Dis'];
const kl=()=>new Date(Date.now()+8*3600e3).toISOString();
const today=()=>kl().slice(0,10);
const hm=ms=>{ const d=new Date(+ms+8*3600e3); let h=d.getUTCHours(), m=String(d.getUTCMinutes()).padStart(2,'0'); const s=h<12?'pg':h<19?'ptg':'mlm'; h=h%12||12; return `${h}:${m} ${s}`; };
const ml=m=>BLN[+m.slice(5,7)-1]+' '+m.slice(0,4);
const prevM=m=>{ const y=+m.slice(0,4), n=+m.slice(5,7)-1; return n?`${y}-${String(n).padStart(2,'0')}`:`${y-1}-12`; };
const css=document.createElement('style');
css.textContent=`
.ws h2{margin:0 0 10px}
.ws-f{display:grid;grid-template-columns:1fr 1fr;gap:8px 10px}
.ws-f .full{grid-column:1/-1}
.ws-f label{margin:0 0 3px;font-size:13px}
.ws-ch{display:flex;flex-wrap:wrap;gap:6px}
.ws-ch button{border:1px solid var(--line);background:var(--card);color:var(--text);border-radius:999px;padding:7px 12px;font:inherit;font-size:13px;cursor:pointer}
.ws-ch button.on{background:var(--bad);border-color:var(--bad);color:#fff}
.ws-tot{display:flex;justify-content:space-between;align-items:center;border-top:1px dashed var(--line);padding-top:8px;font-size:15px}
.ws-tot b{color:var(--bad);font-size:18px;font-variant-numeric:tabular-nums}
.ws-pic{display:flex;gap:8px;align-items:center}
.ws-pic img{height:56px;border-radius:8px;border:1px solid var(--line)}
.ws-sec{display:flex;justify-content:space-between;align-items:center;gap:8px;margin:16px 2px 6px;font-weight:700}
.ws-sec b{color:var(--bad)}
.ws-list{border:1px solid var(--line);border-radius:14px;overflow:hidden}
.ws-it{display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:2px 10px;align-items:center;padding:9px 12px;border-top:1px solid var(--line)}
.ws-it:first-child{border-top:0}
.ws-it .nm{font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ws-it .am{font-weight:700;font-variant-numeric:tabular-nums;white-space:nowrap}
.ws-it .sb{grid-column:1/-1;font-size:12px;color:var(--muted);display:flex;flex-wrap:wrap;gap:2px 8px}
.ws-it .x{border:0;background:none;color:var(--muted);font-size:16px;cursor:pointer;padding:2px 4px}
.ws-it .pb{border:0;background:none;color:var(--pri);cursor:pointer;padding:0;font:inherit;font-size:12px}
.ws-empty{color:var(--muted);text-align:center;padding:14px;font-size:14px}
.ws-stat{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-bottom:10px}
.ws-stat div{border:1px solid var(--line);border-radius:12px;padding:8px;text-align:center}
.ws-stat b{display:block;font-size:18px;font-variant-numeric:tabular-nums}
.ws-stat span{font-size:12px;color:var(--muted)}
.ws-rw{display:grid;grid-template-columns:110px minmax(0,1fr) 84px;gap:8px;align-items:center;font-size:13px;margin:5px 0}
.ws-rw span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ws-rw .bar{height:10px;border-radius:99px;background:var(--bg);overflow:hidden}
.ws-rw .bar i{display:block;height:100%;border-radius:99px;background:var(--bad)}
.ws-rw.r .bar i{background:#f59e0b}
.ws-rw b{text-align:right;font-variant-numeric:tabular-nums}
.ws-tip{font-size:13px;color:var(--muted);margin-top:8px}
@media (max-width:420px){.ws-rw{grid-template-columns:86px minmax(0,1fr) 76px}}`;
document.head.appendChild(css);

let fs=null, who='', myUid='', isAdmin=false, bahan=new Map(), rows=new Map(), unsubB=null, unsubW=null, boxes=new Set();
let reason=SEBAB[0], month='', pic=null;
const bList=()=>[...bahan.values()].sort((a,b)=>(a.ord??0)-(b.ord??0)||String(a.name).localeCompare(b.name));
// kos seunit terakhir bagi bahan (ingat untuk kali seterusnya)
const lastCost=name=>{ let best=null; rows.forEach(r=>{ if(String(r.name).toLowerCase()===String(name).toLowerCase()&&(!best||r.at>best.at)) best=r; }); return best?best.cost:(window.kosUnitCost?window.kosUnitCost(name):''); };

function formHTML(){
  return `<form class="ws-f" data-wf="1">
    <div class="full"><label>Bahan</label><select name="bid">${bList().map(b=>`<option value="${b.id}">${E(b.name)}${b.unit?' ('+E(b.unit)+')':''}</option>`).join('')}<option value="__lain">+ Bahan lain…</option></select></div>
    <div data-lain hidden><label>Nama bahan</label><input name="nm" maxlength="60" placeholder="cth: Roti"></div>
    <div data-lain hidden><label>Unit</label><input name="un" maxlength="20" placeholder="cth: pek"></div>
    <div><label>Kuantiti</label><input name="qty" type="number" min="0.01" step="0.01" inputmode="decimal" required></div>
    <div><label>Kos seunit (RM)</label><input name="cost" type="number" min="0" step="0.01" inputmode="decimal" placeholder="0.00"></div>
    <div class="full"><label>Sebab</label><div class="ws-ch">${SEBAB.map(s=>`<button type="button" data-r="${E(s)}" class="${s===reason?'on':''}">${E(s)}</button>`).join('')}</div></div>
    <div class="full"><label>Catatan (pilihan)</label><input name="note" maxlength="120" placeholder="cth: peti sejuk bocor"></div>
    <div class="full ws-pic"><label class="btn" style="margin:0;cursor:pointer">📷 Gambar (pilihan)<input type="file" name="pic" accept="image/*" hidden></label><span data-pv></span></div>
    <div class="full ws-tot"><span>Nilai kerugian</span><b data-amt>RM 0.00</b></div>
    <div class="full"><button class="btn ok" style="width:100%">Simpan</button><div data-msg style="margin-top:6px;font-size:13px"></div></div>
  </form>`;
}
function itemHTML(r){
  const own=isAdmin||r.uid===myUid;
  return `<div class="ws-it"><span class="nm">${E(r.name)} ${+r.qty} ${E(r.unit||'')}</span><span class="am">${RM(r.amt)}</span>${own?`<button type="button" class="x" data-del="${r.id}" aria-label="Padam">✕</button>`:'<span></span>'}
    <div class="sb"><span>${E(r.reason)}</span><span>· ${E(r.by||'')}</span><span>· ${r.date!==today()?r.date.slice(8)+'/'+r.date.slice(5,7)+' ':''}${hm(r.at)}</span>${r.note?`<span>· “${E(r.note)}”</span>`:''}${r.pic?`<button type="button" class="pb" data-pic="${r.id}">📷 Gambar</button>`:''}</div></div>`;
}
function reportHTML(){
  if(!month) month=today().slice(0,7);
  const all=[...rows.values()], R=all.filter(r=>String(r.date).startsWith(month)), P=all.filter(r=>String(r.date).startsWith(prevM(month)));
  const tot=R.reduce((a,r)=>a+(+r.amt||0),0), ptot=P.reduce((a,r)=>a+(+r.amt||0),0);
  const months=[...new Set([today().slice(0,7),...all.map(r=>String(r.date).slice(0,7))])].sort().reverse();
  const grp=k=>{ const g={}; R.forEach(r=>{ const n=k==='name'?String(r.name):r.reason; g[n]=(g[n]||0)+(+r.amt||0); }); return Object.entries(g).sort((a,b)=>b[1]-a[1]); };
  const gi=grp('name'), gr=grp('reason'), mx=Math.max(1,...gi.map(x=>x[1]),...gr.map(x=>x[1]));
  // % daripada belian bahan (Kewangan, admin sahaja)
  const cash=window.alfazCashRows?window.alfazCashRows():[], buy=cash.filter(c=>c.type==='out'&&c.cat==='Bahan mentah'&&String(c.date).startsWith(month)).reduce((a,c)=>a+(+c.amt||0),0);
  // peringatan: bahan + sebab yang kerap berulang
  const cnt={}; R.forEach(r=>{ const k=r.name+'|'+r.reason; cnt[k]=(cnt[k]||0)+1; }); const top=Object.entries(cnt).sort((a,b)=>b[1]-a[1])[0];
  const tip=top&&top[1]>=3?`💡 ${E(top[0].split('|')[0])} — “${E(top[0].split('|')[1])}” ${top[1]} kali bulan ini. Semak punca (simpanan, suhu peti sejuk, jumlah belian).`:'';
  const d=tot-ptot;
  return `<div class="ws-sec"><span>📊 Laporan</span><select data-m="1" style="width:auto;padding:4px 8px;font-size:13px">${months.map(m=>`<option value="${m}" ${m===month?'selected':''}>${ml(m)}</option>`).join('')}</select></div>
    <div class="ws-stat"><div><b style="color:var(--bad)">${RM(tot)}</b><span>Kerugian ${ml(month)}</span></div>
      <div><b>${buy?(tot/buy*100).toFixed(1)+'%':'—'}</b><span>${buy?'dari belian bahan':'tiada rekod belian bahan'}</span></div>
      <div><b style="color:${d>0?'var(--bad)':'var(--ok)'}">${ptot||tot?(d>0?'▲ ':d<0?'▼ ':'')+RM(Math.abs(d)):'—'}</b><span>vs ${ml(prevM(month))}</span></div></div>
    ${R.length?`<div style="font-weight:600;margin:10px 2px 4px">Ikut bahan</div>${gi.map(([n,v])=>`<div class="ws-rw"><span>${E(n)}</span><div class="bar"><i style="width:${v/mx*100}%"></i></div><b>${RM(v)}</b></div>`).join('')}
      <div style="font-weight:600;margin:12px 2px 4px">Ikut sebab</div>${gr.map(([n,v])=>`<div class="ws-rw r"><span>${E(n)}</span><div class="bar"><i style="width:${v/mx*100}%"></i></div><b>${RM(v)}</b></div>`).join('')}
      ${tip?`<div class="ws-tip">${tip}</div>`:''}
      <div class="row" style="margin-top:10px"><button type="button" class="btn" data-csv="1">CSV</button><button type="button" class="btn" data-full="1">Senarai penuh (${R.length})</button></div>
      <div data-fl hidden><div class="ws-list" style="margin-top:8px">${R.sort((a,b)=>b.at-a.at).map(itemHTML).join('')}</div></div>`
    :'<div class="ws-empty">Tiada wastage direkod bulan ini.</div>'}`;
}
function listHTML(){
  const T=[...rows.values()].filter(r=>r.date===today()).sort((a,b)=>b.at-a.at), t=T.reduce((a,r)=>a+(+r.amt||0),0);
  return `<div class="ws-sec"><span>Hari ini</span><b>${RM(t)}</b></div>${T.length?`<div class="ws-list">${T.map(itemHTML).join('')}</div>`:'<div class="ws-empty">Tiada wastage hari ini. 👍</div>'}`;
}
function render(box){
  if(!box.querySelector('[data-wf]')){
    box.innerHTML=`<h2>🗑 Wastage</h2>${formHTML()}<div data-ls></div><div data-rp></div>`;
    syncForm(box);
  }
  box.querySelector('[data-ls]').innerHTML=listHTML();
  box.querySelector('[data-rp]').innerHTML=isAdmin?reportHTML():'';
}
const renderAll=()=>boxes.forEach(b=>{ if(document.body.contains(b)) render(b); else boxes.delete(b); });
// isi semula pilihan bahan tanpa buang input
function refreshSel(box){ const s=box.querySelector('[name=bid]'); if(!s) return; const v=s.value; s.innerHTML=bList().map(b=>`<option value="${b.id}">${E(b.name)}${b.unit?' ('+E(b.unit)+')':''}</option>`).join('')+'<option value="__lain">+ Bahan lain…</option>'; const nm=box.querySelector('[name=nm]'); if(v&&v!=='__lain'&&[...s.options].some(o=>o.value===v)) s.value=v; else if(v==='__lain'&&nm&&nm.value.trim()) s.value='__lain'; else s.selectedIndex=0;
  syncForm(box,!!v&&s.value===v); }
function cur(box){ const f=box.querySelector('[data-wf]'), v=f.elements.bid.value, b=bahan.get(v);
  return v==='__lain'?{name:f.elements.nm.value.trim(),unit:f.elements.un.value.trim()}:{name:b?.name||'',unit:b?.unit||''}; }
function syncForm(box,keepCost){
  const f=box.querySelector('[data-wf]'); if(!f) return; const lain=f.elements.bid.value==='__lain';
  f.querySelectorAll('[data-lain]').forEach(x=>x.hidden=!lain);
  if(!keepCost){ const c=cur(box); f.elements.cost.value=c.name?lastCost(c.name):''; }
  calc(box);
}
function calc(box){ const f=box.querySelector('[data-wf]'); const a=(+f.elements.qty.value||0)*(+f.elements.cost.value||0); f.querySelector('[data-amt]').textContent=RM(Math.round(a*100)/100); }
function attach(box){
  boxes.add(box); box.classList.add('ws');
  box.addEventListener('input',e=>{ if(e.target.closest('[data-wf]')){ if(e.target.name==='nm'){ const c=cur(box); if(c.name&&!box.querySelector('[name=cost]').value) box.querySelector('[name=cost]').value=lastCost(c.name); } calc(box); } });
  box.addEventListener('change',e=>{
    const t=e.target;
    if(t.name==='bid') syncForm(box);
    if(t.dataset.m){ month=t.value; renderAll(); }
    if(t.name==='pic'){ const f=t.files[0], pv=box.querySelector('[data-pv]'); pic=null; pv.innerHTML='';
      if(f&&window.mcPrep){ pv.textContent='Memproses…'; mcPrep(f).then(m=>{ pic=m; pv.innerHTML=`<img src="${m.data}" alt="Gambar"> <button type="button" class="btn sm" data-nopic="1">✕</button>`; }).catch(err=>{ pv.textContent=err.message; }); } }
  });
  box.addEventListener('click',async e=>{
    const b=e.target.closest('button'); if(!b) return;
    if(b.dataset.r){ reason=b.dataset.r; box.querySelectorAll('.ws-ch button').forEach(x=>x.classList.toggle('on',x===b)); return; }
    if(b.dataset.nopic){ pic=null; box.querySelector('[data-pv]').innerHTML=''; box.querySelector('[name=pic]').value=''; return; }
    if(b.dataset.del){ const r=rows.get(b.dataset.del); if(!r||!confirm(`Padam rekod wastage ${r.name} ${RM(r.amt)}?`)) return;
      try{ const bt=fs.batch(); bt.delete(fs.doc('waste/'+r.id)); if(r.pic) bt.delete(fs.doc('wastePic/'+r.id)); await bt.commit(); }catch(err){ alert('Gagal: '+err.message); } return; }
    if(b.dataset.pic){ showPic(b.dataset.pic); return; }
    if(b.dataset.full){ const x=box.querySelector('[data-fl]'); x.hidden=!x.hidden; return; }
    if(b.dataset.csv){ const R=[...rows.values()].filter(r=>String(r.date).startsWith(month)).sort((a,b)=>a.at-b.at);
      const csv=[['Tarikh','Masa','Bahan','Kuantiti','Unit','Kos seunit','Nilai','Sebab','Catatan','Oleh'],...R.map(r=>[r.date,hm(r.at),r.name,r.qty,r.unit||'',(+r.cost||0).toFixed(2),(+r.amt||0).toFixed(2),r.reason,r.note||'',r.by||''])].map(x=>x.map(v=>`"${String(v).replace(/"/g,'""')}"`).join(',')).join('\n');
      if(window.download) download(`wastage-${month}.csv`,'﻿'+csv,'text/csv'); return; }
  });
  box.addEventListener('submit',async e=>{
    const f=e.target; if(!f.dataset.wf) return; e.preventDefault();
    const c=cur(box), qty=+f.elements.qty.value, cost=Math.max(0,+f.elements.cost.value||0), msg=f.querySelector('[data-msg]');
    if(!c.name){ msg.innerHTML='<span style="color:var(--bad)">Isi nama bahan.</span>'; return; }
    if(!(qty>0)){ msg.innerHTML='<span style="color:var(--bad)">Isi kuantiti.</span>'; return; }
    const btn=f.querySelector('.ok'); btn.disabled=true; msg.textContent='Menyimpan…';
    try{
      const ref=fs.collection('waste').doc(), bt=fs.batch(), now=Date.now();
      const d={date:today(),name:c.name.slice(0,60),unit:c.unit.slice(0,20),qty,cost,amt:Math.round(qty*cost*100)/100,reason,note:f.elements.note.value.trim().slice(0,120),by:who,uid:myUid,at:now};
      if(pic){ d.pic=true; bt.set(fs.doc('wastePic/'+ref.id),{...pic,at:now}); }
      bt.set(ref,d); await bt.commit();
      f.elements.qty.value=''; f.elements.note.value=''; pic=null; box.querySelector('[data-pv]').innerHTML=''; f.elements.pic.value='';
      msg.innerHTML=`<span style="color:var(--ok)">✔ Disimpan: ${E(d.name)} ${qty} ${E(d.unit)} · ${RM(d.amt)}</span>`; calc(box);
    }catch(err){ msg.innerHTML=`<span style="color:var(--bad)">Gagal: ${E(err.code==='permission-denied'?'Tiada kebenaran. Kemas kini peraturan Firebase.':err.message)}</span>`; }
    btn.disabled=false;
  });
}
async function showPic(id){
  const d=document.createElement('dialog'); d.style.cssText='max-width:640px;width:calc(100% - 24px);border:0;border-radius:16px;padding:14px;background:var(--card);color:var(--text)';
  d.innerHTML='<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px"><b>📷 Gambar wastage</b><button type="button" class="btn sm" data-x="1">Tutup</button></div><div data-b class="muted">Memuatkan…</div>';
  document.body.appendChild(d); d.addEventListener('close',()=>d.remove()); d.querySelector('[data-x]').onclick=()=>d.close(); d.showModal();
  try{ const s=await fs.doc('wastePic/'+id).get(); d.querySelector('[data-b]').innerHTML=s.exists?`<img src="${s.data().data}" alt="Gambar" style="display:block;max-width:100%;max-height:70vh;margin:0 auto;border-radius:10px">`:'Gambar tidak dijumpai.'; }
  catch(err){ d.querySelector('[data-b]').textContent='Tidak dapat membuka gambar: '+err.message; }
}
function start(name,admin){
  who=name; isAdmin=admin; fs=fs||firebase.firestore(); myUid=firebase.auth().currentUser?.uid||'';
  if(unsubW) return;
  const from=(()=>{ const d=new Date(Date.now()+8*3600e3); d.setUTCMonth(d.getUTCMonth()-13); return d.toISOString().slice(0,7)+'-01'; })();
  const fail=err=>boxes.forEach(b=>{ const l=b.querySelector('[data-ls]'); if(l) l.innerHTML=`<div class="err">Tidak dapat membaca wastage: ${E(err.code==='permission-denied'?'Tiada kebenaran — kemas kini peraturan Firebase.':err.message)}</div>`; });
  unsubB=fs.collection('bahan').onSnapshot(s=>{ s.docChanges().forEach(c=>c.type==='removed'?bahan.delete(c.doc.id):bahan.set(c.doc.id,{id:c.doc.id,...c.doc.data()})); boxes.forEach(refreshSel); },fail);
  unsubW=fs.collection('waste').where('date','>=',from).onSnapshot(s=>{ s.docChanges().forEach(c=>c.type==='removed'?rows.delete(c.doc.id):rows.set(c.doc.id,{id:c.doc.id,...c.doc.data()})); renderAll(); },fail);
}
function stop(){ if(unsubB){ unsubB(); unsubB=null; } if(unsubW){ unsubW(); unsubW=null; } rows.clear(); bahan.clear(); }
setInterval(()=>{ boxes.forEach(b=>{ const l=b.querySelector('[data-ls]'); if(l&&!b.contains(document.activeElement)) l.innerHTML=listHTML(); }); },60000); // tukar hari

/* Admin: tab Wastage */
let ownerReady=false;
window.addEventListener('alfaz:owner',()=>{
  if(ownerReady) return; ownerReady=true;
  const nav=$('#nav'); if(nav&&!nav.querySelector('[data-t="waste"]')){ const b=document.createElement('button'); b.dataset.t='waste'; b.textContent='Wastage'; nav.querySelector('[data-t="set"]').before(b); }
  const sec=document.createElement('section'); sec.id='t-waste'; sec.className='hide'; sec.innerHTML='<div class="card" id="wasteBoxO"></div>';
  $('main').appendChild(sec); attach($('#wasteBoxO')); start('Admin',true); render($('#wasteBoxO'));
  window.addEventListener('alfaz:cash',()=>renderAll());
  if(location.hash==='#waste'){ const b=$('#nav [data-t="waste"]'); b&&b.click(); }
});
/* Manager: kad dalam portal staff (selepas Closing) */
window.addEventListener('alfaz:staff',e=>{
  const me=e.detail||{}, old=$('#wasteBoxM');
  if(!me.manager){ if(old){ boxes.delete(old); old.remove(); stop(); } $('#mgrNav [data-j=wasteBoxM]')?.remove(); return; }
  if(old&&document.body.contains(old)) return;
  setTimeout(()=>{
    const after=$('#closeBoxM')||$('#shopBoxM')||document.querySelector('#gate .card'); if(!after) return;
    const c=document.createElement('div'); c.className='card'; c.id='wasteBoxM'; after.after(c); attach(c); start(me.name||'Manager',false); render(c);
    const nav=$('#mgrNav'); if(nav&&!nav.querySelector('[data-j=wasteBoxM]')){ nav.style.gridTemplateColumns='1fr 1fr';
      const b=document.createElement('button'); b.type='button'; b.className='btn'; b.style.cssText='padding:10px 4px;min-width:0'; b.dataset.j='wasteBoxM'; b.textContent='🗑 Wastage'; nav.appendChild(b); }
  },120);
});
})();
