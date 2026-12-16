/* Alfaz Sistem — SOP kedai.
   sop/{id}     = {title, icon, body, ord, at, on}  on: true = staff nampak (SOP baru / draf bermula off)  body: satu baris satu langkah; baris bermula "#" = sub-tajuk
   sopread/{id_emp} = {s, emp, name, at, v}     v = 'at' SOP semasa staff tekan Faham (SOP diubah → perlu Faham semula)
   Admin: HR → SOP (tambah, edit, susun, siapa sudah faham, PDF). Staff: kad "SOP kedai". */
(function(){
'use strict';
if(!window.firebase||!window.FIREBASE_CONFIG) return;
const $=s=>document.querySelector(s);
const E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const dd=ms=>ms?new Date(ms).toLocaleDateString('ms-MY',{day:'2-digit',month:'2-digit',year:'numeric'}):'';
const ICONS=['🔑','🌙','🧼','🙋','📋','🍳','💵','🧯','🚚','📦','⭐','⚠️'];

/* ---------- Draf SOP ALFAZ (boleh diubah oleh admin) ---------- */
const DRAF=[
 {icon:'🔑',title:'Buka kedai',body:`# Ketibaan (sebelum 12:30 tengah hari)
Sampai di kedai sebelum 12:30 tengah hari dengan pakaian kerja yang kemas dan lengkap.
Punch masuk dalam app sebaik sampai. Dilarang punch untuk orang lain.
Simpan beg dan telefon di tempat yang ditetapkan.
Basuh tangan dengan sabun sebelum mula kerja.
# Persiapan dapur
Buka gas dan pastikan tiada bau gas bocor.
Semak suhu peti sejuk (0–4°C) dan peti beku (−18°C atau lebih sejuk).
Semak bahan: asingkan dan laporkan bahan yang rosak atau luput.
Sediakan bahan (potong, perap, rebus) mengikut menu hari ini.
# Ruang makan & kaunter
Lap meja, kerusi dan menu. Sapu dan mop lantai.
Semak sinki basuh tangan dan tandas: sabun, tisu dan tong sampah.
Kira modal awal dalam laci tunai. Mesti sama dengan "Tinggal modal esok" semalam. Laporkan kepada manager jika berbeza.
Hidupkan mesin kad dan semak QR bayaran.
# Sedia buka (1:30 petang)
Semua persiapan siap sebelum 1:15 petang.
Hidupkan lampu papan tanda dan buka pintu kepada pelanggan tepat 1:30 petang.`},
 {icon:'🌙',title:'Tutup kedai & closing',body:`# Akhir urusniaga (10:30 malam)
Kedai berhenti menerima pelanggan pada 10:30 malam. Pesanan terakhir ikut arahan manager.
Padamkan lampu papan tanda pada 10:30 malam.
# Dapur
Simpan baki bahan dalam bekas bertutup, label tarikh, dan masukkan ke peti sejuk.
Buang makanan masak yang tidak boleh disimpan.
Cuci dan keringkan semua periuk, kuali, pinggan dan peralatan.
Bersihkan dapur, permukaan kerja dan sinki. Buang minyak terpakai ke bekas khas, bukan ke dalam sinki.
Tutup gas di kepala tong dan semua dapur.
# Kaunter & duit
Buat Closing cashier dalam app (staff yang ditugaskan): isi jualan tunai, duit keluar dan kira duit ikut keping.
Tinggalkan modal esok dalam laci. Serahkan baki duit kepada manager atau admin, dan tulis nama penerima.
Dilarang membawa balik duit kedai.
# Ruang makan
Lap meja dan kerusi, susun kerusi, sapu dan mop lantai.
Buang sampah ke tong luar dan ganti plastik sampah.
# Sebelum balik (11:30 malam)
Matikan kipas, penghawa dingin, lampu dan suis yang tidak perlu. Peti sejuk dan peti beku JANGAN dimatikan.
Kunci semua pintu dan tingkap, kemudian semak sekali lagi.
Punch keluar dalam app.`},
 {icon:'🧼',title:'Kebersihan & keselamatan makanan',body:`# Kebersihan diri
Wajib ada Sijil Pengendali Makanan dan suntikan anti-tifoid yang masih sah.
Pakai apron dan penutup kepala atau tudung yang kemas. Kuku pendek dan bersih, tanpa pewarna kuku.
Basuh tangan dengan sabun sekurang-kurangnya 20 saat: sebelum kerja, selepas ke tandas, dan selepas memegang bahan mentah, sampah, duit atau telefon.
Tutup luka di tangan dengan plaster kalis air.
Jika demam, cirit-birit atau muntah, maklumkan manager dan jangan mengendalikan makanan.
Dilarang merokok, meludah atau makan di kawasan penyediaan makanan.
# Bahan & penyimpanan
Asingkan bahan mentah daripada makanan masak. Bahan mentah disimpan di rak bawah.
Guna papan pemotong dan pisau berasingan untuk bahan mentah dan makanan masak.
Simpan bahan sejuk pada 0–4°C dan bahan beku pada −18°C atau lebih sejuk.
Guna bahan lama dahulu (masuk dulu, guna dulu). Label tarikh pada setiap bekas.
Nyahbeku bahan di dalam peti sejuk, bukan di luar pada suhu bilik.
Makanan masak tidak boleh dibiarkan lebih 2 jam pada suhu bilik.
Dilarang meletakkan bahan atau bekas makanan di atas lantai.
# Kebersihan premis
Cuci peralatan sejurus selepas digunakan dan lap permukaan kerja dengan bahan pencuci.
Tong sampah mesti bertutup dan dikosongkan setiap hari.
Laporkan segera kepada manager jika nampak lipas, tikus atau lalat.`},
 {icon:'🙋',title:'Layanan pelanggan & kaunter',body:`# Menyambut pelanggan
Senyum dan beri salam kepada setiap pelanggan yang masuk.
Bantu pelanggan mendapatkan tempat duduk dan berikan menu.
# Mengambil pesanan
Ulang semula pesanan kepada pelanggan untuk pengesahan.
Maklumkan awal jika menu habis atau masa menunggu lama.
Catat permintaan khas (kurang pedas, tanpa sayur dan lain-lain) dengan jelas.
# Menghidang
Hidang dengan pinggan dan cawan yang bersih. Pegang pinggan di tepi, jangan sentuh makanan.
# Bayaran
Semak jumlah bil sebelum menerima bayaran.
Tunai: sebut jumlah yang diterima, kira baki di depan pelanggan.
QR atau kad: tunggu sehingga bayaran berjaya dipaparkan sebelum pelanggan beredar.
Simpan salinan bil dalam buku bil.
# Aduan pelanggan
Dengar dengan sabar dan minta maaf. Jangan bertengkar dengan pelanggan.
Maklumkan manager segera untuk aduan berkaitan makanan atau bayaran.
Ucap terima kasih dan jemput pelanggan datang lagi.`},
 {icon:'📋',title:'Disiplin & peraturan staff',body:`# Masa kerja
Waktu kerja: 12:30 tengah hari hingga 11:30 malam. Kedai tutup setiap hari Jumaat.
Punch masuk dan keluar sendiri dalam app. Punch untuk orang lain adalah kesalahan disiplin.
Kehadiran lewat direkodkan dalam sistem dan menjejaskan elaun kehadiran penuh.
# Cuti
Mohon cuti tahunan melalui app seawal mungkin, sebaik-baiknya 3 hari sebelum.
Cuti sakit: maklumkan manager sebelum waktu kerja dan muat naik MC dalam app.
Tidak hadir tanpa makluman dianggap ponteng.
# Semasa bekerja
Berpakaian kemas dengan apron dan penutup kepala atau tudung.
Telefon bimbit hanya digunakan semasa waktu rehat, kecuali untuk urusan kerja.
Hormati rakan sekerja dan pelanggan. Dilarang bergaduh, mencarut atau membuat bising.
Dilarang mengambil duit, makanan atau barang kedai tanpa kebenaran.
# Tindakan disiplin
Kesalahan direkodkan dalam sistem: teguran, amaran pertama, amaran kedua dan amaran akhir.
Kesalahan berat seperti mencuri atau pecah amanah boleh membawa kepada pembuangan kerja.`}];

/* ---------- Paparan langkah ---------- */
function bodyHTML(body,pdf){
  let n=0, open=false, out='';
  const cl=()=>{ if(open){ out+='</ol>'; open=false; } };
  String(body||'').split('\n').map(x=>x.trim()).filter(Boolean).forEach(l=>{
    if(l.startsWith('#')){ cl(); out+=`<div class="${pdf?'':'sp-sec'}" ${pdf?'style="font-weight:700;color:#0f5132;margin:14px 0 4px;font-size:15px"':''}>${E(l.replace(/^#+\s*/,''))}</div>`; }
    else { if(!open){ out+=`<ol start="${n+1}" ${pdf?'style="margin:4px 0;padding-left:26px"':'class="sp-ol"'}>`; open=true; } n++; out+=`<li${pdf?' style="margin:5px 0"':''}>${E(l)}</li>`; } });
  cl(); return out;
}
const steps=b=>String(b||'').split('\n').map(x=>x.trim()).filter(x=>x&&!x.startsWith('#')).length;
function pdfHTML(L){
  const co=(window.db&&db.settings&&db.settings.company)||'';
  return L.map((s,i)=>`<div style="width:794px;min-height:1123px;box-sizing:border-box;padding:48px 60px;background:#fff;color:#111;font:14px/1.55 Arial,Helvetica,sans-serif">
    <div style="display:flex;justify-content:space-between;align-items:flex-end;border-bottom:3px solid #0f5132;padding-bottom:10px;margin-bottom:14px">
      <div><div style="font-size:12px;color:#555;letter-spacing:.08em">PROSEDUR OPERASI STANDARD (SOP)</div><div style="font-size:24px;font-weight:700">${E(s.icon||'')} ${E(s.title)}</div></div>
      <div style="text-align:right;font-size:12px;color:#555">${E(co)}<br>Dikemas kini ${dd(s.at)}</div></div>
    ${bodyHTML(s.body,true)}</div>`).join('');
}

let fs=null, SOP=[], RD=[], host=null, edit=null, open='', msg='';
const sorted=()=>SOP.slice().sort((a,b)=>(a.ord??99)-(b.ord??99)||(a.at||0)-(b.at||0));
const staffList=()=>(db.employees||[]).filter(e=>e.uid&&e.access!==false&&!(e.end&&e.end<new Date().toISOString().slice(0,10)));
const readers=s=>{ const ok=new Set(RD.filter(r=>r.s===s.id&&(r.v||0)>=(s.at||0)).map(r=>r.emp)); return ok; };

/* ---------- Admin: HR → SOP ---------- */
function admHTML(){
  const L=sorted(), A=staffList();
  if(edit) { const s=edit;
    return `<div class="hr-sec" style="margin-top:0"><h3 style="margin-top:0">${s.id?'✏ Edit SOP':'+ SOP baru'}</h3>
      <div class="sp-f"><div><label>Ikon</label><select data-si>${ICONS.map(i=>`<option ${i===s.icon?'selected':''}>${i}</option>`).join('')}</select></div>
      <div style="flex:1"><label>Tajuk</label><input data-st maxlength="80" value="${E(s.title||'')}" placeholder="cth: Buka kedai"></div></div>
      <label style="margin-top:8px">Langkah <span class="muted" style="font-weight:400">— satu baris satu langkah. Baris bermula dengan # menjadi sub-tajuk.</span></label>
      <textarea data-sb rows="16" maxlength="8000" style="font:13px/1.5 ui-monospace,Menlo,monospace">${E(s.body||'')}</textarea>
      <div class="row" style="margin-top:8px;gap:6px"><button type="button" class="btn pri" data-ssave>💾 Simpan</button><button type="button" class="btn" data-sx>Batal</button>${s.id?'<span style="flex:1"></span><button type="button" class="btn bad" data-sdel>🗑 Padam</button>':''}</div>
      ${s.id?'<div class="note">Selepas disimpan, semua staff perlu tekan "Faham" semula untuk SOP ini.</div>':'<div class="note">SOP baru bermula Off. Tekan On dalam senarai bila sedia untuk staff.</div>'}</div>`; }
  return `<div class="x3-top"><button type="button" class="btn pri" data-snew>+ SOP baru</button>${L.length?'<button type="button" class="btn" data-spdfall>🖨 Semua SOP (PDF)</button>':''}<span data-smsg class="muted" style="font-size:13px">${E(msg)}</span></div>
    ${L.length?`<div class="hr-list">${L.map((s,i)=>{ const ok=readers(s), n=A.filter(e=>ok.has(e.id)).length;
      return `<div class="sp-it"><div class="sp-h" data-so="${s.id}"><span class="sp-ic">${E(s.icon||'📘')}</span><div style="flex:1;min-width:0"><b>${E(s.title)}</b><div class="muted" style="font-size:12.5px">${s.on!==false?'Staff nampak':'<b style="color:var(--warn)">Tersembunyi dari staff</b>'} · ${steps(s.body)} langkah · ${dd(s.at)}</div></div>
        <div class="sp-r"><button type="button" class="sp-sw ${s.on!==false?'on':''}" data-son="${s.id}" aria-label="Staff nampak"><i></i><span>${s.on!==false?'On':'Off'}</span></button>${s.on!==false?`<span class="tag ${A.length&&n===A.length?'ok':'warn'}">Faham ${n}/${A.length}</span>`:''}</div></div>
        ${open===s.id?`<div class="sp-x"><div class="sp-who">${A.map(e=>`<span class="tag ${ok.has(e.id)?'ok':''}">${ok.has(e.id)?'✔ ':''}${E(e.name)}</span>`).join(' ')||'<span class="muted">Tiada staff ada akaun app.</span>'}</div>
          <div class="sp-body">${bodyHTML(s.body)}</div>
          <div class="row" style="gap:6px;margin-top:8px"><button type="button" class="btn sm" data-se="${s.id}">✏ Edit</button><button type="button" class="btn sm" data-spdf="${s.id}">🖨 PDF</button>
            <button type="button" class="btn sm" data-sup="${s.id}" ${i?'':'disabled'}>▲</button><button type="button" class="btn sm" data-sdn="${s.id}" ${i<L.length-1?'':'disabled'}>▼</button></div></div>`:''}</div>`; }).join('')}</div>`
      :`<div class="empty">Belum ada SOP.<div style="margin-top:10px"><button type="button" class="btn ok" data-sdraf>📘 Guna draf 5 SOP ALFAZ</button></div><div class="muted" style="font-size:13px;margin-top:6px">Buka kedai · Tutup kedai &amp; closing · Kebersihan &amp; keselamatan makanan · Layanan pelanggan · Disiplin staff. Semua bermula <b>Off</b> (staff belum nampak) — semak &amp; ubah dulu, kemudian tekan On.</div></div>`}`;
}
async function pdfOut(L,name){
  if(!window.pdfFromHTML){ alert('Alat PDF tiada.'); return; }
  msg='Menyediakan PDF…'; draw();
  try{ const file=await window.pdfFromHTML(pdfHTML(L),name+'.pdf'); const s=await window.sharePDF({file,text:name,phone:''}); msg=s==='download'?'✔ PDF dimuat turun':s==='shared'?'✔ PDF dikongsi':''; }
  catch(e){ msg='Gagal: '+(e.message||e); } draw();
}
function wire(el){
  el.oninput=null; el.onchange=null;
  el.onclick=async ev=>{ const t=ev.target, g=s=>t.closest(s);
    if(g('[data-snew]')){ edit={icon:'📘',title:'',body:''}; draw(); return; }
    if(g('[data-sx]')){ edit=null; draw(); return; }
    if(g('[data-sdraf]')){ const b=g('[data-sdraf]'); b.disabled=true; const bt=fs.batch(), now=Date.now();
      DRAF.forEach((s,i)=>bt.set(fs.collection('sop').doc(),{...s,ord:i,at:now,on:false})); try{ await bt.commit(); }catch(e){ alert('Gagal: '+e.message); b.disabled=false; } return; }
    if(g('[data-ssave]')){ const title=el.querySelector('[data-st]').value.trim(), body=el.querySelector('[data-sb]').value.replace(/\r/g,'').trim(), icon=el.querySelector('[data-si]').value;
      if(!title||!body){ alert('Isi tajuk dan langkah.'); return; }
      const o={title,body,icon,at:Date.now(),ord:edit.id?(edit.ord??99):SOP.length,on:edit.id?edit.on!==false:false};
      try{ if(edit.id) await fs.doc('sop/'+edit.id).set(o); else await fs.collection('sop').add(o); edit=null; msg='✔ SOP disimpan. Staff akan nampak dalam app.'; draw(); }catch(e){ alert('Gagal simpan: '+e.message); } return; }
    if(g('[data-sdel]')){ if(!confirm('Padam SOP "'+edit.title+'"?')) return; const id=edit.id;
      try{ const bt=fs.batch(); bt.delete(fs.doc('sop/'+id)); RD.filter(r=>r.s===id).forEach(r=>bt.delete(fs.doc('sopread/'+r.id))); await bt.commit(); edit=null; draw(); }catch(e){ alert('Gagal: '+e.message); } return; }
    const se=g('[data-se]'); if(se){ edit={...SOP.find(s=>s.id===se.dataset.se)}; draw(); return; }
    const pf=g('[data-spdf]'); if(pf){ const s=SOP.find(x=>x.id===pf.dataset.spdf); pdfOut([s],'SOP-'+window.pdfSafe(s.title)); return; }
    if(g('[data-spdfall]')){ pdfOut(sorted(),'SOP-Kedai'); return; }
    const mv=g('[data-sup]')||g('[data-sdn]'); if(mv){ const L=sorted(), i=L.findIndex(s=>s.id===(mv.dataset.sup||mv.dataset.sdn)), j=mv.dataset.sup?i-1:i+1; if(j<0||j>=L.length) return;
      [L[i],L[j]]=[L[j],L[i]]; const bt=fs.batch(); L.forEach((s,k)=>{ if(s.ord!==k) bt.update(fs.doc('sop/'+s.id),{ord:k}); }); try{ await bt.commit(); }catch(e){ alert('Gagal: '+e.message); } return; }
    const sw=g('[data-son]'); if(sw){ const s=SOP.find(x=>x.id===sw.dataset.son); const on=s.on===false; sw.disabled=true;
      try{ await fs.doc('sop/'+s.id).update({on}); msg=on?'✔ "'+s.title+'" kini dipaparkan kepada staff.':'"'+s.title+'" disembunyikan dari staff.'; }catch(e){ alert('Gagal: '+e.message); sw.disabled=false; } return; }
    const o=g('[data-so]'); if(o){ open=open===o.dataset.so?'':o.dataset.so; draw(); } };
}
function draw(){ if(!host||!host.isConnected) return; if(edit&&host.contains(document.activeElement)&&document.activeElement.matches('input,textarea')) return; host.innerHTML=admHTML(); wire(host); }

const css=document.createElement('style');
css.textContent=`.sp-it{border-top:1px solid var(--line)}.sp-it:first-child{border-top:0}
.sp-h{display:flex;align-items:center;gap:10px;padding:10px 0;cursor:pointer}
.sp-ic{width:36px;height:36px;border-radius:10px;display:grid;place-items:center;background:var(--bg);font-size:19px;flex:none}
.sp-x{padding:0 0 12px}.sp-who{display:flex;flex-wrap:wrap;gap:4px;margin-bottom:8px}
.sp-body{border:1px solid var(--line);border-radius:12px;padding:6px 12px;font-size:14px}
.sp-sec{font-weight:700;color:var(--pri);margin:10px 0 2px;font-size:14.5px}
.sp-ol{margin:2px 0;padding-left:24px}.sp-ol li{margin:5px 0}
.sp-sw{display:inline-flex;align-items:center;gap:6px;border:1px solid var(--line);background:var(--bg);border-radius:99px;padding:3px 9px 3px 3px;font:700 12px/1 inherit;color:var(--muted);cursor:pointer;flex:none}
.sp-sw i{width:30px;height:18px;border-radius:99px;background:color-mix(in srgb,var(--muted) 45%,transparent);position:relative;transition:.15s}
.sp-sw i::after{content:'';position:absolute;top:2px;left:2px;width:14px;height:14px;border-radius:50%;background:#fff;transition:.15s}
.sp-sw.on{color:var(--ok);border-color:color-mix(in srgb,var(--ok) 45%,transparent)}.sp-sw.on i{background:var(--ok)}.sp-sw.on i::after{left:14px}
.sp-r{display:flex;flex-direction:column;align-items:flex-end;gap:5px;flex:none}
.sp-f{display:flex;gap:8px}.sp-f select{width:auto}
.sp-nag{position:fixed;inset:0;z-index:90;background:rgba(0,0,0,.5);display:grid;place-items:center;padding:16px}
.sp-nb{background:var(--card);color:var(--text);border-radius:18px;padding:22px 18px 16px;width:100%;max-width:380px;text-align:center;box-shadow:0 10px 40px rgba(0,0,0,.3)}
.sp-nb h2{margin:8px 0 4px}.sp-nb p{margin:0 0 12px;font-size:14px}
.sp-nl{display:grid;gap:6px;margin-bottom:14px;text-align:left;max-height:40vh;overflow:auto}
.sp-nl div{display:flex;align-items:center;gap:8px;border:1px solid var(--line);border-radius:10px;padding:8px 10px;font-size:14px}.sp-nl b{flex:1}
#sdSop .sp-h{padding:9px 0}#sdSop .sp-it .sp-body{border:0;padding:0 2px}`;
document.head.appendChild(css);

/* Daftar dalam HR */
window.HRX=window.HRX||[];
window.HRX.push({k:'sop',n:'SOP',render:el=>{ host=el; edit=null; draw(); }});

let ready=false;
window.addEventListener('alfaz:owner',()=>{
  if(ready) return; ready=true; fs=firebase.firestore();
  fs.collection('sop').onSnapshot(q=>{ SOP=q.docs.map(d=>({id:d.id,...d.data()})); SOP.filter(s=>s.on===undefined).forEach(s=>fs.doc('sop/'+s.id).update({on:true}).catch(()=>{})); if(!edit) draw(); },()=>{});
  fs.collection('sopread').onSnapshot(q=>{ RD=q.docs.map(d=>({id:d.id,...d.data()})); if(!edit) draw(); },()=>{});
});

/* ---------- Staff: kad SOP kedai ---------- */
let sOn=false;
window.addEventListener('alfaz:staff',ev=>{
  const me=ev.detail||{}; if(sOn||!me.empId) return; sOn=true;
  const f=firebase.firestore(); let L=[], R=new Map(), op='', gL=false, gR=false, nag=false;
  /* Peringatan wajib baca SOP: sekali setiap kali portal dibuka */
  const remind=S=>{ if(nag||!gL||!gR) return; const U=S.filter(s=>(R.get(s.id)||0)<(s.at||0)); if(!U.length) return; nag=true;
    const o=document.createElement('div'); o.id='sopNag'; o.className='sp-nag';
    o.innerHTML=`<div class="sp-nb" role="dialog" aria-modal="true"><div style="font-size:34px;line-height:1">📘</div><h2>Wajib baca SOP</h2>
      <p class="muted">Ada <b>${U.length} SOP</b> yang anda belum baca. Sila baca dan tekan <b>"Saya faham"</b>.</p>
      <div class="sp-nl">${U.map(s=>`<div><span>${E(s.icon||'📘')}</span><b>${E(s.title)}</b><span class="tag bad">${R.has(s.id)?'Dikemas kini':'Baru'}</span></div>`).join('')}</div>
      <button type="button" class="btn pri" data-go style="width:100%">Baca sekarang</button><button type="button" class="btn" data-x style="width:100%;margin-top:8px">Nanti</button></div>`;
    o.onclick=e=>{ if(e.target.closest('[data-go]')){ o.remove(); const t=document.querySelector('#ptNav [data-t="me"]'); if(t) t.click(); op=U[0].id; draw();
        setTimeout(()=>{ const h=document.querySelector('#sdSop [data-o="'+op+'"]'); if(h) h.scrollIntoView({block:'start',behavior:'smooth'}); },60); }
      else if(e.target.closest('[data-x]')||e.target===o) o.remove(); };
    document.body.appendChild(o); };
  const draw=()=>{ let c=document.getElementById('sdSop');
    if(!L.length){ if(c) c.remove(); return; }
    if(!c){ const h=$('#pIn')&&$('#pIn').closest('.card'); if(!h) return; c=document.createElement('div'); c.className='card'; c.id='sdSop'; h.after(c); }
    const S=L.slice().sort((a,b)=>(a.ord??99)-(b.ord??99)), ok=s=>(R.get(s.id)||0)>=(s.at||0), un=S.filter(s=>!ok(s)).length;
    c.innerHTML=`<h2 style="margin-top:0">📘 SOP kedai${un?` <span class="tag bad">${un} belum baca</span>`:''}</h2>
      ${S.map(s=>`<div class="sp-it"><div class="sp-h" data-o="${s.id}"><span class="sp-ic">${E(s.icon||'📘')}</span><div style="flex:1;min-width:0"><b>${E(s.title)}</b><div class="muted" style="font-size:12.5px">${steps(s.body)} langkah</div></div>
        ${ok(s)?'<span class="tag ok">✔ Faham</span>':`<span class="tag bad">${R.has(s.id)?'Dikemas kini':'Baru'}</span>`}</div>
        ${op===s.id?`<div class="sp-x"><div class="sp-body">${bodyHTML(s.body)}</div>${ok(s)?'':`<button type="button" class="btn pri" data-f="${s.id}" style="width:100%;margin-top:10px">✔ Saya faham SOP ini</button>`}</div>`:''}</div>`).join('')}`;
    c.onclick=async e=>{ const b=e.target.closest('[data-f]');
      if(b){ const s=L.find(x=>x.id===b.dataset.f); b.disabled=true;
        try{ await f.doc('sopread/'+s.id+'_'+me.empId).set({s:s.id,emp:me.empId,name:me.name||'',at:Date.now(),v:s.at||0}); R.set(s.id,s.at||0); op=''; draw(); }
        catch(err){ b.disabled=false; alert('Gagal: '+(err.code==='permission-denied'?'tiada kebenaran':err.message)); } return; }
      const h=e.target.closest('[data-o]'); if(h){ op=op===h.dataset.o?'':h.dataset.o; draw(); if(op) h.scrollIntoView({block:'nearest'}); } };
    remind(S); };
  f.collection('sop').where('on','==',true).onSnapshot(q=>{ L=q.docs.map(d=>({id:d.id,...d.data()})); gL=true; draw(); },()=>{});
  f.collection('sopread').where('emp','==',me.empId).onSnapshot(q=>{ R=new Map(q.docs.map(d=>[d.data().s,d.data().v||0])); gR=true; draw(); },()=>{});
});
})();
