/* Alfaz Sistem — HR (admin): Fail pekerja, Dokumen KKM.
   Maklumat peribadi disimpan dalam rekod pekerja (state/main): dob, addr, shirt, ekName, ekRel, ekPhone, fhExp, tyExp.
   Firestore hrdoc/{id} = {emp, kind, name, data (dataURL), type, at}  — pemilik sahaja.
   Fasa 2: hrlog/{id} = {emp, date, type, note, at} (disiplin, pemilik sahaja);
   pinjaman dalam rekod pekerja e.loans = [{id, kind:'adv'|'loan', amt, per, sm, sh, note, date}] (dipotong dalam payroll);
   loanreq/{id} = {emp, name, amt, note, status P|A|R, at} (staff mohon ambil gaji awal);
   stdoc/{id} = {emp, kind:'slip'|'surat', title, html, net, at} — staff baca dokumen sendiri (slip diterbit bila tanda dibayar).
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
.hr-seg{display:grid;grid-template-columns:repeat(auto-fill,minmax(128px,1fr));gap:6px;margin:10px 0 14px}
.hr-seg button{padding:9px 4px;font-weight:600;border:1px solid var(--line);background:var(--card);color:var(--text);border-radius:10px;cursor:pointer}
.hr-seg button.on{background:var(--pri);border-color:var(--pri);color:#fff}
.hr-it{display:flex;gap:10px;align-items:center;border-top:1px solid var(--line);padding:10px 2px;cursor:pointer}
.hr-it:first-child{border-top:0}
.hr-av{width:38px;height:38px;border-radius:50%;background:var(--pri-soft);color:var(--pri);display:flex;align-items:center;justify-content:center;font-weight:800;flex:none}
.hr-it .nm{font-weight:700}.hr-it .sb{font-size:12.5px;color:var(--muted);display:flex;flex-wrap:wrap;gap:4px 8px;align-items:center}
.hr-list{border:1px solid var(--line);border-radius:14px;padding:0 12px}
.dg-box{border:1px solid #fcd34d;background:linear-gradient(135deg,color-mix(in srgb,#f59e0b 10%,var(--card,#fff)),color-mix(in srgb,#fcd34d 16%,var(--card,#fff)));border-radius:14px;padding:12px;margin-bottom:12px}
.dg-h{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px}
.dg-set{display:flex;gap:6px}.dg-set input{flex:1;min-width:0}
.dg-r{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:8px 0;border-top:1px solid color-mix(in srgb,#f59e0b 30%,transparent);font-size:14px}
.dg-m{padding:7px 0 0;cursor:pointer}.dg-m small{display:block;color:var(--muted);font-size:12px}
.dg-r small{display:block;color:var(--muted);font-size:12px}
.dg-st{border-radius:12px;padding:10px 12px;margin:6px 0 10px;font-size:13.5px;border:1px solid #fcd34d;background:color-mix(in srgb,#f59e0b 12%,transparent)}
.dg-st.ok{border-color:color-mix(in srgb,var(--ok) 45%,transparent);background:var(--ok-soft)}
.dg-st b{font-size:15.5px}.dg-bar{height:8px;border-radius:99px;background:color-mix(in srgb,var(--muted) 25%,transparent);margin:8px 0 4px;overflow:hidden}.dg-bar i{display:block;height:100%;background:#f59e0b;border-radius:99px}
.hr-sec{border:1px solid var(--line);border-radius:14px;padding:12px;margin-top:12px}
.hr-sec h3{margin:0 0 6px;font-size:15px}
.hr-f{display:grid;grid-template-columns:1fr 1fr;gap:2px 12px}.hr-f .w{grid-column:1/-1}.hr-f label{margin-top:8px;display:block}
.hr-doc{display:flex;justify-content:space-between;align-items:center;gap:8px;border-top:1px solid var(--line);padding:8px 0}
.hr-doc:first-of-type{border-top:0}
.hr-alert{border-radius:12px;padding:10px 12px;font-size:13.5px;margin-bottom:10px;background:var(--bad-soft);color:var(--bad);border:1px solid color-mix(in srgb,var(--bad) 30%,transparent)}
.hr-alert.ok{background:var(--ok-soft);color:var(--ok);border-color:color-mix(in srgb,var(--ok) 30%,transparent)}
.hr-k{display:flex;justify-content:space-between;align-items:center;gap:8px;border-top:1px solid var(--line);padding:9px 2px;cursor:pointer}
.hr-k:first-child{border-top:0}.hr-k .sb{font-size:12.5px;color:var(--muted)}
.hr-sum{display:flex;justify-content:space-between;align-items:center;gap:8px;border-top:1px solid var(--line);padding:9px 2px;flex-wrap:wrap}
.hr-sum:first-of-type{border-top:0}.hr-sum[data-a]{cursor:pointer;border-radius:8px}.hr-sum[data-a]:active{background:var(--bg)}.hr-plus{color:var(--pri);font-weight:700;margin-left:4px}.hr-sum .ch{display:flex;gap:4px;flex-wrap:wrap}
.hr-hero{background:#0a5430;color:#fff;border-radius:14px;padding:14px 16px;margin-bottom:12px}.hr-hero .big{font-size:26px;font-weight:800}
.hr-bar{height:7px;border-radius:5px;background:var(--line);overflow:hidden;margin-top:5px;max-width:240px}.hr-bar i{display:block;height:100%;background:var(--pri)}
.hr-tools{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.hr-sug{background:var(--warn-soft);color:var(--warn);border-radius:10px;padding:6px 10px;font-size:12.5px;margin-top:4px;width:100%}
.sd-it{display:flex;justify-content:space-between;align-items:center;gap:8px;border-top:1px solid var(--line);padding:9px 0}
.sd-it:first-of-type{border-top:0}
@media (max-width:560px){.hr-f{grid-template-columns:1fr}.hr-seg{grid-template-columns:repeat(3,1fr)}.hr-seg button{font-size:13px;padding:9px 2px}}`;
document.head.appendChild(css);

let fs=null, view='emp', cur=null, docs=[], docsFor=null, LOG=[], REQ=[], dfil='';
const DT={lewat:['Lewat','warn'],ponteng:['Tidak hadir','bad'],amaran:['Amaran','bad'],salah:['Salah laku','bad'],baik:['Pujian','ok']};
const ym=()=>todayS().slice(0,7);
const empOf=id=>(db.employees||[]).find(x=>x.id===id);
// Maklumat yang staff boleh isi sendiri (profile/{empId}); disalin ke rekod pekerja
const PF=['ic','phone','dob','addr','shirt','ekName','ekRel','ekPhone','bank','epfNo','socsoNo','fhExp','tyExp'];
let PROF={}, profLoaded=false, mirT=null;
const emps=()=>(db.employees||[]).filter(e=>!e.end||e.end>=todayS()).sort((a,b)=>a.name.localeCompare(b.name)); // staff aktif sahaja (bekas staff di Masuk & berhenti)
const ini=n=>String(n||'?').trim().split(/\s+/).filter(w=>!/^(bin|binti|bt|b)$/i.test(w)).slice(0,2).map(w=>w[0]).join('').toUpperCase();
function tenure(s){ if(!s) return ''; let m=(new Date().getFullYear()-+s.slice(0,4))*12+(new Date().getMonth()+1-+s.slice(5,7)); if(new Date().getDate()<+s.slice(8,10)) m--; if(m<0) return 'belum mula'; const y=Math.floor(m/12); return (y?y+' thn ':'')+(m%12)+' bln'; }
function age(s){ if(!s) return ''; const t=new Date(); let a=t.getFullYear()-+s.slice(0,4); if(t.getMonth()+1<+s.slice(5,7)||(t.getMonth()+1==+s.slice(5,7)&&t.getDate()<+s.slice(8,10))) a--; return a; }
// status dokumen KKM: [kelas tag, label, susunan]
function kst(exp){ if(!exp) return ['bad','Tiada',0]; const d=daysTo(exp); if(d<0) return ['bad','Tamat '+(-d)+' hari',1]; if(d<=WARN_DAYS) return ['warn',d+' hari lagi',2]; return ['ok','Sah',3]; }
// Sijil Pengendali Makanan sah seumur hidup: fhExp = 'Ada' / 'Belum ada' (rekod lama: tarikh = ada)
function fhSt(v){ if(!v) return ['bad','Tiada',0]; if(v==='Belum ada') return ['bad','Belum ada',0]; return ['ok','Ada · seumur hidup',3]; }
const kS=(k,v)=>k==='fhExp'?fhSt(v):kst(v);
function kkmIssues(){ let bad=0,warn=0; emps().forEach(e=>['fhExp','tyExp'].forEach(k=>{const c=kS(k,e[k])[0]; if(c==='bad') bad++; else if(c==='warn') warn++;})); return {bad,warn}; }
window.hrKkmIssues=kkmIssues;
window.hrOpen=function(v){ view=v; cur=null; const b=$('#nav [data-t="hr"]'); if(b) b.click(); else render(); };

/* ---------- Paparan utama ---------- */
function render(){
  const box=$('#hrBox'); if(!box) return;
  const X=(window.HRX||[]).find(x=>x.k===view);
  const top=`<h2>👥 HR</h2><div class="hr-seg">${[['emp','Fail pekerja'],['kkm','Dokumen KKM'],['dis','Disiplin'],['loan','Pinjaman'],['surat','Surat'],...(window.HRX||[]).map(x=>[x.k,x.n])].map(([k,n])=>`<button type="button" data-v="${k}" class="${view===k?'on':''}">${n}</button>`).join('')}</div>`;
  if(X){ box.innerHTML=top+'<div id="hrX"></div><div class="note" data-msg></div>'; X.render($('#hrX')); return; }
  if(view==='surat'){ box.innerHTML=top+'<div id="hrSurat"></div>'; if(window.suratBox){ $('#hrSurat').appendChild(window.suratBox); window.suratRender&&window.suratRender(); } else $('#hrSurat').innerHTML='<div class="empty">Surat tidak tersedia.</div>'; return; }
  box.innerHTML=top+(view==='emp'?(cur?profHTML():empListHTML()):view==='kkm'?kkmHTML():view==='dis'?disHTML():loanHTML())+'<div class="note" data-msg></div>';
  if(view==='emp'&&cur) loadDocs(cur);
}
function msg(t,bad){ const m=$('#hrBox [data-msg]'); if(m){ m.textContent=t; m.style.color=bad?'var(--bad)':'var(--ok)'; clearTimeout(msg.t); msg.t=setTimeout(()=>{ if(m.isConnected) m.textContent=''; },4000);} }

