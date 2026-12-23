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
.ms-l{display:grid;gap:10px;max-height:60vh;overflow:auto}
.ms-s{border:1px solid var(--line);border-radius:12px;padding:10px 12px}
.ms-n{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:4px}
.ms-r{display:grid;grid-template-columns:1fr auto auto;gap:6px;align-items:center;padding:6px 0;border-top:1px solid var(--line);font-size:14px}
.ms-r:first-of-type{border-top:0}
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
.hm-ch{margin-top:12px;background:var(--bg);border-radius:12px;padding:10px 10px 6px}
.hm-ch-h{display:flex;justify-content:space-between;gap:8px;margin-bottom:4px}
.hm-ch-p{position:relative;display:grid;grid-template-columns:repeat(7,1fr);gap:6px;align-items:end}
.hm-ch-p u{position:absolute;left:0;right:0;border-top:1px dashed var(--muted);opacity:.6;text-decoration:none;pointer-events:none}
.hm-ch-c{display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%;cursor:pointer;min-width:0}
.hm-ch-c i{display:block;width:62%;max-width:26px;background:var(--pri);opacity:.45;border-radius:4px 4px 0 0}
.hm-ch-c.y i{opacity:1}.hm-ch-c.sel i{opacity:1;outline:2px solid var(--card);box-shadow:0 0 0 4px var(--pri)}
.hm-ch-c small{font-size:11px;color:var(--text);font-weight:600;height:15px;line-height:15px;font-variant-numeric:tabular-nums}
.hm-ch-c em{font-style:normal;font-size:10.5px;color:var(--muted)}
.hm-ch-x{display:grid;grid-template-columns:repeat(7,1fr);gap:6px;border-top:1px solid var(--line);margin-top:2px;padding-top:4px}
.hm-ch-x span{text-align:center;font-size:11.5px;color:var(--muted)}.hm-ch-x span.y{color:var(--text);font-weight:700}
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
  $('#hmOwn').onclick=e=>{ const r=e.target.closest('[data-go]'); if(!r) return; if(r.dataset.go==='miss') return showMiss(); if(r.dataset.go.startsWith('lp:')&&window.alfazPR) return window.alfazPR.show(r.dataset.go);
    if(r.dataset.go.startsWith('pay|')){ const [,mm,h]=r.dataset.go.split('|'); goT('pay'); const pm=$('#payMonth'), ph=$('#payHalf'); if(pm) pm.value=mm; if(ph&&+h) ph.value=h; if(typeof renderPay==='function') renderPay(); return; } goT(r.dataset.go); };
  grab();
  return top;
}
function count(){
  const n=($('#hmActL')?.children.length||0)+($('#hmOwn')?.children.length||0);
  const c=$('#hmCnt'); if(c){ c.hidden=!n; c.textContent=n; }
  const d=$('#hmDone'); if(d) d.hidden=!!n;
  const all=[...($('#hmActL')?.children||[]),...($('#hmOwn')?.children||[])]; all.forEach((x,i)=>x.classList.toggle('first',i===0));
}

