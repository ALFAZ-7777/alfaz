/* Alfaz Sistem — slip gaji PDF & kongsi ke WhatsApp.
   Langkah 1: "Hantar PDF" menyediakan fail. Langkah 2: "Kongsi ke WhatsApp" membuka menu Kongsi telefon
   (perlu ditekan terus oleh pengguna — syarat pelayar). Komputer / pelayar lama: muat turun + WhatsApp Web. */
(function(){
'use strict';
if(typeof window.slip!=='function'||typeof window.payroll!=='function') return;
const $=s=>document.querySelector(s);
const LIBS=['https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js',
            'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js'];
const load=src=>new Promise((res,rej)=>{const s=document.createElement('script');s.src=src;s.onload=res;s.onerror=()=>rej(new Error('Gagal memuat alat PDF. Semak sambungan internet.'));document.head.appendChild(s);});
async function libs(){ if(!window.html2canvas) await load(LIBS[0]); if(!window.jspdf) await load(LIBS[1]); }

const css=document.createElement('style');
css.textContent=`#pdfDlg{border:1px solid var(--line);border-radius:12px;background:var(--card);color:var(--text);max-width:560px;width:calc(100% - 32px);padding:0}
#pdfDlg::backdrop{background:rgba(0,0,0,.45)}
#pdfDlg .b{padding:20px}
#pdfDlg .r{display:flex;align-items:center;justify-content:space-between;gap:10px;border-top:1px solid var(--line);padding:10px 0}
#pdfDlg .r .who{min-width:0}
#pdfDlg .r .who div{font-size:12px;color:var(--muted)}
.pdfwork{position:fixed;left:-10000px;top:0;width:794px;background:#fff;color:#1d2330;padding:0;
  --bg:#fff;--card:#fff;--text:#1d2330;--muted:#6b7280;--line:#e3e6eb;--pri:#0a5430;
  font:15px/1.45 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
.pdfwork .noprint{display:none!important}
.pdfwork .lt{border:0;border-radius:0;min-height:1123px;box-sizing:border-box}
.pdfwork .os{border:0;border-radius:0;padding:40px 40px 34px;min-height:1123px;box-sizing:border-box;font-size:13px}
/* PDF sentiasa susun atur A4 penuh, walaupun dijana di telefon */
.pdfwork .os-hd,.pdfwork .os-ft{flex-direction:row}.pdfwork .os-tt{text-align:right}.pdfwork .os-tt table{margin-left:auto}.pdfwork .os-tt td{padding:1px 0 1px 10px}
.pdfwork .os-emp{grid-template-columns:1fr 1fr}.pdfwork .os-emp>div:nth-child(odd){border-right:1px solid #eef0f3}
.pdfwork .os-cols{grid-template-columns:1fr 1fr!important}.pdfwork .os-cols.one{grid-template-columns:1fr!important}
.pdfwork .os-net{flex-direction:row;align-items:center;gap:16px}.pdfwork .os-cop{align-self:auto}.pdfwork .os-wm{font-size:150px}.pdfwork .os-c3{grid-template-columns:repeat(var(--n,3),1fr)!important}`;
document.head.appendChild(css);

/* HTML slip tanpa membuka tetingkap slip */
function slipHTML(empId,half){
  const d=$('#dlg'), body=$('#dlgBody'), keep=body.innerHTML, wasOpen=d.open, sm=d.showModal;
  d.showModal=()=>{}; try{ window.__slipNoBtn=true; slip(empId,half); } finally{ window.__slipNoBtn=false; d.showModal=sm; }
  const html=body.innerHTML; if(wasOpen) body.innerHTML=keep; return html;
}
const phoneWA=p=>{ let n=String(p||'').replace(/\D/g,''); if(!n) return ''; if(n.startsWith('0')) n='6'+n; else if(!n.startsWith('6')) n='60'+n; return n; };
const safe=s=>String(s).replace(/[–—]/g,'-').normalize('NFKD').replace(/[^\w\s-]/g,'').trim().replace(/\s+/g,'-');

// Jana PDF → {file, text, phone, name}
async function pdfFromHTML(html,fname){
  await libs();
  const box=document.createElement('div'); box.className='pdfwork';
  box.innerHTML=html;
  document.body.appendChild(box);
  try{
    await Promise.all([...box.querySelectorAll('img')].map(i=>i.complete?0:new Promise(r=>{i.onload=i.onerror=r;})));
    const c=await html2canvas(box,{scale:2,backgroundColor:'#ffffff',useCORS:true,logging:false});
    const {jsPDF}=window.jspdf, pdf=new jsPDF({unit:'mm',format:'a4'});
    const W=210, H=c.height*W/c.width, pageH=297, img=c.toDataURL('image/jpeg',0.92);
    let y=0; pdf.addImage(img,'JPEG',0,0,W,H);
    while(H-y>pageH+2){ y+=pageH; pdf.addPage(); pdf.addImage(img,'JPEG',0,-y,W,H); }
    return new File([pdf.output('blob')],fname,{type:'application/pdf'});
  } finally{ box.remove(); }
}
/* Slip dibekukan: salinan slip semasa ditanda dibayar (stdoc/s_KEY) */
const FZ={};
async function frozen(k){ if(FZ[k]!==undefined) return FZ[k];
  try{ if(!window.firebase||!firebase.firestore) return null; const d=await firebase.firestore().doc('stdoc/s_'+k.replace('#','-')).get(); const x=d.exists?d.data():null; FZ[k]=x&&x.html?{html:x.html,net:x.net}:null; }
  catch(_){ return null; } return FZ[k]; }
window.alfazFrozenSet=(k,v)=>{ FZ[k]=v; };
const keyOf=(empId,m,half)=>{ const e=emp(empId); return adjKey(empId,m,e&&e.freq==='monthly'?0:+half); };
async function makePDF(empId,half,html){
  if(!html){ const m0=$('#payMonth').value, k=keyOf(empId,m0,half); if(db.paid[k]){ const f=await frozen(k); if(f) html=f.html; } }
  const m=$('#payMonth').value, p=payroll(empId,m,half), e=p.e, per=periodLabel(m,p.half);
  const file=await pdfFromHTML(html||slipHTML(empId,half),`Slip-Gaji-${safe(e.name)}-${safe(per)}.pdf`);
  const pd=db.paid[adjKey(empId,m,p.half)], text=`Slip gaji ${per} – ${e.name}\nGaji bersih: ${rm(pd?pd.net:p.net)}`;
  return {file,text,phone:phoneWA(e.phone),name:e.name};
}
function canShareFile(f){ try{ return !!(navigator.canShare&&navigator.share&&navigator.canShare({files:[f]})); }catch(e){ return false; } }
// Mesti dipanggil terus dari ketikan pengguna
async function sharePDF(r){
  if(canShareFile(r.file)){
    try{ await navigator.share({files:[r.file],title:r.file.name,text:r.text}); return 'shared'; }
    catch(e){ if(e&&e.name==='AbortError') return 'cancel'; }
  }
  const a=document.createElement('a'); a.href=URL.createObjectURL(r.file); a.download=r.file.name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href),60000);
  window.open('https://wa.me/'+(r.phone||'')+'?text='+encodeURIComponent(r.text+'\n(Slip PDF dilampirkan)'),'_blank','noopener');
  return 'download';
}
window.slipHTMLFor=function(empId,m,h){ const pm=$('#payMonth'), o=pm.value; pm.value=m;
  try{ const d=document.createElement('div'); d.innerHTML=slipHTML(empId,h); d.querySelectorAll('.noprint').forEach(x=>x.remove()); return d.innerHTML; } finally{ pm.value=o; } };
