/* Alfaz Sistem — Portal staff: 5 tab di bawah (Utama, Kerja, Cuti, Gaji, Saya).
   Kad dibina oleh modul lain (online.js, hr.js, kaunter.js, shop.js, closing.js, ...); fail ini hanya
   memindahkan kad ke tab yang betul, menambah kad "Tugasan hari ini" dan melipat borang yang jarang guna. */
(function(){
const $=s=>document.querySelector(s);
const E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const TABS=[['home','🏠','Utama'],['work','🧰','Kerja'],['leave','📅','Cuti'],['pay','💰','Gaji'],['me','👤','Saya']];
// Segmen dalam tab Kerja: [id kad, label]
const SEG=[['ktBoxM','💵 Closing'],['closeBoxM','📦 Stok'],['shopBoxM','🛒 Perlu beli'],['wasteBoxM','🗑 Wastage']];

const css=document.createElement('style');
css.textContent=`
body.pt-on #gate{padding-bottom:calc(86px + env(safe-area-inset-bottom,0px))}
.pt-pane[hidden]{display:none!important}
#ptNav{position:fixed;left:0;right:0;bottom:0;z-index:40;background:var(--card);border-top:1px solid var(--line);display:grid;grid-template-columns:repeat(5,1fr);padding:6px max(4px,env(safe-area-inset-left,0px)) calc(8px + env(safe-area-inset-bottom,0px))}
#ptNav button{background:none;border:0;color:var(--muted);font:600 11.5px system-ui,sans-serif;display:flex;flex-direction:column;align-items:center;gap:2px;padding:4px 0;cursor:pointer;position:relative}
#ptNav button i{font-style:normal;font-size:20px;line-height:1.1;filter:grayscale(1);opacity:.75}
#ptNav button.on{color:var(--ok)}#ptNav button.on i{filter:none;opacity:1}
#ptNav .d{position:absolute;top:0;left:calc(50% + 6px);background:var(--bad);color:#fff;border-radius:99px;font-size:10px;line-height:16px;min-width:16px;padding:0 4px}
#ptSeg{display:flex;gap:6px;overflow-x:auto;margin-bottom:12px;padding-bottom:2px;scrollbar-width:none}
#ptSeg::-webkit-scrollbar{display:none}
#ptSeg button{flex:none;border:1px solid var(--line);background:var(--card);color:var(--text);border-radius:999px;padding:7px 13px;font:600 13px system-ui,sans-serif;cursor:pointer}
#ptSeg button.on{background:var(--ok);border-color:var(--ok);color:#06240f}
#ptSeg button .d{display:inline-block;background:var(--warn);color:#1d1400;border-radius:99px;font-size:10.5px;padding:0 6px;margin-left:4px}
.pt-task{display:flex;align-items:center;gap:10px;padding:10px 0;border-top:1px solid var(--line);cursor:pointer}
.pt-task:first-of-type{border-top:0}
.pt-task .ic{width:32px;height:32px;border-radius:9px;display:grid;place-items:center;background:var(--bg);flex:none;font-size:16px}
.pt-task .tx{flex:1;min-width:0}.pt-task .tx small{display:block;color:var(--muted);font-size:12.5px}
.pt-ban{border-radius:12px;padding:10px 12px;font-size:14px;cursor:pointer;margin-bottom:12px}
.pt-fold>h2{cursor:pointer;display:flex;justify-content:space-between;align-items:center;gap:8px}
.pt-fold>h2:after{content:"＋ Buka";font:600 12.5px system-ui,sans-serif;color:var(--ok);border:1px solid var(--line);border-radius:999px;padding:4px 10px}
.pt-fold.open>h2:after{content:"✕ Tutup";color:var(--muted)}
.pt-fold:not(.open)>form{display:none!important}
#ptOut{width:100%;color:var(--bad)}
#ptTask,#ptQuick{background:none!important;border:0!important;box-shadow:none!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important;padding:0 2px!important}
#ptTask h2,#ptQuick h2{font-size:16.5px;font-weight:800;margin:4px 2px 10px;display:flex;justify-content:space-between;align-items:center}
.pt-tiles{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.pt-tile{display:flex;flex-direction:column;align-items:flex-start;justify-content:flex-start;text-align:left;border:1px solid var(--glass-b,var(--line));background:var(--glass,var(--card));border-radius:18px;padding:10px;font:inherit;color:var(--text);cursor:pointer;min-width:0;box-shadow:0 4px 14px rgba(10,84,48,.06)}
.pt-tile .ic{width:34px;height:34px;border-radius:12px;display:grid;place-items:center;font-size:17px;margin-bottom:6px}
.pt-tile b{display:block;font-size:13.5px;line-height:1.25}.pt-tile small{display:block;color:var(--muted);font-size:11.5px;line-height:1.3;margin-top:2px;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}
.pt-tile.due small{color:var(--warn);font-weight:700}
.pq{display:grid;grid-template-columns:repeat(4,1fr);gap:10px 8px}
.pq button{background:none;border:0;padding:0;font:600 11.5px system-ui,sans-serif;color:var(--text);cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:5px;min-width:0}
.pq i,#ptPlus i{font-style:normal;display:grid;place-items:center;width:100%;height:56px;border-radius:18px;font-size:23px;box-shadow:0 4px 12px rgba(0,0,0,.06)}
.pt-hero{background:linear-gradient(135deg,#0a5430 0%,#138a4a 60%,#2fbf6e 100%)!important;color:#fff!important;border:0!important;position:relative;overflow:hidden}
.pt-hero:after{content:"";position:absolute;right:-40px;top:-40px;width:180px;height:180px;border-radius:50%;background:radial-gradient(circle,rgba(255,194,14,.5),transparent 65%);pointer-events:none}
.pt-hero .clock{color:#fff!important;font-weight:800;letter-spacing:-.02em}
.pt-hero .muted,.pt-hero .note,.pt-hero #stGeo{color:rgba(255,255,255,.85)!important}
.pt-hero .punch .btn{border-radius:999px!important;font-weight:800;position:relative;z-index:1}
.pt-hero .punch .btn:not([hidden]){background:#fff!important;color:#0a5430!important;border:0!important;box-shadow:0 6px 16px rgba(0,0,0,.15)}
.pt-hero .punch .btn.out:not([hidden]){color:#b42318!important}
.pt-hero #stStatus,.pt-hero #stErr{position:relative;z-index:1}
#ptPlus{position:fixed;inset:0;z-index:45;background:rgba(0,0,0,.4);display:flex;align-items:flex-end}
#ptPlus[hidden]{display:none}
#ptPlus .in{background:var(--card);width:100%;border-radius:26px 26px 0 0;padding:10px 16px calc(18px + env(safe-area-inset-bottom,0px));display:grid;grid-template-columns:repeat(3,1fr);gap:10px}
#ptPlus .grab,#ptPlus .pp-h{grid-column:1/-1}#ptPlus .pp-h{font-size:16px;margin:0 2px 4px}
#ptPlus button{background:none;border:0;font:700 13px system-ui,sans-serif;color:var(--text);display:flex;flex-direction:column;align-items:center;gap:6px;cursor:pointer}
#ptPayB{display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:0;background:none;border:0;box-shadow:none}#ptPayB .btn{padding:12px 6px;font-weight:700;background:var(--card)}
.pt-pane #lpCard>.muted,.pt-pane #lpNew{display:none}.pt-pane #lpCard:not(:has(.lp-l)){display:none}
.pt-pane #sdLoan:not(.open){padding:12px 16px}
`;
document.head.appendChild(css);

let me=null, tab='home', seg='', panes=null, busy=false, tm=null;
try{ tab=sessionStorage.getItem('alfaz.ptTab')||'home'; seg=sessionStorage.getItem('alfaz.ptSeg')||''; }catch(e){}

// tab untuk setiap kad (ikut id atau elemen di dalamnya)
function where(c){
  const id=c.id||'';
  if(c.querySelector('#pIn')||id==='ptAdm2'||id==='sdNote'||id==='ptTask'||id==='ptQuick'||id==='ptBan'||id==='sdAtt'||id==='sdMiss'||id==='lpBan'||id==='otCard') return 'home';
  if(SEG.some(s=>s[0]===id)||id==='ktMgr'||id==='mgrNav') return 'work';
  if(id==='leaveBoxM'||id==='prBoxM'||id==='otBoxM'||c.querySelector('#stBal')||c.querySelector('#stLeave')||c.querySelector('#stLeaves')) return 'leave';
  if(id==='sdDocs'||id==='sdLoan'||id==='lpCard'||id==='ptPayB'||c.querySelector('#stTimes')) return 'pay';
  if(id==='sdProf'||id==='sdSop'||id==='ptMe') return 'me';
  return 'home';
}
const ORD=['ptAdm2','sdNote','PUNCH','otCard','lpBan','sdMiss','ptTask','ptQuick','ptBan','sdAtt', 'leaveBoxM','prBoxM','otBoxM','stBal','stLeaves','stLeave', 'sdDocs','stTimes','ptPayB','lpCard','sdLoan', 'sdProf','sdSop','ptMe'];
const key=c=>c.id||(c.querySelector('#pIn')?'PUNCH':c.querySelector('#stBal')?'stBal':c.querySelector('#stLeaves')?'stLeaves':c.querySelector('#stLeave')?'stLeave':c.querySelector('#stTimes')?'stTimes':'');

function init(){
  const g=$('#gate'); if(!g||!$('#pIn')) return false;
  if(g.querySelector('.pt-pane')) return true;
  panes={};
  const head=g.firstElementChild; // baris "Hai, nama" + log keluar
  TABS.forEach(([k])=>{ const p=document.createElement('div'); p.className='pt-pane'; p.dataset.p=k; g.appendChild(p); panes[k]=p; });
  const sg=document.createElement('div'); sg.id='ptSeg'; panes.work.appendChild(sg);
  sg.onclick=e=>{ const b=e.target.closest('[data-s]'); if(b){ seg=b.dataset.s; try{ sessionStorage.setItem('alfaz.ptSeg',seg); }catch(_){} apply(); window.scrollTo(0,0); } };
  // Gaji: butang Lupa punch & Gaji awal
  const pb=document.createElement('div'); pb.id='ptPayB'; pb.className='card'; panes.pay.appendChild(pb);
  pb.innerHTML='<button type="button" class="btn" data-pb="lp">✎ Lupa punch</button><button type="button" class="btn" data-pb="loan">💵 Gaji awal</button>';
  pb.onclick=e=>{ const b=e.target.closest('[data-pb]'); if(!b) return;
    if(b.dataset.pb==='lp'){ if(window.alfazLupa) window.alfazLupa.open('',''); else $('#lpNew')?.click(); return; }
    const ln=$('#sdLoan'); if(ln){ ln.classList.add('open'); ln.scrollIntoView({behavior:'smooth',block:'start'}); setTimeout(()=>ln.querySelector('input')?.focus(),300); } };
  // tugasan
  const t=document.createElement('div'); t.className='card'; t.id='ptTask'; panes.home.appendChild(t);
  t.onclick=e=>{ const r=e.target.closest('[data-go]'); if(!r) return; if(r.dataset.go==='bills') return window.alfazBills&&alfazBills.open(); go(r.dataset.go,r.dataset.seg); };
  if(!window.__ptBl){ window.__ptBl=1; window.addEventListener('alfaz:bills',()=>{ if(panes) apply(); }); }
  // pintasan (ikon) & butang ＋
  // Saya: log keluar
  const lo=$('#stLo'); if(lo) lo.hidden=true;
  const m=document.createElement('div'); m.id='ptMe'; m.innerHTML=(window.alfazAdmin?'<button type="button" class="btn pri" id="ptAdm" style="width:100%;margin-bottom:10px">🛠 Buka app admin</button>':'')+(window.alfazThemeSeg?'<div class="card th-row" style="margin-bottom:10px"><span>Tema</span>'+alfazThemeSeg()+'</div>':'')+'<button type="button" class="btn" id="ptOut">Log keluar</button>';
  if(window.alfazAdmin){ const k=m.querySelector('#ptAdm'); k.onclick=()=>window.alfazMode&&window.alfazMode('admin');
    const a=document.createElement('button'); a.type='button'; a.id='ptAdm2'; a.className='pt-ban'; a.style.cssText='width:100%;text-align:left;border:0;background:var(--pri-soft);color:var(--text);font:inherit;cursor:pointer'; a.innerHTML='🛠 Anda admin · <u>buka app admin</u>'; a.onclick=k.onclick; panes.home.prepend(a); } panes.me.appendChild(m);
  m.querySelector('#ptOut').onclick=()=>{ const b=$('#stLo'); if(b) b.click(); };
  // nav bawah
  let n=$('#ptNav'); if(n) n.remove(); n=document.createElement('nav'); n.id='ptNav';
  n.innerHTML=TABS.map(([k,i,l])=>`<button type="button" data-t="${k}" aria-label="${l}"><i>${i}</i>${l}</button>`).join('');
  n.onclick=e=>{ const b=e.target.closest('[data-t]'); if(b) go(b.dataset.t); };
  document.body.appendChild(n); document.body.classList.add('pt-on');
  // lipat borang yang jarang guna
  g.addEventListener('click',e=>{ const h=e.target.closest('.pt-fold>h2'); if(h){ h.parentElement.classList.toggle('open'); } });
  sort(); return true;
}
function sort(){
  if(!panes) return; busy=true;
  const g=$('#gate');
  [...g.children].forEach(c=>{ if(c.classList.contains('card')||c.id==='mgrNav'||c.id==='sdNote') panes[where(c)].appendChild(c); });
  const put=(p,L)=>{ L.forEach((c,i)=>{ if(p.children[i]!==c) p.insertBefore(c,p.children[i]||null); }); };
  // kad yang dimasukkan oleh modul lain ke dalam pane yang salah
  Object.entries(panes).forEach(([k,p])=>[...p.children].forEach(c=>{ if(c.id==='ptSeg') return; const w=where(c); if(w!==k) panes[w].appendChild(c); }));
  ['home','leave','pay','me'].forEach(k=>{ const p=panes[k]; put(p,[...p.children].sort((a,b)=>{ const x=ORD.indexOf(key(a)), y=ORD.indexOf(key(b)); return (x<0?50:x)-(y<0?50:y); })); });
  const ln=$('#sdLoan'); if(ln&&!ln.classList.contains('pt-fold')) ln.classList.add('pt-fold');
  const pc=$('#pIn')&&$('#pIn').closest('.card'); if(pc&&!pc.classList.contains('pt-hero')) pc.classList.add('pt-hero');
  busy=false;
}
const QK=[['leave','📅','Mohon cuti','#0a5430','#fff'],['lp','✎','Lupa punch','#ffc20e','#1d1400'],['slip','💰','Slip gaji','#e6effc'],['loan','💵','Gaji awal','#f1e8fd'],
  ['sop','📘','SOP','#fde8ea'],['prof','👤','Maklumat','#e3f4e9'],['waste','🗑','Wastage','#fff1dc'],['tema','🌙','Tema','#eceff3']];
const qOK=k=>k==='loan'?!!$('#sdLoan'):k==='sop'?!!$('#sdSop'):k==='waste'?!!$('#wasteBoxM'):k==='prof'?!!$('#sdProf'):true;
function quick(k){
  const to=(t,sel,fn)=>{ go(t); setTimeout(()=>{ const el=sel&&$(sel); if(el) el.scrollIntoView({behavior:'smooth',block:'start'}); if(fn) fn(el); },60); };
  if(k==='leave') return to('leave',null,()=>$('#slOpen')?.click());
  if(k==='lp') return window.alfazLupa?window.alfazLupa.open('',''):to('pay');
  if(k==='slip') return to('pay','#sdDocs');
  if(k==='loan') return to('pay','#sdLoan',el=>{ if(el){ el.classList.add('open'); setTimeout(()=>el.querySelector('input')?.focus(),300); } });
  if(k==='sop') return to('me','#sdSop');
  if(k==='prof') return to('me','#sdProf');
  if(k==='waste') return go('work','wasteBoxM');
  if(k==='tema') return to('me','#ptMe .th-row');
}
function plus(){
  let s=$('#ptPlus'); if(!s){ s=document.createElement('div'); s.id='ptPlus'; document.body.appendChild(s);
    s.onclick=e=>{ const b=e.target.closest('[data-q]'); if(b||e.target===s){ s.hidden=true; if(b) quick(b.dataset.q); } }; }
  s.innerHTML=`<div class="in"><div class="grab"></div><b class="pp-h">Tindakan cepat</b>${['leave','lp','loan'].filter(qOK).map(k=>{ const x=QK.find(q=>q[0]===k);
    return `<button type="button" data-q="${k}"><i style="background:${x[3]};color:${x[4]||'inherit'}">${x[1]}</i>${x[2]}</button>`; }).join('')}</div>`;
  s.hidden=false;
}
function quickDraw(){
  const q=$('#ptQuick'); if(!q) return;
  const h='<h2>Pintasan</h2><div class="pq">'+QK.filter(x=>qOK(x[0])).map(([k,i,l,bg,fg])=>`<button type="button" data-q="${k}"><i style="background:${bg};color:${fg||'inherit'}">${i}</i>${l}</button>`).join('')+'</div>';
  if(q.innerHTML!==h) q.innerHTML=h;
}
function tasks(){
  const t=$('#ptTask'); if(!t) return 0; const R=[]; let todo=0;
  const kt=$('#ktBoxM'); if(kt&&kt.innerHTML){ const b=!!kt.querySelector('[data-start]'); if(b) todo++;
    R.push(['work','ktBoxM','💵','Closing cashier',b?'Belum dibuat · selepas urus niaga tamat':'Sudah lengkap',b?'<span class="tag warn">Belum</span>':'<span class="tag ok">✔ Siap</span>']); }
  const cl=$('#closeBoxM'); if(cl){ const S=window.alfazStok, td=typeof today==='function'?today():''; const d=S&&S.ready()&&td?S.has(td):null; if(d===false) todo++;
    R.push(['work','closeBoxM','📦','Stok harian','Kira baki bahan sebelum balik',d==null?'':d?'<span class="tag ok">✔ Siap</span>':'<span class="tag warn">Belum</span>']); }
  const sh=$('#shopBoxM'); if(sh){ const n=+((sh.querySelector('.sh-head h2 .tag')||{}).textContent||0);
    R.push(['work','shopBoxM','🛒','Perlu beli',n?n+' barang perlu dibeli':'Tekan untuk tambah barang',n?`<span class="tag">${n}</span>`:'']); }
  const lb=$('#leaveBoxM'), lp=lb?+(((lb.textContent||'').match(/MENUNGGU KELULUSAN \((\d+)\)/i)||[])[1]||0):0;
  const lo=lp&&lb?lb.querySelectorAll('[data-ok]').length:0;
  if(lo) R.push(['leave','','📅','Cuti staff menunggu',lo+' permohonan perlu diluluskan',`<span class="tag warn">${lo}</span>`]);
  const pb=$('#prBoxM'), po=pb?pb.querySelectorAll('[data-pa]').length:0;
  if(po) R.push(['leave','','✎','Lupa punch staff',po+' permohonan perlu diluluskan',`<span class="tag warn">${po}</span>`]);
  const ob=$('#otBoxM'), oo=ob?ob.querySelectorAll('[data-oa]').length:0;
  if(oo) R.push(['leave','','⏱','OT staff',oo+' permohonan perlu isi jam',`<span class="tag warn">${oo}</span>`]);
  const lb2=$('#lpBan'); if(lb2&&lb2.querySelector('[data-lpo]')){ R.unshift(['home','','⏰','Anda tidak punch keluar','Tekan "Isi masa keluar" di atas','<span class="tag warn">Belum</span>']); }
  const bcn=window.alfazBills?alfazBills.count():0;
  if(bcn) R.push(['bills','','🧾','Belum dibayar',bcn+' bil pembekal','<span class="tag warn">'+bcn+'</span>']);
  window.__ptLv=lo+po+oo;
  const sp=$('#sdSop'); const su=sp?(sp.querySelector('h2 .tag.bad')||{}).textContent||'':'';
  if(su) R.push(['me','','📘','SOP kedai',su+' · baca & tekan "Saya faham"','<span class="tag bad">Baru</span>']);
  const TB={'🧾':'#fde8ea','💵':'#fff1d6','📦':'#e3eefc','🛒':'#fde8ea','📅':'#e3f4e9','✎':'#fff6cc','⏱':'#e3eefc','⏰':'#fde8ea','📘':'#f1e8fd'};
  const short=(sub,tg)=>{ const m=(tg||'').replace(/<[^>]+>/g,'').trim(); return m&&!/^\d+$/.test(m)?m:sub; };
  const html=`<h2>Tugasan hari ini ${todo?`<span class="tag warn">${todo} belum</span>`:R.length?'<span class="tag ok">✔ Beres</span>':''}</h2>`+
    (R.length?'<div class="pt-tiles">'+R.map(([g,s,i,n,sub,tg])=>`<button type="button" class="pt-tile${/warn|bad/.test(tg)?' due':''}" data-go="${g}" data-seg="${s}"><span class="ic" style="background:${TB[i]||'var(--bg)'}">${i}</span><b>${n}</b><small>${E(short(sub,tg))}</small></button>`).join('')+'</div>':'<div class="muted">Tiada tugasan untuk anda hari ini.</div>');
  if(t.innerHTML!==html) t.innerHTML=html;
  quickDraw();
  // banner maklumat belum lengkap (di Utama)
  const pf=$('#sdProf'), miss=pf?(pf.querySelector('h2 .tag.warn')||{}).textContent||'':'';
  let bn=$('#ptBan'); if(miss){ if(!bn){ bn=document.createElement('div'); bn.id='ptBan'; bn.className='pt-ban'; bn.style.cssText='background:var(--warn-soft);color:var(--warn)'; bn.onclick=()=>go('me'); panes.home.appendChild(bn); }
    bn.innerHTML=`👤 <b>Maklumat saya:</b> ${E(miss)} · <u>isi sekarang</u>${$('#sdProf .dg-st,#sdProf [data-dg]')?' 🎁':''}`; } else if(bn) bn.remove();
  return todo;
}
function apply(){
  if(!panes) return;
  TABS.forEach(([k])=>panes[k].hidden=k!==tab);
  document.querySelectorAll('#ptNav [data-t]').forEach(b=>b.classList.toggle('on',b.dataset.t===tab));
  // segmen kerja
  const have=SEG.filter(([id])=>document.getElementById(id));
  if(!have.some(s=>s[0]===seg)) seg=have[0]?have[0][0]:'';
  const todoK=!!($('#ktBoxM [data-start]')), todoS=(()=>{ const S=window.alfazStok; return $('#closeBoxM')&&S&&S.ready()&&typeof today==='function'&&!S.has(today()); })();
  const sg=$('#ptSeg'); if(sg){ sg.hidden=have.length<2;
    sg.innerHTML=have.map(([id,l])=>`<button type="button" data-s="${id}" class="${id===seg?'on':''}">${l}${(id==='ktBoxM'&&todoK)||(id==='closeBoxM'&&todoS)?'<span class="d">!</span>':''}</button>`).join(''); }
  SEG.forEach(([id])=>{ const c=document.getElementById(id); if(c) c.hidden=id!==seg; });
  const km=$('#ktMgr'); if(km) km.hidden=seg!=='ktBoxM';
  const mn=$('#mgrNav'); if(mn&&mn.style.display!=='none') mn.style.display='none';
  if(!have.length&&panes.work.querySelector('#ptSeg')){ let e=$('#ptWorkE'); if(!e){ e=document.createElement('div'); e.id='ptWorkE'; e.className='card muted'; e.textContent='Tiada tugasan kerja untuk akaun anda.'; panes.work.appendChild(e); } } else { const e=$('#ptWorkE'); if(e) e.remove(); }
  const n=tasks(), lv=window.__ptLv||0, bl=$('#ptNav [data-t="leave"]'); if(bl){ let d=bl.querySelector('.d'); if(lv){ if(!d){ d=document.createElement('span'); d.className='d'; bl.appendChild(d); } d.textContent=lv; } else if(d) d.remove(); }
  const b=$('#ptNav [data-t="work"]'); if(b){ let d=b.querySelector('.d'); if(n){ if(!d){ d=document.createElement('span'); d.className='d'; b.appendChild(d); } d.textContent=n; } else if(d) d.remove(); }
}
window.alfazPortal={go:(t,s)=>go(t,s)};
function go(t,s){ tab=t; if(s) seg=s; try{ sessionStorage.setItem('alfaz.ptTab',tab); if(s) sessionStorage.setItem('alfaz.ptSeg',seg); }catch(_){} apply(); window.scrollTo(0,0); }
const later=()=>{ if(busy) return; clearTimeout(tm); tm=setTimeout(()=>{ if(!init()) return; sort(); apply(); if(obs) obs.takeRecords(); },60); };

let obs=null;
window.addEventListener('alfaz:staff',ev=>{
  me=ev.detail||{}; if(!me.empId) return;
  const g=$('#gate'); if(!g) return;
  if(!obs){ obs=new MutationObserver(ms=>{ if(busy) return;
      // abaikan jam berdetik & kandungan yang dilukis oleh fail ini sendiri
      if(ms.every(m=>{ const t=m.target.nodeType===1?m.target:m.target.parentElement; return !t||t.closest('#ptTask,#ptQuick,#ptSeg,#ptBan,#stClock,#stDate,#stStatus,#stGeo'); })) return;
      later(); });
    obs.observe(g,{childList:true,subtree:true}); }
  ['alfaz:stok'].forEach(x=>window.addEventListener(x,later));
  later();
});
// bila log keluar / skrin lain dipaparkan: buang nav bawah
new MutationObserver(()=>{ if(!$('#pIn')&&$('#ptNav')){ $('#ptNav').remove(); document.body.classList.remove('pt-on'); panes=null; } })
  .observe(document.body,{childList:true,subtree:false});
setInterval(()=>{ if(panes&&!$('#pIn')){ const n=$('#ptNav'); if(n) n.remove(); document.body.classList.remove('pt-on'); panes=null; } },2000);
})();
