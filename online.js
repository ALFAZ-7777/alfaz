/* Sistem Gaji — lapisan dalam talian (Firebase Auth + Firestore).
   Dimuat selepas skrip utama index.html. Menggantikan simpanan pelayar dengan
   pangkalan data dalam talian, dan menambah log masuk pemilik / staff. */
(function(){
'use strict';
const cfg=window.FIREBASE_CONFIG;
const hdr=document.querySelector('header'), mainEl=document.querySelector('main');

/* ---------- Gaya ---------- */
const css=document.createElement('style');
css.textContent=`
#gate{max-width:520px;margin:0 auto;padding-block:32px;padding-left:max(16px,env(safe-area-inset-left,0px));padding-right:max(16px,env(safe-area-inset-right,0px))}
#gate h1{font-size:22px;margin:0 0 4px}
#gate .sub{color:var(--muted);margin:0 0 20px}
#gate form{display:grid;gap:12px}
.err{background:var(--bad-soft);color:var(--bad);padding:10px 12px;border-radius:8px;font-size:14px}
.okmsg{background:var(--ok-soft);color:var(--ok);padding:10px 12px;border-radius:8px;font-size:14px}
.clock{font-size:40px;font-weight:700;font-variant-numeric:tabular-nums;line-height:1.1}
.punch{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:16px 0 8px}
.punch button{padding:22px 8px;font-size:17px;font-weight:700;border-radius:12px;white-space:normal;min-width:0}
.punch .in{background:var(--ok);border-color:var(--ok);color:#fff}
.punch .out{background:var(--bad);border-color:var(--bad);color:#fff}
.punch button:disabled{opacity:.35;cursor:not-allowed}
.punch:has(button[hidden]){grid-template-columns:1fr}.punch button[hidden]{display:none}
.sl-split{border-radius:12px;overflow:hidden;border:1px solid var(--line);margin:8px 0 6px}.sl-split div{display:flex;justify-content:space-between;gap:8px;padding:9px 12px;font-size:14px}.sl-split .a{background:var(--ok-soft,#e3f4e9)}.sl-split .u{background:var(--warn-soft)}
.st-tiles{display:grid;gap:8px}.st-tile{background:var(--bg);border-radius:12px;padding:10px}.st-tile small{display:block;color:var(--muted);font-size:12.5px}.st-tile b{font-size:22px}.st-tile span{color:var(--muted);font-size:13px}
.st-bar{height:5px;background:var(--line);border-radius:4px;margin-top:6px;overflow:hidden}.st-bar i{display:block;height:100%;border-radius:4px}
.st-lr{display:grid;grid-template-columns:10px 1fr auto;gap:10px;align-items:center;padding:10px 0;border-top:1px solid var(--line)}.st-lr:first-child{border-top:0;padding-top:2px}
.st-dot{width:10px;height:10px;border-radius:50%}.st-dot.A{background:var(--ok)}.st-dot.P{background:#f59e0b}.st-dot.R{background:var(--bad)}
.st-ls{font-size:13px;color:var(--muted);margin-top:2px}
.st-lt{border-radius:10px;padding:1px 7px;font-size:12px;font-weight:600;background:var(--bg);white-space:nowrap}.st-lt.AL{background:#e8f0fe;color:#1f4fbf}.st-lt.SL{background:#fdecec;color:#b91c1c}.st-lt.RL{background:#f3e8ff;color:#7c3aed}.st-lt.EL{background:#fff4e5;color:#b45309}
.st-mon{display:flex;align-items:center;justify-content:center;gap:6px;font-weight:600;margin-bottom:10px}.st-mon button{border:0;background:none;font-size:22px;color:var(--muted);padding:0 14px;cursor:pointer}.st-mon button:disabled{opacity:.25}
.st-sum{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px}.st-sum div{background:var(--bg);border-radius:12px;padding:8px;text-align:center}.st-sum b{display:block;font-size:20px}.st-sum small{color:var(--muted);font-size:12.5px}
.st-tr{display:grid;grid-template-columns:96px 1fr auto;gap:8px;padding:9px 0;border-top:1px solid var(--line);font-size:14.5px;align-items:center}
.st-sheet:not(.open){display:none}
.st-sheet.open{position:fixed;left:0;right:0;bottom:0;z-index:70;margin:0 auto;max-width:560px;max-height:92vh;overflow:auto;border-radius:20px 20px 0 0;padding-bottom:calc(16px + env(safe-area-inset-bottom,0px))}
#slBack{position:fixed;inset:0;background:#0006;z-index:65}
.st-x{position:absolute;top:10px;right:10px;border:0;background:var(--bg);border-radius:50%;width:34px;height:34px;font-size:16px;color:var(--text);cursor:pointer}
.st-sheet{position:relative}
.st-tp{display:grid;grid-template-columns:1fr 1fr;gap:6px}.st-tp button{border:1px solid var(--line);background:var(--card);border-radius:10px;padding:10px 6px;font:14px inherit;color:var(--text);cursor:pointer}
.st-tp button.on{border-color:var(--ok);background:var(--ok-soft);font-weight:600}.st-tp button:last-child:nth-child(odd){grid-column:1/-1}
.st-calc{font-size:13.5px;background:var(--bg);border-radius:8px;padding:8px 10px}
.sync{font-size:12px;color:var(--muted)}
.banner{background:var(--warn-soft);color:var(--warn);padding:10px 16px;font-size:14px;text-align:center}
/* Tema Alfaz House Dungun: hijau & kuning */
:root{--pri:#0a5430;--pri-soft:#e2f0e7;--brand:#0a5430;--gold:#ffc20e}
@media (prefers-color-scheme: dark){:root:not([data-theme="light"]){--pri:#3dbb72;--pri-soft:#15301f;--brand:#0b3d24}}
:root[data-theme="dark"]{--pri:#3dbb72;--pri-soft:#15301f;--brand:#0b3d24}
header{background:var(--brand);border-bottom:0}
.top h1{color:#fff}
.hdr-logo{height:34px;width:auto;background:#fff;border-radius:8px;padding:3px 6px;flex:none}
.top .btn{background:transparent;color:#fff;border-color:rgba(255,255,255,.45)}
nav button{color:rgba(255,255,255,.75)}
nav button.on{color:#fff;border-bottom:3px solid var(--gold)}
.stat{border-top:3px solid var(--gold)}
.sync{color:rgba(255,255,255,.85)}
.logo-card{background:#fff;border:1px solid var(--line);border-radius:16px;box-shadow:0 1px 3px rgba(0,0,0,.08);padding:16px 20px;width:min(280px,80%);margin:8px auto 24px}
.logo-card img{display:block;width:100%;height:auto}
`;
document.head.appendChild(css);

const hl=document.createElement('img'); hl.src='icons/logo.png'; hl.alt=''; hl.className='hdr-logo';
hl.onerror=()=>hl.remove(); document.getElementById('coName').before(hl);
const LOGO='<div class="logo-card"><img src="icons/logo.png" alt="Alfaz House Dungun" onerror="this.parentNode.remove()"></div>';
const gate=document.createElement('div'); gate.id='gate'; gate.hidden=true;
document.body.insertBefore(gate,hdr);
const bootDone=()=>{ const b=document.getElementById('boot'); if(b) b.remove(); };
setTimeout(bootDone,25000); // jaga-jaga
const show=(html,keepBoot)=>{hdr.hidden=true;mainEl.hidden=true;gate.hidden=false;gate.innerHTML=html;if(!keepBoot)bootDone();};

/* Belum disambung ke Firebase: guna versi pelayar (luar talian) seperti biasa. */
if(!cfg){
  const b=document.createElement('div'); b.className='banner';
  b.textContent='Mod luar talian: data disimpan dalam pelayar ini sahaja. Sistem dalam talian belum disambung (firebase-config.js).';
  document.body.insertBefore(b,hdr);
  return;
}
if(!window.firebase){
  show(`<h1>Tidak dapat disambung</h1><p class="sub">Semak sambungan internet dan muat semula halaman ini.</p><button class="btn pri" onclick="location.reload()">Muat semula</button>`);
  return;
}

/* ---------- Firebase ---------- */
firebase.initializeApp(cfg);
const auth=firebase.auth(), fs=firebase.firestore();
const EMU=!!window.FIREBASE_EMULATOR;
if(EMU){auth.useEmulator('http://127.0.0.1:9099',{disableWarnings:true});fs.useEmulator('127.0.0.1',8080);}
// Sambungan: laju (auto) dahulu; jika pernah tersekat, guna long-polling (lebih serasi iPhone / WhatsApp)
const LP_KEY='sistemGaji.longPoll';
let forceLP=false; try{ forceLP=localStorage.getItem(LP_KEY)==='1'; }catch(e){}
try{ fs.settings(forceLP?{experimentalForceLongPolling:true,merge:true}:{experimentalAutoDetectLongPolling:true,merge:true}); }catch(e){}
// Cache dalam peranti: buka semula terus dari cache, kemudian dikemas kini dari pelayan
const webkit=/iphone|ipad|ipod/i.test(navigator.userAgent)||(/Safari/.test(navigator.userAgent)&&!/Chrome|CriOS|Android|Edg/.test(navigator.userAgent))||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
if((!EMU||window.FIREBASE_CACHE)&&!webkit) fs.enablePersistence({synchronizeTabs:true}).catch(()=>{});
const TS=()=>firebase.firestore.FieldValue.serverTimestamp();
const STAFF_DOMAIN='staff.sistemgaji.app';
const loginEmail=id=>id.includes('@')?id.trim():id.trim().toLowerCase()+'@'+STAFF_DOMAIN;
const SNAP={serverTimestamps:'estimate'};
hdr.hidden=true; mainEl.hidden=true;
document.querySelectorAll('.online-only').forEach(x=>x.hidden=false);

/* Masa Malaysia untuk punch kad (dari masa pelayan) */
const KLF=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kuala_Lumpur',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
function kl(d){const p=Object.fromEntries(KLF.formatToParts(d).map(x=>[x.type,x.value]));return {date:`${p.year}-${p.month}-${p.day}`,time:`${p.hour}:${p.minute}`};}
const klToday=()=>kl(new Date()).date;

/* JSON tetap (kunci disusun) untuk banding perubahan */
function J(v){
  if(Array.isArray(v)) return '['+v.map(J).join(',')+']';
  if(v&&typeof v==='object') return '{'+Object.keys(v).filter(k=>v[k]!==undefined).sort().map(k=>JSON.stringify(k)+':'+J(v[k])).join(',')+'}';
  return JSON.stringify(v===undefined?null:v);
}
const clean=o=>JSON.parse(JSON.stringify(o));

/* Rekod punch → rekod jam biasa */
// Rekod punch yang rehatnya dikira automatik (tiada 'brk' disimpan). Simpanan admin tidak menulis brk untuk rekod ini
// kecuali admin menukar nilai rehat — supaya rehat masih dikira automatik selepas staff punch keluar.
const brkAuto=window.brkAuto=new Set();
function normTime(id,d){
  const oa=+d.otAdd>0?{otAdd:+d.otAdd}:{};
  if(d.fix) oa.fix=d.fix;
  if(!d.punch) return {id,emp:d.emp,date:d.date,type:d.type,in:d.in,out:d.out,brk:d.brk==null?0:d.brk,...oa};
  const i=d.inAt?kl(d.inAt.toDate()):null, o=d.outAt?kl(d.outAt.toDate()):null;
  const date=d.date||(i?i.date:klToday());
  let brk=d.brk; if(brk==null) brkAuto.add(id); else brkAuto.delete(id);
  if(brk==null){ let h=d.inAt&&d.outAt?(d.outAt.toMillis()-d.inAt.toMillis())/36e5:0;
    if(!d.outAt&&d.out&&(d.in||i)){ const m=x=>{ const [a,b]=String(x).split(':').map(Number); return a*60+b; }; h=(m(d.out)-m(d.in||i.time)+1440)%1440/60; }
    brk=h>=5?(+db.settings.punchBrk||0):0; }
  const gIn=d.inGeo?d.inGeo.dist:d.gIn, gOut=d.outGeo?d.outGeo.dist:d.gOut;
  return {id,emp:d.emp,date,type:d.type||dayTypeOf(date),in:d.in||(i?i.time:''),out:d.out||(o?o.time:''),brk,punch:true,gIn,gOut,...oa};
}
/* GPS */
/* Ambil beberapa bacaan GPS (sehingga 12 saat) dan guna yang terbaik: bacaan pertama telefon selalunya kasar */
function bestPos(g){ return new Promise((res,rej)=>{ if(!navigator.geolocation) return rej({code:9});
  let best=null, n=0, done=false, id=null; const t0=Date.now();
  const score=c=>Math.max(0,distM(g.lat,g.lng,c.latitude,c.longitude)-Math.min(c.accuracy,30));
  const fin=()=>{ if(done) return; done=true; if(id!=null) navigator.geolocation.clearWatch(id); clearTimeout(tm); best?res(best):rej({code:3}); };
  const tm=setTimeout(fin,12000);
  setTimeout(()=>{ if(best&&best.accuracy<=20) fin(); },6000); // bacaan tepat tapi masih di luar: tak perlu tunggu penuh
  id=navigator.geolocation.watchPosition(p=>{ const c=p.coords; n++;
    if(!best||score(c)<score(best)) best=c;
    const d=distM(g.lat,g.lng,best.latitude,best.longitude);
    const el=document.getElementById('stGeo'); if(el) el.textContent=`📍 Mendapatkan lokasi… (±${Math.round(c.accuracy)} m)`;
    if(d<=g.radius) return fin();                       // dah dalam kawasan
    if(n>=2&&best.accuracy<=20&&Date.now()-t0>5000) fin(); // bacaan tepat & stabil: memang di luar
  },e=>{ if(best) fin(); else { done=true; clearTimeout(tm); if(id!=null) navigator.geolocation.clearWatch(id); rej(e); } },{enableHighAccuracy:true,timeout:12000,maximumAge:0}); }); }
function getPos(){return new Promise((res,rej)=>{ if(!navigator.geolocation) return rej({code:9});
  navigator.geolocation.getCurrentPosition(p=>res(p.coords),rej,{enableHighAccuracy:true,timeout:20000,maximumAge:0}); });}
function distM(a,b,c,d){const R=6371000,r=x=>x*Math.PI/180,h=Math.sin(r(c-a)/2)**2+Math.cos(r(a))*Math.cos(r(c))*Math.sin(r(d-b)/2)**2;return 2*R*Math.asin(Math.sqrt(h));}
function geoErrMsg(e){
  const ios=/iphone|ipad|ipod/i.test(navigator.userAgent);
  if(e&&e.code===1) return 'Lokasi tidak dibenarkan. '+(ios
    ?'Buka Settings → Privacy & Security → Location Services → hidupkan, kemudian Safari Websites → "While Using". Muat semula dan cuba lagi.'
    :'Tekan ikon 🔒 / ⓘ di sebelah alamat → Permissions / Kebenaran → Location / Lokasi → Allow. Pastikan Lokasi telefon dihidupkan. Muat semula dan cuba lagi.');
  if(e&&e.code===9) return 'Telefon / pelayar ini tidak menyokong lokasi.';
  return 'Tidak dapat lokasi. Pastikan GPS / Lokasi telefon dihidupkan, kemudian cuba lagi.';
}
// punch yang belum keluar: 0 jam
const _wh=workedHours;
workedHours=t=>(!t.in||!t.out)?0:_wh(t);

/* ---------- Bunyi & notifikasi ---------- */
let actx=null;
function audio(){ try{ actx=actx||new (window.AudioContext||window.webkitAudioContext)(); if(actx.state==='suspended') actx.resume(); }catch(e){} return actx; }
// buka kunci bunyi pada sentuhan pertama (syarat pelayar)
['pointerdown','keydown','touchstart'].forEach(ev=>window.addEventListener(ev,()=>audio(),{once:true,passive:true}));
function beep(kind){
  const a=audio(); if(!a) return;
  const N={in:[[660,0],[880,.16]],out:[[880,0],[587,.16]],err:[[220,0],[220,.2]],note:[[784,0],[1046,.14],[1318,.28]]}[kind]||[[700,0]];
  N.forEach(([f,t])=>{ const o=a.createOscillator(), g=a.createGain(); o.type=kind==='err'?'square':'sine'; o.frequency.value=f;
    const t0=a.currentTime+t; g.gain.setValueAtTime(0.0001,t0); g.gain.exponentialRampToValueAtTime(0.35,t0+0.02); g.gain.exponentialRampToValueAtTime(0.0001,t0+0.15);
    o.connect(g).connect(a.destination); o.start(t0); o.stop(t0+0.16); });
  try{ navigator.vibrate&&navigator.vibrate(kind==='err'?[80,60,80,60,80]:kind==='out'?[120,80,120]:[150]); }catch(e){}
}
// gelembung notifikasi dalam app (atas skrin)
const toastBox=document.createElement('div');
toastBox.style.cssText='position:fixed;left:50%;transform:translateX(-50%);top:calc(10px + env(safe-area-inset-top,0px));z-index:60;display:grid;gap:8px;width:min(420px,calc(100% - 24px));pointer-events:none';
document.body.appendChild(toastBox);
function notice(title,sub,color){
  const t=document.createElement('div');
  t.style.cssText=`pointer-events:auto;background:var(--card);color:var(--text);border:1px solid var(--line);border-left:5px solid ${color};border-radius:12px;padding:10px 14px;box-shadow:0 6px 20px rgba(0,0,0,.18);font-size:15px;cursor:pointer`;
  t.innerHTML=`<b>${esc(title)}</b>${sub?`<div style="font-size:13px;color:var(--muted)">${esc(sub)}</div>`:''}`;
  t.onclick=()=>t.remove(); toastBox.prepend(t); setTimeout(()=>t.remove(),8000);
}
async function sysNotify(title,body){
  if(!('Notification' in window)||Notification.permission!=='granted') return;
  const opt={body,icon:'icons/icon-192.png',badge:'icons/icon-192.png',tag:'punch-'+Date.now()};
  try{ const r=navigator.serviceWorker&&await navigator.serviceWorker.getRegistration(); if(r){ await r.showNotification(title,opt); return; } }catch(e){}
  try{ new Notification(title,opt); }catch(e){}
}

let role=null;
const errBox=e=>`<div class="err">${esc(msg(e))}</div>`;
function msg(e){
  const c=e&&e.code||'';
  if(c.includes('invalid-credential')||c.includes('wrong-password')||c.includes('user-not-found')||c.includes('invalid-login')) return 'ID atau PIN / kata laluan salah.';
  if(c.includes('too-many-requests')) return 'Terlalu banyak cubaan. Tunggu sebentar dan cuba lagi.';
  if(c.includes('email-already-in-use')) return 'ID ini sudah digunakan. Pilih ID lain.';
  if(c.includes('weak-password')) return 'Kata laluan / PIN terlalu pendek (sekurang-kurangnya 6 aksara).';
  if(c.includes('invalid-email')) return 'ID atau emel tidak sah.';
  if(c.includes('permission-denied')) return 'Tiada kebenaran. Semak peraturan Firestore (firestore.rules) sudah ditampal.';
  if(c.includes('network')||c.includes('unavailable')) return 'Tiada sambungan internet. Cuba lagi.';
  return (e&&e.message)||String(e);
}

/* ---------- Log masuk ---------- */
async function showLogin(note){
  let hasOwner=true;
  try{ hasOwner=(await fs.doc('config/owner').get()).exists; }catch(e){}
  show(`${LOGO}<h1 id="lgTitle"></h1><p class="sub">Log masuk untuk teruskan</p>
  ${note?`<div class="okmsg" style="margin-bottom:12px">${esc(note)}</div>`:''}
  <form id="lgForm">
    <div><label for="lgId">ID staff atau emel pemilik</label><input id="lgId" autocomplete="username" required autocapitalize="none"></div>
    <div><label for="lgPw">PIN / kata laluan</label><input id="lgPw" type="password" autocomplete="current-password" required></div>
    <div id="lgErr"></div>
    <button class="btn pri">Log masuk</button>
  </form>
  ${hasOwner?`<p style="text-align:center;margin-top:20px"><a href="#" id="regLink">Staff baru? Daftar akaun</a></p>
  <div class="card" id="regCard" hidden style="margin-top:12px"><h2>Daftar akaun staff</h2>
    <form id="regForm">
      <div><label for="rgName">Nama penuh</label><input id="rgName" required maxlength="60" autocomplete="name"></div>
      <div><label for="rgPhone">No. telefon</label><input id="rgPhone" required maxlength="20" inputmode="tel" autocomplete="tel"></div>
      <div><label for="rgId">ID log masuk (huruf kecil &amp; nombor, 3–20)</label><input id="rgId" required autocapitalize="none" autocomplete="off"></div>
      <div><label for="rgPin">PIN (6 digit)</label><input id="rgPin" type="password" inputmode="numeric" maxlength="6" required autocomplete="new-password"></div>
      <div><label for="rgPin2">Ulang PIN</label><input id="rgPin2" type="password" inputmode="numeric" maxlength="6" required autocomplete="new-password"></div>
      <div id="rgErr"></div>
      <button class="btn pri">Daftar</button>
    </form></div>`:''}
  ${hasOwner?'':`<div class="card" style="margin-top:24px"><h2>Kali pertama? Cipta akaun pemilik</h2>
    <p class="muted" style="margin-top:0">Akaun pertama yang dicipta menjadi pemilik sistem ini (akses penuh). Buat sekarang supaya tiada orang lain menuntutnya.</p>
    <form id="ownForm"><div><label for="owEm">Emel</label><input id="owEm" type="email" required autocomplete="username"></div>
    <div><label for="owPw">Kata laluan (sekurang-kurangnya 8 aksara)</label><input id="owPw" type="password" minlength="8" required autocomplete="new-password"></div>
    <div id="owErr"></div><button class="btn">Cipta akaun pemilik</button></form></div>`}`);
  $('#lgTitle').textContent='Alfaz Sistem';
  const rl=$('#regLink');
  if(rl){
    rl.onclick=ev=>{ev.preventDefault(); $('#regCard').hidden=false; rl.parentNode.hidden=true; $('#rgName').focus();};
    $('#regForm').onsubmit=async ev=>{
      ev.preventDefault(); const b=ev.target.querySelector('button'), er=$('#rgErr'); er.innerHTML='';
      const name=$('#rgName').value.trim().replace(/\s+/g,' '), phone=$('#rgPhone').value.trim(), login=$('#rgId').value.trim().toLowerCase(), pin=$('#rgPin').value.trim();
      const bad=t=>er.innerHTML=`<div class="err">${esc(t)}</div>`;
      if(name.length<2) return bad('Masukkan nama penuh.');
      if(!/^[0-9+\-\s]{7,20}$/.test(phone)) return bad('No. telefon tidak sah.');
      if(!/^[a-z0-9]{3,20}$/.test(login)) return bad('ID mesti 3–20 huruf kecil atau nombor, tanpa jarak.');
      if(!/^\d{6}$/.test(pin)) return bad('PIN mesti 6 digit nombor.');
      if(pin!==$('#rgPin2').value.trim()) return bad('PIN dan Ulang PIN tidak sama.');
      b.disabled=true; registering=true;
      try{
        const cr=await auth.createUserWithEmailAndPassword(loginEmail(login),pin);
        try{ await fs.doc('requests/'+cr.user.uid).set({name,phone,login,pin,at:TS()}); }
        catch(e){ await cr.user.delete().catch(()=>{}); throw e; }   // jangan tinggalkan ID tanpa permohonan
        registering=false; role='staff'; startStaff(cr.user);
      }catch(e){ registering=false; b.disabled=false; bad(msg(e)); if(auth.currentUser) auth.signOut(); }
    };
  }
  $('#lgForm').onsubmit=async ev=>{
    ev.preventDefault(); const b=ev.target.querySelector('button'); b.disabled=true; $('#lgErr').innerHTML='';
    try{ await auth.signInWithEmailAndPassword(loginEmail($('#lgId').value),$('#lgPw').value); }
    catch(e){ $('#lgErr').innerHTML=errBox(e); b.disabled=false; }
  };
  const of=$('#ownForm');
  if(of) of.onsubmit=async ev=>{
    ev.preventDefault(); const b=of.querySelector('button'); b.disabled=true; $('#owErr').innerHTML='';
    try{
      const cr=await auth.createUserWithEmailAndPassword($('#owEm').value.trim(),$('#owPw').value);
      await fs.doc('config/owner').set({uid:cr.user.uid});
      location.reload();
    }catch(e){ $('#owErr').innerHTML=errBox(e); b.disabled=false; }
  };
}

/* Jika tersekat semasa memuatkan: tunjuk sebab & jalan keluar */
let loadTimer=null, lastErr='';
const loadFail=why=>{
  clearTimeout(loadTimer);
  show(`<h1>Tidak dapat memuatkan</h1><p class="sub">${esc(why)}</p>
  <div class="row"><button class="btn pri" onclick="location.reload()">Muat semula</button><button class="btn" id="loF">Log keluar</button></div>
  <p class="note">Jika berulang: cuba Wi-Fi / data lain, atau buka dalam Chrome / Safari (bukan dari dalam WhatsApp). Hantar gambar skrin ini kepada pentadbir.</p>`);
  $('#loF').onclick=()=>auth.signOut().then(()=>location.reload());
};
const loading=()=>{
  show('<p class="sub">Memuatkan…</p>',true);
  clearTimeout(loadTimer);
  // 8 saat tanpa jawapan: cuba semula dengan sambungan long-polling (sekali)
  loadTimer=setTimeout(()=>{
    if(!forceLP){ try{ localStorage.setItem(LP_KEY,'1'); location.reload(); return; }catch(e){} }
    loadTimer=setTimeout(()=>loadFail('Tiada jawapan dari pelayan.'+(lastErr?' Ralat: '+lastErr:'')),12000);
  },8000);
};
const loaded=()=>{ clearTimeout(loadTimer); loadTimer=null; }; // selepas siap dimuat: ralat kecil tidak lagi menutup app
window.addEventListener('error',e=>{ lastErr=e.message||String(e); if(loadTimer) loadFail('Ralat: '+lastErr); });
window.addEventListener('unhandledrejection',e=>{ lastErr=msg(e.reason); if(loadTimer) loadFail('Ralat: '+lastErr); });

let registering=false, isMainOwner=false, ADM=new Set();
const setMode=m=>{ try{ sessionStorage.setItem('alfaz.mode',m); }catch(_){} location.reload(); };
window.alfazMode=setMode;
auth.onAuthStateChanged(async user=>{
  if(registering) return;
  if(!user){ role=null; loaded(); return showLogin(); }
  loading();
  try{
    const o=await fs.doc('config/owner').get();
    if(o.exists&&o.data().uid===user.uid){ role='owner'; isMainOwner=true; startOwner(user); return; }
    let adm=false; try{ adm=(await fs.doc('admins/'+user.uid).get()).exists; }catch(_){}
    window.alfazAdmin=adm;
    let mode=''; try{ mode=sessionStorage.getItem('alfaz.mode')||''; }catch(_){}
    if(adm&&mode!=='staff'){ role='owner'; startOwner(user); }
    else { role='staff'; startStaff(user); }
  }catch(e){ loadFail(msg(e)); }
});
const logout=()=>auth.signOut().then(()=>location.reload());
window.appLogout=logout;

/* =====================================================================
   PEMILIK: sistem penuh, data disegerakkan dengan Firestore
   ===================================================================== */
let ready=false, got={}, lastState=null, lastPub=null, lastMgr=null;
const lastT=new Map(), lastL=new Map(), lastStaff=new Map(), rawT=new Map(), rawL=new Map();
let syncEl;
const stateObj=()=>({settings:db.settings,employees:db.employees,holidays:db.holidays,adj:db.adj,paid:db.paid});
const pubObj=()=>({company:db.settings.company||'',alCap:+db.settings.alCap||0,restDay:+db.settings.restDay,holidays:db.holidays,punchBrk:+db.settings.punchBrk||0,
  geo:{on:!!db.settings.geoOn&&db.settings.geoLat!=null,lat:db.settings.geoLat,lng:db.settings.geoLng,radius:+db.settings.geoRadius||50,mode:db.settings.geoMode||'block'}});
// Untuk manager urus cuti: nama & hak cuti sahaja (tiada gaji)
const mgrObj=()=>({emps:Object.fromEntries(db.employees.map(e=>[e.id,{name:e.name,al:+e.al||0,sl:+e.sl||0,alFrom:e.alFrom||'',rl:+e.rl||0}]))});
function staffDocs(){
  const m=new Map();
  db.employees.filter(e=>e.uid&&e.access!==false).forEach(e=>m.set(e.uid,{empId:e.id,name:e.name,login:e.login||'',al:+e.al||0,sl:+e.sl||0,rl:+e.rl||0,hours:+e.hours||8,alFrom:e.alFrom||'',manager:e.role==='manager',shop:e.role==='manager'||e.shopAcc!=='0',close:e.role==='manager'||e.closeAcc!=='0',kt:ktLvl(e),dgGift:db.settings.dgGift||'',dg:e.dg&&e.dg.given?'given':e.dg&&e.dg.ok?'ok':''}));
  return m;
}
window.allowOpenTime=true; // admin boleh simpan rekod tanpa masa keluar (staff punch keluar kemudian)
function setSync(t,bad){ if(syncEl){syncEl.textContent=t;syncEl.style.color=bad?'var(--bad)':'';} }

// Ganti simpanan pelayar: hantar hanya perubahan ke Firestore
save=function(){
  if(role!=='owner'||!ready) return;
  const ops=[];
  const st=J(stateObj()); if(st!==lastState){ lastState=st; const v=clean(stateObj()); ops.push(b=>b.set(fs.doc('state/main'),v)); }
  const syncCol=(col,list,last,merge)=>{
    const cur=new Map(list.map(r=>[r.id,r]));
    cur.forEach((r,id)=>{const j=J(r); if(last.get(id)!==j){ last.set(id,j); const v=clean(r);
      if(col==='times'&&v.open){ delete v.open; v.punch=true; v.inAt=firebase.firestore.Timestamp.fromDate(new Date(v.date+'T'+v.in+':00+08:00')); v.outAt=null; }
      if(col==='times'&&brkAuto.has(id)) delete v.brk;
      if(col==='times'&&v.otAdd==null) v.otAdd=firebase.firestore.FieldValue.delete(); ops.push(b=>merge?b.set(fs.doc(col+'/'+id),v,{merge:true}):b.set(fs.doc(col+'/'+id),v)); }});
    [...last.keys()].forEach(id=>{ if(!cur.has(id)){ last.delete(id); ops.push(b=>b.delete(fs.doc(col+'/'+id))); if(col==='leaves') ops.push(b=>b.delete(fs.doc('mc/'+id))); }});
  };
  syncCol('times',db.times,lastT,true);
  syncCol('leaves',db.leaves,lastL,false);
  const sd=staffDocs();
  sd.forEach((v,uid)=>{const j=J(v); if(lastStaff.get(uid)!==j){ lastStaff.set(uid,j); ops.push(b=>b.set(fs.doc('staff/'+uid),v)); }});
  [...lastStaff.keys()].forEach(uid=>{ if(!sd.has(uid)){ lastStaff.delete(uid); ops.push(b=>b.delete(fs.doc('staff/'+uid))); }});
  const pj=J(pubObj()); if(pj!==lastPub){ lastPub=pj; const v=clean(pubObj()); ops.push(b=>b.set(fs.doc('pub/cal'),v)); }
  const mj=J(mgrObj()); if(mj!==lastMgr){ lastMgr=mj; const v=clean(mgrObj()); ops.push(b=>b.set(fs.doc('mgr/staff'),v)); }
  if(!ops.length) return;
  setSync('Menyimpan…');
  const chunks=[]; for(let i=0;i<ops.length;i+=400) chunks.push(ops.slice(i,i+400));
  Promise.all(chunks.map(c=>{const b=fs.batch(); c.forEach(f=>f(b)); return b.commit();}))
    .then(()=>setSync('✔ Disimpan dalam talian'))
    .catch(e=>{ setSync('⚠ Gagal simpan: '+msg(e),true); alert('Gagal simpan ke pangkalan data: '+msg(e)); });
};

// Kekalkan objek pekerja yang sama (ikut id) bila data baru sampai dari pelayan, supaya kod yang
// sedang menunggu (cth. cipta akaun) tidak mengubah objek lama yang sudah dibuang dari db.employees.
function keepRefs(cur,next){
  const old=new Map((cur||[]).map(e=>[e.id,e]));
  return next.map(n=>{ const o=old.get(n.id); if(!o||o===n) return n;
    Object.keys(o).forEach(k=>{ if(!(k in n)) delete o[k]; }); return Object.assign(o,n); });
}
function liveRender(){
  if(!ready) return;
  const a=document.activeElement;
  if(a&&a.closest&&(a.closest('#setForm')||a.closest('#empForm')||a.closest('#geoForm'))){ fillEmpSelects(); renderDash(); renderCal(); renderTime(); renderLeave(); renderPay(); renderAcc(); }
  else render();
}
function rebuildTimes(){
  db.times=[...rawT].map(([id,d])=>normTime(id,d));
  lastT.clear(); db.times.forEach(t=>lastT.set(t.id,J(t)));
}
function punchAlert(k,id,d){
  const e=emp(d.emp), n=normTime(id,d), name=e?e.name:'Staff';
  const g=k==='in'?n.gIn:n.gOut, dist=g!=null?' · 📍 '+fmtDist(g):'';
  const title=`${k==='in'?'🟢':'🔴'} ${name} punch ${k==='in'?'MASUK':'KELUAR'} ${k==='in'?n.in:n.out}`;
  const sub=(k==='out'&&n.in&&n.out?'Kerja '+n.in+'–'+n.out:'')+dist;
  notice(title,sub.replace(/^ · /,''),k==='in'?'var(--ok)':'var(--bad)'); beep('note');
  sysNotify(title,sub.replace(/^ · /,'')||'Alfaz Sistem');
}
/* Kad: hidupkan notifikasi telefon (perlu ditekan oleh admin) */
function notifCard(){
  if(!('Notification' in window)||Notification.permission!=='default') return;
  try{ if(localStorage.getItem('alfaz.notifAsk')==='no') return; }catch(e){}
  const c=document.createElement('div'); c.className='card'; c.id='notifCard';
  c.innerHTML=`<div class="row" style="justify-content:space-between"><div style="flex:1;min-width:200px"><b>🔔 Notifikasi punch kad</b><div class="muted" style="font-size:14px">Dapatkan notifikasi & bunyi bila staff punch masuk / keluar.</div></div>
    <div class="row"><button class="btn pri" id="nOn">Hidupkan</button><button class="btn" id="nNo">Nanti</button></div></div>`;
  $('#t-dash').prepend(c);
  $('#nOn').onclick=async()=>{ audio(); const r=await Notification.requestPermission().catch(()=>'denied'); c.remove(); if(r==='granted'){ notice('🔔 Notifikasi dihidupkan','Anda akan dimaklumkan bila staff punch.','var(--pri)'); beep('note'); } };
  $('#nNo').onclick=()=>{ c.remove(); try{ localStorage.setItem('alfaz.notifAsk','no'); }catch(e){} };
}
/* Pulihkan akaun staff yang tercabut dari rekod pekerja (cth. selepas Edit pekerja versi lama) */
let staffRaw=new Map();
function relink(){
  let n=0;
  staffRaw.forEach((d,uid)=>{
    if(db.employees.some(e=>e.uid===uid)) return;
    const e=db.employees.find(x=>x.id===d.empId&&!x.uid); if(!e) return;
    Object.assign(e,{uid,login:e.login||d.login||'',access:true}); n++;
  });
  return n;
}
function gotAll(k){
  got[k]=true;
  if(ready||!(got.s&&got.t&&got.l&&got.f)) return;
  ready=true; loaded(); hdr.hidden=false; mainEl.hidden=false; gate.hidden=true; bootDone();
  relink(); render(); save(); notifCard();
  window.dispatchEvent(new CustomEvent('alfaz:owner'));
}
function startOwner(user){
  db=structuredClone(DEFAULT);
  // butang log keluar + status
  const top=document.querySelector('.top');
  syncEl=document.createElement('span'); syncEl.className='sync'; syncEl.textContent='✔ Dalam talian';
  const lo=document.createElement('button'); lo.className='btn sm'; lo.textContent='Log keluar'; lo.onclick=logout;
  top.append(syncEl,lo);
  if(!isMainOwner){ const ps=document.createElement('button'); ps.className='btn sm'; ps.id='toPortal'; ps.textContent='Portal staff'; ps.onclick=()=>setMode('staff'); top.insertBefore(ps,lo); }
  fs.collection('admins').onSnapshot(q=>{ ADM=new Set(q.docs.map(d=>d.id)); try{ renderEmp(); }catch(_){ renderAcc(); } },()=>{});
  window.alfazAdm={has:u=>ADM.has(u),main:()=>isMainOwner};
  document.querySelector('#t-set .card:last-child p.muted').textContent='Data disimpan dalam talian dan sama di semua peranti. "Simpan Backup" masih boleh digunakan untuk salinan tambahan, atau untuk memindahkan data dari versi lama.';
  const fail=e=>{ setSync('⚠ '+msg(e),true); if(!ready) loadFail(msg(e)); };
  fs.doc('state/main').onSnapshot(s=>{
    const d=s.data();
    if(d){ db.settings={...DEFAULT.settings,...d.settings}; db.employees=keepRefs(db.employees,d.employees||[]); db.holidays=d.holidays||[]; db.adj=d.adj||{}; db.paid=d.paid||{}; lastState=J(stateObj()); }
    else lastState=null;
    rebuildTimes(); gotAll('s'); liveRender();
  },fail);
  fs.collection('times').onSnapshot(s=>{
    const fresh=[];
    s.docChanges().forEach(c=>{
      const d=c.doc.data(SNAP), prev=rawT.get(c.doc.id);
      if(ready&&!c.doc.metadata.hasPendingWrites&&d.punch){
        if(c.type==='added'&&!d.outAt&&d.inAt&&Date.now()-d.inAt.toMillis()<15*60e3) fresh.push(['in',c.doc.id,d]);
        else if(c.type==='modified'&&d.outAt&&prev&&!prev.outAt) fresh.push(['out',c.doc.id,d]);
      }
      if(c.type==='removed') rawT.delete(c.doc.id); else rawT.set(c.doc.id,d);
    });
    fresh.forEach(([k,id,d])=>punchAlert(k,id,d));
    rebuildTimes(); gotAll('t'); liveRender();
  },fail);
  fs.collection('leaves').onSnapshot(s=>{
    s.docChanges().forEach(c=>{ if(c.type==='removed') rawL.delete(c.doc.id); else rawL.set(c.doc.id,{...c.doc.data(),id:c.doc.id}); });
    db.leaves=[...rawL.values()]; lastL.clear(); db.leaves.forEach(l=>lastL.set(l.id,J(l)));
    gotAll('l'); liveRender();
  },fail);
  fs.collection('staff').onSnapshot(s=>{
    lastStaff.clear(); staffRaw=new Map(s.docs.map(d=>[d.id,d.data()])); s.docs.forEach(d=>lastStaff.set(d.id,J(d.data())));
    if(ready&&relink()){ save(); render(); } gotAll('f');
  },fail);
  fs.collection('requests').onSnapshot(s=>{
    reqs=s.docs.map(d=>({uid:d.id,...d.data(SNAP)})).sort((a,b)=>(a.at?.toMillis()||0)-(b.at?.toMillis()||0)); reqErr=''; renderReq();
  },e=>{ reqErr=msg(e); renderReq(); });
}
let reqs=[], reqErr='';

/* ---------- Akaun staff (tab Pekerja) ---------- */
const reqCard=document.createElement('div'); reqCard.className='card'; reqCard.hidden=true;
reqCard.innerHTML=`<h2>Permohonan akaun staff <span class="tag warn" id="reqCount"></span></h2><div id="reqList"></div>`;
function renderReq(){
  const el=$('#reqList'); if(!el) return;
  reqCard.hidden=!reqs.length&&!reqErr; $('#reqCount').textContent=reqs.length||'';
  if(reqErr){ el.innerHTML=`<div class="err">Tidak dapat membaca permohonan: ${esc(reqErr)} Kemas kini peraturan Firebase (firestore.rules).</div>`; return; }
  const free=db.employees.filter(e=>!e.uid||e.access===false);
  el.innerHTML=reqs.map(r=>{
    const guess=free.find(e=>e.name.toLowerCase()===String(r.name).toLowerCase());
    return `<div style="border-top:1px solid var(--line);padding:12px 0">
      <div><b>${esc(r.name)}</b> · ${esc(r.phone)} · ID: <b>${esc(r.login)}</b> · PIN: <b>${esc(r.pin)}</b> <span class="muted">· ${r.at?ddmm(kl(r.at.toDate()).date)+' '+kl(r.at.toDate()).time:''}</span></div>
      <div class="row" style="margin-top:8px"><label style="margin:0">Sambung ke</label>
        <select id="rq_${r.uid}" style="width:auto"><option value="__new">+ Cipta pekerja baru: ${esc(r.name)}</option>${free.map(e=>`<option value="${e.id}"${guess&&guess.id===e.id?' selected':''}>${esc(e.name)} (sedia ada)</option>`).join('')}</select>
        <button class="btn sm ok" onclick="reqApprove('${r.uid}')">Luluskan</button><button class="btn sm bad" onclick="reqReject('${r.uid}')">Tolak</button></div></div>`;}).join('');
}
window.reqApprove=async rid=>{
  const r=reqs.find(x=>x.uid===rid); if(!r) return; const sel=$('#rq_'+rid).value;
  if(db.employees.some(e=>e.login===r.login&&e.uid!==rid)) return alert('ID "'+r.login+'" sudah digunakan oleh pekerja lain.');
  let e;
  if(sel==='__new'){ e={id:uid(),name:r.name,ic:'',pos:'',payType:'hourly',rate:0,basic:0,hours:8,allow:0,al:8,sl:14,bank:'',freq:'half',statutory:'1'}; db.employees.push(e); }
  else e=emp(sel);
  if(!confirm(`Luluskan ${r.name} (ID: ${r.login}) dan sambungkan kepada pekerja "${e.name}"?`)){ if(sel==='__new') db.employees.pop(); return; }
  Object.assign(e,{uid:r.uid,login:r.login,pin:r.pin,phone:r.phone,access:true});
  save(); render();
  try{ await fs.doc('requests/'+rid).delete(); }catch(err){ alert('Diluluskan, tetapi permohonan tidak dapat dibuang: '+msg(err)); }
  if(sel==='__new') alert(`${r.name} diluluskan sebagai pekerja baru.\n\nSila lengkapkan kadar gaji / jawatan di tab Pekerja (Edit).`);
};
window.reqReject=async rid=>{
  const r=reqs.find(x=>x.uid===rid); if(!r||!confirm(`Tolak permohonan ${r.name} (ID: ${r.login})?`)) return;
  try{ await fs.doc('requests/'+rid).delete(); }catch(err){ alert(msg(err)); }
};
const accCard=document.createElement('div'); accCard.className='card';
accCard.innerHTML=`<h2>Akaun staff (punch kad &amp; mohon cuti)</h2>
<p class="muted" style="margin-top:0">Staff log masuk di pautan yang sama dengan ID + PIN 6 digit. Mereka hanya nampak punch kad, cuti dan jam masuk / keluar sendiri — bukan jumlah jam, OT atau gaji.</p>
<div class="tbl" id="accList"></div>`;
document.querySelector('#t-emp .card').after(accCard); document.querySelector('#t-emp .card').after(reqCard);
function renderAcc(){
  const el=$('#accList'); if(!el) return;
  el.innerHTML=db.employees.length?`<table><thead><tr><th>Pekerja</th><th>ID log masuk</th><th>PIN</th><th>Status</th><th>Admin</th><th></th></tr></thead><tbody>${db.employees.map(e=>{
    const on=e.uid&&e.access!==false;
    return `<tr><td><b>${esc(e.name)}</b>${e.phone?`<div class="muted" style="font-size:12px">${esc(e.phone)}</div>`:''}</td><td>${e.login?esc(e.login):'–'}</td><td>${e.uid?esc(e.pin||''):'–'}</td>
    <td>${!e.uid?'<span class="tag pri">Tiada akaun</span>':on?'<span class="tag ok">Aktif</span>':'<span class="tag bad">Akses dibuang</span>'}</td>
    <td>${on?(ADM.has(e.uid)?`<span class="tag ok">✔ Admin</span>${isMainOwner?` <button class="btn sm" onclick="accAdmin('${e.id}',false)">Buang</button>`:''}`:isMainOwner?`<button class="btn sm" onclick="accAdmin('${e.id}',true)">Jadikan admin</button>`:'–'):'–'}</td>
    <td>${!e.uid?`<button class="btn sm pri" onclick="accCreate('${e.id}')">Cipta akaun</button>`:
      on?`<button class="btn sm" onclick="accPin('${e.id}')">Tukar PIN</button> <button class="btn sm bad" onclick="accRevoke('${e.id}')">Buang akses</button>`:
      `<button class="btn sm ok" onclick="accRestore('${e.id}')">Beri akses semula</button>`}</td></tr>`;}).join('')}</tbody></table>`
    :'<div class="empty">Tambah pekerja dahulu.</div>';
}
const _renderEmp=renderEmp; renderEmp=function(){ _renderEmp(); renderAcc(); renderReq(); };

const geoCard=document.createElement('div'); geoCard.className='card';
geoCard.innerHTML=`<h2>Lokasi kedai (punch kad GPS)</h2>
<form class="form" id="geoForm">
  <div><label for="geoOn">Semakan lokasi</label><select id="geoOn"><option value="1">Hidup</option><option value="0">Mati</option></select></div>
  <div><label for="geoLat">Latitud</label><input id="geoLat" type="number" step="any" inputmode="decimal"></div>
  <div><label for="geoLng">Longitud</label><input id="geoLng" type="number" step="any" inputmode="decimal"></div>
  <div><label for="geoRadius">Jarak dibenarkan (meter)</label><input id="geoRadius" type="number" min="10" step="5"></div>
  <div><label for="geoMode">Jika di luar kawasan</label><select id="geoMode"><option value="block">Tak boleh punch</option><option value="flag">Boleh punch, tapi ditanda &#9888;</option></select></div>
  <div class="row" style="grid-column:1/-1"><button type="button" class="btn" id="geoHere">&#128205; Guna lokasi saya sekarang</button><button class="btn pri">Simpan lokasi</button><span id="geoMap"></span></div>
</form>
<div id="geoMsg" style="margin-top:10px"></div>
<p class="note">Tekan "Guna lokasi saya sekarang" semasa berada di dalam kedai. GPS dalam bangunan biasanya tepat ±20–100 m; jika staff kerap gagal punch, besarkan jarak dibenarkan. App "Fake GPS" boleh menipu lokasi — semakan ini menghalang kebanyakan penipuan biasa, bukan 100%.</p>`;
document.querySelector('#t-set .card').after(geoCard);
function renderGeo(){
  const a=document.activeElement; if(a&&a.closest&&a.closest('#geoForm')) return;
  const st=db.settings;
  $('#geoOn').value=st.geoOn?'1':'0'; $('#geoLat').value=st.geoLat??''; $('#geoLng').value=st.geoLng??'';
  $('#geoRadius').value=st.geoRadius||50; $('#geoMode').value=st.geoMode||'block';
  $('#geoMap').innerHTML=st.geoLat!=null?`<a href="https://www.google.com/maps?q=${+st.geoLat},${+st.geoLng}" target="_blank" rel="noopener">Lihat di peta</a>`:'';
}
const _renderSet=renderSet; renderSet=function(){ _renderSet(); renderGeo(); };
$('#geoHere').onclick=async()=>{
  const m=$('#geoMsg'); m.innerHTML='<div class="muted">&#128205; Mendapatkan lokasi…</div>';
  try{ const c=await getPos(); $('#geoLat').value=c.latitude.toFixed(6); $('#geoLng').value=c.longitude.toFixed(6); $('#geoOn').value='1';
    m.innerHTML=`<div class="okmsg">Lokasi diambil (ketepatan ±${Math.round(c.accuracy)} m). Tekan <b>Simpan lokasi</b>.</div>`; }
  catch(e){ m.innerHTML=`<div class="err">${esc(geoErrMsg(e))}</div>`; }
};
$('#geoForm').onsubmit=ev=>{
  ev.preventDefault(); const m=$('#geoMsg');
  const on=$('#geoOn').value==='1', lat=$('#geoLat').value, lng=$('#geoLng').value, rad=+$('#geoRadius').value||50;
  if(on&&(lat===''||lng===''||Math.abs(+lat)>90||Math.abs(+lng)>180)){ m.innerHTML='<div class="err">Masukkan lokasi kedai dahulu (tekan "Guna lokasi saya sekarang").</div>'; return; }
  Object.assign(db.settings,{geoOn:on,geoLat:lat===''?null:+lat,geoLng:lng===''?null:+lng,geoRadius:Math.max(10,rad),geoMode:$('#geoMode').value});
  save(); document.activeElement&&document.activeElement.blur&&document.activeElement.blur(); render();
  m.innerHTML=`<div class="okmsg">Disimpan. ${on?`Staff hanya boleh punch dalam ${db.settings.geoRadius} m dari lokasi ini${db.settings.geoMode==='flag'?' (di luar kawasan: dibenarkan tapi ditanda ⚠)':''}.`:'Semakan lokasi dimatikan.'}</div>`;
};
let secApp;
function secAuth(){
  if(!secApp){ secApp=firebase.initializeApp(cfg,'sec'); const a=secApp.auth(); if(EMU) a.useEmulator('http://127.0.0.1:9099',{disableWarnings:true}); }
  const a=secApp.auth(); return a.setPersistence(firebase.auth.Auth.Persistence.NONE).then(()=>a);
}
const pinOk=p=>/^\d{6}$/.test(p);
function accDialog(title,body,onOk){
  $('#dlgBody').innerHTML=`<h2 style="margin-top:0">${title}</h2><form id="accForm" style="display:grid;gap:12px">${body}<div id="accErr"></div>
  <div class="row"><button class="btn pri">Simpan</button><button type="button" class="btn" onclick="dlg.close()">Batal</button></div></form>`;
  dlg.showModal();
  $('#accForm').onsubmit=async ev=>{
    ev.preventDefault(); const b=ev.target.querySelector('.pri'); b.disabled=true; $('#accErr').innerHTML='';
    try{ await onOk(); dlg.close(); }catch(e){ $('#accErr').innerHTML=errBox(e); b.disabled=false; }
  };
}
window.accCreate=id=>{
  const e=emp(id), sug=(e.name.toLowerCase().split(/\s+/)[0]||'staff').replace(/[^a-z0-9]/g,'');
  accDialog(`Cipta akaun – ${esc(e.name)}`,`<div><label for="acId">ID log masuk (huruf kecil &amp; nombor)</label><input id="acId" value="${esc(sug)}" required pattern="[a-z0-9]{3,20}" autocapitalize="none"></div>
    <div><label for="acPin">PIN (6 digit)</label><input id="acPin" inputmode="numeric" required pattern="\\d{6}" maxlength="6"></div>
    <p class="muted" style="margin:0;font-size:13px">Staff sudah ada akaun? Masukkan ID &amp; PIN asalnya untuk sambung semula.</p>`,async()=>{
    const login=$('#acId').value.trim().toLowerCase(), pin=$('#acPin').value.trim();
    if(!/^[a-z0-9]{3,20}$/.test(login)) throw new Error('ID mesti 3–20 huruf kecil atau nombor.');
    if(!pinOk(pin)) throw new Error('PIN mesti 6 digit.');
    if(db.employees.some(x=>x.login===login&&x.id!==id)) throw new Error('ID ini sudah digunakan oleh pekerja lain.');
    const a=await secAuth(); let cr, again=false;
    try{ cr=await a.createUserWithEmailAndPassword(loginEmail(login),pin); }
    catch(x){
      if(x.code!=='auth/email-already-in-use') throw x;
      // Akaun sudah wujud: sambung semula jika PIN betul
      try{ cr=await a.signInWithEmailAndPassword(loginEmail(login),pin); again=true; }
      catch(y){ throw new Error('ID "'+login+'" sudah wujud. Masukkan PIN asal staff ini untuk sambung semula akaunnya, atau guna ID lain.'); }
    }
    await a.signOut();
    if(db.employees.some(x=>x.uid===cr.user.uid&&x.id!==id)) throw new Error('Akaun ini sudah disambung kepada pekerja lain.');
    // ambil semula rekod terkini: data dari pelayan mungkin sampai semasa menunggu di atas
    Object.assign(emp(id)||e,{uid:cr.user.uid,login,pin,access:true}); save(); render();
    if(again) return alert(`Akaun ${login} disambung semula kepada ${e.name}.`);
    alert(`Akaun dicipta.\n\nBeri kepada ${e.name}:\nPautan: ${location.origin+location.pathname}\nID: ${login}\nPIN: ${pin}`);
  });
};
window.accPin=id=>{
  const e=emp(id);
  accDialog(`Tukar PIN – ${esc(e.name)}`,`<div><label for="acPin">PIN baru (6 digit)</label><input id="acPin" inputmode="numeric" required pattern="\\d{6}" maxlength="6"></div>`,async()=>{
    const pin=$('#acPin').value.trim(); if(!pinOk(pin)) throw new Error('PIN mesti 6 digit.');
    const a=await secAuth(); const cr=await a.signInWithEmailAndPassword(loginEmail(e.login),e.pin); await cr.user.updatePassword(pin); await a.signOut();
    (emp(id)||e).pin=pin; save(); render();
  });
};
window.accRevoke=id=>{ const e=emp(id); if(!confirm(`Buang akses ${e.name}? Dia tidak lagi boleh punch kad atau mohon cuti.`)) return; e.access=false; save(); render();
  if(e.uid&&ADM.has(e.uid)&&isMainOwner) fs.doc('admins/'+e.uid).delete().catch(err=>alert('Gagal buang admin: '+msg(err))); };
window.accAdmin=async(id,on)=>{ const e=emp(id); if(!e||!e.uid||!isMainOwner) return;
  if(!confirm(on?`Jadikan ${e.name} admin?\n\nDia boleh nampak dan ubah SEMUA data (gaji, kewangan, tetapan, akaun staff) bila log masuk dengan ID "${e.login}". Butang "Portal staff" ada untuk punch.`:`Buang akses admin ${e.name}? Dia kembali jadi staff biasa.`)) return;
  try{ on?await fs.doc('admins/'+e.uid).set({emp:e.id,name:e.name,login:e.login||'',at:Date.now()}):await fs.doc('admins/'+e.uid).delete(); }
  catch(err){ alert('Gagal: '+(err.code==='permission-denied'?'tiada kebenaran — pastikan rules Firestore terkini sudah ditampal.':msg(err))); } };
window.accRestore=id=>{ emp(id).access=true; save(); render(); };

/* =====================================================================
   STAFF: punch kad, cuti, jam sendiri
   ===================================================================== */
let me=null, myT=new Map(), myL=new Map(), busy=false, clockTimer, pubGeo=null;
function startStaff(user){
  const getPub=()=>Promise.race([fs.doc('pub/cal').get().then(x=>x.data()||{}),new Promise((_,rej)=>setTimeout(()=>rej(new Error('Tiada jawapan dari pelayan (kalendar).')),15000))]);
  const pubP=getPub(); pubP.catch(()=>{}); // akaun belum diluluskan tidak boleh baca kalendar: cuba semula selepas diluluskan
  fs.doc('staff/'+user.uid).onSnapshot(async s=>{
    if(!s.exists){
      let req=null; try{ const r=await fs.doc('requests/'+user.uid).get(); if(r.exists) req=r.data(); }catch(e){}
      loaded(); me=null;
      show(req?`${LOGO}<h1>Menunggu kelulusan</h1><p class="sub">Pendaftaran <b>${esc(req.name)}</b> (ID: ${esc(req.login)}) telah dihantar. Tunggu majikan meluluskan akaun anda — halaman ini akan dibuka sendiri apabila diluluskan.</p><button class="btn" id="lo3">Log keluar</button>`
        :`<h1>Akaun belum aktif</h1><p class="sub">Akaun ini belum disambungkan kepada mana-mana pekerja, permohonan ditolak, atau aksesnya telah dibuang. Hubungi majikan anda.</p><button class="btn" id="lo3">Log keluar</button>`);
      $('#lo3').onclick=logout; return;
    }
    const first=!me; me=s.data();
    if(first){
      let p; try{ p=await pubP.catch(()=>getPub()); }catch(e){ return loadFail(msg(e)); }
      loaded();
      pubGeo=p.geo&&p.geo.on?p.geo:null;
      db=structuredClone(DEFAULT); db.settings.restDay=p.restDay??0; db.settings.punchBrk=p.punchBrk??60; db.holidays=p.holidays||[]; db.settings.company=p.company||''; db.settings.alCap=+p.alCap||0;
      buildStaff();
      fs.collection('times').where('emp','==',me.empId).onSnapshot(q=>{ q.docChanges().forEach(c=>c.type==='removed'?myT.delete(c.doc.id):myT.set(c.doc.id,c.doc.data(SNAP))); renderStaff(); },e=>staffErr(e));
      fs.collection('leaves').where('emp','==',me.empId).onSnapshot(q=>{ q.docChanges().forEach(c=>c.type==='removed'?myL.delete(c.doc.id):myL.set(c.doc.id,{...c.doc.data(),id:c.doc.id})); renderStaff(); },e=>staffErr(e));
    }
    renderStaff();
    window.dispatchEvent(new CustomEvent('alfaz:staff',{detail:me}));
  },e=>loadFail(msg(e)));
}
const staffErr=e=>{const x=$('#stErr'); if(x) x.innerHTML=errBox(e);};
function buildStaff(){
  show(`<div class="row" style="justify-content:space-between;margin-bottom:8px"><div><h1 id="stName"></h1><div class="sub" id="stCo" style="margin:0"></div></div><button class="btn sm" id="stLo">Log keluar</button></div>
  <div class="card"><div class="clock" id="stClock"></div><div class="muted" id="stDate"></div>
    <div class="punch"><button class="btn in" id="pIn">PUNCH MASUK</button><button class="btn out" id="pOut">PUNCH KELUAR</button></div>
    <div id="stStatus"></div><div id="stErr"></div>
    <div id="stGeo" class="muted" style="margin-top:6px"></div>
    <p class="note">Masa diambil dari pelayan, bukan dari telefon.<span id="stGeoNote"></span></p></div>
  <div class="card"><h2>Cuti saya <span class="muted" id="stYear" style="font-weight:400"></span></h2><div id="stBal"></div>
    <div id="slDone"></div><button type="button" class="btn pri" id="slOpen" style="width:100%;margin-top:12px;padding:13px">+ Mohon cuti</button></div>
  <div class="card st-sheet" id="stLeaveCard"><button type="button" class="st-x" id="slX" aria-label="Tutup">✕</button><h2>Mohon cuti</h2>
    <form id="stLeave" class="form">
      <div style="grid-column:1/-1"><label>Jenis cuti</label><div class="st-tp" id="slTp"></div><select id="slType" hidden><option value="AL">Cuti tahunan</option><option value="SL">Cuti sakit</option><option value="EL">Cuti kecemasan (tolak cuti tahunan)</option><option value="RL">Cuti ganti</option><option value="UL">Cuti tanpa gaji</option></select><div class="note" id="slElig" style="margin-top:4px"></div></div>
      <div><label for="slFrom">Dari</label><input id="slFrom" type="date" required></div>
      <div><label for="slTo">Hingga</label><input id="slTo" type="date" required></div>
      <div><label for="slHalf">Separuh hari?</label><select id="slHalf"><option value="0">Tidak</option><option value="1">Ya (0.5 hari)</option></select></div>
      <div style="grid-column:1/-1"><label for="slReason">Sebab</label><input id="slReason"></div>
      <div id="slMcBox" style="grid-column:1/-1" hidden><label for="slMc">Gambar MC <span style="color:var(--bad)">*</span> <span class="muted" style="font-weight:400">(wajib untuk cuti sakit)</span></label>
        <input id="slMc" type="file" accept="image/*,application/pdf"><div id="slMcPrev" style="margin-top:6px"></div></div>
      <div id="slCalc" class="st-calc" style="grid-column:1/-1"></div>
      <div id="slMsg" style="grid-column:1/-1"></div>
      <div style="grid-column:1/-1;display:grid;grid-template-columns:1fr 2fr;gap:8px"><button type="button" class="btn" id="slCancel">Batal</button><button class="btn pri">Hantar permohonan</button></div>
    </form></div>
  <div class="card"><h2>Permohonan saya</h2><div id="stLeaves"></div></div>
  <div class="card"><h2 style="margin-bottom:6px">Rekod masuk &amp; keluar</h2>
    <div class="st-mon"><button type="button" data-sp="-1" aria-label="Tempoh sebelum">‹</button><span id="stPer"></span><button type="button" data-sp="1" aria-label="Tempoh seterusnya">›</button></div>
    <div id="stSum"></div><div id="stTimes"></div></div>
  <div id="slBack" hidden></div>`);
  $('#stLo').onclick=logout;
  $('#pIn').onclick=punchIn; $('#pOut').onclick=punchOut;
  $('#stLeave').onsubmit=applyLeave;
  const sheet=on=>{ $('#stLeaveCard').classList.toggle('open',on); $('#slBack').hidden=!on; if(on){ $('#slMsg').innerHTML=''; slCalc(); } };
  $('#slOpen').onclick=()=>sheet(true); $('#slX').onclick=$('#slCancel').onclick=$('#slBack').onclick=()=>sheet(false);
  new MutationObserver(()=>{ $('#slBack').hidden=!$('#stLeaveCard').classList.contains('open'); if(!$('#slBack').hidden) slCalc(); }).observe($('#stLeaveCard'),{attributes:true,attributeFilter:['class']});
  $('#slTp').onclick=e=>{ const b=e.target.closest('[data-tp]'); if(!b||b.disabled) return; $('#slType').value=b.dataset.tp; $('#slType').dispatchEvent(new Event('change')); slCalc(); };
  ['input','change'].forEach(ev=>$('#stLeave').addEventListener(ev,()=>slCalc()));
  document.querySelector('.st-mon').onclick=e=>{ const b=e.target.closest('[data-sp]'); if(!b) return; stPer=Math.min(0,stPer+(+b.dataset.sp)); renderStaff(); };
  const mcShow=()=>{ $('#slMcBox').hidden=$('#slType').value!=='SL'; }; $('#slType').addEventListener('change',mcShow); mcShow();
  $('#stLeave').addEventListener('reset',()=>setTimeout(()=>{ mcShow(); $('#slMcPrev').innerHTML=''; },0));
  $('#slMc').addEventListener('change',()=>{ const f=$('#slMc').files[0], p=$('#slMcPrev'); if(!f){ p.innerHTML=''; return; }
    p.innerHTML=f.type.startsWith('image/')?`<img src="${URL.createObjectURL(f)}" alt="MC" style="max-height:140px;max-width:100%;border-radius:8px;border:1px solid var(--line)">`:`<span class="muted">📄 ${esc(f.name)}</span>`; });
  const tick=()=>{const n=new Date(); $('#stClock').textContent=n.toLocaleTimeString('ms-MY',{hour:'2-digit',minute:'2-digit',hour12:false,timeZone:'Asia/Kuala_Lumpur'}); $('#stDate').textContent=n.toLocaleDateString('ms-MY',{weekday:'long',day:'numeric',month:'long',year:'numeric',timeZone:'Asia/Kuala_Lumpur'});};
  tick(); clearInterval(clockTimer); clockTimer=setInterval(tick,15000);
}
// Punch terbuka: hanya yang masuk dalam 16 jam lepas dikira "sedang bekerja". Yang lebih lama = terlupa punch keluar
// (tidak menyekat punch masuk hari ini; staff mohon betulkan melalui "Lupa punch").
const STALE=16*36e5, inMs=d=>d.inAt?d.inAt.toMillis():d.date&&d.in?Date.parse(d.date+'T'+d.in+':00+08:00'):0;
const opens=()=>[...myT].filter(([,d])=>d.punch&&!d.outAt&&!d.out).sort((a,b)=>inMs(b[1])-inMs(a[1]));
const openPunch=()=>opens().find(([,d])=>Date.now()-inMs(d)<STALE);
window.alfazMine={T:()=>myT,L:()=>myL,me:()=>me,norm:(id,d)=>normTime(id,d),stale:()=>opens().filter(([,d])=>Date.now()-inMs(d)>=STALE),today:()=>klToday()};
// Semak lokasi sebelum punch. Pulangkan {lat,lng,acc,dist} atau null jika semakan dimatikan.
async function checkGeo(){
  const g=pubGeo; if(!g) return null;
  $('#stGeo').textContent='📍 Mendapatkan lokasi…';
  let c; try{ c=await bestPos(g); }catch(e){ throw new Error(geoErrMsg(e)); } finally{ $('#stGeo').textContent=''; }
  const dist=Math.round(distM(g.lat,g.lng,c.latitude,c.longitude)), acc=Math.round(c.accuracy);
  if(dist>g.radius&&g.mode!=='flag')
    throw new Error(`Anda ${fmtDist(dist)} dari kedai (had ${g.radius} m, ketepatan GPS ±${acc} m). Punch hanya boleh dibuat di kedai. Jika anda memang di kedai: hidupkan Lokasi "Ketepatan tinggi", buka Google Maps sekejap supaya GPS kunci lokasi, kemudian cuba lagi dekat pintu / tingkap.`);
  return {lat:+c.latitude.toFixed(6),lng:+c.longitude.toFixed(6),acc,dist};
}
async function punchIn(){
  if(busy||openPunch()) return; audio(); busy=true; renderStaff(); $('#stErr').innerHTML='';
  try{ const geo=await checkGeo(); const d={emp:me.empId,punch:true,inAt:TS(),outAt:null}; if(geo) d.inGeo=geo;
    // Jika peraturan Firestore lama (belum benarkan lokasi): lokasi sudah disemak, simpan punch tanpa jarak
    try{ await fs.collection('times').add(d); }
    catch(e){ if(!(geo&&String(e.code).includes('permission-denied'))) throw e; delete d.inGeo; await fs.collection('times').add(d); }
    beep('in'); }
  catch(e){ beep('err'); staffErr(e); } finally{ busy=false; renderStaff(); }
}
async function punchOut(){
  const op=openPunch(); if(busy||!op) return; audio(); busy=true; renderStaff(); $('#stErr').innerHTML='';
  try{ const geo=await checkGeo(); const u={outAt:TS()}; if(geo) u.outGeo=geo;
    try{ await fs.doc('times/'+op[0]).update(u); }
    catch(e){ if(!(geo&&String(e.code).includes('permission-denied'))) throw e; delete u.outGeo; await fs.doc('times/'+op[0]).update(u); }
    beep('out'); }
  catch(e){ beep('err'); staffErr(e); } finally{ busy=false; renderStaff(); }
}
async function applyLeave(ev){
  ev.preventDefault(); const m=$('#slMsg'); m.innerHTML='';
  const half=$('#slHalf').value==='1', from=$('#slFrom').value, to=half?from:$('#slTo').value;
  if(!from||!to) return;
  if(to<from){ m.innerHTML='<div class="err">Tarikh "Hingga" mesti sama atau selepas "Dari".</div>'; return; }
  const tp=$('#slType').value;
  if((tp==='AL'||tp==='EL')&&me.alFrom&&from<me.alFrom){ m.innerHTML=`<div class="err">Cuti tahunan hanya dibenarkan untuk tarikh mulai ${ddmm(me.alFrom)}. Pilih cuti tanpa gaji atau cuti sakit.</div>`; return; }
  const days=leaveDays(from,to,half);
  if(!days){ m.innerHTML='<div class="err">Tiada hari bekerja dalam julat ini (hari rehat / cuti umum).</div>'; return; }
  if(tp==='RL'){ const bal=myRL(true); if(days>bal){ m.innerHTML=`<div class="err">Baki cuti ganti tidak cukup (baki ${bal} hari). Minta admin tambah baki cuti ganti dahulu.</div>`; return; } }
  const b=ev.target.querySelector('.pri'); b.disabled=true;
  try{
    const rec={emp:me.empId,type:tp,from,to,half,days,reason:$('#slReason').value.trim(),status:'P',applied:klToday(),bySelf:true};
    if(tp==='SL'){
      const f=$('#slMc').files[0]; if(!f){ m.innerHTML='<div class="err">Sila muat naik gambar MC untuk cuti sakit.</div>'; b.disabled=false; return; }
      m.innerHTML='<div class="muted">Memuat naik MC…</div>';
      const mc=await mcPrep(f), ref=fs.collection('leaves').doc(), bt=fs.batch();
      bt.set(fs.doc('mc/'+ref.id),{emp:me.empId,...mc,at:Date.now()}); bt.set(ref,{...rec,mc:true}); await bt.commit();
    } else await fs.collection('leaves').add(rec);
    ev.target.reset(); m.innerHTML=''; $('#stLeaveCard').classList.remove('open');
    const dn=$('#slDone'); if(dn){ dn.innerHTML=`<div class="okmsg" style="margin-top:10px">✔ Permohonan ${days} hari dihantar. Tunggu kelulusan majikan.</div>`; setTimeout(()=>{ dn.innerHTML=''; },8000); }
  }catch(e){ m.innerHTML=errBox(e); }
  b.disabled=false;
}
// baki cuti ganti staff: diberi admin − cuti ganti diluluskan (incP: tolak juga yang menunggu)
function myRL(incP){ return (+(me&&me.rl)||0)-[...myL.values()].filter(l=>l.type==='RL'&&(l.status==='A'||(incP&&l.status==='P'))).reduce((a,l)=>a+(+l.days||0),0); }
window.staffCancel=async id=>{ if(!confirm('Batalkan permohonan ini?')) return; try{ const l=myL.get(id), bt=fs.batch(); if(l&&l.mc) bt.delete(fs.doc('mc/'+id)); bt.delete(fs.doc('leaves/'+id)); await bt.commit(); }catch(e){ staffErr(e); } };
let stPer=0;
// Borang mohon cuti: butang jenis (dengan baki) + kira hari
function slCalc(){
  const tp=$('#slTp'), sel=$('#slType'); if(!tp||!me) return;
  const y=klToday().slice(0,4), L=[...myL.values()], used=k=>L.filter(l=>(l.status==='A'||l.status==='P')&&l.from.startsWith(y)&&(l.type===k||(k==='AL'&&l.type==='EL'))).reduce((a,l)=>a+(+l.days||0),0);
  const bal={AL:me.al-used('AL'),SL:me.sl-used('SL'),RL:myRL(true)}, N={AL:'Tahunan',SL:'Sakit',EL:'Kecemasan',RL:'Ganti',UL:'Tanpa gaji'};
  tp.innerHTML=[...sel.options].filter(o=>!o.hidden&&!(o.value==='RL'&&o.disabled)).map(o=>`<button type="button" data-tp="${o.value}" class="${sel.value===o.value?'on':''}">${N[o.value]}${bal[o.value]!=null?' · baki '+(+bal[o.value].toFixed(1)):''}</button>`).join('');
  const c=$('#slCalc'), half=$('#slHalf').value==='1', fr=$('#slFrom').value, to=half?fr:$('#slTo').value, k=sel.value==='EL'?'AL':sel.value;
  if(!fr||!to||to<fr){ c.innerHTML='Pilih tarikh untuk kira hari.'; return; }
  const n=leaveDays(fr,to,half);
  const cap=+db.settings.alCap||0;
  if(n&&sel.value==='AL'&&cap&&typeof lvDayList==='function'){ // had cuti tahunan sebulan
    const um={}; L.filter(l=>(l.status==='A'||l.status==='P')&&l.type==='AL').forEach(l=>lvDayList(l).forEach(([d,v])=>{ const m=d.slice(0,7); um[m]=(um[m]||0)+v; }));
    let left=Math.max(0,bal.AL), pd=0, up=0; lvDayList({from:fr,to,half}).forEach(([d,v])=>{ const m=d.slice(0,7); if(Math.min(cap-(um[m]||0),left)>=v){ um[m]=(um[m]||0)+v; left-=v; pd+=v; } else up+=v; });
    if(up){ c.innerHTML=`= <b>${n} hari</b><div class="sl-split"><div class="a"><span>✔ Cuti tahunan (berbayar)</span><b>${pd} hari</b></div><div class="u"><span>⚠ Tanpa gaji (lebih had)</span><b>${up} hari</b></div></div>
      <div style="font-size:12.5px;color:var(--muted)">Had cuti tahunan: ${cap} hari sebulan. Baki tahunan selepas ini: <b>${+(bal.AL-pd).toFixed(1)}</b></div>`; return; }
  }
  c.innerHTML=!n?'<span style="color:var(--warn)">Tiada hari bekerja dalam tarikh ini.</span>':`= <b>${n} hari</b>`+(bal[k]!=null?` · baki ${N[k].toLowerCase()} selepas ini: <b>${+(bal[k]-n).toFixed(1)}</b>`:'')+(k==='UL'||k==='RL'?' · tanpa gaji':'')+(sel.value==='AL'&&cap?`<div style="font-size:12.5px;color:var(--muted)">Had cuti tahunan: ${cap} hari sebulan.</div>`:'');
}
window.addEventListener('alfaz:newday',()=>{ try{ if(typeof me!=='undefined'&&me) renderStaff(); }catch(_){} });
function renderStaff(){
  if(!me||!$('#stName')) return;
  $('#stName').textContent='Hai, '+me.name; $('#stCo').textContent=db.settings.company||'';
  { const sel=$('#slType'), locked=!!(me.alFrom&&klToday()<me.alFrom);
    sel.querySelectorAll('option[value=AL],option[value=EL]').forEach(o=>{o.hidden=locked;o.disabled=locked;});
    if(locked&&(sel.value==='AL'||sel.value==='EL')) sel.value='UL';
    $('#slElig').textContent=locked?`Cuti tahunan & kecemasan dibuka mulai ${ddmm(me.alFrom)}.`:''; }
  $('#stGeoNote').textContent=pubGeo?` Punch perlu dibuat dalam ${pubGeo.radius} m dari kedai — benarkan lokasi apabila diminta.`:'';
  const op=openPunch();
  $('#pIn').disabled=busy||!!op; $('#pOut').disabled=busy||!op;
  $('#pIn').hidden=!!op; $('#pOut').hidden=!op; // satu butang sahaja: masuk atau keluar
  const today=klToday();
  const todays=[...myT].map(([id,d])=>normTime(id,d)).filter(t=>t.date===today).sort((a,b)=>a.in.localeCompare(b.in));
  $('#stStatus').innerHTML=op?`<div class="okmsg">&#10004; Anda sedang bekerja — masuk ${esc(normTime(op[0],op[1]).in)}</div>`
    :todays.length?`<div class="muted">Hari ini: ${todays.map(t=>`${esc(t.in)}–${esc(t.out)}`).join(', ')}</div>`:'<div class="muted">Belum punch masuk hari ini.</div>';
  // baki cuti
  const y=today.slice(0,4), u={AL:0,SL:0,UL:0,RL:0}, L=[...myL.values()];
  L.filter(l=>l.status==='A'&&l.from.startsWith(y)).forEach(l=>u[l.type==='EL'?'AL':l.type]+=l.days);
  $('#stYear').textContent=y;
  const pend=k=>L.filter(l=>l.status==='P'&&l.from.startsWith(y)&&(l.type===k||(k==='AL'&&l.type==='EL'))).reduce((x,l)=>x+(+l.days||0),0);
  const tile=(nm,left,of,col,unit)=>`<div class="st-tile"><small>${nm}</small><b>${+(+left).toFixed(1)}</b><span>${of!=null?' / '+of:' '+unit}</span><div class="st-bar"><i style="width:${of?Math.max(0,Math.min(100,left/of*100)):left>0?100:0}%;background:${col}"></i></div></div>`;
  const pa=pend('AL'), ps=pend('SL'), rlOn=(+me.rl||0)>0;
  $('#stBal').innerHTML=`<div class="st-tiles" style="grid-template-columns:repeat(${rlOn?3:2},1fr)">${tile('Tahunan',me.al-u.AL-pa,me.al,'#1f6feb')}${tile('Sakit',me.sl-u.SL-ps,me.sl,'#dc2626')}${rlOn?tile('Ganti',myRL(true),null,'#7c3aed','hari'):''}</div>
    ${pa||ps?`<div class="note" style="margin-top:8px">Baki sudah ditolak permohonan yang menunggu kelulusan.</div>`:''}`;
  { const o=$('#slType option[value=RL]'); if(o){ const n=myRL(true); o.textContent=n>0?`Cuti ganti, tanpa gaji (baki ${n} hari)`:'Cuti ganti (tiada baki)'; o.disabled=n<=0; if(n<=0&&$('#slType').value==='RL') $('#slType').value='AL'; } }
  const ls=L.sort((a,b)=>b.from.localeCompare(a.from));
  const HP=['Ahd','Isn','Sel','Rab','Kha','Jum','Sab'], dd=d=>HP[new Date(d+'T00:00').getDay()]+' '+d.slice(8,10)+'/'+d.slice(5,7)+(d.slice(0,4)!==y?'/'+d.slice(2,4):''), STX={P:'Menunggu kelulusan',A:'Lulus',R:'Ditolak'};
  $('#stLeaves').innerHTML=ls.length?ls.map(l=>{const [s,c]=LSTAT[l.status]||['?','pri'];
    return `<div class="st-lr"><i class="st-dot ${l.status}"></i><div><div><b>${dd(l.from)}${l.to!==l.from?' – '+dd(l.to):''}</b> <span class="st-lt ${l.type}">${esc(LTYPE[l.type]||'')}</span></div>
      <div class="st-ls">${l.days} hari${l.reason?' · '+esc(l.reason):''}${l.status==='P'?' · Menunggu kelulusan':''}${l.mc&&window.mcBtn?' · '+mcBtn(l):''}</div>
      ${l.capX?`<div class="st-ls" style="color:var(--warn)">Lebih had cuti tahunan sebulan — dikira cuti tanpa gaji</div>`:l.converted?`<div class="st-ls" style="color:var(--warn)">Dimohon: ${LTYPE[l.converted]||''} — diluluskan sebagai cuti tanpa gaji</div>`:''}
      ${partNote(l)?`<div class="st-ls" style="color:var(--warn)">${esc(partNote(l))}</div>`:''}
      ${l.remark?`<div class="st-ls">💬 ${esc(l.remark)}${l.decBy&&l.status!=='P'?' · '+esc(l.decBy):''}</div>`:''}</div>
      <div>${l.status==='P'?`<button class="btn sm" onclick="staffCancel('${l.id}')">Batal</button>`:`<span class="tag ${c}">${s}</span>`}</div></div>`;}).join('')
    :'<div class="empty">Tiada permohonan.</div>';
  slCalc();
  // jam tempoh semasa
  // tempoh 15 hari (stPer = 0 semasa, -1 sebelum, ...)
  let mo=today.slice(0,7), h=+today.slice(8)<=15?1:2;
  for(let i=0;i>stPer;i--){ if(h===2) h=1; else { h=2; const [yy,mm]=mo.split('-').map(Number), x=new Date(yy,mm-2,1); mo=x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0'); } }
  const [f,t]=periodRange(mo,h);
  $('#stPer').textContent=periodLabel(mo,h);
  document.querySelector('.st-mon [data-sp="1"]').disabled=stPer>=0;
  const ts=[...myT].map(([id,d])=>normTime(id,d)).filter(x=>x.date>=f&&x.date<=t).sort((a,b)=>b.date.localeCompare(a.date)||b.in.localeCompare(a.in));
  const openId=op?op[0]:'', forgot=ts.filter(x=>!x.out&&x.id!==openId);
  // staff hanya nampak jam masuk & keluar (tiada jumlah jam / OT)
  $('#stSum').innerHTML=`<div class="st-sum"><div><b>${new Set(ts.map(x=>x.date)).size}</b><small>hari kerja</small></div><div><b style="${forgot.length?'color:var(--warn)':''}">${forgot.length}</b><small>lupa punch keluar</small></div></div>`;
  $('#stTimes').innerHTML=ts.length?ts.map(x=>`<div class="st-tr"><b>${dd(x.date)}</b><span>${esc(x.in)} – ${x.out?esc(x.out):x.id===openId?'':'<b style="color:var(--warn)">?</b>'}</span><span>${x.out?'':x.id===openId?'<span class="tag ok">sedang bekerja</span>':'<span style="color:var(--warn)">⏰ lupa keluar</span>'}</span></div>`).join('')
    :'<div class="empty">Tiada rekod dalam tempoh ini.</div>';
  staffMiss(today);
  window.dispatchEvent(new Event('alfaz:mine'));
}
/* Peringatan staff: hari bekerja tanpa punch (7 hari lepas, kecuali hari mohon cuti) */
function staffMiss(today){
  const host=$('#pIn')&&$('#pIn').closest('.card'); if(!host) return;
  const T=[...myT].map(([id,d])=>normTime(id,d)), first=T.reduce((a,t)=>!a||t.date<a?t.date:a,'');
  const addD=(d,n)=>{ const x=new Date(d+'T00:00:00Z'); x.setUTCDate(x.getUTCDate()+n); return x.toISOString().slice(0,10); };
  const K=window.alfazKt, rd=String(db.settings.restDay??''), L=[...myL.values()], miss=[];
  if(first&&T.some(t=>t.date>=addD(today,-30))) for(let i=7;i>=1;i--){ const d=addD(today,-i);
    if(d<first||(me.end&&me.end<d)) continue;
    if(String(new Date(d+'T00:00').getDay())===rd||(db.holidays||[]).some(h=>h.date===d)) continue;
    if(K&&K.isClosed&&K.isClosed(d)) continue;
    if(T.some(t=>t.date===d)||L.some(l=>l.status!=='R'&&l.from<=d&&l.to>=d)) continue;
    miss.push(d); }
  let c=$('#sdMiss');
  if(!miss.length){ if(c) c.remove(); return; }
  if(!c){ c=document.createElement('div'); c.className='card'; c.id='sdMiss'; host.after(c); }
  const HR=['Ahad','Isnin','Selasa','Rabu','Khamis','Jumaat','Sabtu'];
  const html=`<h2 style="margin-top:0">⚠️ Tak punch masuk <span class="tag bad">${miss.length} hari</span></h2>
    <div class="muted" style="font-size:13.5px;margin-bottom:10px">Tiada rekod punch dan tiada permohonan cuti pada hari bekerja ini (7 hari lepas). Kalau anda cuti, tekan <b>Mohon cuti</b>. Kalau anda bekerja tapi terlupa punch, tekan <b>Lupa punch</b>.</div>
    <div style="display:flex;flex-wrap:wrap;gap:8px">${miss.map(d=>`<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;border:1px solid color-mix(in srgb,var(--bad) 45%,var(--line));border-radius:10px;padding:4px 4px 4px 10px"><b style="font-size:13.5px">${HR[new Date(d+"T00:00").getDay()]}, ${d.slice(8,10)}/${d.slice(5,7)}</b><button type="button" class="btn sm" data-mlv="${d}" style="color:var(--ok)">Mohon cuti</button><button type="button" class="btn sm" data-mlp="${d}" style="color:var(--pri)">Lupa punch</button></div>`).join('')}</div>`;
  if(c.dataset.h!==html){ c.dataset.h=html; c.innerHTML=html; }
  c.onclick=e=>{ const p=e.target.closest('[data-mlp]'); if(p){ if(window.alfazLupa) window.alfazLupa.open(p.dataset.mlp,'both'); return; }
    const b=e.target.closest('[data-mlv]'); if(!b) return; const d=b.dataset.mlv;
    const nav=document.querySelector('#ptNav [data-t="leave"]'); if(nav) nav.click();
    const f=$('#stLeave'); if(!f) return; const cd=f.closest('.card'); if(cd) cd.classList.add('open');
    $('#slFrom').value=d; $('#slTo').value=d; ['input','change'].forEach(ev=>{ $('#slFrom').dispatchEvent(new Event(ev,{bubbles:true})); $('#slTo').dispatchEvent(new Event(ev,{bubbles:true})); });
    setTimeout(()=>{ (cd||f).scrollIntoView({block:'start',behavior:'smooth'}); },60); };
}
})();
