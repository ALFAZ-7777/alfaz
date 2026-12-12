/* Alfaz Sistem — HR (admin): Fail pekerja, Dokumen KKM.
   Maklumat peribadi disimpan dalam rekod pekerja (state/main): dob, addr, shirt, ekName, ekRel, ekPhone, fhExp, tyExp.
   Firestore hrdoc/{id} = {emp, kind, name, data (dataURL), type, at}  — pemilik sahaja.
 */
(function(){
'use strict';
if(!window.firebase||!window.FIREBASE_CONFIG) return;
const $=s=>document.querySelector(s);
const E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const BL=['Jan','Feb','Mac','Apr','Mei','Jun','Jul','Ogo','Sep','Okt','Nov','Dis'];
const pad=n=>String(n).padStart(2,'0');
const ds=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const todayS=()=>ds(new Date());
const P=s=>{const [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d);};
const dmy=s=>s?s.slice(8,10)+'/'+s.slice(5,7)+'/'+s.slice(0,4):'';
const daysTo=s=>Math.round((P(s)-P(todayS()))/864e5);
const nid=()=>Math.random().toString(36).slice(2,10);
const KIND={ic:'🪪 Salinan IC',bank:'🏦 Penyata / kad bank',fh:'🍽 Sijil Pengendali Makanan',ty:'💉 Kad suntikan anti-tifoid',other:'📄 Lain-lain'};
const WARN_DAYS=30;

const css=document.createElement('style');
css.textContent=`
#hrBox h2{margin:0}
.hr-seg{display:grid;grid-template-columns:repeat(2,1fr);gap:6px;margin:10px 0 14px}
.hr-seg button{padding:9px 4px;font-weight:600;border:1px solid var(--line);background:var(--card);color:var(--text);border-radius:10px;cursor:pointer}
.hr-seg button.on{background:var(--pri);border-color:var(--pri);color:#fff}
.hr-it{display:flex;gap:10px;align-items:center;border-top:1px solid var(--line);padding:10px 2px;cursor:pointer}
.hr-it:first-child{border-top:0}
.hr-av{width:38px;height:38px;border-radius:50%;background:var(--pri-soft);color:var(--pri);display:flex;align-items:center;justify-content:center;font-weight:800;flex:none}
.hr-it .nm{font-weight:700}.hr-it .sb{font-size:12.5px;color:var(--muted);display:flex;flex-wrap:wrap;gap:4px 8px;align-items:center}
.hr-list{border:1px solid var(--line);border-radius:14px;padding:0 12px}
.hr-sec{border:1px solid var(--line);border-radius:14px;padding:12px;margin-top:12px}
.hr-sec h3{margin:0 0 6px;font-size:15px}
.hr-f{display:grid;grid-template-columns:1fr 1fr;gap:2px 12px}.hr-f .w{grid-column:1/-1}.hr-f label{margin-top:8px;display:block}
.hr-doc{display:flex;justify-content:space-between;align-items:center;gap:8px;border-top:1px solid var(--line);padding:8px 0}
.hr-doc:first-of-type{border-top:0}
.hr-alert{border-radius:12px;padding:10px 12px;font-size:13.5px;margin-bottom:10px;background:var(--bad-soft);color:var(--bad);border:1px solid color-mix(in srgb,var(--bad) 30%,transparent)}
.hr-alert.ok{background:var(--ok-soft);color:var(--ok);border-color:color-mix(in srgb,var(--ok) 30%,transparent)}
.hr-k{display:flex;justify-content:space-between;align-items:center;gap:8px;border-top:1px solid var(--line);padding:9px 2px;cursor:pointer}
.hr-k:first-child{border-top:0}.hr-k .sb{font-size:12.5px;color:var(--muted)}
@media (max-width:560px){.hr-f{grid-template-columns:1fr}}`;
document.head.appendChild(css);

let fs=null, view='emp', cur=null, docs=[], docsFor=null;
const emps=()=>(db.employees||[]).slice().sort((a,b)=>a.name.localeCompare(b.name));
const ini=n=>String(n||'?').trim().split(/\s+/).filter(w=>!/^(bin|binti|bt|b)$/i.test(w)).slice(0,2).map(w=>w[0]).join('').toUpperCase();
function tenure(s){ if(!s) return ''; let m=(new Date().getFullYear()-+s.slice(0,4))*12+(new Date().getMonth()+1-+s.slice(5,7)); if(new Date().getDate()<+s.slice(8,10)) m--; if(m<0) return 'belum mula'; const y=Math.floor(m/12); return (y?y+' thn ':'')+(m%12)+' bln'; }
function age(s){ if(!s) return ''; const t=new Date(); let a=t.getFullYear()-+s.slice(0,4); if(t.getMonth()+1<+s.slice(5,7)||(t.getMonth()+1==+s.slice(5,7)&&t.getDate()<+s.slice(8,10))) a--; return a; }
// status dokumen KKM: [kelas tag, label, susunan]
function kst(exp){ if(!exp) return ['bad','Tiada',0]; const d=daysTo(exp); if(d<0) return ['bad','Tamat '+(-d)+' hari',1]; if(d<=WARN_DAYS) return ['warn',d+' hari lagi',2]; return ['ok','Sah',3]; }
function kkmIssues(){ let bad=0,warn=0; emps().forEach(e=>['fhExp','tyExp'].forEach(k=>{const c=kst(e[k])[0]; if(c==='bad') bad++; else if(c==='warn') warn++;})); return {bad,warn}; }
window.hrKkmIssues=kkmIssues;

/* ---------- Paparan utama ---------- */
function render(){
  const box=$('#hrBox'); if(!box) return;
  const top=`<h2>👥 HR</h2><div class="hr-seg">${[['emp','Fail pekerja'],['kkm','Dokumen KKM']].map(([k,n])=>`<button type="button" data-v="${k}" class="${view===k?'on':''}">${n}</button>`).join('')}</div>`;
  box.innerHTML=top+(view==='emp'?(cur?profHTML():empListHTML()):kkmHTML())+'<div class="note" data-msg></div>';
  if(view==='emp'&&cur) loadDocs(cur);
}
function msg(t,bad){ const m=$('#hrBox [data-msg]'); if(m){ m.textContent=t; m.style.color=bad?'var(--bad)':'var(--ok)'; clearTimeout(msg.t); msg.t=setTimeout(()=>{ if(m.isConnected) m.textContent=''; },4000);} }

function empListHTML(){
  const L=emps(); if(!L.length) return '<div class="empty">Tiada pekerja. Tambah di tab Pekerja.</div>';
  return `<div class="hr-list">${L.map(e=>{ const a=kst(e.fhExp), b=kst(e.tyExp), miss=[!e.ekPhone&&'waris',!e.addr&&'alamat'].filter(Boolean);
    return `<div class="hr-it" data-emp="${e.id}"><div class="hr-av">${E(ini(e.name))}</div><div style="min-width:0;flex:1"><div class="nm">${E(e.name)}</div>
      <div class="sb"><span>${E(e.pos||'—')}</span>${e.start?`<span>· ${tenure(e.start)}</span>`:''}
      ${a[0]!=='ok'?`<span class="tag ${a[0]}">Sijil makanan: ${a[1]}</span>`:''}${b[0]!=='ok'?`<span class="tag ${b[0]}">Tifoid: ${b[1]}</span>`:''}
      ${miss.length?`<span class="tag">Belum isi: ${miss.join(', ')}</span>`:''}</div></div><span class="muted">›</span></div>`;}).join('')}</div>`;
}
function profHTML(){
  const e=db.employees.find(x=>x.id===cur); if(!e){ cur=null; return empListHTML(); }
  const v=k=>E(e[k]||''), a=kst(e.fhExp), b=kst(e.tyExp);
  return `<button class="btn sm" data-a="back">‹ Semua pekerja</button>
  <div class="hr-sec" style="display:flex;gap:12px;align-items:center"><div class="hr-av" style="width:54px;height:54px;font-size:20px">${E(ini(e.name))}</div>
    <div><b style="font-size:16px">${E(e.name)}</b><div class="muted">${E(typeof empNo==='function'?empNo(e):'')} · ${E(e.pos||'—')}</div>${e.start?`<span class="tag ok">Mula ${dmy(e.start)} · ${tenure(e.start)}</span>`:'<span class="tag warn">Tarikh mula belum diisi</span>'}</div></div>
  <form id="hrProf">
  <div class="hr-sec"><h3>Peribadi</h3><div class="hr-f">
    <div><label>No. K/P</label><input value="${v('ic')}" disabled title="Ubah di tab Pekerja"></div>
    <div><label>Tarikh lahir${e.dob?' ('+age(e.dob)+' thn)':''}</label><input type="date" name="dob" value="${v('dob')}"></div>
    <div><label>Telefon</label><input name="phone" type="tel" value="${v('phone')}"></div>
    <div><label>Saiz baju</label><select name="shirt">${['','XS','S','M','L','XL','2XL','3XL'].map(s=>`<option${s===(e.shirt||'')?' selected':''}>${s}</option>`).join('')}</select></div>
    <div class="w"><label>Alamat</label><textarea name="addr" rows="2">${v('addr')}</textarea></div>
  </div></div>
  <div class="hr-sec"><h3>Waris kecemasan</h3><div class="hr-f">
    <div><label>Nama</label><input name="ekName" value="${v('ekName')}"></div>
    <div><label>Hubungan</label><input name="ekRel" value="${v('ekRel')}" placeholder="Bapa / ibu / suami / isteri"></div>
    <div class="w"><label>Telefon waris</label><div class="row" style="flex-wrap:nowrap"><input name="ekPhone" type="tel" value="${v('ekPhone')}" style="flex:1">${e.ekPhone?`<a class="btn" href="tel:${E(String(e.ekPhone).replace(/[^\d+]/g,''))}">📞 Hubungi</a>`:''}</div></div>
  </div></div>
  <div class="hr-sec"><h3>Dokumen wajib KKM</h3><div class="hr-f">
    <div><label>Sijil Pengendali Makanan — tamat <span class="tag ${a[0]}">${a[1]}</span></label><input type="date" name="fhExp" value="${v('fhExp')}"></div>
    <div><label>Suntikan anti-tifoid — tamat <span class="tag ${b[0]}">${b[1]}</span></label><input type="date" name="tyExp" value="${v('tyExp')}"></div>
  </div><div class="note">Amaran keluar ${WARN_DAYS} hari sebelum tamat. Simpan gambar sijil di bahagian Dokumen di bawah.</div></div>
  <div class="row" style="margin-top:12px"><button class="btn pri">💾 Simpan</button></div>
  </form>
  <div class="hr-sec"><h3>Dokumen disimpan</h3><div id="hrDocs"><div class="muted">Memuatkan…</div></div>
    <div class="row" style="margin-top:10px;flex-wrap:wrap;gap:8px"><select id="hrKind" style="width:auto;flex:1;min-width:180px">${Object.entries(KIND).map(([k,n])=>`<option value="${k}">${n}</option>`).join('')}</select><button class="btn" data-a="up">📷 Muat naik</button></div>
    <div class="note">Gambar dikecilkan automatik. JPG/PNG atau PDF kecil.</div></div>`;
}
function loadDocs(id){
  const box=$('#hrDocs'); if(!box) return;
  const show=()=>{ const b=$('#hrDocs'); if(!b) return;
    b.innerHTML=docs.length?docs.slice().sort((x,y)=>(y.at||0)-(x.at||0)).map(d=>`<div class="hr-doc"><div><b>${KIND[d.kind]||E(d.kind)}</b><div class="muted" style="font-size:12px">${new Date(d.at).toLocaleDateString('ms-MY')}</div></div><div class="row" style="gap:6px"><button class="btn sm" data-doc="${d.id}">Lihat</button><button class="btn sm bad" data-deldoc="${d.id}">Padam</button></div></div>`).join(''):'<div class="muted">Tiada dokumen lagi.</div>'; };
  if(docsFor===id) return show();
  docsFor=id; docs=[];
  fs.collection('hrdoc').where('emp','==',id).get().then(q=>{ if(docsFor!==id) return; docs=q.docs.map(d=>({id:d.id,...d.data()})); show(); })
    .catch(e=>{ const b=$('#hrDocs'); if(b) b.innerHTML='<div class="err">Gagal memuatkan dokumen: '+E(e.code==='permission-denied'?'kemas kini Rules Firestore dahulu':e.message)+'</div>'; });
}
function viewDoc(d){
  const dlg=$('#dlg'); $('#dlgBody').innerHTML=`<div class="row" style="justify-content:space-between;margin-bottom:10px"><b>${KIND[d.kind]||''}</b><button class="btn" onclick="dlg.close()">Tutup</button></div>`+
    (d.type==='application/pdf'?`<iframe src="${d.data}" style="width:100%;height:70vh;border:0"></iframe>`:`<img src="${d.data}" alt="" style="max-width:100%;border-radius:8px">`);
  dlg.showModal();
}

function kkmHTML(){
  const L=emps(); if(!L.length) return '<div class="empty">Tiada pekerja.</div>';
  const {bad,warn}=kkmIssues();
  const list=(k,t)=>`<div class="hr-sec"><h3>${t}</h3>${L.map(e=>({e,s:kst(e[k])})).sort((a,b)=>a.s[2]-b.s[2]||a.e.name.localeCompare(b.e.name)).map(({e,s})=>
    `<div class="hr-k" data-emp="${e.id}"><div><b>${E(e.name)}</b><div class="sb">${e[k]?'Tamat '+dmy(e[k]):'Belum direkod'}</div></div><span class="tag ${s[0]}">${s[1]}</span></div>`).join('')}</div>`;
  return `${bad||warn?`<div class="hr-alert">⚠ ${bad?`<b>${bad} dokumen tamat / tiada</b>`:''}${bad&&warn?' & ':''}${warn?`<b>${warn} hampir tamat</b>`:''}. Kedai boleh disaman semasa pemeriksaan KKM.</div>`:'<div class="hr-alert ok">✔ Semua dokumen KKM staff sah.</div>'}
  ${list('fhExp','🍽 Sijil Pengendali Makanan')}${list('tyExp','💉 Suntikan anti-tifoid')}
  <div class="note">Tekan nama staff untuk kemas kini tarikh tamat &amp; simpan gambar sijil.</div>`;
}

/* ---------- Tindakan ---------- */
function wire(box){
  box.addEventListener('click',async ev=>{
    const v=ev.target.closest('[data-v]'); if(v){ view=v.dataset.v; cur=null; render(); return; }
    const em=ev.target.closest('[data-emp]'); if(em){ view='emp'; cur=em.dataset.emp; docsFor=null; render(); box.scrollIntoView({block:'start'}); return; }
    const dv=ev.target.closest('[data-doc]'); if(dv){ const d=docs.find(x=>x.id===dv.dataset.doc); if(d) viewDoc(d); return; }
    const dd=ev.target.closest('[data-deldoc]'); if(dd){ if(!confirm('Padam dokumen ini?')) return; try{ await fs.doc('hrdoc/'+dd.dataset.deldoc).delete(); docs=docs.filter(x=>x.id!==dd.dataset.deldoc); loadDocs(cur); }catch(e){ alert('Gagal padam: '+e.message);} return; }
    const a=ev.target.closest('[data-a]'); if(!a) return; const k=a.dataset.a;
    if(k==='back'){ cur=null; render(); }
    if(k==='up'){ const kind=$('#hrKind').value, id=cur, inp=document.createElement('input'); inp.type='file'; inp.accept='image/*,application/pdf';
      inp.onchange=async()=>{ const f=inp.files[0]; if(!f) return; a.disabled=true; a.textContent='Memuat naik…';
        try{ const m=await window.mcPrep(f); const ref=fs.collection('hrdoc').doc(); const rec={emp:id,kind,name:f.name.slice(0,80),...m,at:Date.now()}; await ref.set(rec); docs.push({id:ref.id,...rec}); msg('✓ Dokumen disimpan.'); }
        catch(e){ msg('Gagal: '+(e.code==='permission-denied'?'kemas kini Rules Firestore dahulu':(e.message||e)),true); }
        a.disabled=false; a.textContent='📷 Muat naik'; loadDocs(id); };
      inp.click(); }
  });
  box.addEventListener('submit',ev=>{
    if(ev.target.id!=='hrProf') return; ev.preventDefault();
    const f=Object.fromEntries(new FormData(ev.target)), e=db.employees.find(x=>x.id===cur); if(!e) return;
    ['dob','phone','shirt','addr','ekName','ekRel','ekPhone','fhExp','tyExp'].forEach(k=>{ const v=String(f[k]??'').trim(); if(v) e[k]=v; else delete e[k]; });
    save(); if(typeof window.render==='function') window.render(); render(); msg('✓ Disimpan.');
  });
}

/* ---------- Dashboard: amaran KKM ---------- */
function dashAlert(){
  const host=$('#t-dash'); if(!host) return;
  let c=$('#hrDash'); const {bad,warn}=kkmIssues();
  if(!bad&&!warn){ if(c) c.remove(); return; }
  if(!c){ c=document.createElement('div'); c.id='hrDash'; c.className='hr-alert'; c.style.cssText='cursor:pointer;margin-bottom:12px'; host.prepend(c);
    c.onclick=()=>{ view='kkm'; cur=null; const b=$('#nav [data-t="hr"]'); b&&b.click(); }; }
  c.innerHTML=`⚠ <b>Dokumen KKM:</b> ${bad?bad+' tamat / tiada':''}${bad&&warn?' · ':''}${warn?warn+' hampir tamat':''} — <u>semak</u>`;
}

let ready=false;
window.addEventListener('alfaz:owner',()=>{
  if(ready) return; ready=true; fs=firebase.firestore();
  const nav=$('#nav'); if(nav&&!nav.querySelector('[data-t="hr"]')){ const b=document.createElement('button'); b.dataset.t='hr'; b.textContent='HR'; nav.querySelector('[data-t="emp"]').after(b); }
  const sec=document.createElement('section'); sec.id='t-hr'; sec.className='hide'; sec.innerHTML='<div class="card" id="hrBox"></div>';
  $('main').appendChild(sec); wire($('#hrBox'));
  nav&&nav.addEventListener('click',ev=>{ if(ev.target.closest('[data-t="hr"]')) render(); });
  render();
  if(typeof window.renderDash==='function'){ const o=window.renderDash; window.renderDash=function(){ const r=o.apply(this,arguments); try{dashAlert();}catch(_){} return r; }; }
  dashAlert();
  if(location.hash==='#hr'){ const b=$('#nav [data-t="hr"]'); b&&b.click(); }
});

})();