/* Hadiah dokumen lengkap: hadiah barang / baucar, admin sahkan, sekali setiap staff */
const PFL={ic:'No. IC',phone:'Telefon',dob:'Tarikh lahir',addr:'Alamat',shirt:'Saiz baju',ekName:'Nama waris',ekRel:'Hubungan waris',ekPhone:'Telefon waris',bank:'Bank & no. akaun',epfNo:'No. KWSP',socsoNo:'No. PERKESO',fhExp:'Sijil makanan',tyExp:'Tifoid'};
const PFO=['epfNo','socsoNo'], PFR=PF.filter(k=>!PFO.includes(k)); // wajib untuk 'Lengkap' & hadiah (No. KWSP & PERKESO pilihan)
const pfDone=e=>PFR.filter(k=>pfVal(e,k)).length;
function dgHTML(){
  const g=db.settings.dgGift||'', L=emps();
  const st=e=>e.dg&&e.dg.given?'given':e.dg&&e.dg.ok?'ok':pfDone(e)===PFR.length?'done':'no';
  const grp={done:[],ok:[],given:[],no:[]}; L.forEach(e=>grp[st(e)].push(e));
  const row=(e,right,sub)=>`<div class="dg-r"><span><b>${E(e.name)}</b><small>${sub}</small></span>${right}</div>`;
  return `<div class="dg-box"><div class="dg-h"><b>🎁 Hadiah dokumen lengkap</b>${g?`<span class="tag ok">Aktif</span>`:'<span class="tag">Tidak aktif</span>'}</div>
    <div class="dg-set"><input data-dgg maxlength="60" placeholder="Hadiah, cth: Baucar makan RM 20" value="${E(g)}"><button type="button" class="btn sm pri" data-dgsave>Simpan</button></div>
    ${g?`${grp.done.map(e=>row(e,`<button type="button" class="btn sm ok" data-dg="ok" data-id="${e.id}">✔ Sahkan</button>`,`${PFR.length}/${PFR.length} lengkap · semak maklumat dulu`)).join('')}
    ${grp.ok.map(e=>row(e,`<button type="button" class="btn sm pri" data-dg="given" data-id="${e.id}">🎁 Sudah beri</button>`,`Layak · disahkan ${dmy(new Date(e.dg.ok).toISOString().slice(0,10))} · belum terima`)).join('')}
    ${grp.given.map(e=>row(e,`<span class="row" style="gap:6px;flex-wrap:nowrap"><span class="tag ok">Diterima</span><button type="button" class="btn sm" data-dg="undo" data-id="${e.id}" aria-label="Batal">↩</button></span>`,`Hadiah diberi ${dmy(new Date(e.dg.given).toISOString().slice(0,10))}`)).join('')}
    ${grp.no.length?`<div class="dg-r" style="display:block"><b>Belum lengkap: ${grp.no.length} staff</b>${grp.no.sort((a,b)=>pfDone(b)-pfDone(a)).map(e=>`<div class="dg-m" data-emp="${e.id}"><span><b>${E(e.name)}</b> <span class="tag ${pfDone(e)>=PFR.length-2?'warn':''}">${pfDone(e)}/${PFR.length}</span></span><small>Belum: ${PFR.filter(k=>!pfVal(e,k)).map(k=>PFL[k]).join(', ')}</small></div>`).join('')}</div>`:''}
    <div class="muted" style="font-size:12px;margin-top:6px">Staff nampak hadiah ini dalam kad "Maklumat saya". Bila lengkap, semak maklumat mereka, tekan Sahkan, kemudian "Sudah beri" bila hadiah diserahkan.</div>`
    :'<div class="muted" style="font-size:12.5px;margin-top:6px">Tulis hadiah dan tekan Simpan untuk mulakan. Kosongkan untuk hentikan.</div>'}</div>`;
}
function empListHTML(){
  const L=emps(); if(!L.length) return '<div class="empty">Tiada pekerja. Tambah di tab Pekerja.</div>';
  return `${dgHTML()}<div class="hr-list">${L.map(e=>{ const a=fhSt(e.fhExp), b=kst(e.tyExp), miss=[!e.ekPhone&&'waris',!e.addr&&'alamat'].filter(Boolean);
    return `<div class="hr-it" data-emp="${e.id}"><div class="hr-av">${E(ini(e.name))}</div><div style="min-width:0;flex:1"><div class="nm">${E(e.name)}</div>
      <div class="sb"><span>${E(e.pos||'—')}</span>${e.start?`<span>· ${tenure(e.start)}</span>`:''}
      ${a[0]!=='ok'?`<span class="tag ${a[0]}">Sijil makanan: ${a[1]}</span>`:''}${b[0]!=='ok'?`<span class="tag ${b[0]}">Tifoid: ${b[1]}</span>`:''}
      ${miss.length?`<span class="tag">Belum isi: ${miss.join(', ')}</span>`:''}${e.bankChg?'<span class="tag bad">Akaun bank ditukar</span>':''}${e.profBy==='staff'&&Date.now()-(e.profAt||0)<7*864e5?'<span class="tag ok">✏ Dikemas kini staff</span>':''}</div></div><span class="muted">›</span></div>`;}).join('')}</div>`;
}
function profHTML(){
  const e=db.employees.find(x=>x.id===cur); if(!e){ cur=null; return empListHTML(); }
  const v=k=>E(e[k]||''), a=fhSt(e.fhExp), b=kst(e.tyExp);
  return `<button class="btn sm" data-a="back">‹ Semua pekerja</button>
  <div class="hr-sec" style="display:flex;gap:12px;align-items:center"><div class="hr-av" style="width:54px;height:54px;font-size:20px">${E(ini(e.name))}</div>
    <div><b style="font-size:16px">${E(e.name)}</b><div class="muted">${E(typeof empNo==='function'?empNo(e):'')} · ${E(e.pos||'—')}</div>${e.start?`<span class="tag ok">Mula ${dmy(e.start)} · ${tenure(e.start)}</span>`:'<span class="tag warn">Tarikh mula belum diisi</span>'}</div></div>
  ${e.bankChg?`<div class="hr-alert" style="margin-top:12px">🏦 Staff menukar akaun bank: <b>${E(e.bankChg.from)}</b> → <b>${E(e.bankChg.to||'(kosong)')}</b> pada ${new Date(e.bankChg.at).toLocaleDateString('ms-MY')}. <button class="btn sm" data-a="bankok">OK, sudah disemak</button></div>`:''}
  ${e.profBy==='staff'&&e.profAt?`<div class="note">✏ Maklumat dikemas kini oleh staff pada ${new Date(e.profAt).toLocaleString('ms-MY')}</div>`:''}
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
    <div><label>Sijil Pengendali Makanan <span class="tag ${a[0]}">${a[1]}</span></label><select name="fhExp">${['','Ada','Belum ada'].map(o=>`<option value="${o}" ${(e.fhExp&&e.fhExp!=='Belum ada'?'Ada':e.fhExp||'')===o?'selected':''}>${o||'—'}</option>`).join('')}</select></div>
    <div><label>Suntikan anti-tifoid — tamat <span class="tag ${b[0]}">${b[1]}</span></label><input type="date" name="tyExp" value="${v('tyExp')}"></div>
  </div><div class="note">Sijil Pengendali Makanan sah seumur hidup. Amaran suntikan tifoid keluar ${WARN_DAYS} hari sebelum tamat.</div></div>
  <div class="row" style="margin-top:12px"><button class="btn pri">💾 Simpan</button></div>
  </form>
  <div class="hr-sec"><h3>Dokumen disimpan</h3><div id="hrDocs"><div class="muted">Memuatkan…</div></div>
    <div class="row" style="margin-top:10px;flex-wrap:wrap;gap:8px"><select id="hrKind" style="width:auto;flex:1;min-width:180px">${Object.entries(KIND).map(([k,n])=>`<option value="${k}">${n}</option>`).join('')}</select><button class="btn" data-a="up">📷 Muat naik</button></div>
    <div class="note">Gambar dikecilkan automatik. JPG/PNG atau PDF kecil.</div></div>
  ${profExtra(e)}`;
}
function profExtra(e){
  const lg=LOG.filter(x=>x.emp===e.id).sort((a,b)=>b.date.localeCompare(a.date)), y=todayS().slice(0,4);
  const c=t=>lg.filter(x=>x.type===t&&x.date.startsWith(y)).length;
  const act=(e.loans||[]).map(L=>({L,...loanState(e,L)})).filter(x=>x.bal>0.004);
  return `<div class="hr-sec"><h3>Disiplin ${y}</h3><div class="hr-tools">${Object.entries(DT).map(([k,[n,cl]])=>c(k)?`<span class="tag ${cl}">${n} ${c(k)}</span>`:'').join('')||'<span class="muted">Tiada rekod.</span>'}</div>
    ${lg.slice(0,5).map(x=>`<div class="hr-doc"><div><b>${DT[x.type]?DT[x.type][0]:E(x.type)}</b> <span class="muted">${dmy(x.date)}</span><div class="muted" style="font-size:12px">${E(x.note||'')}</div></div></div>`).join('')}
    <div class="row" style="margin-top:8px"><button class="btn sm" data-a="dadd" data-e="${e.id}">+ Rekod disiplin</button></div></div>
  <div class="hr-sec"><h3>Pinjaman / ambil gaji awal</h3>${act.length?act.map(x=>`<div class="hr-doc"><div><b>${x.L.kind==='adv'?'Ambil gaji awal':'Pinjaman'} ${rm(x.L.amt)}</b><div class="muted" style="font-size:12px">Baki ${rm(x.bal)}${x.next?' · potong '+rm(x.next.amt)+' pada gaji '+x.next.lab:''}</div></div></div>`).join(''):'<div class="muted">Tiada baki.</div>'}
    <div class="row" style="margin-top:8px"><button class="btn sm" data-a="ladd" data-e="${e.id}">+ Pinjaman / ambil awal</button></div></div>`;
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
  const list=(k,t)=>`<div class="hr-sec"><h3>${t}</h3>${L.map(e=>({e,s:kS(k,e[k])})).sort((a,b)=>a.s[2]-b.s[2]||a.e.name.localeCompare(b.e.name)).map(({e,s})=>
    `<div class="hr-k" data-emp="${e.id}"><div><b>${E(e.name)}</b><div class="sb">${k==='fhExp'?(e[k]?(e[k]==='Belum ada'?'Belum ada sijil':'Sah seumur hidup'):'Belum direkod'):e[k]?'Tamat '+dmy(e[k]):'Belum direkod'}</div></div><span class="tag ${s[0]}">${s[1]}</span></div>`).join('')}</div>`;
  return `${bad||warn?`<div class="hr-alert">⚠ ${bad?`<b>${bad} dokumen tamat / tiada</b>`:''}${bad&&warn?' & ':''}${warn?`<b>${warn} hampir tamat</b>`:''}. Kedai boleh disaman semasa pemeriksaan KKM.</div>`:'<div class="hr-alert ok">✔ Semua dokumen KKM staff sah.</div>'}
  ${list('fhExp','🍽 Sijil Pengendali Makanan')}${list('tyExp','💉 Suntikan anti-tifoid')}
  <div class="note">Tekan nama staff untuk kemas kini.</div>`;
}