/* Graf jualan 7 hari (berakhir semalam). Satu siri, bar nipis; tekan bar untuk lihat nilai. */
const kf=n=>n>=10000?Math.round(n/1000)+'k':Math.round(n).toLocaleString('en-MY');
const DS=['Ahd','Isn','Sel','Rab','Kha','Jum','Sab'];
function chart(K,y){
  const rows=K.rows(), D=[]; for(let i=6;i>=0;i--){ const d=addD(y,-i), r=rows.get(d); D.push({d,v:r?+r.total||0:null,cl:K.isClosed(d)}); }
  const V=D.filter(x=>x.v!=null); if(V.length<2) return '';
  const mx=Math.max(...V.map(x=>x.v)), avg=V.reduce((a,x)=>a+x.v,0)/V.length, best=V.reduce((a,x)=>x.v>a.v?x:a);
  const H=96, h=v=>Math.max(3,Math.round(v/mx*H));
  return `<div class="hm-ch"><div class="hm-ch-h"><span class="hm-m">Jualan 7 hari</span><span class="hm-m" data-chcap>Purata ${RM0(avg)}</span></div>
    <div class="hm-ch-p" style="height:${H+16}px"><u style="bottom:${h(avg)+16}px" title="Purata ${RM0(avg)}"></u>${D.map(x=>`<div class="hm-ch-c${x.d===y?' y':''}" data-chd="${x.d}" data-chv="${x.v??''}" data-chcl="${x.cl?1:''}">
      <small>${x.v!=null&&(x===best||x.d===y)?kf(x.v):''}</small>${x.v!=null?`<i style="height:${h(x.v)}px"></i>`:`<em>${x.cl?'tutup':'–'}</em>`}</div>`).join('')}</div>
    <div class="hm-ch-x">${D.map(x=>`<span${x.d===y?' class="y"':''}>${DS[new Date(x.d+'T00:00').getDay()]}</span>`).join('')}</div></div>`;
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
    sales+=chart(K,y);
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
  el.onclick=e=>{ const g=e.target.closest('[data-go]'); if(g) return goT(g.dataset.go);
    const c=e.target.closest('[data-chd]'); if(c){ el.querySelectorAll('.hm-ch-c.sel').forEach(x=>x.classList.remove('sel')); c.classList.add('sel');
      const cap=el.querySelector('[data-chcap]'); if(cap) cap.innerHTML=`<b style="color:var(--text)">${dl(c.dataset.chd)}</b> · ${c.dataset.chv?RM(c.dataset.chv):c.dataset.chcl?'Kedai tutup':'Tiada closing'}`; } };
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
    const chk=(mm,h,lbl,due)=>{ const [pf,pt]=periodRange(mm,h), E2=db.employees.filter(e=>(!e.end||e.end>=pf)&&(!e.start||e.start<=pt)&&(h===0?e.freq==='monthly':e.freq!=='monthly'));
      const net=e=>{ try{ return payroll(e.id,mm,h).net||0; }catch(_){ return 0; } };
      const U=E2.filter(e=>!db.paid[adjKey(e.id,mm,h)]&&net(e)>0.004); if(!U.length) return;
      const amt=U.reduce((a,e)=>a+net(e),0);
      items.push([`pay|${mm}|${h}`,`💰 <b>Gaji ${lbl} ${due}</b>`,`${E2.length-U.length}/${E2.length} dibayar · baki ${RM0(amt)}`]); };
    chk(pm,2,'16–'+lastDay(pm)+' '+monthLabel(pm).split(' ')[0],'belum dibayar'); chk(pm,0,'sebulan '+monthLabel(pm).split(' ')[0],'belum dibayar');
    if(d>=14) chk(m,1,'1–15 '+monthLabel(m).split(' ')[0],d>15?'belum dibayar':d===15?'perlu dibayar hari ini':'perlu dibayar esok');
    if(d>=ld-1){ const w=d===ld?'perlu dibayar hari ini':'perlu dibayar esok'; chk(m,2,'16–'+ld+' '+monthLabel(m).split(' ')[0],w); chk(m,0,'sebulan '+monthLabel(m).split(' ')[0],w); }
  }
  // kerja lebih 11 jam: 7 hari lepas
  if(typeof longDays==='function'){ const f=addD(td,-6), N=db.employees.filter(e=>longDays(e.id,f,td).length);
    if(N.length) items.push(['time',`⏱ <b>${N.length} staff kerja lebih ${typeof LONG_H!=='undefined'?LONG_H:11} jam</b>`,'7 hari lepas · '+N.slice(0,4).map(e=>E(String(e.name).split(' ')[0])).join(', ')]); }
  // tak punch masuk pada hari bekerja (7 hari lepas, tidak termasuk hari ini & hari mohon cuti)
  try{ const T=db.times||[], K=window.alfazKt, rd=String(db.settings.restDay??''), miss=new Map();
    const work=d=>String(new Date(d+'T00:00').getDay())!==rd&&!(typeof isHoliday==='function'&&isHoliday(d))&&!(K&&K.isClosed&&K.isClosed(d))&&T.some(t=>t.date===d);
    const L=(db.employees||[]).filter(e=>T.some(t=>t.emp===e.id&&t.date>=addD(td,-30)));
    for(let i=7;i>=1;i--){ const d=addD(td,-i); if(!work(d)) continue;
      L.forEach(e=>{ if(e.start&&e.start>d||e.end&&e.end<d) return;
        if(T.some(t=>t.emp===e.id&&t.date===d)) return;
        if((db.leaves||[]).some(l=>l.emp===e.id&&l.status!=='R'&&l.from<=d&&l.to>=d)) return;
        (miss.get(e)||miss.set(e,[]).get(e)).push(d); }); }
    if(miss.size){ const n=[...miss.values()].reduce((a,x)=>a+x.length,0);
      MISS=miss; items.push(['miss',`🚫 <b>${miss.size} staff tak punch masuk</b> · ${n} hari`,'7 hari lepas, tiada cuti · '+[...miss].map(([e,ds])=>E(String(e.name).split(/[ /]/)[0])+' ('+ds.map(d=>+d.slice(8)).join(', ')+'/'+ds[ds.length-1].slice(5,7)+')').join(', ')]); }
    else MISS=null;
  }catch(e){ console.error(e); }
  try{ if(window.alfazPR) window.alfazPR.items().forEach(x=>items.push(x)); }catch(e){ console.error(e); }
  el.innerHTML=items.map(([g,t,s])=>`<div data-go="${g}">${t}<span class="hm-sub">${s}</span></div>`).join('');
  count();
}

