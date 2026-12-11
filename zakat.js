/* Alfaz Sistem — Anggaran Zakat Perniagaan (kaedah modal kerja), admin sahaja.
   Input disimpan dalam db.settings.zakat[tahun]. "Dah bayar" → cash/zakat_<tahun> (Keluar · Zakat). */
(function(){
'use strict';
if(!window.firebase||!window.FIREBASE_CONFIG) return;
const $=s=>document.querySelector(s);
const E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const RM=n=>'RM '+(+n||0).toLocaleString('ms-MY',{minimumFractionDigits:2,maximumFractionDigits:2});
const ASET=[['cash','Tunai di tangan / laci'],['bank','Baki bank perniagaan'],['stock','Stok bahan / barang (nilai kos)'],['recv','Penghutang (pelanggan belum bayar)'],['dep','Deposit / prabayar (pilihan)']];
const LIAB=[['pay','Pemiutang (supplier belum bayar)'],['wages','Gaji / KWSP belum bayar'],['bills','Sewa / bil tertunggak']];
const css=document.createElement('style');
css.textContent=`
#zakatBox h2{margin:0;flex:1}
.zk-top{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:10px}
.zk-sec{font-size:12px;font-weight:700;letter-spacing:.04em;color:var(--muted);margin:14px 2px 6px}
.zk-list{border:1px solid var(--line);border-radius:14px;overflow:hidden}
.zk-row{display:grid;grid-template-columns:1fr 130px;gap:8px;align-items:center;padding:8px 12px;border-top:1px solid var(--line);font-size:14px}
.zk-row:first-child{border-top:0}
.zk-row input{text-align:right;padding:7px 8px;font-variant-numeric:tabular-nums}
.zk-row.tot{font-weight:700;background:var(--bg)}
.zk-row.tot b{text-align:right;font-variant-numeric:tabular-nums}
.zk-hint{grid-column:1/-1;font-size:12px;color:var(--muted);display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:-2px}
.zk-hint button{padding:3px 10px;font-size:12px}
.zk-res{background:var(--brand,#0a5430);color:#fff;border-radius:14px;padding:14px 16px;margin-top:14px;display:grid;gap:6px}
.zk-res .ln{display:flex;justify-content:space-between;gap:8px;font-size:14px}
.zk-res .ln b{font-variant-numeric:tabular-nums}
.zk-res .big{font-size:28px;font-weight:700;font-variant-numeric:tabular-nums;line-height:1.1}
.zk-res .st{font-size:13px;background:rgba(255,255,255,.15);border-radius:8px;padding:6px 10px}
.zk-rate{display:flex;gap:14px;flex-wrap:wrap;font-size:14px;margin-top:10px}
.zk-rate label{display:flex;gap:6px;align-items:center;margin:0;color:var(--text)}
.zk-rate input{width:auto}
.zk-note{font-size:12px;color:var(--muted);margin-top:10px;line-height:1.5}
@media (max-width:560px){.zk-row{grid-template-columns:1fr 112px}}`;
document.head.appendChild(css);

let year='', saveT=null;
const cfg=()=>{ db.settings.zakat=db.settings.zakat||{}; return db.settings.zakat[year]=db.settings.zakat[year]||{haul:year+'-12-31',rate:'h'}; };
const num=v=>Math.max(0,+v||0);
const rows=()=>(window.alfazCashRows?window.alfazCashRows():[]);
const bankSug=c=>rows().filter(r=>r.id!=='zakat_'+year&&r.date&&r.date<=(c.haul||year+'-12-31')).reduce((a,r)=>a+(r.type==='in'?1:-1)*(+r.amt||0),0);
const paidRow=()=>rows().find(r=>r.id==='zakat_'+year);
function calc(c){
  const as=ASET.reduce((a,[k])=>a+num(c[k]),0), li=LIAB.reduce((a,[k])=>a+num(c[k]),0), harta=as-li;
  const nisab=num(c.gold)*85, rate=c.rate==='m'?0.02577:0.025;
  const wajib=nisab>0&&harta>=nisab, zakat=wajib?Math.round(harta*rate*100)/100:0;
  return {as,li,harta,nisab,rate,wajib,zakat};
}
function inp(k,label,c){ return `<div class="zk-row"><label for="zk_${k}" style="margin:0;color:var(--text)">${E(label)}</label><input type="number" id="zk_${k}" data-zk="${k}" min="0" step="0.01" inputmode="decimal" value="${c[k]!=null&&c[k]!==''?E(c[k]):''}" placeholder="0"></div>`; }
function render(){
  const box=$('#zakatBox'); if(!box) return;
  if(!year) year=String(new Date(Date.now()+8*3600e3).getFullYear());
  const ys=new Set([year,String(new Date().getFullYear()),...Object.keys(db.settings.zakat||{}),...rows().map(r=>String(r.date||'').slice(0,4)).filter(Boolean)]);
  const c=cfg();
  box.innerHTML=`<div class="zk-top"><h2>🕌 Zakat Perniagaan</h2><select id="zkYear" style="width:auto" aria-label="Tahun">${[...ys].sort().reverse().map(y=>`<option ${y===year?'selected':''}>${y}</option>`).join('')}</select></div>
    <div class="zk-row" style="border:1px solid var(--line);border-radius:14px"><label for="zk_haul" style="margin:0;color:var(--text)">Tarikh tutup akaun (haul)</label><input type="date" id="zk_haul" data-zk="haul" value="${E(c.haul||year+'-12-31')}" style="text-align:left"></div>
    <div class="zk-sec">ASET SEMASA</div>
    <div class="zk-list">${ASET.map(([k,l])=>inp(k,l,c)+(k==='bank'?`<div class="zk-row" style="border-top:0;padding-top:0"><div class="zk-hint" data-sug></div></div>`:'')).join('')}
      <div class="zk-row tot"><span>Jumlah aset semasa</span><b data-o="as"></b></div></div>
    <div class="zk-sec">TOLAK LIABILITI SEMASA</div>
    <div class="zk-list">${LIAB.map(([k,l])=>inp(k,l,c)).join('')}<div class="zk-row tot"><span>Jumlah liabiliti</span><b data-o="li"></b></div></div>
    <div class="zk-sec">NISAB (85g EMAS)</div>
    <div class="zk-list">${inp('gold','Harga emas semasa (RM / gram)',c)}<div class="zk-row tot"><span>Nisab</span><b data-o="nisab"></b></div></div>
    <div class="zk-rate"><span class="muted">Kadar:</span><label><input type="radio" name="zkRate" value="h" ${c.rate!=='m'?'checked':''}> 2.5% (tahun Hijrah)</label><label><input type="radio" name="zkRate" value="m" ${c.rate==='m'?'checked':''}> 2.577% (tahun Masihi)</label></div>
    <div class="zk-res" data-res></div>
    <div class="row" style="margin-top:10px" data-pay></div>
    <div class="zk-note">ⓘ Enterprise: zakat perniagaan yang dibayar boleh dituntut sebagai <b>rebat cukai individu</b> (ditolak terus dari cukai LHDN, simpan resit).<br>
      ⚠ Anggaran sahaja. Sahkan kadar nisab & kiraan dengan <b>MAIDAM Terengganu</b> (Majlis Agama Islam dan Adat Melayu Terengganu) · <a href="https://www.maidam.gov.my" target="_blank" rel="noopener">maidam.gov.my</a></div>`;
  update();
}
function update(){
  const box=$('#zakatBox'); if(!box||!box.querySelector('[data-res]')) return;
  const c=cfg(), r=calc(c), o=k=>box.querySelector(`[data-o="${k}"]`);
  o('as').textContent=RM(r.as); o('li').textContent=RM(r.li); o('nisab').textContent=r.nisab?RM(r.nisab):'—';
  const sg=bankSug(c);
  box.querySelector('[data-sug]').innerHTML=rows().length?`↳ Cadangan dari Kewangan: <b>${RM(sg)}</b> (masuk − keluar hingga haul) <button type="button" class="btn" data-use="${sg.toFixed(2)}">Guna</button>`:'';
  const st=!r.nisab?'Isi harga emas untuk kira nisab.':r.wajib?'✅ Cukup nisab — wajib zakat':`Belum cukup nisab (kurang ${RM(r.nisab-r.harta)}) — tiada zakat`;
  box.querySelector('[data-res]').innerHTML=`<div class="ln"><span>Harta zakat (aset − liabiliti)</span><b>${RM(r.harta)}</b></div>
    <div class="st">${st}</div>
    <div class="ln" style="margin-top:4px"><span>ZAKAT PERNIAGAAN ${E(year)} (${(r.rate*100).toFixed(r.rate===0.025?1:3)}%)</span></div>
    <div class="big">${RM(r.zakat)}</div>
    <div class="ln"><span>≈ sebulan (jika bayar ansuran)</span><b>${RM(r.zakat/12)}</b></div>`;
  const p=paidRow();
  box.querySelector('[data-pay]').innerHTML=p?`<span class="tag ok">✔ Dah bayar ${RM(p.amt)} · ${E(p.date)}</span><button type="button" class="btn" data-unpay="1">Batal tanda</button>`
    :r.zakat?`<button type="button" class="btn ok" data-paid="1">Tandakan dah bayar</button><span class="muted" style="font-size:13px">→ direkod sebagai Keluar · Zakat</span>`:'';
}
function wire(box){
  box.addEventListener('input',e=>{ const k=e.target.dataset.zk; if(!k) return; cfg()[k]=e.target.value; update(); clearTimeout(saveT); saveT=setTimeout(()=>save(),700); });
  box.addEventListener('change',e=>{
    if(e.target.id==='zkYear'){ year=e.target.value; render(); return; }
    if(e.target.name==='zkRate'){ cfg().rate=e.target.value; update(); save(); }
  });
  box.addEventListener('click',async e=>{
    const b=e.target.closest('button'); if(!b) return;
    if(b.dataset.use){ const i=box.querySelector('#zk_bank'); i.value=Math.max(0,+b.dataset.use).toFixed(2); i.dispatchEvent(new Event('input',{bubbles:true})); return; }
    const fs=firebase.firestore(), id='zakat_'+year;
    try{
      if(b.dataset.paid){ const r=calc(cfg()); if(!r.zakat) return;
        const t=new Date(Date.now()+8*3600e3).toISOString().slice(0,10);
        await fs.doc('cash/'+id).set({date:t,type:'out',cat:'Zakat',amt:r.zakat,method:'bank',note:`Zakat perniagaan ${year} · MAIDAM`,auto:'zakat',at:Date.now()}); }
      if(b.dataset.unpay) await fs.doc('cash/'+id).delete();
    }catch(err){ alert('Gagal: '+err.message); }
  });
}
// Tab sendiri: Zakat (admin sahaja)
window.addEventListener('alfaz:owner',()=>{
  setTimeout(()=>{ if($('#zakatBox')) return;
    const nav=$('#nav'); if(nav&&!nav.querySelector('[data-t="zakat"]')){ const b=document.createElement('button'); b.dataset.t='zakat'; b.textContent='Zakat'; nav.querySelector('[data-t="set"]').before(b); }
    const sec=document.createElement('section'); sec.id='t-zakat'; sec.className='hide';
    const box=document.createElement('div'); box.className='card'; box.id='zakatBox'; sec.appendChild(box); $('main').appendChild(sec); wire(box); render();
    if(location.hash==='#zakat'){ const b=$('#nav [data-t="zakat"]'); b&&b.click(); } },0);
});
// kemas kini cadangan baki bank / status bayar bila rekod kewangan berubah
window.addEventListener('alfaz:cash',()=>{ const b=$('#zakatBox'); if(b&&!b.contains(document.activeElement)) render(); else update(); });
})();