/* ---------- Disiplin ---------- */
function disHTML(){
  const L=emps(); if(!L.length) return '<div class="empty">Tiada pekerja.</div>';
  const y=todayS().slice(0,4), m=ym();
  const sum=L.map(e=>{ const lg=LOG.filter(x=>x.emp===e.id&&x.date.startsWith(y)), c=t=>lg.filter(x=>x.type===t).length;
    const lm=lg.filter(x=>x.type==='lewat'&&x.date.startsWith(m)).length, am=lg.filter(x=>x.type==='amaran').length, amM=lg.some(x=>x.type==='amaran'&&x.date.startsWith(m));
    const chips=Object.entries(DT).map(([k,[n,cl]])=>c(k)?`<span class="tag ${cl}">${n} ${c(k)}</span>`:'').join('');
    return `<div class="hr-sum" data-a="dadd" data-e="${e.id}" role="button" tabindex="0"><b>${E(e.name)}</b><div class="ch">${chips||'<span class="muted" style="font-size:12.5px">Tiada rekod</span>'}<span class="hr-plus">＋</span></div>
      ${lm>=3&&!amM?`<div class="hr-sug">💡 Lewat ${lm} kali bulan ini. <a href="#" data-sur="${e.id}|${lm}|${am}">Buat surat amaran ${['pertama','kedua','akhir'][Math.min(am,2)]}</a></div>`:''}</div>`; }).join('');
  const H=LOG.filter(x=>!dfil||x.emp===dfil).sort((a,b)=>b.date.localeCompare(a.date)||(b.at||0)-(a.at||0)).slice(0,80);
  return `<div class="hr-tools"><select data-dfil style="width:auto;flex:1;min-width:150px"><option value="">Semua staff</option>${L.map(e=>`<option value="${e.id}"${e.id===dfil?' selected':''}>${E(e.name)}</option>`).join('')}</select></div>
  <div class="hr-sec"><h3>Ringkasan ${y}</h3><div class="muted" style="font-size:12.5px;margin:-4px 0 4px">Tekan nama staff untuk tambah rekod disiplin.</div>${sum}</div>
  <div class="hr-sec"><h3>Sejarah</h3>${H.length?H.map(x=>`<div class="hr-doc"><div><span class="tag ${(DT[x.type]||['','gr'])[1]}">${(DT[x.type]||[x.type])[0]}</span> <b>${E((empOf(x.emp)||{}).name||'?')}</b> <span class="muted">${dmy(x.date)}</span>${x.note?`<div class="muted" style="font-size:12.5px;margin-top:2px">${E(x.note)}</div>`:''}</div><button class="btn sm bad" data-dellog="${x.id}">Padam</button></div>`).join(''):'<div class="muted">Belum ada rekod.</div>'}</div>
  <div class="note">Surat amaran yang disimpan di tab Surat direkod di sini secara automatik.</div>`;
}
function disDlg(empId){
  const dlg=$('#dlg');
  $('#dlgBody').innerHTML=`<h2 style="margin-top:0">Rekod disiplin</h2><form class="form" id="hrDisF">
    <div><label>Pekerja</label><select name="emp" required>${emps().map(e=>`<option value="${e.id}"${e.id===(empId||dfil)?' selected':''}>${E(e.name)}</option>`).join('')}</select></div>
    <div><label>Tarikh</label><input type="date" name="date" value="${todayS()}" required></div>
    <div><label>Jenis</label><select name="type">${Object.entries(DT).map(([k,[n]])=>`<option value="${k}">${n}</option>`).join('')}</select></div>
    <div style="grid-column:1/-1"><label>Catatan</label><input name="note" maxlength="200" placeholder="Contoh: Lewat 25 minit, tiada sebab"></div>
    <div class="row"><button class="btn pri">Simpan</button><button type="button" class="btn" onclick="dlg.close()">Batal</button></div></form>`;
  dlg.showModal();
  $('#hrDisF').onsubmit=async ev=>{ ev.preventDefault(); const f=Object.fromEntries(new FormData(ev.target));
    try{ await fs.collection('hrlog').add({emp:f.emp,date:f.date,type:f.type,note:String(f.note||'').trim(),at:Date.now()}); dlg.close(); msg('✓ Rekod disimpan.'); }
    catch(e){ alert('Gagal simpan: '+(e.code==='permission-denied'?'kemas kini Rules Firestore dahulu':e.message)); } };
}

