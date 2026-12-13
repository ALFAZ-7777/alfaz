/* Alfaz Sistem — HR Fasa 3: Prestasi, Masuk & berhenti, Laporan / Borang EA, Pengumuman.
   Disimpan:
   - Prestasi: db.adj[<tempoh akhir bulan>] = {..., pr:{b,l,t}, prn, pb}  (pb = bonus prestasi, masuk gaji)
   - Berhenti: e.end, e.endWhy, e.endNote, e.loanDue ('YYYY-MM#h' — baki pinjaman dipotong penuh), adj.lv/lvd (bayaran baki cuti)
   - Staff baru: e.onb = {item:true}; senarai semak: db.settings.onbList
   - Baki cuti hujung tahun: adj.lv/lvd (tahunan) & adj.ls/lsd (MC) pada tempoh gaji akhir Disember; e.lvPay = {tahun:{al,sl,amt,at}}
   - Pengumuman: notice/{id} = {title, body, to:['all']|[empId], at}; noticeread/{id_emp} = {n, emp, name, at} */
(function(){
'use strict';
if(!window.firebase||!window.FIREBASE_CONFIG) return;
const $=s=>document.querySelector(s);
const E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=n=>String(n).padStart(2,'0');
const todayS=()=>{ const d=new Date(); return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate()); };
const ym=()=>todayS().slice(0,7);
const dmy=s=>s?s.slice(8,10)+'/'+s.slice(5,7)+'/'+s.slice(0,4):'';
const BL=['Jan','Feb','Mac','Apr','Mei','Jun','Jul','Ogo','Sep','Okt','Nov','Dis'];
const fin=e=>e.freq==='monthly'?0:2; // tempoh gaji akhir bulan (caruman, elaun kehadiran, bonus prestasi)
const active=(e,d)=>!e.end||e.end>=d;
const emps=(d)=>(db.employees||[]).filter(e=>active(e,d||todayS())).sort((a,b)=>a.name.localeCompare(b.name));
const adjOf=(e,m)=>db.adj[adjKey(e.id,m,fin(e))]||{};
const setAdj=(e,m,o)=>{ const k=adjKey(e.id,m,fin(e)); db.adj[k]={...(db.adj[k]||{}),...o}; Object.keys(db.adj[k]).forEach(x=>{ if(db.adj[k][x]===undefined) delete db.adj[k][x]; }); };
const paidFin=(e,m)=>!!db.paid[adjKey(e.id,m,fin(e))];
const el0=el=>{ el.oninput=null; el.onchange=null; el.onclick=null; }; // elak pengendali dari paparan lain
const refresh=()=>{ save(); if(typeof window.render==='function') window.render(); };
let fs=null;

const css=document.createElement('style');
css.textContent=`
.bc-g{display:grid;grid-template-columns:96px minmax(0,1fr) 72px;gap:8px;align-items:center;font-size:13.5px;padding:3px 0}.bc-g input{padding:6px 8px;text-align:right}
.bc-pd{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:6px;font-size:14px}
.x3-top{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:10px}
.x3-top input,.x3-top select{width:auto}
.x3-pod{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-bottom:12px}
.x3-pod div{border:1px solid var(--line);border-radius:12px;padding:10px;text-align:center;background:var(--bg)}
.x3-pod .r{font-size:22px}.x3-pod b{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.x3-pod small{color:var(--muted)}
.x3-row{border-top:1px solid var(--line);padding:10px 2px}
.x3-row:first-child{border-top:0}
.x3-h{display:flex;align-items:center;gap:10px;cursor:pointer}
.x3-rk{width:28px;height:28px;border-radius:50%;background:var(--pri-soft);color:var(--pri);display:flex;align-items:center;justify-content:center;font-weight:800;flex:none;font-size:13px}
.x3-nm{flex:1;min-width:0}.x3-nm b{display:block}.x3-nm span{font-size:12.5px;color:var(--muted)}
.x3-sc{font-weight:800;white-space:nowrap}.x3-sc .st{color:#f59e0b}
.x3-ed{margin-top:10px;display:grid;gap:8px}
.x3-cr{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap}
.x3-stars button{border:0;background:none;font-size:24px;line-height:1;padding:2px;cursor:pointer;color:var(--line)}
.x3-stars button.on{color:#f59e0b}
.x3-f{display:grid;grid-template-columns:1fr 1fr;gap:8px}.x3-f .w{grid-column:1/-1}
.x3-chk label{display:flex;gap:8px;align-items:center;padding:5px 0;margin:0;color:var(--text);font-size:14px}.x3-chk input{width:auto}
.x3-bar{height:7px;border-radius:5px;background:var(--line);overflow:hidden;margin-top:4px;max-width:220px}.x3-bar i{display:block;height:100%;background:var(--ok)}
.x3-sum{border:1px solid var(--line);border-radius:12px;padding:10px 12px;background:var(--bg);font-size:14px}
.x3-sum .l{display:flex;justify-content:space-between;gap:8px;padding:3px 0}.x3-sum .l b{font-variant-numeric:tabular-nums}
.x3-kpi{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin-bottom:12px}
.x3-kpi div{border:1px solid var(--line);border-radius:12px;padding:10px;background:var(--bg)}.x3-kpi small{color:var(--muted);font-size:12px}.x3-kpi b{display:block;font-size:17px}
.x3-ch{display:flex;align-items:flex-end;gap:4px;height:150px;padding:8px 4px 0;border-bottom:1px solid var(--line);margin-bottom:4px}
.x3-ch div{flex:1;display:flex;flex-direction:column;justify-content:flex-end;height:100%;min-width:0}
.x3-ch i{display:block;background:var(--pri);border-radius:4px 4px 0 0;min-height:2px}
.x3-chl{display:flex;gap:4px;padding:0 4px;font-size:11px;color:var(--muted)}.x3-chl span{flex:1;text-align:center}
.x3-tw{overflow-x:auto}.x3-t{width:100%;border-collapse:collapse;font-size:13px}.x3-t th,.x3-t td{padding:6px;border-bottom:1px solid var(--line);text-align:right;white-space:nowrap}.x3-t th:first-child,.x3-t td:first-child{text-align:left}
.x3-nt{border:1px solid var(--line);border-radius:12px;padding:10px 12px;margin-bottom:8px}
.x3-nt h4{margin:0 0 4px;font-size:15px}.x3-nt p{margin:4px 0;white-space:pre-wrap;font-size:14px}
.x3-nt .m{font-size:12px;color:var(--muted)}
.x3-rd{display:flex;flex-wrap:wrap;gap:4px;margin-top:6px}
@media (max-width:600px){.x3-kpi{grid-template-columns:1fr 1fr}.x3-f{grid-template-columns:1fr}}`;
document.head.appendChild(css);

/* ================= 1. PRESTASI ================= */
const CR=[['b','Kebersihan'],['l','Layanan pelanggan'],['t','Kerja berpasukan']];
let pm='', pOpen='';
function autoHadir(e,m){ // markah kehadiran automatik (1–5)
  const [from,to]=periodRange(m,0), L=(window.hrLogAll?window.hrLogAll():[]).filter(x=>x.emp===e.id&&x.date>=from&&x.date<=to);
  const n=t=>L.filter(x=>x.type===t).length;
  let ul=0; (db.leaves||[]).filter(l=>l.emp===e.id&&l.status==='A'&&l.type==='UL').forEach(l=>ul+=leaveDaysInRange(l,from,to));
  let s=5-n('lewat')-2*n('ponteng')-n('amaran')-2*n('salah')-0.5*ul+0.5*n('baik');
  s=Math.max(1,Math.min(5,s));
  const why=[n('lewat')&&`lewat ${n('lewat')}`,n('ponteng')&&`tidak hadir ${n('ponteng')}`,(n('amaran')+n('salah'))&&`disiplin ${n('amaran')+n('salah')}`,ul&&`tanpa gaji ${ul} hari`,n('baik')&&`pujian ${n('baik')}`].filter(Boolean);
  return {s:Math.round(s*2)/2,why};
}
function score(e,m){
  const a=adjOf(e,m), pr=a.pr||{}, h=autoHadir(e,m), v=[h.s,...CR.map(([k])=>+pr[k]||0).filter(Boolean)];
  return {h,pr,rated:CR.some(([k])=>+pr[k]),avg:Math.round(v.reduce((x,y)=>x+y,0)/v.length*10)/10,pb:+a.pb||0,prn:a.prn||''};
}
const stars=v=>{ const f=Math.round(v); return '★'.repeat(f)+'☆'.repeat(5-f); };
function presHTML(){
  if(!pm) pm=ym();
  const L=emps(pm+'-01').map(e=>({e,...score(e,pm)})).sort((a,b)=>b.avg-a.avg||a.e.name.localeCompare(b.e.name));
  const top=L.filter(x=>x.rated).slice(0,3), pbT=L.reduce((t,x)=>t+x.pb,0);
  return `<div class="x3-top"><input type="month" data-xpm value="${pm}"><span class="muted" style="font-size:13px">Kehadiran dikira automatik daripada Disiplin &amp; cuti. Nilai 3 kriteria lain dengan bintang.</span></div>
    ${top.length?`<div class="x3-pod">${top.map((x,i)=>`<div><div class="r">${['🥇','🥈','🥉'][i]}</div><b>${E(x.e.name.split(' ')[0])}</b><small>${x.avg.toFixed(1)} / 5</small></div>`).join('')}</div>`:''}
    ${pbT?`<div class="note" style="margin:-4px 0 8px">Jumlah bonus prestasi ${E(monthLabel(pm))}: <b>${rm(pbT)}</b></div>`:''}
    <div class="hr-list">${L.map((x,i)=>`<div class="x3-row" data-xp="${x.e.id}"><div class="x3-h"><div class="x3-rk">${i+1}</div>
      <div class="x3-nm"><b>${E(x.e.name)}</b><span>Kehadiran ${x.h.s}${x.h.why.length?' ('+E(x.h.why.join(', '))+')':''}${x.rated?'':' · belum dinilai'}${x.pb?' · bonus '+rm(x.pb):''}</span></div>
      <div class="x3-sc"><span class="st">${stars(x.avg)}</span> ${x.avg.toFixed(1)}</div></div>${pOpen===x.e.id?presEd(x):''}</div>`).join('')||'<div class="empty">Tiada pekerja.</div>'}</div>`;
}
function presEd(x){
  const e=x.e, paid=paidFin(e,pm);
  return `<div class="x3-ed" data-xed>
    <div class="x3-cr"><span>Kehadiran <span class="muted">(auto)</span></span><b>${stars(x.h.s)} ${x.h.s}</b></div>
    ${CR.map(([k,n])=>`<div class="x3-cr"><span>${n}</span><span class="x3-stars" data-xc="${k}" data-xv="${+x.pr[k]||0}">${[1,2,3,4,5].map(s=>`<button type="button" data-xs="${s}" class="${s<=(+x.pr[k]||0)?'on':''}" aria-label="${s} bintang">★</button>`).join('')}</span></div>`).join('')}
    <div class="x3-f"><div><label>Bonus prestasi (RM)</label><input type="number" min="0" step="0.01" data-xpb value="${x.pb||''}" placeholder="0.00"></div>
      <div><label>Catatan</label><input data-xpn maxlength="200" value="${E(x.prn)}" placeholder="cth: Rajin bantu closing"></div></div>
    ${paid?'<div class="hr-sug">Gaji akhir bulan ini sudah ditanda dibayar. Bonus baharu akan menukar jumlah gaji.</div>':''}
    <div class="note" style="margin:0">Bonus prestasi masuk slip ${e.freq==='monthly'?'gaji bulan ini':'gaji 16–akhir bulan'} sebagai baris "Bonus prestasi".</div>
    <div><button type="button" class="btn pri" data-xpsave>Simpan</button> <button type="button" class="btn" data-xpclose>Tutup</button></div></div>`;
}
function presWire(el){
  el.onchange=ev=>{ if(ev.target.matches('[data-xpm]')){ pm=ev.target.value||ym(); pOpen=''; draw(); } };
  el.onclick=ev=>{
    const s=ev.target.closest('[data-xs]'); if(s){ const g=s.parentElement; g.dataset.xv=s.dataset.xs; g.querySelectorAll('button').forEach(b=>b.classList.toggle('on',+b.dataset.xs<=+s.dataset.xs)); return; }
    if(ev.target.closest('[data-xpclose]')){ pOpen=''; draw(); return; }
    if(ev.target.closest('[data-xpsave]')){
      const r=ev.target.closest('[data-xp]'), e=emp(r.dataset.xp), pr={};
      r.querySelectorAll('[data-xc]').forEach(g=>{ if(+g.dataset.xv) pr[g.dataset.xc]=+g.dataset.xv; });
      const pb=Math.round((+r.querySelector('[data-xpb]').value||0)*100)/100, prn=r.querySelector('[data-xpn]').value.trim();
      setAdj(e,pm,{pr,prn:prn||undefined,pb:pb||undefined}); pOpen=''; refresh(); draw(); return; }
    const h=ev.target.closest('.x3-h'); if(h){ const id=h.parentElement.dataset.xp; pOpen=pOpen===id?'':id; draw(); }
  };
}

/* ================= 2. MASUK & BERHENTI ================= */
const ONB=['Seragam / apron diberi','Kunci & akses kedai','Taklimat kebersihan & keselamatan makanan','Latihan kaunter / juruwang','Salinan IC & akaun bank','Sijil makanan & suntikan tifoid','Akaun app staff'];
const onbList=()=>Array.isArray(db.settings.onbList)&&db.settings.onbList.length?db.settings.onbList:ONB;
const okKKM=x=>x&&x>=todayS();
function onbAuto(e,it){ if(/akaun app/i.test(it)) return !!e.uid; if(/sijil makanan|tifoid/i.test(it)) return okKKM(e.fhExp)&&okKKM(e.tyExp); if(/IC.*bank|bank.*IC/i.test(it)) return !!(e.ic&&e.bank); return null; }
const onbDone=(e,it)=>{ const a=onbAuto(e,it); return a!=null?a:!!(e.onb||{})[it]; };
let mbAll=false, mbOpen='', mbSet=false, quit=null; // quit: {id, last, why, note, lvd, ln, acc}
const WHY=['Letak jawatan','Tamat kontrak','Diberhentikan','Lain-lain'];
const daysSince=s=>Math.round((new Date(todayS())-new Date(s))/864e5);
function lvCalc(e,last){
  const y=last.slice(0,4), st=e.start&&e.start>y+'-01-01'?e.start:y+'-01-01';
  const months=Math.max(0,(+last.slice(0,4)-+st.slice(0,4))*12+(+last.slice(5,7)-+st.slice(5,7))+(+last.slice(8,10)>=+st.slice(8,10)?1:0));
  const ent=Math.floor((+e.al||0)*Math.min(12,months)/12*2)/2, used=leaveUsed(e.id,y).AL||0;
  const rate=isMonthly(e)?(+e.basic||0)/26:(+e.hours||8)*hourlyRate(e);
  return {months:Math.min(12,months),ent,used,bal:Math.max(0,ent-used),rate:Math.round(rate*100)/100};
}
function finPer(e,last){ const m=last.slice(0,7); return [m,e.freq==='monthly'?0:(+last.slice(8,10)<=15?1:2)]; }
function loanLeft(e,m,h){ // baki pinjaman sebelum tempoh akhir (akan dipotong penuh)
  const k=m+'#'+h; let t=0; (e.loans||[]).forEach(L=>{ const S=loanSched({...e,loanDue:''},L); t+=L.amt-Object.keys(S).filter(x=>x<k).reduce((a,x)=>a+S[x],0); });
  return Math.max(0,Math.round(t*100)/100);
}
function mbHTML(){
  const A=emps(), L=onbList();
  const newS=A.filter(e=>mbAll||(e.start&&daysSince(e.start)<=120));
  const ex=(db.employees||[]).filter(e=>e.end).sort((a,b)=>b.end.localeCompare(a.end));
  return `<div class="hr-sec" style="margin-top:0"><div class="x3-top" style="justify-content:space-between;margin:0"><h3 style="margin:0">🆕 Staff baru — senarai semak</h3>
      <span><label style="display:inline-flex;gap:6px;align-items:center;margin:0;font-size:13px"><input type="checkbox" data-xall style="width:auto" ${mbAll?'checked':''}> Semua staff</label> <button type="button" class="btn sm" data-xmset>⚙</button></span></div>
    ${mbSet?`<div style="margin:8px 0"><label>Senarai semak (satu setiap baris)</label><textarea data-xol rows="6">${E(L.join('\n'))}</textarea>
      <div class="note" style="margin:4px 0">Item "Akaun app staff", "Sijil makanan &amp; tifoid" dan "Salinan IC &amp; akaun bank" ditanda automatik.</div><button type="button" class="btn sm pri" data-xosave>Simpan</button></div>`:''}
    ${newS.length?newS.map(e=>{ const d=L.filter(it=>onbDone(e,it)).length;
      return `<div class="x3-row" data-xo="${e.id}"><div class="x3-h"><div class="x3-nm"><b>${E(e.name)}</b><span>${e.start?'Mula '+dmy(e.start):'Tarikh mula belum diisi'} · ${d}/${L.length} selesai</span><div class="x3-bar"><i style="width:${d/L.length*100}%"></i></div></div><span class="muted">${mbOpen===e.id?'▴':'▾'}</span></div>
        ${mbOpen===e.id?`<div class="x3-chk" style="margin-top:8px">${L.map(it=>{ const a=onbAuto(e,it); return `<label><input type="checkbox" data-xit="${E(it)}" ${onbDone(e,it)?'checked':''} ${a!=null?'disabled':''}> ${E(it)}${a!=null?' <span class="muted" style="font-size:12px">(auto)</span>':''}</label>`; }).join('')}</div>`:''}</div>`; }).join('')
      :'<div class="muted" style="padding:8px 0">Tiada staff baru (mula kerja dalam 120 hari). Tanda "Semua staff" untuk lihat semua.</div>'}</div>
  <div class="hr-sec"><h3>🚪 Proses berhenti kerja</h3>
    ${quit?quitHTML():`<div class="x3-top" style="margin:0"><select data-xq><option value="">— Pilih pekerja —</option>${A.map(e=>`<option value="${e.id}">${E(e.name)}</option>`).join('')}</select><button type="button" class="btn" data-xqgo>Mula</button></div>
      <div class="note" style="margin:6px 0 0">Sistem kira gaji akhir: bayaran baki cuti tahunan dan potongan semua baki pinjaman.</div>`}</div>
  ${ex.length?`<div class="hr-sec"><h3>Bekas staff</h3>${ex.map(e=>`<div class="hr-sum"><span><b>${E(e.name)}</b><div class="muted" style="font-size:12.5px">Hari terakhir ${dmy(e.end)} · ${E(e.endWhy||'')}${e.end>=todayS()?' · <span style="color:var(--warn)">masih bekerja</span>':''}</div></span>
      <span class="ch"><button type="button" class="btn sm" data-emp="${e.id}">Fail</button><button type="button" class="btn sm" data-xundo="${e.id}">Batal berhenti</button></span></div>`).join('')}</div>`:''}`;
}
function quitHTML(){
  const e=emp(quit.id), [m,h]=finPer(e,quit.last), lv=lvCalc(e,quit.last), ln=loanLeft(e,m,h);
  if(quit.lvd==null) quit.lvd=lv.bal;
  const lvPay=Math.round(quit.lvd*lv.rate*100)/100;
  return `<div class="x3-f"><div class="w"><b>${E(e.name)}</b> <span class="muted">${[e.pos?E(e.pos):'',e.start?'mula '+dmy(e.start):''].filter(Boolean).map(x=>'· '+x).join(' ')}</span></div>
    <div><label>Hari terakhir bekerja</label><input type="date" data-xql value="${quit.last}"></div>
    <div><label>Sebab</label><select data-xqw>${WHY.map(w=>`<option ${quit.why===w?'selected':''}>${w}</option>`).join('')}</select></div>
    <div class="w"><label>Catatan</label><input data-xqn maxlength="200" value="${E(quit.note||'')}"></div></div>
    <div class="x3-sum" style="margin-top:10px"><b>Gaji akhir — ${E(periodLabel?(h?periodLabel(m,h):monthLabel(m)):m)}</b>
      <div class="l"><span>Baki cuti tahunan: hak ${lv.ent} hari (${lv.months} bulan) − guna ${lv.used}</span><b>${lv.bal} hari</b></div>
      <div class="l"><span>Hari dibayar <input type="number" min="0" step="0.5" data-xqd value="${quit.lvd}" style="width:80px;display:inline-block;margin-left:4px"> × ${rm(lv.rate)}</span><b>+ ${rm(lvPay)}</b></div>
      ${ln?`<div class="l"><label style="display:flex;gap:6px;align-items:center;margin:0;color:var(--text)"><input type="checkbox" data-xqln style="width:auto" ${quit.ln!==false?'checked':''}> Potong semua baki pinjaman</label><b>− ${rm(ln)}</b></div>`:''}
      <div class="l"><label style="display:flex;gap:6px;align-items:center;margin:0;color:var(--text)"><input type="checkbox" data-xqa style="width:auto" ${quit.acc?'checked':''}> Tutup akses app staff sekarang</label><span></span></div>
      <div class="note" style="margin:4px 0 0">Gaji jam/hari bekerja dikira seperti biasa dari rekod jam sehingga hari terakhir. Bayaran baki cuti tidak dikenakan KWSP.</div></div>
    <div class="row" style="margin-top:10px;gap:8px;flex-wrap:wrap"><button type="button" class="btn pri" data-xqok>Sahkan berhenti</button><button type="button" class="btn" data-xqx>Batal</button></div>`;
}
function readQuit(el){ const g=s=>el.querySelector(s); if(!quit) return;
  const nl=g('[data-xql]').value||quit.last; if(nl!==quit.last){ quit.last=nl; quit.lvd=null; }
  quit.why=g('[data-xqw]').value; quit.note=g('[data-xqn]').value; const d=g('[data-xqd]'); if(d&&quit.lvd!=null&&d.value!=='') quit.lvd=Math.max(0,+d.value||0);
  const l=g('[data-xqln]'); quit.ln=l?l.checked:false; quit.acc=g('[data-xqa]').checked; }
function mbWire(el){
  el.onchange=ev=>{ const t=ev.target;
    if(t.matches('[data-xall]')){ mbAll=t.checked; draw(); return; }
    if(t.matches('[data-xit]')){ const e=emp(t.closest('[data-xo]').dataset.xo); e.onb={...(e.onb||{})}; if(t.checked) e.onb[t.dataset.xit]=true; else delete e.onb[t.dataset.xit]; refresh(); return; }
    if(quit&&t.matches('[data-xql],[data-xqd]')){ readQuit(el); draw(); }
  };
  el.onclick=ev=>{ const t=ev.target;
    if(t.closest('[data-xmset]')){ mbSet=!mbSet; draw(); return; }
    if(t.closest('[data-xosave]')){ db.settings.onbList=el.querySelector('[data-xol]').value.split('\n').map(x=>x.trim()).filter(Boolean).slice(0,20); mbSet=false; refresh(); draw(); return; }
    const o=t.closest('.x3-h'); if(o&&o.parentElement.dataset.xo&&!t.closest('input')){ const id=o.parentElement.dataset.xo; mbOpen=mbOpen===id?'':id; draw(); return; }
    if(t.closest('[data-xqgo]')){ const id=el.querySelector('[data-xq]').value; if(!id) return; quit={id,last:todayS(),why:WHY[0],note:'',lvd:null,ln:true,acc:false}; draw(); return; }
    if(t.closest('[data-xqx]')){ quit=null; draw(); return; }
    if(t.closest('[data-xqok]')){ readQuit(el); const e=emp(quit.id), [m,h]=finPer(e,quit.last), lv=lvCalc(e,quit.last), lvd=quit.lvd??lv.bal, lvPay=Math.round(lvd*lv.rate*100)/100;
      if(!confirm(`Sahkan ${e.name} berhenti kerja, hari terakhir ${dmy(quit.last)}?`)) return;
      Object.assign(e,{end:quit.last,endWhy:quit.why,endNote:quit.note||''});
      if(quit.ln!==false&&loanLeft(e,m,h)) e.loanDue=m+'#'+h; else delete e.loanDue;
      const k=adjKey(e.id,m,h); db.adj[k]={...(db.adj[k]||{})}; if(lvPay>0){ db.adj[k].lv=lvPay; db.adj[k].lvd=lvd; } else { delete db.adj[k].lv; delete db.adj[k].lvd; }
      if(quit.acc&&e.uid) e.access=false;
      const done={id:e.id,why:quit.why,last:quit.last}; quit=null; refresh(); draw();
      if(window.suratPreset&&confirm('Buat surat untuk staff ini sekarang?')) window.suratPreset(done.why==='Letak jawatan'?{type:'henti',emp:done.id,fields:{last:done.last}}:{type:'tamat',emp:done.id,fields:{last:done.last}});
      return; }
    const u=t.closest('[data-xundo]'); if(u){ const e=emp(u.dataset.xundo); if(!confirm(`Batalkan status berhenti ${e.name}?`)) return;
      const [m,h]=finPer(e,e.end), k=adjKey(e.id,m,h); if(db.adj[k]){ delete db.adj[k].lv; delete db.adj[k].lvd; }
      delete e.end; delete e.endWhy; delete e.endNote; delete e.loanDue; refresh(); draw(); }
  };
}

/* ================= 3. LAPORAN & BORANG EA ================= */
let ly='';
function periods(e,m){ return e.freq==='monthly'?[0]:[1,2]; }
function yearData(y){
  const now=ym(), out=[], LOG=window.hrLogAll?window.hrLogAll():[];
  for(let i=1;i<=12;i++){ const m=y+'-'+pad(i); if(m>now) break;
    const r={m,gross:0,net:0,ot:0,hOT:0,er:0,n:0,late:0,inn:0,out:0};
    (db.employees||[]).forEach(e=>{ if(!active(e,m+'-01')||(e.start&&e.start>m+'-31')) return; let any=false;
      periods(e,m).forEach(h=>{ const p=payroll(e.id,m,h); if(p.gross>0) any=true; r.gross+=p.gross; r.net+=p.net; r.ot+=p.otPay; r.hOT+=p.hOT; r.er+=p.epfR+p.socR+p.eisR; });
      if(any) r.n++; if(e.start&&e.start.startsWith(m)) r.inn++; if(e.end&&e.end.startsWith(m)) r.out++; });
    r.late=LOG.filter(x=>x.type==='lewat'&&x.date.startsWith(m)).length;
    out.push(r); }
  return out;
}
function eaData(e,y){
  const t={g1:0,g2:0,g3:0,gross:0,epfE:0,socE:0,eisE:0,pcb:0,unpaid:0,epfR:0,socR:0,eisR:0};
  for(let i=1;i<=12;i++){ const m=y+'-'+pad(i); if(m>ym()) break;
    periods(e,m).forEach(h=>{ const p=payroll(e.id,m,h); if(!(p.gross>0)) return;
      t.g1+=p.basic-p.unpaidDed+p.normalPay+p.otPay+p.leavePay+(p.lvPay||0); t.g2+=p.bonus+(p.pb||0); t.g3+=p.allow+(p.att||0);
      t.gross+=p.gross; t.epfE+=p.epfE; t.socE+=p.socE; t.eisE+=p.eisE; t.pcb+=p.pcb; t.epfR+=p.epfR; t.socR+=p.socR; t.eisR+=p.eisR; if(!p.paid) t.unpaid++; }); }
  Object.keys(t).forEach(k=>t[k]=Math.round(t[k]*100)/100); return t;
}
function eaHTML(e,y){
  const s=db.settings, t=eaData(e,y), n2=v=>(+v||0).toLocaleString('ms-MY',{minimumFractionDigits:2,maximumFractionDigits:2});
  const r=(a,b,v,bold)=>`<tr><td style="width:34px;vertical-align:top">${a}</td><td>${b}</td><td style="text-align:right;white-space:nowrap;${bold?'font-weight:700':''}">${v==null?'':n2(v)}</td></tr>`;
  const kv=(k,v)=>`<tr><td style="width:42%;color:#555">${k}</td><td><b>${E(v||'–')}</b></td></tr>`;
  return `<div style="width:794px;min-height:1123px;box-sizing:border-box;padding:46px 56px;background:#fff;color:#111;font:13px/1.5 Arial,Helvetica,sans-serif">
    <div style="display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid #111;padding-bottom:8px">
      <div><div style="font-size:11px;color:#555">C.P.8A — Pin. ${y}</div><div style="font-size:19px;font-weight:800">BORANG EA</div><div style="font-weight:700">PENYATA SARAAN DARIPADA PENGGAJIAN</div><div>Bagi tahun berakhir 31 Disember ${y}</div></div>
      <div style="text-align:right;font-size:12px"><b>${E(s.company||'')}</b><br>${E(s.coSSM?'SSM '+s.coSSM:'')}<br>${E(s.coAddr||'')}<br>${E(s.coTel?'Tel '+s.coTel:'')}</div></div>
    <h3 style="font-size:14px;margin:16px 0 4px">A. BUTIRAN PEKERJA</h3>
    <table style="width:100%;border-collapse:collapse">${kv('Nama penuh',e.name)}${kv('Jawatan',e.pos)}${kv('No. pekerja',typeof empNo==='function'?empNo(e):'')}${kv('No. K/P',e.ic)}${kv('No. KWSP',e.epfNo)}${kv('No. PERKESO',e.socsoNo||e.ic)}
      ${kv('Tarikh mula bekerja',dmy(e.start))}${e.end?kv('Tarikh berhenti',dmy(e.end)):''}</table>
    <h3 style="font-size:14px;margin:16px 0 4px">B. PENDAPATAN PENGGAJIAN, MANFAAT DAN TEMPAT KEDIAMAN</h3>
    <table style="width:100%;border-collapse:collapse">${r('1.','(a) Gaji kasar, upah atau gaji cuti (termasuk gaji lebih masa)',t.g1)}${r('','(b) Fi, komisen atau bonus',t.g2)}
      ${r('','(c) Tip kasar, perkuisit, penerimaan sagu hati atau elaun-elaun lain',t.g3)}${r('','(d) Cukai pendapatan yang dibayar oleh majikan',0)}${r('2.','Manfaat berupa barangan',0)}${r('3.','Nilai tempat kediaman',0)}
      ${r('','<b>JUMLAH</b>',t.gross,true)}</table>
    <h3 style="font-size:14px;margin:16px 0 4px">C. PENCEN DAN LAIN-LAIN</h3><table style="width:100%">${r('1.','Pencen',0)}${r('2.','Anuiti atau bayaran berkala lain',0)}</table>
    <h3 style="font-size:14px;margin:16px 0 4px">D. JUMLAH POTONGAN</h3><table style="width:100%">${r('1.','Potongan Cukai Bulanan (PCB) yang dibayar kepada LHDNM',t.pcb)}${r('2.','Arahan potongan CP 38',0)}${r('3.','Zakat yang dibayar melalui potongan gaji',0)}</table>
    <h3 style="font-size:14px;margin:16px 0 4px">E. CARUMAN DIBAYAR OLEH PEKERJA</h3><table style="width:100%">${r('1.','Kumpulan Wang Simpanan Pekerja (KWSP) — bahagian pekerja',t.epfE)}${r('2.','PERKESO — bahagian pekerja',t.socE)}${r('3.','Sistem Insurans Pekerjaan (SIP) — bahagian pekerja',t.eisE)}</table>
    <h3 style="font-size:14px;margin:16px 0 4px">F. JUMLAH ELAUN / PERKUISIT / PEMBERIAN / MANFAAT YANG DIKECUALIKAN CUKAI</h3><table style="width:100%">${r('','Jumlah',0)}</table>
    <div style="display:flex;justify-content:space-between;align-items:flex-end;margin-top:40px">
      <div style="font-size:12px">Tarikh: ${dmy(todayS())}</div>
      <div style="text-align:center;min-width:240px">${typeof copHTML==='function'?copHTML():''}<div style="border-top:1px solid #111;padding-top:4px;margin-top:6px;font-size:12px">Tandatangan &amp; cop majikan</div></div></div>
    <div style="margin-top:24px;font-size:11px;color:#666;border-top:1px solid #ddd;padding-top:6px">Dijana oleh sistem gaji ${E(s.company||'')}. Jumlah berdasarkan rekod gaji ${y}${t.unpaid?` (${t.unpaid} tempoh belum ditanda dibayar)`:''}. Semak dengan borang rasmi LHDN sebelum diserahkan.</div></div>`;
}
function lapHTML(){
  if(!ly) ly=ym().slice(0,4);
  const D=yearData(ly), sum=k=>D.reduce((a,r)=>a+r[k],0), mx=Math.max(1,...D.map(r=>r.gross+r.er));
  const yrs=[...new Set([ym().slice(0,4),...(db.employees||[]).map(e=>e.start&&e.start.slice(0,4)).filter(Boolean)])].sort().reverse();
  const EM=(db.employees||[]).filter(e=>(!e.end||e.end>=ly+'-01-01')&&(!e.start||e.start<=ly+'-12-31')).sort((a,b)=>a.name.localeCompare(b.name));
  return `<div class="x3-top"><select data-xly>${yrs.map(y=>`<option ${y===ly?'selected':''}>${y}</option>`).join('')}</select><button type="button" class="btn" data-xcsv>CSV caruman ${E(ly)}</button></div>
    <div class="x3-kpi"><div><small>Kos gaji ${E(ly)}</small><b>${rm(sum('gross')+sum('er'))}</b></div><div><small>Bayaran OT</small><b>${rm(sum('ot'))}</b></div>
      <div><small>Jam OT</small><b>${Math.round(sum('hOT'))} jam</b></div><div><small>Rekod lewat</small><b>${sum('late')}</b></div></div>
    <div class="muted" style="font-size:13px">Kos gaji sebulan (gaji kasar + caruman majikan)</div>
    <div class="x3-ch" role="img" aria-label="Kos gaji sebulan">${D.map(r=>`<div title="${BL[+r.m.slice(5)-1]}: ${rm(r.gross+r.er)} (OT ${rm(r.ot)})"><i style="height:${(r.gross+r.er)/mx*100}%"></i></div>`).join('')}</div>
    <div class="x3-chl">${D.map(r=>`<span>${BL[+r.m.slice(5)-1]}</span>`).join('')}</div>
    <div class="x3-tw" style="margin-top:12px"><table class="x3-t ks-t"><thead><tr><th>Bulan</th><th>Staff</th><th>Gaji kasar</th><th>Caruman majikan</th><th>OT</th><th>Jam OT</th><th>Lewat</th><th>Masuk / keluar</th></tr></thead>
      <tbody>${D.map(r=>`<tr><td>${BL[+r.m.slice(5)-1]}</td><td>${r.n}</td><td>${rm(r.gross)}</td><td>${rm(r.er)}</td><td>${rm(r.ot)}</td><td>${Math.round(r.hOT)}</td><td>${r.late}</td><td>${r.inn?'+'+r.inn:''}${r.inn&&r.out?' / ':''}${r.out?'−'+r.out:''}</td></tr>`).join('')}</tbody></table></div>
    <div class="hr-sec"><h3>📄 Borang EA ${E(ly)}</h3><div class="note" style="margin:0 0 6px">Diberi kepada staff sebelum 28 Februari tahun berikutnya. Format ringkas — semak dengan borang rasmi LHDN.</div>
      ${EM.map(e=>{ const t=eaData(e,ly); return `<div class="hr-sum"><span><b>${E(e.name)}</b><div class="muted" style="font-size:12.5px">Pendapatan ${rm(t.gross)} · KWSP ${rm(t.epfE)} · PCB ${rm(t.pcb)}${e.end?' · berhenti '+dmy(e.end):''}</div></span>
        <span class="ch"><button type="button" class="btn sm" data-xea="${e.id}">📤 PDF</button></span></div>`; }).join('')||'<div class="muted">Tiada pekerja.</div>'}<div class="note" data-xeam style="margin:6px 0 0"></div></div>`;
}
function lapWire(el){
  el.onchange=ev=>{ if(ev.target.matches('[data-xly]')){ ly=ev.target.value; draw(); } };
  el.onclick=async ev=>{
    if(ev.target.closest('[data-xcsv]')){
      const rows=[['Nama','No K/P','No KWSP','Bulan','Gaji kasar','KWSP pekerja','KWSP majikan','PERKESO pekerja','PERKESO majikan','SIP pekerja','SIP majikan','PCB']];
      (db.employees||[]).forEach(e=>{ for(let i=1;i<=12;i++){ const m=ly+'-'+pad(i); if(m>ym()) break; const a={g:0,e1:0,r1:0,e2:0,r2:0,e3:0,r3:0,pc:0};
        periods(e,m).forEach(h=>{ const p=payroll(e.id,m,h); a.g+=p.gross; a.e1+=p.epfE; a.r1+=p.epfR; a.e2+=p.socE; a.r2+=p.socR; a.e3+=p.eisE; a.r3+=p.eisR; a.pc+=p.pcb; });
        if(a.g>0) rows.push([e.name,e.ic||'',e.epfNo||'',m,...Object.values(a).map(v=>(Math.round(v*100)/100).toFixed(2))]); } });
      download(`caruman-${ly}.csv`,'﻿'+rows.map(r=>r.map(v=>`"${String(v).replace(/"/g,'""')}"`).join(',')).join('\n'),'text/csv'); return; }
    const b=ev.target.closest('[data-xea]'); if(b){ const e=emp(b.dataset.xea), m=el.querySelector('[data-xeam]');
      if(!window.pdfFromHTML){ m.textContent='Alat PDF tiada.'; return; }
      b.disabled=true; m.textContent='Menyediakan PDF '+e.name+'…';
      try{ const file=await window.pdfFromHTML(eaHTML(e,ly),`Borang-EA-${ly}-`+window.pdfSafe(e.name)+'.pdf'); const s=await window.sharePDF({file,text:`Borang EA ${ly} — ${e.name}`,phone:''});
        m.textContent=s==='download'?'✔ PDF dimuat turun':s==='shared'?'✔ Dikongsi':''; }
      catch(err){ m.textContent='Gagal: '+(err.message||err); } b.disabled=false; }
  };
}

/* ================= 4. PENGUMUMAN ================= */
let NT=[], RD=[], nForm=false, nOpen='';
function umumHTML(){
  const A=emps().filter(e=>e.uid&&e.access!==false);
  const L=NT.slice().sort((a,b)=>(b.at||0)-(a.at||0));
  return `<div class="x3-top"><button type="button" class="btn pri" data-xnn>+ Pengumuman baru</button><span class="muted" style="font-size:13px">Dipaparkan di app staff. Staff tekan "Faham" — admin nampak siapa sudah baca.</span></div>
    ${nForm?`<div class="hr-sec" style="margin-top:0"><div class="x3-f"><div class="w"><label>Tajuk</label><input data-xnt maxlength="80" placeholder="cth: Mesyuarat staff Ahad ini"></div>
      <div class="w"><label>Mesej</label><textarea data-xnb rows="4" maxlength="1500"></textarea></div>
      <div class="w"><label>Kepada</label><select data-xnto><option value="all">Semua staff</option><option value="pick">Pilih staff…</option></select>
        <div data-xnpick hidden class="x3-chk" style="margin-top:6px">${A.map(e=>`<label><input type="checkbox" value="${e.id}"> ${E(e.name)}</label>`).join('')||'<span class="muted">Tiada staff ada akaun app.</span>'}</div></div></div>
      <div style="margin-top:8px"><button type="button" class="btn pri" data-xnsend>Hantar</button> <button type="button" class="btn" data-xnx>Batal</button></div></div>`:''}
    ${L.length?L.map(n=>{ const to=n.to||[], tg=to.includes('all')?A:A.filter(e=>to.includes(e.id)), rd=RD.filter(r=>r.n===n.id), rdS=new Set(rd.map(r=>r.emp));
      return `<div class="x3-nt"><h4>${E(n.title)}</h4><p>${E(n.body)}</p><div class="m">${new Date(n.at).toLocaleString('ms-MY',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit',hour12:false})} · ${to.includes('all')?'Semua staff':tg.length+' staff'}</div>
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-top:6px"><button type="button" class="btn sm" data-xnr="${n.id}">Dibaca ${tg.filter(e=>rdS.has(e.id)).length}/${tg.length} ${nOpen===n.id?'▴':'▾'}</button>
          <span class="ch" style="display:flex;gap:6px"><button type="button" class="btn sm" data-xnwa="${n.id}">📲 WhatsApp</button><button type="button" class="btn sm bad" data-xndel="${n.id}">🗑</button></span></div>
        ${nOpen===n.id?`<div class="x3-rd">${tg.map(e=>`<span class="tag ${rdS.has(e.id)?'ok':''}">${rdS.has(e.id)?'✔':'○'} ${E(e.name.split(' ')[0])}</span>`).join('')}</div>`:''}</div>`; }).join('')
      :'<div class="empty">Belum ada pengumuman.</div>'}`;
}
function umumWire(el){
  el.onchange=ev=>{ if(ev.target.matches('[data-xnto]')) el.querySelector('[data-xnpick]').hidden=ev.target.value!=='pick'; };
  el.onclick=async ev=>{ const t=ev.target;
    if(t.closest('[data-xnn]')){ nForm=true; draw(); el.querySelector('[data-xnt]').focus(); return; }
    if(t.closest('[data-xnx]')){ nForm=false; draw(); return; }
    if(t.closest('[data-xnsend]')){ const ti=el.querySelector('[data-xnt]').value.trim(), bo=el.querySelector('[data-xnb]').value.trim();
      if(!ti||!bo){ alert('Isi tajuk dan mesej.'); return; }
      let to=['all']; if(el.querySelector('[data-xnto]').value==='pick'){ to=[...el.querySelectorAll('[data-xnpick] input:checked')].map(i=>i.value); if(!to.length){ alert('Pilih sekurang-kurangnya seorang staff.'); return; } }
      t.disabled=true; try{ await fs.collection('notice').add({title:ti,body:bo,to,at:Date.now()}); nForm=false; draw(); }catch(err){ t.disabled=false; alert('Gagal: '+(err.code==='permission-denied'?'Kemas kini peraturan Firebase.':err.message)); } return; }
    const r=t.closest('[data-xnr]'); if(r){ nOpen=nOpen===r.dataset.xnr?'':r.dataset.xnr; draw(); return; }
    const w=t.closest('[data-xnwa]'); if(w){ const n=NT.find(x=>x.id===w.dataset.xnwa); if(n) window.open('https://wa.me/?text='+encodeURIComponent(`*📢 ${n.title}*\n\n${n.body}`),'_blank'); return; }
    const d=t.closest('[data-xndel]'); if(d){ if(!confirm('Padam pengumuman ini?')) return; const id=d.dataset.xndel;
      try{ const b=fs.batch(); b.delete(fs.doc('notice/'+id)); RD.filter(x=>x.n===id).forEach(x=>b.delete(fs.doc('noticeread/'+x.id))); await b.commit(); }catch(err){ alert(err.message); } }
  };
}

/* ================= Daftar dalam tab HR ================= */
let host=null, cur='';

/* ---------- Bayar baki cuti hujung tahun (cuti tahunan + MC). Baki tidak dibayar hangus. ---------- */
let bcY='', bcIn={};
function bcCalc(e,y){
  const a=lvCalc(e,y+'-12-31'), f=a.months/12, u=leaveUsed(e.id,y);
  const slEnt=Math.floor((+e.sl||0)*f*2)/2;
  return {al:a.ent,alU:a.used,alB:a.bal,sl:slEnt,slU:u.SL||0,slB:Math.max(0,slEnt-(u.SL||0)),rate:a.rate,months:a.months};
}
const n2=v=>Math.round(v*100)/100;
function bcHTML(){
  const y=bcY||(+todayS().slice(5,7)<=2?String(+todayS().slice(0,4)-1):todayS().slice(0,4)); bcY=y;
  const L=emps(y+'-12-31'), ys=[...new Set([todayS().slice(0,4),String(+todayS().slice(0,4)-1)])];
  let tot=0;
  const rows=L.map(e=>{ const c=bcCalc(e,y), P=(e.lvPay||{})[y], k=adjKey(e.id,y+'-12',fin(e)), locked=!!db.paid[k];
    const head=`<div class="x3-h" style="cursor:auto"><div class="x3-nm"><b>${E(e.name)}</b><span>${rm(c.rate)} sehari${c.months<12?` · ${c.months} bulan bekerja`:''}</span></div></div>`;
    if(e.end) return `<div class="x3-row">${head}<div class="muted" style="font-size:13px">Proses berhenti kerja — baki cuti dikira di Masuk &amp; berhenti.</div></div>`;
    if(P) return `<div class="x3-row">${head}<div class="bc-pd"><span>✔ Dibayar <b>${rm(P.amt)}</b> · ${P.al} hari tahunan + ${P.sl} hari MC</span>${locked?'<span class="muted" style="font-size:12px">slip sudah dibayar</span>':`<button type="button" class="btn sm" data-bcx="${e.id}">↩ Batal</button>`}</div></div>`;
    const i=bcIn[e.id]||{}, da=i.a??c.alB, ds=i.s??c.slB, amt=n2((da+ds)*c.rate); tot+=amt;
    return `<div class="x3-row" data-bce="${e.id}">${head}
      <div class="bc-g"><span>Cuti tahunan</span><span class="muted" style="font-size:12.5px">${c.al} hak − ${c.alU} guna = <b>${c.alB}</b></span><input type="number" min="0" max="${c.alB}" step="0.5" data-bca value="${da}"></div>
      <div class="bc-g"><span>Cuti sakit (MC)</span><span class="muted" style="font-size:12.5px">${c.sl} hak − ${c.slU} guna = <b>${c.slB}</b></span><input type="number" min="0" max="${c.slB}" step="0.5" data-bcs value="${ds}"></div>
      <div class="bc-pd"><span>Bayar <b data-bct>${rm(amt)}</b>${c.alB+c.slB-da-ds>0?` <span class="muted" style="font-size:12px">· ${c.alB+c.slB-da-ds} hari hangus</span>`:''}</span>${locked?'<span class="muted" style="font-size:12px">Slip Dis sudah dibayar</span>':`<button type="button" class="btn sm pri" data-bcp="${e.id}" ${amt>0?'':'disabled'}>Bayar</button>`}</div></div>`; }).join('');
  return `<div class="x3-top"><select data-bcy>${ys.map(v=>`<option ${v===y?'selected':''}>${v}</option>`).join('')}</select><button type="button" class="btn ok" data-bcall>Bayar semua</button></div>
    <div class="note" style="margin-top:0">Pilih berapa hari dibayar untuk setiap staff. Baki yang tidak dibayar <b>hangus</b> (tidak dibawa ke tahun depan). Bayaran masuk slip gaji <b>Disember ${y}</b> (tempoh akhir bulan) dan tidak dikenakan KWSP.<br>Kadar sehari: gaji bulanan ÷ 26, atau jam sehari × kadar sejam. Hak dikira ikut bulan bekerja bagi staff yang mula tahun ini.</div>
    <div class="hr-list">${rows||'<div class="empty">Tiada staff.</div>'}</div>`;
}
function bcPay(e){ const y=bcY, c=bcCalc(e,y), i=bcIn[e.id]||{};
  const da=Math.min(c.alB,Math.max(0,+(i.a??c.alB)||0)), ds=Math.min(c.slB,Math.max(0,+(i.s??c.slB)||0));
  if(db.paid[adjKey(e.id,y+'-12',fin(e))]||(e.lvPay||{})[y]||da+ds<=0) return false;
  setAdj(e,y+'-12',{lv:n2(da*c.rate)||undefined,lvd:da||undefined,ls:n2(ds*c.rate)||undefined,lsd:ds||undefined});
  e.lvPay={...(e.lvPay||{}),[y]:{al:da,sl:ds,amt:n2((da+ds)*c.rate),at:Date.now()}}; delete bcIn[e.id]; return true; }
function bcWire(el){
  el.oninput=ev=>{ const r=ev.target.closest('[data-bce]'); if(!r) return; const id=r.dataset.bce, e=emp(id), c=bcCalc(e,bcY);
    const a=+r.querySelector('[data-bca]').value||0, s=+r.querySelector('[data-bcs]').value||0;
    bcIn[id]={a:Math.min(c.alB,Math.max(0,a)),s:Math.min(c.slB,Math.max(0,s))};
    r.querySelector('[data-bct]').textContent=rm(n2((bcIn[id].a+bcIn[id].s)*c.rate)); };
  el.onchange=ev=>{ if(ev.target.matches('[data-bcy]')){ bcY=ev.target.value; bcIn={}; draw(); } else if(ev.target.closest('[data-bce]')) draw(); };
  el.onclick=ev=>{ const t=ev.target;
    const p=t.closest('[data-bcp]'); if(p){ const e=emp(p.dataset.bcp), c=bcCalc(e,bcY), i=bcIn[e.id]||{};
      if(!confirm(`Bayar baki cuti ${e.name}: ${i.a??c.alB} hari tahunan + ${i.s??c.slB} hari MC? Baki lain hangus.`)) return;
      if(bcPay(e)){ refresh(); draw(); } return; }
    if(t.closest('[data-bcall]')){ const L=emps(bcY+'-12-31').filter(e=>!e.end&&!(e.lvPay||{})[bcY]); if(!L.length) return;
      if(!confirm(`Bayar baki cuti untuk ${L.length} staff ikut hari yang dipilih? Baki lain hangus.`)) return;
      let n=0; L.forEach(e=>{ if(bcPay(e)) n++; }); refresh(); draw(); alert(n+' staff dibayar. Semak slip gaji Disember.'); return; }
    const x=t.closest('[data-bcx]'); if(x){ const e=emp(x.dataset.bcx); if(!confirm('Batalkan bayaran baki cuti '+e.name+'?')) return;
      setAdj(e,bcY+'-12',{lv:undefined,lvd:undefined,ls:undefined,lsd:undefined}); const o={...(e.lvPay||{})}; delete o[bcY]; e.lvPay=o; refresh(); draw(); } };
}
function draw(){ if(!host||!host.isConnected) return; const H={pres:[presHTML,presWire],mb:[mbHTML,mbWire],bc:[bcHTML,bcWire],lap:[lapHTML,lapWire],umum:[umumHTML,umumWire]}[cur]; el0(host); if(!H) return; host.innerHTML=H[0](); H[1](host); }
window.HRX=[{k:'pres',n:'Prestasi'},{k:'mb',n:'Masuk & berhenti'},{k:'bc',n:'Baki cuti'},{k:'lap',n:'Laporan & EA'},{k:'umum',n:'Pengumuman'}].map(x=>({...x,render:el=>{ host=el; cur=x.k; draw(); }}));

window.addEventListener('alfaz:owner',()=>{
  fs=firebase.firestore();
  fs.collection('notice').onSnapshot(q=>{ NT=q.docs.map(d=>({id:d.id,...d.data()})); if(cur==='umum') draw(); },()=>{});
  fs.collection('noticeread').onSnapshot(q=>{ RD=q.docs.map(d=>({id:d.id,...d.data()})); if(cur==='umum') draw(); },()=>{});
});

/* ================= Kad staff: Pengumuman ================= */
let sOn=false;
window.addEventListener('alfaz:staff',ev=>{
  const me=ev.detail||{}; if(sOn||!me.empId) return; sOn=true;
  const f=firebase.firestore(); let A=new Map(), B=new Map(), R=new Set(), showOld=false;
  const draw=()=>{ let c=document.getElementById('sdNote');
    const L=[...new Map([...A,...B]).values()].sort((a,b)=>(b.at||0)-(a.at||0));
    if(!L.length){ if(c) c.remove(); return; }
    if(!c){ const h=$('#pIn')&&$('#pIn').closest('.card'); if(!h) return; c=document.createElement('div'); c.className='card'; c.id='sdNote'; h.before(c); }
    const un=L.filter(n=>!R.has(n.id)), old=L.filter(n=>R.has(n.id));
    const it=(n,u)=>`<div class="x3-nt"${u?' style="border-color:var(--pri)"':''}><h4>${u?'🔵 ':''}${E(n.title)}</h4><p>${E(n.body)}</p><div class="m">${new Date(n.at).toLocaleDateString('ms-MY')}</div>${u?`<button type="button" class="btn sm pri" data-ok="${n.id}" style="margin-top:6px">✔ Faham</button>`:''}</div>`;
    c.innerHTML=`<h2 style="margin-top:0">📢 Pengumuman${un.length?` <span class="tag bad">${un.length} baru</span>`:''}</h2>${un.map(n=>it(n,true)).join('')}
      ${old.length?(showOld||!un.length?old.slice(0,showOld?20:2).map(n=>it(n,false)).join(''):'')+(old.length>(showOld||!un.length?(showOld?20:2):0)?`<button type="button" class="btn sm" data-old>${showOld?'Sembunyi':'Lihat pengumuman lama ('+old.length+')'}</button>`:''):''}`;
    c.onclick=async e=>{ const b=e.target.closest('[data-ok]'); if(b){ b.disabled=true; try{ await f.doc('noticeread/'+b.dataset.ok+'_'+me.empId).set({n:b.dataset.ok,emp:me.empId,name:me.name||'',at:Date.now()}); R.add(b.dataset.ok); draw(); }catch(err){ b.disabled=false; alert('Gagal: '+err.message); } return; }
      if(e.target.closest('[data-old]')){ showOld=!showOld; draw(); } }; };
  const snap=(M)=>q=>{ M.clear(); q.docs.forEach(d=>M.set(d.id,{id:d.id,...d.data()})); draw(); };
  f.collection('notice').where('to','array-contains','all').onSnapshot(snap(A),()=>{});
  f.collection('notice').where('to','array-contains',me.empId).onSnapshot(snap(B),()=>{});
  f.collection('noticeread').where('emp','==',me.empId).onSnapshot(q=>{ R=new Set(q.docs.map(d=>d.data().n)); draw(); },()=>{});
});
})();