/* Senarai staff tak punch (tekan dari Perlu tindakan) */
let MISS=null;
const HRI=['Ahad','Isnin','Selasa','Rabu','Khamis','Jumaat','Sabtu'];
function showMiss(){
  if(!MISS||!window.dlg) return goT('time');
  const n=[...MISS.values()].reduce((a,x)=>a+x.length,0);
  $('#dlgBody').innerHTML=`<h2 style="margin-top:0">🚫 Tak punch masuk</h2>
    <div class="muted" style="font-size:13.5px;margin-bottom:12px">${MISS.size} staff · ${n} hari · 7 hari lepas, tiada cuti dimohon. Tekan <b>+ Jam</b> kalau staff terlupa punch, atau <b>Cuti</b> untuk rekod cuti.</div>
    <div class="ms-l">${[...MISS].map(([e,ds])=>`<div class="ms-s"><div class="ms-n"><b>${E(e.name)}</b><span class="tag bad">${ds.length} hari</span></div>
      ${ds.map(d=>`<div class="ms-r"><span>${HRI[new Date(d+'T00:00').getDay()]}, ${d.slice(8,10)}/${d.slice(5,7)}</span><button type="button" class="btn sm" data-mt="${e.id}|${d}">+ Jam</button><button type="button" class="btn sm" data-ml="${e.id}|${d}">Cuti</button></div>`).join('')}</div>`).join('')}</div>
    <div class="row" style="margin-top:14px"><button type="button" class="btn" onclick="dlg.close()">Tutup</button></div>`;
  $('#dlgBody').onclick=ev=>{ const b=ev.target.closest('[data-mt],[data-ml]'); if(!b) return; const [id,d]=(b.dataset.mt||b.dataset.ml).split('|'); dlg.close();
    if(b.dataset.mt){ goT('time'); const f=$('#timeForm'); if(typeof resetTimeForm==='function') resetTimeForm(); f.elements.emp.value=id; f.elements.date.value=d; if(typeof autoDayType==='function') autoDayType(f);
      const a=$('#t-time .m-add'); if(a&&a.offsetParent) a.click(); else f.scrollIntoView({behavior:'smooth'}); }
    else { goT('leave'); const f=$('#leaveForm'); f.elements.emp.value=id; f.elements.from.value=d; f.elements.to.value=d; f.elements.from.dispatchEvent(new Event('change',{bubbles:true}));
      const a=$('#t-leave .m-add'); if(a&&a.offsetParent) a.click(); else f.scrollIntoView({behavior:'smooth'}); } };
  dlg.showModal();
}
function draw(){ if(!ensure()) return; try{ today(); }catch(e){ console.error(e); } try{ cost(); }catch(e){ console.error(e); } try{ own(); }catch(e){ console.error(e); } }
let ready=false, tm=null; const later=()=>{ clearTimeout(tm); tm=setTimeout(draw,150); };
window.addEventListener('alfaz:owner',()=>{
  if(ready) return; ready=true;
  if(typeof window.renderDash==='function'){ const o=window.renderDash; window.renderDash=function(){ const r=o.apply(this,arguments); later(); return r; }; }
  ['alfaz:kt','alfaz:stok','alfaz:pr'].forEach(ev=>window.addEventListener(ev,later));
  setInterval(()=>{ if(!document.hidden&&$('#t-dash')&&!$('#t-dash').classList.contains('hide')) draw(); },60000);
  draw();
});
})();