/* ---------- Pinjaman ---------- */
const perLab=(m,h)=>h?periodLabel(m,h):monthLabel(m);
function curPer(e){ const m=ym(); return e.freq==='monthly'?[m,0]:[m,new Date().getDate()<=15?1:2]; }
function nextPer(e,m,h){ if(e.freq==='monthly') return [addM(m,1),0]; return h===1?[m,2]:[addM(m,1),1]; }
// tempoh gaji pertama yang belum ditanda dibayar
function openPer(e){ let [m,h]=curPer(e); for(let i=0;i<6&&db.paid[adjKey(e.id,m,h)];i++) [m,h]=nextPer(e,m,h); return [m,h]; }
function loanState(e,L){
  const S=loanSched(e,L), keys=Object.keys(S).sort(), [om,oh]=openPer(e), ok=om+'#'+oh;
  const done=keys.filter(k=>k<ok).reduce((t,k)=>t+S[k],0), bal=Math.round((L.amt-done)*100)/100;
  const nk=keys.find(k=>k>=ok); let next=null;
  if(nk){ const [m,h]=nk.split('#'); next={amt:S[nk],lab:perLab(m,+h)}; }
  return {bal,done,pct:L.amt?Math.min(100,done/L.amt*100):0,next,n:keys.length};
}
function loanHTML(){
  const L=emps(); if(!L.length) return '<div class="empty">Tiada pekerja.</div>';
  const all=[]; L.forEach(e=>(e.loans||[]).forEach(x=>all.push({e,L:x,...loanState(e,x)})));
  const act=all.filter(x=>x.bal>0.004), done=all.filter(x=>x.bal<=0.004), tot=act.reduce((t,x)=>t+x.bal,0);
  const req=REQ.filter(r=>r.status==='P').sort((a,b)=>(a.at||0)-(b.at||0));
  const row=x=>`<div class="hr-doc"><div style="min-width:0;flex:1"><b>${E(x.e.name)} · ${x.L.kind==='adv'?'Ambil gaji awal':'Pinjaman'}</b>
      <div class="muted" style="font-size:12.5px">${rm(x.L.amt)}${x.L.kind==='loan'?' · potong '+rm(x.L.per)+' / gaji':''}${x.L.note?' · '+E(x.L.note):''} · diberi ${dmy(x.L.date)}</div>
      ${x.bal>0.004?`<div class="hr-bar"><i style="width:${x.pct}%"></i></div><div class="muted" style="font-size:12px">${x.next?'Potongan seterusnya '+rm(x.next.amt)+' · gaji '+x.next.lab:''}</div>`:''}</div>
    <div style="text-align:right">${x.bal>0.004?`<span class="tag warn">Baki ${rm(x.bal)}</span>`:'<span class="tag ok">Selesai</span>'}<div style="margin-top:6px"><button class="btn sm bad" data-delloan="${x.e.id}|${x.L.id}">Padam</button></div></div></div>`;
  return `<div class="hr-hero"><div style="opacity:.85;font-size:13px">Jumlah belum dibayar balik</div><div class="big">${rm(tot)}</div><div style="opacity:.85;font-size:13px">${new Set(act.map(x=>x.e.id)).size} staff</div></div>
  <div class="hr-tools"><button class="btn pri" data-a="ladd">+ Pinjaman / ambil gaji awal</button></div>
  ${req.length?`<div class="hr-sec"><h3>Permohonan staff (${req.length})</h3>${req.map(r=>`<div class="hr-doc"><div><b>${E((empOf(r.emp)||{}).name||r.name||'?')} · ${rm(r.amt)}</b><div class="muted" style="font-size:12.5px">${r.note?'"'+E(r.note)+'" · ':''}${new Date(r.at).toLocaleDateString('ms-MY')}</div></div><div class="row" style="gap:6px"><button class="btn sm ok" data-req="A|${r.id}">Lulus</button><button class="btn sm bad" data-req="R|${r.id}">Tolak</button></div></div>`).join('')}</div>`:''}
  <div class="hr-sec"><h3>Aktif</h3>${act.length?act.map(row).join(''):'<div class="muted">Tiada pinjaman aktif.</div>'}</div>
  ${done.length?`<details class="hr-sec"><summary><b>Selesai (${done.length})</b></summary>${done.map(row).join('')}</details>`:''}
  <div class="note">Potongan masuk ke gaji &amp; slip secara automatik pada tempoh yang ditetapkan. Ambil gaji awal dipotong penuh pada satu gaji.</div>`;
}
function loanDlg(empId){
  const dlg=$('#dlg');
  $('#dlgBody').innerHTML=`<h2 style="margin-top:0">Pinjaman / ambil gaji awal</h2><form class="form" id="hrLoanF">
    <div><label>Pekerja</label><select name="emp" required>${emps().map(e=>`<option value="${e.id}"${e.id===empId?' selected':''}>${E(e.name)}</option>`).join('')}</select></div>
    <div><label>Jenis</label><select name="kind"><option value="adv">Ambil gaji awal (potong sekali)</option><option value="loan">Pinjaman (ansuran)</option></select></div>
    <div><label>Jumlah (RM)</label><input name="amt" type="number" step="0.01" min="1" required></div>
    <div data-per hidden><label>Ansuran setiap gaji (RM)</label><input name="per" type="number" step="0.01" min="1"></div>
    <div><label>Mula potong pada gaji</label><select name="start"></select></div>
    <div style="grid-column:1/-1"><label>Catatan</label><input name="note" maxlength="100" placeholder="Contoh: Yuran sekolah anak"></div>
    <div class="note" data-pv style="grid-column:1/-1"></div>
    <div class="row"><button class="btn pri">Simpan</button><button type="button" class="btn" onclick="dlg.close()">Batal</button></div></form>`;
  dlg.showModal();
  const f=$('#hrLoanF');
  const opts=()=>{ const e=empOf(f.emp.value); if(!e) return; let [m,h]=openPer(e); const o=[]; for(let i=0;i<5;i++){ o.push(`<option value="${m}#${h}">${perLab(m,h)}</option>`); [m,h]=nextPer(e,m,h); } f.start.innerHTML=o.join(''); };
  const pv=()=>{ const loan=f.kind.value==='loan'; f.querySelector('[data-per]').hidden=!loan; const a=+f.amt.value||0, p=+f.per.value||0;
    f.querySelector('[data-pv]').textContent=a?(loan?(p?`${Math.ceil(a/p)} kali potongan`:'Isi ansuran setiap gaji.'):`RM ${a.toFixed(2)} dipotong penuh pada gaji ${f.start.selectedOptions[0]?.textContent||''}.`):''; };
  opts(); pv(); f.emp.onchange=()=>{opts();pv();}; f.oninput=pv;
  f.onsubmit=ev=>{ ev.preventDefault(); const e=empOf(f.emp.value), amt=Math.round((+f.amt.value||0)*100)/100, loan=f.kind.value==='loan', per=loan?Math.round((+f.per.value||0)*100)/100:amt;
    if(!e||amt<=0) return; if(loan&&(per<=0||per>amt)){ alert('Ansuran mesti antara RM 1 dan jumlah pinjaman.'); return; }
    const [sm,sh]=f.start.value.split('#');
    e.loans=(e.loans||[]).concat({id:nid(),kind:loan?'loan':'adv',amt,per,sm,sh:+sh,note:String(f.note.value||'').trim(),date:todayS()});
    save(); if(typeof window.render==='function') window.render(); dlg.close(); render(); msg('✓ Disimpan. Potongan masuk gaji secara automatik.'); };
}
async function decideReq(st,id){
  const r=REQ.find(x=>x.id===id); if(!r) return; const e=empOf(r.emp);
  if(st==='A'){ if(!e){ alert('Pekerja tiada.'); return; } const [m,h]=openPer(e);
    if(!confirm(`Luluskan ${rm(r.amt)} untuk ${e.name}? Dipotong penuh pada gaji ${perLab(m,h)}.`)) return;
    e.loans=(e.loans||[]).concat({id:nid(),kind:'adv',amt:+r.amt,per:+r.amt,sm:m,sh:h,note:r.note||'Permohonan staff',date:todayS()}); save(); if(typeof window.render==='function') window.render(); }
  else if(!confirm('Tolak permohonan ini?')) return;
  try{ await fs.doc('loanreq/'+id).update({status:st,decAt:Date.now()}); }catch(e){ alert('Gagal: '+e.message); }
  render();
}

/* ---------- Maklumat diisi staff (profile/{empId}) ---------- */
const pfVal=(o,k)=>String((o&&o[k])??'').trim();
function applyProfiles(){
  let ch=false;
  Object.entries(PROF).forEach(([id,d])=>{ const e=empOf(id); if(!e||d.by!=='staff'||!(d.at>(e.profAt||0))) return;
    PF.forEach(k=>{ const v=pfVal(d,k), old=pfVal(e,k); if(v===old) return;
      if(k==='bank'&&old) e.bankChg={from:old,to:v,at:d.at};
      if(v) e[k]=v; else delete e[k]; });
    e.profAt=d.at; e.profBy='staff'; ch=true; });
  if(ch){ save(); if(typeof window.render==='function') window.render(); render(); }
}
function schedMirror(){ clearTimeout(mirT); mirT=setTimeout(syncMirror,1500); }
function syncMirror(){
  if(!fs||!profLoaded) return;
  (db.employees||[]).forEach(e=>{ const d=PROF[e.id];
    if(d&&d.by==='staff'&&d.at>(e.profAt||0)) return; // belum disalin
    if(d&&PF.every(k=>pfVal(d,k)===pfVal(e,k))) return;
    const o={by:'admin',at:Date.now()}; PF.forEach(k=>{ const v=pfVal(e,k); if(v) o[k]=v; });
    fs.doc('profile/'+e.id).set(o).catch(()=>{}); });
}

