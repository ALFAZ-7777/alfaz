/* Alfaz Sistem — HR Fasa 1 (admin): Fail pekerja, Dokumen KKM, Roster syif. Staff: nampak syif sendiri.
   Maklumat peribadi disimpan dalam rekod pekerja (state/main): dob, addr, shirt, ekName, ekRel, ekPhone, fhExp, tyExp.
   Firestore hrdoc/{id} = {emp, kind, name, data (dataURL), type, at}  — pemilik sahaja.
   Firestore roster/cfg = {shifts:[{k,n,f,t}], grace}; roster/{isnin YYYY-MM-DD} = {s:{empId:[7 kod]}, at} — staff boleh baca. */
(function(){
'use strict';
if(!window.firebase||!window.FIREBASE_CONFIG) return;
const $=s=>document.querySelector(s);
const E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const BL=['Jan','Feb','Mac','Apr','Mei','Jun','Jul','Ogo','Sep','Okt','Nov','Dis'];
const HR=['Isn','Sel','Rab','Kha','Jum','Sab','Ahd'];
const pad=n=>String(n).padStart(2,'0');
const ds=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const todayS=()=>ds(new Date());
const P=s=>{const [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d);};
const addD=(s,n)=>{const d=P(s);d.setDate(d.getDate()+n);return ds(d);};
const monday=s=>{const d=P(s), w=(d.getDay()+6)%7; d.setDate(d.getDate()-w); return ds(d);};
const dmy=s=>s?s.slice(8,10)+'/'+s.slice(5,7)+'/'+s.slice(0,4):'';
const daysTo=s=>Math.round((P(s)-P(todayS()))/864e5);
const mins=t=>{const [h,m]=String(t||'0:0').split(':').map(Number);return h*60+(m||0);};
const nid=()=>Math.random().toString(36).slice(2,10);
const DEF_SHIFTS=[{k:'P',n:'Pagi',f:'08:00',t:'16:00'},{k:'M',n:'Malam',f:'16:00',t:'00:00'}];
const KIND={ic:'🪪 Salinan IC',bank:'🏦 Penyata / kad bank',fh:'🍽 Sijil Pengendali Makanan',ty:'💉 Kad suntikan anti-tifoid',other:'📄 Lain-lain'};
const WARN_DAYS=30;

const css=document.createElement('style');
css.textContent=`
#hrBox h2{margin:0}
.hr-seg{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:10px 0 14px}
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
.rs-nav{display:flex;align-items:center;gap:8px;justify-content:space-between;margin-bottom:8px}
.rs-t{width:100%;border-collapse:separate;border-spacing:3px;table-layout:fixed}
.rs-t th{font-size:11.5px;color:var(--muted);font-weight:600;text-align:center;padding:2px 0}
.rs-t th.td{color:var(--pri)}
.rs-t td{padding:0;text-align:center}
.rs-t td.n{text-align:left;font-size:12.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding-right:2px}
.rs-c{width:100%;border:0;border-radius:7px;padding:8px 0;font-weight:800;font-size:12.5px;cursor:pointer;background:var(--bg);color:var(--muted);font-family:inherit}
.rs-c.s0{background:#e2f0e7;color:#0a5430}.rs-c.s1{background:#e8eefc;color:#1d4ed8}.rs-c.s2{background:#fdf3e3;color:#b45309}.rs-c.s3{background:#f3e8fd;color:#7e22ce}
.rs-c.R{background:var(--line);color:var(--muted)}.rs-c.C{background:#fdecec;color:#b91c1c;cursor:default}
.rs-t tfoot td{font-size:11.5px;color:var(--muted);font-weight:700}
.rs-leg{font-size:12px;color:var(--muted);display:flex;flex-wrap:wrap;gap:4px 12px;margin-top:6px;align-items:center}
.rs-leg b{display:inline-block;border-radius:5px;padding:1px 6px;margin-right:3px}
.rs-act{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}
.rs-pc{display:flex;justify-content:space-between;align-items:center;border-top:1px solid var(--line);padding:8px 0;gap:8px}
.rs-pc:first-of-type{border-top:0}
.rs-strip{display:grid;grid-template-columns:repeat(7,1fr);gap:4px;margin-top:8px}
.rs-strip div{border-radius:8px;padding:6px 0;text-align:center;font-size:11.5px;font-weight:700;background:var(--bg);color:var(--muted)}
.rs-strip div.td{outline:2px solid var(--pri)}
.rs-strip div small{display:block;font-weight:500;font-size:10.5px}
@media (max-width:560px){.hr-f{grid-template-columns:1fr}.rs-c{padding:7px 0;font-size:12px}.rs-t{border-spacing:2px}}`;
document.head.appendChild(css);

let fs=null, view='emp', cur=null, wk=monday(todayS()), CFG={shifts:DEF_SHIFTS,grace:5}, RS={}, unsubW=null, docs=[], docsFor=null, dirty=false, saveT=null;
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
  const top=`<h2>👥 HR</h2><div class="hr-seg">${[['emp','Fail pekerja'],['kkm','Dokumen KKM'],['ros','Roster syif']].map(([k,n])=>`<button type="button" data-v="${k}" class="${view===k?'on':''}">${n}</button>`).join('')}</div>`;
  box.innerHTML=top+(view==='emp'?(cur?profHTML():empListHTML()):view==='kkm'?kkmHTML():rosHTML())+'<div class="note" data-msg></div>';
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

/* ---------- Roster ---------- */
function shiftCls(k){ const i=CFG.shifts.findIndex(s=>s.k===k); return i>=0?'s'+(i%4):(k==='R'?'R':''); }
function onLeave(emp,d){ return (db.leaves||[]).some(l=>l.emp===emp&&l.status==='A'&&l.from<=d&&l.to>=d); }
function rosHTML(){
  const L=emps(), days=[...Array(7)].map((_,i)=>addD(wk,i)), T=todayS();
  const lab=`${+wk.slice(8,10)} ${BL[+wk.slice(5,7)-1]} – ${+days[6].slice(8,10)} ${BL[+days[6].slice(5,7)-1]}`;
  if(!L.length) return '<div class="empty">Tiada pekerja.</div>';
  const cnt=days.map((d,i)=>L.filter(e=>{const c=(RS[e.id]||[])[i]; return c&&c!=='R'&&!onLeave(e.id,d);}).length);
  return `<div class="rs-nav"><button class="btn sm" data-wk="-1">‹</button><div style="text-align:center"><b>${lab}</b>${wk===monday(T)?'<div class="muted" style="font-size:12px">Minggu ini</div>':`<div><a href="#" data-wk="0" style="font-size:12px">Ke minggu ini</a></div>`}</div><button class="btn sm" data-wk="1">›</button></div>
  <div style="overflow-x:auto"><table class="rs-t ks-t"><colgroup><col style="width:21%">${days.map(()=>'<col>').join('')}</colgroup>
  <thead><tr><th></th>${days.map((d,i)=>`<th class="${d===T?'td':''}">${HR[i]}<br>${+d.slice(8,10)}</th>`).join('')}</tr></thead>
  <tbody>${L.map(e=>`<tr><td class="n" title="${E(e.name)}">${E(e.name.split(' ')[0])}</td>${days.map((d,i)=>{ const c=(RS[e.id]||[])[i]||'';
    return onLeave(e.id,d)?`<td><button class="rs-c C" disabled title="Cuti diluluskan">C</button></td>`:`<td><button class="rs-c ${shiftCls(c)}" data-cell="${e.id}|${i}">${E(c)||'–'}</button></td>`;}).join('')}</tr>`).join('')}</tbody>
  <tfoot><tr><td class="n">Staff</td>${cnt.map(n=>`<td>${n}</td>`).join('')}</tr></tfoot></table></div>
  <div class="rs-leg">${CFG.shifts.map((s,i)=>`<span><b class="rs-c s${i%4}" style="width:auto">${E(s.k)}</b>${E(s.n)} ${E(s.f)}–${E(s.t)}</span>`).join('')}<span><b class="rs-c R" style="width:auto">R</b>Rehat</span><span><b class="rs-c C" style="width:auto">C</b>Cuti</span></div>
  <div class="note">Tekan kotak untuk tukar syif (${CFG.shifts.map(s=>s.k).join(' → ')} → R → kosong). Disimpan automatik; staff nampak syif mereka dalam app.</div>
  <div class="rs-act"><button class="btn" data-a="copy">Salin minggu lepas</button><button class="btn" data-a="clear">Kosongkan</button><button class="btn" data-a="cfg">⚙ Masa syif</button></div>
  ${wk===monday(T)?punchHTML(L,days.indexOf(T)):''}`;
}
function punchHTML(L,i){
  if(i<0) return '';
  const T=todayS(), now=new Date(), nowM=now.getHours()*60+now.getMinutes(), g=+CFG.grace||0;
  const rows=L.map(e=>{ const c=(RS[e.id]||[])[i]; if(!c||c==='R'||onLeave(e.id,T)) return '';
    const s=CFG.shifts.find(x=>x.k===c); if(!s) return '';
    const t=(db.times||[]).filter(x=>x.emp===e.id&&x.date===T&&x.in).sort((a,b)=>a.in.localeCompare(b.in))[0];
    const late=t?mins(t.in)-mins(s.f):0;
    const tag=t?(late>g?`<span class="tag warn">Lewat ${late} min · ${t.in}</span>`:`<span class="tag ok">Masuk ${t.in}</span>`):(nowM>mins(s.f)+g?'<span class="tag bad">Belum punch</span>':'<span class="tag">Belum mula</span>');
    return `<div class="rs-pc"><span><b>${E(e.name.split(' ')[0])}</b> <span class="muted">syif ${E(s.k)} ${E(s.f)}</span></span>${tag}</div>`; }).filter(Boolean);
  return `<div class="hr-sec"><h3>Hari ini · semakan punch</h3>${rows.length?rows.join(''):'<div class="muted">Tiada syif dijadualkan hari ini.</div>'}<div class="note">Lewat dikira selepas ${g} minit dari masa mula syif.</div></div>`;
}
function cfgDlg(){
  const dlg=$('#dlg'); let S=CFG.shifts.map(s=>({...s}));
  const draw=()=>{ $('#dlgBody').innerHTML=`<h2 style="margin-top:0">Masa syif</h2>
    ${S.map((s,i)=>`<div class="row" style="flex-wrap:nowrap;gap:6px;margin-bottom:6px"><input data-i="${i}" data-f="k" value="${E(s.k)}" maxlength="2" style="width:48px;text-align:center;font-weight:800"><input data-i="${i}" data-f="n" value="${E(s.n)}" placeholder="Nama" style="flex:1;min-width:0"><input data-i="${i}" data-f="f" type="time" value="${E(s.f)}" style="width:100px"><input data-i="${i}" data-f="t" type="time" value="${E(s.t)}" style="width:100px"><button class="btn sm bad" data-rm="${i}">✕</button></div>`).join('')}
    <button class="btn sm" data-add>+ Tambah syif</button>
    <label style="margin-top:12px;display:block">Dikira lewat selepas (minit)</label><input id="rsGrace" type="number" min="0" max="60" value="${+CFG.grace||0}" style="width:100px">
    <div class="note">Kod 1–2 huruf (contoh P, M, S). R dan C dikhaskan untuk Rehat &amp; Cuti.</div>
    <div class="row" style="margin-top:12px"><button class="btn pri" data-ok>Simpan</button><button class="btn" onclick="dlg.close()">Batal</button></div><div class="note" id="rsErr" style="color:var(--bad)"></div>`; };
  draw(); dlg.showModal();
  const b=$('#dlgBody');
  b.oninput=ev=>{ const el=ev.target; if(el.dataset.i!=null) S[+el.dataset.i][el.dataset.f]=el.dataset.f==='k'?el.value.toUpperCase().trim():el.value; };
  b.onclick=ev=>{
    if(ev.target.closest('[data-add]')){ S.push({k:'',n:'',f:'09:00',t:'17:00'}); draw(); }
    const rm=ev.target.closest('[data-rm]'); if(rm){ S.splice(+rm.dataset.rm,1); draw(); }
    if(ev.target.closest('[data-ok]')){
      const ks=S.map(s=>s.k); const bad=S.find(s=>!/^[A-Z0-9]{1,2}$/.test(s.k)||s.k==='R'||s.k==='C')||ks.some((k,i)=>ks.indexOf(k)!==i);
      if(!S.length||bad){ $('#rsErr').textContent='Setiap syif perlu kod unik 1–2 huruf (bukan R / C).'; return; }
      CFG={shifts:S,grace:Math.max(0,+$('#rsGrace').value||0)}; fs.doc('roster/cfg').set(CFG).catch(e=>alert('Gagal simpan: '+e.message)); dlg.close(); render();
    }
  };
}
function cycle(c){ const ks=CFG.shifts.map(s=>s.k).concat(['R','']); const i=ks.indexOf(c||''); return ks[(i+1)%ks.length]; }
function persistW(){ dirty=true; clearTimeout(saveT); const id=wk, data=JSON.parse(JSON.stringify(RS));
  saveT=setTimeout(()=>{ fs.doc('roster/'+id).set({s:data,at:Date.now()}).then(()=>{dirty=false;}).catch(e=>{dirty=false; msg('Gagal simpan roster: '+(e.code==='permission-denied'?'kemas kini Rules Firestore dahulu':e.message),true);}); },400); }
function watchWeek(){
  if(unsubW) unsubW(); RS={};
  const id=wk; unsubW=fs.doc('roster/'+id).onSnapshot(s=>{ if(s.metadata.hasPendingWrites||dirty||id!==wk) return; RS=(s.data()||{}).s||{}; if(view==='ros') render(); },e=>{ if(view==='ros') msg('Roster: '+(e.code==='permission-denied'?'kemas kini Rules Firestore dahulu':e.message),true); });
}

/* ---------- Tindakan ---------- */
function wire(box){
  box.addEventListener('click',async ev=>{
    const v=ev.target.closest('[data-v]'); if(v){ view=v.dataset.v; cur=null; render(); return; }
    const em=ev.target.closest('[data-emp]'); if(em){ view='emp'; cur=em.dataset.emp; docsFor=null; render(); box.scrollIntoView({block:'start'}); return; }
    const w=ev.target.closest('[data-wk]'); if(w){ ev.preventDefault(); clearTimeout(saveT); if(dirty){ dirty=false; } const n=+w.dataset.wk; wk=n?addD(wk,7*n):monday(todayS()); watchWeek(); render(); return; }
    const cell=ev.target.closest('[data-cell]');
    if(cell){ const [id,i]=cell.dataset.cell.split('|'); const r=(RS[id]||Array(7).fill('')).slice(); r[+i]=cycle(r[+i]); RS[id]=r;
      cell.textContent=r[+i]||'–'; cell.className='rs-c '+shiftCls(r[+i]); persistW(); clearTimeout(wire.rt); wire.rt=setTimeout(()=>{ if(!box.contains(document.activeElement)||document.activeElement.classList.contains('rs-c')) render(); },1500); return; }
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
    if(k==='copy'){ const prev=addD(wk,-7); try{ const s=await fs.doc('roster/'+prev).get(); const d=(s.data()||{}).s||{}; if(!Object.keys(d).length){ msg('Minggu lepas kosong.',true); return; }
      if(Object.keys(RS).some(x=>(RS[x]||[]).some(Boolean))&&!confirm('Ganti roster minggu ini dengan minggu lepas?')) return; RS=JSON.parse(JSON.stringify(d)); persistW(); render(); msg('✓ Disalin dari minggu lepas.'); }catch(e){ msg('Gagal: '+e.message,true);} }
    if(k==='clear'){ if(!confirm('Kosongkan roster minggu ini?')) return; RS={}; persistW(); render(); }
    if(k==='cfg') cfgDlg();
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
  fs.doc('roster/cfg').onSnapshot(s=>{ const d=s.data(); if(d&&Array.isArray(d.shifts)&&d.shifts.length) CFG={shifts:d.shifts,grace:d.grace??5}; if(view==='ros') render(); },()=>{});
  watchWeek(); render();
  if(typeof window.renderDash==='function'){ const o=window.renderDash; window.renderDash=function(){ const r=o.apply(this,arguments); try{dashAlert();}catch(_){} return r; }; }
  dashAlert();
  if(location.hash==='#hr'){ const b=$('#nav [data-t="hr"]'); b&&b.click(); }
});

/* ---------- Staff: syif saya ---------- */
let sReady=false;
window.addEventListener('alfaz:staff',e=>{
  const me=e.detail||{}; if(sReady||!me.empId) return; sReady=true;
  const f=firebase.firestore(), T=todayS(), w=monday(T), days=[...Array(7)].map((_,i)=>addD(w,i));
  let cfg={shifts:DEF_SHIFTS}, row=null;
  const draw=()=>{
    let c=$('#rsStaff');
    if(!row||!row.some(Boolean)){ if(c) c.remove(); return; }
    if(!c){ const pc=$('#pIn')&&$('#pIn').closest('.card'); if(!pc) return; c=document.createElement('div'); c.className='card'; c.id='rsStaff'; pc.after(c); }
    const sh=k=>cfg.shifts.find(s=>s.k===k), ti=days.indexOf(T), tk=row[ti], ts=sh(tk);
    c.innerHTML=`<h2>📅 Syif saya</h2><div style="font-size:15px">Hari ini: <b>${ts?E(ts.n)+' · '+E(ts.f)+' – '+E(ts.t):tk==='R'?'Rehat':'Tiada syif'}</b></div>
      <div class="rs-strip">${days.map((d,i)=>{const k=row[i]||'', s=sh(k), cl=s?'rs-c '+'s'+(cfg.shifts.indexOf(s)%4):(k==='R'?'rs-c R':''); return `<div class="${cl} ${d===T?'td':''}">${HR[i]}<small>${s?E(s.f):k==='R'?'Rehat':'–'}</small></div>`;}).join('')}</div>`;
  };
  f.doc('roster/cfg').get().then(s=>{ const d=s.data(); if(d&&d.shifts) cfg=d; draw(); }).catch(()=>{});
  f.doc('roster/'+w).onSnapshot(s=>{ const d=(s.data()||{}).s||{}; row=d[me.empId]||null; draw(); },()=>{});
});
})();