window.pdfFromHTML=pdfFromHTML; window.sharePDF=sharePDF; window.phoneWA=phoneWA; window.pdfSafe=safe;
const DONE={shared:'✔ Dikongsi',download:'✔ PDF dimuat turun — lampirkan di WhatsApp',cancel:'Dibatalkan'};

/* Butang dalam slip */
const _slip=window.slip;
window.slip=function(empId,half){
  const r=_slip.apply(this,arguments);
  if(window.__slipNoBtn) return r;
  const row=$('#dlgBody .slip .noprint'); if(!row) return r;
  const b=document.createElement('button'); b.className='btn pri'; b.textContent='📤 Hantar PDF';
  const msg=document.createElement('div'); msg.className='note'; msg.style.cssText='width:100%;margin:0';
  row.prepend(b); row.style.flexWrap='wrap'; row.append(msg);
  let ready=null;
  // gaji sudah dibayar: papar slip asal semasa dibayar
  const m=$('#payMonth').value, k=keyOf(empId,m,half), pd=db.paid[k];
  if(pd) frozen(k).then(f=>{ const os=$('#dlgBody .slip > .os'); if(!f||!os||!os.isConnected) return;
    const t=document.createElement('div'); t.innerHTML=f.html; const fo=t.querySelector('.os'); if(!fo) return;
    const live=os, diff=Math.abs(payroll(empId,m,half).net-pd.net)>0.004; os.replaceWith(fo); ready=null;
    const n=document.createElement('div'); n.className='note'; n.style.cssText='width:100%;margin:0';
    n.innerHTML='🔒 Slip asal semasa dibayar — tidak berubah walaupun rekod jam / tetapan diubah.'+(diff?' <button type="button" class="btn sm" data-fzt>Lihat kiraan semasa</button>':'');
    row.append(n); let cur=fo;
    const bt=n.querySelector('[data-fzt]'); if(bt) bt.onclick=()=>{ const nx=cur===fo?live:fo; cur.replaceWith(nx); cur=nx; ready=null; b.textContent='📤 Hantar PDF';
      bt.textContent=cur===fo?'Lihat kiraan semasa':'Kembali ke slip asal'; n.firstChild.textContent=cur===fo?'🔒 Slip asal semasa dibayar — tidak berubah walaupun rekod jam / tetapan diubah. ':'⚠ Ini kiraan semasa (berbeza dari yang dibayar). '; };
  });
  b.onclick=async()=>{
    if(ready){ const s=await sharePDF(ready); msg.textContent=DONE[s]||''; return; }
    b.disabled=true; b.textContent='Menyediakan PDF…';
    try{ ready=await makePDF(empId,half,$('#dlgBody').innerHTML); b.textContent='📤 Kongsi ke WhatsApp'; msg.textContent='PDF sedia. Tekan "Kongsi ke WhatsApp", pilih WhatsApp dan nama staff.'; }
    catch(e){ b.textContent='📤 Hantar PDF'; msg.textContent=e.message||String(e); }
    b.disabled=false;
  };
  return r;
};

