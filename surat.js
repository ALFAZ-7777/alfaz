/* Alfaz Sistem — Surat rasmi (admin sahaja): kepala surat Alfaz + cop, templat ikut jenis, PDF / WhatsApp.
   Firestore state/surat (peraturan: pemilik sahaja) = { list:[{id,ref,type,emp,to,sal,title,body,date,accept,sign:{name,pos},at}], sign:{name,pos} } */
(function(){
'use strict';
if(!window.firebase||!window.FIREBASE_CONFIG) return;
const $=s=>document.querySelector(s);
const E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const RM=n=>'RM '+(+n||0).toLocaleString('ms-MY',{minimumFractionDigits:2,maximumFractionDigits:2});
const BL=['Januari','Februari','Mac','April','Mei','Jun','Julai','Ogos','September','Oktober','November','Disember'];
const tgl=d=>{ if(!d) return '…………'; const [y,m,dd]=d.split('-'); return (+dd)+' '+BL[+m-1]+' '+y; };
const todayS=()=>{ const d=new Date(); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); };
const nid=()=>Math.random().toString(36).slice(2,10);

const css=document.createElement('style');
css.textContent=`
#suratBox h2{margin:0}
.su-sub{font-size:13px;color:var(--muted);margin:4px 0 10px}
.su-chips{display:flex;flex-wrap:wrap;gap:6px;margin:4px 0 6px}
.su-chips button{border:1px solid var(--line);background:var(--card);color:var(--text);border-radius:99px;padding:7px 12px;font-size:13px;cursor:pointer}
.su-chips button.on{background:var(--pri);border-color:var(--pri);color:#fff}
.su-f{display:grid;grid-template-columns:1fr 1fr;gap:4px 12px}
.su-f .w{grid-column:1/-1}
.su-f label{display:block;margin-top:8px}
.su-f textarea{width:100%;box-sizing:border-box;font:inherit;resize:vertical}
#suBody{min-height:230px;line-height:1.5}
.su-hint{font-size:12px;color:var(--muted);margin-top:3px}
.su-act{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}
.su-it{border-top:1px solid var(--line);padding:10px 2px;display:grid;grid-template-columns:1fr auto;gap:2px 8px;cursor:pointer}
.su-it:first-child{border-top:0}
.su-it .sb{font-size:12.5px;color:var(--muted)}
.su-list{border:1px solid var(--line);border-radius:14px;padding:0 12px;margin-top:8px}
@media (max-width:560px){.su-f{grid-template-columns:1fr}}
.lt{position:relative;background:#fff;color:#1d2330;border:1px solid #e3e6eb;border-radius:6px;padding:40px 48px 70px;font-size:13.5px;line-height:1.6}
.lt-hd{display:flex;gap:14px;align-items:center}.lt-hd img{height:64px}
.lt-hd h1{margin:0;color:#0a5430;font-size:20px;letter-spacing:.4px}.lt-hd .ad{font-size:11px;color:#555;line-height:1.45}
.lt-bar{height:4px;background:linear-gradient(90deg,#0a5430 70%,#ffc20e 70%);margin:12px 0 18px;border-radius:2px}
.lt-meta{display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;font-size:12.5px}
.lt h3{text-align:center;text-decoration:underline;margin:18px 0 12px;font-size:14px;letter-spacing:.4px;color:#1d2330}
.lt p{margin:0 0 10px}
.lt table{border-collapse:collapse;margin:0 0 10px 18px;width:auto}
.lt td{padding:1px 10px 1px 0;vertical-align:top;border:0;white-space:normal;color:#1d2330}
.lt-sig{margin-top:26px;display:flex;justify-content:space-between;align-items:flex-end;gap:16px}
.lt-sig .ln{border-top:1px solid #333;width:210px;padding-top:4px;margin-top:46px}
.lt-acc{margin-top:26px;border-top:1px dashed #999;padding-top:12px;font-size:12.5px}
.lt-acc .r{display:flex;gap:30px;margin-top:30px}.lt-acc .r div{border-top:1px solid #333;padding-top:3px;min-width:160px}
.lt-ft{position:absolute;bottom:20px;left:48px;right:48px;font-size:10px;color:#888;border-top:1px solid #eee;padding-top:6px;display:flex;justify-content:space-between;gap:10px}
@media (max-width:600px){.lt{padding:18px 16px 60px;font-size:12.5px}.lt-hd{align-items:flex-start}.lt-hd img{height:46px}.lt-hd h1{font-size:16px}
 .lt table{margin-left:4px}.lt-sig{flex-direction:column;align-items:flex-start}.lt-sig .os-cop{align-self:flex-end}.lt-ft{left:16px;right:16px}}
@media print{.lt{border:0}}`;
document.head.appendChild(css);

const TO_ORG='org', TO_EMP='emp';
const T={
  sah:{nm:'Pengesahan bekerja',to:TO_ORG,f:[['start','Tarikh mula kerja','date'],['taraf','Taraf jawatan','sel:Tetap|Kontrak|Sambilan|Separuh masa']]},
  gaji:{nm:'Pengesahan gaji',to:TO_ORG,f:[['start','Tarikh mula kerja','date'],['taraf','Taraf jawatan','sel:Tetap|Kontrak|Sambilan|Separuh masa']]},
  tawar:{nm:'Tawaran kerja',to:TO_EMP,accept:true,f:[['start','Tarikh mula kerja','date'],['hari','Hari bekerja seminggu','num:6'],['cuba','Tempoh percubaan','txt:3 bulan']]},
  amaran:{nm:'Amaran',to:TO_EMP,accept:true,f:[['tahap','Tahap amaran','sel:Pertama|Kedua|Akhir'],['kdate','Tarikh kejadian','date'],['salah','Kesalahan','area:Contoh: Lewat hadir kerja sebanyak 4 kali dalam bulan ini tanpa sebab munasabah.']]},
  tamat:{nm:'Penamatan',to:TO_EMP,f:[['last','Tarikh akhir perkhidmatan','date'],['sebab','Sebab penamatan','area:']]},
  henti:{nm:'Terima peletakan jawatan',to:TO_EMP,f:[['rdate','Tarikh surat berhenti staff','date'],['last','Hari terakhir bekerja','date']]},
  kosong:{nm:'Kosong (tulis sendiri)',to:'',f:[['title','Tajuk surat','txt:']]}
};

function avg3(e){
  if(typeof payroll!=='function') return null;
  const d=new Date(), M=[];
  for(let i=1;i<=3;i++){ const x=new Date(d.getFullYear(),d.getMonth()-i,1); M.push(x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')); }
  const P=M.map(m=>{try{return payroll(e.id,m,0);}catch(_){return null;}}).filter(p=>p&&p.gross>0);
  if(!P.length) return null;
  const g=P.reduce((a,p)=>a+p.gross,0)/P.length, n=P.reduce((a,p)=>a+p.net,0)/P.length;
  const lab=m=>BL[+m.slice(5,7)-1].slice(0,3)+' '+m.slice(0,4);
  return {g,n,k:P.length,range:lab(M[M.length-1])+' – '+lab(M[0])};
}
const payLine=e=>e?(e.payType==='monthly'?RM(e.basic)+' sebulan':RM(e.rate)+' sejam'):'RM ………';

/* Jana tajuk + kandungan ikut jenis */
function gen(F){
  const e=F.emp?db.employees.find(x=>x.id===F.emp):null, co=db.settings.company||'syarikat ini';
  const nm=e?e.name.toUpperCase():'…………', ic=e&&e.ic||'…………', pos=e&&e.pos||'…………';
  const who=`Nama : ${nm}\nNo. K/P : ${ic}\nJawatan : ${pos}`;
  switch(F.type){
  case 'sah': return {title:'SURAT PENGESAHAN BEKERJA',body:
`Dengan hormatnya perkara di atas adalah dirujuk.

2. Adalah dengan ini disahkan bahawa penama di bawah merupakan pekerja di ${co}:

${who}\nTarikh mula : ${tgl(F.start)}\nTaraf : ${F.taraf||'Tetap'}

3. Surat ini dikeluarkan atas permintaan penama untuk tujuan urusan beliau dengan pihak tuan/puan.

Sekian, terima kasih.`};
  case 'gaji': { const a=e&&avg3(e);
    return {title:'SURAT PENGESAHAN PENDAPATAN',body:
`Dengan hormatnya perkara di atas adalah dirujuk.

2. Adalah dengan ini disahkan bahawa penama di bawah merupakan pekerja di ${co} dengan butiran pendapatan seperti berikut:

${who}\nTarikh mula : ${tgl(F.start)}\nTaraf : ${F.taraf||'Tetap'}\n${e&&e.payType==='monthly'?'Gaji pokok':'Kadar gaji'} : ${payLine(e)}${e&&+e.allow?`\nElaun tetap : ${RM(e.allow)} sebulan`:''}${a?`\nPurata pendapatan kasar : ${RM(a.g)} sebulan\nPurata gaji bersih : ${RM(a.n)} sebulan\nTempoh purata : ${a.range}`:''}

3. Gaji dibayar terus kepada penama melalui pindahan bank.

4. Surat ini dikeluarkan atas permintaan penama untuk tujuan urusan beliau dengan pihak tuan/puan.

Sekian, terima kasih.`}; }
  case 'tawar': return {title:'SURAT TAWARAN PEKERJAAN',body:
`Dengan sukacitanya dimaklumkan bahawa ${co} bersetuju menawarkan pekerjaan kepada saudara/saudari dengan syarat-syarat seperti berikut:

Jawatan : ${pos}\nTarikh mula : ${tgl(F.start)}\nGaji : ${payLine(e)}${e&&+e.allow?`\nElaun tetap : ${RM(e.allow)} sebulan`:''}\nWaktu kerja : ${e?+e.hours:8} jam sehari, ${F.hari||6} hari seminggu\nTempoh percubaan : ${F.cuba||'3 bulan'}\nCuti tahunan : ${e?+e.al:8} hari setahun\nCuti sakit : ${e?+e.sl:14} hari setahun

2. ${e&&e.statutory==='0'?'Kerja lebih masa (OT) dibayar mengikut kadar yang ditetapkan syarikat.':'Caruman KWSP, PERKESO dan SIP akan dibuat mengikut undang-undang. Kerja lebih masa (OT) dibayar mengikut kadar yang ditetapkan syarikat.'}

3. Saudara/saudari dikehendaki mematuhi segala peraturan dan disiplin syarikat sepanjang tempoh perkhidmatan.

4. Sila tandatangan di ruangan di bawah sebagai tanda persetujuan menerima tawaran ini.

Sekian, terima kasih.`};
  case 'amaran': { const t=(F.tahap||'Pertama').toLowerCase();
    return {title:'SURAT AMARAN '+(F.tahap||'Pertama').toUpperCase(),body:
`Dengan ini saudara/saudari diberi amaran ${t} atas kesalahan berikut:

Kesalahan : ${(F.salah||'…………').replace(/\n+/g,' ')}\nTarikh : ${tgl(F.kdate)}

2. Perbuatan ini bertentangan dengan peraturan dan disiplin syarikat dan tidak boleh diterima.

3. Saudara/saudari diingatkan supaya tidak mengulangi kesalahan ini. Sekiranya berulang, pihak syarikat akan mengambil tindakan tatatertib yang lebih tegas${t==='akhir'?', termasuk penamatan perkhidmatan':''}.

Sekian, harap maklum.`}; }
  case 'tamat': return {title:'NOTIS PENAMATAN PERKHIDMATAN',body:
`Dengan ini dimaklumkan bahawa perkhidmatan saudara/saudari sebagai ${pos} di ${co} akan ditamatkan berkuat kuasa ${tgl(F.last)}.

2. Sebab penamatan: ${(F.sebab||'…………').replace(/\n+/g,' ')}

3. Segala gaji dan bayaran yang masih belum dijelaskan akan dibayar pada tarikh pembayaran gaji yang berikutnya.

4. Saudara/saudari dikehendaki memulangkan semua harta milik syarikat (kunci, pakaian seragam dan lain-lain) sebelum hari terakhir bekerja.

Pihak syarikat mengucapkan terima kasih atas perkhidmatan saudara/saudari selama ini.

Sekian.`};
  case 'henti': return {title:'PENERIMAAN PELETAKAN JAWATAN',body:
`Dengan hormatnya surat peletakan jawatan saudara/saudari bertarikh ${tgl(F.rdate)} adalah dirujuk.

2. Pihak syarikat menerima peletakan jawatan saudara/saudari sebagai ${pos} dan hari terakhir bekerja ialah pada ${tgl(F.last)}.

3. Segala gaji dan bayaran yang masih belum dijelaskan akan dibayar pada tarikh pembayaran gaji yang berikutnya.

4. Saudara/saudari dikehendaki memulangkan semua harta milik syarikat sebelum hari terakhir bekerja.

Pihak syarikat mengucapkan terima kasih atas sumbangan dan perkhidmatan saudara/saudari serta mendoakan kejayaan saudara/saudari pada masa hadapan.

Sekian, terima kasih.`};
  default: return {title:(F.title||'').toUpperCase(),body:F.body||''};
  }
}

/* ---------- Data ---------- */
let fs=null, L=[], SIGN={name:'',pos:'Pemilik'}, loaded=false;
let F=null, edited=false;
function blank(type){
  const e0=F&&F.emp||'';
  F={type:type||'sah',emp:e0,date:todayS(),to:'',sal:'',title:'',body:'',start:'',taraf:'Tetap',hari:6,cuba:'3 bulan',tahap:'Pertama',kdate:todayS(),salah:'',last:'',sebab:'',rdate:''};
  fillEmp(); edited=false; regen();
}
function fillEmp(){
  const e=F.emp?db.employees.find(x=>x.id===F.emp):null, t=T[F.type];
  if(e&&e.start) F.start=e.start;
  F.sal=t.to===TO_ORG?'Tuan/Puan,':(t.to===TO_EMP?'Saudara/Saudari,':'');
  if(t.to===TO_EMP){ F.to=e?e.name.toUpperCase()+(e.ic?'\nNo. K/P: '+e.ic:''):''; F.toAuto=true; }
  else if(F.toAuto){ F.to=''; F.toAuto=false; }
}
function regen(){ if(F.type==='kosong'){ F.title=F.title||''; return; } const g=gen(F); F.title=g.title; if(!edited) F.body=g.body; }
function nextRef(date){
  const ym=date.slice(2,4)+date.slice(5,7);
  const n=L.reduce((a,x)=>{const m=/\/(\d+)$/.exec(x.ref||'');return Math.max(a,m?+m[1]:0);},0)+1;
  return `AHE/S/${ym}/${String(n).padStart(3,'0')}`;
}
let dirty=false, saveT=null;
function persist(){ dirty=true; clearTimeout(saveT); saveT=setTimeout(()=>{ fs.doc('state/surat').set(JSON.parse(JSON.stringify({list:L,sign:SIGN}))).then(()=>{dirty=false;}).catch(e=>{dirty=false; msg('Gagal simpan: '+(e.code==='permission-denied'?'tiada kebenaran':e.message),true);}); },200); }
function msg(t,bad){ const m=$('#suratBox [data-msg]'); if(m){ m.textContent=t; m.style.color=bad?'var(--bad)':'var(--ok)'; clearTimeout(msg.t); msg.t=setTimeout(()=>{ if(m.isConnected) m.textContent=''; },5000); } }

/* ---------- Surat (HTML) ---------- */
function bodyHTML(txt){
  const kv=/^(.{2,28}?)\s+:\s+(.*)$/;
  return String(txt||'').split(/\n\s*\n/).map(par=>{
    const lines=par.split('\n').filter(x=>x.trim()!=='');
    if(!lines.length) return '';
    if(lines.every(l=>kv.test(l))) return '<table>'+lines.map(l=>{const m=kv.exec(l);return `<tr><td>${E(m[1])}</td><td>:</td><td>${E(m[2])}</td></tr>`;}).join('')+'</table>';
    return '<p>'+lines.map(E).join('<br>')+'</p>';
  }).join('');
}
function code(s){ let h=2166136261; for(const c of s){h^=c.charCodeAt(0);h=Math.imul(h,16777619)>>>0;} const t=h.toString(36).toUpperCase().padStart(8,'0').slice(-8); return t.slice(0,4)+'-'+t.slice(4); }
function letterHTML(r){
  const s=db.settings, sg=r.sign||SIGN;
  const cop=typeof window.copHTML==='function'?window.copHTML():'';
  return `<div class="lt">
  <div class="lt-hd"><img src="icons/logo.png" alt=""><div><h1>${E((s.company||'').toUpperCase())}</h1><div class="ad">${s.coSSM?'No. SSM: '+E(s.coSSM)+'<br>':''}${E(s.coAddr||'')}${s.coTel?' · Tel: '+E(s.coTel):''}</div></div></div>
  <div class="lt-bar"></div>
  <div class="lt-meta"><div>Ruj. kami: <b>${E(r.ref||'(belum disimpan)')}</b></div><div>Tarikh: <b>${tgl(r.date)}</b></div></div>
  ${r.to?`<p style="margin-top:16px">${E(r.to).replace(/\n/g,'<br>')}</p>`:'<div style="height:10px"></div>'}
  ${r.sal?`<p>${E(r.sal)}</p>`:''}
  ${r.title?`<h3>${E(r.title)}</h3>`:''}
  ${bodyHTML(r.body)}
  <p style="margin:14px 0 0">Yang benar,</p>
  <div class="lt-sig"><div><div class="ln"><b>${E((sg.name||'').toUpperCase()||'………………………')}</b><br>${E(sg.pos||'')}${sg.pos?', ':''}${E(s.company||'')}</div></div>${cop}</div>
  ${r.accept?`<div class="lt-acc"><b>AKUAN PENERIMAAN</b><br>Saya, ${E(r.empName||'………………………')}${r.empIc?' (No. K/P: '+E(r.empIc)+')':''}, mengaku telah menerima dan memahami kandungan surat ini.
    <div class="r"><div>Tandatangan</div><div>Tarikh</div></div></div>`:''}
  <div class="lt-ft"><span>Surat ini dijana oleh Alfaz Sistem</span><span>${r.ref?'Kod pengesahan: '+code(r.ref+r.date+(r.body||'').length):''}</span></div>
  </div>`;
}
function record(){
  const e=F.emp?db.employees.find(x=>x.id===F.emp):null, t=T[F.type];
  return {type:F.type,emp:F.emp||'',empName:e?e.name.toUpperCase():'',empIc:e&&e.ic||'',to:F.to.trim(),sal:F.sal.trim(),title:(F.title||'').trim(),body:F.body,date:F.date||todayS(),accept:!!t.accept,sign:{...SIGN}};
}

/* Tetingkap pratonton: Cetak / PDF / WhatsApp */
function openLetter(r,saved){
  const dlg=$('#dlg'), body=$('#dlgBody');
  body.innerHTML=`<div class="slip"><div class="noprint row" style="justify-content:flex-end;flex-wrap:wrap;gap:8px;margin-bottom:12px">
    ${saved?'':'<span class="tag warn" style="margin-right:auto">Pratonton · belum disimpan</span>'}
    ${saved?'<button class="btn pri" data-lp>📤 Hantar PDF</button>':''}${saved&&r.emp?`<button class="btn" data-pub>${r.pub?'✓ Dalam app staff · tarik balik':'📲 Terbit ke app staff'}</button>`:''}<button class="btn" onclick="print()">Cetak</button>${saved?'<button class="btn" data-lc>Salin ke borang</button><button class="btn bad" data-ld>Padam</button>':''}<button class="btn" onclick="dlg.close()">Tutup</button>
    <div class="note" data-lm style="width:100%;margin:0"></div></div>${letterHTML(r)}</div>`;
  const pb=body.querySelector('[data-lp]'), lm=body.querySelector('[data-lm]');
  let ready=null;
  if(pb) pb.onclick=async()=>{
    if(ready){ const s=await window.sharePDF(ready); lm.textContent={shared:'✔ Dikongsi',download:'✔ PDF dimuat turun — lampirkan di WhatsApp',cancel:'Dibatalkan'}[s]||''; return; }
    if(!window.pdfFromHTML){ lm.textContent='Alat PDF tiada.'; return; }
    pb.disabled=true; pb.textContent='Menyediakan PDF…';
    try{
      const e=r.emp?db.employees.find(x=>x.id===r.emp):null;
      const f=await window.pdfFromHTML(letterHTML(r),`Surat-${window.pdfSafe((T[r.type]||{}).nm||'Surat')}-${window.pdfSafe(r.empName||r.ref)}.pdf`);
      ready={file:f,text:`${r.title||'Surat'} – ${r.empName||''}\nRuj: ${r.ref}`,phone:e?window.phoneWA(e.phone):'',name:r.empName};
      pb.textContent='📤 Kongsi ke WhatsApp'; lm.textContent='PDF sedia. Tekan "Kongsi ke WhatsApp".';
    }catch(err){ pb.textContent='📤 Hantar PDF'; lm.textContent=err.message||String(err); }
    pb.disabled=false;
  };
  const pu=body.querySelector('[data-pub]'); if(pu) pu.onclick=async()=>{ pu.disabled=true;
    try{ if(r.pub){ await fs.doc('stdoc/l_'+r.id).delete(); r.pub=false; } else { await fs.doc('stdoc/l_'+r.id).set({emp:r.emp,kind:'surat',title:r.title||((T[r.type]||{}).nm)||'Surat',ref:r.ref,html:letterHTML(r),at:Date.now()}); r.pub=true; }
      const x=L.find(y=>y.id===r.id); if(x) x.pub=r.pub; persist(); openLetter(r,true); }
    catch(e){ pu.disabled=false; lm.textContent='Gagal: '+(e.code==='permission-denied'?'kemas kini Rules Firestore dahulu':e.message); } };
  const lc=body.querySelector('[data-lc]'); if(lc) lc.onclick=()=>{ F={...F,type:r.type,emp:r.emp,to:r.to,sal:r.sal,title:r.title,body:r.body,date:todayS()}; edited=true; dlg.close(); render(); $('#suratBox').scrollIntoView({behavior:'smooth'}); msg('Disalin ke borang — ubah dan simpan sebagai surat baru.'); };
  const ld=body.querySelector('[data-ld]'); if(ld) ld.onclick=()=>{ if(!confirm('Padam surat '+r.ref+'?')) return; L=L.filter(x=>x.id!==r.id); persist(); dlg.close(); render(); };
  if(!dlg.open) dlg.showModal();
}

/* ---------- Paparan ---------- */
function fieldHTML([k,lab,spec]){
  const [kind,arg='']=spec.split(':'), v=F[k]??'';
  if(kind==='date') return `<div><label>${lab}</label><input type="date" data-k="${k}" value="${E(v)}"></div>`;
  if(kind==='num') return `<div><label>${lab}</label><input type="number" min="1" max="7" data-k="${k}" value="${E(v||arg)}"></div>`;
  if(kind==='sel') return `<div><label>${lab}</label><select data-k="${k}">${arg.split('|').map(o=>`<option${o===v?' selected':''}>${o}</option>`).join('')}</select></div>`;
  if(kind==='area') return `<div class="w"><label>${lab}</label><textarea rows="2" data-k="${k}" placeholder="${E(arg)}">${E(v)}</textarea></div>`;
  return `<div class="${k==='title'?'w':''}"><label>${lab}</label><input data-k="${k}" value="${E(v)}"></div>`;
}
function render(){
  const box=$('#suratBox'); if(!box) return;
  if(!F) blank('sah');
  const t=T[F.type], emps=db.employees.slice().sort((a,b)=>a.name.localeCompare(b.name));
  box.innerHTML=`<h2>✉ Surat</h2><div class="su-sub">Surat rasmi dengan kepala surat dan cop Alfaz. Teks diisi automatik — boleh diubah sebelum disimpan.</div>
  <label>Jenis surat</label><div class="su-chips">${Object.entries(T).map(([k,x])=>`<button type="button" data-ty="${k}" class="${k===F.type?'on':''}">${x.nm}</button>`).join('')}</div>
  <div class="su-f">
    <div><label>Pekerja</label><select data-k="emp"><option value="">${F.type==='kosong'?'— Tiada —':'— Pilih pekerja —'}</option>${emps.map(e=>`<option value="${e.id}"${e.id===F.emp?' selected':''}>${E(e.name)}</option>`).join('')}</select></div>
    <div><label>Tarikh surat</label><input type="date" data-k="date" value="${E(F.date)}"></div>
    ${t.f.map(fieldHTML).join('')}
    <div class="w"><label>Kepada</label><textarea rows="2" data-k="to" placeholder="${t.to===TO_ORG?'Contoh: Pengurus\nBank Islam Cawangan Dungun':'Nama & alamat penerima'}">${E(F.to)}</textarea></div>
    <div><label>Panggilan</label><input data-k="sal" value="${E(F.sal)}" placeholder="Tuan/Puan,"></div>
    ${F.type==='kosong'?'':`<div><label>Tajuk</label><input data-k="title" value="${E(F.title)}"></div>`}
    <div class="w"><label>Kandungan</label><textarea id="suBody" data-k="body" rows="12">${E(F.body)}</textarea>
      <div class="su-hint">Baris "Nama : Ali" yang berturut-turut jadi jadual. Baris kosong = perenggan baru.${edited&&F.type!=='kosong'?' · <a href="#" data-a="regen">↺ Jana semula teks</a>':''}</div></div>
    <div><label>Nama penandatangan</label><input data-sg="name" value="${E(SIGN.name)}" placeholder="Nama penuh"></div>
    <div><label>Jawatan penandatangan</label><input data-sg="pos" value="${E(SIGN.pos)}"></div>
  </div>
  <div class="su-act"><button class="btn" data-a="pv">👁 Pratonton</button><button class="btn pri" data-a="save">💾 Simpan &amp; keluarkan surat</button><button class="btn" data-a="new">Kosongkan</button></div>
  <div class="note" data-msg></div>
  <h2 style="margin-top:22px;font-size:17px">Surat dikeluarkan</h2>
  ${!loaded?'<div class="empty">Memuatkan…</div>':L.length?`<div class="su-list">${L.slice().sort((a,b)=>(b.at||0)-(a.at||0)).map(r=>`<div class="su-it" data-id="${r.id}"><b>${E(r.ref)} · ${E(r.empName||r.to.split('\n')[0]||'—')}</b><span class="sb">${tgl(r.date)}</span><span class="sb" style="grid-column:1/-1">${E((T[r.type]||{}).nm||'')}${r.title?' — '+E(r.title):''}</span></div>`).join('')}</div>`:'<div class="empty">Belum ada surat.</div>'}`;
}
function wire(box){
  box.addEventListener('click',ev=>{
    const ty=ev.target.closest('[data-ty]');
    if(ty){ const keep=F; F.type=ty.dataset.ty; if(keep.type!=='kosong'){ F.title=''; } fillEmp(); edited=false; if(F.type==='kosong'){F.body='';F.title='';} regen(); render(); return; }
    const a=ev.target.closest('[data-a]');
    if(a){ ev.preventDefault(); const k=a.dataset.a;
      if(k==='regen'){ edited=false; regen(); render(); }
      if(k==='new'){ F=null; blank('sah'); render(); }
      if(k==='pv') openLetter({...record(),ref:''},false);
      if(k==='save'){
        const r=record();
        if(T[F.type].to===TO_EMP&&!r.emp&&!confirm('Tiada pekerja dipilih. Teruskan?')) return;
        if(!r.body.trim()){ msg('Kandungan surat kosong.',true); return; }
        if(!SIGN.name.trim()&&!confirm('Nama penandatangan kosong. Teruskan?')) return;
        r.id=nid(); r.ref=nextRef(r.date); r.at=Date.now(); L.push(r); persist();
        if(r.type==='amaran'&&r.emp) fs.collection('hrlog').add({emp:r.emp,date:r.date,type:'amaran',note:(r.title||'Surat amaran')+' · '+r.ref,at:Date.now()}).catch(()=>{});
        F=null; blank('sah'); render(); msg('✓ Surat '+r.ref+' disimpan.'); openLetter(r,true);
      }
      return; }
    const it=ev.target.closest('.su-it'); if(it){ const r=L.find(x=>x.id===it.dataset.id); if(r) openLetter(r,true); }
  });
  box.addEventListener('input',ev=>{
    const el=ev.target, k=el.dataset.k, sg=el.dataset.sg;
    if(sg){ SIGN[sg]=el.value; clearTimeout(wire.t); wire.t=setTimeout(persist,600); return; }
    if(!k) return;
    F[k]=el.value;
    if(k==='body'){ edited=true; return; }
    if(k==='to') F.toAuto=false;
    if(k==='to'||k==='sal'||k==='date') return;
    if(k==='title'&&F.type!=='kosong') return;
    if(k==='emp') fillEmp();
    regen(); const b=$('#suBody'); if(b&&!edited) b.value=F.body;
    if(k==='emp'){ render(); }
  });
}

window.suratPreset=function(o){
  F=null; blank(o.type||'sah'); F.emp=o.emp||''; fillEmp(); Object.assign(F,o.fields||{}); edited=false; regen();
  const b=$('#nav [data-t="surat"]'); if(b) b.click(); render(); const x=$('#suratBox'); if(x) x.scrollIntoView({block:'start'});
};
let ready=false;
window.addEventListener('alfaz:owner',()=>{
  if(ready) return; ready=true; fs=firebase.firestore();
  const nav=$('#nav'); if(nav&&!nav.querySelector('[data-t="surat"]')){ const b=document.createElement('button'); b.dataset.t='surat'; b.textContent='Surat'; nav.querySelector('[data-t="set"]').before(b); }
  const sec=document.createElement('section'); sec.id='t-surat'; sec.className='hide'; sec.innerHTML='<div class="card" id="suratBox"></div>';
  $('main').appendChild(sec); wire($('#suratBox')); render();
  nav&&nav.addEventListener('click',ev=>{ const b=ev.target.closest('[data-t="surat"]'); if(b) render(); });
  fs.doc('state/surat').onSnapshot(s=>{
    if(s.metadata.hasPendingWrites||dirty) return;
    const d=s.data()||{}; L=Array.isArray(d.list)?d.list:[]; if(d.sign) SIGN={name:d.sign.name||'',pos:d.sign.pos??'Pemilik'};
    const first=!loaded; loaded=true;
    const box=$('#suratBox'); if(first||!(box&&box.contains(document.activeElement))) render();
  },e=>{ const b=$('#suratBox'); if(b) b.innerHTML='<div class="err">Tidak dapat memuatkan Surat: '+E(e.message)+'</div>'; });
  if(location.hash==='#surat'){ const b=$('#nav [data-t="surat"]'); b&&b.click(); }
});
})();
