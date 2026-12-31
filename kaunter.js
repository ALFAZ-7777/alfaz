/* Alfaz Sistem — Closing cashier (semua staff & admin), sekali sehari. Tiada POS:
   staff isi jualan ikut cara bayaran, duit keluar dari laci & kira duit ikut pecahan.
   "Sepatutnya ada" disembunyikan daripada staff — keputusan Lebih/Kurang ditunjuk selepas Hantar.
   Firestore:
   kaunter/{tarikh}    = rekod penuh (staff cipta sekali sahaja; admin baca / semak / padam)
   kaunterf/{tarikh}   = {date, keep, by, at} — modal ditinggal untuk esok & tanda sudah closing (staff boleh baca)
   kaunterf/_def       = {keep, methods[], flt[], closed[], open[], shut[]} — tetapan admin (modal awal, cara bayaran, hari tutup, tarikh buka / tutup khas)
   kaunterimg/{tarikh} = {data, type, at} — gambar buku bil / resit (pilihan)
   Jualan & duit keluar disalin automatik ke Kewangan (cash/kt_<tarikh>_*). */
(function(){
'use strict';
if(!window.firebase||!window.FIREBASE_CONFIG) return;
const $=s=>document.querySelector(s);
const E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const r2=n=>Math.round((+n||0)*100)/100;
const RM=n=>'RM '+(+n||0).toLocaleString('ms-MY',{minimumFractionDigits:2,maximumFractionDigits:2});
const N=v=>{ const x=parseFloat(v); return isFinite(x)&&x>0?x:0; };
const DEN=[100,50,20,10,5,1];
const DEF_M=['QR DuitNow','Kad (chip)','ShopeeFood']; // diisi admin; cashier isi tunai sahaja
const OCAT=['Bahan mentah','Gas','Pengangkutan','Peralatan','Lain-lain'];
const TOL=5; // beza melebihi RM 5 → staff wajib tulis sebab
const HARI=['Ahad','Isnin','Selasa','Rabu','Khamis','Jumaat','Sabtu'];
const BLN=['Jan','Feb','Mac','Apr','Mei','Jun','Jul','Ogo','Sep','Okt','Nov','Dis'];
// Hari perniagaan: waktu Malaysia tolak 6 jam (closing selepas tengah malam dikira untuk hari sebelumnya)
const bday=ms=>new Date(ms+2*3600e3).toISOString().slice(0,10);
const prevD=d=>{ const x=new Date(d+'T00:00:00Z'); x.setUTCDate(x.getUTCDate()-1); return x.toISOString().slice(0,10); };
const dlab=d=>{ const x=new Date(d+'T00:00'); return HARI[x.getDay()].slice(0,3)+' '+d.slice(8,10)+'/'+d.slice(5,7); };
const dlong=d=>{ const x=new Date(d+'T00:00'); return `${HARI[x.getDay()]}, ${x.getDate()} ${BLN[x.getMonth()]} ${x.getFullYear()}`; };
const fmtT=ms=>ms?new Date(ms).toLocaleTimeString('ms-MY',{hour:'2-digit',minute:'2-digit',hour12:false}):'';
const errTxt=err=>err&&err.code==='permission-denied'?'Tiada kebenaran. Kemas kini peraturan Firebase (firestore.rules).':(err&&err.message)||String(err);
const isQR=m=>/qr|duitnow|e-?wallet/i.test(m);
const meth=m=>m==='Tunai'?'cash':isQR(m)?'qr':'bank';
// Beza selepas pelarasan admin (cth: duit kurang yang kemudian dijumpai)
const ed=r=>r2((+r.diff||0)+(r.adj?+r.adj.amt||0:0));
const diffTxt=d=>Math.abs(d)<0.005?'Tepat':d>0?'Lebih '+RM(d):'Kurang '+RM(-d);
const diffCls=d=>Math.abs(d)<0.005?'ok':d>0?'u':Math.abs(d)<=TOL?'w':'b';
const ls={ get(k){ try{ return JSON.parse(localStorage.getItem(k)||'null'); }catch(_){ return null; } },
  set(k,v){ try{ v==null?localStorage.removeItem(k):localStorage.setItem(k,JSON.stringify(v)); }catch(_){} } };

const css=document.createElement('style');
css.textContent=`
.kt-hd{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px}
.kt-hd h2,.kt-hd h3{margin:0}
.kt-stat{display:grid;gap:6px;margin:6px 0 10px;font-size:14px}
.kt-stat div{display:flex;justify-content:space-between;gap:8px;padding:8px 10px;border:1px solid var(--line);border-radius:10px;background:var(--bg)}
.kt-sec{border:1px solid var(--line);border-radius:12px;padding:10px 12px;margin-bottom:10px;background:var(--bg)}
.kt-h{display:flex;justify-content:space-between;align-items:center;gap:8px;font-weight:700;font-size:14px;margin-bottom:6px}
.kt-h small{font-weight:500;color:var(--muted);font-size:12px}
.kt-r{display:grid;grid-template-columns:minmax(0,1fr) 118px;gap:8px;align-items:center;margin:5px 0;font-size:14px;color:var(--text)}
.kt-r input,.kt-r b{text-align:right;font-variant-numeric:tabular-nums}
.kt-r b{padding:8px 10px}
.kt-full{display:block;margin-top:6px}
.kt-tot{display:flex;justify-content:space-between;border-top:1px solid var(--line);margin-top:8px;padding-top:8px;font-weight:700;font-variant-numeric:tabular-nums}
.kt-den{display:grid;grid-template-columns:62px 76px minmax(0,1fr) auto;gap:8px;align-items:center;margin:4px 0;font-size:14px}
.kt-den input{text-align:center;padding:7px 6px}
.kt-den b{font-variant-numeric:tabular-nums;text-align:right}
.kt-den small{color:var(--muted);font-size:12px}
.kt-o{display:grid;grid-template-columns:minmax(0,1fr) 92px 34px;gap:6px;margin:6px 0;align-items:center}
.kt-o select{grid-column:1}
.kt-o input[data-oa]{text-align:right}
.kt-o button{grid-row:1/3;grid-column:3;border:0;background:none;color:var(--muted);font-size:16px;cursor:pointer}
.kt-pic{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:8px;font-size:13px}
.kt-pic img{height:52px;border-radius:6px;border:1px solid var(--line)}
.kt-warn{border-radius:12px;padding:10px 12px;margin-bottom:10px;background:var(--warn-soft);color:var(--warn);border:1px solid color-mix(in srgb,var(--warn) 35%,transparent);font-size:14px}
.kt-warn textarea{margin-top:8px;color:var(--text)}
.kt-fl{border-radius:10px;padding:8px 10px;margin:4px 0 8px;font-size:13.5px;background:color-mix(in srgb,#3b82f6 12%,transparent);border:1px solid color-mix(in srgb,#3b82f6 35%,transparent)}
.kt-act{display:grid;grid-template-columns:2fr 1fr;gap:8px}
.kt-act .btn{padding:11px 6px}
.kt-res{border-radius:12px;padding:12px;margin-bottom:10px;font-size:14px;border:1px solid var(--line)}
.kt-res.ok{background:var(--ok-soft);color:var(--ok)} .kt-res.w{background:var(--warn-soft);color:var(--warn)} .kt-res.b{background:var(--bad-soft);color:var(--bad)} .kt-res.u{background:#e0ecff;color:#1d5fd1}
.kt-res b{font-size:18px;display:block;margin-top:2px}
.kt-kpi{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin-bottom:10px}
.kt-kpi div{border:1px solid var(--line);border-radius:12px;padding:10px;background:var(--bg)}
.kt-kpi small{color:var(--muted);font-size:12px}.kt-kpi b{display:block;font-size:17px;font-variant-numeric:tabular-nums}
.kt-bar{display:flex;height:10px;border-radius:99px;overflow:hidden;margin:4px 0;background:var(--bg)}
.kt-leg{display:flex;flex-wrap:wrap;gap:4px 12px;font-size:12px;color:var(--muted);margin-bottom:10px}
.kt-leg i{display:inline-block;width:8px;height:8px;border-radius:2px;margin-right:4px}
.kt-list{border:1px solid var(--line);border-radius:12px;overflow:hidden}
.kt-day{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:2px 8px;padding:10px 12px;border-top:1px solid var(--line);cursor:pointer}
.kt-day:first-child{border-top:0}
.kt-day .m{color:var(--muted);font-size:12px}
.kt-tag{font-size:12px;padding:2px 9px;border-radius:99px;font-weight:700;white-space:nowrap;align-self:center}
.kt-tag.ok{background:var(--ok-soft);color:var(--ok)}.kt-tag.w{background:var(--warn-soft);color:var(--warn)}.kt-tag.b{background:var(--bad-soft);color:var(--bad)}.kt-tag.u{background:#e0ecff;color:#1d5fd1}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]) :is(.kt-tag,.kt-res).u{background:#1e3a66;color:#9cc3ff}}
:root[data-theme="dark"] :is(.kt-tag,.kt-res).u{background:#1e3a66;color:#9cc3ff}
.kt-det{grid-column:1/-1;margin-top:8px;font-size:13px;cursor:auto}
.kt-det .l{display:flex;justify-content:space-between;gap:8px;padding:2px 0}
.kt-det .l b{font-variant-numeric:tabular-nums}
.kt-det h4{margin:10px 0 4px;font-size:13px;color:var(--muted)}
.kt-det .row{display:flex;gap:6px;flex-wrap:wrap;margin-top:10px}
.kt-det img{max-width:100%;max-height:320px;border-radius:8px;border:1px solid var(--line);margin-top:6px}
.kt-set{display:grid;grid-template-columns:1fr 1fr;gap:8px;border:1px solid var(--line);border-radius:12px;padding:10px;margin-bottom:10px;background:var(--bg)}
.kt-set .full{grid-column:1/-1}
.kt-acc>div{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:4px 0;border-top:1px solid var(--line);font-size:14px}.kt-acc>div:first-child{border-top:0}.kt-acc select{width:auto;max-width:58%}
.kt-flt{border:1px solid color-mix(in srgb,var(--warn) 40%,transparent);background:var(--warn-soft);border-radius:12px;padding:10px 12px;margin-bottom:10px}
.kt-flt .kt-h{color:var(--warn)} .kt-flt .kt-h b{white-space:nowrap}
.kt-fg{border-top:1px solid color-mix(in srgb,var(--warn) 25%,transparent);padding-top:8px;margin-top:8px}
.kt-fi{display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:14px;padding:3px 0}
.kt-fi label{display:flex;align-items:center;gap:8px;margin:0;color:var(--text);font-size:14px}
.kt-fi input{width:auto}
.kt-st{font-size:12px;margin:-2px 0 6px;text-align:right}
.kt-open{display:flex;flex-wrap:wrap;align-items:center;gap:8px;justify-content:space-between;background:var(--warn-soft);color:var(--warn);border-radius:12px;padding:10px 12px;margin:0 0 12px;font-size:14px;font-weight:600}
.kt-open.on{background:var(--ok-soft,#e3f1e7);color:var(--ok)}
.kt-open .btn{flex:none}
.kt-empty{color:var(--muted);text-align:center;padding:16px;font-size:14px}
@media (max-width:600px){.kt-kpi{grid-template-columns:1fr 1fr}}`;
document.head.appendChild(css);

let fs=null, DEF={keep:200,methods:DEF_M.slice()};
const methods=()=>['Tunai',...(DEF.methods||[]).filter(m=>m&&m!=='Tunai')];
// Floating: duit lambat masuk bank (cth: kad/chip, ShopeeFood). Tidak masuk Kewangan sehingga admin tanda "dah masuk bank".
const isFlt=m=>m!=='Tunai'&&(Array.isArray(DEF.flt)?DEF.flt.includes(m):!isQR(m));
const FP=(...a)=>new firebase.firestore.FieldPath(...a);
// Hari kedai tutup (tiada closing): lalai setiap Jumaat
const closedDays=()=>Array.isArray(DEF.closed)?DEF.closed:[5];
// DEF.open = tarikh buka khas (cth: Jumaat yang kedai buka) — closing dibenarkan pada tarikh itu
const openDays=()=>Array.isArray(DEF.open)?DEF.open:[];
const offDay=d=>closedDays().includes(new Date(d+'T00:00').getDay());
// DEF.shut = tarikh tutup khas (cth: cuti kedai pada hari biasa) — tiada closing, tiada peringatan
const shutDays=()=>Array.isArray(DEF.shut)?DEF.shut:[];
// hari yang sudah ada rekod closing sentiasa dikira buka (cth: Jumaat yang kedai buka)
const isClosed=d=>!(typeof rows!=='undefined'&&rows.has(d))&&((offDay(d)&&!openDays().includes(d))||shutDays().includes(d));
const lastOpen=d=>{ let x=d; for(let i=0;i<7&&isClosed(x);i++) x=prevD(x); return x; };

/* ---------- Borang closing (dikongsi staff & admin) ---------- */
function makeForm(host,me,onDone){
  const S={d:'',fl:null,img:null,tries:0,warn:false,busy:false};
  const key=()=>'ktDraft:'+S.d;
  const q=s=>host.querySelector(s), qa=s=>[...host.querySelectorAll(s)];
  function outRow(o){ o=o||{};
    return `<div class="kt-o"><input data-on maxlength="60" placeholder="cth: Ikan — Pak Mat" value="${E(o.note||'')}">
      <input data-oa type="number" step="0.01" min="0" inputmode="decimal" placeholder="RM" value="${o.amt?E(o.amt):''}">
      <button type="button" data-rmo aria-label="Buang">✕</button>
      <select data-oc>${OCAT.map(c=>`<option ${o.cat===c?'selected':''}>${c}</option>`).join('')}</select></div>`; }
  function html(dates){
    const v=ls.get('ktDraft:'+S.d)||{};
    return `<div class="kt-hd"><h3>💵 Closing cashier</h3>
        <select data-day style="width:auto">${dates.map(d=>`<option value="${d}" ${d===S.d?'selected':''}>${dlab(d)}${d===bday(Date.now())?' (hari ini)':''}</option>`).join('')}</select></div>
      <div class="kt-sec"><div class="kt-h">1. ${me.full?'Jualan hari ini':'Jualan tunai hari ini'} <small>dari buku bil / resit</small></div>
        ${(me.full?methods():['Tunai']).map(m=>`<label class="kt-r"><span>${E(m)}</span><input data-s="${E(m)}" type="number" step="0.01" min="0" inputmode="decimal" placeholder="0.00" value="${v.s&&v.s[m]?E(v.s[m]):''}"></label>`).join('')}
        ${me.full?'':'<div class="muted" style="font-size:12px">QR, kad &amp; ShopeeFood diisi oleh admin.</div>'}
        <div class="kt-tot"><span>Jumlah jualan</span><span data-o="sales">RM 0.00</span></div>
        <div class="kt-pic"><label class="btn sm" style="cursor:pointer">📷 Gambar buku bil / resit<input type="file" accept="image/*" data-pic hidden></label><span data-pv class="muted">pilihan</span></div></div>
      <div class="kt-sec"><div class="kt-h">2. Duit keluar dari laci <button type="button" class="btn sm" data-addo>+ Tambah</button></div>
        <div data-outs>${(v.o||[]).map(outRow).join('')}</div>
        <div class="muted" data-noout style="font-size:13px">${(v.o||[]).length?'':'Tiada. Tekan + Tambah jika ada bayar guna duit laci (cth: ikan, gas).'}</div>
        <div class="kt-tot"><span>Jumlah keluar</span><span data-o="out">RM 0.00</span></div></div>
      <div class="kt-sec"><div class="kt-h">3. Kira duit dalam laci <small>semua duit, termasuk modal</small></div>
        <div class="kt-fl" data-fl0>💡 Laci bermula dengan <b>modal awal <span data-o="fl">…</span></b>. Kira <b>SEMUA</b> duit dalam laci, termasuk modal ini.</div>
        ${DEN.map(n=>`<div class="kt-den"><span>RM ${n}</span><input data-n="${n}" type="number" min="0" step="1" inputmode="numeric" placeholder="0" value="${v.n&&v.n[n]?E(v.n[n]):''}"><small>keping</small><b data-o="n${n}">0.00</b></div>`).join('')}
        <div class="kt-den"><span>Syiling</span><input data-coin type="number" min="0" step="0.05" inputmode="decimal" placeholder="RM" value="${v.coin?E(v.coin):''}"><small>jumlah RM</small><b data-o="coin">0.00</b></div>
        <div class="kt-tot"><span>Jumlah dalam laci</span><span data-o="cnt">RM 0.00</span></div></div>
      <div class="kt-sec"><div class="kt-h">4. Serahan duit</div>
        <label class="kt-r"><span>Tinggal modal esok</span><input data-keep type="number" min="0" step="0.01" inputmode="decimal" value="${E(v.keep??'')}" placeholder="0.00"></label>
        <div class="kt-r"><span>Serah / bank-in</span><b data-o="hand">RM 0.00</b></div>
        <label class="kt-r"><span>Diserah kepada</span><input data-to maxlength="40" placeholder="cth: Manager" value="${E(v.to||'')}" style="text-align:left"></label>
        <label class="kt-full"><span class="muted" style="font-size:13px">Catatan (pilihan)</span><input data-note maxlength="200" value="${E(v.note||'')}"></label></div>
      <div class="kt-warn" data-warn hidden>⚠ <b>Jumlah duit dalam laci tidak sepadan dengan jualan.</b><br>Sila kira semula duit dan semak jualan &amp; duit keluar. Jika semuanya sudah betul, tulis sebab di bawah dan tekan Hantar sekali lagi.
        <textarea data-reason rows="2" maxlength="300" placeholder="Sebab (cth: tersilap beri baki pelanggan)"></textarea></div>
      <div class="kt-act"><button type="button" class="btn ok" data-send>✔ Hantar closing</button><button type="button" class="btn" data-close>Tutup</button></div>`;
  }
  function read(){
    const s={}; qa('[data-s]').forEach(i=>{ const x=N(i.value); if(x) s[i.dataset.s]=r2(x); });
    const o=qa('.kt-o').map(r=>({note:r.querySelector('[data-on]').value.trim(),cat:r.querySelector('[data-oc]').value,amt:r2(N(r.querySelector('[data-oa]').value))})).filter(x=>x.amt||x.note);
    const n={}; qa('[data-n]').forEach(i=>{ const x=Math.floor(N(i.value)); if(x) n[i.dataset.n]=x; });
    const coin=r2(N(q('[data-coin]').value)), kv=q('[data-keep]').value;
    return {s,o,n,coin,keep:kv===''?null:r2(N(kv)),to:q('[data-to]').value.trim(),note:q('[data-note]').value.trim(),reason:(q('[data-reason]').value||'').trim()};
  }
  const totals=v=>{ const sales=r2(Object.values(v.s).reduce((a,b)=>a+b,0)), out=r2(v.o.reduce((a,b)=>a+b.amt,0));
    const cnt=r2(DEN.reduce((a,n)=>a+n*(v.n[n]||0),0)+v.coin), keep=v.keep==null?r2(Math.min(S.fl??0,cnt)):v.keep;
    return {sales,out,cnt,keep,hand:r2(cnt-keep)}; };
  function upd(){
    const v=read(), t=totals(v), set=(k,x)=>{ const el=q(`[data-o="${k}"]`); if(el) el.textContent=x; };
    set('sales',RM(t.sales)); set('out',RM(t.out)); set('cnt',RM(t.cnt)); set('hand',RM(t.hand)); set('coin',v.coin.toFixed(2));
    DEN.forEach(n=>set('n'+n,(n*(v.n[n]||0)).toFixed(2)));
    const k=q('[data-keep]'); if(k&&k.value==='') k.placeholder=(S.fl??0).toFixed(2);
    set('fl',S.fl==null?'…':RM(S.fl));
    const no=q('[data-noout]'); if(no) no.hidden=!!qa('.kt-o').length;
    const {reason,...keep}=v; ls.set(key(),keep);
  }
  async function loadFloat(){
    S.fl=null;
    try{ const s=await fs.collection('kaunterf').where('date','<',S.d).orderBy('date','desc').limit(1).get();
      S.fl=s.empty?r2(+DEF.keep||0):r2(+s.docs[0].data().keep||0); }
    catch(_){ S.fl=r2(+DEF.keep||0); }
    upd();
  }
  async function send(){
    if(S.busy) return;
    const v=read(), t=totals(v);
    if(S.fl==null){ alert('Sedang memuatkan data. Cuba sebentar lagi.'); return; }
    if(!t.sales&&!confirm('Jumlah jualan RM 0. Teruskan?')) return;
    if(!t.cnt){ alert('Sila kira duit dalam laci (bahagian 3).'); q('[data-n="100"]').focus(); return; }
    if(t.keep>t.cnt){ alert('Modal yang ditinggal lebih daripada duit dalam laci.'); q('[data-keep]').focus(); return; }
    if(v.o.some(o=>o.amt&&!o.note)){ alert('Tulis untuk apa setiap duit keluar.'); return; }
    const cashS=v.s.Tunai||0, expect=r2(S.fl+cashS-t.out), diff=r2(t.cnt-expect);
    if(Math.abs(diff)>TOL&&!v.reason){
      S.tries++; const w=q('[data-warn]'); w.hidden=false; w.scrollIntoView({behavior:'smooth',block:'center'}); q('[data-reason]').focus(); return; }
    const now=Date.now(), u=firebase.auth().currentUser;
    const rec={date:S.d,uid:u.uid,by:me.name||'Staff',emp:me.emp||'',at:now,sales:v.s,total:t.sales,out:v.o.filter(o=>o.amt),outT:t.out,
      den:v.n,coin:v.coin,counted:t.cnt,float:S.fl,expect,diff,keep:t.keep,hand:t.hand,to:v.to,note:v.note,reason:Math.abs(diff)>TOL?v.reason:'',tries:S.tries,img:!!S.img};
    S.busy=true; const b=q('[data-send]'); b.disabled=true; b.textContent='Menghantar…';
    try{
      const bt=fs.batch();
      bt.set(fs.doc('kaunter/'+S.d),rec);
      bt.set(fs.doc('kaunterf/'+S.d),{date:S.d,keep:t.keep,by:rec.by,at:now});
      if(S.img) bt.set(fs.doc('kaunterimg/'+S.d),{data:S.img.data,type:S.img.type,at:now});
      await bt.commit();
      ls.set(key(),null); host.oninput=host.onchange=host.onclick=null; onDone(rec);
    }catch(err){
      S.busy=false; b.disabled=false; b.textContent='✔ Hantar closing';
      alert(err.code==='permission-denied'?'Gagal: closing untuk '+dlab(S.d)+' mungkin sudah dihantar oleh orang lain, atau peraturan Firebase belum dikemas kini.':'Gagal hantar: '+errTxt(err));
    }
  }
  function open(dates,onClose){
    S.d=dates[0]; S.img=null; S.tries=0; S.busy=false;
    const draw=()=>{ host.innerHTML=html(dates); upd(); loadFloat(); };
    draw();
    host.oninput=e=>{ if(e.target.matches('[data-reason]')) return; upd(); };
    host.onchange=async e=>{
      if(e.target.matches('[data-day]')){ S.d=e.target.value; S.img=null; draw(); return; }
      if(e.target.matches('[data-pic]')){ const f=e.target.files[0], pv=q('[data-pv]'); if(!f) return;
        pv.textContent='Memproses…';
        try{ S.img=await window.mcPrep(f); pv.innerHTML=`<img src="${S.img.data}" alt="Gambar resit"> <button type="button" class="btn sm" data-nopic>✕</button>`; }
        catch(err){ S.img=null; pv.textContent=err.message||String(err); } return; }
      upd();
    };
    host.onclick=e=>{
      const b=e.target.closest('button'); if(!b) return;
      if(b.dataset.addo!=null){ q('[data-outs]').insertAdjacentHTML('beforeend',outRow()); const r=qa('.kt-o'); r[r.length-1].querySelector('[data-on]').focus(); upd(); }
      else if(b.dataset.rmo!=null){ b.closest('.kt-o').remove(); upd(); }
      else if(b.dataset.nopic!=null){ S.img=null; q('[data-pv]').textContent='pilihan'; q('[data-pic]').value=''; }
      else if(b.dataset.send!=null) send();
      else if(b.dataset.close!=null){ host.oninput=host.onchange=host.onclick=null; onClose(); }
    };
  }
  return {open};
}
function resHTML(rec){
  const c=diffCls(rec.diff);
  return `<div class="kt-res ${c}">✔ Closing ${E(dlab(rec.date))} dihantar.<b>${diffTxt(rec.diff)}</b>
    <span style="font-size:13px">Jualan tunai ${RM((rec.sales||{}).Tunai||0)} · Dalam laci ${RM(rec.counted)} · Serah ${RM(rec.hand)}${rec.to?' kepada '+E(rec.to):''}</span></div>`;
}

/* ---------- Kad staff ---------- */
let stUnsub=null;
window.addEventListener('alfaz:staff',e=>{
  const me=e.detail||{}, lv=+me.kt||0;
  fs=fs||firebase.firestore();
  let c=$('#ktBoxM');
  if(lv<1){ if(c){ c.remove(); if(stUnsub){ stUnsub(); stUnsub=null; } } mgrOff(); return; } // tiada akses Closing cashier
  if(c&&document.body.contains(c)){ if(lv>=2) mgrView(c); else mgrOff(); return; }
  const host=$('#pIn')&&$('#pIn').closest('.card'); if(!host) return;
  c=document.createElement('div'); c.className='card'; c.id='ktBoxM'; host.after(c);
  const F=makeForm(c,{name:me.name,emp:me.empId},rec=>{ last=rec; mode='list'; draw(); });
  let done={}, mode='list', last=null, okDef=false;
  const days=()=>{ const t=bday(Date.now()); return [t,prevD(t)]; };
  const draw=()=>{
    if(mode==='form') return;
    const [t,y]=days(), todo=[t,y].filter(d=>!done[d]&&!isClosed(d));
    const line=(d,lbl)=>{ const x=done[d]; return `<div><span>${lbl} · ${dlab(d)}</span>${x?`<span style="color:var(--ok)">✔ ${E(x.by)} · ${fmtT(x.at)}</span>`:isClosed(d)?'<span class="muted">Kedai tutup</span>':'<span class="muted">Belum</span>'}</div>`; };
    const SK=window.alfazStok, stk=last&&SK&&SK.ready()&&!SK.has(SK.day())?`<button type="button" class="btn pri" data-gostok style="width:100%;padding:11px;margin:8px 0">📦 Seterusnya: kemaskini stok harian</button>`:'';
    c.innerHTML=`<div class="kt-hd"><h3>💵 Closing cashier</h3></div>${last?resHTML(last)+stk:''}
      <div class="kt-stat">${line(t,'Hari ini')}${line(y,'Semalam')}</div>
      ${todo.length?`<button type="button" class="btn ok" data-start style="width:100%;padding:11px">Mula closing cashier</button>`:'<div class="muted" style="font-size:13px">Closing sudah lengkap. Terima kasih!</div>'}`;
    const gs=c.querySelector('[data-gostok]'); if(gs) gs.onclick=()=>window.alfazStok.go();
    const b=c.querySelector('[data-start]'); if(b) b.onclick=async()=>{
      mode='form'; last=null; F.open(todo,()=>{ mode='list'; draw(); }); c.scrollIntoView({behavior:'smooth',block:'start'}); };
  };
  if(!okDef){ okDef=true; fs.doc('kaunterf/_def').onSnapshot(d=>{ if(d.exists){ DEF={...DEF,...d.data()}; draw(); } },()=>{}); }
  if(stUnsub) stUnsub();
  stUnsub=fs.collection('kaunterf').where('date','>=',prevD(bday(Date.now()))).onSnapshot(s=>{
    done={}; s.forEach(d=>{ const x=d.data(); if(x.date) done[x.date]=x; }); draw();
  },err=>{ c.innerHTML=`<h3>💵 Closing cashier</h3><div class="err">${E(errTxt(err))}</div>`; });
  draw();
  setInterval(()=>{ if(mode==='list') draw(); },60000);
  if(lv>=2) mgrView(c);
});

/* ---------- Manager: lihat rekod closing (baca sahaja) ---------- */
let mgUnsub=null;
function mgrDet(r,im){
  const l=(a,b)=>`<div class="l"><span>${a}</span><b>${b}</b></div>`;
  return `<div class="kt-det">
    <h4>Jualan</h4>${Object.entries(r.sales||{}).map(([k,v])=>l(E(k),RM(v))).join('')}${l('<b>Jumlah</b>',RM(r.total))}
    ${(r.out||[]).length?`<h4>Duit keluar dari laci</h4>${r.out.map(o=>l(`${E(o.note)} <span class="muted">· ${E(o.cat)}</span>`,RM(o.amt))).join('')}`:''}
    <h4>Kiraan</h4>${l('Modal awal',RM(r.float))}${l('+ Jualan tunai',RM((r.sales||{}).Tunai||0))}${l('− Duit keluar',RM(r.outT))}${l('Sepatutnya ada',RM(r.expect))}${l('Dikira',RM(r.counted))}${r.adj?l(`Pelarasan admin <span class="muted">· ${E(r.adj.note||'')}</span>`,(r.adj.amt>0?'+':'−')+RM(Math.abs(r.adj.amt))):''}${l('<b>Beza</b>',diffTxt(ed(r)))}
    ${r.reason?`<div style="margin-top:4px">Sebab: “${E(r.reason)}”</div>`:''}${r.tries?`<div class="muted">Diminta kira semula ${r.tries} kali sebelum hantar.</div>`:''}
    <h4>Serahan</h4>${l('Tinggal modal esok',RM(r.keep))}${l('Serah / bank-in',RM(r.hand)+(r.to?' → '+E(r.to):''))}${r.note?`<div>Catatan: “${E(r.note)}”</div>`:''}
    ${r.img?`<h4>Gambar buku bil</h4>${im?`<a href="${im}" target="_blank" rel="noopener"><img src="${im}" alt="Gambar buku bil"></a>`:im===''?'<div class="muted">Tiada gambar</div>':'<div class="muted">Memuatkan…</div>'}`:''}
    ${r.ok?'<div class="muted" style="margin-top:6px">✔ Disemak oleh admin</div>':''}</div>`;
}
function mgrOff(){ const b=$('#ktMgr'); if(b) b.remove(); if(mgUnsub){ mgUnsub(); mgUnsub=null; } }
function mgrView(card){
  let box=card.parentNode.querySelector('#ktMgr');
  if(box&&mgUnsub) return;
  if(!box){ box=document.createElement('div'); box.className='card'; box.id='ktMgr'; card.after(box); }
  let R=[], open='', err=''; const pic=new Map();
  const draw=()=>{
    const bad=R.filter(r=>ed(r)<-TOL&&!r.ok).length;
    box.innerHTML=`<div class="kt-hd"><h3>📋 Rekod closing cashier</h3></div>
      <div class="muted" style="font-size:13px;margin-bottom:8px">14 hari terakhir · paparan sahaja${bad?` · <b style="color:var(--bad)">${bad} kurang belum disemak</b>`:''}</div>
      ${err?`<div class="err">${E(err)}</div>`:R.length?`<div class="kt-list">${R.map(r=>`<div class="kt-day" data-md="${r.date}"><b>${dlab(r.date)} · ${RM(r.total)}</b><span class="kt-tag ${diffCls(ed(r))}">${diffTxt(ed(r))}</span>
        <span class="m">${E(r.by)} · ${fmtT(r.at)} · dikira ${RM(r.counted)}</span><span></span>${open===r.date?mgrDet(r,pic.get(r.date)):''}</div>`).join('')}</div>`:'<div class="kt-empty">Belum ada rekod.</div>'}`;
  };
  box.onclick=async ev=>{
    if(ev.target.closest('.kt-det')) return;
    const d=ev.target.closest('[data-md]'); if(!d) return;
    open=open===d.dataset.md?'':d.dataset.md; draw();
    const r=R.find(x=>x.date===open);
    if(r&&r.img&&!pic.has(r.date)){ try{ const s=await fs.doc('kaunterimg/'+r.date).get(); pic.set(r.date,s.exists?s.data().data:''); }catch(_){ pic.set(r.date,''); } draw(); }
  };
  const from=(()=>{ let d=bday(Date.now()); for(let i=0;i<13;i++) d=prevD(d); return d; })();
  if(mgUnsub) mgUnsub();
  mgUnsub=fs.collection('kaunter').where('date','>=',from).onSnapshot(s=>{ err=''; R=s.docs.map(d=>d.data()).sort((a,b)=>b.date.localeCompare(a.date)); draw(); },e=>{ err=errTxt(e); draw(); });
  draw();
}

/* ---------- Admin: dalam tab Kewangan ---------- */
let defReady=false, rows=new Map(), okRows=false, month='', exp='', setOpen=false, aMode='list', cashReady=false;
const imgs=new Map();
function waText(r){
  const L=[`*Closing cashier — ${dlong(r.date)}*`,`Oleh: ${r.by} (${fmtT(r.at)})`,'','*Jualan*'];
  Object.entries(r.sales||{}).forEach(([k,v])=>L.push(`• ${k}: ${RM(v)}`));
  L.push(`*Jumlah: ${RM(r.total)}*`);
  if((r.out||[]).length){ L.push('','*Duit keluar dari laci*'); r.out.forEach(o=>L.push(`• ${o.note}: ${RM(o.amt)}`)); }
  L.push('',`Modal awal: ${RM(r.float)}`,`Sepatutnya ada: ${RM(r.expect)}`,`Dikira: ${RM(r.counted)}`,...(r.adj?[`Pelarasan: ${r.adj.amt>0?'+':'−'}${RM(Math.abs(r.adj.amt))} (${r.adj.note||'-'})`]:[]),`*${diffTxt(ed(r))}*`);
  if(r.reason) L.push(`Sebab: ${r.reason}`);
  L.push('',`Tinggal modal: ${RM(r.keep)}`,`Serah / bank-in: ${RM(r.hand)}${r.to?' kepada '+r.to:''}`);
  return L.join('\n');
}
const others=r=>{ const L=methods().filter(m=>m!=='Tunai'); Object.keys(r.sales||{}).forEach(k=>{ if(k!=='Tunai'&&!L.includes(k)) L.push(k); }); return L; };
const pending=r=>!Object.keys(r.sales||{}).some(k=>k!=='Tunai');
function detHTML(r){
  const l=(a,b)=>`<div class="l"><span>${a}</span><b>${b}</b></div>`;
  const im=imgs.get(r.date);
  return `<div class="kt-det" data-det>
    <h4>Jualan tunai (cashier)</h4>${l('Tunai',RM((r.sales||{}).Tunai||0))}
    <h4>Jualan lain (isi oleh admin)</h4>
    ${others(r).map(m=>`<label class="kt-r"><span>${E(m)}${isFlt(m)?' <small class="muted">· floating</small>':''}</span><input data-ks="${E(m)}" type="number" step="0.01" min="0" inputmode="decimal" placeholder="0.00" value="${(r.sales||{})[m]?E(r.sales[m]):''}"></label>
      ${isFlt(m)&&+(r.sales||{})[m]>0?`<div class="kt-st">${(r.rcv||{})[m]?`<span style="color:var(--ok)">✔ Masuk bank ${E(dlab(r.rcv[m]))}</span> <button type="button" class="btn sm" data-kun="${E(m)}">↩ Batal</button>`:'<span style="color:var(--warn)">⏳ Belum masuk bank</span>'}</div>`:''}`).join('')}
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:6px"><span data-kmsg class="muted" style="font-size:12.5px">Disimpan automatik</span></div>
    ${l('<b>Jumlah jualan</b>',RM(r.total))}
    ${(r.out||[]).length?`<h4>Duit keluar dari laci</h4>${r.out.map(o=>l(`${E(o.note)} <span class="muted">· ${E(o.cat)}</span>`,RM(o.amt))).join('')}`:''}
    <h4>Duit dalam laci</h4>${DEN.filter(n=>r.den&&r.den[n]).map(n=>l(`RM ${n} × ${r.den[n]}`,RM(n*r.den[n]))).join('')}${r.coin?l('Syiling',RM(r.coin)):''}
    <h4>Kiraan</h4>${l('Modal awal',RM(r.float))}${l('+ Jualan tunai',RM((r.sales||{}).Tunai||0))}${l('− Duit keluar',RM(r.outT))}${l('Sepatutnya ada',RM(r.expect))}${l('Dikira',RM(r.counted))}${r.adj?l(`Pelarasan admin <span class="muted">· ${E(r.adj.note||'')}</span>`,(r.adj.amt>0?'+ ':'− ')+RM(Math.abs(r.adj.amt))):''}${l('<b>Beza</b>',diffTxt(ed(r)))}
    ${Math.abs(r.diff)>0.004?`<div class="kt-sec" style="margin-top:8px"><div class="kt-h">Pelarasan <small>duit dijumpai (+) / hilang (−)</small></div>
      <div style="display:grid;grid-template-columns:110px minmax(0,1fr);gap:6px"><input data-aa type="number" step="0.01" inputmode="decimal" placeholder="${(-r.diff).toFixed(2)}" value="${r.adj?E(r.adj.amt):''}"><input data-an maxlength="80" placeholder="cth: Duit terselit dalam laci" value="${E(r.adj?.note||'')}"></div>
      <div style="display:flex;gap:6px;margin-top:6px"><button type="button" class="btn sm pri" data-kadj>Simpan pelarasan</button>${r.adj?'<button type="button" class="btn sm" data-kadx>Buang</button>':''}</div></div>`:''}
    ${r.reason?`<div style="margin-top:4px">Sebab: “${E(r.reason)}”</div>`:''}${r.tries?`<div class="muted">Staff diminta kira semula ${r.tries} kali sebelum hantar.</div>`:''}
    <h4>Serahan</h4>${l('Tinggal modal esok',RM(r.keep))}${l('Serah / bank-in',RM(r.hand)+(r.to?' → '+E(r.to):''))}${r.note?`<div>Catatan: “${E(r.note)}”</div>`:''}
    ${r.img?`<h4>Gambar buku bil</h4>${im?`<a href="${im}" target="_blank" rel="noopener"><img src="${im}" alt="Gambar buku bil"></a>`:'<div class="muted">Memuatkan…</div>'}`:''}
    ${r.ok?`<div class="muted" style="margin-top:6px">✔ Disemak</div>`:''}
    <div class="row">${Math.abs(ed(r))>TOL&&!r.ok?'<button type="button" class="btn sm ok" data-kok>✔ Tanda disemak</button>':''}
      <button type="button" class="btn sm" data-kwa>📲 WhatsApp</button><button type="button" class="btn sm bad" data-krm>🗑 Padam</button></div></div>`;
}
const accHTML=()=>{ const L=(db.employees||[]).filter(e=>!e.end);
  if(!L.length) return '<div class="muted" style="font-size:13px">Tiada staff.</div>';
  return `<div class="kt-acc">${L.map(e=>`<div><span>${E(e.name)}${e.uid?'':' <small class="muted">· tiada akaun app</small>'}</span><select data-ka="${E(e.id)}">${[['0','Tiada akses'],['1','Boleh closing'],['2','Closing + lihat rekod']].map(([v,t])=>`<option value="${v}" ${String(ktLvl(e))===v?'selected':''}>${t}</option>`).join('')}</select></div>`).join('')}</div>`; };
const fltPend=()=>{ const L=[]; rows.forEach(r=>Object.entries(r.sales||{}).forEach(([k,v])=>{ if(+v>0&&isFlt(k)&&!(r.rcv||{})[k]) L.push({date:r.date,m:k,amt:r2(v)}); })); return L.sort((a,b)=>a.date.localeCompare(b.date)); };
function fltHTML(){
  const P=fltPend(); if(!P.length) return '';
  const g={}; P.forEach(x=>(g[x.m]=g[x.m]||[]).push(x));
  return `<div class="kt-flt"><div class="kt-h">⏳ Belum masuk bank (floating)<b>${RM(P.reduce((a,x)=>a+x.amt,0))}</b></div>
    <div class="muted" style="font-size:12px">Tidak dikira dalam Kewangan sehingga ditanda dah masuk.</div>
    <label class="kt-r"><span>Tarikh duit masuk bank</span><input type="date" data-rd value="${bday(Date.now())}"></label>
    ${Object.entries(g).map(([m,L])=>`<div class="kt-fg"><div class="kt-h"><span>${E(m)} · ${RM(L.reduce((a,x)=>a+x.amt,0))}</span><button type="button" class="btn sm" data-rall="${E(m)}">Pilih semua</button></div>
      ${L.map(x=>`<div class="kt-fi"><label><input type="checkbox" data-rc="${x.date}" data-rm="${E(m)}"> ${dlab(x.date)}</label><b>${RM(x.amt)}</b></div>`).join('')}</div>`).join('')}
    <button type="button" class="btn ok" data-rok style="width:100%;margin-top:10px">✔ Tanda dipilih dah masuk bank</button></div>`;
}
function fltBoxes(list,keep){ return list.map(m=>`<label style="display:inline-flex;align-items:center;gap:6px;margin:0 14px 4px 0;color:var(--text)"><input type="checkbox" data-fl value="${E(m)}" style="width:auto" ${(keep?keep.includes(m):isFlt(m))?'checked':''}> ${E(m)}</label>`).join(''); }
let ksHold=false;
function renderA(){
  const box=$('#ktBox'); if(!box||aMode==='form') return;
  // jangan lukis semula semasa admin sedang menaip jualan lain (simpan automatik)
  const ae=document.activeElement; if(ae&&box.contains(ae)&&ae.matches('[data-ks]')){ ksHold=true; return; }
  ksHold=false;
  if(!month) month=bday(Date.now()).slice(0,7);
  const all=[...rows.values()].sort((a,b)=>b.date.localeCompare(a.date)), R=all.filter(r=>r.date.startsWith(month));
  const tot=R.reduce((a,r)=>a+(+r.total||0),0), dsum=R.reduce((a,r)=>a+ed(r),0);
  const first=all.length?all[all.length-1].date:'', yd=prevD(bday(Date.now()));
  let miss=0; if(first){ for(let d=month+'-01'>first?month+'-01':first; d<=yd&&d.startsWith(month); d=(()=>{const x=new Date(d+'T00:00:00Z'); x.setUTCDate(x.getUTCDate()+1); return x.toISOString().slice(0,10);})()) if(!rows.has(d)&&!isClosed(d)) miss++; }
  const bym={}; R.forEach(r=>Object.entries(r.sales||{}).forEach(([k,v])=>bym[k]=(bym[k]||0)+v));
  const COL=['#22c55e','#5b9bff','#a78bfa','#10b981','#ec4899','#f59e0b','#06b6d4','#ef4444'];
  const ms=Object.entries(bym).sort((a,b)=>b[1]-a[1]), mt=ms.reduce((a,b)=>a+b[1],0)||1;
  box.innerHTML=`<div class="kt-hd"><h2>💵 Closing cashier</h2><div style="display:flex;gap:6px;flex-wrap:wrap">
      <input type="month" data-km value="${month}" style="width:auto"><button type="button" class="btn ok" data-knew>+ Closing</button><button type="button" class="btn" data-kset aria-label="Tetapan">⚙</button></div></div>
    ${(()=>{ const t=bday(Date.now()), y=prevD(t), sh=[t,y].filter(x=>shutDays().includes(x));
      if(sh.length) return sh.map(x=>`<div class="kt-open on">✔ Kedai ditanda tutup ${x===t?'hari ini':'semalam'} (${dlab(x)}). Tiada closing diperlukan. <button type="button" class="btn sm" data-kshut="${x}">Batal</button></div>`).join('');
      if(!offDay(y)&&!rows.has(y)&&okRows) return `<div class="kt-open">Semalam (${dlab(y)}) belum closing. Kedai cuti? <button type="button" class="btn sm" data-kshut="${y}">Tanda kedai tutup semalam</button></div>`;
      return ''; })()}
    ${(()=>{ const t=bday(Date.now()), y=prevD(t), d=offDay(t)?t:(offDay(y)&&!rows.has(y)?y:''); if(!d||shutDays().includes(d)) return '';
      const on=openDays().includes(d), nm=HARI[new Date(d+'T00:00').getDay()], lb=d===t?'hari ini':'semalam';
      return on?`<div class="kt-open on">✔ Closing dibuka khas ${lb} (${dlab(d)}). Staff boleh buat closing. <button type="button" class="btn sm" data-kopen="${d}">Batal</button></div>`
        :`<div class="kt-open">🔒 ${nm} ${lb} — kedai biasanya tutup, staff tak boleh closing. <button type="button" class="btn sm ok" data-kopen="${d}">Buka closing ${lb}</button></div>`; })()}
    ${setOpen?`<div class="kt-set"><div><label>Modal awal lalai (RM)</label><input data-sk type="number" min="0" step="0.01" value="${E(DEF.keep)}"></div>
      <div class="muted" style="font-size:12px;align-self:end">Digunakan jika tiada closing sebelumnya. Selepas itu modal = "tinggal modal esok" semalam.</div>
      <div class="full"><label>Cara bayaran selain Tunai (satu setiap baris)</label><textarea data-sm rows="4">${E((DEF.methods||[]).join('\n'))}</textarea></div>
      <div class="full"><label>Lambat masuk bank (floating) — admin tanda sendiri bila duit masuk</label><div data-sfl>${fltBoxes(DEF.methods||[])}</div></div>
      <div class="full"><label>Hari kedai tutup (tiada closing)</label><div>${['Ahad','Isnin','Selasa','Rabu','Khamis','Jumaat','Sabtu'].map((h,i)=>`<label style="display:inline-flex;align-items:center;gap:6px;margin:0 14px 4px 0;color:var(--text)"><input type="checkbox" data-cd value="${i}" style="width:auto" ${closedDays().includes(i)?'checked':''}> ${h}</label>`).join('')}</div></div>
      <div class="full"><label>Siapa boleh guna Closing cashier</label>${accHTML()}</div>
      <div class="full" style="display:flex;gap:6px;justify-content:flex-end"><button type="button" class="btn pri" data-ksave>Simpan</button><button type="button" class="btn" data-kset>Tutup</button></div></div>`:''}
    <div class="kt-kpi"><div><small>Jualan ${E(monthLabel(month))}</small><b>${RM(tot)}</b></div><div><small>Purata sehari</small><b>${RM(R.length?tot/R.length:0)}</b></div>
      <div><small>Beza terkumpul</small><b style="color:${dsum<-0.004?'var(--bad)':dsum>0.004?'var(--warn)':'inherit'}">${dsum<-0.004?'− '+RM(-dsum):dsum>0.004?'+ '+RM(dsum):RM(0)}</b></div>
      <div><small>Belum closing</small><b style="color:${miss?'var(--bad)':'inherit'}">${miss} hari</b></div></div>
    ${fltHTML()}
    ${ms.length?`<div class="kt-bar">${ms.map(([k,v],i)=>`<i style="width:${v/mt*100}%;background:${COL[i%COL.length]}"></i>`).join('')}</div>
      <div class="kt-leg">${ms.map(([k,v],i)=>`<span><i style="background:${COL[i%COL.length]}"></i>${E(k)} ${Math.round(v/mt*100)}% · ${RM(v)}</span>`).join('')}</div>`:''}
    ${R.length?`<div class="kt-list">${R.map(r=>`<div class="kt-day" data-kd="${r.date}"><b>${dlab(r.date)} · ${RM(r.total)}</b><span class="kt-tag ${diffCls(ed(r))}">${diffTxt(ed(r))}${r.adj?' ✎':''}</span>
        <span class="m">${pending(r)?'<span style="color:var(--warn)">● Belum isi QR / kad / ShopeeFood</span> · ':''}${E(r.by)} · ${fmtT(r.at)}${r.reason?` · “${E(r.reason)}”`:''}${r.img?' · 📷':''}${r.ok?' · <span style="color:var(--ok)">✔ Disemak</span>':''}</span>${exp===r.date?detHTML(r):''}</div>`).join('')}</div>`
      :`<div class="kt-empty">${okRows?'Tiada closing cashier untuk bulan ini.':'Memuatkan…'}</div>`}`;
}
async function loadImg(d){
  if(imgs.has(d)) return;
  try{ const s=await fs.doc('kaunterimg/'+d).get(); imgs.set(d,s.exists?s.data().data:''); }catch(_){ imgs.set(d,''); }
  renderA();
}
function wireA(box){
  const F=makeForm(box,{name:'Admin',emp:'',full:true},rec=>{ aMode='list'; exp=rec.date; month=rec.date.slice(0,7); renderA(); });
  box.addEventListener('input',e=>{ if(aMode==='list'&&e.target.matches('[data-sm]')){ const w=box.querySelector('[data-sfl]'), was=[...w.querySelectorAll('[data-fl]')].map(i=>[i.value,i.checked]), keep=was.filter(x=>x[1]).map(x=>x[0]);
    const L=e.target.value.split('\n').map(x=>x.trim()).filter(x=>x&&x.toLowerCase()!=='tunai'); L.forEach(m=>{ if(!was.some(x=>x[0]===m)&&!isQR(m)) keep.push(m); }); w.innerHTML=fltBoxes(L,keep); } });
  // Jualan lain: simpan automatik
  let ksT=null;
  const ksSave=async()=>{ clearTimeout(ksT); const r=rows.get(exp); if(!r) return; const msg=box.querySelector('[data-kmsg]');
    const s={}; if((r.sales||{}).Tunai) s.Tunai=r.sales.Tunai;
    box.querySelectorAll('[data-ks]').forEach(i=>{ const x=r2(N(i.value)); if(x) s[i.dataset.ks]=x; });
    const total=r2(Object.values(s).reduce((a,b)=>a+b,0));
    if(JSON.stringify(s)===JSON.stringify(r.sales||{})&&total===r2(+r.total||0)){ if(msg) msg.textContent='✔ Disimpan'; return; }
    if(msg){ msg.textContent='Menyimpan…'; msg.style.color=''; }
    try{ await fs.doc('kaunter/'+r.date).update({sales:s,total}); const m=box.querySelector('[data-kmsg]'); if(m){ m.textContent='✔ Disimpan'; m.style.color='var(--ok)'; } }
    catch(err){ const m=box.querySelector('[data-kmsg]'); if(m){ m.textContent='⚠ Gagal simpan: '+errTxt(err); m.style.color='var(--bad)'; } } };
  box.addEventListener('input',e=>{ if(aMode==='list'&&e.target.matches('[data-ks]')){ const m=box.querySelector('[data-kmsg]'); if(m){ m.textContent='…'; m.style.color=''; } clearTimeout(ksT); ksT=setTimeout(ksSave,1200); } });
  box.addEventListener('focusout',e=>{ if(aMode==='list'&&e.target.matches('[data-ks]')){ ksSave(); setTimeout(()=>{ const a=document.activeElement; if(ksHold&&!(a&&a.matches&&a.matches('#ktBox [data-ks]'))) renderA(); },50); } });
  box.addEventListener('change',e=>{ if(aMode==='list'&&e.target.matches('[data-km]')){ month=e.target.value||bday(Date.now()).slice(0,7); exp=''; renderA(); } });
  box.addEventListener('click',async e=>{
    if(aMode!=='list') return;
    const b=e.target.closest('button');
    if(!b){ const d=e.target.closest('[data-kd]'); if(d&&!e.target.closest('[data-det]')){ exp=exp===d.dataset.kd?'':d.dataset.kd; const r=rows.get(exp); renderA(); if(r&&r.img) loadImg(exp); } return; }
    const r=rows.get(exp);
    if(b.dataset.kset!=null){ setOpen=!setOpen; renderA(); }
    else if(b.dataset.kshut!=null){
      const d=b.dataset.kshut, on=!shutDays().includes(d), lim=prevD(prevD(bday(Date.now()).slice(0,8)+'01'));
      if(on&&rows.has(d)){ alert('Closing '+dlab(d)+' sudah ada. Padam rekod itu dulu jika kedai memang tutup.'); return; }
      const shut=[...shutDays().filter(x=>x!==d&&x>=lim),...(on?[d]:[])].sort();
      try{ await fs.doc('kaunterf/_def').set({shut},{merge:true}); DEF={...DEF,shut}; dashAlert(); renderA(); }catch(err){ alert('Gagal simpan: '+errTxt(err)); }
    }
    else if(b.dataset.kopen!=null){
      const d=b.dataset.kopen, on=!openDays().includes(d), lim=prevD(prevD(bday(Date.now()).slice(0,8)+'01'));
      if(!on&&rows.has(d)&&!confirm('Closing '+dlab(d)+' sudah dibuat. Tutup semula hari ini? (rekod closing tidak dipadam)')) return;
      const open=[...openDays().filter(x=>x!==d&&x>=lim),...(on?[d]:[])].sort();
      try{ await fs.doc('kaunterf/_def').set({open},{merge:true}); DEF={...DEF,open}; dashAlert(); renderA(); }catch(err){ alert('Gagal simpan: '+errTxt(err)); }
    }
    else if(b.dataset.ksave!=null){
      const keep=r2(N(box.querySelector('[data-sk]').value)), m=box.querySelector('[data-sm]').value.split('\n').map(x=>x.trim()).filter(x=>x&&x.toLowerCase()!=='tunai').slice(0,10);
      const flt=[...box.querySelectorAll('[data-fl]:checked')].map(i=>i.value).filter(x=>m.includes(x));
      const closed=[...box.querySelectorAll('[data-cd]:checked')].map(i=>+i.value);
      box.querySelectorAll('[data-ka]').forEach(x=>{ const e=(db.employees||[]).find(y=>y.id===x.dataset.ka); if(e) e.ktAcc=x.value; }); save();
      try{ const open=openDays(), shut=shutDays(); await fs.doc('kaunterf/_def').set({keep,methods:m,flt,closed,open,shut}); DEF={keep,methods:m,flt,closed,open,shut}; dashAlert(); setOpen=false; renderA(); syncCash(); }catch(err){ alert('Gagal simpan: '+errTxt(err)); }
    }
    else if(b.dataset.knew!=null){
      const t=bday(Date.now()), todo=[t,prevD(t)].filter(d=>!rows.has(d));
      if(!todo.length){ alert('Closing hari ini dan semalam sudah ada. Padam rekod jika mahu buat semula.'); return; }
      aMode='form'; F.open(todo,()=>{ aMode='list'; renderA(); });
    }
    else if(b.dataset.kss!=null&&r){
      const s={}; if((r.sales||{}).Tunai) s.Tunai=r.sales.Tunai;
      box.querySelectorAll('[data-ks]').forEach(i=>{ const x=r2(N(i.value)); if(x) s[i.dataset.ks]=x; });
      const total=r2(Object.values(s).reduce((a,b)=>a+b,0)); b.disabled=true;
      try{ await fs.doc('kaunter/'+r.date).update({sales:s,total}); }catch(err){ b.disabled=false; alert('Gagal simpan: '+errTxt(err)); }
    }
    else if(b.dataset.rall!=null){ const L=[...box.querySelectorAll('[data-rc]')].filter(i=>i.dataset.rm===b.dataset.rall), on=!L.every(i=>i.checked); L.forEach(i=>i.checked=on); }
    else if(b.dataset.rok!=null){
      const L=[...box.querySelectorAll('[data-rc]:checked')], d=box.querySelector('[data-rd]').value;
      if(!L.length){ alert('Pilih jualan yang sudah masuk bank.'); return; }
      if(!d){ alert('Pilih tarikh duit masuk bank.'); return; }
      const bt=fs.batch(); L.forEach(i=>bt.update(fs.doc('kaunter/'+i.dataset.rc),FP('rcv',i.dataset.rm),d)); b.disabled=true;
      await bt.commit().catch(err=>{ b.disabled=false; alert('Gagal simpan: '+errTxt(err)); });
    }
    else if(b.dataset.kun!=null&&r){ await fs.doc('kaunter/'+r.date).update(FP('rcv',b.dataset.kun),firebase.firestore.FieldValue.delete()).catch(err=>alert(errTxt(err))); }
    else if(b.dataset.kadj!=null&&r){
      const v=parseFloat(box.querySelector('[data-aa]').value), n=box.querySelector('[data-an]').value.trim();
      if(!isFinite(v)||!v){ alert('Isi jumlah pelarasan (cth: 80 jika duit dijumpai, -10 jika hilang).'); return; }
      if(!n){ alert('Tulis sebab pelarasan.'); return; }
      await fs.doc('kaunter/'+r.date).update({adj:{amt:r2(v),note:n,at:Date.now()}}).catch(err=>alert(errTxt(err)));
    }
    else if(b.dataset.kadx!=null&&r){ await fs.doc('kaunter/'+r.date).update({adj:firebase.firestore.FieldValue.delete()}).catch(err=>alert(errTxt(err))); }
    else if(b.dataset.kok!=null&&r){ await fs.doc('kaunter/'+r.date).update({ok:true}).catch(err=>alert(errTxt(err))); }
    else if(b.dataset.kwa!=null&&r){ window.open('https://wa.me/?text='+encodeURIComponent(waText(r)),'_blank'); }
    else if(b.dataset.krm!=null&&r){
      if(!confirm(`Padam closing ${dlab(r.date)} (${RM(r.total)})? Staff boleh buat semula closing tarikh ini.`)) return;
      const bt=fs.batch(); ['kaunter','kaunterf','kaunterimg'].forEach(c=>bt.delete(fs.doc(c+'/'+r.date)));
      await bt.commit().catch(err=>alert(errTxt(err))); exp='';
    }
  });
}
/* Salin ke Kewangan: cash/kt_<tarikh>_s<n> (jualan ikut cara bayaran) & kt_<tarikh>_o<n> (duit keluar) */
let syncT=null;
function syncCash(){
  clearTimeout(syncT);
  syncT=setTimeout(async()=>{
    if(!okRows||!cashReady||!defReady||!window.alfazCashRows) return;
    const have=new Map(window.alfazCashRows().filter(r=>r.auto==='kaunter').map(r=>[r.id,r])), want=new Map();
    rows.forEach(r=>{
      Object.entries(r.sales||{}).forEach(([k,v])=>{ if(!(+v>0)) return; const f=isFlt(k), rd=(r.rcv||{})[k]; if(f&&!rd) return; // floating: tunggu admin tanda dah masuk bank
        want.set(`kt_${r.date}_s${methods().indexOf(k)>=0?methods().indexOf(k):k.replace(/[^A-Za-z0-9]/g,'')}`,{date:f?rd:r.date,type:'in',cat:'Jualan',amt:r2(v),method:meth(k),note:f?`Closing cashier · ${k} (jualan ${dlab(r.date)})`:`Closing cashier · ${k}`,auto:'kaunter'}); });
      (r.out||[]).forEach((o,i)=>{ if(+o.amt>0) want.set(`kt_${r.date}_o${i}`,{date:r.date,type:'out',cat:o.cat||'Lain-lain',amt:r2(o.amt),method:'cash',note:`${o.note} (duit laci · ${r.by})`,auto:'kaunter'}); });
    });
    const ops=[];
    want.forEach((d,id)=>{ const x=have.get(id); if(!x||x.amt!==d.amt||x.date!==d.date||x.note!==d.note||x.cat!==d.cat||x.method!==d.method) ops.push(b=>b.set(fs.doc('cash/'+id),{...d,at:x?.at||Date.now()})); });
    have.forEach((x,id)=>{ if(!want.has(id)) ops.push(b=>b.delete(fs.doc('cash/'+id))); });
    for(let i=0;i<ops.length;i+=400){ const b=fs.batch(); ops.slice(i,i+400).forEach(f=>f(b)); await b.commit().catch(()=>{}); }
  },1200);
}
function dashAlert(){
  const host=$('#t-dash'); if(!host||!okRows) return;
  const t=bday(Date.now()), y=prevD(t), lim=(()=>{ const x=new Date(t+'T00:00:00Z'); x.setUTCDate(x.getUTCDate()-14); return x.toISOString().slice(0,10); })();
  const bad=[...rows.values()].filter(r=>r.date>=lim&&ed(r)<-TOL&&!r.ok).sort((a,b)=>b.date.localeCompare(a.date));
  const yo=lastOpen(y), missY=rows.size&&!rows.has(yo), old=(()=>{ const x=new Date(t+'T00:00:00Z'); x.setUTCDate(x.getUTCDate()-5); return x.toISOString().slice(0,10); })();
  const late=fltPend().filter(x=>x.date<old), lateT=late.reduce((a,x)=>a+x.amt,0);
  let c=$('#ktDash');
  if(!bad.length&&!missY&&!late.length){ if(c) c.remove(); return; }
  if(!c){ c=document.createElement('div'); c.id='ktDash'; c.className='hr-alert'; c.style.cssText='cursor:pointer;margin-bottom:12px'; host.prepend(c); }
  c.onclick=()=>{ exp=bad[0]?bad[0].date:''; month=(bad[0]?bad[0].date:t).slice(0,7); const b=$('#nav [data-t="kt"]'); b&&b.click(); renderA(); setTimeout(()=>{ const k=$('#ktBox'); k&&k.scrollIntoView({block:'start'}); },60); };
  c.innerHTML=`<b>Closing cashier:</b> ${bad.length?`duit kurang ${bad.map(r=>`${dlab(r.date)} (${RM(-ed(r))})`).join(', ')}`:''}${bad.length&&missY?' · ':''}${missY?`belum closing ${dlab(yo)}`:''}${(bad.length||missY)&&late.length?' · ':''}${late.length?`${RM(lateT)} floating belum masuk bank lebih 5 hari`:''} — <u>semak</u>`;
}
let ready=false;
// Untuk kad Utama (home.js)
async function setShut(d,on){ const lim=prevD(prevD(bday(Date.now()).slice(0,8)+'01')); const shut=[...shutDays().filter(x=>x!==d&&x>=lim),...(on?[d]:[])].sort();
  await fs.doc('kaunterf/_def').set({shut},{merge:true}); DEF={...DEF,shut}; dashAlert(); renderA(); }
window.alfazKt={rows:()=>rows,ed:r=>ed(r),TOL,bday,prevD,lastOpen:d=>lastOpen(d),isClosed:d=>isClosed(d),ready:()=>okRows,isShut:d=>shutDays().includes(d),setShut};
window.addEventListener('alfaz:owner',()=>{
  if(ready) return; ready=true; fs=firebase.firestore();
  // Tab sendiri: Closing cashier (dulu dalam Kewangan)
  const nav=$('#nav'); if(!nav) return;
  if(!nav.querySelector('[data-t="kt"]')){ const b=document.createElement('button'); b.dataset.t='kt'; b.textContent='Closing cashier'; (nav.querySelector('[data-t="cash"]')||nav.querySelector('[data-t="set"]')).before(b); }
  const sec=document.createElement('section'); sec.id='t-kt'; sec.className='hide'; $('main').appendChild(sec);
  const box=document.createElement('div'); box.className='card'; box.id='ktBox'; sec.prepend(box);
  if(location.hash==='#kt'){ const b=$('#nav [data-t="kt"]'); b&&b.click(); }
  wireA(box); renderA();
  fs.doc('kaunterf/_def').onSnapshot(d=>{ if(d.exists) DEF={...DEF,...d.data()}; defReady=true; if(!setOpen) renderA(); syncCash(); dashAlert(); },()=>{ defReady=true; syncCash(); });
  fs.collection('kaunter').orderBy('date','desc').limit(400).onSnapshot(s=>{
    s.docChanges().forEach(c=>c.type==='removed'?rows.delete(c.doc.id):rows.set(c.doc.id,{...c.doc.data(),date:c.doc.id}));
    okRows=true; renderA(); syncCash(); dashAlert(); window.dispatchEvent(new Event('alfaz:kt'));
  },err=>{ box.innerHTML=`<h2>💵 Closing cashier</h2><div class="err">${E(errTxt(err))}</div>`; });
  window.addEventListener('alfaz:cash',()=>{ cashReady=true; syncCash(); });
  if(typeof window.renderDash==='function'){ const o=window.renderDash; window.renderDash=function(){ const r=o.apply(this,arguments); try{dashAlert();}catch(_){} return r; }; }
});
})();
