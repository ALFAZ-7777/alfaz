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

let fs=null, Q=[], loaded=false, cur=null, dirty=false, saveT=null, mode='b'; // mode: b=satu masakan, p=satu hidangan; // cur = id menu yang sedang diubah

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
function persist(){ dirty=true; clearTimeout(saveT); saveT=setTimeout(()=>{ fs.doc('state/kos').set({q:JSON.parse(JSON.stringify(Q))}).then(()=>{dirty=false;}).catch(e=>{ dirty=false; msg('Gagal simpan: '+(e.code==='permission-denied'?'tiada kebenaran':e.message),true); }); },300); }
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
    if(k==='del'){ const x=Q.find(v=>v.id===cur); if(!x||!await okBox(`Padam menu "${x.name}"?`)) return; Q=Q.filter(v=>v.id!==cur); cur=null; persist(); render(); msg('Menu dipadam.'); return; }
    const d=read(), nm=box.querySelector('[name=name]');
    if(!d.items.length){ msg('Isi sekurang-kurangnya satu bahan.',true); return; }
    if(!d.name){ nm.focus(); msg('Isi nama menu dahulu.',true); return; }
    let name=d.name;
    if(k==='upd'){ const x=Q.find(v=>v.id===cur); if(!x) return; Object.assign(x,d,{at:Date.now()}); }
    else { let i=2; while(Q.some(v=>v.name.toLowerCase()===name.toLowerCase())) name=d.name+' ('+(i++)+')'; Q.push({id:nid(),...d,name,at:Date.now()}); }
    // selepas simpan: borang dikosongkan untuk menu seterusnya
    cur=null; persist(); render(); msg(`✓ "${name}" disimpan. Isi menu seterusnya, atau tekan menu di bawah untuk ubah.`);
  });
}

let ready=false;
window.addEventListener('alfaz:owner',()=>{
  if(ready) return; ready=true; fs=firebase.firestore();
  const nav=$('#nav'); if(nav&&!nav.querySelector('[data-t="kos"]')){ const b=document.createElement('button'); b.dataset.t='kos'; b.textContent='Kos & Untung'; nav.querySelector('[data-t="set"]').before(b); }
  const sec=document.createElement('section'); sec.id='t-kos'; sec.className='hide'; sec.innerHTML='<div class="card" id="kosBox"></div>';
  $('main').appendChild(sec); wire($('#kosBox')); render();
  fs.doc('state/kos').onSnapshot(s=>{
    if(s.metadata.hasPendingWrites||dirty) return;
    const d=s.data()||{}; Q=Array.isArray(d.q)?d.q:[];
    const first=!loaded; loaded=true;
    const box=$('#kosBox'); if(first||!(box&&box.contains(document.activeElement))) render();
  },e=>{ const b=$('#kosBox'); if(b) b.innerHTML='<div class="err">Tidak dapat memuatkan Kos &amp; Untung: '+E(e.message)+'</div>'; });
  if(location.hash==='#kos'){ const b=$('#nav [data-t="kos"]'); b&&b.click(); }
});
})();
