/* Alfaz Sistem — Kos & Untung (admin sahaja): Kira cepat ikut satu masakan.
   Firestore state/kos (peraturan: pemilik sahaja) = { q:[{id,name,items:[{n,w,u,p}],cooked,serv,count,price,pack,at}] }
   n=nama bahan, w=berat, u='kg'|'g', p=harga (RM). cooked=berat siap masak (kg), serv=saiz sehidangan (g), count=bilangan hidangan (ganti). */
(function(){
'use strict';
if(!window.firebase||!window.FIREBASE_CONFIG) return;
const $=s=>document.querySelector(s);
const E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const RM=n=>'RM '+(+n||0).toLocaleString('ms-MY',{minimumFractionDigits:2,maximumFractionDigits:2});
const r2=n=>Math.round((+n||0)*100)/100;
const num=v=>{ const n=parseFloat(String(v??'').replace(',','.')); return isFinite(n)&&n>0?n:0; };
const nid=()=>Math.random().toString(36).slice(2,10);
const TGT=35; // sasaran % kos makanan

const css=document.createElement('style');
css.textContent=`
#kosBox h2{margin:0}
.kq-sub{font-size:13px;color:var(--muted);margin:4px 0 8px}
.kq-st{font-weight:700;margin:14px 0 6px;display:flex;align-items:center;gap:8px}
.kq-st i{font-style:normal;display:inline-flex;width:22px;height:22px;border-radius:50%;background:var(--pri);color:#fff;align-items:center;justify-content:center;font-size:13px;flex:none}
.kq-ln{display:grid;grid-template-columns:minmax(0,1fr) 64px 58px 84px 30px;gap:6px;align-items:center;margin-bottom:6px}
.kq-ln input,.kq-ln select{padding:8px 7px;min-width:0}
.kq-ln.p{grid-template-columns:minmax(0,1fr) 110px 30px}
.kq-mode{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin:8px 0 4px}
.kq-mode button{padding:9px 4px;font-weight:600}
.kq-mode button.on{background:var(--pri);border-color:var(--pri);color:#fff}
.kq-ln.h{font-size:12px;color:var(--muted);margin:0 0 2px}
.kq-ln .x{padding:4px 0;color:var(--bad);background:none;border:0;font-size:16px;cursor:pointer}
.kq-g2{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.kq-g2 label{margin-top:6px}
.kq-hint{font-size:12px;color:var(--muted);margin-top:4px;line-height:1.45}
.kq-res{background:#0a5430;color:#fff;border-radius:14px;padding:14px 16px;display:grid;gap:6px;margin-top:14px}
.kq-res>div{display:flex;justify-content:space-between;gap:8px;align-items:baseline}
.kq-res b{font-variant-numeric:tabular-nums;text-align:right}
.kq-res .big{font-size:26px;font-weight:800;font-variant-numeric:tabular-nums}
.kq-res .sep{border-top:1px solid rgba(255,255,255,.22);padding-top:8px;margin-top:2px}
.kq-res .sm{font-size:12px;opacity:.85}
.kq-res .warn{background:rgba(255,255,255,.14);border-radius:8px;padding:6px 10px;font-size:13px;display:block}
.kq-it{border-top:1px solid var(--line);padding:10px 2px;display:grid;grid-template-columns:1fr auto;gap:2px 8px;cursor:pointer}
.kq-it:first-child{border-top:0}
.kq-it.on{background:var(--pri-soft);border-radius:10px;padding-left:8px;padding-right:8px}
.kq-it .nm{font-weight:700;min-width:0;overflow:hidden;text-overflow:ellipsis}
.kq-it .rm{font-weight:700;text-align:right;font-variant-numeric:tabular-nums}
.kq-it .sb{grid-column:1/-1;font-size:13px;color:var(--muted);display:flex;gap:4px 10px;flex-wrap:wrap;align-items:center}
.kq-list{border:1px solid var(--line);border-radius:14px;padding:0 12px}
@media (max-width:560px){.kq-ln{grid-template-columns:minmax(0,1fr) 54px 52px 70px 26px;gap:5px}.kq-ln.p{grid-template-columns:minmax(0,1fr) 96px 26px}.kq-ln input,.kq-ln select{padding:8px 5px}}`;
document.head.appendChild(css);

let fs=null, Q=[], M=[], loaded=false, cur=null, dirty=false, saveT=null, mode='b'; // mode: b=satu masakan, p=satu hidangan; // cur = id menu yang sedang diubah

/* ---------- Kiraan ---------- */
function calc(x){
  if(x.mode==='p'){ // satu hidangan: jumlah harga bahan sehidangan
    const cost=(x.items||[]).reduce((a,l)=>a+num(l.p),0), price=num(x.price), pack=num(x.pack), cpp=cost+pack, profit=price-cpp;
    return {p:true,cost,wt:0,W:0,n:cost?1:0,nInt:1,per:cost,cpp,price,profit,pct:price?cpp/price*100:0,batch:profit,min:Math.ceil(cpp/(TGT/100)*10)/10};
  }
  const items=(x.items||[]).filter(l=>l.n||num(l.p)||num(l.w));
  const cost=items.reduce((a,l)=>a+num(l.p),0);
  const wt=items.reduce((a,l)=>a+num(l.w)*(l.u==='g'?1:1000),0);   // gram
  const cooked=num(x.cooked)*1000, W=cooked||wt, serv=num(x.serv), cnt=num(x.count);
  const n=cnt||(serv&&W?W/serv:0);                                  // bilangan hidangan (tepat)
  const price=num(x.price), pack=num(x.pack);
  const per=n?cost/n:0, cpp=per+pack, profit=price-cpp, nInt=Math.floor(n+1e-9);
  return {cost,wt,W,n,nInt,per,cpp,price,profit,pct:price?cpp/price*100:0,batch:nInt*price-cost-nInt*pack,min:Math.ceil(cpp/(TGT/100)*10)/10};
}
const kg=g=>(g/1000).toLocaleString('ms-MY',{maximumFractionDigits:2})+' kg';

/* ---------- Simpan ---------- */
function persist(){ dirty=true; clearTimeout(saveT); saveT=setTimeout(()=>{ fs.doc('state/kos').set({q:JSON.parse(JSON.stringify(Q)),m:JSON.parse(JSON.stringify(M))}).then(()=>{dirty=false;}).catch(e=>{ dirty=false; msg('Gagal simpan: '+(e.code==='permission-denied'?'tiada kebenaran':e.message),true); }); },300); }
function msg(t,bad){ const m=$('#kosBox [data-msg]'); if(m){ m.textContent=t; m.style.color=bad?'var(--bad)':'var(--ok)'; clearTimeout(msg.t); msg.t=setTimeout(()=>{ if(m.isConnected) m.textContent=''; },4000); } }

/* ---------- Paparan ---------- */
const blank=()=>({mode,name:'',items:[{u:'kg'},{u:'kg'},{u:'kg'}],cooked:'',serv:'',count:'',price:'',pack:''});
const lnP=l=>`<div class="kq-ln p" data-ln><input data-f="n" maxlength="40" value="${E(l.n||'')}" placeholder="cth: Nasi" aria-label="Bahan"><input data-f="p" type="number" min="0" step="0.01" inputmode="decimal" value="${E(l.p??'')}" placeholder="0.00" aria-label="Kos RM"><button type="button" class="x" data-rm aria-label="Buang baris">✕</button></div>`;
const lnAny=(l,p)=>p?lnP(l):lnHTML(l);
const lnHTML=l=>`<div class="kq-ln" data-ln><input data-f="n" maxlength="40" value="${E(l.n||'')}" placeholder="cth: Ayam" aria-label="Bahan"><input data-f="w" type="number" min="0" step="any" inputmode="decimal" value="${E(l.w??'')}" placeholder="—" aria-label="Berat"><select data-f="u" aria-label="Unit"><option ${l.u!=='g'?'selected':''}>kg</option><option ${l.u==='g'?'selected':''}>g</option></select><input data-f="p" type="number" min="0" step="0.01" inputmode="decimal" value="${E(l.p??'')}" placeholder="0.00" aria-label="Harga RM"><button type="button" class="x" data-rm aria-label="Buang baris">✕</button></div>`;
function render(){
  const box=$('#kosBox'); if(!box) return;
  if(!loaded){ box.innerHTML='<h2>🧮 Kos &amp; Untung</h2><div class="muted" style="margin-top:8px">Memuatkan…</div>'; return; }
  const x=cur?Q.find(v=>v.id===cur):null; if(cur&&!x) cur=null;
  if(x) mode=x.mode==='p'?'p':'b';
  const P=mode==='p', d=x||blank(), its=[...(d.items||[])]; while(its.length<2) its.push({u:'kg'}); its.push({u:'kg'});
  box.innerHTML=`<div class="row" style="justify-content:space-between;align-items:center"><h2>🧮 Kira cepat</h2>${x?'<button type="button" class="btn sm pri" data-a="clr">+ Menu baru</button>':'<span class="tag pri">Admin sahaja</span>'}</div>
    ${x?'':`<div class="kq-mode"><button type="button" class="btn ${P?'':'on'}" data-mode="b">🍲 Satu masakan</button><button type="button" class="btn ${P?'on':''}" data-mode="p">🍽 Satu hidangan</button></div>`}
    <div class="kq-sub">${x?`<span class="tag warn">✏ Sedang ubah: ${E(x.name)}</span> `:''}${P?'Paling mudah: isi kos setiap bahan dalam <b>satu pinggan / gelas</b>.':'Isi apa yang dibeli untuk satu masakan. Kiraan keluar terus.'}</div>
    <form data-qf autocomplete="off">
    <div class="kq-st"><i>1</i>${P?'Kos bahan dalam satu hidangan':'Bahan dibeli untuk satu masakan'}</div>
    ${P?'<div class="kq-ln p h"><span>Bahan</span><span>Kos (RM)</span><span></span></div>':'<div class="kq-ln h"><span>Bahan</span><span>Berat</span><span></span><span>Harga (RM)</span><span></span></div>'}
    <div data-lines>${its.map(l=>lnAny(l,P)).join('')}</div>
    <div class="kq-hint">${P?'Contoh: Nasi RM 0.50 · Ayam RM 2.50 · Sambal RM 0.30 · Timun RM 0.10. Baris baru keluar sendiri.':'Barang kecil (minyak, gas, garam) cukup isi harga sahaja. Baris baru keluar sendiri.'}</div>
    <div class="kq-st"><i>2</i>${P?'Jualan':'Hasil &amp; jualan'}</div>
    <label for="kqName" style="margin-top:0">Nama menu</label><input id="kqName" name="name" maxlength="60" value="${E(d.name)}" placeholder="${P?'cth: Nasi Lemak Ayam':'cth: Ayam Goreng Berempah'}">
    ${P?`<div class="kq-g2"><div><label>Harga jual (RM)</label><input name="price" type="number" min="0" step="0.01" inputmode="decimal" value="${E(d.price)}" placeholder="cth: 9.00"></div>
      <div><label>Bungkus / plastik (RM) · pilihan</label><input name="pack" type="number" min="0" step="0.01" inputmode="decimal" value="${E(d.pack)}" placeholder="0.00"></div></div>`:`
    <div class="kq-g2">
      <div><label>Saiz sehidangan (g)</label><input name="serv" type="number" min="0" step="any" inputmode="decimal" value="${E(d.serv)}" placeholder="cth: 250"></div>
      <div><label>Harga jual sehidangan (RM)</label><input name="price" type="number" min="0" step="0.01" inputmode="decimal" value="${E(d.price)}" placeholder="cth: 10.00"></div>
      <div><label>Berat siap masak (kg) · pilihan</label><input name="cooked" type="number" min="0" step="any" inputmode="decimal" value="${E(d.cooked)}" data-ph-cooked></div>
      <div><label>Bungkus / plastik (RM) · pilihan</label><input name="pack" type="number" min="0" step="0.01" inputmode="decimal" value="${E(d.pack)}" placeholder="0.00"></div>
      <div><label>Atau terus: dapat berapa hidangan · pilihan</label><input name="count" type="number" min="0" step="1" inputmode="numeric" value="${E(d.count)}" data-ph-count></div>
    </div>
    <div class="kq-hint">💡 Timbang sekali selepas masak supaya lebih tepat (ayam biasanya susut 20–30%). Untuk kek / pizza, isi terus "dapat berapa hidangan".</div>`}
    <div class="kq-res" data-res></div>
    <div class="row" style="margin-top:12px;gap:8px">${x?`<button type="button" class="btn pri" data-a="upd">💾 Simpan perubahan</button><button type="button" class="btn" data-a="new">Simpan sebagai baru</button><button type="button" class="btn bad" data-a="del">Padam</button><button type="button" class="btn" data-a="clr">Tutup</button>`
      :`<button type="button" class="btn pri" data-a="new">💾 Simpan sebagai menu</button><button type="button" class="btn" data-a="clr">Kosongkan</button>`}</div>
    <div data-msg style="font-size:13px;margin-top:6px"></div></form>
    <h2 style="margin-top:20px;font-size:17px">Menu disimpan (${Q.length})</h2>
    ${Q.length?`<div class="kq-list" style="margin-top:8px">${[...Q].sort((a,b)=>a.name.localeCompare(b.name,'ms')).map(v=>{ const c=calc(v), bad=c.price&&c.pct>TGT;
      return `<div class="kq-it ${v.id===cur?'on':''}" data-open="${v.id}"><div class="nm">${E(v.name)}</div><div class="rm">${RM(c.price)}</div>
        <div class="sb"><span>Kos ${RM(c.cpp)}</span><span style="color:${c.profit>=0?'var(--ok)':'var(--bad)'}">Untung ${RM(c.profit)}</span><span class="tag ${bad?'bad':'ok'}">${bad?'⚠ ':''}Kos ${Math.round(c.pct)}%</span></div>
        <div class="sb">${c.p?'🍽 ikut satu hidangan':`${c.nInt} hidangan / masakan · untung ${RM(c.batch)} / masakan`}</div></div>`; }).join('')}</div>
      <div class="kq-hint" style="margin-top:8px">Tekan menu untuk ubah (contohnya bila harga ayam naik). Kiraan dibuat semula terus.</div>`
    :'<div class="kq-hint" style="margin-top:6px">Belum ada. Isi borang di atas dan tekan Simpan.</div>'}`;
  update();
}
function read(){
  const f=$('#kosBox [data-qf]'), v=f.elements;
  const items=[...f.querySelectorAll('[data-ln]')].map(d=>{ const g=k=>{ const i=d.querySelector(`[data-f="${k}"]`); return i?i.value:''; }; return {n:g('n').trim().slice(0,40),w:g('w'),u:g('u'),p:g('p')}; })
    .filter(l=>l.n||num(l.p)||num(l.w)).map(l=>mode==='p'?{n:l.n,p:num(l.p)?r2(l.p):''}:({n:l.n,w:num(l.w)||'',u:l.u==='g'?'g':'kg',p:num(l.p)?r2(l.p):''}));
  if(mode==='p') return {mode:'p',name:v.name.value.trim().slice(0,60),items,price:num(v.price.value)?r2(v.price.value):'',pack:num(v.pack.value)?r2(v.pack.value):''};
  const o=k=>num(v[k].value)||'';
  return {mode:'b',name:v.name.value.trim().slice(0,60),items,cooked:o('cooked'),serv:o('serv'),count:num(v.count.value)?Math.round(num(v.count.value)):'',price:num(v.price.value)?r2(v.price.value):'',pack:num(v.pack.value)?r2(v.pack.value):''};
}
function update(){
  const box=$('#kosBox'), res=box&&box.querySelector('[data-res]'); if(!res) return;
  const d=read(), c=calc(d), f=box.querySelector('[data-qf]');
  const pc=f.querySelector('[data-ph-cooked]'), pn=f.querySelector('[data-ph-count]');
  if(pc) pc.placeholder=c.wt?'auto: '+kg(c.wt):'cth: 10';
  if(pn) pn.placeholder=!d.count&&c.n?'auto: '+c.nInt:'cth: 12';
  // sentiasa ada satu baris kosong di bawah
  const L=[...f.querySelectorAll('[data-ln]')], last=L[L.length-1];
  if(last&&[...last.querySelectorAll('input')].some(i=>i.value.trim())) f.querySelector('[data-lines]').insertAdjacentHTML('beforeend',lnAny({u:'kg'},mode==='p'));
  if(!c.cost){ res.innerHTML='<div class="sm">Isi bahan &amp; harga di langkah 1.</div>'; return; }
  if(c.p){ res.innerHTML=`<div><span>Kos bahan sehidangan</span><b>${RM(c.cost)}</b></div>${d.pack?`<div><span>+ Bungkus</span><b>${RM(d.pack)}</b></div>`:''}
    ${c.price?`<div><span>Jumlah kos</span><b>${RM(c.cpp)} <span class="sm">(${Math.round(c.pct)}%)</span></b></div><div class="sep"><span>Untung sehidangan</span><span class="big">${RM(c.profit)}</span></div>
    <div><span>Jual 100 hidangan</span><b>untung ${RM(c.profit*100)}</b></div>
    <span class="${c.pct>TGT?'warn':'sm'}">${c.pct>TGT?`⚠ Kos ${Math.round(c.pct)}% melebihi sasaran ${TGT}%. Harga jual patut sekurang-kurangnya <b>${RM(c.min)}</b>.`:`✓ Kos bawah sasaran ${TGT}%. Harga minimum: ${RM(c.min)}`}</span>`
    :'<span class="sm">Isi harga jual untuk kira untung.</span>'}`; return; }
  const need=!c.n?(d.serv?'Isi berat bahan atau berat siap masak.':'Isi saiz sehidangan (atau bilangan hidangan).'):'';
  res.innerHTML=`<div><span>Kos satu masakan</span><b>${RM(c.cost)}</b></div>
    ${c.W?`<div><span>Berat ${d.cooked?'siap masak':'bahan'}</span><b>${kg(c.W)}</b></div>`:''}
    ${need?`<span class="warn">${need}</span>`:`<div><span>Dapat</span><b>${c.nInt} hidangan${Math.abs(c.n-c.nInt)>0.05?` <span class="sm">(${c.n.toFixed(1)})</span>`:''}</b></div>
    <div><span>Kos sehidangan${d.pack?' (+ bungkus)':''}</span><b>${RM(c.cpp)}${c.price?` <span class="sm">(${Math.round(c.pct)}%)</span>`:''}</b></div>
    ${c.price?`<div class="sep"><span>Untung sehidangan</span><span class="big">${RM(c.profit)}</span></div>
    <div><span>Untung satu masakan</span><b>${RM(c.batch)}</b></div>
    <span class="${c.pct>TGT?'warn':'sm'}">${c.pct>TGT?`⚠ Kos ${Math.round(c.pct)}% melebihi sasaran ${TGT}%. Harga jual patut sekurang-kurangnya <b>${RM(c.min)}</b>.`:`✓ Kos bawah sasaran ${TGT}%. Harga minimum: ${RM(c.min)}`}</span>`
    :'<span class="sm">Isi harga jual untuk kira untung.</span>'}`}`;
}
function wire(box){
  box.addEventListener('input',e=>{ if(e.target.closest('[data-qf]')) update(); });
  box.addEventListener('change',e=>{ if(e.target.closest('[data-qf]')) update(); });
  box.addEventListener('click',async e=>{
    const rm=e.target.closest('[data-rm]'); if(rm){ const L=box.querySelectorAll('[data-ln]'); if(L.length>1) rm.closest('[data-ln]').remove(); else rm.closest('[data-ln]').querySelectorAll('input').forEach(i=>i.value=''); update(); return; }
    const md=e.target.closest('[data-mode]'); if(md){ mode=md.dataset.mode; cur=null; render(); return; }
    const op=e.target.closest('[data-open]'); if(op){ cur=op.dataset.open; render(); box.scrollIntoView({behavior:'smooth',block:'start'}); return; }
    const a=e.target.closest('[data-a]'); if(!a) return; const k=a.dataset.a;
    if(k==='clr'){ cur=null; render(); return; }
    if(k==='del'){ const x=Q.find(v=>v.id===cur); if(!x||!await okBox(`Padam menu "${x.name}"?`)) return; Q=Q.filter(v=>v.id!==cur); cur=null; persist(); render(); renderML(); msg('Menu dipadam.'); return; }
    const d=read(), nm=box.querySelector('[name=name]');
    if(!d.items.length){ msg('Isi sekurang-kurangnya satu bahan.',true); return; }
    if(!d.name){ nm.focus(); msg('Isi nama menu dahulu.',true); return; }
    let name=d.name;
    if(k==='upd'){ const x=Q.find(v=>v.id===cur); if(!x) return; Object.assign(x,d,{at:Date.now()}); }
    else { const mm=M.find(v=>v.name.toLowerCase()===name.toLowerCase()); // menu dari Senarai Menu → kini dikira tepat
      let i=2; while(Q.some(v=>v.name.toLowerCase()===name.toLowerCase())) name=d.name+' ('+(i++)+')';
      Q.push({id:nid(),...d,name,cat:mm?mm.cat||'':'',at:Date.now()}); if(mm&&name===d.name) M=M.filter(v=>v!==mm); }
    // selepas simpan: borang dikosongkan untuk menu seterusnya
    cur=null; persist(); render(); renderML(); msg(`✓ "${name}" disimpan. Isi menu seterusnya, atau tekan menu di bawah untuk ubah.`);
  });
}

/* ================= Senarai Menu: semua menu dalam satu jadual ================= */
let mlCat='', mlSort='pct', mlPend=false;
const mlLater=()=>setTimeout(()=>{ const a=document.activeElement, box=$('#mlBox'); if(mlPend&&box&&!(box.contains(a)&&a.dataset&&a.dataset.mf)){ mlPend=false; renderML(); } },0);
const css2=document.createElement('style');
css2.textContent=`
#mlBox h2{margin:0}
.ml-sum{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;text-align:center;margin:10px 0}
.ml-sum div{background:var(--ok-soft,rgba(60,207,122,.12));border-radius:12px;padding:8px 4px}
.ml-sum b{display:block;font-size:17px;font-variant-numeric:tabular-nums}.ml-sum span{font-size:11px;color:var(--muted)}
.ml-chips{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px}.ml-chips button{padding:5px 12px;border-radius:99px;font-size:13px}
.ml-chips button.on{background:var(--pri);border-color:var(--pri);color:#fff}
.ml-t{width:100%;border-collapse:collapse;font-size:14px}
.ml-t th{color:var(--muted);font-size:12px;font-weight:600;text-align:left;padding:6px 3px}
.ml-t td{border-top:1px solid var(--line);padding:7px 3px;vertical-align:middle}
.ml-t .n{text-align:right;font-variant-numeric:tabular-nums}
.ml-t .nm{cursor:pointer}.ml-t .nm b{display:block;line-height:1.25}.ml-t .nm small{color:var(--muted);font-size:12px}
.ml-t [data-pp]{margin-top:3px}
#mlBox .ml-t input{width:70px;padding:6px 6px;text-align:right;font-variant-numeric:tabular-nums}
.ml-t input:placeholder-shown{border-style:dashed}
.ml-t .kq{display:inline-block;min-width:64px;padding:6px 5px;border:1px solid var(--line);border-radius:8px;text-align:right;cursor:pointer;opacity:.9}
.ml-pc{font-size:12px;font-weight:700;border-radius:99px;padding:2px 7px;white-space:nowrap}
.ml-pc.g{background:rgba(60,207,122,.15);color:var(--ok)}.ml-pc.y{background:rgba(242,179,61,.18);color:var(--warn)}.ml-pc.r{background:rgba(240,106,106,.16);color:var(--bad)}
.ml-hint{font-size:12px;color:var(--muted);margin-top:8px;line-height:1.5}
@media (max-width:560px){.ml-t{font-size:13px}#mlBox .ml-t input,#mlBox .ml-t .kq{width:64px;min-width:64px;padding:6px 4px;font-size:14px}.ml-t td{padding:7px 2px}.ml-pc{font-size:11px;padding:2px 5px}}`;
document.head.appendChild(css2);
const pcCls=p=>p<=35?'g':p<=40?'y':'r', pcDot=p=>p<=35?'🟢':p<=40?'🟡':'🔴';
function mlRows(){
  return [...M.map(m=>({src:'m',id:m.id,name:m.name,cat:m.cat||'',price:num(m.price),cost:m.cost===''||m.cost==null?null:+m.cost,o:m})),
    ...Q.map(q=>{ const c=calc(q); return {src:'q',id:q.id,name:q.name,cat:q.cat||'',price:c.price,cost:c.cost&&c.n?r2(c.cpp):null,ic:q.mode==='p'?'🍽':'🧮',o:q}; })]
    .map(x=>({...x,profit:x.cost!=null&&x.price?x.price-x.cost:null,pct:x.cost!=null&&x.price?x.cost/x.price*100:null}));
}
function renderML(){
  const box=$('#mlBox'); if(!box) return;
  if(!loaded){ box.innerHTML='<h2>📋 Senarai Menu</h2><div class="muted" style="margin-top:8px">Memuatkan…</div>'; return; }
  const all=mlRows(), cats=[...new Set(all.map(x=>x.cat).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'ms'));
  if(mlCat&&!cats.includes(mlCat)) mlCat='';
  const L=all.filter(x=>!mlCat||x.cat===mlCat);
  const S={pct:(a,b)=>(b.pct??-1)-(a.pct??-1),profit:(a,b)=>(b.profit??-1e9)-(a.profit??-1e9),name:(a,b)=>a.name.localeCompare(b.name,'ms')}[mlSort];
  L.sort(S);
  const wc=all.filter(x=>x.pct!=null), avg=wc.length?wc.reduce((a,x)=>a+x.pct,0)/wc.length:null, chk=wc.filter(x=>x.pct>TGT).length, nc=all.filter(x=>x.cost==null).length;
  box.innerHTML=`<h2>📋 Senarai Menu</h2>
    <div class="ml-sum"><div><b>${all.length}</b><span>Menu${nc?` (${nc} belum isi kos)`:''}</span></div><div><b>${avg==null?'—':Math.round(avg)+'%'}</b><span>Purata kos</span></div><div><b style="color:${chk?'var(--bad)':'inherit'}">${chk}</b><span>Perlu semak 🟡🔴</span></div></div>
    ${cats.length?`<div class="ml-chips"><button type="button" class="btn ${!mlCat?'on':''}" data-mc="">Semua</button>${cats.map(c=>`<button type="button" class="btn ${mlCat===c?'on':''}" data-mc="${E(c)}">${E(c)}</button>`).join('')}</div>`:''}
    <div class="row" style="gap:6px;margin-bottom:6px"><button type="button" class="btn pri" data-ma="add">+ Tambah menu</button><button type="button" class="btn" data-ma="paste">📥 Tampal senarai</button>
      <select data-msort style="width:auto;margin-left:auto" aria-label="Susun"><option value="pct" ${mlSort==='pct'?'selected':''}>Susun: Kos %</option><option value="profit" ${mlSort==='profit'?'selected':''}>Susun: Untung</option><option value="name" ${mlSort==='name'?'selected':''}>Susun: Nama</option></select></div>
    ${L.length?`<table class="ml-t ks-t"><thead><tr><th>Menu</th><th class="n">Jual</th><th class="n">Kos</th><th class="n">Untung</th></tr></thead><tbody>${L.map(x=>`<tr data-row="${x.src}:${x.id}">
      <td class="nm" data-mn><b>${E(x.name)}</b><small>${E(x.cat||'—')}${x.ic?' · '+x.ic:''}</small></td>
      <td class="n"><input type="number" min="0" step="0.01" inputmode="decimal" data-mf="price" value="${x.price?x.price.toFixed(2):''}" placeholder="isi" aria-label="Harga jual ${E(x.name)}"></td>
      <td class="n">${x.src==='q'?`<span class="kq" data-mn title="Dikira dalam Kira cepat">${x.cost!=null?x.cost.toFixed(2):'—'}</span>`:`<input type="number" min="0" step="0.01" inputmode="decimal" data-mf="cost" value="${x.cost!=null?x.cost.toFixed(2):''}" placeholder="isi" aria-label="Kos ${E(x.name)}">`}</td>
      <td class="n"><div data-pf>${x.profit!=null?`<b style="color:${x.profit<0?'var(--bad)':'inherit'}">${x.profit.toFixed(2)}</b>`:'<span class="muted">–</span>'}</div><div data-pp>${x.pct!=null?`<span class="ml-pc ${pcCls(x.pct)}">${pcDot(x.pct)} ${Math.round(x.pct)}%</span>`:''}</div></td></tr>`).join('')}</tbody></table>`
      :`<div class="empty">Belum ada menu.<br><span class="muted">Tekan <b>+ Tambah menu</b> atau <b>📥 Tampal senarai</b>.</span></div>`}
    <div class="ml-hint">Tekan nombor untuk ubah terus. Tekan nama menu: 🧮 kira kos dengan tepat · tukar kategori · padam.<br>🧮 = dikira dengan Satu masakan · 🍽 = Satu hidangan (kos diubah di Kira Kos &amp; Untung).<br>🟢 ≤ 35% &nbsp; 🟡 35–40% &nbsp; 🔴 &gt; 40% → naikkan harga atau kurangkan kos</div>`;
}
function mlFind(key){ const [t,id]=key.split(':'); return t==='q'?{t,o:Q.find(v=>v.id===id)}:{t,o:M.find(v=>v.id===id)}; }
function mlLive(tr){
  const {t,o}=mlFind(tr.dataset.row); if(!o) return;
  const p=num(tr.querySelector('[data-mf=price]').value), ci=tr.querySelector('[data-mf=cost]');
  const cost=t==='q'?(()=>{ const c=calc({...o,price:p}); return c.cost&&c.n?c.cpp:null; })():(ci&&ci.value!==''?Math.max(0,+ci.value||0):null);
  const pf=tr.querySelector('[data-pf]'), pp=tr.querySelector('[data-pp]');
  if(cost!=null&&p){ const u=p-cost, pc=cost/p*100; pf.innerHTML=`<b style="color:${u<0?'var(--bad)':'inherit'}">${u.toFixed(2)}</b>`; pp.innerHTML=`<span class="ml-pc ${pcCls(pc)}">${pcDot(pc)} ${Math.round(pc)}%</span>`; }
  else { pf.innerHTML='<span class="muted">–</span>'; pp.innerHTML=''; }
}
function mlDialog(html){ const d=document.getElementById('dlg'), b=document.getElementById('dlgBody'); b.innerHTML=html; if(!d.open) d.showModal(); return b; }
const catList=()=>[...new Set([...M,...Q].map(v=>v.cat).filter(Boolean))];
function mlAdd(){
  const b=mlDialog(`<h2 style="margin:0 0 10px">Tambah menu</h2><form data-maf>
    <label>Nama menu</label><input name="name" required maxlength="60" placeholder="cth: Milo Ais">
    <div class="kq-g2"><div><label>Harga jual (RM)</label><input name="price" type="number" min="0" step="0.01" inputmode="decimal" required placeholder="4.00"></div>
    <div><label>Kos sehidangan (RM) · boleh kosong</label><input name="cost" type="number" min="0" step="0.01" inputmode="decimal" placeholder="1.70"></div></div>
    <label>Kategori</label><input name="cat" list="mlCats" maxlength="30" value="${E(mlCat)}" placeholder="cth: Minuman"><datalist id="mlCats">${catList().map(c=>`<option value="${E(c)}">`).join('')}</datalist>
    <div class="row" style="margin-top:14px;gap:8px"><button class="btn pri">Simpan</button><button type="button" class="btn" data-x>Batal</button></div></form>`);
  b.querySelector('[data-x]').onclick=()=>document.getElementById('dlg').close();
  const f=b.querySelector('[data-maf]'); f.elements.name.focus();
  f.onsubmit=e=>{ e.preventDefault(); const v=f.elements, name=v.name.value.trim().slice(0,60); if(!name) return;
    if(mlRows().some(x=>x.name.toLowerCase()===name.toLowerCase())){ v.name.setCustomValidity('Menu ini sudah ada'); v.name.reportValidity(); v.name.oninput=()=>v.name.setCustomValidity(''); return; }
    M.push({id:nid(),name,price:num(v.price.value)?r2(v.price.value):'',cost:v.cost.value===''?'':r2(Math.max(0,+v.cost.value)),cat:v.cat.value.trim().slice(0,30),at:Date.now()});
    persist(); document.getElementById('dlg').close(); renderML(); };
}
function parseLines(txt){
  return txt.split(/\r?\n/).map(l=>l.trim()).filter(Boolean).map(l=>{
    const m=l.match(/^(.*?)[\s,;:=\-–|]+(?:rm\s*)?(\d+(?:[.,]\d{1,2})?)(?:[\s,;\/|]+(?:rm\s*)?(\d+(?:[.,]\d{1,2})?))?\s*$/i);
    if(!m||!m[1].trim()) return {bad:l};
    return {name:m[1].replace(/[\s,;:\-–|]+$/,'').trim().slice(0,60),price:r2(m[2].replace(',','.')),cost:m[3]!=null?r2(m[3].replace(',','.')):''};
  });
}
function mlPaste(){
  const b=mlDialog(`<h2 style="margin:0 0 6px">📥 Tampal senarai menu</h2>
    <div class="muted" style="font-size:13px">Satu baris satu menu: <b>nama, harga jual, kos</b> (kos boleh kosong). Boleh salin dari WhatsApp / Excel.</div>
    <textarea data-pt rows="8" style="margin-top:8px" placeholder="Nasi Goreng Kampung 8&#10;Mee Goreng Udang 10 4.20&#10;Teh Tarik 2.80 0.62&#10;Kopi O 2"></textarea>
    <label>Kategori untuk senarai ini (pilihan)</label><input data-pc list="mlCats2" maxlength="30" value="${E(mlCat)}" placeholder="cth: Minuman"><datalist id="mlCats2">${catList().map(c=>`<option value="${E(c)}">`).join('')}</datalist>
    <div data-pv class="ml-hint" style="font-size:13px"></div>
    <div class="row" style="margin-top:12px;gap:8px"><button type="button" class="btn pri" data-go disabled>Simpan</button><button type="button" class="btn" data-x>Batal</button></div>`);
  const ta=b.querySelector('[data-pt]'), pv=b.querySelector('[data-pv]'), go=b.querySelector('[data-go]');
  const plan=()=>{ const P=parseLines(ta.value), ok=P.filter(x=>!x.bad), rows=mlRows(), old=ok.filter(x=>rows.some(r=>r.name.toLowerCase()===x.name.toLowerCase()));
    return {P,ok,bad:P.filter(x=>x.bad),old,neu:ok.length-old.length}; };
  const upd=()=>{ const p=plan(); go.disabled=!p.ok.length; go.textContent=p.ok.length?`Simpan ${p.ok.length} menu`:'Simpan';
    pv.innerHTML=!ta.value.trim()?'':`Pratonton: <b>${p.neu} menu baru</b>${p.old.length?` · ${p.old.length} sudah ada (${p.old.slice(0,3).map(x=>E(x.name)).join(', ')}${p.old.length>3?'…':''}, harga dikemas kini)`:''}${p.bad.length?`<br><span style="color:var(--bad)">⚠ ${p.bad.length} baris tiada harga, diabaikan: ${p.bad.slice(0,3).map(x=>'"'+E(x.bad)+'"').join(', ')}</span>`:''}`; };
  ta.addEventListener('input',upd); ta.focus();
  b.querySelector('[data-x]').onclick=()=>document.getElementById('dlg').close();
  go.onclick=()=>{ const p=plan(), cat=b.querySelector('[data-pc]').value.trim().slice(0,30);
    p.ok.forEach(x=>{ const lc=x.name.toLowerCase(), q=Q.find(v=>v.name.toLowerCase()===lc), m=M.find(v=>v.name.toLowerCase()===lc);
      if(q){ q.price=x.price; if(cat) q.cat=cat; }
      else if(m){ m.price=x.price; if(x.cost!=='') m.cost=x.cost; if(cat) m.cat=cat; }
      else M.push({id:nid(),name:x.name,price:x.price,cost:x.cost,cat,at:Date.now()}); });
    persist(); document.getElementById('dlg').close(); renderML(); render(); };
}
function mlMenu(key){
  const {t,o}=mlFind(key); if(!o) return;
  const b=mlDialog(`<h2 style="margin:0 0 4px">${E(o.name)}</h2><div class="muted" style="font-size:13px;margin-bottom:12px">${t==='q'?(o.mode==='p'?'🍽 Dikira ikut satu hidangan':'🧮 Dikira ikut satu masakan'):'Kos diisi terus'}</div>
    <div style="display:grid;gap:8px">
    <button type="button" class="btn pri" data-k="kira">🧮 ${t==='q'?'Buka dalam Kira cepat':'Kira kos dengan tepat'}</button>
    <div><label>Nama</label><input data-nm maxlength="60" value="${E(o.name)}"></div>
    <div><label>Kategori</label><input data-ct list="mlCats3" maxlength="30" value="${E(o.cat||'')}" placeholder="cth: Makanan"><datalist id="mlCats3">${catList().map(c=>`<option value="${E(c)}">`).join('')}</datalist></div>
    <div class="row" style="gap:8px"><button type="button" class="btn pri" data-k="save">Simpan</button><button type="button" class="btn bad" data-k="del">Padam</button><button type="button" class="btn" style="margin-left:auto" data-k="x">Tutup</button></div></div>`);
  const D=document.getElementById('dlg');
  b.querySelector('[data-k=x]').onclick=()=>D.close();
  b.querySelector('[data-k=save]').onclick=()=>{ const n=b.querySelector('[data-nm]').value.trim().slice(0,60); if(n) o.name=n; o.cat=b.querySelector('[data-ct]').value.trim().slice(0,30); persist(); D.close(); renderML(); render(); };
  b.querySelector('[data-k=del]').onclick=async()=>{ if(!await okBox(`Padam menu "${o.name}"?`)) return; if(t==='q') Q=Q.filter(v=>v!==o); else M=M.filter(v=>v!==o); persist(); D.close(); renderML(); render(); };
  b.querySelector('[data-k=kira]').onclick=()=>{ D.close(); const nb=$('#nav [data-t="kos"]'); if(nb) nb.click();
    if(t==='q'){ cur=o.id; render(); }
    else { cur=null; mode='p'; render(); const f=$('#kosBox [data-qf]'); f.elements.name.value=o.name; if(o.price) f.elements.price.value=o.price; update();
      msg('Isi kos setiap bahan, kemudian Simpan. Kos dalam Senarai Menu akan ikut kiraan ini.'); }
    window.scrollTo(0,0); };
}
function wireML(box){
  box.addEventListener('click',e=>{
    const c=e.target.closest('[data-mc]'); if(c){ mlCat=c.dataset.mc; renderML(); return; }
    const a=e.target.closest('[data-ma]'); if(a){ a.dataset.ma==='add'?mlAdd():mlPaste(); return; }
    const n=e.target.closest('[data-mn]'); if(n){ mlMenu(n.closest('[data-row]').dataset.row); return; }
  });
  box.addEventListener('input',e=>{ const tr=e.target.closest('[data-row]'); if(tr&&e.target.dataset.mf) mlLive(tr); });
  box.addEventListener('change',e=>{
    if(e.target.matches('[data-msort]')){ mlSort=e.target.value; renderML(); return; }
    const tr=e.target.closest('[data-row]'), k=e.target.dataset.mf; if(!tr||!k) return;
    const {o}=mlFind(tr.dataset.row); if(!o) return; const v=e.target.value;
    o[k]=v===''?'':r2(Math.max(0,+v||0)); persist(); render(); mlPend=true; mlLater();
  });
  // susun semula jadual selepas selesai menaip (bila keluar dari kotak nombor)
  box.addEventListener('focusout',()=>mlLater());
  box.addEventListener('keydown',e=>{ if(e.key==='Enter'&&e.target.dataset&&e.target.dataset.mf){ e.target.blur(); } });
}

let ready=false;
window.addEventListener('alfaz:owner',()=>{
  if(ready) return; ready=true; fs=firebase.firestore();
  const nav=$('#nav'); if(nav&&!nav.querySelector('[data-t="kos"]')){ const b=document.createElement('button'); b.dataset.t='kos'; b.textContent='Kos & Untung'; nav.querySelector('[data-t="set"]').before(b); }
  const sec=document.createElement('section'); sec.id='t-kos'; sec.className='hide'; sec.innerHTML='<div class="card" id="kosBox"></div>';
  $('main').appendChild(sec); wire($('#kosBox')); render();
  if(nav&&!nav.querySelector('[data-t="menu"]')){ const b=document.createElement('button'); b.dataset.t='menu'; b.textContent='Senarai Menu'; nav.querySelector('[data-t="kos"]').before(b); }
  const sm=document.createElement('section'); sm.id='t-menu'; sm.className='hide'; sm.innerHTML='<div class="card" id="mlBox"></div>';
  $('main').appendChild(sm); wireML($('#mlBox')); renderML();
  fs.doc('state/kos').onSnapshot(s=>{
    if(s.metadata.hasPendingWrites||dirty) return;
    const d=s.data()||{}; Q=Array.isArray(d.q)?d.q:[]; M=Array.isArray(d.m)?d.m:[];
    const first=!loaded; loaded=true;
    const box=$('#kosBox'); if(first||!(box&&box.contains(document.activeElement))) render();
    const mb=$('#mlBox'); if(first||!(mb&&mb.contains(document.activeElement))) renderML();
  },e=>{ const b=$('#kosBox'); if(b) b.innerHTML='<div class="err">Tidak dapat memuatkan Kos &amp; Untung: '+E(e.message)+'</div>'; });
  if(location.hash==='#menu'){ const b=$('#nav [data-t="menu"]'); b&&b.click(); }
  if(location.hash==='#kos'){ const b=$('#nav [data-t="kos"]'); b&&b.click(); }
});
})();