/* ---------- Slip ke app staff (diterbit bila tanda dibayar) ---------- */
let IDX=null, pubT=null;
function schedulePub(){ clearTimeout(pubT); pubT=setTimeout(()=>publishSlips().catch(e=>console.warn('Terbit slip:',e.message)),1200); }
/* Rekod saya (staff): ringkasan kehadiran bulan ini & bulan lepas → stdoc/a_<emp>_<bulan> (kind 'att') */
let ATTX=null, attT=null, logLoaded=false;
function schedAtt(){ clearTimeout(attT); attT=setTimeout(()=>publishAtt().catch(e=>console.warn('Rekod saya:',e.message)),2000); }
function attDoc(e,m){
  const [from,to]=periodRange(m,0), I=typeof attEval==='function'?attEval(e,m):null, s=db.settings||{};
  const work=new Set((db.times||[]).filter(t=>t.emp===e.id&&t.date>=from&&t.date<=to).map(t=>t.date)).size;
  const lv={}; (db.leaves||[]).filter(l=>l.emp===e.id&&l.status==='A').forEach(l=>{ const d=leaveDaysInRange(l,from,to); if(d>0) lv[l.type]=(lv[l.type]||0)+d; });
  const L=LOG.filter(x=>x.emp===e.id&&x.date>=from&&x.date<=to).sort((a,b)=>a.date.localeCompare(b.date));
  const dd=x=>x.date.slice(8,10)+'/'+x.date.slice(5,7);
  const why=I?[...new Set(I.why.map(w=>/^(Amaran|Salah laku)/.test(w)?'Ada rekod disiplin':w))]:[];
  return {emp:e.id,kind:'att',month:m,on:!!I,amt:I?I.full:0,ok:I?I.ok:false,ov:I?I.ov:'',why,work,lv,
    late:L.filter(x=>x.type==='lewat').map(dd),absent:L.filter(x=>x.type==='ponteng').map(dd),
    praise:L.filter(x=>x.type==='baik').map(x=>({d:dd(x),n:String(x.note||'').slice(0,120)})),
    rules:{SL:+s.attSL||0,EL:s.attEL==null?1:+s.attEL,AL:+s.attAL||0}};
}
async function publishAtt(){
  if(!fs||!logLoaded) return;
  if(!ATTX){ ATTX={}; const q=await fs.collection('stdoc').where('kind','==','att').get(); q.docs.forEach(d=>{ const x=d.data(); delete x.at; ATTX[d.id]=JSON.stringify(x); }); }
  const M=[ym(),addM(ym(),-1)], want=new Set();
  for(const e of (db.employees||[])){ if(!e.uid) continue;
    for(const m of M){ const id=`a_${e.id}_${m}`, d=attDoc(e,m), sig=JSON.stringify(d); want.add(id);
      if(ATTX[id]===sig) continue; await fs.doc('stdoc/'+id).set({...d,at:Date.now()}); ATTX[id]=sig; } }
  for(const id of Object.keys(ATTX)) if(!want.has(id)){ await fs.doc('stdoc/'+id).delete().catch(()=>{}); delete ATTX[id]; }
}
async function publishSlips(){
  if(!fs||typeof window.slipHTMLFor!=='function') return;
  if(!IDX){ const s=await fs.doc('state/stidx').get(); IDX=(s.data()||{}).k||{}; }
  const min=addM(ym(),-6), want={};
  Object.entries(db.paid||{}).forEach(([k,v])=>{ const m=/^(\d{4}-\d{2})(?:#(\d))?_(.+)$/.exec(k); if(!m||m[1]<min||!empOf(m[3])) return; want[k]={m:m[1],h:+(m[2]||0),e:m[3],net:v.net,date:v.date}; });
  let ch=false;
  for(const [k,w] of Object.entries(want)){ const sig=w.net+'|'+w.date; if(IDX[k]===sig) continue;
    const html=window.slipHTMLFor(w.e,w.m,w.h);
    await fs.doc('stdoc/s_'+k.replace('#','-')).set({emp:w.e,kind:'slip',title:perLab(w.m,w.h),month:w.m,half:w.h,net:w.net,html,at:Date.now()});
    IDX[k]=sig; ch=true; window.alfazFrozenSet&&window.alfazFrozenSet(k,{html,net:w.net}); }
  for(const k of Object.keys(IDX)) if(!want[k]&&k.slice(0,7)>=min){ await fs.doc('stdoc/s_'+k.replace('#','-')).delete().catch(()=>{}); delete IDX[k]; ch=true; }
  if(ch) await fs.doc('state/stidx').set({k:IDX});
}

/* ---------- Tindakan ---------- */
function wire(box){
  box.addEventListener('click',async ev=>{
    if(ev.target.closest('[data-dgsave]')){ db.settings.dgGift=String($('#hrBox [data-dgg]').value||'').trim().slice(0,60); save(); render(); msg(db.settings.dgGift?'✔ Hadiah disimpan. Staff akan nampak dalam app.':'Hadiah dihentikan.'); return; }
    const dg=ev.target.closest('[data-dg]'); if(dg){ const e=db.employees.find(x=>x.id===dg.dataset.id); if(!e) return; const a=dg.dataset.dg;
      if(a==='ok'){ if(!confirm('Sahkan maklumat '+e.name+' sudah betul dan layak dapat hadiah?')) return; e.dg={ok:Date.now()}; }
      else if(a==='given') e.dg={...(e.dg||{}),given:Date.now()};
      else if(a==='undo'){ if(!confirm('Batalkan tanda hadiah diterima?')) return; e.dg={ok:(e.dg||{}).ok||Date.now()}; }
      save(); render(); return; }
    const v=ev.target.closest('[data-v]'); if(v){ view=v.dataset.v; cur=null; render(); return; }
    const em=ev.target.closest('[data-emp]'); if(em){ view='emp'; cur=em.dataset.emp; docsFor=null; render(); box.scrollIntoView({block:'start'}); return; }
    const dv=ev.target.closest('[data-doc]'); if(dv){ const d=docs.find(x=>x.id===dv.dataset.doc); if(d) viewDoc(d); return; }
    const dd=ev.target.closest('[data-deldoc]'); if(dd){ if(!confirm('Padam dokumen ini?')) return; try{ await fs.doc('hrdoc/'+dd.dataset.deldoc).delete(); docs=docs.filter(x=>x.id!==dd.dataset.deldoc); loadDocs(cur); }catch(e){ alert('Gagal padam: '+e.message);} return; }
    const dl=ev.target.closest('[data-dellog]'); if(dl){ if(!confirm('Padam rekod ini?')) return; fs.doc('hrlog/'+dl.dataset.dellog).delete().catch(e=>alert('Gagal: '+e.message)); return; }
    const sr=ev.target.closest('[data-sur]'); if(sr){ ev.preventDefault(); const [id,n,am]=sr.dataset.sur.split('|'); const tah=['Pertama','Kedua','Akhir'][Math.min(+am,2)];
      if(window.suratPreset) window.suratPreset({type:'amaran',emp:id,fields:{tahap:tah,kdate:todayS(),salah:`Lewat hadir kerja sebanyak ${n} kali dalam bulan ${monthLabel(ym())}.`}}); return; }
    const dlo=ev.target.closest('[data-delloan]'); if(dlo){ const [eid,lid]=dlo.dataset.delloan.split('|'), e=empOf(eid); if(!e||!confirm('Padam rekod pinjaman ini? Potongan dalam gaji yang belum dibayar akan dibuang.')) return;
      e.loans=(e.loans||[]).filter(x=>x.id!==lid); save(); if(typeof window.render==='function') window.render(); render(); return; }
    const rq=ev.target.closest('[data-req]'); if(rq){ const [st,id]=rq.dataset.req.split('|'); decideReq(st,id); return; }
    const a=ev.target.closest('[data-a]'); if(!a) return; const k=a.dataset.a;
    if(k==='back'){ cur=null; render(); }
    if(k==='bankok'){ const e=empOf(cur); if(e){ delete e.bankChg; save(); render(); dashAlert(); } }
    if(k==='dadd') disDlg(a.dataset.e);
    if(k==='ladd') loanDlg(a.dataset.e||cur);
    if(k==='up'){ const kind=$('#hrKind').value, id=cur, inp=document.createElement('input'); inp.type='file'; inp.accept='image/*,application/pdf';
      inp.onchange=async()=>{ const f=inp.files[0]; if(!f) return; a.disabled=true; a.textContent='Memuat naik…';
        try{ const m=await window.mcPrep(f); const ref=fs.collection('hrdoc').doc(); const rec={emp:id,kind,name:f.name.slice(0,80),...m,at:Date.now()}; await ref.set(rec); docs.push({id:ref.id,...rec}); msg('✓ Dokumen disimpan.'); }
        catch(e){ msg('Gagal: '+(e.code==='permission-denied'?'kemas kini Rules Firestore dahulu':(e.message||e)),true); }
        a.disabled=false; a.textContent='📷 Muat naik'; loadDocs(id); };
      inp.click(); }
  });
  box.addEventListener('change',ev=>{ if(ev.target.matches('[data-dfil]')){ dfil=ev.target.value; render(); } });
  box.addEventListener('submit',ev=>{
    if(ev.target.id!=='hrProf') return; ev.preventDefault();
    const f=Object.fromEntries(new FormData(ev.target)), e=db.employees.find(x=>x.id===cur); if(!e) return;
    ['dob','phone','shirt','addr','ekName','ekRel','ekPhone','fhExp','tyExp'].forEach(k=>{ const v=String(f[k]??'').trim(); if(v) e[k]=v; else delete e[k]; });
    save(); if(typeof window.render==='function') window.render(); render(); msg('✓ Disimpan.');
  });
}

function reqBadge(){
  const n=REQ.filter(r=>r.status==='P').length, host=$('#t-dash'); if(!host) return; let c=$('#hrReq');
  if(!n){ if(c) c.remove(); return; }
  if(!c){ c=document.createElement('div'); c.id='hrReq'; c.className='hr-alert'; c.style.cssText='cursor:pointer;margin-bottom:12px;background:var(--warn-soft);color:var(--warn);border-color:transparent'; host.prepend(c);
    c.onclick=()=>{ view='loan'; cur=null; const b=$('#nav [data-t="hr"]'); b&&b.click(); }; }
  c.innerHTML=`<b>${n} permohonan ambil gaji awal</b> menunggu kelulusan — <u>semak</u>`;
}
/* ---------- Dashboard: amaran KKM ---------- */
function dashAlert(){
  const host=$('#t-dash'); if(!host) return;
  { const B=(db.employees||[]).filter(e=>e.bankChg); let c=$('#hrBank');
    if(!B.length){ if(c) c.remove(); }
    else { if(!c){ c=document.createElement('div'); c.id='hrBank'; c.className='hr-alert'; c.style.cssText='cursor:pointer;margin-bottom:12px'; host.prepend(c); }
      c.onclick=()=>{ view='emp'; cur=B[0].id; docsFor=null; const b=$('#nav [data-t="hr"]'); b&&b.click(); };
      c.innerHTML=`<b>${B.map(e=>E(e.name.split(' ')[0])).join(', ')}</b> menukar no. akaun bank — <u>semak</u>`; } }
  let c=$('#hrDash'); const {bad,warn}=kkmIssues();
  if(!bad&&!warn){ if(c) c.remove(); return; }
  if(!c){ c=document.createElement('div'); c.id='hrDash'; c.className='hr-alert'; c.style.cssText='cursor:pointer;margin-bottom:12px'; host.prepend(c);
    c.onclick=()=>{ view='kkm'; cur=null; const b=$('#nav [data-t="hr"]'); b&&b.click(); }; }
  c.innerHTML=`<b>Dokumen KKM:</b> ${bad?bad+' tamat / tiada':''}${bad&&warn?' · ':''}${warn?warn+' hampir tamat':''} — <u>semak</u>`;
}

let ready=false;
window.addEventListener('alfaz:owner',()=>{
  if(ready) return; ready=true; fs=firebase.firestore();
  const nav=$('#nav'); if(nav&&!nav.querySelector('[data-t="hr"]')){ const b=document.createElement('button'); b.dataset.t='hr'; b.textContent='HR'; nav.querySelector('[data-t="emp"]').after(b); }
  const sec=document.createElement('section'); sec.id='t-hr'; sec.className='hide'; sec.innerHTML='<div class="card" id="hrBox"></div>';
  $('main').appendChild(sec); wire($('#hrBox'));
  nav&&nav.addEventListener('click',ev=>{ if(ev.target.closest('[data-t="hr"]')) render(); });
  const rr=()=>{ const b=$('#hrBox'); if(!b||$('#t-hr').classList.contains('hide')) return; if(b.contains(document.activeElement)&&document.activeElement.matches('input,textarea,select')) return; render(); };
  fs.collection('profile').onSnapshot(q=>{ PROF={}; q.docs.forEach(d=>PROF[d.id]=d.data()); profLoaded=true; applyProfiles(); schedMirror(); dashAlert(); },()=>{});
  { const os=window.save; if(typeof os==='function') window.save=function(){ const r=os.apply(this,arguments); schedMirror(); schedAtt(); return r; }; }
  window.hrLogAll=()=>LOG;
  window.hrDisLog=(emp,from,to)=>LOG.filter(x=>x.emp===emp&&x.date>=from&&x.date<=to&&x.type!=='baik'); // untuk elaun kehadiran penuh
  fs.collection('hrlog').onSnapshot(q=>{ LOG=q.docs.map(d=>({id:d.id,...d.data()})); logLoaded=true; schedAtt(); rr(); if(!$('#t-pay').classList.contains('hide')&&typeof window.renderPay==='function') window.renderPay(); },()=>{});
  fs.collection('loanreq').onSnapshot(q=>{ REQ=q.docs.map(d=>({id:d.id,...d.data()})); rr(); reqBadge(); },()=>{});
  ['markPaid','unmarkPaid','markAllPaid'].forEach(n=>{ const o=window[n]; if(typeof o!=='function') return; window[n]=async function(){ const r=await o.apply(this,arguments); schedulePub(); return r; }; });
  setTimeout(schedulePub,4000); window.alfazPub=schedulePub;
  render();
  if(typeof window.renderDash==='function'){ const o=window.renderDash; window.renderDash=function(){ const r=o.apply(this,arguments); try{dashAlert();}catch(_){} return r; }; }
  dashAlert();
  if(location.hash==='#hr'){ const b=$('#nav [data-t="hr"]'); b&&b.click(); }
});

/* ---------- Portal staff: slip, surat, mohon ambil gaji awal ---------- */
let sReady=false;
let DG={gift:'',st:''}, dgRedraw=null;
window.addEventListener('alfaz:staff',ev=>{
  const me0=ev.detail||{}; DG={gift:me0.dgGift||'',st:me0.dg||''}; if(sReady){ if(dgRedraw) dgRedraw(); return; }
  const me=me0; if(!me.empId) return; sReady=true;
  const f=firebase.firestore(); let D=[], R=[];
  const host=()=>{ const b=$('#stBal'); return b&&b.closest('.card'); };
  const mk=(id,after)=>{ let c=document.getElementById(id); if(c) return c; const h=after||host(); if(!h) return null; c=document.createElement('div'); c.className='card'; c.id=id; h.after(c); return c; };
  const drawD=()=>{ const c=mk('sdDocs'); if(!c) return; const L=D.slice().sort((a,b)=>(b.at||0)-(a.at||0));
    const sl=L.filter(x=>x.kind==='slip').sort((a,b)=>(b.month+(b.half||0)).localeCompare(a.month+(a.half||0))), lt=L.filter(x=>x.kind!=='slip'&&x.kind!=='att');
    const pl=x=>x.title||'', dm=ms=>{ const d=new Date(ms); return String(d.getDate()).padStart(2,'0')+'/'+String(d.getMonth()+1).padStart(2,'0'); };
    let gm='', lst='';
    sl.forEach(x=>{ const m=x.month&&window.monthLabel?monthLabel(x.month):''; if(m&&m!==gm){ gm=m; lst+=`<div class="sd-mh">${E(m)}</div>`; }
      lst+=`<button type="button" class="sd-row" data-sd="${x.id}"><span class="sd-ic">🧾</span><span class="sd-tx"><b>${E(pl(x))}</b><small>${x.at?'Dibayar '+dm(x.at)+' · ':''}${rm(x.net)}</small></span><span class="sd-ar">↗</span></button>`; });
    const top=sl[0];
    c.innerHTML=(top?`<div class="sd-hero"><span class="tag ok">${E(pl(top))}</span><div class="sd-ht">Slip gaji terbaru<br>sudah sedia</div><div class="sd-em">🧾</div>
        <button type="button" class="btn dark sd-go" data-sd="${top.id}">📄 Lihat slip</button></div>`:'')+
      `<h2>💰 Slip gaji${lt.length?' &amp; surat':''}</h2>${sl.length?lst:'<div class="muted">Slip akan muncul di sini selepas gaji dibayar.</div>'}
      ${lt.length?`<h3 style="margin:14px 0 4px;font-size:15px">📄 Surat saya</h3>${lt.map(x=>`<div class="sd-it"><span>${E(x.title)}<div class="muted" style="font-size:12px">${new Date(x.at).toLocaleDateString('ms-MY')}</div></span><button class="btn sm" data-sd="${x.id}">Lihat</button></div>`).join('')}`:''}`;
    c.onclick=e=>{ const b=e.target.closest('[data-sd]'); if(b){ const d=D.find(x=>x.id===b.dataset.sd); if(d) openSd(d); } }; };
  const openSd=d=>{ const dlg=$('#dlg'); if(!dlg) return;
    $('#dlgBody').innerHTML=`<div class="row" style="justify-content:flex-end;gap:8px;margin-bottom:12px;flex-wrap:wrap"><button class="btn pri" data-pdf>📤 Simpan PDF</button><button class="btn" onclick="dlg.close()">Tutup</button><div class="note" data-pm style="width:100%;margin:0"></div></div>${d.html}`;
    dlg.showModal(); let ready=null; const b=$('#dlgBody [data-pdf]'), pm=$('#dlgBody [data-pm]');
    b.onclick=async()=>{ if(ready){ const s=await window.sharePDF(ready); pm.textContent=s==='download'?'✔ PDF dimuat turun':s==='shared'?'✔ Dikongsi':''; return; }
      if(!window.pdfFromHTML){ pm.textContent='Alat PDF tiada.'; return; } b.disabled=true; b.textContent='Menyediakan…';
      try{ const file=await window.pdfFromHTML(d.html,(d.kind==='slip'?'Slip-Gaji-':'Surat-')+window.pdfSafe(d.title)+'.pdf'); ready={file,text:d.title,phone:''}; b.textContent='📤 Kongsi / simpan'; pm.textContent='PDF sedia.'; }
      catch(e){ b.textContent='📤 Simpan PDF'; pm.textContent=e.message||String(e); } b.disabled=false; }; };
  const drawR=()=>{ const c=mk('sdLoan',document.getElementById('sdDocs')); if(!c) return;
    const L=R.slice().sort((a,b)=>(b.at||0)-(a.at||0)).slice(0,5), ST={P:['Menunggu','warn'],A:['Diluluskan','ok'],R:['Ditolak','bad']};
    c.innerHTML=`<h2>💵 Mohon ambil gaji awal</h2><form class="form" id="sdLf"><div><label>Jumlah (RM)</label><input name="amt" type="number" min="1" max="5000" step="1" required></div>
      <div><label>Sebab</label><input name="note" maxlength="200" placeholder="Contoh: Bayar yuran anak"></div><div><button class="btn pri">Hantar permohonan</button></div><div data-lm class="note" style="grid-column:1/-1;margin:0"></div></form>
      ${L.length?L.map(r=>`<div class="sd-it"><span><b>${rm(r.amt)}</b> <span class="muted" style="font-size:12.5px">${E(r.note||'')}</span></span><span class="row" style="gap:6px;flex-wrap:nowrap"><span class="tag ${ST[r.status][1]}">${ST[r.status][0]}</span>${r.status==='P'?`<button class="btn sm" data-cx="${r.id}">Batal</button>`:''}</span></div>`).join(''):''}
      <div class="note">Jika diluluskan, jumlah ini ditolak daripada gaji anda yang seterusnya.</div>`;
    c.querySelector('#sdLf').onsubmit=async e=>{ e.preventDefault(); const fm=e.target, amt=Math.round(+fm.amt.value||0), lm=fm.querySelector('[data-lm]');
      if(amt<1) return; fm.querySelector('button').disabled=true;
      try{ await f.collection('loanreq').add({emp:me.empId,name:me.name||'',amt,note:String(fm.note.value||'').trim(),status:'P',at:Date.now()}); fm.reset(); }
      catch(err){ lm.textContent='Gagal: '+(err.code==='permission-denied'?'tiada kebenaran':err.message); } fm.querySelector('button').disabled=false; };
    c.onclick=async e=>{ const b=e.target.closest('[data-cx]'); if(b&&confirm('Batal permohonan ini?')) await f.doc('loanreq/'+b.dataset.cx).delete().catch(err=>alert(err.message)); }; };
  /* Maklumat saya */
  const SF=[['Peribadi',[['ic','No. K/P','text'],['dob','Tarikh lahir','date'],['phone','Telefon','tel'],['shirt','Saiz baju','sel'],['addr','Alamat','area']]],
    ['Waris kecemasan',[['ekName','Nama waris','text'],['ekRel','Hubungan','text','Bapa / ibu / suami / isteri'],['ekPhone','Telefon waris','tel']]],
    ['Bank & caruman',[['bank','Nama bank & no. akaun','text','Contoh: Maybank 1122 3344 5566'],['epfNo','No. KWSP (jika ada)','text'],['socsoNo','No. PERKESO (jika ada)','text','Biasanya sama dengan No. K/P']]],
    ['Dokumen KKM',[['fhExp','Sijil Pengendali Makanan (sah seumur hidup)','fh'],['tyExp','Suntikan anti-tifoid — tarikh tamat','date']]]];
  let MP=null, MD=[], open=false;
  const LBL=Object.fromEntries(SF.flatMap(g=>g[1]).map(x=>[x[0],x[1]]));
  const dgStaff=(p,all,miss)=>{ if(!DG.gift) return '';
    if(DG.st==='given') return `<div class="dg-st ok">🎁 Hadiah <b>${E(DG.gift)}</b> sudah diterima. Terima kasih!</div>`;
    if(DG.st==='ok') return `<div class="dg-st ok">🎉 <b>Tahniah!</b> Maklumat anda disahkan. Sila tuntut hadiah <b>${E(DG.gift)}</b> daripada majikan.</div>`;
    if(!miss) return `<div class="dg-st ok">🎉 <b>Tahniah!</b> Maklumat anda lengkap. Menunggu majikan semak untuk hadiah <b>${E(DG.gift)}</b>.</div>`;
    const n=all.length-miss;
    return `<div class="dg-st">🎁 <b>Hadiah: ${E(DG.gift)}</b><div>Lengkapkan semua maklumat &amp; dokumen KKM untuk dapat hadiah.</div><div class="dg-bar"><i style="width:${n/all.length*100}%"></i></div><div class="muted" style="font-size:12.5px">${n} / ${all.length} lengkap · Belum: ${all.filter(k=>!pfVal(p,k)).map(k=>E(LBL[k]||k)).join(', ')}</div></div>`; };
  dgRedraw=()=>drawP();
  const drawP=()=>{ let c=document.getElementById('sdProf'); if(!c){ const h=$('#pIn')&&$('#pIn').closest('.card'); if(!h) return; c=document.createElement('div'); c.className='card'; c.id='sdProf'; h.after(c); }
    if(c.contains(document.activeElement)&&document.activeElement.matches('input,textarea,select')) return;
    const p=MP||{}, all=SF.flatMap(g=>g[1]).map(x=>x[0]).filter(k=>!PFO.includes(k)), miss=all.filter(k=>!pfVal(p,k)).length;
    c.innerHTML=`<h2 style="display:flex;justify-content:space-between;align-items:center;gap:8px">👤 Maklumat saya ${miss?`<span class="tag warn">${miss} belum diisi</span>`:'<span class="tag ok">Lengkap</span>'}</h2>${dgStaff(p,all,miss)}
      ${open?`<form id="sdPf" class="form">${SF.map(([t,fl])=>`<div style="grid-column:1/-1"><h3 style="margin:10px 0 0;font-size:15px">${t}</h3></div>${fl.map(([k,l,ty,ph])=>`<div${ty==='area'?' style="grid-column:1/-1"':''}><label>${l}</label>${
        ty==='area'?`<textarea name="${k}" rows="2" maxlength="200">${E(p[k]||'')}</textarea>`:ty==='fh'?`<select name="${k}">${['','Ada','Belum ada'].map(x=>`<option value="${x}"${x===(p[k]&&p[k]!=='Belum ada'?'Ada':p[k]||'')?' selected':''}>${x||'— Pilih —'}</option>`).join('')}</select>`:ty==='sel'?`<select name="${k}">${['','XS','S','M','L','XL','2XL','3XL'].map(s=>`<option${s===(p[k]||'')?' selected':''}>${s}</option>`).join('')}</select>`
        :`<input name="${k}" type="${ty}" maxlength="100" value="${E(p[k]||'')}"${ph?` placeholder="${E(ph)}"`:''}>`}</div>`).join('')}`).join('')}
        <div style="grid-column:1/-1" class="row"><button class="btn pri">💾 Simpan</button><button type="button" class="btn" id="sdPx">Tutup</button></div><div id="sdPm" class="note" style="grid-column:1/-1;margin:0"></div></form>`
      :`<div class="muted" style="font-size:13.5px">Sila lengkapkan maklumat peribadi, waris kecemasan, nama bank &amp; no. akaun, dan dokumen KKM. Tiada dokumen perlu dimuat naik. Maklumat ini dihantar terus kepada majikan.</div><div class="row" style="margin-top:10px"><button class="btn pri" id="sdPo">✏ ${miss?'Isi maklumat':'Kemas kini'}</button></div>`}`;
    const po=c.querySelector('#sdPo'); if(po) po.onclick=()=>{ open=true; drawP(); };
    const px=c.querySelector('#sdPx'); if(px) px.onclick=()=>{ open=false; drawP(); };
    const fm=c.querySelector('#sdPf'); if(!fm) return;
    fm.onsubmit=async e=>{ e.preventDefault(); const o={by:'staff',at:Date.now()}; const fd=new FormData(fm); PF.forEach(k=>{ const v=String(fd.get(k)??'').trim().slice(0,200); if(v) o[k]=v; });
      const b=fm.querySelector('.pri'); b.disabled=true;
      try{ await f.doc('profile/'+me.empId).set(o); MP=o; open=false; drawP(); const m=document.querySelector('#sdProf .muted'); if(m) m.insertAdjacentHTML('beforebegin','<div class="okmsg" style="margin-bottom:6px">✔ Maklumat disimpan &amp; dihantar kepada majikan.</div>'); }
      catch(err){ b.disabled=false; c.querySelector('#sdPm').textContent='Gagal simpan: '+(err.code==='permission-denied'?'tiada kebenaran':err.message); } };
    if(c.querySelector('#sdUp')) c.querySelector('#sdUp').onclick=()=>{ const kind=c.querySelector('#sdKind').value, inp=document.createElement('input'); inp.type='file'; inp.accept='image/*,application/pdf';
      inp.onchange=async()=>{ const fl=inp.files[0]; if(!fl) return; const pm=c.querySelector('#sdPm'), up=c.querySelector('#sdUp'); up.disabled=true; up.textContent='Memuat naik…';
        try{ const m=await window.mcPrep(fl); const rec={emp:me.empId,kind,name:fl.name.slice(0,80),...m,at:Date.now(),by:'staff'}; const ref=await f.collection('hrdoc').add(rec); MD.push({id:ref.id,kind,at:rec.at}); pm.textContent='✔ Gambar dihantar.';
          const L=c.querySelector('#sdDocL'); if(L) L.innerHTML=MD.map(d=>`<div class="sd-it"><span>${KIND[d.kind]||E(d.kind)}</span><span class="muted" style="font-size:12px">${new Date(d.at).toLocaleDateString('ms-MY')}</span></div>`).join(''); }
        catch(err){ pm.textContent='Gagal: '+(err.code==='permission-denied'?'tiada kebenaran':(err.message||err)); }
        up.disabled=false; up.textContent='📷 Muat naik'; };
      inp.click(); }; };
  /* Peringatan: tiada nama bank (popup sekali setiap kali buka app) */
  const bkAsk=()=>{ const b=pfVal(MP,'bank'); if(/[a-z]/i.test(b)) { document.getElementById('bkAsk')?.remove(); return; }
    try{ if(sessionStorage.getItem('alfaz.bkAsk')) return; sessionStorage.setItem('alfaz.bkAsk','1'); }catch(_){}
    if(document.getElementById('bkAsk')) return;
    const w=document.createElement('div'); w.id='bkAsk';
    w.style.cssText='position:fixed;inset:0;z-index:95;background:rgba(0,0,0,.5);display:grid;place-items:center;padding:16px';
    w.innerHTML=`<div style="background:var(--card);color:var(--text);width:100%;max-width:380px;border-radius:22px;padding:20px 18px 16px;box-shadow:0 10px 40px rgba(0,0,0,.3);text-align:center">
      <div style="font-size:40px;line-height:1">🏦</div><h3 style="margin:8px 0 6px;font-size:18px">Sila kemas kini nama bank</h3>
      <p class="muted" style="margin:0 0 14px;font-size:14px">${b?`No. akaun anda <b>${E(b)}</b> belum ada nama bank.`:'Nama bank &amp; no. akaun anda belum diisi.'} Majikan perlukan maklumat ini untuk bayar gaji.</p>
      <button type="button" class="btn pri" data-go style="width:100%;padding:13px;font-weight:700">Kemas kini sekarang</button>
      <button type="button" class="btn" data-x style="width:100%;margin-top:8px">Nanti</button></div>`;
    document.body.appendChild(w);
    w.onclick=e=>{ if(e.target.closest('[data-go]')){ w.remove(); open=true; drawP(); window.alfazPortal&&alfazPortal.go('me');
        setTimeout(()=>{ const i=document.querySelector('#sdPf input[name=bank]'); const c=i&&i.closest('div'); if(c){ c.scrollIntoView({behavior:'smooth',block:'center'}); (c.querySelector('input:not([name])')||i).focus(); } },250); }
      else if(e.target===w||e.target.closest('[data-x]')) w.remove(); }; };
  f.doc('profile/'+me.empId).onSnapshot(s=>{ MP=s.data()||{}; drawP(); bkAsk(); },()=>{ MP={}; drawP(); });
  f.collection('hrdoc').where('emp','==',me.empId).get().then(q=>{ MD=q.docs.map(d=>{const x=d.data();return {id:d.id,kind:x.kind,at:x.at};}); if(open) drawP(); }).catch(()=>{});
  /* Rekod saya: kehadiran & elaun kehadiran penuh */
  let aSel=0;
  const drawA=()=>{ let c=document.getElementById('sdAtt'); if(!c){ const h=$('#pIn')&&$('#pIn').closest('.card'); if(!h) return; c=document.createElement('div'); c.className='card'; c.id='sdAtt'; h.after(c); }
    const now=todayS().slice(0,7), M=[now,addM(now,-1)], m=M[aSel], a=D.find(x=>x.kind==='att'&&x.month===m);
    const LT={AL:'Cuti tahunan',SL:'Cuti sakit',EL:'Cuti kecemasan',RL:'Cuti ganti',UL:'Cuti tanpa gaji'};
    const box=(k,v,sub,cls)=>`<div class="ra-b${cls?' '+cls:''}"><small>${k}</small><b>${v}</b>${sub?`<span>${sub}</span>`:''}</div>`;
    let body='<div class="muted" style="padding:6px 0">Rekod akan dikemas kini oleh majikan.</div>';
    if(a){ const cur=m===now, lvT=Object.entries(a.lv||{});
      const st=!a.on?'':a.ok?`<div class="ra-st ok">⭐ <div><b>${cur?'Setakat ini layak':'Layak'} elaun kehadiran penuh ${rm(a.amt)}</b><span>${a.ov==='y'&&a.why.length?'Diluluskan oleh majikan.':cur?'Teruskan — jangan lewat atau tidak hadir sehingga akhir bulan.':'Dibayar bersama gaji 16–akhir bulan.'}</span></div></div>`
        :`<div class="ra-st no">✗ <div><b>Tidak layak elaun kehadiran penuh ${cur?'bulan ini':''}</b><span>${a.ov==='n'&&!a.why.length?'Ditetapkan oleh majikan.':E(a.why.join(' · '))}</span></div></div>`;
      body=`${st}<div class="ra-g">${box('Hari bekerja',a.work)}${box('Lewat',a.late.length,a.late.join(', '),a.late.length?'bad':'')}${box('Tidak hadir',a.absent.length,a.absent.join(', '),a.absent.length?'bad':'')}
        ${box('Cuti',lvT.reduce((t,x)=>t+x[1],0)+' hari',lvT.map(([k,v])=>`${LT[k]||k} ${v}`).join(' · '))}</div>
        ${a.praise.length?`<div class="ra-pr">${a.praise.map(x=>`<div>👏 <b>Pujian</b> ${x.d}${x.n?` — ${E(x.n)}`:''}</div>`).join('')}</div>`:''}
        ${a.on?`<div class="note" style="margin-top:8px">Syarat elaun: tiada lewat, tidak hadir, rekod disiplin atau cuti tanpa gaji${a.rules.EL?', cuti kecemasan':''}${a.rules.SL?', cuti sakit':''}${a.rules.AL?', cuti tahunan':''} dalam bulan itu.</div>`:''}
        <div class="muted" style="font-size:12px;margin-top:6px">Dikemas kini ${new Date(a.at).toLocaleString('ms-MY',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false})}</div>`; }
    c.innerHTML=`<div class="row" style="justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px"><h2 style="margin:0">⭐ Rekod saya</h2>
      <div class="ra-tab">${M.map((x,i)=>`<button type="button" data-am="${i}" class="${i===aSel?'on':''}">${i?'Bulan lepas':'Bulan ini'}</button>`).join('')}</div></div>
      <div class="muted" style="font-size:13px;margin:-4px 0 8px">${E(monthLabel(m))}</div>${body}`;
    c.onclick=e=>{ const b=e.target.closest('[data-am]'); if(b){ aSel=+b.dataset.am; drawA(); } }; };
  if(!document.getElementById('raCss')){ const st=document.createElement('style'); st.id='raCss'; st.textContent=`
.ra-tab{display:inline-flex;border:1px solid var(--line);border-radius:999px;overflow:hidden}
.ra-tab button{border:0;background:none;color:var(--muted);padding:6px 12px;font:inherit;font-size:13px;cursor:pointer}
.ra-tab button.on{background:var(--pri-soft);color:var(--pri);font-weight:600}
.ra-st{display:flex;gap:10px;align-items:flex-start;border-radius:12px;padding:10px 12px;margin-bottom:10px;font-size:20px}
.ra-st div{font-size:14px}.ra-st b{display:block}.ra-st span{font-size:13px;opacity:.9}
.ra-st.ok{background:var(--ok-soft);color:var(--ok)}.ra-st.no{background:var(--warn-soft);color:var(--warn)}
.ra-g{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}
.ra-b{border:1px solid var(--line);border-radius:12px;padding:8px 10px;background:var(--bg);min-width:0}
.ra-b small{display:block;color:var(--muted);font-size:12px}.ra-b b{font-size:20px;display:block}.ra-b span{display:block;font-size:11.5px;color:var(--muted);overflow-wrap:anywhere}
.ra-b.bad b{color:var(--bad)}
.ra-pr{margin-top:10px;font-size:13.5px;display:grid;gap:4px}
@media (max-width:600px){.ra-g{grid-template-columns:1fr 1fr}}`; document.head.appendChild(st); }
  f.collection('stdoc').where('emp','==',me.empId).onSnapshot(q=>{ D=q.docs.map(d=>({id:d.id,...d.data()})); drawD(); drawR(); drawA(); },()=>{ drawD(); drawR(); drawA(); });
  f.collection('loanreq').where('emp','==',me.empId).onSnapshot(q=>{ R=q.docs.map(d=>({id:d.id,...d.data()})); drawR(); },()=>{});
});
})();
