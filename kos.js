/* Alfaz Sistem — Kos & Untung menu (admin sahaja).
   Data dalam Firestore state/kos (peraturan: pemilik sahaja):
   { set:{target,grab,fp,fixed,serv},
     bahan:[{id,name,unit,price,qty,yld,hist:[{d,c}]}],      // c = kos seunit (selepas susut)
     sub:[{id,name,out,unit,items:[{r:'b:id',q,u}]}],          // sub-resipi (sambal, kuah…)
     menu:[{id,name,cat,price,sold,pg,pf,items:[{r:'b:id'|'s:id',q,u}],hist:{'YYYY-MM':kos}}] } */
(function(){
'use strict';
if(!window.firebase||!window.FIREBASE_CONFIG) return;
const $=s=>document.querySelector(s);
const E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const RM=n=>'RM '+(+n||0).toLocaleString('ms-MY',{minimumFractionDigits:2,maximumFractionDigits:2});
const P=n=>(isFinite(n)?Math.round(n):0)+'%';
const r2=n=>Math.round((+n||0)*100)/100;
const nid=()=>Math.random().toString(36).slice(2,10);
const kl=()=>new Date(Date.now()+8*3600e3).toISOString();
const MON=['Jan','Feb','Mac','Apr','Mei','Jun','Jul','Ogo','Sep','Okt','Nov','Dis'];
const UNITS=['kg','g','L','ml','biji','ketul','keping','helai','pek','botol','tin','set','cawan','sudu'];
const FAC={kg:['m',1000],g:['m',1],L:['v',1000],ml:['v',1]};
const compat=u=>FAC[u]?Object.keys(FAC).filter(k=>FAC[k][0]===FAC[u][0]):[u];
const conv=(q,from,to)=>{ if(!from||from===to) return q; const a=FAC[from],b=FAC[to]; return a&&b&&a[0]===b[0]?q*a[1]/b[1]:NaN; };

const css=document.createElement('style');
css.textContent=`
#kosBox h2{margin:0;flex:1}
.ks-hd{display:flex;align-items:center;gap:8px;margin-bottom:10px;flex-wrap:wrap}
.ks-tabs{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-bottom:12px}
.ks-tabs button{padding:8px 4px;font-weight:600;font-size:14px}
.ks-tabs button.on{background:var(--pri);border-color:var(--pri);color:#fff}
.ks-kpi{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;text-align:center}
.ks-kpi div{background:var(--ok-soft,rgba(60,207,122,.12));border-radius:12px;padding:10px 4px}
.ks-kpi b{display:block;font-size:17px;font-variant-numeric:tabular-nums}
.ks-kpi span{font-size:12px;color:var(--muted)}
.ks-alert{background:var(--warn-soft,rgba(242,179,61,.15));color:var(--warn);border-radius:12px;padding:10px 12px;font-size:14px;margin-top:8px}
.ks-sec{font-size:12px;font-weight:700;letter-spacing:.04em;color:var(--muted);margin:16px 2px 6px}
.ks-q{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.ks-q>div{border-radius:12px;padding:10px;font-size:13px;border:1px solid var(--line)}
.ks-q b{display:block;font-size:15px;margin-bottom:2px}
.ks-q i{display:block;margin-top:4px}
.ks-q .st{background:rgba(60,207,122,.12)}.ks-q .kd{background:rgba(80,140,230,.13)}.ks-q .tt{background:rgba(242,179,61,.13)}.ks-q .lm{background:rgba(240,106,106,.13)}
.ks-it{border-top:1px solid var(--line);padding:10px 2px;display:grid;grid-template-columns:1fr auto;gap:2px 8px;cursor:pointer}
.ks-it:first-child{border-top:0}
.ks-it .nm{font-weight:700;min-width:0;overflow:hidden;text-overflow:ellipsis}
.ks-it .rm{font-weight:700;text-align:right;font-variant-numeric:tabular-nums}
.ks-it .sb{grid-column:1/-1;font-size:13px;color:var(--muted);display:flex;gap:4px 10px;flex-wrap:wrap;align-items:center}
.ks-bar{grid-column:1/-1;height:7px;border-radius:9px;background:var(--line);overflow:hidden;display:flex;margin-top:4px}
.ks-bar i{display:block}
.ks-list{border:1px solid var(--line);border-radius:14px;padding:0 12px}
.ks-chips{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px}
.ks-chips button{padding:5px 12px;border-radius:99px;font-size:13px}
.ks-chips button.on{background:var(--pri);border-color:var(--pri);color:#fff}
.ks-tot{background:var(--bg);border:1px solid var(--line);border-radius:12px;padding:10px 12px;display:grid;gap:4px;margin-top:10px;font-size:14px}
.ks-tot div{display:flex;justify-content:space-between;gap:8px}
.ks-tot b{font-variant-numeric:tabular-nums;text-align:right}
.ks-tot .big{font-size:17px;font-weight:700}
.ks-ln{display:grid;grid-template-columns:minmax(0,1fr) 74px 74px 34px;gap:6px;align-items:center;margin-bottom:6px}
.ks-ln input,.ks-ln select{padding:7px 6px;min-width:0}
.ks-ln .c{grid-column:1/-1;font-size:12px;color:var(--muted);margin:-4px 0 4px}
.ks-g2{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.ks-g3{display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px}
.ks-note{font-size:12px;color:var(--muted);margin-top:8px;line-height:1.5}
.ks-pos{color:var(--ok)}.ks-neg{color:var(--bad)}
#kosBox table td,#kosBox table th,#dlgBody .ks-t td,#dlgBody .ks-t th{padding:6px 4px}
.ks-t{width:100%;border-collapse:collapse;font-size:14px}.ks-t td,.ks-t th{border-top:1px solid var(--line);text-align:left}.ks-t th{color:var(--muted);font-size:12px;font-weight:600}.ks-t .n{text-align:right;font-variant-numeric:tabular-nums}
@media (max-width:560px){.ks-kpi b{font-size:15px}.ks-ln{grid-template-columns:minmax(0,1fr) 62px 64px 32px}}`;
document.head.appendChild(css);

let fs=null, K=null, tab='sum', cat='', sort='profit', saveT=null, loaded=false, dirty=false;
const DEF=()=>({set:{target:35,grab:'',fp:'',fixed:'',serv:''},bahan:[],sub:[],menu:[]});
const S=()=>K.set;

/* ---------- Kiraan ---------- */
const bById=id=>K.bahan.find(x=>x.id===id), sById=id=>K.sub.find(x=>x.id===id);
// kos seunit bahan (selepas % hasil). ov = {idBahan: kosGanti} untuk banding harga lama
function bCpu(b,ov){ if(ov&&ov[b.id]!=null) return ov[b.id]; const q=+b.qty, p=+b.price, y=(+b.yld||100)/100; return q>0&&y>0?p/q/y:0; }
function sCpu(s,ov){ const out=+s.out; if(!(out>0)) return 0; return (s.items||[]).reduce((a,l)=>a+lineCost(l,ov,true),0)/out; }
function src(r,noSub){ if(!r) return null; const [t,id]=r.split(':');
  if(t==='b'){ const b=bById(id); return b?{name:b.name,unit:b.unit,cpu:ov=>bCpu(b,ov),sub:false,b}:null; }
  if(t==='s'&&!noSub){ const s=sById(id); return s?{name:s.name,unit:s.unit,cpu:ov=>sCpu(s,ov),sub:true,s}:null; }
  return null; }
function lineCost(l,ov,noSub){ const x=src(l.r,noSub); if(!x) return 0; const q=conv(+l.q||0,l.u||x.unit,x.unit); return isFinite(q)?q*x.cpu(ov):0; }
const mCost=(m,ov)=>(m.items||[]).reduce((a,l)=>a+lineCost(l,ov),0);
const totSold=()=>K.menu.reduce((a,m)=>a+(+m.sold||0),0);
// kos tetap sebulan: tetapan, atau auto dari Kewangan bulan lepas (keluar, kecuali bahan mentah & zakat)
function autoFixed(){ const rows=window.alfazCashRows?window.alfazCashRows():[]; const d=new Date(Date.now()+8*3600e3); d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth()-1); const m=d.toISOString().slice(0,7);
  return {m,amt:rows.filter(r=>r.type==='out'&&String(r.date||'').startsWith(m)&&!['Bahan mentah','Zakat'].includes(r.cat)).reduce((a,r)=>a+(+r.amt||0),0)}; }
const fixedM=()=>S().fixed!==''&&S().fixed!=null?+S().fixed:autoFixed().amt;
const servM=()=>S().serv!==''&&S().serv!=null?+S().serv:totSold();
const fixedPer=()=>{ const s=servM(); return s>0?fixedM()/s:0; };
function stat(m){ const cost=mCost(m), price=+m.price||0, cm=price-cost, fp=fixedPer();
  return {cost,price,cm,pct:price>0?cost/price*100:0,net:cm-fp,fp,sold:+m.sold||0}; }
const tgt=()=>Math.max(1,+S().target||35);
const sugPrice=c=>Math.ceil(c/(tgt()/100)*10)/10;
const used=(kind,id)=>{ const r=kind+':'+id; return [...K.menu.filter(m=>(m.items||[]).some(l=>l.r===r)),...(kind==='b'?K.sub.filter(s=>(s.items||[]).some(l=>l.r===r)):[])]; };

/* ---------- Simpan ---------- */
function persist(){
  const mo=kl().slice(0,7);
  K.menu.forEach(m=>{ m.hist=m.hist||{}; const c=r2(mCost(m)); if(m.hist[mo]!==c) m.hist[mo]=c; const ks=Object.keys(m.hist).sort(); while(ks.length>18) delete m.hist[ks.shift()]; });
  dirty=true; clearTimeout(saveT); saveT=setTimeout(()=>{ fs.doc('state/kos').set(JSON.parse(JSON.stringify(K))).then(()=>{ dirty=false; }).catch(e=>{ dirty=false; const n=$('#kosErr'); if(n) n.textContent='Gagal simpan: '+(e.code==='permission-denied'?'tiada kebenaran':e.message); }); },500);
}
function setBahanPrice(b){ const c=r2x(bCpu(b)); b.hist=b.hist||[]; const last=b.hist[b.hist.length-1]; if(!last||Math.abs(last.c-c)>1e-6){ b.hist.push({d:kl().slice(0,10),c}); if(b.hist.length>24) b.hist.shift(); } }
const r2x=n=>Math.round(n*1e4)/1e4;

/* ---------- Paparan ---------- */
function render(){
  const box=$('#kosBox'); if(!box) return;
  if(!loaded){ box.innerHTML='<div class="muted">Memuatkan…</div>'; return; }
  const T=[['sum','Ringkasan'],['menu','Menu'],['bahan','Bahan'],['set','Tetapan']];
  box.innerHTML=`<div class="ks-hd"><h2>💰 Kos &amp; Untung</h2><span class="tag pri">Admin sahaja</span></div>
    <div class="ks-tabs">${T.map(([k,l])=>`<button type="button" class="btn ${tab===k?'on':''}" data-tab="${k}">${l}</button>`).join('')}</div>
    <div id="kosErr" style="color:var(--bad);font-size:13px"></div>
    <div data-body>${tab==='sum'?vSum():tab==='menu'?vMenu():tab==='bahan'?vBahan():vSet()}</div>`;
}
function vSum(){
  if(!K.menu.length) return `<div class="empty">Belum ada menu.<br><span class="muted">Mula di tab <b>Bahan</b> (isi harga bahan), kemudian tab <b>Menu</b>.</span></div>`;
  const st=K.menu.map(m=>({m,...stat(m)})), sold=st.reduce((a,x)=>a+x.sold,0);
  const gp=st.reduce((a,x)=>a+x.sold*x.cm,0), rev=st.reduce((a,x)=>a+x.sold*x.price,0), cst=st.reduce((a,x)=>a+x.sold*x.cost,0);
  const avgPct=sold?(rev?cst/rev*100:0):st.reduce((a,x)=>a+x.pct,0)/st.length;
  const avgCm=sold?gp/sold:st.reduce((a,x)=>a+x.cm,0)/st.length, fx=fixedM();
  const be=avgCm>0&&fx>0?Math.ceil(fx/avgCm/30):null;
  let h=`<div class="ks-kpi"><div><b>${sold?RM(gp):'—'}</b><span>Untung kasar / bulan</span></div><div><b style="color:${avgPct>tgt()?'var(--bad)':'inherit'}">${P(avgPct)}</b><span>Purata kos makanan</span></div><div><b>${be??'—'}</b><span>Pulang modal / hari</span></div></div>`;
  if(!sold) h+=`<div class="ks-note">ⓘ Isi <b>jualan sebulan</b> di setiap menu untuk kira untung sebulan &amp; prestasi menu.</div>`;
  if(be) h+=`<div class="ks-note">Pulang modal: kos tetap ${RM(fx)} sebulan ÷ untung purata ${RM(avgCm)} sehidangan ÷ 30 hari = <b>${be} hidangan sehari</b>${sold?` (sekarang ±${Math.round(sold/30)} sehari)`:''}.</div>`;
  // amaran harga bahan naik (45 hari)
  const lim=new Date(Date.now()-45*864e5).toISOString().slice(0,10);
  K.bahan.forEach(b=>{ const H=b.hist||[]; if(H.length<2) return; const a=H[H.length-2], z=H[H.length-1]; if(z.d<lim||!(z.c>a.c*1.03)) return;
    const ov={[b.id]:a.c}, aff=K.menu.map(m=>({m,d:mCost(m)-mCost(m,ov)})).filter(x=>x.d>0.0005);
    h+=`<div class="ks-alert">⚠ Harga <b>${E(b.name)}</b> naik ${P((z.c/a.c-1)*100)} (${RM(a.c)} → ${RM(z.c)}/${E(b.unit)}, ${E(z.d.slice(8,10)+'/'+z.d.slice(5,7))}).${aff.length?` ${aff.length} menu terkesan, untung turun ${aff.length>1?'sehingga ':''}${RM(Math.max(...aff.map(x=>x.d)))} sehidangan.`:''}</div>`; });
  const hi=st.filter(x=>x.price>0&&x.pct>tgt()).sort((a,b)=>b.pct-a.pct);
  if(hi.length) h+=`<div class="ks-sec">⚠ KOS MELEBIHI SASARAN ${tgt()}%</div><div class="ks-list">${hi.map(x=>`<div class="ks-it" data-open="${x.m.id}"><div class="nm">${E(x.m.name)}</div><div class="rm ks-neg">${P(x.pct)}</div><div class="sb">Harga ${RM(x.price)} · cadangan ≥ <b>${RM(sugPrice(x.cost))}</b></div></div>`).join('')}</div>`;
  const sl=st.filter(x=>x.sold>0);
  if(sl.length){
    const avgSh=1/sl.length, wcm=gp/sold, Q={st:[],kd:[],tt:[],lm:[]};
    sl.forEach(x=>{ const pop=x.sold/sold>=0.7*avgSh, pro=x.cm>=wcm; Q[pop&&pro?'st':pop?'kd':pro?'tt':'lm'].push(x.m.name); });
    const q=(k,t,d,a)=>`<div class="${k}"><b>${t}</b>${d}<br><span class="muted">${Q[k].length?Q[k].map(E).join(', '):'—'}</span><i>${a}</i></div>`;
    h+=`<div class="ks-sec">⭐ PRESTASI MENU (JUALAN SEBULAN)</div><div class="ks-q">${q('st','⭐ Bintang','Laku &amp; untung tinggi','Kekalkan')}${q('kd','🐎 Kuda kerja','Laku, untung rendah','Naik harga / kurang kos')}${q('tt','❓ Teka-teki','Untung tinggi, kurang laku','Promosi')}${q('lm','🐕 Lemah','Kurang laku &amp; untung','Fikir buang')}</div>
      <table class="ks-t" style="margin-top:10px"><tr><th>Menu</th><th class="n">Jual/bln</th><th class="n">Untung/unit</th><th class="n">Jumlah</th></tr>${sl.sort((a,b)=>b.sold*b.cm-a.sold*a.cm).map(x=>`<tr data-open="${x.m.id}" style="cursor:pointer"><td>${E(x.m.name)}</td><td class="n">${x.sold.toLocaleString('ms-MY')}</td><td class="n">${x.cm.toFixed(2)}</td><td class="n"><b>${Math.round(x.sold*x.cm).toLocaleString('ms-MY')}</b></td></tr>`).join('')}</table>`;
  }
  return h;
}
function item(m){ const x=stat(m), bad=x.price>0&&x.pct>tgt(), c=Math.min(100,Math.max(0,x.pct));
  return `<div class="ks-it" data-open="${m.id}"><div class="nm">${E(m.name)}</div><div class="rm">${RM(x.price)}</div>
    <div class="sb"><span>Kos ${RM(x.cost)}</span><span class="${x.cm>=0?'ks-pos':'ks-neg'}">Untung ${RM(x.cm)}</span><span class="tag ${bad?'bad':'ok'}">${bad?'⚠ ':''}Kos ${P(x.pct)}</span>${x.sold?`<span>· ${x.sold}/bln</span>`:''}${m.cat?`<span>· ${E(m.cat)}</span>`:''}</div>
    <div class="ks-bar"><i style="width:${c}%;background:${bad?'var(--bad)':'var(--warn)'}"></i><i style="width:${100-c}%;background:var(--ok)"></i></div></div>`; }
function vMenu(){
  const cats=[...new Set(K.menu.map(m=>m.cat).filter(Boolean))].sort();
  if(cat&&!cats.includes(cat)) cat='';
  let L=K.menu.filter(m=>!cat||m.cat===cat).map(m=>({m,s:stat(m)}));
  L.sort(sort==='pct'?(a,b)=>b.s.pct-a.s.pct:sort==='name'?(a,b)=>a.m.name.localeCompare(b.m.name,'ms'):(a,b)=>b.s.cm-a.s.cm);
  return `<div class="row" style="margin-bottom:8px;gap:8px"><button type="button" class="btn pri" data-new="menu">+ Tambah menu</button>
      <select data-sort style="width:auto;margin-left:auto" aria-label="Susun"><option value="profit" ${sort==='profit'?'selected':''}>Untung tertinggi</option><option value="pct" ${sort==='pct'?'selected':''}>Kos % tertinggi</option><option value="name" ${sort==='name'?'selected':''}>Nama</option></select></div>
    ${cats.length?`<div class="ks-chips"><button type="button" class="btn ${!cat?'on':''}" data-cat="">Semua</button>${cats.map(c=>`<button type="button" class="btn ${cat===c?'on':''}" data-cat="${E(c)}">${E(c)}</button>`).join('')}</div>`:''}
    <div class="muted" style="font-size:13px;margin-bottom:6px">Sasaran kos makanan: ≤ ${tgt()}% · tekan menu untuk butiran</div>
    ${L.length?`<div class="ks-list">${L.map(x=>item(x.m)).join('')}</div>`:`<div class="empty">Belum ada menu.${K.bahan.length?'':'<br><span class="muted">Isi harga bahan di tab <b>Bahan</b> dahulu.</span>'}</div>`}`;
}
function vBahan(){
  const bl=[...K.bahan].sort((a,b)=>a.name.localeCompare(b.name,'ms')), sl=[...K.sub].sort((a,b)=>a.name.localeCompare(b.name,'ms'));
  return `<div class="row" style="gap:8px;margin-bottom:8px"><button type="button" class="btn pri" data-new="bahan">+ Tambah bahan</button><button type="button" class="btn" data-imp="1">⇩ Ambil nama dari Closing</button></div>
    ${bl.length?`<div class="ks-list">${bl.map(b=>{ const H=b.hist||[], up=H.length>1&&H[H.length-1].c>H[H.length-2].c*1.001, dn=H.length>1&&H[H.length-1].c<H[H.length-2].c*0.999;
      return `<div class="ks-it" data-eb="${b.id}"><div class="nm">${E(b.name)}</div><div class="rm">${+b.price>0?RM(bCpu(b))+'<span class="muted" style="font-weight:400">/'+E(b.unit)+'</span>':'<span class="tag warn">Isi harga</span>'}</div>
        <div class="sb">${+b.price>0?`<span>Beli ${RM(b.price)} / ${E(b.qty)} ${E(b.unit)}</span>`:''}${(+b.yld||100)<100?`<span>· hasil ${E(b.yld)}%</span>`:''}${up?'<span class="tag bad">▲ naik</span>':dn?'<span class="tag ok">▼ turun</span>':''}<span>· guna dalam ${used('b',b.id).length}</span></div></div>`;}).join('')}</div>`:'<div class="empty">Belum ada bahan.</div>'}
    <div class="ks-sec">🍳 SUB-RESIPI (sambal, kuah, air gula…)</div>
    <div class="row" style="margin-bottom:8px"><button type="button" class="btn" data-new="sub">+ Sub-resipi</button></div>
    ${sl.length?`<div class="ks-list">${sl.map(s=>`<div class="ks-it" data-es="${s.id}"><div class="nm">${E(s.name)}</div><div class="rm">${RM(sCpu(s))}<span class="muted" style="font-weight:400">/${E(s.unit)}</span></div><div class="sb"><span>Seperiuk ${RM(sCpu(s)*(+s.out||0))} → hasil ${E(s.out)} ${E(s.unit)}</span><span>· guna dalam ${used('s',s.id).length} menu</span></div></div>`).join('')}</div>`:'<div class="muted" style="font-size:13px">Tiada. Guna untuk bahan yang dimasak dahulu dalam kuantiti besar.</div>'}
    <div class="ks-note">Bila harga bahan dikemas kini, kos &amp; untung semua menu yang menggunakannya berubah automatik. Harga lama disimpan untuk amaran kenaikan harga.</div>`;
}
function vSet(){ const af=autoFixed(), s=S(), ts=totSold();
  return `<form data-setf class="ks-g2">
    <div><label>Sasaran kos makanan (%)</label><input name="target" type="number" min="1" max="100" step="1" value="${E(s.target)}"></div><div></div>
    <div><label>Komisen Grab (%)</label><input name="grab" type="number" min="0" max="100" step="0.1" value="${E(s.grab)}" placeholder="kosong = tak jual"></div>
    <div><label>Komisen Foodpanda (%)</label><input name="fp" type="number" min="0" max="100" step="0.1" value="${E(s.fp)}" placeholder="kosong = tak jual"></div>
    <div><label>Kos tetap sebulan (RM)</label><input name="fixed" type="number" min="0" step="0.01" value="${E(s.fixed)}" placeholder="auto: ${af.amt.toFixed(2)}"></div>
    <div><label>Hidangan sebulan</label><input name="serv" type="number" min="0" step="1" value="${E(s.serv)}" placeholder="auto: ${ts}"></div></form>
    <div class="ks-tot"><div><span>Kos tetap sebulan</span><b>${RM(fixedM())}</b></div><div><span>Hidangan sebulan</span><b>${servM().toLocaleString('ms-MY')}</b></div><div class="big"><span>Kos tetap sehidangan</span><b>${RM(fixedPer())}</b></div></div>
    <div class="ks-note">• <b>Kos tetap auto</b> = semua duit keluar di Kewangan bulan ${MON[+af.m.slice(5)-1]} ${af.m.slice(0,4)} (gaji, sewa, utiliti, gas…) <b>kecuali</b> bahan mentah &amp; zakat. Kosongkan untuk guna auto.<br>
      • <b>Hidangan auto</b> = jumlah "jualan sebulan" semua menu.<br>• Komisen Grab / Foodpanda: isi untuk tunjuk untung ikut saluran.</div>`;
}

/* ---------- Tetingkap ---------- */
const dlg=()=>document.getElementById('dlg'), body=()=>document.getElementById('dlgBody');
function open(html){ body().innerHTML=html; if(!dlg().open) dlg().showModal(); body().scrollTop=0; }
function optRefs(cur,noSub){ const b=[...K.bahan].sort((x,y)=>x.name.localeCompare(y.name,'ms')), s=[...K.sub].sort((x,y)=>x.name.localeCompare(y.name,'ms'));
  return `<option value="">— pilih —</option><optgroup label="Bahan">${b.map(x=>`<option value="b:${x.id}" ${cur==='b:'+x.id?'selected':''}>${E(x.name)} (${E(x.unit)})</option>`).join('')}</optgroup>${!noSub&&s.length?`<optgroup label="Sub-resipi">${s.map(x=>`<option value="s:${x.id}" ${cur==='s:'+x.id?'selected':''}>🍳 ${E(x.name)} (${E(x.unit)})</option>`).join('')}</optgroup>`:''}`; }
function lnHTML(l,noSub){ const x=src(l.r,noSub), us=x?compat(x.unit):[''];
  return `<div class="ks-ln" data-ln><select data-r aria-label="Bahan">${optRefs(l.r,noSub)}</select><input data-q type="number" min="0" step="any" inputmode="decimal" value="${E(l.q??'')}" placeholder="Guna" aria-label="Kuantiti">
    <select data-u aria-label="Unit">${us.map(u=>`<option ${u===(l.u||x?.unit)?'selected':''}>${E(u)}</option>`).join('')}</select><button type="button" class="btn sm bad" data-rm aria-label="Buang">✕</button><div class="c" data-c></div></div>`; }
function readLines(noSub){ return [...body().querySelectorAll('[data-ln]')].map(d=>({r:d.querySelector('[data-r]').value,q:+d.querySelector('[data-q]').value||0,u:d.querySelector('[data-u]').value})).filter(l=>l.r); }
function wireLines(noSub,upd){
  const B=body().querySelector('form');
  B.querySelector('[data-add]').onclick=()=>{ B.querySelector('[data-lines]').insertAdjacentHTML('beforeend',lnHTML({},noSub)); upd(); };
  B.addEventListener('change',e=>{ const ln=e.target.closest('[data-ln]'); if(ln&&e.target.matches('[data-r]')){ const x=src(e.target.value,noSub), us=x?compat(x.unit):['']; ln.querySelector('[data-u]').innerHTML=us.map(u=>`<option ${u===x?.unit?'selected':''}>${E(u)}</option>`).join(''); } upd(); });
  B.addEventListener('input',upd);
  B.addEventListener('click',e=>{ const b=e.target.closest('[data-rm]'); if(b){ b.closest('[data-ln]').remove(); upd(); } });
  upd();
}
function lineCosts(noSub){ let t=0; body().querySelectorAll('[data-ln]').forEach(d=>{ const l={r:d.querySelector('[data-r]').value,q:+d.querySelector('[data-q]').value||0,u:d.querySelector('[data-u]').value}; const c=lineCost(l,null,noSub); t+=c; d.querySelector('[data-c]').textContent=l.r&&l.q?'= '+RM(c):''; }); return t; }

// Butiran menu
function menuView(id){
  const m=K.menu.find(x=>x.id===id); if(!m) return; const x=stat(m), s=S();
  const rows=(m.items||[]).map(l=>{ const sr=src(l.r); return `<tr><td>${sr?(sr.sub?'🍳 ':'')+E(sr.name):'<span class="ks-neg">(dibuang)</span>'}${sr&&!sr.sub&&(+sr.b.yld||100)<100?` <span class="muted" style="font-size:12px">(hasil ${E(sr.b.yld)}%)</span>`:''}</td><td class="n">${E(l.q)} ${E(l.u||sr?.unit||'')}</td><td class="n">${lineCost(l).toFixed(2)}</td></tr>`; }).join('');
  const ch=[['Kedai',x.price,0]]; if(s.grab!==''&&s.grab!=null) ch.push(['Grab',+m.pg||x.price,+s.grab]); if(s.fp!==''&&s.fp!=null) ch.push(['Foodpanda',+m.pf||x.price,+s.fp]);
  const H=Object.entries(m.hist||{}).sort((a,b)=>a[0].localeCompare(b[0])), h0=H[0], hz=H[H.length-1];
  const tries=[-0.5,0,0.5,1].map(d=>r2(x.price+d)).filter(p=>p>0);
  open(`<h2 style="margin:0 0 4px">${E(m.name)}</h2>${m.cat?`<span class="tag pri">${E(m.cat)}</span>`:''}${x.sold?` <span class="muted" style="font-size:13px">· jual ±${x.sold}/bulan</span>`:''}
    <table class="ks-t" style="margin-top:10px"><tr><th>Bahan</th><th class="n">Guna</th><th class="n">Kos</th></tr>${rows||'<tr><td colspan="3" class="muted">Tiada bahan.</td></tr>'}</table>
    <div class="ks-tot"><div><span>Kos bahan</span><b>${RM(x.cost)}</b></div>${x.fp?`<div><span>+ Kos tetap sehidangan</span><b>${RM(x.fp)}</b></div>`:''}<div><span>Harga jual</span><b>${RM(x.price)}</b></div>
      <div${x.fp?'':' class="big"'}><span>Untung kasar (tolak bahan)</span><b class="${x.cm>=0?'ks-pos':'ks-neg'}">${RM(x.cm)} · ${P(x.price?x.cm/x.price*100:0)}</b></div>
      ${x.fp?`<div class="big"><span>Untung bersih</span><b class="${x.net>=0?'ks-pos':'ks-neg'}">${RM(x.net)} · ${P(x.price?x.net/x.price*100:0)}</b></div>`:''}</div>
    ${x.price>0&&x.pct>tgt()?`<div class="ks-alert">⚠ Kos ${P(x.pct)} melebihi sasaran ${tgt()}%. Harga jual patut sekurang-kurangnya <b>${RM(sugPrice(x.cost))}</b>.</div>`:x.cost>0?`<div class="ks-note">💡 Harga minimum untuk kos ${tgt()}%: <b>${RM(sugPrice(x.cost))}</b></div>`:''}
    ${ch.length>1?`<div class="ks-sec">IKUT SALURAN JUALAN</div><table class="ks-t">${ch.map(([n,p,c])=>{ const u=p*(1-c/100)-x.cost; return `<tr><td>${n} (${RM(p)}${c?`, komisen ${c}%`:''})</td><td class="n"><b class="${u>=0?'ks-pos':'ks-neg'}">${RM(u)}</b></td><td class="n">${P(p?u/p*100:0)}</td></tr>`; }).join('')}</table>`:''}
    ${x.price>0?`<div class="ks-sec">CUBA HARGA LAIN → UNTUNG${x.fp?' BERSIH':''}</div><div class="ks-chips">${tries.map(p=>`<span class="tag ${p===x.price?'ok':''}" style="font-size:13px;padding:5px 10px;border:1px solid var(--line)">${RM(p)} → ${RM(p-x.cost-x.fp)}</span>`).join('')}</div>`:''}
    ${H.length>1&&h0[1]!==hz[1]?`<div class="ks-note">🕘 Sejarah kos: ${MON[+h0[0].slice(5)-1]} ${RM(h0[1])} → ${MON[+hz[0].slice(5)-1]} ${RM(hz[1])} (${hz[1]>=h0[1]?'+':''}${P((hz[1]/h0[1]-1)*100)})</div>`:''}
    <div class="row" style="margin-top:14px;gap:8px"><button type="button" class="btn pri" data-k="edit">Ubah</button><button type="button" class="btn" data-k="dup">Salin</button><button type="button" class="btn bad" data-k="del">Padam</button><button type="button" class="btn" style="margin-left:auto" data-k="x">Tutup</button></div>`);
  body().querySelector('[data-k="edit"]').onclick=()=>menuEdit(id);
  body().querySelector('[data-k="dup"]').onclick=()=>{ const c=JSON.parse(JSON.stringify(m)); c.id=nid(); c.name=m.name+' (salinan)'; c.hist={}; K.menu.push(c); persist(); render(); menuEdit(c.id); };
  body().querySelector('[data-k="del"]').onclick=async()=>{ if(!await okBox(`Padam menu "${m.name}"?`)) return; K.menu=K.menu.filter(v=>v.id!==id); persist(); dlg().close(); render(); };
  body().querySelector('[data-k="x"]').onclick=()=>dlg().close();
}
function menuEdit(id){
  const m=id?K.menu.find(x=>x.id===id):{name:'',cat:'',price:'',sold:'',items:[{}]}; if(!m) return; const s=S();
  const cats=[...new Set(K.menu.map(v=>v.cat).filter(Boolean))];
  open(`<h2 style="margin:0 0 10px">${id?'Ubah menu':'Menu baru'}</h2><form data-mf>
    <label>Nama menu</label><input name="name" required maxlength="60" value="${E(m.name)}" placeholder="cth: Nasi Lemak Ayam">
    <div class="ks-g2"><div><label>Harga jual (RM)</label><input name="price" type="number" min="0" step="0.01" inputmode="decimal" required value="${E(m.price)}"></div>
      <div><label>Kategori</label><input name="cat" list="ksCats" maxlength="30" value="${E(m.cat||'')}" placeholder="cth: Makanan"><datalist id="ksCats">${cats.map(c=>`<option value="${E(c)}">`).join('')}</datalist></div>
      <div><label>Jualan sebulan (anggaran)</label><input name="sold" type="number" min="0" step="1" inputmode="numeric" value="${E(m.sold??'')}" placeholder="cth: 900"></div>
      ${s.grab!==''&&s.grab!=null?`<div><label>Harga Grab (RM)</label><input name="pg" type="number" min="0" step="0.01" value="${E(m.pg??'')}" placeholder="sama"></div>`:'<div></div>'}
      ${s.fp!==''&&s.fp!=null?`<div><label>Harga Foodpanda (RM)</label><input name="pf" type="number" min="0" step="0.01" value="${E(m.pf??'')}" placeholder="sama"></div>`:''}</div>
    <div class="ks-sec">BAHAN UNTUK SATU HIDANGAN</div>
    ${K.bahan.length?'':'<div class="ks-alert">Belum ada bahan. Tambah di tab <b>Bahan</b> dahulu.</div>'}
    <div data-lines>${(m.items&&m.items.length?m.items:[{}]).map(l=>lnHTML(l)).join('')}</div>
    <button type="button" class="btn sm" data-add>+ Baris bahan</button>
    <div class="ks-tot"><div><span>Kos bahan</span><b data-tc></b></div><div class="big"><span>Untung</span><b data-tu></b></div></div>
    <div class="row" style="margin-top:14px;gap:8px"><button class="btn pri">Simpan</button><button type="button" class="btn" data-k="x">Batal</button></div></form>`);
  const f=body().querySelector('[data-mf]');
  const upd=()=>{ const c=lineCosts(), p=+f.elements.price.value||0; body().querySelector('[data-tc]').textContent=RM(c)+(p?' · '+P(c/p*100):''); const u=body().querySelector('[data-tu]'); u.textContent=RM(p-c); u.className=p-c>=0?'ks-pos':'ks-neg'; };
  wireLines(false,upd);
  body().querySelector('[data-k="x"]').onclick=()=>id?menuView(id):dlg().close();
  f.onsubmit=e=>{ e.preventDefault(); const v=f.elements;
    const o={...m,name:v.name.value.trim().slice(0,60),price:r2(v.price.value),cat:v.cat.value.trim().slice(0,30),sold:v.sold.value===''?'':Math.max(0,Math.round(+v.sold.value)),items:readLines()};
    if(v.pg) o.pg=v.pg.value===''?'':r2(v.pg.value); if(v.pf) o.pf=v.pf.value===''?'':r2(v.pf.value);
    if(!o.name) return;
    if(id) Object.assign(m,o); else { o.id=nid(); o.hist={}; K.menu.push(o); }
    persist(); render(); menuView(id||o.id); };
}
function bahanEdit(id,pre){
  const b=id?bById(id):{name:pre||'',unit:'kg',price:'',qty:'',yld:100}; if(!b) return;
  const H=(b.hist||[]).slice().reverse(), u=used('b',b.id||'-');
  open(`<h2 style="margin:0 0 10px">${id?'Ubah bahan':'Bahan baru'}</h2><form data-bf>
    <label>Nama bahan</label><input name="name" required maxlength="60" value="${E(b.name)}" placeholder="cth: Beras">
    <div class="ks-g3"><div><label>Harga beli (RM)</label><input name="price" type="number" min="0" step="0.01" inputmode="decimal" value="${E(b.price)}" placeholder="35.00"></div>
      <div><label>Untuk berapa</label><input name="qty" type="number" min="0" step="any" inputmode="decimal" value="${E(b.qty)}" placeholder="10"></div>
      <div><label>Unit</label><select name="unit">${UNITS.map(x=>`<option ${x===b.unit?'selected':''}>${x}</option>`).join('')}</select></div></div>
    <label>% hasil boleh guna (selepas siang / buang kulit)</label><input name="yld" type="number" min="1" max="100" step="1" value="${E(b.yld||100)}">
    <div class="ks-tot"><div class="big"><span>Kos seunit</span><b data-cpu></b></div></div>
    ${u.length?`<div class="ks-note">Digunakan dalam: ${u.map(x=>E(x.name)).join(', ')}</div>`:''}
    ${H.length>1?`<div class="ks-sec">SEJARAH HARGA</div><table class="ks-t">${H.slice(0,8).map(h=>`<tr><td>${E(h.d.slice(8,10)+'/'+h.d.slice(5,7)+'/'+h.d.slice(0,4))}</td><td class="n">${RM(h.c)}/${E(b.unit)}</td></tr>`).join('')}</table>`:''}
    <div class="row" style="margin-top:14px;gap:8px"><button class="btn pri">Simpan</button>${id?'<button type="button" class="btn bad" data-k="del">Padam</button>':''}<button type="button" class="btn" style="margin-left:auto" data-k="x">Batal</button></div></form>`);
  const f=body().querySelector('[data-bf]');
  const upd=()=>{ const t={price:f.elements.price.value,qty:f.elements.qty.value,yld:f.elements.yld.value}; body().querySelector('[data-cpu]').textContent=+t.price>0&&+t.qty>0?RM(bCpu(t))+' / '+f.elements.unit.value:'—'; };
  f.addEventListener('input',upd); f.addEventListener('change',upd); upd();
  body().querySelector('[data-k="x"]').onclick=()=>dlg().close();
  const del=body().querySelector('[data-k="del"]');
  if(del) del.onclick=async()=>{ if(!await okBox(`Padam bahan "${b.name}"?${u.length?`\n\nIa digunakan dalam ${u.length} menu/sub-resipi — baris itu akan jadi kosong.`:''}`)) return; K.bahan=K.bahan.filter(x=>x.id!==id); persist(); dlg().close(); render(); };
  f.onsubmit=e=>{ e.preventDefault(); const v=f.elements, nu=v.unit.value;
    const o={name:v.name.value.trim().slice(0,60),unit:nu,price:v.price.value===''?'':r2(v.price.value),qty:v.qty.value===''?'':+v.qty.value,yld:Math.min(100,Math.max(1,+v.yld.value||100))};
    if(!o.name) return;
    if(K.bahan.some(x=>x.id!==id&&x.name.toLowerCase()===o.name.toLowerCase())){ v.name.setCustomValidity('Nama bahan sudah ada'); v.name.reportValidity(); v.name.oninput=()=>v.name.setCustomValidity(''); return; }
    let t=b; if(id){ if(b.unit!==nu&&!compat(b.unit).includes(nu)){ [...K.menu,...K.sub].forEach(m=>(m.items||[]).forEach(l=>{ if(l.r==='b:'+id) l.u=nu; })); } Object.assign(b,o); }
    else { t={id:nid(),...o,hist:[]}; K.bahan.push(t); }
    if(+t.price>0&&+t.qty>0) setBahanPrice(t);
    persist(); dlg().close(); render(); };
}
function subEdit(id){
  const s=id?sById(id):{name:'',out:'',unit:'kg',items:[{}]}; if(!s) return; const u=used('s',s.id||'-');
  open(`<h2 style="margin:0 0 10px">${id?'Ubah sub-resipi':'Sub-resipi baru'}</h2><form data-sf>
    <label>Nama</label><input name="name" required maxlength="60" value="${E(s.name)}" placeholder="cth: Sambal">
    <div class="ks-g2"><div><label>Hasil seperiuk</label><input name="out" type="number" min="0" step="any" required value="${E(s.out)}" placeholder="3"></div>
      <div><label>Unit hasil</label><select name="unit">${UNITS.map(x=>`<option ${x===s.unit?'selected':''}>${x}</option>`).join('')}</select></div></div>
    <div class="ks-sec">BAHAN SEPERIUK</div>
    <div data-lines>${(s.items&&s.items.length?s.items:[{}]).map(l=>lnHTML(l,true)).join('')}</div>
    <button type="button" class="btn sm" data-add>+ Baris bahan</button>
    <div class="ks-tot"><div><span>Kos seperiuk</span><b data-tc></b></div><div class="big"><span>Kos seunit hasil</span><b data-tu></b></div></div>
    ${u.length?`<div class="ks-note">Digunakan dalam: ${u.map(x=>E(x.name)).join(', ')}</div>`:''}
    <div class="row" style="margin-top:14px;gap:8px"><button class="btn pri">Simpan</button>${id?'<button type="button" class="btn bad" data-k="del">Padam</button>':''}<button type="button" class="btn" style="margin-left:auto" data-k="x">Batal</button></div></form>`);
  const f=body().querySelector('[data-sf]');
  const upd=()=>{ const c=lineCosts(true), o=+f.elements.out.value; body().querySelector('[data-tc]').textContent=RM(c); body().querySelector('[data-tu]').textContent=o>0?RM(c/o)+' / '+f.elements.unit.value:'—'; };
  wireLines(true,upd);
  body().querySelector('[data-k="x"]').onclick=()=>dlg().close();
  const del=body().querySelector('[data-k="del"]');
  if(del) del.onclick=async()=>{ if(!await okBox(`Padam sub-resipi "${s.name}"?${u.length?`\n\nIa digunakan dalam ${u.length} menu — baris itu akan jadi kosong.`:''}`)) return; K.sub=K.sub.filter(x=>x.id!==id); persist(); dlg().close(); render(); };
  f.onsubmit=e=>{ e.preventDefault(); const v=f.elements, nu=v.unit.value;
    const o={name:v.name.value.trim().slice(0,60),out:+v.out.value||0,unit:nu,items:readLines(true)};
    if(!o.name||!(o.out>0)) return;
    if(id){ if(s.unit!==nu&&!compat(s.unit).includes(nu)) K.menu.forEach(m=>(m.items||[]).forEach(l=>{ if(l.r==='s:'+id) l.u=nu; })); Object.assign(s,o); }
    else K.sub.push({id:nid(),...o});
    persist(); dlg().close(); render(); };
}
async function importClosing(){
  const B=$('#kosBox [data-imp]'); if(B){ B.disabled=true; B.textContent='Memuatkan…'; }
  try{ const q=await fs.collection('bahan').get(); const have=new Set(K.bahan.map(b=>b.name.toLowerCase())); let n=0;
    q.forEach(d=>{ const x=d.data(), nm=String(x.name||'').trim().slice(0,60); if(!nm||have.has(nm.toLowerCase())) return; have.add(nm.toLowerCase());
      const u=String(x.unit||'').trim(), unit=UNITS.find(v=>v.toLowerCase()===u.toLowerCase())||'pek'; K.bahan.push({id:nid(),name:nm,unit,price:'',qty:'',yld:100,hist:[]}); n++; });
    if(n) persist(); render(); const e=$('#kosErr'); if(e){ e.style.color='var(--ok)'; e.textContent=n?`✓ ${n} bahan ditambah dari Closing. Isi harga setiap satu.`:'Tiada bahan baru dari Closing.'; }
  }catch(err){ render(); const e=$('#kosErr'); if(e) e.textContent='Gagal ambil dari Closing: '+err.message; }
}

/* ---------- Acara ---------- */
function wire(box){
  box.addEventListener('click',e=>{
    const t=e.target.closest('[data-tab]'); if(t){ tab=t.dataset.tab; render(); return; }
    const c=e.target.closest('[data-cat]'); if(c){ cat=c.dataset.cat; render(); return; }
    const o=e.target.closest('[data-open]'); if(o){ menuView(o.dataset.open); return; }
    const n=e.target.closest('[data-new]'); if(n){ ({menu:()=>menuEdit(),bahan:()=>bahanEdit(),sub:()=>subEdit()})[n.dataset.new](); return; }
    const eb=e.target.closest('[data-eb]'); if(eb){ bahanEdit(eb.dataset.eb); return; }
    const es=e.target.closest('[data-es]'); if(es){ subEdit(es.dataset.es); return; }
    if(e.target.closest('[data-imp]')) importClosing();
  });
  box.addEventListener('change',e=>{
    if(e.target.matches('[data-sort]')){ sort=e.target.value; render(); return; }
    const f=e.target.closest('[data-setf]'); if(f){ const k=e.target.name; let v=e.target.value; if(v!=='') v=Math.max(0,+v); if(k==='target'&&(v===''||!v)) v=35; K.set[k]=v; persist(); render(); }
  });
}
// kos seunit untuk Wastage (ikut nama bahan)
window.kosUnitCost=name=>{ if(!K) return ''; const b=K.bahan.find(x=>x.name.toLowerCase()===String(name||'').toLowerCase()); return b&&+b.price>0&&+b.qty>0?r2(bCpu(b)):''; };

let ready=false;
window.addEventListener('alfaz:owner',()=>{
  if(ready) return; ready=true; fs=firebase.firestore();
  const nav=$('#nav'); if(nav&&!nav.querySelector('[data-t="kos"]')){ const b=document.createElement('button'); b.dataset.t='kos'; b.textContent='Kos & Untung'; nav.querySelector('[data-t="set"]').before(b); }
  const sec=document.createElement('section'); sec.id='t-kos'; sec.className='hide'; sec.innerHTML='<div class="card" id="kosBox"></div>';
  $('main').appendChild(sec); wire($('#kosBox')); render();
  fs.doc('state/kos').onSnapshot(s=>{
    if(s.metadata.hasPendingWrites||dirty) return;
    const d=s.data()||{}, D=DEF(); K={set:{...D.set,...(d.set||{})},bahan:d.bahan||[],sub:d.sub||[],menu:d.menu||[]}; loaded=true;
    if(!(dlg()&&dlg().open&&body().querySelector('[data-mf],[data-bf],[data-sf]'))) render();
  },e=>{ const b=$('#kosBox'); if(b) b.innerHTML='<div class="err">Tidak dapat memuatkan data Kos &amp; Untung: '+E(e.message)+'</div>'; });
  window.addEventListener('alfaz:cash',()=>{ if(tab==='set'||tab==='sum') render(); });
  if(location.hash==='#kos'){ const b=$('#nav [data-t="kos"]'); b&&b.click(); }
});
})();
