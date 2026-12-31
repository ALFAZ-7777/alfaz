/* Alfaz Sistem — Peringatan BELUM DIBAYAR (admin sahaja).
   Senarai ringkas barang/bil yang belum dibayar kepada pembekal. Disimpan dalam db.settings.bills
   (ikut state/main — tiada koleksi baru). Popup naik setiap kali app admin dibuka jika ada yang belum dibayar. */
(function(){
'use strict';
const $=s=>document.querySelector(s);
const E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const RM=n=>'RM '+(+n||0).toLocaleString('en-MY',{minimumFractionDigits:2,maximumFractionDigits:2});
const td=()=>typeof today==='function'?today():new Date(Date.now()+8*36e5).toISOString().slice(0,10);
const dmy=d=>d?d.slice(8,10)+'/'+d.slice(5,7)+'/'+d.slice(0,4):'';
const ago=d=>{ const n=Math.round((Date.parse(td())-Date.parse(d))/864e5); return n<=0?'hari ini':n===1?'semalam':n+' hari lepas'; };
const list=()=>{ if(typeof db==='undefined'||!db.settings) return []; if(!Array.isArray(db.settings.bills)) db.settings.bills=[]; return db.settings.bills; };

const css=document.createElement('style');
css.textContent=`
#blPop{position:fixed;inset:0;z-index:60;background:rgba(0,0,0,.45);display:flex;align-items:flex-end;justify-content:center}
#blPop[hidden]{display:none}
#blPop .in{background:var(--card);width:100%;max-width:520px;max-height:88vh;overflow:auto;border-radius:26px 26px 0 0;padding:10px 18px calc(18px + env(safe-area-inset-bottom,0px));overscroll-behavior:contain}
@media (min-width:701px){#blPop{align-items:center}#blPop .in{border-radius:22px}}
#blPop .bl-h{display:flex;align-items:center;gap:10px;margin:4px 0 10px}
#blPop .bl-h b{font-size:19px;flex:1}
#blPop .bl-x{width:36px;height:36px;border-radius:50%;border:0;background:var(--bg);color:var(--text);font-size:17px;cursor:pointer}
#blPop .bl-tot{display:flex;justify-content:space-between;align-items:baseline;background:var(--warn-soft);border-radius:14px;padding:10px 14px;margin-bottom:6px}
#blPop .bl-tot span{color:var(--muted);font-size:13px}#blPop .bl-tot b{font-size:22px;color:var(--warn)}
#blPop .bl-r{display:flex;align-items:center;gap:10px;padding:11px 0;border-top:1px solid var(--line)}
#blPop .bl-r:first-of-type{border-top:0}
#blPop .bl-ic{width:38px;height:38px;border-radius:12px;background:var(--warn-soft);display:grid;place-items:center;font-size:17px;flex:none}
#blPop .bl-tx{flex:1;min-width:0}#blPop .bl-tx b{display:block}#blPop .bl-tx small{display:block;color:var(--muted);font-size:12.5px}
#blPop .bl-tx em{font-style:normal;font-weight:700;color:var(--text)}
#blPop .bl-r.old .bl-tx small span{color:var(--bad);font-weight:700}
#blPop .bl-ok{border:1px solid var(--line);background:var(--card);color:var(--ok);font:700 13px system-ui,sans-serif;border-radius:999px;padding:7px 11px;cursor:pointer;white-space:nowrap}
#blPop .bl-del{border:0;background:none;color:var(--muted);font-size:15px;cursor:pointer;padding:4px}
#blPop .bl-none{color:var(--ok);padding:14px 2px;text-align:center}
#blPop .bl-f{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px;background:var(--bg);border-radius:16px;padding:12px}
#blPop .bl-f>div:first-child{grid-column:1/-1}
#blPop .bl-f label{font-size:12.5px;color:var(--muted)}
#blPop .bl-btns{display:flex;gap:8px;margin-top:12px}#blPop .bl-btns .btn{flex:1;padding:12px;font-weight:700}
`;
document.head.appendChild(css);

let pop=null, adding=false;
function draw(){
  if(!pop) return;
  const L=list().slice().sort((a,b)=>(a.date||'').localeCompare(b.date||'')), tot=L.reduce((t,b)=>t+(+b.amt||0),0);
  pop.innerHTML=`<div class="in" role="dialog" aria-label="Belum dibayar"><div class="grab"></div>
    <div class="bl-h"><span style="font-size:22px">⏳</span><b>Belum dibayar${L.length?` (${L.length})`:''}</b><button type="button" class="bl-x" data-bl="close" aria-label="Tutup">✕</button></div>
    ${L.length?`${tot?`<div class="bl-tot"><span>Jumlah belum dibayar</span><b>${RM(tot)}</b></div>`:''}
      ${L.map(b=>{ const n=Math.round((Date.parse(td())-Date.parse(b.date))/864e5);
        return `<div class="bl-r${n>=7?' old':''}"><span class="bl-ic">🧾</span><div class="bl-tx"><b>${E(b.item)}</b><small>${b.sup?E(b.sup)+' · ':''}${b.amt?`<em>${RM(b.amt)}</em> · `:''}<span>${dmy(b.date)} (${ago(b.date)})</span></small></div>
          <button type="button" class="bl-ok" data-ok="${b.id}">✔ Dah bayar</button><button type="button" class="bl-del" data-del="${b.id}" aria-label="Padam">🗑</button></div>`; }).join('')}`
      :'<div class="bl-none">✔ Tiada barang yang belum dibayar.</div>'}
    ${adding?`<form class="bl-f" id="blF"><div><label>Barang / bil</label><input name="item" required maxlength="60" placeholder="cth: Udang 10 kg"></div>
        <div><label>Pembekal (pilihan)</label><input name="sup" maxlength="40" placeholder="cth: Pak Mat"></div>
        <div><label>Jumlah RM (pilihan)</label><input name="amt" type="number" min="0" step="0.01" inputmode="decimal"></div>
        <div style="grid-column:1/-1"><label>Tarikh terima barang</label><input name="date" type="date" value="${td()}" required></div>
        <div class="bl-btns" style="grid-column:1/-1;margin-top:4px"><button type="button" class="btn" data-bl="cancel">Batal</button><button class="btn pri">Simpan</button></div></form>`
      :`<div class="bl-btns"><button type="button" class="btn" data-bl="close">Tutup</button><button type="button" class="btn pri" data-bl="add">+ Tambah</button></div>`}
  </div>`;
  const f=pop.querySelector('#blF'); if(f){ setTimeout(()=>f.item.focus(),50);
    f.onsubmit=ev=>{ ev.preventDefault(); const v=Object.fromEntries(new FormData(f));
      list().push({id:(typeof uid==='function'?uid():Date.now().toString(36)),item:v.item.trim(),sup:(v.sup||'').trim(),amt:+v.amt||0,date:v.date||td()});
      adding=false; save(); draw(); badge(); }; }
}
function open(){
  if(!pop){ pop=document.createElement('div'); pop.id='blPop'; document.body.appendChild(pop);
    pop.onclick=e=>{ if(e.target===pop) return close();
      const a=e.target.closest('[data-bl]'), ok=e.target.closest('[data-ok]'), del=e.target.closest('[data-del]');
      if(a){ const k=a.dataset.bl; if(k==='close') return close(); if(k==='add'){ adding=true; draw(); } if(k==='cancel'){ adding=false; draw(); } return; }
      const id=(ok||del||{}).dataset; if(!id) return;
      const L=list(), i=L.findIndex(b=>b.id===(id.ok||id.del)); if(i<0) return; const b=L[i];
      if(ok&&!confirm(`Tanda "${b.item}"${b.amt?' ('+RM(b.amt)+')':''} sudah dibayar?`)) return;
      if(del&&!confirm(`Padam "${b.item}" dari senarai?`)) return;
      L.splice(i,1); save(); draw(); badge(); }; }
  adding=false; draw(); pop.hidden=false;
}
function close(){ if(pop) pop.hidden=true; adding=false; }
// bilangan untuk menu
function badge(){ window.alfazBillsN=list().length; }
window.alfazBills={open, count:()=>list().length};

let shown=false;
function boot(){
  badge();
  if(shown) return; shown=true;
  let seen=false; try{ seen=sessionStorage.getItem('alfaz.blSeen')==='1'; sessionStorage.setItem('alfaz.blSeen','1'); }catch(_){}
  if(!seen&&list().length) setTimeout(open,700);
}
window.addEventListener('alfaz:owner',boot);
// mod luar talian (tiada Firebase): terus mula selepas halaman dimuat
if(!window.firebase||!window.FIREBASE_CONFIG||!window.FIREBASE_CONFIG.projectId) window.addEventListener('load',()=>setTimeout(boot,300));
})();
