/* Alfaz Sistem — Senarai barang perlu dibeli (admin & semua staff).
   Data dalam Firestore: shop/{id} = {name, qty, unit, note, urgent, done, by, at, doneBy, doneAt}
   need=true: barang naik ke "Perlu dibeli" (selain itu kekal dalam senarai barang kedai)
   kedai/{id} = {name, ord} — senarai kedai (kekal walaupun tiada barang) */
(function(){
'use strict';
if(!window.firebase||!window.FIREBASE_CONFIG) return;
const $=s=>document.querySelector(s);
const E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

const css=document.createElement('style');
css.textContent=`
.sh-head{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:10px}
.sh-head h2{margin:0}
.sh-sec{font-size:12px;font-weight:700;letter-spacing:.04em;color:var(--muted);margin:14px 2px 6px;display:flex;justify-content:space-between;align-items:center}
.sh-list{border:1px solid var(--line);border-radius:12px;overflow:hidden;background:var(--card)}
.sh-it{display:grid;grid-template-columns:auto 1fr auto;gap:2px 10px;align-items:center;padding:10px 12px;border-top:1px solid var(--line)}
.sh-it:first-child{border-top:0}
.sh-ck{width:30px;height:30px;border-radius:8px;border:2px solid var(--line);background:none;display:flex;align-items:center;justify-content:center;font-size:18px;color:#fff;cursor:pointer;grid-row:span 2}
.sh-it.one .sh-ck,.sh-it.one .sh-tools{grid-row:auto}
.sh-it.done .sh-ck{background:var(--ok);border-color:var(--ok)}
.sh-it.done .sh-nm{text-decoration:line-through;color:var(--muted)}
.sh-nm{font-weight:600;min-width:0;overflow:hidden;text-overflow:ellipsis}
.sh-q{font-weight:600;color:var(--pri);white-space:nowrap;font-variant-numeric:tabular-nums}
.sh-sub{grid-column:2/4;font-size:12px;color:var(--muted);display:flex;flex-wrap:wrap;gap:2px 8px;align-items:center}
.sh-sub .tag{font-size:11px;padding:1px 7px}
.sh-tools{grid-column:3;grid-row:1/3;align-self:center;display:flex;gap:2px}
.sh-tools button{border:0;background:none;color:var(--muted);font-size:16px;padding:6px;cursor:pointer;border-radius:8px}
.sh-tools button:hover{background:var(--bg)}
.sh-form{display:grid;grid-template-columns:2fr 1fr 1fr;gap:8px;margin-bottom:10px;padding:12px;border:1px solid var(--line);border-radius:12px;background:var(--bg)}
.sh-form .full{grid-column:1/-1}
.sh-form label{margin-bottom:2px}
.sh-form .row{grid-column:1/-1}
@media (max-width:560px){.sh-form{grid-template-columns:1fr 1fr}.sh-form .nm{grid-column:1/-1}}
.sh-shop{display:flex;justify-content:space-between;font-size:13px;font-weight:600;color:var(--text);margin:12px 4px 6px}
.sh-shop span:last-child{color:var(--muted);font-weight:400}
.sh-paste textarea{width:100%;min-height:200px;font:14px/1.5 system-ui,sans-serif}
.sh-prev{font-size:13px;color:var(--muted);margin:8px 0}
.sh-qa{display:flex;gap:6px;margin:6px 0 2px}
.sh-qa input{flex:1;min-width:0;padding:8px 12px;font-size:14px}
.sh-qa .btn{padding:8px 14px}
.sh-shop .sh-ked{border:0;background:none;color:var(--muted);font-size:15px;padding:0 4px;cursor:pointer;margin-left:6px}
.sh-shop>span:last-child{display:flex;align-items:center}
.sh-none{font-size:13px;color:var(--muted);padding:8px 12px;border:1px dashed var(--line);border-radius:12px}
.sh-kf{display:flex;flex-wrap:wrap;gap:8px;align-items:flex-end;margin-bottom:10px;padding:12px;border:1px solid var(--line);border-radius:12px;background:var(--bg)}
.sh-kf>div{flex:1 1 180px}
.sh-kf .row{flex-basis:100%}
.sh-btns{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;width:100%}
.sh-btns .btn{padding:10px 6px;font-size:14px;white-space:nowrap}
.sh-card{border:1px solid var(--line);border-radius:14px;overflow:hidden;background:var(--card);margin-bottom:12px}
.sh-card .sh-list{border:0;border-radius:0}
.sh-card .sh-shop{margin:0;padding:9px 8px 9px 12px;background:var(--bg);border-bottom:1px solid var(--line);align-items:center;font-size:14px}
.sh-card .sh-shop>span:first-child{display:flex;align-items:center;gap:8px;min-width:0}
.sh-cnt{background:var(--card);border:1px solid var(--line);border-radius:999px;font-size:12px;padding:0 8px;color:var(--muted);font-weight:600}
.sh-card .sh-none{border:0;border-radius:0;padding:10px 12px;font-size:13px}
.sh-card .sh-qa{margin:0;border-top:1px solid var(--line);padding:6px 8px;gap:6px}
.sh-card .sh-qa input{border:0;background:none;padding:8px 4px;font-size:14px;box-shadow:none}
.sh-card .sh-qa input:focus{outline:none}
.sh-card .sh-qa:focus-within{background:var(--bg)}
.sh-card .sh-qa .btn{width:36px;height:36px;padding:0;border-radius:10px;font-size:20px;line-height:1}
.sh-card .sh-it{padding:8px 8px 8px 12px}
.sh-card .sh-ck{width:26px;height:26px;font-size:16px}
.sh-card .sh-tools button{padding:4px 6px;font-size:15px}
.sh-cat .sh-shop{cursor:pointer;-webkit-tap-highlight-color:transparent}
.sh-cat .sh-chev{color:var(--muted);font-size:13px;width:18px;text-align:center;display:inline-block;transition:transform .15s}
.sh-cat.open .sh-chev{transform:rotate(90deg)}
.sh-chips{display:flex;flex-wrap:wrap;gap:6px;padding:10px 12px}
.sh-chip{border:1px solid var(--line);background:var(--bg);border-radius:999px;padding:7px 12px;font-size:14px;color:var(--text);cursor:pointer;font:inherit;font-size:14px;-webkit-tap-highlight-color:transparent;-webkit-user-select:none;user-select:none}
.sh-chip:active{background:var(--pri);border-color:var(--pri);color:#fff}
.sh-chip small{color:var(--muted);margin-left:4px}
.sh-cat.urus .sh-chip{border-style:dashed}
.sh-cat.urus .sh-chip::after{content:' ✎';color:var(--muted)}
.sh-urus{border:0;background:none;color:var(--muted);font-size:13px;cursor:pointer;padding:2px 6px}
.sh-cat.urus .sh-urus{color:var(--pri);font-weight:700}
.sh-hint{font-size:12px;color:var(--muted);margin:-2px 2px 8px}
.sh-empty{color:var(--muted);text-align:center;padding:18px;font-size:14px}`;
document.head.appendChild(css);

const UNITS=['unit','kg','g','pek','bekas','liter','botol','tin','beg','kotak','tray','tong','ikat','biji','dozen','papan'];
let kedai=new Map(), unsubK=null, kForm=null, kSeen=false, iSeen=false; // kForm: 'new' atau id kedai
let fs=null, items=new Map(), unsub=null, who='', boxes=new Set(), editing=null, showForm=false, showAllDone=false;
const fmtT=ms=>{ if(!ms) return ''; const d=new Date(ms), n=new Date(); const same=d.toDateString()===n.toDateString();
  return same?d.toLocaleTimeString('ms-MY',{hour:'2-digit',minute:'2-digit',hour12:false}):String(d.getDate()).padStart(2,'0')+'/'+String(d.getMonth()+1).padStart(2,'0'); };
// Senarai diperbaharui setiap hari pukul 9:00 malam (MYT): belian sebelum 9 malam dikira untuk hari sebelumnya
const bday=ms=>new Date((+ms||0)+(8-21)*3600e3).toISOString().slice(0,10);
// Barang harian (🔁) kembali "perlu dibeli" setiap hari baru — tanpa perlu tulis ke pangkalan data
// Dah dibeli = ditanda pada hari perniagaan ini sahaja (esok kembali ke senarai kedai / harian naik semula)
const isDone=x=>!!x.done&&bday(x.doneAt)===bday(Date.now());
const isNeed=x=>!isDone(x)&&(!!x.daily||x.need===true);
const inCat=x=>!isNeed(x)&&!isDone(x);
let openK=new Set(), urusK=new Set();
try{ openK=new Set(JSON.parse(localStorage.getItem('alfaz.shopOpen')||'[]')); }catch(e){}
const saveOpen=()=>{ try{ localStorage.setItem('alfaz.shopOpen',JSON.stringify([...openK])); }catch(e){} };
let curDay=bday(Date.now());
setInterval(()=>{ const d=bday(Date.now()); if(d!==curDay){ curDay=d; renderAll(); } },60e3);
const qtyTxt=x=>(x.qty?(+x.qty)+' ':'')+(x.unit&&x.unit!=='unit'?x.unit:(x.qty?'unit':''));

function start(name){
  who=name; fs=fs||firebase.firestore();
  startK();
  if(unsub) return;
  unsub=fs.collection('shop').onSnapshot(s=>{
    s.docChanges().forEach(c=>c.type==='removed'?items.delete(c.doc.id):items.set(c.doc.id,{id:c.doc.id,...c.doc.data()}));
    iSeen=true; clearTimeout(kTimer); kTimer=setTimeout(autoSaveShops,2500); // kedai baru (dari borang / tampal) disimpan sendiri; tunggu sebentar supaya tukar nama/padam selesai disegerakkan
    renderAll();
  },e=>{ boxes.forEach(b=>{const el=b.querySelector('.sh-body'); if(el) el.innerHTML=`<div class="err">Tidak dapat membaca senarai barang: ${E(e.code==='permission-denied'?'Tiada kebenaran — kemas kini peraturan Firebase (firestore.rules).':e.message)}</div>`;}); });
}
function startK(){
  if(unsubK) return;
  unsubK=fs.collection('kedai').onSnapshot(s=>{
    s.docChanges().forEach(c=>c.type==='removed'?kedai.delete(c.doc.id):kedai.set(c.doc.id,{id:c.doc.id,...c.doc.data()}));
    if(kForm&&kForm!=='new'&&!kedai.has(kForm)) kForm=null;
    if(!kSeen){ kSeen=true; clearTimeout(kTimer); kTimer=setTimeout(autoSaveShops,2500); }
    renderAll();
  },e=>{ kSeen=false; console.warn('kedai:',e.code||e.message); });
}
function stop(){ if(unsub){ unsub(); unsub=null; } if(unsubK){ unsubK(); unsubK=null; } items.clear(); kedai.clear(); kSeen=iSeen=false; }

const qaF=(k,w)=>`<form class="sh-qa" data-qa="${E(k)}" data-qw="${w}"><input maxlength="100" placeholder="+ Tambah barang di ${E(k)}…" aria-label="Tambah barang di ${E(k)}" enterkeyhint="done"><button class="btn sm pri" aria-label="Tambah">+</button></form>`;
function listHTML(){
  const all=[...items.values()];
  const todo=all.filter(isNeed);
  const done=all.filter(isDone).sort((a,b)=>(b.doneAt||0)-(a.doneAt||0));
  const doneShown=showAllDone?done:done.slice(0,10);
  const it=x=>{const dn=isDone(x);
    // baris kecil hanya bila ada maklumat berguna (siapa tambah hanya jika orang lain)
    const sub=(x.daily?'<span class="tag pri">🔁 Harian</span>':'')+(x.urgent&&!dn?'<span class="tag bad">⚡ Segera</span>':'')+(x.note?`<span>“${E(x.note)}”</span>`:'')+(dn&&x.shop?`<span>🏪 ${E(x.shop)}</span>`:'')
      +(dn?`<span>dibeli ${E(x.doneBy||'')} ${fmtT(x.doneAt)}</span>`:(!x.daily&&x.needBy&&x.needBy!==who?`<span>oleh ${E(x.needBy)}, ${fmtT(x.needAt)}</span>`:''));
    return `<div class="sh-it ${dn?'done':''}${sub?'':' one'}">
      <button type="button" class="sh-ck" data-tg="${x.id}" aria-label="${dn?'Tandakan belum dibeli':'Tandakan dah dibeli'}">${dn?'✓':''}</button>
      <div class="sh-nm">${E(x.name)}</div>
      <div class="sh-tools"><span class="sh-q">${E(qtyTxt(x))}</span>${dn?'':`<button type="button" data-ed="${x.id}" aria-label="Edit">✎</button><button type="button" data-dn="${x.id}" aria-label="Turunkan ke senarai kedai">✕</button>`}</div>
      ${sub?`<div class="sh-sub">${sub}</div>`:''}</div>`;};
  const saved=kList(), sk=saved.map(k=>k.name);
  const order=names=>[...sk.filter(k=>names.includes(k)),...names.filter(k=>!sk.includes(k)).sort((a,b)=>(a===''?1:0)-(b===''?1:0)||a.localeCompare(b,'ms'))];
  const head=(k,n)=>`<span>${k?'🏪 '+E(k):'📦 Tiada kedai'}${n?`<span class="sh-cnt">${n}</span>`:''}</span>`;
  // 1) Perlu dibeli: hanya kedai yang ada barang perlu dibeli
  const G={}; todo.forEach(x=>{const k=(x.shop||'').trim(); (G[k]=G[k]||[]).push(x);});
  const grp=k=>`<div class="sh-card"><div class="sh-shop">${head(k,G[k].length)}<span></span></div>
    <div class="sh-list">${G[k].sort((a,b)=>(b.urgent?1:0)-(a.urgent?1:0)||(a.needAt||a.at||0)-(b.needAt||b.at||0)).map(it).join('')}</div>${k?qaF(k,'g'):''}</div>`;
  // 2) Senarai barang kedai: semua barang lain, tekan untuk naik ke Perlu dibeli
  const C={}; all.filter(inCat).forEach(x=>{const k=(x.shop||'').trim(); (C[k]=C[k]||[]).push(x);});
  sk.forEach(k=>{ if(!C[k]) C[k]=[]; });
  const cat=k=>{ const kd=saved.find(x=>x.name===k), L=(C[k]||[]).sort((a,b)=>String(a.name).localeCompare(b.name,'ms')), op=openK.has(k), ur=urusK.has(k);
    return `<div class="sh-card sh-cat${op?' open':''}${ur?' urus':''}"><div class="sh-shop" data-kt="${E(k)}"><span><span class="sh-chev">▸</span>${k?'🏪 '+E(k):'📦 Tiada kedai'}${L.length?`<span class="sh-cnt">${L.length}</span>`:''}</span><span>${op&&L.length?`<button type="button" class="sh-urus" data-urus="${E(k)}">${ur?'Siap':'Urus'}</button>`:''}${kd?`<button type="button" class="sh-ked" data-ked="${kd.id}" aria-label="Edit kedai ${E(k)}">✎</button>`:''}</span></div>
    ${op?`${L.length?`<div class="sh-chips">${L.map(x=>`<button type="button" class="sh-chip" data-nd="${x.id}">${E(x.name)}${qtyTxt(x)?`<small>${E(qtyTxt(x))}</small>`:''}</button>`).join('')}</div>`:`<div class="sh-none">${(G[k]||[]).length?'Semua barang kedai ini dalam senarai Perlu dibeli':'Belum ada barang. Taip di bawah.'}</div>`}
    ${k?qaF(k,'c'):''}`:''}</div>`; };
  const gk=order(Object.keys(G)), ck=order(Object.keys(C));
  return `<div class="sh-sec"><span>PERLU DIBELI HARI INI (${todo.length})</span></div>
    ${gk.length?gk.map(grp).join(''):'<div class="sh-empty">Tiada barang perlu dibeli. 👍<br><small>Tekan barang dalam senarai kedai di bawah untuk tambah.</small></div>'}
    ${done.length?`<div class="sh-sec"><span>DAH DIBELI HARI INI (${done.length})</span></div><div class="sh-list">${doneShown.map(it).join('')}</div>
      ${done.length>10?`<button type="button" class="btn sm" data-more="1" style="margin-top:8px">${showAllDone?'Tunjuk 10 terkini':'Lihat semua ('+done.length+')'}</button>`:''}`:''}
    ${ck.length?`<div class="sh-sec" style="margin-top:22px"><span>SENARAI BARANG KEDAI</span></div><div class="sh-hint">Tekan nama barang untuk naik ke Perlu dibeli.</div>${ck.map(cat).join('')}`:''}`;
}
window.alfazShops=()=>kList().map(k=>k.name);
const kList=()=>[...kedai.values()].sort((a,b)=>(a.ord||0)-(b.ord||0)||String(a.name).localeCompare(b.name,'ms'));
const kFind=n=>kList().find(k=>k.name.toLowerCase()===String(n).trim().toLowerCase());
const kId=n=>'k_'+[...String(n).trim().toLowerCase()].map(c=>c.charCodeAt(0).toString(36)).join('').slice(0,120);
const nextOrd=()=>kList().reduce((m,k)=>Math.max(m,+k.ord||0),0)+1;
// Simpan kedai sedia ada (dari barang) ke senarai kedai — sekali selepas kedua-dua data dimuat
const kPend=new Set(); let kTimer=0;
async function autoSaveShops(){
  if(!kSeen||!iSeen) return;
  const names=[...new Set([...items.values()].map(x=>(x.shop||'').trim()).filter(Boolean))].filter(n=>!kFind(n)&&!kedai.has(kId(n))&&!kPend.has(kId(n))).sort((a,b)=>a.localeCompare(b,'ms'));
  if(!names.length) return;
  let o=nextOrd()+kPend.size; const b=fs.batch(); names.forEach(n=>{ kPend.add(kId(n)); b.set(fs.doc('kedai/'+kId(n)),{name:n.slice(0,40),ord:o++}); });
  await b.commit().catch(()=>{}); names.forEach(n=>kPend.delete(kId(n)));
}
function kFormHTML(){
  const k=kForm==='new'?null:kedai.get(kForm); if(kForm!=='new'&&!k) return '';
  const L=kList(), i=k?L.findIndex(x=>x.id===k.id):-1, n=k?[...items.values()].filter(x=>(x.shop||'')===k.name).length:0;
  return `<form class="sh-kf" data-kf="1"><div><label>${k?'Nama kedai':'Nama kedai baru'}</label><input name="kname" required maxlength="40" value="${E(k?.name||'')}" placeholder="cth: Mydin"></div>
    <div class="row"><button class="btn pri">Simpan</button>${k?`<button type="button" class="btn" data-kup="1" ${i<=0?'disabled':''}>⬆ Naik</button><button type="button" class="btn" data-kdn="1" ${i>=L.length-1?'disabled':''}>⬇ Turun</button><button type="button" class="btn bad" data-kdel="1">Padam kedai</button>`:''}<button type="button" class="btn" data-kcancel="1">Batal</button></div>
    ${k&&n?`<div class="note" style="flex-basis:100%">${n} barang dalam kedai ini. Tukar nama: barang ikut nama baru. Padam: barang dipindah ke "Tiada kedai".</div>`:''}</form>`;
}
const shopsDL=()=>`<datalist id="shShops">${[...new Set([...kList().map(k=>k.name),...[...items.values()].map(x=>x.shop)].filter(Boolean))].sort().map(k=>`<option value="${E(k)}">`).join('')}</datalist>`;
/* Tampal senarai: blok dipisah baris kosong; baris pertama blok = kedai */
function parseLine(line){
  let name=line, qty=0, unit='';
  const m=line.match(/^(.*?)\s+[x×]?\s*(\d+(?:[.,]\d+)?)\s*([a-zA-Z]{1,10})?$/);
  if(m&&m[1].trim()){ name=m[1].trim(); qty=+m[2].replace(',','.'); unit=(m[3]||'').toLowerCase(); }
  return {name:name.slice(0,80),qty,unit};
}
function parsePaste(t){
  const blocks=String(t).replace(/\r/g,'').split(/\n\s*\n/).map(b=>b.split('\n').map(l=>l.replace(/^[\s\-•*·▪◦]+|^\d+[.)]\s+/,'').trim()).filter(Boolean)).filter(b=>b.length);
  const out=[];
  blocks.forEach(b=>{
    let shop='', rest=b;
    if(b.length>1||/:$/.test(b[0])){ shop=b[0].replace(/:$/,'').trim(); rest=b.slice(1); }
    rest.forEach(line=>out.push({...parseLine(line),shop:shop.slice(0,40)}));
  });
  return out;
}
let pasteMode=false;
function pasteHTML(){
  return `<div class="sh-form sh-paste" style="display:block"><label>Tampal senarai barang</label>
    <textarea data-pt="1" placeholder="KY\nSalad\nTomato\n\nSpeedmart\nSunlight"></textarea>
    <div class="note" style="margin-top:4px">Pisahkan setiap kedai dengan satu baris kosong. Baris pertama setiap kumpulan = nama kedai.</div>
    <label style="display:flex;align-items:center;gap:8px;margin:8px 0 0;color:var(--text)"><input type="checkbox" data-pneed="1" style="width:auto"> 🛒 Terus masukkan ke Perlu dibeli hari ini</label>
    <label style="display:flex;align-items:center;gap:8px;margin:8px 0 0;color:var(--text)"><input type="checkbox" data-pdaily="1" style="width:auto"> 🔁 Semua barang ini dibeli setiap hari</label>
    <div class="sh-prev" data-pv="1"></div>
    <div class="row"><button type="button" class="btn pri" data-padd="1" disabled>Tambah</button><button type="button" class="btn" data-pcancel="1">Batal</button></div></div>`;
}
function formHTML(){
  const x=editing?items.get(editing):null;
  return `<form class="sh-form" data-form="1">
    <div class="nm"><label>Nama barang</label><input name="name" required maxlength="80" value="${E(x?.name||'')}" placeholder="cth: Ayam"></div>
    <div><label>Kuantiti</label><input name="qty" type="number" min="0" step="any" inputmode="decimal" value="${E(x?.qty??'')}"></div>
    <div><label>Unit</label><input name="unit" list="shUnits" maxlength="20" value="${E(x?.unit||'')}" placeholder="kg / beg / botol"></div>
    <div class="full"><label>Kedai</label><input name="shop" list="shShops" maxlength="40" value="${E(x?.shop||'')}" placeholder="cth: KY, Speedmart"></div>
    <div class="full"><label>Catatan</label><input name="note" maxlength="120" value="${E(x?.note||'')}" placeholder="cth: jenama, kedai"></div>
    <label class="full" style="display:flex;align-items:center;gap:8px;margin:0;color:var(--text)"><input type="checkbox" name="daily" style="width:auto" ${x?.daily?'checked':''}> 🔁 Setiap hari (kembali ke senarai setiap hari pukul 9 malam)</label>
    <label class="full" style="display:flex;align-items:center;gap:8px;margin:0;color:var(--text)"><input type="checkbox" name="urgent" style="width:auto" ${x?.urgent?'checked':''}> ⚡ Segera</label>
    <div class="row"><button class="btn pri">${x?'Simpan':'Tambah'}</button><button type="button" class="btn" data-cancel="1">Batal</button>${x?'<button type="button" class="btn bad" data-fdel="1" style="margin-left:auto">Padam barang</button>':''}</div>
  </form><datalist id="shUnits">${UNITS.map(u=>`<option value="${u}">`).join('')}</datalist>${shopsDL()}`;
}
function boxHTML(){
  const n=[...items.values()].filter(isNeed).length;
  return `<div class="sh-head"><h2>🛒 Perlu beli${n?` <span class="tag warn">${n}</span>`:''}</h2>${showForm||pasteMode||kForm?'':'<div class="sh-btns"><button type="button" class="btn" data-paste="1">📋 Tampal</button><button type="button" class="btn pri" data-kadd="1">🏪 + Kedai</button></div>'}</div>
    ${kForm?kFormHTML():''}${showForm?formHTML():''}${pasteMode?pasteHTML():''}<div class="sh-body">${listHTML()}</div>`;
}
// full=true: lukis semula semua (tutup borang). Jika tidak: kekalkan borang yang sedang diisi, kemas kini bilangan & senarai sahaja.
function renderAll(full){
  const n=[...items.values()].filter(isNeed).length;
  boxes.forEach(b=>{
    // simpan teks & fokus kotak "Tambah barang di kedai" semasa senarai dikemas kini
    const qa={}; let foc=null;
    b.querySelectorAll('[data-qa]').forEach(f=>{ const i=f.querySelector('input'), q=f.dataset.qa+'|'+f.dataset.qw; if(i.value) qa[q]=i.value; if(document.activeElement===i) foc=q; });
    const keep=!full&&b.querySelector('[data-form],[data-pt],[data-kf]');
    if(keep){ const body=b.querySelector('.sh-body'); if(body) body.innerHTML=listHTML();
      const h=b.querySelector('.sh-head h2'); if(h) h.innerHTML=`🛒 Perlu beli${n?` <span class="tag warn">${n}</span>`:''}`; }
    else b.innerHTML=boxHTML();
    b.querySelectorAll('[data-qa]').forEach(f=>{ const i=f.querySelector('input'), k=f.dataset.qa+'|'+f.dataset.qw; if(qa[k]) i.value=qa[k]; if(foc===k) i.focus(); });
  });
  dashCard();
}
const findItem=(shop,name)=>[...items.values()].find(x=>!x.daily&&(x.shop||'').trim().toLowerCase()===String(shop||'').trim().toLowerCase()&&String(x.name).trim().toLowerCase()===String(name).trim().toLowerCase());
const needPatch=x=>{ const p={need:true,needBy:who,needAt:Date.now(),done:false,doneBy:'',doneAt:0}; if(x&&x.qty){ p.qty=x.qty; p.unit=x.unit||''; } return p; };
const errTxt=err=>err.code==='permission-denied'?'Tiada kebenaran. Kemas kini peraturan Firebase (firestore.rules).':err.message;
function attach(box){
  boxes.add(box); box.innerHTML=boxHTML();
  box.addEventListener('click',async e=>{
    const t=e.target.closest('button');
    if(!t){ const h=e.target.closest('[data-kt]'); if(h){ const k=h.dataset.kt; openK.has(k)?openK.delete(k):openK.add(k); if(!openK.has(k)) urusK.delete(k); saveOpen(); renderAll(); } return; }
    if(t.dataset.urus!==undefined){ const k=t.dataset.urus; urusK.has(k)?urusK.delete(k):urusK.add(k); renderAll(); return; }
    if(t.dataset.fdel){ const x=items.get(editing); if(!x||!confirm(`Padam "${x.name}" terus dari senarai?`)) return;
      try{ await fs.doc('shop/'+x.id).delete(); showForm=false; editing=null; renderAll(true); }catch(err){ alert('Gagal: '+errTxt(err)); } return; }
    if(t.dataset.kadd){ kForm='new'; showForm=false; pasteMode=false; box.innerHTML=boxHTML(); box.querySelector('[data-kf] input').focus(); return; }
    if(t.dataset.ked){ kForm=t.dataset.ked; showForm=false; pasteMode=false; box.innerHTML=boxHTML(); box.querySelector('[data-kf]').scrollIntoView({block:'center',behavior:'smooth'}); return; }
    if(t.dataset.kcancel){ kForm=null; renderAll(true); return; }
    if(t.dataset.kup||t.dataset.kdn){ const L=kList(), i=L.findIndex(x=>x.id===kForm), j=i+(t.dataset.kup?-1:1); if(i<0||!L[j]) return;
      [L[i],L[j]]=[L[j],L[i]]; const b=fs.batch(); L.forEach((k,n)=>{ if(k.ord!==n+1) b.update(fs.doc('kedai/'+k.id),{ord:n+1}); });
      try{ await b.commit(); }catch(err){ alert('Gagal: '+errTxt(err)); } return; }
    if(t.dataset.kdel){ const k=kedai.get(kForm); if(!k) return; const its=[...items.values()].filter(x=>(x.shop||'')===k.name);
      if(!confirm(`Padam kedai "${k.name}"?`+(its.length?`\n${its.length} barang akan dipindah ke "Tiada kedai".`:''))) return;
      try{ const b=fs.batch(); b.delete(fs.doc('kedai/'+k.id)); its.forEach(x=>b.update(fs.doc('shop/'+x.id),{shop:''})); await b.commit(); kForm=null; renderAll(true); }catch(err){ alert('Gagal: '+errTxt(err)); } return; }
    if(t.dataset.add){ kForm=null; showForm=true; editing=null; box.innerHTML=boxHTML(); box.querySelector('input[name=name]').focus(); return; }
    if(t.dataset.cancel){ showForm=false; editing=null; renderAll(true); return; }
    if(t.dataset.ed){ kForm=null; showForm=true; editing=t.dataset.ed; box.innerHTML=boxHTML(); box.querySelector('input[name=name]').focus(); return; }
    if(t.dataset.more){ showAllDone=!showAllDone; renderAll(); return; }
    if(t.dataset.paste){ kForm=null; pasteMode=true; showForm=false; box.innerHTML=boxHTML(); box.querySelector('[data-pt]').focus(); return; }
    if(t.dataset.pcancel){ pasteMode=false; renderAll(true); return; }
    if(t.dataset.padd){
      const L=parsePaste(box.querySelector('[data-pt]').value); if(!L.length) return;
      t.disabled=true; t.textContent='Menambah…';
      try{ const now=Date.now(), need=!!box.querySelector('[data-pneed]')?.checked, daily=!!box.querySelector('[data-pdaily]')?.checked;
        const ops=[]; L.forEach((x,j)=>{ const ex=findItem(x.shop,x.name);
          if(ex){ if(need&&!isNeed(ex)) ops.push(b=>b.update(fs.doc('shop/'+ex.id),needPatch(x))); return; }
          ops.push(b=>b.set(fs.collection('shop').doc(),{...x,note:'',urgent:false,daily,need,needBy:need?who:'',needAt:need?now+j:0,done:false,by:who,at:now+j,doneBy:'',doneAt:0})); });
        for(let i=0;i<ops.length;i+=400){ const b=fs.batch(); ops.slice(i,i+400).forEach(f=>f(b)); await b.commit(); }
        pasteMode=false; renderAll(true);
      }catch(err){ t.disabled=false; t.textContent='Tambah'; alert('Gagal: '+(err.code==='permission-denied'?'Tiada kebenaran. Kemas kini peraturan Firebase.':err.message)); }
      return;
    }
    try{
      if(t.dataset.tg){ const x=items.get(t.dataset.tg); if(!x) return;
        await fs.doc('shop/'+x.id).update(isDone(x)?{done:false,doneBy:'',doneAt:0,need:true}:{done:true,doneBy:who,doneAt:Date.now(),need:false}); }
      if(t.dataset.dn){ const x=items.get(t.dataset.dn); if(!x) return;
        if(x.daily&&!confirm(`"${x.name}" ialah barang harian. Berhenti beli setiap hari dan pindah ke senarai kedai?`)) return;
        await fs.doc('shop/'+x.id).update(x.daily?{need:false,daily:false}:{need:false}); }
      if(t.dataset.nd){ const x=items.get(t.dataset.nd); if(!x) return;
        if(box.querySelector('.sh-cat.urus [data-nd="'+x.id+'"]')){ kForm=null; pasteMode=false; showForm=true; editing=x.id; box.innerHTML=boxHTML(); box.querySelector('input[name=name]').focus(); box.querySelector('[data-form]').scrollIntoView({block:'center'}); return; }
        t.disabled=true; await fs.doc('shop/'+x.id).update(needPatch()); }
      if(t.dataset.rm){ const x=items.get(t.dataset.rm); if(x&&confirm(`Padam "${x.name}" dari senarai?`)) await fs.doc('shop/'+x.id).delete(); }
      if(t.dataset.clear){ const d=[...items.values()].filter(x=>isDone(x)&&!x.daily); if(d.length&&confirm(`Buang ${d.length} barang (bukan harian) yang dah dibeli dari senarai? Barang harian kekal.`)){ const b=fs.batch(); d.forEach(x=>b.delete(fs.doc('shop/'+x.id))); await b.commit(); } }
    }catch(err){ alert('Gagal: '+(err.code==='permission-denied'?'Tiada kebenaran. Kemas kini peraturan Firebase.':err.message)); }
  });
  box.addEventListener('contextmenu',e=>{ const c=e.target.closest('[data-nd]'); if(!c) return; e.preventDefault();
    kForm=null; pasteMode=false; showForm=true; editing=c.dataset.nd; box.innerHTML=boxHTML(); box.querySelector('input[name=name]').focus(); });
  box.addEventListener('input',e=>{
    if(!e.target.dataset.pt) return;
    const L=parsePaste(e.target.value), pv=box.querySelector('[data-pv]'), btn=box.querySelector('[data-padd]');
    const G={}; L.forEach(x=>G[x.shop||'Tiada kedai']=(G[x.shop||'Tiada kedai']||0)+1);
    pv.innerHTML=L.length?`Akan ditambah: <b>${L.length} barang</b> dari ${Object.keys(G).length} kedai<br>${Object.entries(G).map(([k,n])=>E(k)+' ('+n+')').join(' · ')}`:'';
    btn.disabled=!L.length; btn.textContent=L.length?`Tambah ${L.length} barang`:'Tambah';
  });
  box.addEventListener('submit',async e=>{
    if(e.target.dataset.kf){ e.preventDefault();
      const nm=e.target.elements.kname.value.trim().slice(0,40); if(!nm) return;
      const k=kForm==='new'?null:kedai.get(kForm), dup=kFind(nm), btn=e.target.querySelector('.pri');
      try{
        if(!k){ if(dup) return alert(`Kedai "${dup.name}" sudah ada.`); btn.disabled=true; await fs.collection('kedai').add({name:nm,ord:nextOrd()}); openK.add(nm); saveOpen(); }
        else if(nm!==k.name){
          if(dup&&dup.id!==k.id&&!confirm(`Kedai "${dup.name}" sudah ada. Gabungkan barang "${k.name}" ke dalam "${dup.name}"?`)) return;
          btn.disabled=true; const to=dup&&dup.id!==k.id?dup.name:nm;
          const its=[...items.values()].filter(x=>(x.shop||'')===k.name); const b=fs.batch();
          if(dup&&dup.id!==k.id) b.delete(fs.doc('kedai/'+k.id)); else b.update(fs.doc('kedai/'+k.id),{name:nm});
          its.forEach(x=>b.update(fs.doc('shop/'+x.id),{shop:to})); await b.commit();
        }
        kForm=null; renderAll(true);
        if(!k) setTimeout(()=>{ const q=[...box.querySelectorAll('[data-qa]')].find(f=>f.dataset.qa===nm&&f.dataset.qw==='c'); if(q){ q.closest('.sh-card').scrollIntoView({block:'center',behavior:'smooth'}); q.querySelector('input').focus({preventScroll:true}); } },400);
      }catch(err){ btn.disabled=false; alert('Gagal: '+errTxt(err)); }
      return; }
    if(e.target.dataset.qa!==undefined){ e.preventDefault();
      const f=e.target, i=f.querySelector('input'), v=i.value.trim(); if(!v) return;
      const x=parseLine(v); if(!x.name) return;
      i.value=''; i.focus();
      try{ const ex=findItem(f.dataset.qa,x.name);
        if(ex) await fs.doc('shop/'+ex.id).update(needPatch(x));
        else await fs.collection('shop').add({...x,shop:f.dataset.qa,note:'',urgent:false,daily:false,need:true,needBy:who,needAt:Date.now(),done:false,by:who,at:Date.now(),doneBy:'',doneAt:0}); }
      catch(err){ i.value=v; alert('Gagal: '+(err.code==='permission-denied'?'Tiada kebenaran. Kemas kini peraturan Firebase.':err.message)); }
      return; }
    if(!e.target.dataset.form) return; e.preventDefault();
    const f=Object.fromEntries(new FormData(e.target)), name=f.name.trim();
    if(!name) return;
    const data={name,qty:f.qty===''?0:+f.qty,unit:(f.unit||'').trim(),shop:(f.shop||'').trim(),note:(f.note||'').trim(),urgent:!!f.urgent,daily:!!f.daily};
    const btn=e.target.querySelector('.pri'); btn.disabled=true;
    try{
      if(editing){ const o=items.get(editing); if(o&&o.daily&&!data.daily&&!isDone(o)) data.need=true; // berhenti harian: kekal dalam Perlu dibeli hari ini
        await fs.doc('shop/'+editing).update(data); }
      else await fs.collection('shop').add({...data,need:true,needBy:who,needAt:Date.now(),done:false,by:who,at:Date.now(),doneBy:'',doneAt:0});
      showForm=false; editing=null; renderAll(true);
    }catch(err){ btn.disabled=false; alert('Gagal simpan: '+(err.code==='permission-denied'?'Tiada kebenaran. Kemas kini peraturan Firebase.':err.message)); }
  });
}

/* Admin: tab Barang + kad di Utama */
let ownerReady=false;
function dashCard(){
  if(!ownerReady) return;
  let c=$('#shopDash'); const todo=[...items.values()].filter(isNeed), urg=todo.filter(x=>x.urgent).length;
  if(!todo.length){ if(c) c.remove(); return; }
  if(!c){ c=document.createElement('div'); c.id='shopDash'; c.className='card'; c.style.cursor='pointer';
    c.onclick=()=>{ const b=document.querySelector('#nav button[data-t="shop"]'); if(b){ b.click(); window.scrollTo(0,0); } };
    const st=$('#dashStats'); st&&st.after(c); }
  c.innerHTML=`<div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><div><b>🛒 ${todo.length} barang perlu dibeli</b>${urg?` <span class="tag bad">⚡ ${urg} segera</span>`:''}
    <div class="muted" style="font-size:13px;margin-top:2px">${E(todo.slice(0,4).map(x=>x.name).join(', '))}${todo.length>4?'…':''}</div></div><span class="muted" style="font-size:20px">›</span></div>`;
}
window.addEventListener('alfaz:owner',()=>{
  if(ownerReady) return; ownerReady=true;
  const nav=$('#nav'); if(nav&&!nav.querySelector('[data-t="shop"]')){ const b=document.createElement('button'); b.dataset.t='shop'; b.textContent='Perlu beli'; nav.querySelector('[data-t="set"]').before(b); }
  const sec=document.createElement('section'); sec.id='t-shop'; sec.className='hide'; sec.innerHTML='<div class="card" id="shopBoxO"></div>';
  $('main').appendChild(sec); attach($('#shopBoxO'));
  start('Admin');
  // buka terus jika pautan #shop
  if(location.hash==='#shop'){ const b=$('#nav [data-t="shop"]'); b&&b.click(); }
});

/* Staff (termasuk manager): kad dalam portal staff */
window.addEventListener('alfaz:staff',e=>{
  const me=e.detail||{}, old=$('#shopBoxM');
  if(me.shop===false){ if(old){ boxes.delete(old); old.remove(); stop(); } $('#mgrNav [data-j=shopBoxM]')?.remove(); return; } // admin tutup akses
  if(old&&document.body.contains(old)) return;
  const host=document.querySelector('#gate .card'); if(!host) return;
  const c=document.createElement('div'); c.className='card'; c.id='shopBoxM'; host.after(c);
  attach(c); start(me.name||'Staff');
});
})();
