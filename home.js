/* Alfaz Sistem — Halaman Utama (pemilik): kad Hari ini, Kos gaji vs jualan, Perlu tindakan.
   Data: kaunter (Closing cashier) melalui window.alfazKt, stok harian melalui window.alfazStok, db.* untuk staff & gaji.
   Amaran sedia ada (KKM, bank, ambil gaji awal, closing cashier) dipindah masuk ke senarai "Perlu tindakan". */
(function(){
const $=s=>document.querySelector(s);
const E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const RM=n=>'RM '+(+n||0).toLocaleString('en-MY',{minimumFractionDigits:2,maximumFractionDigits:2});
const RM0=n=>'RM '+Math.round(+n||0).toLocaleString('en-MY');
const DAY=['Ahad','Isnin','Selasa','Rabu','Khamis','Jumaat','Sabtu'];
const dl=d=>DAY[new Date(d+'T00:00').getDay()]+' '+d.slice(8,10)+'/'+d.slice(5,7);
const addD=(d,n)=>{ const x=new Date(d+'T00:00:00Z'); x.setUTCDate(x.getUTCDate()+n); return x.toISOString().slice(0,10); };
const prevM=m=>{ const [y,mm]=m.split('-').map(Number); const d=new Date(Date.UTC(y,mm-2,1)); return d.toISOString().slice(0,7); };
const goT=t=>{ const b=$(`#nav [data-t="${t}"]`); if(b) b.click(); window.scrollTo(0,0); const bb=$(`#botnav [data-b="${t}"]`); if(bb) bb.click(); };
const HM=h=>{ const t=Math.round((+h||0)*60); return Math.floor(t/60)+'j'+(t%60?' '+t%60+'m':''); };

const css=document.createElement('style');
css.textContent=`
#hmTop{display:grid;gap:12px;margin-bottom:14px}
#hmTop .card{margin:0}
.hm-h{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:0 0 8px}
.hm-h h2{margin:0!important;font-size:16px}
.hm-m{color:var(--muted);font-size:13px}
.hm-big{font-size:26px;font-weight:800;line-height:1.15;margin:2px 0 6px;font-variant-numeric:tabular-nums}
.hm-tags{display:flex;gap:6px;flex-wrap:wrap;align-items:center}
.hm-g2{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px}
.hm-mini{background:var(--bg);border-radius:12px;padding:10px;cursor:pointer}
.hm-mini b{display:block;font-size:16px;margin-top:2px}
.hm-ppl{display:flex;gap:6px;flex-wrap:wrap;margin-top:6px}
.hm-chip{background:var(--bg);border-radius:999px;padding:4px 10px;font-size:13px}
.hm-chip.on:before{content:"● ";color:var(--ok)}
.hm-chip.out{color:var(--muted)}.hm-chip.out:before{content:"✓ "}
.hm-chip.no{color:var(--muted)}.hm-chip.no:before{content:"○ "}
.hm-chip.lv{color:var(--pri)}.hm-chip.lv:before{content:"🏖 "}
.hm-bar{height:12px;border-radius:99px;background:var(--bg);position:relative;margin:12px 0 6px;overflow:hidden}
.hm-bar i{position:absolute;top:0;bottom:0;left:0;border-radius:99px}
.hm-bar u{position:absolute;top:0;bottom:0;border-left:2px dashed var(--ok);text-decoration:none}
.hm-sc{display:flex;justify-content:space-between;font-size:11.5px;color:var(--muted)}
#hmActL>*,#hmOwn>*{display:block;background:none!important;border:0!important;border-top:1px solid var(--line)!important;border-radius:0!important;margin:0!important;padding:11px 2px!important;color:var(--text)!important;cursor:pointer;font-size:14px}
#hmAct .first{border-top:0!important}
#hmAct .hm-sub{display:block;color:var(--muted);font-size:12.5px;margin-top:1px}
#hmActL>*,#hmOwn>*{position:relative;padding-right:22px!important}
#hmActL>*:after,#hmOwn>*:after{content:"›";position:absolute;right:4px;top:50%;transform:translateY(-50%);color:var(--muted);font-size:18px}
.hm-cnt{background:var(--bad-soft);color:var(--bad);font-size:12px;font-weight:700;padding:2px 9px;border-radius:999px}
.hm-done{color:var(--ok);font-size:14px;padding:4px 2px}
`;
document.head.appendChild(css);

let top=null;
function ensure(){
  const host=$('#t-dash'); if(!host) return null;
  if(top&&host.contains(top)) return top;
  top=document.createElement('div'); top.id='hmTop';
  top.innerHTML=`<div class="card" id="hmToday"></div><div class="card" id="hmCost"></div>
    <div class="card" id="hmAct"><div class="hm-h"><h2>✅ Perlu tindakan</h2><span class="hm-cnt" id="hmCnt" hidden></span></div><div id="hmActL"></div><div id="hmOwn"></div><div class="hm-done" id="hmDone" hidden>✔ Tiada tindakan. Semua beres!</div></div>`;
  host.prepend(top);
  // pindahkan amaran sedia ada ke dalam senarai
  const grab=()=>{ ['hrReq','hrBank','hrDash','ktDash'].forEach(id=>{ const el=document.getElementById(id); if(el&&el.parentElement===host) $('#hmActL').appendChild(el); }); if(top.parentElement===host&&host.firstElementChild!==top) host.prepend(top); count(); };
  new MutationObserver(grab).observe(host,{childList:true});
  new MutationObserver(count).observe($('#hmActL'),{childList:true});
  $('#hmOwn').onclick=e=>{ const r=e.target.closest('[data-go]'); if(r) goT(r.dataset.go); };
  grab();
  return top;
}
function count(){
  const n=($('#hmActL')?.children.length||0)+($('#hmOwn')?.children.length||0);
  const c=$('#hmCnt'); if(c){ c.hidden=!n; c.textContent=n; }
  const d=$('#hmDone'); if(d) d.hidden=!!n;
  const all=[...($('#hmActL')?.children||[]),...($('#hmOwn')?.children||[])]; all.forEach((x,i)=>x.classList.toggle('first',i===0));
}

/* ① Hari ini */
function today(){
  const el=$('#hmToday'); if(!el) return;
  const K=window.alfazKt, S=window.alfazStok, td=window.today?window.today():new Date().toISOString().slice(0,10);
  let sales='';
  if(K&&K.ready()){
    const rows=K.rows(), y=K.lastOpen(K.prevD(K.bday(Date.now()))), r=rows.get(y);
    const prev=[...rows.values()].filter(x=>x.date<y).sort((a,b)=>b.date.localeCompare(a.date)).slice(0,7);
    const avg=prev.length?prev.reduce((a,x)=>a+(+x.total||0),0)/prev.length:0;
    if(r){ const d=K.ed(r), tag=Math.abs(d)<0.005?'<span class="tag ok">Tepat</span>':d>0?`<span class="tag" style="background:#1e3a66;color:#9cc3ff">Lebih ${RM(d)}</span>`:`<span class="tag ${-d>K.TOL?'bad':'warn'}">Kurang ${RM(-d)}</span>`;
      const rv=Math.abs(d)>K.TOL?(r.ok?'<span class="tag ok">✔ Disemak</span>':'<span class="tag warn">● Belum disemak</span>'):'';
      sales=`<div class="hm-m">Jualan semalam (${dl(y)})</div><div class="hm-big">${RM(r.total)}</div>
        <div class="hm-tags">${tag}${rv}${avg?`<span class="hm-m">· purata 7 hari ${RM0(avg)}</span>`:''}</div>`; }
    else sales=`<div class="hm-m">Jualan semalam (${dl(y)})</div><div class="hm-big" style="color:var(--warn)">Belum closing</div>`;
    const st=S&&S.ready()?(S.has(y)?'<b style="color:var(--ok)">✔ Siap</b>':'<b style="color:var(--warn)">Belum kira</b>'):'<b class="hm-m">…</b>';
    sales+=`<div class="hm-g2"><div class="hm-mini" data-go="kt"><span class="hm-m">Closing cashier semalam</span>${r?'<b style="color:var(--ok)">✔ Siap</b>':'<b style="color:var(--warn)">Belum</b>'}</div>
      <div class="hm-mini" data-go="closing"><span class="hm-m">Stok harian semalam</span>${st}</div></div>`;
  }
  // staff: yang aktif punch dalam 14 hari lepas
  const lim=addD(td,-14), T=db.times||[];
  const L=(db.employees||[]).filter(e=>(!e.end||e.end>=td)&&T.some(t=>t.emp===e.id&&t.date>=lim));
  const on=[],out=[],no=[],lv=[];
  L.forEach(e=>{ const tt=T.filter(t=>t.emp===e.id&&t.date===td);
    if((db.leaves||[]).some(l=>l.emp===e.id&&l.status==='A'&&l.from<=td&&l.to>=td)) lv.push(e);
    else if(tt.some(t=>t.punch&&!t.out)) on.push(e); else if(tt.length) out.push(e); else no.push(e); });
  const nm=e=>E(String(e.name||'').split(/[ /]/)[0]);
  const ppl=L.length?`<div class="hm-m" style="margin-top:12px">Sedang kerja: <b style="color:var(--text)">${on.length}</b> / ${L.length - lv.length}</div><div class="hm-ppl">${
    on.map(e=>`<span class="hm-chip on">${nm(e)}</span>`).join('')+out.map(e=>`<span class="hm-chip out">${nm(e)} · balik</span>`).join('')+
    no.map(e=>`<span class="hm-chip no">${nm(e)}</span>`).join('')+lv.map(e=>`<span class="hm-chip lv">${nm(e)} · cuti</span>`).join('')}</div>`:'';
  el.innerHTML=`<div class="hm-h"><h2>☀️ Hari ini · ${dl(td)}</h2></div>${sales}${ppl}`;
  el.onclick=e=>{ const g=e.target.closest('[data-go]'); if(g) goT(g.dataset.go); };
}

/* ② Kos gaji vs jualan */
function cost(){
  const el=$('#hmCost'); if(!el) return; const K=window.alfazKt;
  if(!K||!K.ready()||typeof payroll!=='function'){ el.hidden=true; return; }
  const m=($('#dashMonth')&&$('#dashMonth').value)||new Date().toISOString().slice(0,7), pm=prevM(m);
  const sales=mm=>[...K.rows().values()].filter(r=>r.date.startsWith(mm)).reduce((a,r)=>a+(+r.total||0),0);
  const lab=mm=>db.employees.filter(e=>!e.end||e.end>=mm+'-01').reduce((a,e)=>{ try{ const p=payroll(e.id,mm); return a+(+p.gross||0)+(+p.epfR||0)+(+p.socR||0)+(+p.eisR||0); }catch(_){ return a; } },0);
  const S=sales(m), C=lab(m), Sp=sales(pm), Cp=Sp?lab(pm):0;
  const tg=+db.settings.labTgt||30, pct=S?C/S*100:0, pp=Sp?Cp/Sp*100:0;
  const col=p=>p<=tg?'var(--ok)':p<=tg+5?'var(--warn)':'var(--bad)', lbl=p=>p<=tg?['ok','Dalam sasaran']:p<=tg+5?['warn','Sedikit tinggi']:['bad','Terlalu tinggi'];
  el.hidden=false;
  if(!S){ el.innerHTML=`<div class="hm-h"><h2>📊 Kos gaji vs jualan</h2></div><div class="hm-m">Belum ada jualan dari Closing cashier untuk ${E(monthLabel(m))}.</div>`; return; }
  const cur=m===new Date().toISOString().slice(0,7), [lc,lt]=lbl(pct), w=Math.min(100,pct/50*100);
  el.innerHTML=`<div class="hm-h"><h2>📊 Kos gaji vs jualan · ${E(monthLabel(m).split(' ')[0])}</h2></div>
    <div style="display:flex;align-items:baseline;gap:10px"><div class="hm-big" style="color:${col(pct)}">${pct.toFixed(0)}%</div><span class="tag ${lc}">${lt}</span></div>
    <div class="hm-m">Kos gaji ${RM0(C)} ÷ jualan ${RM0(S)}${cur?' (setakat ini)':''}</div>
    <div class="hm-bar"><i style="width:${w}%;background:${col(pct)}"></i><u style="left:${tg/50*100}%"></u></div>
    <div class="hm-sc"><span>0%</span><span style="color:var(--ok)">Sasaran ≤ ${tg}%</span><span>50%</span></div>
    <div class="hm-g2"><div class="hm-mini" style="cursor:default"><span class="hm-m">${E(monthLabel(pm).split(' ')[0])}</span><b style="color:${Sp?col(pp):'inherit'}">${Sp?pp.toFixed(0)+'%':'–'}</b></div>
      <div class="hm-mini" data-go="pay"><span class="hm-m">Gaji kasar + caruman majikan</span><b>${RM0(C)}</b></div></div>
    <div class="hm-m" style="margin-top:10px">💡 Hijau ≤ ${tg}% · Kuning ${tg}–${tg+5}% · Merah &gt; ${tg+5}%. ${cur?'Gaji bulanan dikira penuh, jadi peratus awal bulan nampak lebih tinggi. ':''}Sasaran boleh ubah di Tetapan.</div>`;
  el.onclick=e=>{ const g=e.target.closest('[data-go]'); if(g) goT(g.dataset.go); };
}

/* ③ Perlu tindakan (item sendiri) */
function own(){
  const el=$('#hmOwn'); if(!el) return; const items=[];
  const td=window.today?window.today():new Date().toISOString().slice(0,10);
  const P=(db.leaves||[]).filter(l=>l.status==='P');
  if(P.length) items.push(['leave',`🏖 <b>${P.length} cuti menunggu</b>`,P.slice(0,3).map(l=>E(String(emp(l.emp)?.name||'?').split(' ')[0])+' ('+l.from.slice(8,10)+'/'+l.from.slice(5,7)+')').join(', ')+(P.length>3?'…':'')]);
  // gaji: tempoh yang dah tamat / hampir tamat tapi belum dibayar
  if(typeof payroll==='function'&&typeof adjKey==='function'){
    const m=td.slice(0,7), d=+td.slice(8,10), ld=+lastDay(m), pm=prevM(m);
    const chk=(mm,h,lbl,due)=>{ const E2=db.employees.filter(e=>(!e.end||e.end>=mm+'-01')&&(h===0?e.freq==='monthly':e.freq!=='monthly'));
      const net=e=>{ try{ return payroll(e.id,mm,h).net||0; }catch(_){ return 0; } };
      const U=E2.filter(e=>!db.paid[adjKey(e.id,mm,h)]&&net(e)>0.004); if(!U.length) return;
      const amt=U.reduce((a,e)=>a+net(e),0);
      items.push(['pay',`💰 <b>Gaji ${lbl} ${due}</b>`,`${E2.length-U.length}/${E2.length} dibayar · baki ${RM0(amt)}`]); };
    chk(pm,2,'16–'+lastDay(pm)+' '+monthLabel(pm).split(' ')[0],'belum dibayar'); chk(pm,0,'sebulan '+monthLabel(pm).split(' ')[0],'belum dibayar');
    if(d>=14) chk(m,1,'1–15 '+monthLabel(m).split(' ')[0],d>15?'belum dibayar':d===15?'perlu dibayar hari ini':'perlu dibayar esok');
    if(d>=ld-1){ const w=d===ld?'perlu dibayar hari ini':'perlu dibayar esok'; chk(m,2,'16–'+ld+' '+monthLabel(m).split(' ')[0],w); chk(m,0,'sebulan '+monthLabel(m).split(' ')[0],w); }
  }
  // kerja lebih 11 jam: 7 hari lepas
  if(typeof longDays==='function'){ const f=addD(td,-6), N=db.employees.filter(e=>longDays(e.id,f,td).length);
    if(N.length) items.push(['time',`⏱ <b>${N.length} staff kerja lebih ${typeof LONG_H!=='undefined'?LONG_H:11} jam</b>`,'7 hari lepas · '+N.slice(0,4).map(e=>E(String(e.name).split(' ')[0])).join(', ')]); }
  el.innerHTML=items.map(([g,t,s])=>`<div data-go="${g}">${t}<span class="hm-sub">${s}</span></div>`).join('');
  count();
}

function draw(){ if(!ensure()) return; try{ today(); }catch(e){ console.error(e); } try{ cost(); }catch(e){ console.error(e); } try{ own(); }catch(e){ console.error(e); } }
let ready=false, tm=null; const later=()=>{ clearTimeout(tm); tm=setTimeout(draw,150); };
window.addEventListener('alfaz:owner',()=>{
  if(ready) return; ready=true;
  if(typeof window.renderDash==='function'){ const o=window.renderDash; window.renderDash=function(){ const r=o.apply(this,arguments); later(); return r; }; }
  ['alfaz:kt','alfaz:stok'].forEach(ev=>window.addEventListener(ev,later));
  setInterval(()=>{ if(!document.hidden&&$('#t-dash')&&!$('#t-dash').classList.contains('hide')) draw(); },60000);
  draw();
});
})();