/* Hantar semua slip (tab Gaji) */
const dlg2=document.createElement('dialog'); dlg2.id='pdfDlg'; dlg2.innerHTML='<div class="b" id="pdfBody"></div>'; document.body.appendChild(dlg2);
function openAll(){
  const m=$('#payMonth').value, h=+$('#payHalf').value, P=db.employees.map(e=>payroll(e.id,m,h)).filter(p=>p.gross>0||p.net>0);
  $('#pdfBody').innerHTML=`<h2 style="margin-top:0">Hantar slip gaji – ${esc(periodLabel(m,h))}</h2>
    <p class="muted" style="margin-top:0">Untuk setiap staff: tekan <b>Sediakan</b>, kemudian <b>Kongsi</b> dan pilih WhatsApp &amp; nama staff. Pekerja "sebulan sekali" ikut slip ${esc(monthLabel(m))}.</p>
    ${P.length?P.map(p=>`<div class="r"><div class="who"><b>${esc(p.e.name)}</b><div>${p.half?periodLabel(m,p.half):monthLabel(m)} · ${rm(p.net)}${p.e.phone?' · '+esc(p.e.phone):''}</div><div class="st" data-st="${p.e.id}"></div></div>
      <button class="btn sm pri" data-pdf="${p.e.id}" data-h="${p.half}">Sediakan</button></div>`).join(''):'<div class="empty">Tiada slip untuk tempoh ini.</div>'}
    <div class="row" style="margin-top:12px"><button class="btn" id="pdfClose">Tutup</button></div>`;
  $('#pdfClose').onclick=()=>dlg2.close();
  const ready={};
  $('#pdfBody').querySelectorAll('[data-pdf]').forEach(b=>b.onclick=async()=>{
    const id=b.dataset.pdf, st=$(`#pdfBody [data-st="${id}"]`);
    if(ready[id]){ const s=await sharePDF(ready[id]); st.textContent=DONE[s]||''; if(s!=='cancel'){ b.textContent='Kongsi semula'; } return; }
    b.disabled=true; b.textContent='Menyediakan…';
    try{ ready[id]=await makePDF(id,+b.dataset.h); b.textContent='📤 Kongsi'; b.classList.add('ok'); }
    catch(e){ b.textContent='Sediakan'; st.textContent=e.message||String(e); }
    b.disabled=false;
  });
  dlg2.showModal();
}
const btn=document.createElement('button'); btn.className='btn'; btn.textContent='📤 Hantar semua slip'; btn.onclick=openAll;
const pa=$('#payAllBtn'); if(pa) pa.after(btn);
})();
