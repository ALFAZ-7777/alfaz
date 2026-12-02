/* Alfaz Sistem: pasang sebagai app (PWA) */
(function(){
'use strict';
if('serviceWorker' in navigator){
  navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(r=>r.update()).catch(()=>{});
  // versi baru diaktifkan: muat semula sekali supaya paparan terkini digunakan
  let reloaded=false; const had=!!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange',()=>{ if(had&&!reloaded){ reloaded=true; location.reload(); } });
}

const standalone=window.matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
if(standalone) return;
const ua=navigator.userAgent;
const ios=/iphone|ipad|ipod/i.test(ua)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const inApp=/FBAN|FBAV|Instagram|WhatsApp|Line\/|; wv\)/i.test(ua);
const KEY='alfaz.installHide';
let hidden=false; try{ hidden=localStorage.getItem(KEY)==='1'; }catch(e){}
let deferred=null;

const css=document.createElement('style');
css.textContent=`#pwaBtn{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(16px + env(safe-area-inset-bottom,0px));z-index:30;display:flex;align-items:center;gap:4px;background:var(--pri);color:#fff;border-radius:99px;box-shadow:0 4px 16px rgba(0,0,0,.25);font:600 15px system-ui,sans-serif}
#pwaBtn button{background:none;border:0;color:inherit;font:inherit;cursor:pointer;padding:10px 6px 10px 16px}
#pwaBtn .x{padding:10px 14px 10px 6px;opacity:.8;font-weight:400}`;
document.head.appendChild(css);

function showHelp(){
  const steps=inApp
    ? `<p>Anda sedang membuka dari dalam app lain (contohnya WhatsApp). Buka pautan ini dalam <b>${ios?'Safari':'Chrome'}</b> dahulu:</p>
       <ol><li>Tekan menu <b>⋯</b> atau <b>⋮</b> di atas</li><li>Pilih <b>Buka dalam ${ios?'Safari':'Chrome'}</b> / <b>Open in browser</b></li><li>Kemudian tekan <b>Pasang app</b> sekali lagi</li></ol>`
    : ios
    ? `<ol><li>Tekan butang <b>Kongsi</b> (kotak dengan anak panah ke atas ⬆) di bawah atau atas skrin</li>
       <li>Skrol ke bawah, pilih <b>Add to Home Screen</b> / <b>Tambah ke Skrin Utama</b></li>
       <li>Tekan <b>Add</b> / <b>Tambah</b></li></ol>`
    : `<ol><li>Tekan menu <b>⋮</b> di atas kanan Chrome</li><li>Pilih <b>Install app</b> atau <b>Add to Home screen</b></li></ol>`;
  const d=document.getElementById('dlg'), b=document.getElementById('dlgBody');
  b.innerHTML=`<h2 style="margin-top:0">Pasang Alfaz Sistem</h2>${steps}<p class="muted">Ikon <b>Alfaz Sistem</b> akan muncul di skrin utama telefon.</p><div class="row"><button class="btn pri" id="pwaOk">OK</button></div>`;
  d.showModal(); document.getElementById('pwaOk').onclick=()=>d.close();
}
let el=null;
function render(){
  if(hidden||el) return;
  if(!deferred&&!ios&&!inApp) return;   // pelayar tidak menyokong / sudah dipasang
  el=document.createElement('div'); el.id='pwaBtn';
  el.innerHTML='<button id="pwaGo">📲 Pasang app</button><button class="x" aria-label="Tutup">✕</button>';
  document.body.appendChild(el);
  el.querySelector('#pwaGo').onclick=async()=>{
    if(deferred){ deferred.prompt(); const r=await deferred.userChoice.catch(()=>({})); deferred=null; if(r&&r.outcome==='accepted'){ el.remove(); } }
    else showHelp();
  };
  el.querySelector('.x').onclick=()=>{ el.remove(); try{ localStorage.setItem(KEY,'1'); }catch(e){} };
}
window.addEventListener('beforeinstallprompt',e=>{ e.preventDefault(); deferred=e; render(); });
window.addEventListener('appinstalled',()=>{ if(el) el.remove(); });
if(ios||inApp) render();
})();
