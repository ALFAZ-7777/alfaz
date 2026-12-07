/* Alfaz Sistem — MC (sijil cuti sakit). Disimpan dalam Firestore mc/{idCuti} = {emp, data (dataURL), type, at}.
   Gambar dikecilkan dalam telefon dahulu (JPEG) supaya muat dalam had dokumen Firestore. */
(function(){
'use strict';
const MAXC=900000; // had panjang dataURL (aksara) — dokumen Firestore maks 1 MiB

function readURL(file){ return new Promise((res,rej)=>{ const r=new FileReader(); r.onload=()=>res(r.result); r.onerror=()=>rej(r.error); r.readAsDataURL(file); }); }
function loadImg(src){ return new Promise((res,rej)=>{ const i=new Image(); i.onload=()=>res(i); i.onerror=()=>rej(new Error('Gambar tidak dapat dibaca. Cuba ambil gambar semula.')); i.src=src; }); }
// Pulangkan {data, type}. Gambar → JPEG (maks 1600px, kualiti menurun hingga muat). PDF → asal jika kecil.
async function mcPrep(file){
  if(!file) throw new Error('Tiada fail.');
  if(file.type==='application/pdf'){
    const d=await readURL(file); if(d.length>MAXC) throw new Error('Fail PDF terlalu besar (maks ~650 KB). Ambil gambar MC sahaja.');
    return {data:d,type:'application/pdf'};
  }
  if(!/^image\//.test(file.type)) throw new Error('Sila pilih gambar MC (JPG/PNG) atau PDF.');
  const img=await loadImg(URL.createObjectURL(file));
  let side=1600, q=0.72, out='';
  for(let i=0;i<8;i++){
    const k=Math.min(1,side/Math.max(img.naturalWidth,img.naturalHeight)), w=Math.round(img.naturalWidth*k), h=Math.round(img.naturalHeight*k);
    const c=document.createElement('canvas'); c.width=w; c.height=h; const g=c.getContext('2d'); g.fillStyle='#fff'; g.fillRect(0,0,w,h); g.drawImage(img,0,0,w,h);
    out=c.toDataURL('image/jpeg',q); if(out.length<=MAXC) break;
    if(q>0.5) q-=0.1; else side=Math.round(side*0.8);
  }
  URL.revokeObjectURL(img.src);
  if(out.length>MAXC) throw new Error('Gambar terlalu besar. Cuba ambil gambar semula.');
  return {data:out,type:'image/jpeg'};
}
window.mcPrep=mcPrep;
const fsx=()=>firebase.firestore();
// Admin: muat naik MC untuk cuti sedia ada
window.mcPick=function(id){
  const l=(db.leaves||[]).find(x=>x.id===id); if(!l) return;
  const inp=document.createElement('input'); inp.type='file'; inp.accept='image/*,application/pdf';
  inp.onchange=async()=>{ const f=inp.files[0]; if(!f) return;
    try{ const m=await mcPrep(f); await fsx().doc('mc/'+id).set({emp:l.emp,...m,at:Date.now()}); const x=db.leaves.find(v=>v.id===id); if(x){ x.mc=true; save(); render(); } }
    catch(e){ alert('Gagal muat naik MC: '+(e.message||e)); } };
  inp.click();
};
window.mcSave=async function(id,emp,file){ const m=await mcPrep(file); await fsx().doc('mc/'+id).set({emp,...m,at:Date.now()}); };
// Butang "📎 MC" untuk senarai cuti
window.mcBtn=function(l,admin){
  if(l.mc) return `<button type="button" class="btn sm" onclick="event.stopPropagation();viewMC('${l.id}')">📎 MC</button>`;
  if(admin&&l.type==='SL') return `<button type="button" class="btn sm" onclick="event.stopPropagation();mcPick('${l.id}')">+ MC</button>`;
  return '';
};
window.viewMC=async function(id){
  const d=document.createElement('dialog');
  d.style.cssText='max-width:720px;width:calc(100% - 24px);border:0;border-radius:16px;padding:14px;background:var(--card);color:var(--text)';
  d.innerHTML='<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px"><b>📎 Sijil cuti sakit (MC)</b><button type="button" class="btn sm" data-x="1">Tutup</button></div><div data-b="1" class="muted">Memuatkan…</div>';
  document.body.appendChild(d); d.addEventListener('close',()=>d.remove()); d.querySelector('[data-x]').onclick=()=>d.close(); d.showModal();
  const b=d.querySelector('[data-b]');
  try{
    const s=await fsx().doc('mc/'+id).get(); if(!s.exists){ b.textContent='MC tidak dijumpai.'; return; }
    const m=s.data(), blob=await (await fetch(m.data)).blob(), url=URL.createObjectURL(blob);
    d.addEventListener('close',()=>URL.revokeObjectURL(url));
    const when=m.at?new Date(m.at).toLocaleString('ms-MY',{timeZone:'Asia/Kuala_Lumpur',day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'}):'';
    b.className=''; b.innerHTML=(m.type==='application/pdf'
      ?`<div style="padding:20px;text-align:center;border:1px dashed var(--line);border-radius:12px">📄 MC dalam bentuk PDF</div>`
      :`<img src="${url}" alt="MC" style="display:block;max-width:100%;max-height:70vh;margin:0 auto;border-radius:10px;background:#fff">`)
      +`<div class="row" style="margin-top:10px;justify-content:space-between;align-items:center"><span class="muted" style="font-size:13px">Dimuat naik ${when}</span><a class="btn sm" href="${url}" download="MC-${id}.${m.type==='application/pdf'?'pdf':'jpg'}" target="_blank" rel="noopener">${m.type==='application/pdf'?'Buka PDF':'Muat turun'}</a></div>`;
  }catch(e){ b.textContent='Tidak dapat membuka MC: '+(e.code==='permission-denied'?'tiada kebenaran (kemas kini peraturan Firebase).':e.message); }
};
})();
