/* Alfaz Sistem — Manager urus cuti staff: lulus / tolak (dengan catatan), lulus tanpa gaji jika belum layak.
   Manager tidak boleh lulus cuti sendiri. Nama & hak cuti staff dibaca dari mgr/staff (ditulis oleh admin). */
(function(){
'use strict';
if(!window.firebase||!window.FIREBASE_CONFIG) return;
const $=s=>document.querySelector(s);
const E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const LT={AL:'Tahunan',SL:'Sakit',EL:'Kecemasan',RL:'Ganti',UL:'Tanpa gaji'}, LS={P:['Menunggu','warn'],A:['Lulus','ok'],R:['Ditolak','bad']};
const dm=d=>d?d.slice(8,10)+'/'+d.slice(5,7):'';
const css=document.createElement('style');
css.textContent=`
.ml-sec{font-size:12px;font-weight:700;letter-spacing:.04em;color:var(--muted);margin:14px 2px 6px;display:flex;justify-content:space-between;align-items:center;gap:8px}
.ml-list{border:1px solid var(--line);border-radius:14px;overflow:hidden;background:var(--card)}
.ml-it{padding:10px 12px;border-top:1px solid var(--line)}
.ml-it:first-child{border-top:0}
.ml-top{display:flex;justify-content:space-between;gap:8px;align-items:center}
.ml-top b{min-width:0;overflow:hidden;text-overflow:ellipsis}
.ml-sub{font-size:13px;color:var(--muted);margin-top:2px;display:flex;flex-wrap:wrap;gap:2px 8px}
.ml-warn{font-size:12px;color:var(--warn);margin-top:4px}
.ml-btns{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}
.ml-btns .btn{padding:7px 12px}
.ml-empty{color:var(--muted);text-align:center;padding:14px;font-size:14px}
.ml-sec select{width:auto;padding:4px 8px;font-size:13px}`;
document.head.appendChild(css);

let fs=null, me=null, info={}, leaves=new Map(), unsubL=null, unsubI=null, box=null, month='';
const nm=id=>info[id]?.name||'?';
const used=(id,y)=>{ const u={AL:0,SL:0,UL:0,RL:0}; leaves.forEach(l=>{ if(l.emp===id&&l.status==='A'&&String(l.from).startsWith(y)){ u[l.type==='EL'?'AL':l.type]+=+l.days||0; } }); return u; };
const rlLeft=id=>{ const e=info[id]; let n=+(e&&e.rl)||0; leaves.forEach(l=>{ if(l.emp===id&&l.type==='RL'&&l.status==='A') n-=+l.days||0; }); return n; };
function warn(l){
  if(l.status==='P'&&l.type==='RL'){ const n=rlLeft(l.emp); return l.days>n?`⚠ Baki cuti ganti tidak cukup (baki ${n} hari)`:''; }
  if(l.status!=='P'||!(l.type==='AL'||l.type==='EL')) return '';
  const e=info[l.emp]; if(!e) return '';
  if(e.alFrom&&l.from<e.alFrom) return `⚠ Belum layak cuti tahunan (mulai ${dm(e.alFrom)})`;
  const u=used(l.emp,l.from.slice(0,4)); if(u.AL+l.days>(+e.al||0)) return `⚠ Baki cuti tahunan tidak cukup (baki ${(+e.al||0)-u.AL} hari)`;
  return '';
}
const errTxt=err=>err.code==='permission-denied'?'Tiada kebenaran. Kemas kini peraturan Firebase (firestore.rules).':err.message;
function item(l,act){
  const [s,c]=LS[l.status]||['?',''], w=warn(l), own=l.emp===me.empId, e=info[l.emp], y=String(l.from).slice(0,4), u=used(l.emp,y);
  const al=l.type==='AL'||l.type==='EL'||l.type==='RL';
  return `<div class="ml-it"><div class="ml-top"><b>${E(nm(l.emp))}</b><span class="tag ${c}">${s}</span></div>
    <div class="ml-sub"><span>${LT[l.type]||''}${l.converted?' (asal: '+(LT[l.converted]||'')+')':''}</span><span>· ${dm(l.from)}${l.to!==l.from?'–'+dm(l.to):''}</span><span>· ${l.days} hari</span>${l.reason?`<span>· “${E(l.reason)}”</span>`:''}</div>
    ${act&&e?`<div class="ml-sub"><span>Baki: Tahunan ${(+e.al||0)-u.AL}/${+e.al||0} · Sakit ${(+e.sl||0)-u.SL}/${+e.sl||0}${+e.rl?` · Ganti ${rlLeft(l.emp)}`:''}</span></div>`:''}
    ${w?`<div class="ml-warn">${E(w)}</div>`:''}
    ${l.mc&&window.mcBtn?`<div class="ml-btns" style="margin-top:6px">${mcBtn(l)}</div>`:(l.type==='SL'&&l.status==='P'?'<div class="ml-warn">⚠ Tiada MC dimuat naik</div>':'')}
    ${window.partNote&&partNote(l)?`<div class="ml-warn">${E(partNote(l))}</div>`:''}
    ${l.remark?`<div class="ml-sub"><span>💬 ${E(l.remark)}</span></div>`:''}
    ${l.decBy&&l.status!=='P'?`<div class="ml-sub"><span>${l.status==='A'?'Diluluskan':'Ditolak'} oleh ${E(l.decBy)}</span></div>`:''}
    ${act?(own?'<div class="ml-sub" style="margin-top:6px"><span>Cuti anda sendiri — perlu diluluskan oleh admin.</span></div>'
      :`<div class="ml-btns">${al&&w?`<button type="button" class="btn sm ok" data-up="${l.id}">Lulus tanpa gaji</button>`:''}<button type="button" class="btn sm ${al&&w?'':'ok'}" data-ok="${l.id}">Lulus</button>${al&&!w?`<button type="button" class="btn sm" data-up="${l.id}">Tanpa gaji</button>`:''}<button type="button" class="btn sm bad" data-no="${l.id}">Tolak</button></div>`):''}</div>`;
}
function render(){
  if(!box) return;
  const all=[...leaves.values()], pend=all.filter(l=>l.status==='P').sort((a,b)=>String(a.from).localeCompare(b.from));
  const months=[...new Set(all.map(l=>String(l.from).slice(0,7)))].sort().reverse();
  if(!month) month=new Date(Date.now()+8*3600e3).toISOString().slice(0,7);
  if(!months.includes(month)) months.unshift(month);
  const done=all.filter(l=>l.status!=='P'&&String(l.from).startsWith(month)).sort((a,b)=>String(b.from).localeCompare(a.from));
  box.innerHTML=`<h2 style="margin:0 0 6px">📅 Cuti staff</h2>
    <div class="ml-sec"><span>MENUNGGU KELULUSAN (${pend.length})</span></div>
    ${pend.length?`<div class="ml-list">${pend.map(l=>item(l,true)).join('')}</div>`:'<div class="ml-empty">Tiada permohonan menunggu. 👍</div>'}
    <div class="ml-sec"><span>SEMUA PERMOHONAN</span><select data-m="1" aria-label="Bulan">${months.map(m=>`<option value="${m}" ${m===month?'selected':''}>${m.slice(5)}/${m.slice(0,4)}</option>`).join('')}</select></div>
    ${done.length?`<div class="ml-list">${done.map(l=>item(l,false)).join('')}</div>`:'<div class="ml-empty">Tiada cuti bulan ini.</div>'}`;
}
// Tetingkap catatan (sama seperti admin)
function askRemark(title,appr){ return new Promise(res=>{
  const d=document.createElement('dialog'); d.style.cssText='max-width:420px;width:calc(100% - 32px);border:0;border-radius:16px;padding:18px;background:var(--card);color:var(--text)';
  d.innerHTML=`<h3 style="margin-top:0">${E(title)}</h3>${appr?apprHTML(appr):''}<label for="mlTxt">Catatan untuk staff (pilihan)</label><textarea id="mlTxt" maxlength="200" rows="3" style="width:100%"></textarea>
    <div class="row" style="margin-top:12px"><button class="btn pri" id="mlOk">Sahkan</button><button class="btn" id="mlNo">Batal</button></div>`;
  document.body.appendChild(d); let done=false; const fin=v=>{ if(done) return; done=true; d.close(); d.remove(); res(v); };
  d.addEventListener('close',()=>fin(null)); d.querySelector('#mlOk').onclick=()=>{ const t=d.querySelector('#mlTxt').value.trim(); if(!appr) return fin(t); const a=apprRead(appr); if(a.err) return; fin({remark:t,...a}); }; d.querySelector('#mlNo').onclick=()=>fin(null);
  d.showModal(); if(appr) apprWire(appr); else d.querySelector('#mlTxt').focus();
});}
async function decide(id,kind){
  const l=leaves.get(id); if(!l) return;
  const sum=`${nm(l.emp)} · ${LT[l.type]} · ${l.days} hari`;
  const r=await askRemark((kind==='ok'?'Luluskan cuti: ':kind==='up'?'Lulus sebagai tanpa gaji: ':'Tolak cuti: ')+sum,kind==='no'?null:l); if(r===null) return;
  const p={status:kind==='no'?'R':'A',remark:kind==='no'?r:r.remark,decBy:me.name||'Manager',decAt:Date.now()};
  if(kind!=='no'){ const x={...l}; apprApply(x,r); ['from','to','half','days','reqFrom','reqTo','reqDays','reqHalf'].forEach(k=>{ if(x[k]!==undefined&&x[k]!==l[k]) p[k]=x[k]; }); }
  if(kind==='up'){ p.type='UL'; p.converted=l.type; }
  try{ await fs.doc('leaves/'+id).update(p); }catch(err){ alert('Gagal: '+errTxt(err)); }
}
function start(){
  fs=fs||firebase.firestore();
  if(unsubL) return;
  const fail=err=>{ if(box) box.innerHTML=`<h2 style="margin:0 0 6px">📅 Cuti staff</h2><div class="err">Tidak dapat membaca cuti staff: ${E(errTxt(err))}</div>`; };
  unsubI=fs.doc('mgr/staff').onSnapshot(s=>{ info=(s.exists&&s.data().emps)||{}; render(); },fail);
  unsubL=fs.collection('leaves').onSnapshot(s=>{ s.docChanges().forEach(c=>c.type==='removed'?leaves.delete(c.doc.id):leaves.set(c.doc.id,{...c.doc.data(),id:c.doc.id})); render(); },fail);
}
function stop(){ if(unsubL){ unsubL(); unsubL=null; } if(unsubI){ unsubI(); unsubI=null; } leaves.clear(); }
window.addEventListener('alfaz:staff',e=>{
  me=e.detail||{}; const old=$('#leaveBoxM');
  if(!me.manager){ if(old){ old.remove(); box=null; stop(); } $('#mgrNav [data-j=leaveBoxM]')?.remove(); return; }
  if(old&&document.body.contains(old)){ render(); return; }
  setTimeout(()=>{
    const after=$('#closeBoxM')||$('#shopBoxM')||document.querySelector('#gate .card'); if(!after) return;
    box=document.createElement('div'); box.className='card'; box.id='leaveBoxM'; after.after(box);
    box.addEventListener('click',ev=>{ const t=ev.target.closest('button'); if(!t) return;
      if(t.dataset.ok) decide(t.dataset.ok,'ok'); else if(t.dataset.up) decide(t.dataset.up,'up'); else if(t.dataset.no) decide(t.dataset.no,'no'); });
    box.addEventListener('change',ev=>{ if(ev.target.dataset.m){ month=ev.target.value; render(); } });
    render(); start();
    // butang lompat di atas portal
    const nav=$('#mgrNav'); if(nav&&!nav.querySelector('[data-j=leaveBoxM]')){ nav.style.gridTemplateColumns='1fr 1fr 1fr';
      const b=document.createElement('button'); b.type='button'; b.className='btn'; b.style.cssText='padding:10px 4px;min-width:0'; b.dataset.j='leaveBoxM'; b.textContent='📅 Cuti'; nav.appendChild(b); }
  },50);
});
})();
