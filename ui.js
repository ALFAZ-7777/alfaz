/* Alfaz Sistem — paparan telefon yang kemas.
   Telefon (≤700px): bar atas ringkas + menu ☰, menu bawah, borang dalam tetingkap (+ Tambah),
   jadual dipaparkan sebagai kad. Komputer: kekal seperti biasa. */
(function(){
'use strict';
const PHONE='(max-width: 700px)';
const isPhone=()=>window.matchMedia(PHONE).matches;
const $=s=>document.querySelector(s);
const hdr=$('header'), nav=$('#nav');
if(!hdr||!nav) return;

/* ---------- Gaya ---------- */
const css=document.createElement('style');
css.textContent=`
#mBtn{display:none;align-items:center;justify-content:center;width:40px;height:40px;border-radius:10px;border:1px solid rgba(255,255,255,.4);background:transparent;color:#fff;flex:none;position:relative;cursor:pointer}
#mBtn svg{width:22px;height:22px}
#mBtn .dot{position:absolute;top:6px;right:6px;width:8px;height:8px;border-radius:50%;background:#4ade80;border:2px solid var(--brand,#0a5430)}
#mBtn .dot.bad{background:#f87171}
#botnav{display:none;position:fixed;left:0;right:0;bottom:0;z-index:20;grid-template-columns:repeat(6,1fr);background:var(--card);border-top:1px solid var(--line);padding-bottom:env(safe-area-inset-bottom,0px);box-shadow:0 -2px 10px rgba(0,0,0,.06)}
#botnav button{background:none;border:0;padding:8px 2px 10px;display:flex;flex-direction:column;align-items:center;gap:3px;color:var(--muted);font:600 11px system-ui,sans-serif;cursor:pointer}
#botnav button svg{width:24px;height:24px}
#botnav button.on{color:var(--pri)}
#botnav button.on svg{background:var(--pri-soft);border-radius:99px;padding:3px 12px;width:48px;height:30px;box-sizing:border-box}
#sheet,#fsBack{position:fixed;inset:0;z-index:45;background:rgba(0,0,0,.4)}
#sheet{display:flex;align-items:flex-end}
#sheet[hidden],#fsBack[hidden]{display:none}
#sheet .in{background:var(--card);width:100%;border-radius:18px 18px 0 0;padding:10px 12px calc(16px + env(safe-area-inset-bottom,0px));max-height:90vh;overflow:auto}
.grab{width:40px;height:4px;border-radius:2px;background:var(--line);margin:4px auto 10px}
#sheet .in>button{display:flex;align-items:center;gap:14px;width:100%;background:none;border:0;padding:14px 10px;font:500 16px system-ui,sans-serif;color:var(--text);border-radius:10px;text-align:left;cursor:pointer}
#sheet .in>button:active{background:var(--bg)}
#sheet .in>button svg{width:22px;height:22px;color:var(--pri);flex:none}
#sheet .sh-h{font:700 11.5px system-ui,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:var(--muted);padding:12px 10px 2px}
#sheet .in>button.sh-portal{background:var(--pri);color:#fff;border-radius:16px;margin:2px 0 6px;font-weight:700}
#sheet .in>button.sh-portal svg{color:#fff}#sheet .in>button.sh-portal small{display:block;font-weight:500;font-size:12.5px;opacity:.85}
#sheet hr{border:0;border-top:1px solid var(--line);margin:6px 0}
#sheet .who{padding:6px 10px 10px;color:var(--muted);font-size:13px}
.m-add,.fs-x{display:none}
@media ${PHONE}{
  .top{flex-wrap:nowrap;gap:10px;padding-block:8px}
  .top h1{font-size:16px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0;flex:1}
  .hdr-logo{height:30px!important}
  .top>.btn,.top>label.btn,.top>button:not(#mBtn),.top>.sync{display:none!important}
  #mBtn{display:flex}
  nav{display:none}
  main{padding-bottom:calc(84px + env(safe-area-inset-bottom,0px))}
  #botnav{display:grid}
  #botnav[hidden]{display:none}
  #pwaBtn{bottom:calc(84px + env(safe-area-inset-bottom,0px))!important}
  .grid{grid-template-columns:1fr 1fr;gap:10px}
  .stat{padding:12px}.stat .v{font-size:19px}
  .card{padding:14px;border-radius:12px}
  /* (A) borang dalam tetingkap */
  .m-add{display:flex;align-items:center;justify-content:center;gap:6px;width:100%;margin-bottom:12px;padding:12px;font-weight:600;font-size:16px}
  .fsheet{display:none;position:relative}
  .fsheet.open{display:block;position:fixed;left:0;right:0;bottom:0;z-index:46;margin:0;max-height:90vh;overflow:auto;border-radius:18px 18px 0 0;padding-bottom:calc(20px + env(safe-area-inset-bottom,0px))}
  .fsheet.open .fs-x{display:flex}
  .fs-x{position:absolute;top:10px;right:10px;width:36px;height:36px;align-items:center;justify-content:center;border:0;border-radius:50%;background:var(--bg);color:var(--text);font-size:18px;cursor:pointer}
  .fsheet.open h2{padding-right:44px}
  /* (B) jadual jadi kad */
  .tbl{overflow:visible}
  table.cards,table.cards tbody,table.cards tfoot,table.cards tr{display:block;width:100%}
  table.cards thead{display:none}
  table.cards tr{border:1px solid var(--line);border-radius:12px;padding:8px 12px;margin-bottom:10px;background:var(--card)}
  table.cards td{display:flex;justify-content:space-between;align-items:baseline;gap:12px;border:0;padding:5px 0;text-align:right;white-space:normal;position:static!important;background:none!important}
  table.cards td::before{content:attr(data-label);color:var(--muted);font-size:13px;font-weight:400;text-align:left;flex:none;max-width:45%}
  table.cards td:empty{display:none}
  table.cards td.c-title{display:block;text-align:left;font-size:16px;border-bottom:1px solid var(--line);padding-bottom:8px;margin-bottom:4px}
  table.cards td.c-title::before{display:none}
  table.cards td.c-act{justify-content:flex-end;flex-wrap:wrap;padding-top:8px}
  table.cards td.c-act::before{display:none}
  table.cards td.c-full{display:block;text-align:left;font-weight:600}
  table.cards td.c-full::before{display:none}
  table.cards tr:has(td.c-full:only-child){border:0;background:none;padding:6px 2px 0;margin-bottom:6px}
  table.cards tfoot tr{background:var(--pri-soft);border-color:transparent}
  table.cards td .tag{white-space:nowrap}
}`;
document.head.appendChild(css);

/* ---------- Ikon ---------- */
const I={home:'<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
leave:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
money:'<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 10v4M18 10v4"/>',
menu:'<path d="M4 7h16M4 12h16M4 17h16"/>',
cal:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4M8 14h2M14 14h2M8 17h2"/>',
cashier:'<rect x="3" y="10" width="18" height="10" rx="2"/><path d="M6 10V5h8v5M9 7.5h2M7 15h2M11 15h2M15 15h2"/>',
badge:'<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="11" r="2.5"/><path d="M5.5 17c.6-1.8 1.9-2.7 3.5-2.7s2.9.9 3.5 2.7M15 10h3M15 14h3"/>',
users:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.5 3.4-5.5 6.5-5.5s5.7 2 6.5 5.5"/><circle cx="17.5" cy="9" r="2.5"/><path d="M17 14.5c2.4.2 4 1.8 4.6 4.5"/>',
gear:'<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/>',
save:'<path d="M12 3v12M7 10l5 5 5-5M4 21h16"/>',
load:'<path d="M12 21V9M7 14l5-5 5 5M4 3h16"/>',
out:'<path d="M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4M10 16l-4-4 4-4M6 12h11"/>',
trash:'<path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14M10 11v6M14 11v6"/>',
box:'<path d="M21 8l-9-5-9 5v8l9 5 9-5z"/><path d="M3 8l9 5 9-5M12 13v8"/>',
mail:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
moon:'<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
list:'<path d="M8 6h13M8 12h13M8 18h13"/><circle cx="3.5" cy="6" r="1"/><circle cx="3.5" cy="12" r="1"/><circle cx="3.5" cy="18" r="1"/>',
tag:'<path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z"/><circle cx="7.5" cy="7.5" r="1.5"/>',
cart:'<circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M2 3h3l2.5 12h12l2-8H6.5"/>'};
const svg=k=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[k]}</svg>`;
const go=t=>{const b=nav.querySelector(`button[data-t="${t}"]`); if(b) b.click(); window.scrollTo(0,0);};
const cur=()=>nav.querySelector('button.on')?.dataset.t;

/* ---------- Menu bawah ---------- */
const bn=document.createElement('nav'); bn.id='botnav'; bn.setAttribute('aria-label','Menu utama');
bn.innerHTML=[['dash','Utama','home'],['time','Jam','clock'],['leave','Cuti','leave'],['pay','Gaji','money'],['todo','To do','list'],['more','Lagi','menu']]
  .map(([t,l,i])=>`<button type="button" data-b="${t}">${svg(i)}<span>${l}</span></button>`).join('');
document.body.appendChild(bn);
// bilangan tugasan pada butang To do
const tdBadge=()=>{ const b=bn.querySelector('[data-b=todo]'); if(!b) return; if(!window.alfazTodo){ b.hidden=true; return; }
  const n=alfazTodo.count(); let t=b.querySelector('.bn-n'); if(!n){ t&&t.remove(); return; }
  if(!t){ t=document.createElement('b'); t.className='bn-n'; b.appendChild(t); } t.textContent=n>9?'9+':n; };
window.addEventListener('alfaz:todo',tdBadge); setTimeout(tdBadge,800);
function syncNav(){
  const c=cur();
  bn.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.b===c||(b.dataset.b==='more'&&['cal','emp','set','shop','cash','closing','waste','kos','menu','zakat','surat','hr'].includes(c))));
}
bn.onclick=e=>{const b=e.target.closest('button'); if(!b) return; if(b.dataset.b==='more') return openMenu(); if(b.dataset.b==='todo') return window.alfazTodo&&alfazTodo.open(); go(b.dataset.b); syncNav();};
nav.addEventListener('click',()=>setTimeout(syncNav));
// sembunyi menu bawah bila sistem pemilik tidak dipaparkan (log masuk / portal staff)
const syncVis=()=>{ bn.hidden=hdr.hidden; };
new MutationObserver(syncVis).observe(hdr,{attributes:true,attributeFilter:['hidden']}); syncVis();

/* ---------- Menu ☰ / Lagi ---------- */
const sh=document.createElement('div'); sh.id='sheet'; sh.hidden=true;
document.body.appendChild(sh);
// Pilihan tema: Auto / Siang / Malam
const themeSeg=()=>{ const t=window.alfazTheme?alfazTheme():'auto';
  return `<div class="th-seg">${[['auto','Auto'],['light','☀️ Siang'],['dark','🌙 Malam']].map(([k,l])=>`<button type="button" data-theme-set="${k}" class="${t===k?'on':''}">${l}</button>`).join('')}</div>`; };
window.alfazThemeSeg=themeSeg;
window.addEventListener('alfaz:theme',()=>{ const t=alfazTheme(); document.querySelectorAll('[data-theme-set]').forEach(x=>x.classList.toggle('on',x.dataset.themeSet===t)); });
document.addEventListener('click',e=>{ const b=e.target.closest('[data-theme-set]'); if(!b||!window.alfazTheme) return; e.stopPropagation(); alfazTheme(b.dataset.themeSet);
  b.parentElement.querySelectorAll('[data-theme-set]').forEach(x=>x.classList.toggle('on',x===b)); },true);
const cssTh=document.createElement('style');
cssTh.textContent=`.th-row{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px 10px;font-weight:600}
.th-seg{display:inline-grid;grid-template-columns:repeat(3,auto);background:var(--bg);border-radius:10px;padding:3px;gap:2px}
.th-seg button{border:0!important;background:none;color:var(--muted);padding:6px 10px!important;border-radius:8px;font:600 13px system-ui,sans-serif!important;cursor:pointer;width:auto!important;margin:0!important;display:inline-block!important}
.th-seg button.on{background:var(--card);color:var(--text);box-shadow:0 1px 3px #0002}`;
document.head.appendChild(cssTh);
/* Tetingkap bawah (menu, borang): tarik ke bawah = tutup, bukan refresh halaman */
const cssPtr=document.createElement('style');
cssPtr.textContent=`#sheet .in,.fsheet.open,.st-sheet.open,dialog{overscroll-behavior:contain}
html:has(#sheet:not([hidden])),html:has(.fsheet.open),html:has(.st-sheet.open),html:has(dialog[open]),
html:has(#sheet:not([hidden])) body,html:has(.fsheet.open) body,html:has(.st-sheet.open) body,html:has(dialog[open]) body{overscroll-behavior-y:none}`;
document.head.appendChild(cssPtr);
(()=>{ let el=null, y0=0, dy=0;
  const pick=t=>t.closest&&(t.closest('#sheet .in')||t.closest('.fsheet.open')||t.closest('.st-sheet.open'));
  const close=x=>{ if(x.closest('#sheet')){ $('#sheet').hidden=true; } else if(x.classList.contains('fsheet')){ closeForm(); } else { (x.querySelector('#slX')||{click(){}}).click(); } };
  document.addEventListener('touchstart',e=>{ const x=pick(e.target); el=null; if(!x||x.scrollTop>0) return;
    if(e.target.closest('input,select,textarea')) return; el=x; y0=e.touches[0].clientY; dy=0; },{passive:true});
  document.addEventListener('touchmove',e=>{ if(!el) return; dy=e.touches[0].clientY-y0;
    if(dy<=0||el.scrollTop>0){ el.style.transform=''; if(el.scrollTop>0) el=null; return; }
    e.preventDefault(); el.style.transition='none'; el.style.transform=`translateY(${dy}px)`; },{passive:false});
  document.addEventListener('touchend',()=>{ if(!el) return; const x=el; el=null;
    x.style.transition='transform .18s'; if(dy>90){ x.style.transform='translateY(100%)'; setTimeout(()=>{ close(x); x.style.transform=''; x.style.transition=''; },180); }
    else { x.style.transform=''; setTimeout(()=>{ x.style.transition=''; },200); } },{passive:true});
})();
function openMenu(){
  const sync=$('.top .sync'), who=window.firebase&&firebase.apps&&firebase.apps.length&&firebase.auth().currentUser;
  sh.innerHTML=`<div class="in" role="dialog" aria-label="Menu"><div class="grab"></div>
  ${$('#toPortal')?`<button type="button" data-a="portal" class="sh-portal">${svg('clock')}<span>Tukar ke portal staff<small>Punch masuk / keluar</small></span></button>`:''}
  <div class="sh-h">Staff</div>
  <button type="button" data-g="emp">${svg('users')}Pekerja &amp; akaun staff</button>
  ${nav.querySelector('[data-t="hr"]')?`<button type="button" data-g="hr">${svg('badge')}HR (pekerja, disiplin, pinjaman, surat)</button>`:''}
  <button type="button" data-g="cal">${svg('cal')}Kalender</button>
  <div class="sh-h">Kedai &amp; dapur</div>
  ${window.alfazTodo?`<button type="button" data-a="todo">${svg('list')}To do list${window.alfazTodo.count()?` <span class="tag warn" style="margin-left:auto">${window.alfazTodo.count()}</span>`:''}</button>`:''}
  ${nav.querySelector('[data-t="closing"]')?`<button type="button" data-g="closing">${svg('box')}Stok harian</button>`:''}
  ${nav.querySelector('[data-t="shop"]')?`<button type="button" data-g="shop">${svg('cart')}Perlu beli</button>`:''}
  ${nav.querySelector('[data-t="waste"]')?`<button type="button" data-g="waste">${svg('trash')}Wastage</button>`:''}
  ${nav.querySelector('[data-t="menu"]')?`<button type="button" data-g="menu">${svg('list')}Senarai Menu</button>`:''}
  ${nav.querySelector('[data-t="kos"]')?`<button type="button" data-g="kos">${svg('tag')}Kira Kos &amp; Untung</button>`:''}
  <div class="sh-h">Duit</div>
  ${window.alfazBills?`<button type="button" data-a="bills">${svg('cashier')}Belum dibayar${window.alfazBills.count()?` <span class="tag warn" style="margin-left:auto">${window.alfazBills.count()}</span>`:''}</button>`:''}
  ${window.alfazBank&&nav.querySelector('[data-t="emp"]')?`<button type="button" data-a="bank">${svg('money')}No. akaun staff</button>`:''}
  ${nav.querySelector('[data-t="kt"]')?`<button type="button" data-g="kt">${svg('cashier')}Closing cashier</button>`:''}
  ${nav.querySelector('[data-t="cash"]')?`<button type="button" data-g="cash">${svg('money')}Kewangan</button>`:''}
  ${nav.querySelector('[data-t="zakat"]')?`<button type="button" data-g="zakat">${svg('moon')}Zakat perniagaan</button>`:''}
  <hr>
  <button type="button" data-g="set">${svg('gear')}Tetapan</button>
  <div class="th-row"><span>Tema</span>${themeSeg()}</div><hr>
  <button type="button" data-a="save">${svg('save')}Simpan backup</button>
  <button type="button" data-a="load">${svg('load')}Muat backup</button><hr>
  <div class="who"></div>
  ${window.appLogout?`<button type="button" data-a="out" style="color:var(--bad)">${svg('out')}Log keluar</button>`:''}</div>`;
  sh.querySelector('.who').textContent=[(sync&&sync.textContent)||'',who&&who.email||''].filter(Boolean).join(' · ');
  sh.hidden=false;
}
sh.onclick=e=>{
  if(e.target===sh){ sh.hidden=true; return; }
  const g=e.target.closest('[data-g]'), a=e.target.closest('[data-a]');
  if(g){ sh.hidden=true; go(g.dataset.g); syncNav(); }
  if(a){ sh.hidden=true;
    if(a.dataset.a==='save') window.exportData&&exportData();
    if(a.dataset.a==='load') window.importDlg&&importDlg();
    if(a.dataset.a==='out') window.appLogout&&appLogout();
    if(a.dataset.a==='bills') window.alfazBills&&alfazBills.open();
    if(a.dataset.a==='todo') window.alfazTodo&&alfazTodo.open();
    if(a.dataset.a==='bank') window.alfazBank&&alfazBank.open();
    if(a.dataset.a==='portal') window.alfazMode&&alfazMode('staff'); }
};
const mb=document.createElement('button'); mb.type='button'; mb.id='mBtn'; mb.setAttribute('aria-label','Menu');
mb.innerHTML=svg('menu')+'<span class="dot"></span>'; mb.onclick=openMenu;
$('.top').appendChild(mb);
// titik status simpan
const dot=mb.querySelector('.dot');
const syncDot=()=>{const s=$('.top .sync'); dot.hidden=!s; if(s) dot.classList.toggle('bad',/⚠/.test(s.textContent));};
new MutationObserver(syncDot).observe($('.top'),{childList:true,subtree:true,characterData:true}); syncDot();

/* ---------- (A) Borang dalam tetingkap ---------- */
const back=document.createElement('div'); back.id='fsBack'; back.hidden=true; document.body.appendChild(back);
let openCard=null;
function openForm(card){ if(!isPhone()) return; closeForm(); openCard=card; card.classList.add('open'); back.hidden=false; }
function closeForm(){ if(openCard){ openCard.classList.remove('open'); openCard=null; } back.hidden=true; }
back.onclick=closeForm;
function setupForm(formSel,label){
  const f=$(formSel); if(!f) return null;
  const card=f.closest('.card'); card.classList.add('fsheet');
  const x=document.createElement('button'); x.type='button'; x.className='fs-x'; x.setAttribute('aria-label','Tutup'); x.textContent='✕'; x.onclick=closeForm;
  card.prepend(x);
  const add=document.createElement('button'); add.type='button'; add.className='btn pri m-add'; add.textContent='+ '+label;
  add.onclick=()=>openForm(card);
  card.before(add);
  return card;
}
const empCard=setupForm('#empForm','Tambah pekerja');
const timeCard=setupForm('#timeForm','Tambah rekod jam');
const leaveCard=setupForm('#leaveForm','Mohon cuti');
const wrap=(name,fn)=>{ const o=window[name]; if(typeof o==='function') window[name]=fn(o); };
wrap('editEmp',o=>function(){ const r=o.apply(this,arguments); openForm(empCard); return r; });
wrap('editTime',o=>function(){ const r=o.apply(this,arguments); openForm(timeCard); return r; });
wrap('resetEmpForm',o=>function(){ const r=o.apply(this,arguments); if(openCard===empCard) closeForm(); return r; });
wrap('resetTimeForm',o=>function(){ const r=o.apply(this,arguments); if(openCard===timeCard) closeForm(); return r; });
wrap('saveLeave',o=>function(){ const n=db.leaves.length; const r=o.apply(this,arguments);
  Promise.resolve(r).then(()=>{ if(db.leaves.length>n&&openCard===leaveCard) closeForm(); }); return r; });
document.addEventListener('keydown',e=>{ if(e.key==='Escape'){ closeForm(); sh.hidden=true; } });
window.matchMedia(PHONE).addEventListener?.('change',()=>{ if(!isPhone()) closeForm(); });

/* ---------- Rekod Jam padat di telefon ---------- */
const css2=document.createElement('style');
css2.textContent=`
.tl-day{display:flex;justify-content:space-between;align-items:baseline;margin:14px 2px 6px;font-size:13px;color:var(--muted);font-weight:600}
.tl-day:first-child{margin-top:0}
.tl-list{background:var(--card);border:1px solid var(--line);border-radius:12px;overflow:hidden}
.tl-it{display:grid;grid-template-columns:1fr auto;gap:2px 10px;padding:10px 12px;border-top:1px solid var(--line);cursor:pointer;-webkit-tap-highlight-color:transparent}
.tl-it:first-child{border-top:0}
.tl-it:active{background:var(--bg)}
.tl-nm{font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
.tl-rm{font-weight:600;font-variant-numeric:tabular-nums;text-align:right}
.tl-sub{grid-column:1/-1;display:flex;flex-wrap:wrap;align-items:center;gap:4px 8px;font-size:13px;color:var(--muted);font-variant-numeric:tabular-nums}
.tl-sub .tag{font-size:11px;padding:1px 7px}
.tl-sum{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin:2px 0 12px}.tl-sum div{background:var(--bg);border:1px solid var(--line);border-radius:12px;padding:9px 6px;text-align:center;min-width:0}.tl-sum b{display:block;font-size:16px;font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.tl-sum span{font-size:11.5px;color:var(--muted);line-height:1.2;display:block;margin-top:2px}.tl-sum small{font-size:10.5px}
.tl-sum b.tl-pay{font-size:14.5px;letter-spacing:-.2px}
.tl-sum b small{font-size:10px;font-weight:600;color:var(--muted)}
.tl-tot{display:flex;justify-content:space-between;gap:8px;margin-top:12px;padding:10px 12px;border-radius:12px;background:var(--pri-soft);font-size:14px;font-weight:600}
.tl-act{display:grid;gap:8px}
.tl-act button{width:100%;padding:12px;font-size:16px}`;
document.head.appendChild(css2);
const HM=h=>{const t=Math.round((+h||0)*60);return t<60?t+'m':Math.floor(t/60)+'j'+(t%60?' '+String(t%60).padStart(2,'0')+'m':'');};
const HT=h=>h>=100?Math.round(h)+'j':HM(h);
const HARI_P=['Ahad','Isnin','Selasa','Rabu','Khamis','Jumaat','Sabtu'];
const cssT=document.createElement('style');
cssT.textContent=`
@media ${PHONE}{
  #t-time>.m-add{display:none}
  #t-time>.card:not(.fsheet){background:none;border:0;box-shadow:none;padding:0}
  #t-time>.card:not(.fsheet)>.row{display:none}
  .tm-c{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:14px;margin-bottom:12px;position:relative}
  .tm-hd{display:flex;justify-content:space-between;align-items:center;margin-bottom:10px}
  .tm-hd b{font-size:17px}
  .tm-hd button{border:1px solid var(--brand,#0a5430);color:var(--brand,#0a5430);background:none;border-radius:10px;padding:6px 12px;font-weight:700;font-size:14px;cursor:pointer}
  :root[data-theme="dark"] .tm-hd button{color:var(--ok);border-color:var(--ok)}
  @media (prefers-color-scheme:dark){:root:not([data-theme="light"]) .tm-hd button{color:var(--ok);border-color:var(--ok)}}
  .tm-f{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px;margin-top:10px}
  .tm-f select{width:100%;margin:0}
  .tm-chk{border:1px solid var(--line);border-radius:10px;padding:8px 10px;font-size:14px;font-weight:600;background:var(--card);color:var(--muted);cursor:pointer;white-space:nowrap}
  .tm-chk.has{color:var(--bad);background:var(--bad-soft);border-color:transparent}
  .tm-chk.on{background:var(--bad);color:#fff;border-color:var(--bad)}
  .tm-c .tl-sum{margin:12px 0 0}
  .tm-dh{display:flex;align-items:center;gap:8px;width:100%;text-align:left;padding:11px 12px;background:var(--card);border:1px solid var(--line);border-radius:14px;margin-bottom:8px;color:var(--text);font:inherit;cursor:pointer}
  .tm-dh .cv{color:var(--muted);font-size:12px;width:12px;transition:transform .15s}
  .tm-dh.on .cv{transform:rotate(90deg)}
  .tm-dh .t{flex:1;min-width:0}.tm-dh .t b{font-size:14.5px}.tm-dh .t small{display:block;color:var(--muted);font-size:12.5px}
  .tm-dh .w{font-size:12px;font-weight:700;color:var(--bad);background:var(--bad-soft);border-radius:99px;padding:2px 8px;white-space:nowrap}
  .tm-dh.on{border-radius:14px 14px 0 0;margin-bottom:0}
  .tm-dh:not(.on)+.tl-list{display:none}
  .tm-dh.on+.tl-list{border-radius:0 0 14px 14px;border-top:1px dashed var(--line);margin-bottom:8px}
  .tm-dh.on+.tl-list{border-top:0}
  .tm-m{font-size:13px;color:var(--muted);font-weight:500}
  .tm-fix{border:0;background:var(--bad);color:#fff;border-radius:8px;padding:2px 10px;font-size:12px;font-weight:700;cursor:pointer}
  .tm-all{display:block;margin:6px auto 2px;background:none;border:0;color:var(--muted);font-size:13px;cursor:pointer}
}`;
document.head.appendChild(cssT);
let tmMenu=false, tmChk=false, tmOpen={};
try{ tmOpen=JSON.parse(localStorage.getItem('alfaz.tmDay')||'{}')||{}; }catch(_){ tmOpen={}; }
const tmSave=()=>{ const k=Object.keys(tmOpen).sort().slice(-90), o={}; k.forEach(x=>o[x]=tmOpen[x]); tmOpen=o; try{ localStorage.setItem('alfaz.tmDay',JSON.stringify(o)); }catch(_){} };
function compactTime(){
  const el=$('#timeList'); if(!el||!isPhone()) return;
  const m=$('#timeMonth').value, fe=$('#timeFilterEmp').value, h=+($('#timeHalf')?.value||0), ld=lastDay(m), ms=monthLabel(m).split(' ')[0].slice(0,3), td=today();
  const all=timeRows().sort((a,b)=>b.date.localeCompare(a.date)||(emp(a.emp)?.name||'').localeCompare(emp(b.emp)?.name||'')||String(a.in).localeCompare(String(b.in)));
  const r=+db.settings.geoRadius||50;
  // rekod terakhir setiap staff setiap hari (tag "lebih 11 jam" sekali sahaja)
  const lastOf={}; all.forEach(t=>{ const k=t.emp+'|'+t.date, x=lastOf[k]; if(!x||String(t.in)>String(x.in)) lastOf[k]=t; });
  const info=t=>{ const p=timePay(t), open=t.punch&&!t.out, stale=open&&t.date<td, iss=[];
    if(stale) iss.push('stale'); else if(!open&&p.total>16) iss.push('16');
    else if(!open&&lastOf[t.emp+'|'+t.date]===t&&dayHours(t.emp,t.date)>LONG_H+0.001) iss.push('long');
    if([t.gIn,t.gOut].some(g=>g!=null&&+g>r)) iss.push('geo');
    return {p,open,stale,iss}; };
  const I=new Map(all.map(t=>[t.id,info(t)])), nIss=all.filter(t=>I.get(t.id).iss.length).length;
  if(tmChk&&!nIss) tmChk=false;
  const rows=tmChk?all.filter(t=>I.get(t.id).iss.length):all;
  const empOpts=($('#timeFilterEmp')?.innerHTML)||'';
  const head=`<div class="tm-c"><div class="tm-hd"><b>🕘 Rekod jam</b><button type="button" data-tmadd>+ Rekod</button></div>
    <div class="py-m"><button type="button" data-tmm="-1" aria-label="Bulan sebelum">‹</button><b>${esc(monthLabel(m))}</b><button type="button" data-tmm="1" aria-label="Bulan seterusnya">›</button><button type="button" data-tmmenu aria-label="Lagi">⋯</button></div>
    ${tmMenu?'<div class="py-menu"><button type="button" data-tmcopy>📋 Salin semua jam</button></div>':''}
    <div class="py-seg" style="grid-template-columns:repeat(3,1fr)"><button type="button" data-tmh="0" class="${h===0?'on':''}">Sebulan</button><button type="button" data-tmh="1" class="${h===1?'on':''}">1–15 ${ms}</button><button type="button" data-tmh="2" class="${h===2?'on':''}">16–${ld} ${ms}</button></div>
    <div class="tm-f"><select data-tmemp aria-label="Pekerja">${empOpts}</select><button type="button" class="tm-chk ${nIss?'has':''} ${tmChk?'on':''}" data-tmchk ${nIss?'':'disabled'}>${nIss?`⚠ Perlu semak · ${nIss}`:'✔ Tiada masalah'}</button></div>`;
  let TH=0,TO=0,TR=0; all.forEach(t=>{ const {p}=I.get(t.id); TH+=p.total; TO+=p.otPaid; TR+=p.normalPay+p.otPay; });
  const nD=new Set(all.map(t=>t.emp+'|'+t.date)).size, nS=new Set(all.map(t=>t.emp)).size;
  const sum=`<div class="tl-sum"><div><b>${nD}</b><span>${fe||nS<2?'Hari kerja':`Hari kerja<br><small>(${nS} staff)</small>`}</span></div><div><b>${HT(TH)}</b><span>Jumlah jam</span></div><div><b>${TO>=10?Math.round(TO)+'j':HM(TO)}</b><span>OT</span></div><div><b class="tl-pay">${TR>=10000?(TR/1000).toFixed(1)+'k':Math.round(TR).toLocaleString('en-MY')}</b><span>Bayaran RM</span></div></div></div>`;
  if(!all.length){ el.innerHTML=head+sum.replace(/<div class="tl-sum">[\s\S]*$/,'</div>')+'<div class="tm-c"><div class="empty">Tiada rekod untuk tempoh ini.</div></div>'; const s=el.querySelector('[data-tmemp]'); if(s) s.value=fe; return; }
  const by={}; rows.forEach(t=>(by[t.date]=by[t.date]||[]).push(t));
  const days=Object.keys(by), newest=days[0];
  const isOn=d=>tmChk?true:(d in tmOpen?tmOpen[d]:d===newest);
  const html=days.map(d=>{
    let dh=0, w=0, st=0;
    const items=by[d].map(t=>{
      const {p,open,stale,iss}=I.get(t.id), e=emp(t.emp), amt=p.normalPay+p.otPay; dh+=p.total; if(iss.length){ if(stale) st++; else w++; }
      const tags=[];
      if(stale) tags.push('<span class="tag bad">⏰ Belum punch keluar</span><button type="button" class="tm-fix" data-tmfix="'+t.id+'">Isi keluar</button>');
      else if(open) tags.push('<span class="tag ok">● Sedang bekerja</span>');
      if(t.type!=='normal') tags.push(`<span class="tag ${t.type==='ph'?'bad':'pri'}">${DAYTYPE[t.type]}</span>`);
      if(p.otPaid>0) tags.push(`<span>OT ${HM(p.otPaid)}</span>`);
      if(+t.otAdd>0) tags.push(`<span class="tag pri">+OT admin ${HM(+t.otAdd)}</span>`);
      if(iss.includes('16')) tags.push('<span class="tag bad">⚠ Semak masa keluar</span>');
      if(iss.includes('long')) tags.push(`<span class="tag bad">⚠ Lebih ${LONG_H} jam (${HM(dayHours(t.emp,t.date))})</span>`);
      if(p.otUnpaid>0.001) tags.push('<span class="tag ot">OT lebih had</span>');
      if(t.fix==='lupa') tags.push('<span class="tag warn">✎ Lupa punch</span>');
      [t.gIn,t.gOut].filter(g=>g!=null).forEach(g=>tags.push(`<span class="tag ${+g>r?'warn':'ok'}">&#128205; ${fmtDist(g)}</span>`));
      const right=open?'':(e&&e.payType==='monthly'&&amt<0.005?'<span class="tm-m">gaji pokok</span>':rm(amt));
      return `<div class="tl-it" data-id="${t.id}"><div class="tl-nm">${esc(e?.name||'?')}</div><div class="tl-rm">${right}</div>
        <div class="tl-sub"><span>${esc(t.in)} – ${open?'…':esc(t.out)}</span>${open?'':`<span>· ${HM(p.total)}</span>`}${tags.join('')}</div></div>`;
    }).join('');
    const dt=new Date(d+'T00:00');
    return `<button type="button" class="tm-dh ${isOn(d)?'on':''}" data-tmd="${d}"><span class="cv">▶</span><span class="t"><b>${HARI_P[dt.getDay()]} ${dmy(d)}</b><small>${by[d].length} rekod · ${HM(dh)}</small></span>${st?`<span class="w">⏰ ${st}</span>`:''}${w?`<span class="w">⚠ ${w}</span>`:''}</button><div class="tl-list">${items}</div>`;
  }).join('');
  const anyOn=days.some(isOn);
  el.innerHTML=head+sum+html+(tmChk||days.length<2?'':`<button type="button" class="tm-all" data-tmall="${anyOn?0:1}">${anyOn?'Tutup semua':'Buka semua'}</button>`);
  const s=el.querySelector('[data-tmemp]'); if(s) s.value=fe;
}
document.addEventListener('click',e=>{
  if(tmMenu&&!e.target.closest('[data-tmmenu],.py-menu')){ tmMenu=false; compactTime(); }
  if(!e.target.closest('#timeList')) return;
  const t=e.target;
  const mv=t.closest('[data-tmm]'); if(mv){ const tm=$('#timeMonth'), [y,mo]=tm.value.split('-').map(Number), d=new Date(y,mo-1+(+mv.dataset.tmm),1); tm.value=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0'); renderTime(); return; }
  if(t.closest('[data-tmmenu]')){ tmMenu=!tmMenu; compactTime(); return; }
  if(t.closest('[data-tmcopy]')){ tmMenu=false; compactTime(); copyAll(); return; }
  if(t.closest('[data-tmadd]')){ const b=$('#t-time>.m-add'); b&&b.click(); return; }
  const hh=t.closest('[data-tmh]'); if(hh){ $('#timeHalf').value=hh.dataset.tmh; renderTime(); return; }
  if(t.closest('[data-tmchk]')){ tmChk=!tmChk; compactTime(); return; }
  const dd=t.closest('[data-tmd]'); if(dd){ const d=dd.dataset.tmd, on=!dd.classList.contains('on'); tmOpen[d]=on; tmSave(); dd.classList.toggle('on',on); const a=$('#timeList [data-tmall]'); if(a){ const any=!!$('#timeList .tm-dh.on'); a.dataset.tmall=any?0:1; a.textContent=any?'Tutup semua':'Buka semua'; } return; }
  const al=t.closest('[data-tmall]'); if(al){ const on=al.dataset.tmall==='1'; document.querySelectorAll('#timeList [data-tmd]').forEach(x=>tmOpen[x.dataset.tmd]=on); tmSave(); compactTime(); return; }
  const fx=t.closest('[data-tmfix]'); if(fx){ e.stopPropagation(); editTime(fx.dataset.tmfix); return; }
},true);
document.addEventListener('change',e=>{ const s=e.target.closest('#timeList [data-tmemp]'); if(!s) return; const f=$('#timeFilterEmp'); f.value=s.value; renderTime(); });
// ketik rekod → pilihan Edit / Salin / Padam
document.addEventListener('click',e=>{
  const it=e.target.closest('#timeList .tl-it'); if(!it||e.target.closest('[data-tmfix]')) return;
  const t=db.times.find(x=>x.id===it.dataset.id); if(!t) return;
  const p=timePay(t);
  sh.innerHTML=`<div class="in"><div class="grab"></div><div style="padding:4px 10px 12px"><b>${esc(emp(t.emp)?.name||'?')}</b>
    <div class="muted" style="font-size:14px">${t.date} · ${esc(t.in)}–${esc(t.out||'')} · ${HM(p.total)}${p.otPaid?' · OT '+HM(p.otPaid):''}</div></div>
    <div class="tl-act"><button class="btn pri" data-x="edit">Edit</button>${t.out?'<button class="btn" data-x="ot">➕ Tambah OT</button>':''}<button class="btn" data-x="copy">Salin ke pekerja lain</button><button class="btn bad" data-x="del">Padam</button></div></div>`;
  sh.hidden=false;
  sh.querySelector('.tl-act').onclick=ev=>{const b=ev.target.closest('[data-x]'); if(!b) return; sh.hidden=true;
    if(b.dataset.x==='edit') editTime(t.id); if(b.dataset.x==='ot') addOTDay(t.id); if(b.dataset.x==='copy') copyTime(t.id); if(b.dataset.x==='del') delTime(t.id);};
});
wrap('renderTime',o=>function(){ const r=o.apply(this,arguments); compactTime(); return r; });

/* ---------- Menu tindakan (kongsi) ---------- */
function actionSheet(title,sub,btns){
  sh.innerHTML=`<div class="in"><div class="grab"></div><div style="padding:4px 10px 12px"><b>${esc(title)}</b>${sub?`<div class="muted" style="font-size:14px">${sub}</div>`:''}</div>
    <div class="tl-act">${btns.map((b,i)=>`<button class="btn ${b[1]||''}" data-i="${i}">${b[0]}</button>`).join('')}</div></div>`;
  sh.hidden=false;
  sh.querySelector('.tl-act').onclick=ev=>{const x=ev.target.closest('[data-i]'); if(!x) return; sh.hidden=true; btns[+x.dataset.i][2]();};
}
const dmy=d=>d?d.slice(8,10)+'/'+d.slice(5,7):'';

/* ---------- Cuti padat ---------- */
function leaveItems(list){
  return `<div class="tl-list">${list.map(l=>{const [st,c]=LSTAT[l.status]||['?','pri'];
    const wd=document.createElement('div'); wd.innerHTML=typeof leaveWarn==='function'?leaveWarn(l):''; const warn=wd.textContent.trim();
    return `<div class="tl-it" data-lv="${l.id}"><div class="tl-nm">${esc(emp(l.emp)?.name||'?')}</div><div><span class="tag ${c}">${st}</span></div>
      <div class="tl-sub"><span>${LTYPE[l.type]||''}${l.converted?' (asal: '+(LTYPE[l.converted]||'')+')':''}</span><span>· ${dmy(l.from)}${l.to!==l.from?'–'+dmy(l.to):''}</span><span>· ${l.days} hari</span>${l.reason?`<span style="max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">· ${esc(l.reason)}</span>`:''}${warn?`<span class="tag warn">${esc(warn)}</span>`:''}${l.remark?`<span style="flex-basis:100%">💬 ${esc(l.remark)}</span>`:''}${l.decBy&&l.status!=='P'?`<span style="flex-basis:100%">${l.status==='A'?'Diluluskan':'Ditolak'} oleh ${esc(l.decBy)}</span>`:''}${partNote(l)?`<span style="flex-basis:100%;color:var(--warn)">${esc(partNote(l))}</span>`:''}${window.mcBtn&&mcBtn(l,true)?`<span style="flex-basis:100%">${mcBtn(l,true)}</span>`:''}</div></div>`;}).join('')}</div>`;
}
/* Tab Cuti di telefon: Perlu lulus · Sejarah · Baki, + Mohon dalam tetingkap */
const cssLv=document.createElement('style');
cssLv.textContent=`
#t-leave.lv-on>.card:not(.fsheet):not(.lv-c),#t-leave.lv-on>.m-add{display:none}
.lv-c .lv-top{display:flex;align-items:center;gap:8px}.lv-c .lv-top h2{margin:0;flex:1}
.lv-seg{display:grid;grid-template-columns:repeat(3,1fr);background:var(--bg);border-radius:12px;padding:3px;margin-top:10px}
.lv-seg button{border:0;background:none;padding:8px 2px;border-radius:10px;font:600 14px inherit;color:var(--muted);cursor:pointer}
.lv-seg button.on{background:var(--card);color:var(--text);box-shadow:0 1px 3px #0001}
.lv-n{display:inline-block;min-width:19px;padding:0 5px;border-radius:10px;background:var(--warn);color:#fff;font-size:12px;margin-left:4px;line-height:19px}
.lv-mon{display:flex;align-items:center;justify-content:center;gap:6px;margin-top:10px;font-weight:600}
.lv-mon button{border:0;background:none;font-size:22px;color:var(--muted);padding:0 12px;cursor:pointer}
.lv-today{display:flex;gap:6px;flex-wrap:wrap;align-items:center;font-size:14px}.lv-today b{color:var(--ok);margin-right:2px}
.lv-chip{background:var(--ok-soft);border-radius:20px;padding:3px 10px;font-size:13px}
.lv-pc{border:1px solid var(--line);border-radius:14px;padding:12px;margin-top:10px}.lv-pc:first-child{margin-top:0}
.lv-pc .r1{display:flex;justify-content:space-between;align-items:center;gap:8px;cursor:pointer}.lv-pc .nm{font-weight:700;font-size:16px}
.lv-t{border-radius:10px;padding:2px 8px;font-size:12px;font-weight:600;white-space:nowrap}
.lv-t.AL{background:#e8f0fe;color:#1f4fbf}.lv-t.SL{background:#fdecec;color:#b91c1c}.lv-t.RL{background:#f3e8ff;color:#7c3aed}.lv-t.UL{background:#f1f2f4;color:#4b5563}.lv-t.EL{background:#fff4e5;color:#b45309}
.lv-sub{color:var(--muted);font-size:13.5px;margin-top:3px}
.lv-bal{font-size:13px;margin-top:6px;background:var(--bg);border-radius:8px;padding:5px 8px}
.lv-wr{font-size:13px;color:var(--warn);margin-top:6px}
.lv-acts{display:grid;grid-template-columns:repeat(auto-fit,minmax(0,1fr));gap:6px;margin-top:10px}.lv-acts .btn{padding:9px 4px;min-width:0}
.lv-acts .ok1{background:var(--ok);border-color:var(--ok);color:#fff;grid-column:span 2}.lv-acts.three .ok1{grid-column:auto}.lv-acts .no{color:var(--bad)}
.lv-mh{font-size:12px;font-weight:700;color:var(--muted);letter-spacing:.04em;margin:14px 2px 2px}.lv-mh:first-child{margin-top:0}
.lv-hr{display:grid;grid-template-columns:10px 1fr auto;gap:10px;align-items:center;padding:10px 2px;border-bottom:1px solid var(--line);cursor:pointer}
.lv-dot{width:10px;height:10px;border-radius:50%}.lv-dot.A{background:var(--ok)}.lv-dot.R{background:var(--bad)}.lv-dot.P{background:var(--warn)}
.lv-hr .nm{font-weight:600}.lv-hr .x{font-size:12.5px;color:var(--muted);text-align:right}
.lv-note{font-size:12.5px;color:var(--muted);margin-top:10px}
.lv-br{padding:10px 2px;border-bottom:1px solid var(--line)}.lv-br:last-of-type{border:0}.lv-br .r1{display:flex;justify-content:space-between;align-items:center;gap:8px}
.lv-bars{display:grid;grid-template-columns:1fr 1fr;gap:6px 14px;margin-top:6px;font-size:12.5px;color:var(--muted)}.lv-bars b{color:var(--text)}
.lv-bar{height:6px;background:var(--bg);border-radius:4px;margin-top:3px;overflow:hidden}.lv-bar i{display:block;height:100%;border-radius:4px}
.lv-tp{display:grid;grid-template-columns:1fr 1fr;gap:6px}.lv-tp button{border:1px solid var(--line);background:var(--card);border-radius:10px;padding:9px 6px;font:14px inherit;color:var(--text);cursor:pointer}
.lv-tp button.on{border-color:var(--ok);background:var(--ok-soft);font-weight:600}.lv-tp button:last-child{grid-column:1/-1}
.lv-days{font-size:13.5px;background:var(--bg);border-radius:8px;padding:7px 10px;grid-column:1/-1}
.lv-empty{color:var(--muted);text-align:center;padding:18px 6px}
`;
document.head.appendChild(cssLv);
let lvSeg='', lvM='';
const lvTag=t=>`<span class="lv-t ${t}">${esc(LTYPE[t]||t)}</span>`;
const lvDates=l=>{ const d=x=>HARI_P[new Date(x+'T00:00').getDay()].slice(0,3)+' '+dmy(x); return d(l.from)+(l.to!==l.from?' – '+d(l.to):''); };
const lvWarn=l=>{ const wd=document.createElement('div'); wd.innerHTML=leaveWarn(l); return wd.textContent.trim(); };
function lvBalTxt(l){
  const e=emp(l.emp); if(!e) return '';
  const k=l.type==='EL'?'AL':l.type, u=leaveUsed(e.id,l.from.slice(0,4)), f=n=>+(+n).toFixed(1);
  if(k==='AL'&&l.type==='AL'&&l.status==='P'&&window.alSplit){ const sp=alSplit(l); if(sp.unpaid) return `Had ${f(sp.cap)} hari sebulan: <b>${f(sp.paid)} hari tahunan</b> + <b style="color:var(--warn)">${f(sp.unpaid)} hari tanpa gaji</b> · baki tahunan ${f(e.al-u.AL)} → ${f(e.al-u.AL-sp.paid)}`; }
  if(k==='AL') return `Baki tahunan: ${f(e.al-u.AL)} → <b>${f(e.al-u.AL-l.days)}</b> selepas lulus`;
  if(k==='SL') return `Baki sakit: ${f(e.sl-u.SL)} → <b>${f(e.sl-u.SL-l.days)}</b> selepas lulus`;
  if(k==='RL'){ const b=rlBal(e); return `Baki ganti: ${f(b)} → <b>${f(b-l.days)}</b> selepas lulus · tanpa gaji`; }
  return 'Tanpa gaji'+(isMonthly(e)?' · gaji pokok dipotong':'');
}
function lvPend(P){
  if(!P.length) return '<div class="lv-empty">✓ Tiada permohonan menunggu.</div>';
  return P.map(l=>{ const w=lvWarn(l), al=l.type==='AL'||l.type==='EL', pn=window.partNote?partNote(l):'';
    const mc=window.mcBtn?mcBtn(l,true):'';
    return `<div class="lv-pc"><div class="r1" data-lv="${l.id}"><span class="nm">${esc(emp(l.emp)?.name||'?')}</span>${lvTag(l.type)}</div>
      <div class="lv-sub">${lvDates(l)} · <b>${l.days} hari</b>${l.reason?' · “'+esc(l.reason)+'”':''}${l.bySelf?'':' · oleh admin'}</div>
      <div class="lv-bal">${lvBalTxt(l)}</div>
      ${w?`<div class="lv-wr">⚠ ${esc(w.replace(/^⚠\s*/,''))}</div>`:''}${pn?`<div class="lv-wr">${esc(pn)}</div>`:''}
      ${l.type==='SL'&&!l.mc?'<div class="lv-wr">⚠ Tiada MC dimuat naik</div>':''}
      <div class="lv-acts ${al?'three':''}"><button type="button" class="btn ok1" data-lvok="${l.id}">✓ Lulus</button>${al?`<button type="button" class="btn" data-lvup="${l.id}">Tanpa gaji</button>`:''}<button type="button" class="btn no" data-lvno="${l.id}">✕ Tolak</button></div>
      ${mc?`<div style="margin-top:8px">${mc}</div>`:''}</div>`; }).join('');
}
function lvHist(){
  const [y,m]=lvM.split('-').map(Number), from=lvM+'-01', to=lvM+'-'+String(lastDay(lvM)).padStart(2,'0');
  const L=db.leaves.filter(l=>l.from<=to&&l.to>=from).sort((a,b)=>b.from.localeCompare(a.from));
  const nav=`<div class="lv-mon"><button type="button" data-lvm="-1" aria-label="Bulan sebelum">‹</button><span>${monthLabel(lvM)}</span><button type="button" data-lvm="1" aria-label="Bulan seterusnya">›</button></div>`;
  if(!L.length) return {nav,body:'<div class="lv-empty">Tiada cuti bulan ini.</div>'};
  const wk=d=>{ const n=+d.slice(8,10), s=Math.floor((n-1)/7)*7+1, e=Math.min(s+6,lastDay(lvM)); return s+'–'+e+' '+monthLabel(lvM).split(' ')[0].slice(0,3); };
  let cur='', out='';
  L.forEach(l=>{ const g=l.from<from?'Dari bulan lepas':wk(l.from); if(g!==cur){ cur=g; out+=`<div class="lv-mh">${esc(g.toUpperCase())}</div>`; }
    const x=l.mc&&window.mcBtn?mcBtn(l,true):l.status==='R'?'Ditolak':l.status==='P'?'Menunggu':l.capX?'lebih had tahunan':l.converted?'asal: '+esc(LTYPE[l.converted]||''):(l.decBy?'oleh '+esc(l.decBy):'');
    out+=`<div class="lv-hr" data-lv="${l.id}"><i class="lv-dot ${l.status}"></i><div><div class="nm">${esc(emp(l.emp)?.name||'?')} ${lvTag(l.type)}</div><div class="lv-sub" style="margin:0">${lvDates(l)} · ${l.days} hari${l.reason?' · '+esc(l.reason):''}</div></div><div class="x">${x}</div></div>`; });
  let paid=0, up=0; db.leaves.filter(l=>l.status==='A').forEach(l=>{ const d=leaveDaysInRange(l,from,to); if(l.type==='UL'||l.type==='RL') up+=d; else paid+=d; });
  out+=`<div class="lv-note">Jumlah bulan ini (lulus): ${paid} hari cuti berbayar${up?` · ${up} hari tanpa gaji / ganti`:''}. Tekan rekod untuk edit / padam.</div>`;
  return {nav,body:out};
}
function lvBal(){
  const y=String($('#leaveYear').value);
  const nav=`<div class="lv-mon"><button type="button" data-lvy="-1" aria-label="Tahun sebelum">‹</button><span>${esc(y)}</span><button type="button" data-lvy="1" aria-label="Tahun seterusnya">›</button></div>`;
  if(!db.employees.length) return {nav,body:'<div class="lv-empty">Tiada pekerja.</div>'};
  const bar=(n,of,c)=>`<div class="lv-bar"><i style="width:${of>0?Math.max(0,Math.min(100,n/of*100)):0}%;background:${c}"></i></div>`;
  const body=db.employees.filter(e=>activeIn(e,y+'-01-01',y+'-12-31')).map(e=>{ const u=leaveUsed(e.id,y), al=e.al-u.AL, sl=e.sl-u.SL, rl=rlBal(e), lo=al<=2&&e.al>0;
    return `<div class="lv-br"><div class="r1"><b>${esc(e.name)}</b><span>${u.UL?`<span class="lv-sub" style="margin:0 8px 0 0">tanpa gaji ${u.UL}</span>`:''}<button type="button" class="btn sm" data-rl="${e.id}" style="padding:3px 9px">Ganti ${rl} · ±</button></span></div>
      <div class="lv-bars"><div>Tahunan <b style="${lo?'color:var(--warn)':''}">${al}</b>/${e.al}${lo?' ⚠':''}${bar(al,e.al,lo?'#f59e0b':'#1f6feb')}</div><div>Sakit <b>${sl}</b>/${e.sl}${bar(sl,e.sl,'#dc2626')}</div></div>
      ${e.alFrom&&today()<e.alFrom?`<div class="lv-sub">Tahunan mulai ${dmy(e.alFrom)}/${e.alFrom.slice(0,4)}</div>`:''}</div>`; }).join('');
  return {nav,body:body+'<div class="lv-note">Bar = baki yang tinggal. ⚠ bila baki tahunan 2 hari atau kurang.</div>'};
}
function compactLeave(){
  const sec=$('#t-leave'); if(!sec) return;
  let c=sec.querySelector('.lv-c');
  if(!isPhone()){ sec.classList.remove('lv-on'); if(c){ c.remove(); sec.querySelector('.lv-b')?.remove(); sec.querySelector('.lv-today')?.remove(); } return; }
  sec.classList.add('lv-on');
  if(!c){ c=document.createElement('div'); c.className='card lv-c'; sec.prepend(c);
    const t=document.createElement('div'); t.className='card lv-c lv-today'; c.after(t);
    const b=document.createElement('div'); b.className='card lv-c lv-b'; t.after(b); }
  const P=db.leaves.filter(l=>l.status==='P').sort((a,b)=>a.from.localeCompare(b.from));
  if(!lvSeg) lvSeg=P.length?'p':'h';
  if(!lvM) lvM=today().slice(0,7);
  const v=lvSeg==='p'?{nav:'',body:lvPend(P)}:lvSeg==='h'?lvHist():lvBal();
  c.innerHTML=`<div class="lv-top"><h2>Cuti</h2><button type="button" class="btn" data-lvcal="1" aria-label="Kalender">📅</button><button type="button" class="btn pri" data-lvadd="1">+ Mohon</button></div>
    <div class="lv-seg" role="tablist">${[['p','Perlu lulus'],['h','Sejarah'],['b','Baki']].map(([k,t])=>`<button type="button" role="tab" data-lvs="${k}" class="${lvSeg===k?'on':''}">${t}${k==='p'&&P.length?`<span class="lv-n">${P.length}</span>`:''}</button>`).join('')}</div>${v.nav}`;
  const td=today(), T=db.leaves.filter(l=>l.status==='A'&&l.from<=td&&l.to>=td);
  const tEl=sec.querySelector('.lv-today'); tEl.style.display=lvSeg!=='p'||!T.length?'none':'';
  tEl.innerHTML=`<b>Hari ini bercuti:</b>${T.map(l=>`<span class="lv-chip">${esc(emp(l.emp)?.name||'?')} · ${esc(LTYPE[l.type]||'')}${l.to>td?' · hingga '+dmy(l.to):''}</span>`).join('')}`;
  sec.querySelector('.lv-b').innerHTML=v.body;
  lvForm();
}
document.addEventListener('click',e=>{
  const t=e.target.closest('[data-lvs],[data-lvm],[data-lvy],[data-lvcal],[data-lvadd],[data-lvok],[data-lvup],[data-lvno]'); if(!t||!t.closest('#t-leave')) return;
  const d=t.dataset;
  if(d.lvs){ lvSeg=d.lvs; compactLeave(); return; }
  if(d.lvm){ const [y,m]=lvM.split('-').map(Number), x=new Date(y,m-1+(+d.lvm),1); lvM=x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0'); compactLeave(); return; }
  if(d.lvy){ const yi=$('#leaveYear'); yi.value=(+yi.value||new Date().getFullYear())+(+d.lvy); renderLeave(); return; }
  if(d.lvcal){ (document.querySelector('#nav [data-t=cal]')||{click(){}}).click(); window.scrollTo(0,0); return; }
  if(d.lvadd){ document.querySelector('#t-leave>.m-add')?.click(); return; }
  if(d.lvok) setLeave(d.lvok,'A'); else if(d.lvup) approveUnpaid(d.lvup); else if(d.lvno) setLeave(d.lvno,'R');
});
// Borang Mohon: pilih jenis guna butang (tunjuk baki), kira hari terus
function lvForm(){
  const f=$('#leaveForm'); if(!f) return;
  const sel=f.elements.type, empS=f.elements.emp;
  let tp=f.querySelector('.lv-tp'), dy=f.querySelector('.lv-days');
  if(!tp){ tp=document.createElement('div'); tp.className='lv-tp'; sel.after(tp); sel.hidden=true;
    dy=document.createElement('div'); dy.className='lv-days'; f.querySelector('button.pri').closest('.row').before(dy);
    [empS,sel,f.elements.half].forEach(x=>x.closest('div').style.gridColumn='1/-1');
    tp.onclick=ev=>{ const b=ev.target.closest('[data-tp]'); if(!b) return; sel.value=b.dataset.tp; lvForm(); };
    f.addEventListener('input',()=>lvForm()); f.addEventListener('change',()=>lvForm()); }
  const e=emp(empS.value), y=(f.elements.from.value||today()).slice(0,4), u=e?leaveUsed(e.id,y):{AL:0,SL:0};
  const B={AL:e?' · baki '+(e.al-u.AL):'',SL:e?' · baki '+(e.sl-u.SL):'',EL:'',RL:e?' · baki '+rlBal(e,true):'',UL:''};
  const N={AL:'Tahunan',SL:'Sakit',EL:'Kecemasan',RL:'Ganti',UL:'Tanpa gaji'};
  tp.innerHTML=['AL','SL','EL','RL','UL'].map(k=>`<button type="button" data-tp="${k}" class="${sel.value===k?'on':''}">${N[k]}${B[k]}</button>`).join('');
  const fr=f.elements.from.value, half=f.elements.half.value==='1', to=half?fr:f.elements.to.value;
  if(!fr||!to||to<fr){ dy.innerHTML='Pilih tarikh untuk kira hari.'; return; }
  const n=leaveDays(fr,to,half), k=sel.value;
  dy.innerHTML=n?`= <b>${n} hari</b> (hari rehat &amp; cuti umum tidak dikira)${k==='UL'||k==='RL'?' · tanpa gaji':''}`:'<span style="color:var(--warn)">Tiada hari bekerja dalam tarikh ini.</span>';
}
window.matchMedia(PHONE).addEventListener?.('change',()=>compactLeave());
document.addEventListener('click',e=>{ const b=e.target.closest('#leaveBal [data-rl]'); if(b) grantRL(b.dataset.rl); });
function compactDashLeave(){
  if(!isPhone()) return; const el=$('#dashLeave'), pend=db.leaves.filter(l=>l.status==='P');
  if(el&&pend.length) el.innerHTML=leaveItems(pend);
}
document.addEventListener('click',e=>{
  const it=e.target.closest('[data-lv]'); if(!it) return;
  const l=db.leaves.find(x=>x.id===it.dataset.lv); if(!l) return;
  const al=l.type==='AL'||l.type==='EL'||l.type==='RL', B=[];
  if(l.status==='P'){
    B.push(['Lulus','pri',()=>setLeave(l.id,'A')]);
    if(al) B.push(['Lulus sebagai tanpa gaji','',()=>approveUnpaid(l.id)]);
    B.push(['Tolak','bad',()=>setLeave(l.id,'R')]);
  }
  B.push(['Edit cuti','',()=>editLeave(l.id)]);
  B.push(['Padam permohonan','',()=>delLeave(l.id)]);
  actionSheet(emp(l.emp)?.name||'?',`${LTYPE[l.type]||''} · ${dmy(l.from)}${l.to!==l.from?'–'+dmy(l.to):''} · ${l.days} hari${l.reason?' · '+esc(l.reason):''}`,B);
});
wrap('renderLeave',o=>function(){ const r=o.apply(this,arguments); compactLeave(); return r; });
/* ---------- Pekerja padat (senarai pekerja + akaun staff digabung) ---------- */
const css4=document.createElement('style');
css4.textContent=`@media ${PHONE}{ .m-hide{display:none!important} }`;
document.head.appendChild(css4);
function compactEmp(){
  const el=$('#empList'); if(!el||!isPhone()) return;
  const acc=$('#accList'); if(acc) acc.closest('.card').classList.add('m-hide');
  if(!db.employees.length){ el.innerHTML='<div class="empty">Belum ada pekerja. Tekan + Tambah pekerja.</div>'; return; }
  const online=typeof window.accCreate==='function';
  el.innerHTML=`<div class="tl-list">${[...db.employees].sort((a,b)=>a.name.localeCompare(b.name)).map(e=>{
    const pay=isMonthly(e)?rm(e.basic)+'/bln':rm(e.rate)+'/jam', on=e.uid&&e.access!==false;
    const st=!online?'':!e.uid?'<span class="tag" style="background:var(--bg);color:var(--muted);border:1px solid var(--line)">Tiada akaun</span>':on?`<span class="tag ok">ID: ${esc(e.login||'')}</span>`:'<span class="tag bad">Akses dibuang</span>';
    return `<div class="tl-it" data-em="${e.id}"><div class="tl-nm">${esc(e.name)}</div><div class="tl-rm">${pay}</div>
      <div class="tl-sub">${e.pos?`<span>${esc(e.pos)}</span>`:''}${e.role==='manager'?'<span class="tag pri">Manager</span>':''}${e.uid&&window.alfazAdm&&alfazAdm.has(e.uid)?'<span class="tag ok">🛠 Admin</span>':''}${e.end?`<span class="tag warn">Berhenti ${e.end.slice(8,10)}/${e.end.slice(5,7)}/${e.end.slice(0,4)}</span>`:''}<span>${e.freq==='monthly'?'Bayar bulanan':'Bayar 15 hari'}</span>${e.phone?`<span>· ${esc(e.phone)}</span>`:''}${st}</div></div>`;}).join('')}</div>
    <div class="tl-tot"><span>Jumlah pekerja</span><span>${db.employees.length}</span></div>`;
}
document.addEventListener('click',e=>{
  const it=e.target.closest('[data-em]'); if(!it) return;
  const x=emp(it.dataset.em); if(!x) return;
  const online=typeof window.accCreate==='function', on=x.uid&&x.access!==false, B=[['Edit maklumat pekerja','pri',()=>editEmp(x.id)]];
  if(online){
    if(!x.uid) B.push(['Cipta akaun staff','',()=>accCreate(x.id)]);
    else if(on){ B.push(['Tukar PIN','',()=>accPin(x.id)]);
      if(window.alfazAdm&&alfazAdm.main()) B.push(alfazAdm.has(x.uid)?['🛠 Buang akses admin','bad',()=>accAdmin(x.id,false)]:['🛠 Jadikan admin','',()=>accAdmin(x.id,true)]);
      B.push(['Buang akses','bad',()=>accRevoke(x.id)]); }
    else B.push(['Beri akses semula','ok',()=>accRestore(x.id)]);
  }
  B.push(['Padam pekerja','bad',()=>delEmp(x.id)]);
  const sub=[isMonthly(x)?'Gaji pokok '+rm(x.basic)+'/bulan':'Kadar '+rm(x.rate)+'/jam', x.hours+' jam/hari', 'Cuti '+x.al+'/'+x.sl];
  if(online&&x.uid) sub.push(`<br>ID: <b>${esc(x.login||'')}</b> · PIN: <b>${esc(x.pin||'')}</b>${on?'':' · akses dibuang'}`);
  actionSheet(x.name,sub.join(' · ').replace(' · <br>','<br>'),B);
});
wrap('renderEmp',o=>function(){ const r=o.apply(this,arguments); compactEmp(); return r; });

/* ---------- Tetapan padat: senarai menu, borang dalam tetingkap ---------- */
const css5=document.createElement('style');
css5.textContent=`
.set-menu{display:none}
@media ${PHONE}{
  .set-menu{display:block;margin-bottom:12px}
  .set-menu .tl-it{grid-template-columns:1fr auto}
  .set-menu .chev{color:var(--muted);font-size:20px;line-height:1}
  #setForm[data-show] > [data-sg]{display:none}
  #setForm .sg-h{display:none}
  #setForm[data-show] > [data-sg].sg-on{display:block}
  #setForm[data-show]:not([data-show="ot"]) ~ p.note:first-of-type{display:none}
  #setForm[data-show]:not([data-show="ca"]) ~ p.note:last-of-type{display:none}
  .ph-it{display:flex;align-items:center;gap:10px;padding:9px 12px;border-top:1px solid var(--line)}
  .ph-it:first-child{border-top:0}
  .ph-it.past{opacity:.5}
  .ph-it .d{font-variant-numeric:tabular-nums;min-width:92px;font-size:14px}
  .ph-it .n{flex:1;min-width:0;font-size:14px}
  .ph-it button{border:0;background:none;color:var(--bad);font-size:16px;padding:4px 8px;cursor:pointer}
}`;
document.head.appendChild(css5);
const setForm=$('#setForm');
let setCards=null;
function setupSettings(){
  if(setCards||!setForm) return;
  let g=0;
  [...setForm.children].forEach(ch=>{ const h=ch.querySelector('h2'); if(h){ g++; SG_TITLE[g]=h.textContent.trim(); ch.classList.add('sg-h'); } else if(!ch.classList.contains('row')) ch.dataset.sg=g; });
  const c1=setForm.closest('.card'), geo=$('#geoForm')?.closest('.card'), ph=$('#phList')?.closest('.card'),
        dat=[...document.querySelectorAll('#t-set .card')].find(c=>c.querySelector('[onclick*="wipeAll"]'));
  setCards={c1,geo,ph,dat};
  [c1,geo,ph,dat].filter(Boolean).forEach(c=>{ c.classList.add('fsheet');
    const x=document.createElement('button'); x.type='button'; x.className='fs-x'; x.setAttribute('aria-label','Tutup'); x.textContent='✕'; x.onclick=closeForm; c.prepend(x); });
  const menu=document.createElement('div'); menu.className='set-menu'; menu.innerHTML='<div class="tl-list" id="setMenu"></div>';
  $('#t-set').prepend(menu);
  menu.onclick=e=>{const it=e.target.closest('[data-sm]'); if(!it) return; openSet(it.dataset.sm);};
}
const SG_TITLE=['Syarikat & hari rehat']; // tajuk lain diambil dari <h2> dalam borang
function openSet(k){
  const {c1,geo,ph,dat}=setCards;
  if(k.startsWith('sg')){ const i=+k.slice(2), t=SG_TITLE[i]||'';
    setForm.dataset.show=/^Had OT/.test(t)?'ot':/^Caruman/.test(t)?'ca':String(i);
    [...setForm.children].forEach(ch=>ch.classList.toggle('sg-on',ch.dataset.sg===String(i)));
    c1.querySelector('h2').textContent=t; openForm(c1); }
  else openForm({geo,ph,dat}[k]);
}
function setSummary(){
  const el=$('#setMenu'); if(!el) return;
  const st=db.settings, HR=['Ahad','Isnin','Selasa','Rabu','Khamis','Jumaat','Sabtu'];
  const lim=[]; if(+st.otMinMin) lim.push('min '+st.otMinMin+'m'); if(+st.otMaxDay) lim.push('maks '+st.otMaxDay+'j/hari'); if(+st.otMaxMonth) lim.push(st.otMaxMonth+'j/bulan'); if(+st.otRateMin||+st.otRateMax) lim.push('kadar RM'+(+st.otRateMin||0)+'–'+(+st.otRateMax||'∞'));
  { const m=[]; const mm=st.otMinMgr==null||st.otMinMgr===''?60:+st.otMinMgr; if(mm) m.push('min '+mm+'m'); if(+st.otMaxDayMgr) m.push('maks '+st.otMaxDayMgr+'j/hari'); if(+st.otMaxMonthMgr) m.push(st.otMaxMonthMgr+'j/bulan'); if(m.length) lim.push('Manager: '+m.join(', ')); }
  const td=today(), nx=db.holidays.filter(h=>h.date>=td).sort((a,b)=>a.date.localeCompare(b.date))[0];
  const SUM={'Syarikat':`${st.company||'–'} · Rehat: ${+st.restDay<0?'Tiada':HR[+st.restDay]}${typeof window.appLogout==='function'?' · Rehat punch '+(+st.punchBrk||0)+'m':''}`,
    'Gandaan':`Biasa ${st.m_normal_n}/${st.m_normal_ot}x · Rehat ${st.m_rest_n}/${st.m_rest_ot}x · Cuti umum ${st.m_ph_n}/${st.m_ph_ot}x`,
    'Had OT':lim.length?lim.join(' · '):'Tiada had',
    'Had cuti':+st.alCap?`Maksimum ${+st.alCap} hari berbayar sebulan`:'Tiada had',
    'Elaun':+st.attAmt?`RM ${(+st.attAmt).toFixed(2)} sebulan`:'Tidak digunakan',
    'Caruman':`KWSP ${st.epfE}/${st.epfR} · PERKESO ${st.socsoE}/${st.socsoR} · SIP ${st.eisE}/${st.eisR}`};
  const R=SG_TITLE.map((t,i)=>['sg'+i,t,(Object.entries(SUM).find(([k])=>t.startsWith(k))||['',''])[1]]);
  if(setCards.geo) R.push(['geo','Lokasi kedai (GPS)',st.geoOn&&st.geoLat!=null?`Hidup · ${st.geoRadius||50} m · ${st.geoMode==='flag'?'tanda ⚠':'sekat'} di luar kawasan`:'Mati']);
  R.push(['ph','Cuti umum',`${db.holidays.length} tarikh${nx?' · seterusnya '+dmy(nx.date)+' '+nx.name:''}`]);
  if(setCards.dat) R.push(['dat','Data','Backup & padam data']);
  el.innerHTML=R.map(([k,t,sum])=>`<div class="tl-it" data-sm="${k}"><div class="tl-nm">${esc(t)}</div><div class="chev">›</div><div class="tl-sub">${esc(sum)}</div></div>`).join('');
}
let phAll=false;
function compactPH(){
  const el=$('#phList'); if(!el||!isPhone()) return;
  if(!db.holidays.length){ el.innerHTML='<div class="empty">Belum ada cuti umum.</div>'; return; }
  const td=today(), HR=['Ahd','Isn','Sel','Rab','Kha','Jum','Sab'], L=[...db.holidays].sort((a,b)=>a.date.localeCompare(b.date));
  const up=L.filter(h=>h.date>=td), list=phAll?L:up.slice(0,8);
  el.innerHTML=`<div class="tl-list">${list.map(h=>`<div class="ph-it ${h.date<td?'past':''}"><span class="d">${HR[new Date(h.date+'T00:00').getDay()]} ${dmy(h.date)}/${h.date.slice(2,4)}</span><span class="n">${esc(h.name)}</span><button type="button" data-delph="${h.date}" aria-label="Padam">✕</button></div>`).join('')||'<div class="empty">Tiada cuti umum akan datang.</div>'}</div>
    ${L.length>list.length||phAll?`<button type="button" class="btn sm" id="phMore" style="margin-top:8px">${phAll?'Tunjuk akan datang sahaja':'Lihat semua ('+L.length+')'}</button>`:''}`;
  const mo=$('#phMore'); if(mo) mo.onclick=()=>{phAll=!phAll; compactPH();};
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-delph]'); if(b&&confirm('Padam cuti umum '+dmy(b.dataset.delph)+'?')) delHoliday(b.dataset.delph);});
setupSettings();
wrap('renderSet',o=>function(){ const r=o.apply(this,arguments); setSummary(); compactPH(); return r; });
wrap('saveSettings',o=>function(){ const r=o.apply(this,arguments); if(setCards&&openCard===setCards.c1) closeForm(); setSummary(); return r; });

/* ---------- Utama padat ---------- */
const css3=document.createElement('style');
css3.textContent=`
@media ${PHONE}{
  #t-dash .grid#dashStats{display:block}
  .db-hero{background:var(--brand,#0a5430);color:#fff;border-radius:14px;padding:16px;display:grid;gap:10px}
  .db-hero .lbl{font-size:13px;opacity:.8}
  .db-hero .big{font-size:30px;font-weight:700;font-variant-numeric:tabular-nums;line-height:1.1}
  .db-hero .row3{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;border-top:1px solid rgba(255,255,255,.2);padding-top:10px}
  .db-hero .row3 b{display:block;font-size:15px;font-variant-numeric:tabular-nums}
  .db-hero .row3 span{font-size:12px;opacity:.8}
  .db-chips{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-top:10px}
  .db-chip{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:10px 6px;text-align:center;cursor:pointer}
  .db-chip b{display:block;font-size:20px;font-variant-numeric:tabular-nums}
  .db-chip span{font-size:11px;color:var(--muted)}
  .db-chip.warn b{color:var(--warn)}
  .db-pay{display:grid;gap:12px}
  .db-pay .top{display:flex;justify-content:space-between;font-size:14px;margin-bottom:5px}
  .db-bar{height:8px;border-radius:99px;background:var(--bg);overflow:hidden}
  .db-bar i{display:block;height:100%;background:var(--ok);border-radius:99px}
  #t-dash .card h2{font-size:15px;margin-bottom:10px}
}`;
document.head.appendChild(css3);
function compactDash(){
  if(!isPhone()) return;
  const m=$('#dashMonth').value, AE=db.employees.filter(e=>!e.end||e.end>=m+'-01'), P=AE.map(e=>payroll(e.id,m)), sum=k=>P.reduce((a,p)=>a+p[k],0), td=today();
  const tt=db.times.filter(t=>t.date===td), working=tt.filter(t=>t.punch&&!t.out).length;
  const onLeave=db.leaves.filter(l=>l.status==='A'&&l.from<=td&&l.to>=td).length;
  const pend=db.leaves.filter(l=>l.status==='P').length;
  const ds=$('#dashStats');
  if(ds) ds.innerHTML=`<div class="db-hero"><div><div class="lbl">Gaji bersih · ${esc(monthLabel(m))}</div><div class="big">${rm(sum('net'))}</div></div>
    <div class="row3"><div><b>${rm(sum('gross'))}</b><span>Kasar</span></div><div><b>${HM(sum('hN')+sum('hOT'))}</b><span>Jumlah jam</span></div><div><b>${rm(sum('otPay'))}</b><span>OT · ${HM(sum('hOT'))}</span></div></div></div>
    <div class="db-chips">
      <div class="db-chip" data-go="emp"><b>${db.employees.filter(e=>!e.end||e.end>=td).length}</b><span>Pekerja</span></div>
      <div class="db-chip" data-go="time"><b>${working}</b><span>Sedang kerja</span></div>
      <div class="db-chip ${pend?'warn':''}" data-go="leave"><b>${pend}</b><span>Cuti menunggu</span></div>
      <div class="db-chip" data-go="cal"><b>${onLeave}</b><span>Bercuti hari ini</span></div></div>`;
  const dp=$('#dashPay');
  if(dp&&db.employees.length&&typeof adjKey==='function'){
    const H=AE.filter(e=>e.freq!=='monthly'), M=AE.filter(e=>e.freq==='monthly');
    const row=(lbl,list,h)=>{const n=list.length, paid=list.filter(e=>db.paid[adjKey(e.id,m,h)]).length, pct=n?Math.round(paid/n*100):0;
      return `<div data-go="pay"><div class="top"><span>${lbl}</span><b style="color:${paid===n?'var(--ok)':'var(--warn)'}">${paid}/${n} dibayar</b></div><div class="db-bar"><i style="width:${pct}%"></i></div></div>`;};
    dp.innerHTML=`<div class="db-pay">${H.length?row('1–15 '+monthLabel(m).split(' ')[0],H,1)+row('16–'+lastDay(m)+' '+monthLabel(m).split(' ')[0],H,2):''}${M.length?row('Sebulan sekali',M,0):''}</div>`;
  }
  compactDashLeave();
}
document.addEventListener('click',e=>{const g=e.target.closest('#t-dash [data-go]'); if(g) go(g.dataset.go), syncNav();});
wrap('renderDash',o=>function(){ const r=o.apply(this,arguments); compactDash(); return r; });

/* ---------- Gaji padat ---------- */
// Jumlah + dah dibayar + baki belum dibayar (ikut amaun yang ditanda dibayar)
function payTot(P,lbl){
  if(lbl){ const n=P.reduce((a,p)=>a+p.net,0), l=P.reduce((a,p)=>a+(p.paid?0:p.net),0);
    return `<div class="tl-tot" style="display:grid;grid-template-columns:1fr;gap:4px;margin:8px 0 14px;padding:10px 14px"><div style="display:flex;justify-content:space-between;gap:8px;font-weight:600"><span>Jumlah ${lbl}</span><span>${rm(n)}</span></div>
      <div style="display:flex;justify-content:space-between;gap:8px;font-size:13px;color:${l>0.004?'var(--warn)':'var(--ok)'}"><span>${l>0.004?'Belum dibayar':'&#10004; Semua dibayar'}</span><span>${l>0.004?rm(l):''}</span></div></div>`; }
  const net=P.reduce((a,p)=>a+(p.paid?(+p.paid.net||p.net):p.net),0), paid=P.reduce((a,p)=>a+(p.paid?(+p.paid.net||p.net):0),0), left=P.reduce((a,p)=>a+(p.paid?0:p.net),0);
  return `<div class="tl-tot" style="display:grid;grid-template-columns:1fr;justify-content:stretch;gap:6px"><div style="display:flex;justify-content:space-between;gap:8px;font-weight:500"><span>Jumlah gaji bersih</span><span>${rm(net)}</span></div>
    <div style="display:flex;justify-content:space-between;gap:8px;font-weight:500;color:var(--ok)"><span>&#10004; Dah dibayar</span><span>${rm(paid)}</span></div>
    <div style="display:flex;justify-content:space-between;gap:8px;font-size:16px;font-weight:700;border-top:1px solid var(--line);padding-top:6px"><span>Baki belum dibayar</span><span>${rm(left)}</span></div></div>`;
}
window.payTot=payTot;
const cssPay=document.createElement('style');
cssPay.textContent=`
@media ${PHONE}{
  #t-pay>.card{background:none;border:0;box-shadow:none;padding:0}
  #t-pay>.card>.row,#t-pay>.card>.note,#t-pay>.card>h2{display:none}
  .py-c{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:14px;margin-bottom:12px;position:relative}
  .py-m{display:flex;align-items:center;gap:8px}
  .py-m button{width:38px;height:38px;border-radius:10px;border:1px solid var(--line);background:var(--card);color:var(--muted);font-size:20px;line-height:1;cursor:pointer;flex:none;padding:0}
  .py-m b{flex:1;text-align:center;font-size:17px}
  .py-menu{position:absolute;right:14px;top:58px;background:var(--card);border:1px solid var(--line);border-radius:12px;box-shadow:0 8px 24px rgba(0,0,0,.15);z-index:5;min-width:190px;overflow:hidden}
  .py-menu button{display:block;width:100%;text-align:left;background:none;border:0;padding:11px 14px;font-size:14px;color:var(--text);cursor:pointer}
  .py-seg{display:grid;grid-template-columns:1fr 1fr;background:var(--bg);border-radius:12px;padding:3px;margin-top:10px}
  .py-seg button{border:0;background:none;padding:8px;border-radius:9px;font-size:14px;font-weight:600;color:var(--muted);cursor:pointer}
  .py-seg button.on{background:var(--card);color:var(--text);box-shadow:0 1px 2px rgba(0,0,0,.1)}
  .py-sum{background:var(--brand,#0a5430);color:#fff;border-radius:14px;padding:14px}
  .py-sum .l{font-size:12.5px;opacity:.85}.py-sum .v{font-size:28px;font-weight:800;line-height:1.15;font-variant-numeric:tabular-nums}
  .py-sum .bar{height:8px;border-radius:99px;background:rgba(255,255,255,.22);margin-top:10px;overflow:hidden}.py-sum .bar i{display:block;height:100%;background:#7ee2a2;border-radius:99px}
  .py-sum .r{display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;font-size:13px;margin-top:8px;font-variant-numeric:tabular-nums}
  .py-act{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px}
  .py-act .btn{width:100%;min-width:0;justify-content:center;margin:0;white-space:normal;padding:10px 6px;font-size:14px;line-height:1.25}
  .py-act .btn.ok{background:var(--ok);border-color:var(--ok);color:#fff}
  .py-act .btn:disabled{opacity:.5}
  .py-gh{display:flex;justify-content:space-between;align-items:baseline;gap:8px;font-size:13px;color:var(--muted);font-weight:600;margin-bottom:4px}
  .py-gh b{color:var(--text);font-size:14px}
  .py-r{display:flex;gap:10px;align-items:center;padding:10px 0;border-top:1px solid var(--line);cursor:pointer;-webkit-tap-highlight-color:transparent}
  .py-r:first-of-type{border-top:0}
  .py-ck{width:30px;height:30px;border-radius:50%;border:2px solid var(--line);background:none;flex:none;display:grid;place-items:center;color:#fff;font-weight:800;font-size:14px;cursor:pointer;padding:0}
  .py-ck.y{background:var(--ok);border-color:var(--ok)}
  .py-tx{flex:1;min-width:0}
  .py-nm{display:flex;justify-content:space-between;gap:8px;font-weight:650}
  .py-nm span:first-child{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
  .py-nm span:last-child{font-variant-numeric:tabular-nums;white-space:nowrap}
  .py-r.pd .py-nm span:last-child{color:var(--ok)}
  .py-mt{color:var(--muted);font-size:12.5px;margin-top:1px;font-variant-numeric:tabular-nums}
  .py-tg{display:flex;flex-wrap:wrap;gap:4px;margin-top:4px}.py-tg .tag{font-size:11.5px;padding:1px 8px}
  .py-st{display:flex;justify-content:space-between;font-size:13px;padding-top:9px;border-top:1px dashed var(--line);color:var(--muted)}
  .py-st b{color:var(--text)}
  .py-hid{font-size:12.5px;color:var(--muted);text-align:center;padding-top:6px}
  .py-i{display:flex;gap:8px;align-items:center;font-size:13px;color:var(--muted);background:none;border:0;padding:2px 4px;cursor:pointer;text-align:left}
  .py-i i{width:22px;height:22px;border-radius:50%;border:1px solid var(--line);display:grid;place-items:center;font-style:normal;font-size:12px;font-weight:700;flex:none}
  .py-note{font-size:13px;color:var(--muted);background:var(--card);border:1px solid var(--line);border-radius:12px;padding:10px 12px;margin-top:8px}
}`;
document.head.appendChild(cssPay);
let pyMenu=false, pyNote=false;
const n2=v=>(+v||0).toLocaleString('en-MY',{minimumFractionDigits:2,maximumFractionDigits:2});
function compactPay(){
  const el=$('#payList'); if(!el||!isPhone()||typeof curPay!=='function') return;
  const m=$('#payMonth').value, h=+$('#payHalf').value, ld=lastDay(m), mn=monthLabel(m).split(' ')[0], ms=mn.slice(0,3);
  const ctl=`<div class="py-c"><div class="py-m"><button type="button" data-pym="-1" aria-label="Bulan sebelum">‹</button><b>${esc(monthLabel(m))}</b><button type="button" data-pym="1" aria-label="Bulan seterusnya">›</button><button type="button" data-pymenu aria-label="Lagi">⋯</button></div>
    ${pyMenu?'<div class="py-menu"><button type="button" data-pycsv>⬇ Muat turun CSV</button></div>':''}
    <div class="py-seg"><button type="button" data-pyh="1" class="${h===1?'on':''}">1–15 ${ms}</button><button type="button" data-pyh="2" class="${h===2?'on':''}">16–${ld} ${ms}</button></div></div>`;
  if(!db.employees.length){ el.innerHTML=ctl+'<div class="py-c"><div class="empty">Tiada pekerja.</div></div>'; return; }
  const all=curPay(), hid=(window.payHidden||0), P=all;
  const net=P.reduce((a,p)=>a+(p.paid?(+p.paid.net||p.net):p.net),0), paid=P.reduce((a,p)=>a+(p.paid?(+p.paid.net||p.net):0),0), left=P.reduce((a,p)=>a+(p.paid?0:p.net),0), np=P.filter(p=>p.paid).length;
  const H=P.filter(p=>p.half), M=P.filter(p=>!p.half);
  const lbl=[H.length?(h===1?'1–15':'16–'+ld)+' '+ms:'',M.length?(H.length?'sebulan':mn):''].filter(Boolean).join(' + ');
  const sum=`<div class="py-c"><div class="py-sum"><div class="l">Jumlah gaji bersih · ${esc(lbl)}</div><div class="v">${rm(net)}</div>
      <div class="bar"><i style="width:${net>0?Math.min(100,paid/net*100):(P.length&&np===P.length?100:0)}%"></i></div>
      <div class="r"><span>✔ Dibayar ${rm(paid)} · ${np}/${P.length}</span><span>Baki <b>${rm(left)}</b></span></div></div>
    <div class="py-act"><button type="button" class="btn ok" data-pyall ${left>0.004||P.some(p=>!p.paid)?'':'disabled'}>✔ Tanda semua dibayar</button><button type="button" class="btn" data-pyslip>📤 Hantar semua slip</button></div></div>`;
  const item=p=>{ const t=[];
    if(p.paid&&Math.abs(p.net-p.paid.net)>0.004) t.push(`<span class="tag warn">⚠ Kiraan semasa ${rm(p.net)} (slip kekal ikut dibayar)</span>`);
    if(p.unpaidDays) t.push(`<span class="tag bad">${p.unpaidDays} hari tanpa gaji</span>`);
    if(p.rlDays) t.push(`<span class="tag bad">${p.rlDays} hari cuti ganti</span>`);
    if(p.otx) t.push(`<span class="tag pri">+OT admin ${HM(p.otx)}</span>`);
    if(p.long&&p.long.length) t.push(`<span class="tag bad" data-pylong="${p.e.id}|${p.long[0].date||p.long[0]}">⚠ ${p.long.length} hari lebih ${LONG_H} jam ›</span>`);
    if(p.otUnpaid>0.001) t.push('<span class="tag ot">⚠ OT lebih had</span>');
    return `<div class="py-r ${p.paid?'pd':''}" data-py="${p.e.id}" data-h="${p.half}"><button type="button" class="py-ck ${p.paid?'y':''}" data-pyck="${p.e.id}|${p.half}" aria-label="${p.paid?'Dibayar':'Tanda dibayar'}">${p.paid?'✓':''}</button>
      <div class="py-tx"><div class="py-nm"><span>${esc(p.e.name)}</span><span>${rm(p.paid?p.paid.net:p.net)}</span></div>
      <div class="py-mt">Kasar ${n2(p.gross)}${p.totalDed?' · Potong '+n2(p.totalDed):''}${p.hOT?' · OT '+HM(p.hOT):''}${p.paid?' · dibayar '+dmy(p.paid.date):''}</div>${t.length?`<div class="py-tg">${t.join('')}</div>`:''}</div></div>`; };
  const grp=(X,t)=>X.length?`<div class="py-c"><div class="py-gh"><b>${t}</b><span>${X.filter(p=>p.paid).length}/${X.length} dibayar</span></div>${X.map(item).join('')}
    <div class="py-st"><span>Jumlah</span><b>${rm(X.reduce((a,p)=>a+(p.paid?p.paid.net:p.net),0))}</b></div></div>`:'';
  const note=$('#t-pay .note');
  el.innerHTML=ctl+(P.length?sum:'')+grp(H,'Setiap 15 hari · '+(h===1?'1–15':'16–'+ld)+' '+ms)+grp(M,'Sebulan sekali · '+mn)
    +(!P.length?'<div class="py-c"><div class="empty">Tiada gaji untuk tempoh ini.</div></div>':'')
    +(hid?`<div class="py-hid">${hid} staff tiada jam / gaji tempoh ini (disembunyikan)</div>`:'')
    +`<button type="button" class="py-i" data-pynote><i>i</i>Cara gaji dikira (KWSP, PERKESO, PCB, OT)</button>${pyNote&&note?`<div class="py-note">${note.innerHTML}</div>`:''}`;
}
document.addEventListener('click',e=>{
  if(pyMenu&&!e.target.closest('[data-pymenu],.py-menu')){ pyMenu=false; compactPay(); }
  if(!e.target.closest('#payList')) return;
  const t=e.target, pm=$('#payMonth');
  const mv=t.closest('[data-pym]'); if(mv){ const [y,mo]=pm.value.split('-').map(Number), d=new Date(y,mo-1+(+mv.dataset.pym),1); pm.value=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0'); pyMenu=false; renderPay(); return; }
  if(t.closest('[data-pymenu]')){ pyMenu=!pyMenu; compactPay(); return; }
  if(t.closest('[data-pycsv]')){ pyMenu=false; compactPay(); exportCSV(); return; }
  const hh=t.closest('[data-pyh]'); if(hh){ $('#payHalf').value=hh.dataset.pyh; renderPay(); return; }
  if(t.closest('[data-pyall]')){ markAllPaid(); return; }
  if(t.closest('[data-pyslip]')){ const b=[...document.querySelectorAll('#t-pay button')].find(x=>/Hantar semua slip/.test(x.textContent)&&!x.closest('#payList')); b&&b.click(); return; }
  if(t.closest('[data-pynote]')){ pyNote=!pyNote; compactPay(); return; }
  const lg=t.closest('[data-pylong]'); if(lg){ e.stopPropagation(); const [id,d]=lg.dataset.pylong.split('|'); go('time'); syncNav();
    const f=$('#timeFilterEmp'), tm=$('#timeMonth'); if(f) f.value=id; if(tm&&/^\d{4}-\d\d/.test(d)) tm.value=d.slice(0,7); if(typeof renderTime==='function') renderTime(); return; }
  const ck=t.closest('[data-pyck]'); if(ck){ e.stopPropagation(); const [id,h]=ck.dataset.pyck.split('|'), m=pm.value, k=adjKey(id,m,+h);
    if(db.paid[k]) return unmarkPaid(id,+h);
    const p=payroll(id,m,+h); db.paid[k]={date:typeof paidDate==='function'?paidDate(k):today(),net:p.net}; save(); render(); window.alfazPub&&window.alfazPub(); return; }
},true);
document.addEventListener('click',e=>{
  const it=e.target.closest('[data-py]'); if(!it||e.target.closest('[data-pyck],[data-pylong]')) return;
  const id=it.dataset.py, h=+it.dataset.h, m=$('#payMonth').value, p=payroll(id,m,h);
  actionSheet(p.e.name,`${esc(periodLabel(m,p.half))} · Bersih ${rm(p.net)}${p.paid?' · ✔ Dibayar '+dmy(p.paid.date):''}`,[
    ['Lihat slip','pri',()=>slip(id,h)],
    ...(p.otx?[[`Ubah OT tambahan (${HM(p.otx)})`,'',()=>addOT(id,h)]]:[]),
    ['Laras (bonus / potongan / PCB)','',()=>adjust(id,h)],
    p.paid?['Batal tanda dibayar','bad',()=>unmarkPaid(id,h)]:['✔ Tanda dibayar','ok',()=>markPaid(id,h)]]);
});
wrap('renderPay',o=>function(){ const r=o.apply(this,arguments); compactPay(); return r; });
window.matchMedia(PHONE).addEventListener?.('change',()=>render());

/* ---------- (B) Jadual jadi kad di telefon ---------- */
function cardify(t){
  if(t.dataset.cards||t.closest('dialog')||t.closest('.slip')||t.classList.contains('ks-t')) return;
  t.dataset.cards='1'; t.classList.add('cards');
  const heads=[...t.querySelectorAll('thead th')].map(th=>th.textContent.trim());
  t.querySelectorAll('tbody tr, tfoot tr').forEach(tr=>{
    let col=0; const cells=[...tr.children];
    cells.forEach((td,i)=>{
      const span=+td.getAttribute('colspan')||1;
      if(span>1&&span>=Math.max(heads.length-1,2)) td.classList.add('c-full');
      else{
        const lbl=heads[col]||'';
        td.setAttribute('data-label',lbl);
        if(i===0&&heads.length) td.classList.add('c-title');
        else if(!lbl&&td.querySelector('button')) td.classList.add('c-act');
      }
      col+=span;
    });
  });
}
let pend=false;
const scan=()=>{ pend=false; document.querySelectorAll('main table, #gate table').forEach(cardify); };
new MutationObserver(()=>{ if(!pend){ pend=true; requestAnimationFrame(scan); } }).observe(document.body,{childList:true,subtree:true});
scan(); syncNav();

/* AM / PM jelas untuk kotak masa (tetingkap jam Android sukar dibaca) */
const cssAp=document.createElement('style');
cssAp.textContent=`.ap{display:flex;align-items:center;gap:6px;margin-top:6px;flex-wrap:wrap}
.ap button{border:1.5px solid var(--line);background:var(--card);color:var(--muted);font:700 14px system-ui,sans-serif;border-radius:10px;padding:6px 14px;cursor:pointer;min-width:52px}
.ap button.on{background:var(--pri);border-color:var(--pri);color:#fff}
.ap span{font-size:13.5px;color:var(--text);font-weight:600}`;
document.head.appendChild(cssAp);
const apWord=h=>h<5?'pagi':h<12?'pagi':h<14?'tengah hari':h<19?'petang':'malam';
function apSync(i){
  const w=i.nextElementSibling; if(!w||!w.classList.contains('ap')) return;
  const v=i.value, h=v?+v.slice(0,2):null, pm=h!=null&&h>=12;
  const [a,b]=w.querySelectorAll('button'); a.classList.toggle('on',h!=null&&!pm); b.classList.toggle('on',pm);
  w.querySelector('span').textContent=v?`${(h%12)||12}:${v.slice(3,5)} ${pm?'PM':'AM'} · ${h===0?'tengah malam':apWord(h)}`:'';
}
function apAdd(){
  document.querySelectorAll('input[type=time]').forEach(i=>{
    if(i.dataset.ap) return apSync(i); i.dataset.ap='1';
    const w=document.createElement('div'); w.className='ap'; w.innerHTML='<button type="button">AM</button><button type="button">PM</button><span></span>';
    i.after(w);
    w.onclick=e=>{ const b=e.target.closest('button'); if(!b) return; let v=i.value||(i.name==='out'?'06:00':'09:00'); let h=+v.slice(0,2); const want=b.textContent==='PM';
      if(want&&h<12) h+=12; if(!want&&h>=12) h-=12; i.value=String(h).padStart(2,'0')+v.slice(2,5); i.dispatchEvent(new Event('input',{bubbles:true})); i.dispatchEvent(new Event('change',{bubbles:true})); apSync(i); };
    ['input','change'].forEach(ev=>i.addEventListener(ev,()=>apSync(i))); apSync(i); });
}
apAdd(); setInterval(()=>document.querySelectorAll('input[type=time][data-ap]').forEach(i=>{ if(i.offsetParent) apSync(i); }),600);
new MutationObserver(()=>{ if(document.querySelector('input[type=time]:not([data-ap])')) apAdd(); }).observe(document.body,{childList:true,subtree:true});
})();
