/* Alfaz Sistem — borang pekerja dikumpul ikut bahagian (telefon).
   Medan asal tidak diubah (nama, nilai, saveEmp/editEmp sama). Di komputer bahagian "hilang" (display:contents)
   jadi susun atur borang kekal seperti biasa. */
(function(){
'use strict';
const f=document.getElementById('empForm'); if(!f) return;
const E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const SEC=[
  ['asas','👤','Maklumat asas','#e6effc',['name','ic','pos','empNo','start']],
  ['gaji','💰','Gaji','#e3f4e9',['payType','rate','basic','hours','freq','allow','att']],
  ['cuti','📅','Cuti','#fff1d6',['al','sl','alFrom']],
  ['akses','🔑','Akses app','#f1e8fd',['role','shopAcc','closeAcc','ktAcc']],
  ['bank','🏦','Bank & caruman','#fde8ea',['bank','statutory','epfNo','socsoNo']]];
// label pendek untuk butang pilihan
const SEG={payType:{hourly:'Ikut jam',monthly:'Bulanan'},freq:{half:'Setiap 15 hari',monthly:'Sebulan'},att:{'1':'Layak','0':'Tidak'},
  role:{'':'Staff',manager:'Manager'},statutory:{'1':'Ya','0':'Tidak'},ktAcc:{'0':'Tiada','1':'Closing','2':'+ Lihat rekod'}};
const SW={shopAcc:['🛒 Perlu beli','Tambah & tanda barang dibeli'],closeAcc:['📦 Stok harian','Kira baki bahan sebelum balik']};

const css=document.createElement('style');
css.textContent=`
.ef-sec,.ef-b{display:contents}.ef-h,.ef-seg,.ef-sw{display:none}
@media (max-width:700px){
  #empForm .ef-sec{display:block;grid-column:1/-1;border:1px solid var(--line);border-radius:16px;overflow:hidden;background:var(--card)}
  #empForm .ef-sec.open{border-color:var(--pri)}
  #empForm .ef-h{display:flex;align-items:center;gap:10px;width:100%;padding:11px 12px;border:0;background:none;font:inherit;color:var(--text);text-align:left;cursor:pointer}
  #empForm .ef-sec.open .ef-h{background:var(--pri-soft)}
  #empForm .ef-ic{width:34px;height:34px;border-radius:10px;display:grid;place-items:center;font-size:16px;flex:none}
  #empForm .ef-t{flex:1;min-width:0}#empForm .ef-t b{display:block;font-size:15px}
  #empForm .ef-t small{display:block;color:var(--muted);font-size:12.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  #empForm .ef-ch{color:var(--muted);font-size:18px;transition:transform .15s}#empForm .ef-sec.open .ef-ch{transform:rotate(90deg)}
  #empForm .ef-b{display:none}
  #empForm .ef-sec.open .ef-b{display:grid;grid-template-columns:1fr 1fr;gap:8px 10px;padding:6px 12px 12px}
  #empForm .ef-b>div{min-width:0}
  #empForm .ef-b>div.ef-full{grid-column:1/-1}
  #empForm .ef-b select.ef-hid{display:none}
  #empForm .ef-seg{display:flex;background:var(--bg);border-radius:12px;padding:3px;gap:3px}
  #empForm .ef-seg button{flex:1;border:0;background:none;border-radius:10px;padding:8px 4px;font:600 13.5px system-ui,sans-serif;color:var(--muted);cursor:pointer;min-width:0}
  #empForm .ef-seg button.on{background:var(--card);color:var(--text);box-shadow:0 1px 4px rgba(0,0,0,.1)}
  #empForm .ef-sw{display:flex;align-items:center;justify-content:space-between;gap:10px;cursor:pointer}
  #empForm .ef-sw small{display:block;color:var(--muted);font-size:12px}
  #empForm .ef-sw i{width:44px;height:26px;border-radius:99px;background:var(--line);position:relative;flex:none;transition:background .15s}
  #empForm .ef-sw i:after{content:"";position:absolute;top:3px;left:3px;width:20px;height:20px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.25);transition:left .15s}
  #empForm .ef-sw.on i{background:var(--ok)}#empForm .ef-sw.on i:after{left:21px}
  #empForm .ef-b>div.ef-swd>label{display:none}
  #empForm{gap:8px}
  #empForm>.row{grid-column:1/-1;display:flex;gap:8px;margin-left:-14px;margin-right:-14px;padding-left:14px!important;padding-right:14px!important;position:sticky;bottom:calc(-20px - env(safe-area-inset-bottom,0px));background:var(--card);padding:10px 0 4px;margin-top:4px;z-index:2}
  #empForm>.row .btn{flex:1;padding:13px;font-weight:700}
}`;
document.head.appendChild(css);

const el=n=>f.elements[n], box=n=>{ const x=el(n); return x&&x.closest('div'); };
const row=f.querySelector(':scope>.row');
SEC.forEach(([k,ic,t,bg,names])=>{
  const s=document.createElement('div'); s.className='ef-sec'; s.dataset.k=k;
  s.innerHTML=`<button type="button" class="ef-h"><span class="ef-ic" style="background:${bg}">${ic}</span><span class="ef-t"><b>${t}</b><small></small></span><span class="ef-ch">›</span></button><div class="ef-b"></div>`;
  const b=s.querySelector('.ef-b'); f.insertBefore(s,row);
  names.forEach(n=>{ const x=el(n), d=x&&x.closest('div'); if(!d) return; b.appendChild(d);
    if(SEG[n]&&x.tagName==='SELECT'){ x.classList.add('ef-hid'); d.classList.add('ef-full');
      const g=document.createElement('div'); g.className='ef-seg'; g.dataset.for=n;
      g.innerHTML=[...x.options].map(o=>`<button type="button" data-v="${E(o.value)}">${E(SEG[n][o.value]||o.textContent)}</button>`).join('');
      g.onclick=e=>{ const bt=e.target.closest('button'); if(!bt) return; x.value=bt.dataset.v; x.dispatchEvent(new Event('change',{bubbles:true})); sync(); };
      x.after(g); }
    if(SW[n]){ x.classList.add('ef-hid'); d.classList.add('ef-full','ef-swd');
      const w=document.createElement('div'); w.className='ef-sw'; w.dataset.for=n; w.innerHTML=`<span>${SW[n][0]}<small>${SW[n][1]}</small></span><i></i>`;
      w.onclick=()=>{ x.value=x.value==='1'?'0':'1'; x.dispatchEvent(new Event('change',{bubbles:true})); sync(); };
      x.after(w); }
  });
  s.querySelector('.ef-h').onclick=()=>{ const o=!s.classList.contains('open'); f.querySelectorAll('.ef-sec.open').forEach(z=>z.classList.remove('open')); s.classList.toggle('open',o); if(o) setTimeout(()=>s.scrollIntoView({block:'nearest',behavior:'smooth'}),30); };
});

const v=n=>el(n)?el(n).value:'';
const rm=n=>'RM '+(+n||0).toLocaleString('en-MY',{maximumFractionDigits:2});
const dm=d=>d?d.slice(8,10)+'/'+d.slice(5,7)+'/'+d.slice(0,4):'';
const SUM={
  asas:()=>[v('pos')||'Tiada jawatan',v('empNo')&&'No. '+v('empNo'),v('start')&&'mula '+dm(v('start'))].filter(Boolean).join(' · '),
  gaji:()=>[(v('payType')==='monthly'?'Bulanan '+rm(v('basic')):rm(v('rate'))+' sejam'),v('freq')==='monthly'?'sebulan':'setiap 15 hari',(v('hours')||8)+' jam',+v('allow')?'elaun '+rm(v('allow')):''].filter(Boolean).join(' · '),
  cuti:()=>`Tahunan ${v('al')||0} · Sakit ${v('sl')||0} hari setahun${v('alFrom')?' · layak mulai '+dm(v('alFrom')):''}`,
  akses:()=>{ const a=[]; if(box('shopAcc')&&!box('shopAcc').hidden){ if(v('shopAcc')==='1') a.push('Perlu beli'); if(v('closeAcc')==='1') a.push('Stok'); if(v('ktAcc')!=='0'&&v('ktAcc')) a.push('Closing'); }
    return (v('role')==='manager'?'Manager':'Staff')+' · '+(a.length?a.join(', '):'tiada akses tambahan'); },
  bank:()=>[v('bank')||'Tiada akaun bank',v('statutory')==='1'?'KWSP/PERKESO':'tiada KWSP/PERKESO'].join(' · ')};
function sync(){
  f.querySelectorAll('.ef-seg').forEach(g=>{ const x=el(g.dataset.for); g.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.v===x.value)); });
  f.querySelectorAll('.ef-sw').forEach(w=>w.classList.toggle('on',el(w.dataset.for).value==='1'));
  f.querySelectorAll('.ef-sec').forEach(s=>{ s.querySelector('.ef-t small').textContent=SUM[s.dataset.k](); });
}
f.addEventListener('input',sync); f.addEventListener('change',sync);
// medan wajib dalam bahagian tertutup: buka bahagian itu sebelum semakan borang
const sv=row&&row.querySelector('button:not([type=button])');
if(sv) sv.addEventListener('click',()=>{ const bad=[...f.elements].find(x=>x.willValidate&&!x.checkValidity()); if(bad){ const s=bad.closest('.ef-sec'); if(s&&!s.classList.contains('open')){ f.querySelectorAll('.ef-sec.open').forEach(z=>z.classList.remove('open')); s.classList.add('open'); } } },true);
// buka/isi borang: tutup semua bahagian (pekerja baru: buka Maklumat asas)
const reset=isNew=>{ f.querySelectorAll('.ef-sec.open').forEach(z=>z.classList.remove('open')); if(isNew) f.querySelector('.ef-sec[data-k=asas]')?.classList.add('open'); sync(); };
['editEmp','resetEmpForm'].forEach(n=>{ const o=window[n]; if(typeof o!=='function') return; window[n]=function(id){ const r=o.apply(this,arguments); reset(n==='resetEmpForm');
  if(n==='editEmp'&&window.matchMedia('(max-width:700px)').matches){ const e=(typeof db!=="undefined"&&db.employees||[]).find(x=>x.id===id), t=document.getElementById('empFormTitle'); if(e&&t) t.textContent=e.name; } return r; }; });
document.querySelector('#t-emp .m-add')?.addEventListener('click',()=>{ if(!el('id').value) reset(true); else sync(); });
reset(true);
})();
