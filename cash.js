/* Alfaz Sistem — Kewangan: duit masuk & keluar (admin sahaja).
   Firestore cash/{id} = {date, type:'in'|'out', cat, amt, method, note, at, auto?}
   Gaji yang ditanda "Dibayar" direkod automatik sebagai Keluar · Gaji (id: pay_<kunci>). */
(function(){
'use strict';
if(!window.firebase||!window.FIREBASE_CONFIG) return;
const $=s=>document.querySelector(s);
const E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const RM=n=>'RM '+(+n||0).toLocaleString('ms-MY',{minimumFractionDigits:2,maximumFractionDigits:2});
const CAT_IN=['Jualan','Lain-lain'], CAT_OUT=['Bahan mentah','Gaji','Sewa','Utiliti','Gas','Peralatan','Pengangkutan','Lain-lain'];
const METH={cash:'Tunai',bank:'Bank',qr:'QR / eWallet'};
const HARI=['Ahad','Isnin','Selasa','Rabu','Khamis','Jumaat','Sabtu'];
let fs=null, rows=new Map(), ready=false, month='', form=null; // form: {type, id?}
// Hari yang dibuka / ditutup (diingat dalam pelayar ini). Lalai: hari terbaru dibuka, yang lain ditutup.
let dayOpen={}; try{ dayOpen=JSON.parse(localStorage.getItem('alfaz.caDay')||'{}')||{}; }catch(_){}
const keepDay=()=>{ try{ const k=Object.keys(dayOpen).sort().slice(-90), o={}; k.forEach(d=>o[d]=dayOpen[d]); dayOpen=o; localStorage.setItem('alfaz.caDay',JSON.stringify(o)); }catch(_){} };
const isOpen=(d,first)=>d in dayOpen?dayOpen[d]:first;
window.alfazCashRows=()=>[...rows.values()];

const css=document.createElement('style');
css.textContent=`
.ca-top{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:12px}
.ca-top h2{margin:0;flex:1;min-width:140px}
.ca-hero{background:var(--brand,#0a5430);color:#fff;border-radius:14px;padding:16px;display:grid;gap:10px;margin-bottom:12px}
.ca-hero.neg{background:#a32020}
.ca-hero .lbl{font-size:13px;opacity:.85}
.ca-hero .big{font-size:30px;font-weight:700;font-variant-numeric:tabular-nums;line-height:1.1}
.ca-hero .two{display:grid;grid-template-columns:1fr 1fr;gap:8px;border-top:1px solid rgba(255,255,255,.2);padding-top:10px}
.ca-hero .two b{display:block;font-size:16px;font-variant-numeric:tabular-nums}
.ca-hero .two span{font-size:12px;opacity:.85}
.ca-cats{display:grid;gap:8px;margin-bottom:14px}
.ca-cat{display:grid;grid-template-columns:110px 1fr auto;gap:8px;align-items:center;font-size:13px}
.ca-cat .bar{height:10px;border-radius:99px;background:var(--bg);overflow:hidden}
.ca-cat .bar i{display:block;height:100%;border-radius:99px;background:var(--bad)}
.ca-cat.in .bar i{background:var(--ok)}
.ca-cat b{font-variant-numeric:tabular-nums}
.ca-day{display:flex;justify-content:space-between;align-items:center;gap:8px;width:100%;border:1px solid var(--line);background:var(--card);border-radius:12px;padding:11px 12px;font:600 13.5px system-ui,sans-serif;color:var(--text);margin:8px 0 0;cursor:pointer;text-align:left}
.ca-day .l{display:flex;align-items:center;gap:8px;min-width:0}
.ca-day .l:before{content:"▸";color:var(--muted);font-size:13px;transition:transform .15s}
.ca-day.on .l:before{transform:rotate(90deg)}
.ca-day .t{display:flex;flex-direction:column;min-width:0}.ca-day .t b{white-space:nowrap}
.ca-day .n{color:var(--muted);font-weight:500;font-size:12px}
.ca-day .s{display:flex;flex-direction:column;align-items:flex-end;font-variant-numeric:tabular-nums;white-space:nowrap}
.ca-day .s .i{color:var(--ok)}.ca-day .s .o{color:var(--bad)}
.ca-day.on{border-bottom-left-radius:0;border-bottom-right-radius:0;border-bottom-color:transparent}
.ca-day.on+.ca-list{border-top-left-radius:0;border-top-right-radius:0}
.ca-day:not(.on)+.ca-list{display:none}
.ca-all{display:flex;justify-content:flex-end;margin:14px 0 0}
.ca-all button{border:0;background:none;color:var(--pri);font:600 13px system-ui,sans-serif;cursor:pointer;padding:4px 2px}
@media (prefers-reduced-motion:reduce){.ca-day .l:before{transition:none}}
.ca-list{border:1px solid var(--line);border-radius:12px;overflow:hidden;background:var(--card)}
.ca-it{display:grid;grid-template-columns:auto 1fr auto auto;gap:2px 10px;align-items:center;padding:10px 12px;border-top:1px solid var(--line)}
.ca-it:first-child{border-top:0}
.ca-ic{width:30px;height:30px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:700;grid-row:span 2}
.ca-it.in .ca-ic{background:var(--ok-soft);color:var(--ok)}
.ca-it.out .ca-ic{background:var(--bad-soft);color:var(--bad)}
.ca-nm{font-weight:600;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ca-amt{font-weight:700;font-variant-numeric:tabular-nums;white-space:nowrap}
.ca-it.in .ca-amt{color:var(--ok)} .ca-it.out .ca-amt{color:var(--bad)}
.ca-sub{grid-column:2/4;font-size:12px;color:var(--muted);display:flex;flex-wrap:wrap;gap:2px 8px}
.ca-tools{grid-row:1/3;grid-column:4;display:flex}
.ca-tools button{border:0;background:none;color:var(--muted);font-size:16px;padding:6px;cursor:pointer;border-radius:8px}
.ca-form{display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:12px;border:1px solid var(--line);border-radius:12px;background:var(--bg);margin-bottom:12px}
.ca-form .full{grid-column:1/-1}
.ca-form label{margin-bottom:2px}
.ca-empty{color:var(--muted);text-align:center;padding:18px;font-size:14px}
@media (max-width:560px){.ca-cat{grid-template-columns:96px 1fr auto}}`;
document.head.appendChild(css);

const cats=t=>{ const st=db.settings||{}, extra=(t==='in'?st.cashCatsIn:st.cashCatsOut)||[]; const base=t==='in'?CAT_IN:CAT_OUT;
  return [...base.filter(c=>c!=='Lain-lain'),...extra.filter(c=>!base.includes(c)),'Lain-lain']; };
const monthRows=()=>[...rows.values()].filter(r=>r.date&&r.date.startsWith(month));
const dmy=d=>{const x=new Date(d+'T00:00');return `${HARI[x.getDay()]}, ${x.getDate()} ${MONTHS[x.getMonth()].slice(0,3)}`;};

function formHTML(){
  const r=form.id?rows.get(form.id):null, t=r?r.type:form.type, C=cats(t);
  return `<form class="ca-form" data-caf="1">
    <div class="full" style="font-weight:600">${r?'Edit rekod':t==='in'?'⬆ Duit masuk':'⬇ Duit keluar'}</div>
    <div><label>Tarikh</label><input type="date" name="date" required value="${E(r?.date||today())}"></div>
    <div><label>Amaun (RM)</label><input type="number" name="amt" required min="0.01" step="0.01" inputmode="decimal" value="${E(r?.amt??'')}"></div>
    <div><label>Kategori</label><select name="cat">${C.map(c=>`<option ${r?.cat===c?'selected':''}>${E(c)}</option>`).join('')}<option value="__new">+ Kategori baru…</option></select></div>
    <div class="full" data-newcat hidden><label>Nama kategori baru</label><input name="newcat" maxlength="30" placeholder="cth: Pembungkusan"></div>
    <div><label>Cara bayar</label><select name="method">${Object.entries(METH).map(([k,v])=>`<option value="${k}" ${r?.method===k?'selected':''}>${v}</option>`).join('')}</select></div>
    <div class="full"><label>Catatan</label><input name="note" maxlength="120" value="${E(r?.note||'')}" placeholder="${t==='in'?'cth: jualan tunai':'cth: KY — sayur'}"></div>
    <input type="hidden" name="type" value="${t}">
    <div class="full" data-caok style="color:var(--ok);font-size:14px;font-weight:600"></div>
    <div class="full row"><button class="btn pri">Simpan</button><button type="button" class="btn" data-cacancel="1">${r?'Batal':'Tutup'}</button></div>
  </form>`;
}
function render(){
  const box=$('#cashBox'); if(!box) return;
  if(!month) month=thisMonth();
  const R=monthRows(), tin=R.filter(r=>r.type==='in').reduce((a,r)=>a+r.amt,0), tout=R.filter(r=>r.type==='out').reduce((a,r)=>a+r.amt,0);
  const byCat=t=>{const g={}; R.filter(r=>r.type===t).forEach(r=>g[r.cat]=(g[r.cat]||0)+r.amt); return Object.entries(g).sort((a,b)=>b[1]-a[1]);};
  const co=byCat('out'), ci=byCat('in'), mx=Math.max(1,...co.map(x=>x[1]),...ci.map(x=>x[1]));
  const days={}; R.forEach(r=>(days[r.date]=days[r.date]||[]).push(r));
  const keepForm=form&&box.querySelector('[data-caf]');
  const bal=tin-tout;
  const body=`<div class="ca-hero${bal<-0.004?' neg':''}"><div><div class="lbl">Baki ${E(monthLabel(month))}${bal<-0.004?' · ⚠ defisit':''}</div><div class="big">${bal<-0.004?'−'+RM(-bal):RM(bal)}</div></div>
      <div class="two"><div><b>${RM(tin)}</b><span>⬆ Masuk</span></div><div><b>${RM(tout)}</b><span>⬇ Keluar</span></div></div></div>
    ${co.length||ci.length?`<div class="ca-cats">${co.map(([c,v])=>`<div class="ca-cat"><span>${E(c)}</span><div class="bar"><i style="width:${v/mx*100}%"></i></div><b>${RM(v)}</b></div>`).join('')}
      ${ci.map(([c,v])=>`<div class="ca-cat in"><span>⬆ ${E(c)}</span><div class="bar"><i style="width:${v/mx*100}%"></i></div><b>${RM(v)}</b></div>`).join('')}</div>`:''}
    ${R.length?(()=>{ const D=Object.keys(days).sort().reverse(), any=D.some((d,i)=>isOpen(d,i===0));
      return `<div class="ca-all"><button type="button" data-caall="${any?0:1}">${any?'Tutup semua':'Buka semua'}</button></div>`+D.map((d,ix)=>{const L=days[d].sort((a,b)=>(b.at||0)-(a.at||0)), di=L.filter(r=>r.type==='in').reduce((a,r)=>a+r.amt,0), dout=L.filter(r=>r.type==='out').reduce((a,r)=>a+r.amt,0);
      const op=isOpen(d,ix===0);
      return `<button type="button" class="ca-day${op?' on':''}" data-cad="${d}" aria-expanded="${op}"><span class="l"><span class="t"><b>${dmy(d)}</b><span class="n">${L.length} rekod</span></span></span><span class="s">${di?`<span class="i">+${RM(di)}</span>`:''}${dout?`<span class="o">−${RM(dout)}</span>`:''}</span></button><div class="ca-list">${L.map(r=>`<div class="ca-it ${r.type}">
        <div class="ca-ic">${r.type==='in'?'⬆':'⬇'}</div><div class="ca-nm">${E(r.cat)}</div><div class="ca-amt">${r.type==='in'?'+':'−'}${RM(r.amt)}</div>
        <div class="ca-tools">${r.auto?'':`<button type="button" data-caed="${r.id}" aria-label="Edit">✎</button><button type="button" data-carm="${r.id}" aria-label="Padam">✕</button>`}</div>
        <div class="ca-sub"><span>${METH[r.method]||''}</span>${r.note?`<span>“${E(r.note)}”</span>`:''}${r.auto?`<span class="tag pri">Auto · ${r.auto==='zakat'?'dari kiraan Zakat':r.auto==='kaunter'?'dari Closing cashier':'dari tab Gaji'}</span>`:''}</div></div>`).join('')}</div>`;}).join(''); })()
      :'<div class="ca-empty">Tiada rekod untuk bulan ini. Tekan + Masuk atau − Keluar.</div>'}`;
  if(keepForm){ box.querySelector('.ca-body').innerHTML=body; return; }
  box.innerHTML=`<div class="ca-top"><h2>💰 Kewangan</h2><input type="month" id="caMonth" value="${month}" style="width:auto">
      <button type="button" class="btn ok" data-canew="in">+ Masuk</button><button type="button" class="btn bad" data-canew="out">− Keluar</button><button type="button" class="btn" data-cacsv="1">CSV</button></div>
    ${form?formHTML():''}<div class="ca-body">${body}</div>`;
  $('#caMonth').onchange=e=>{ month=e.target.value||thisMonth(); render(); };
}

async function saveRow(f){
  let cat=f.cat;
  if(cat==='__new'){
    cat=(f.newcat||'').trim().slice(0,30); if(!cat){ alert('Isi nama kategori baru.'); return false; }
    const k=f.type==='in'?'cashCatsIn':'cashCatsOut'; db.settings[k]=[...new Set([...(db.settings[k]||[]),cat])]; save();
  }
  const data={date:f.date,type:f.type,cat,amt:Math.round(+f.amt*100)/100,method:f.method,note:(f.note||'').trim()};
  if(form.id) await fs.doc('cash/'+form.id).update(data); else await fs.collection('cash').add({...data,at:Date.now()});
  return data;
}
function wire(box){
  box.addEventListener('click',async e=>{
    const b=e.target.closest('button'); if(!b) return;
    if(b.dataset.cad){ const d=b.dataset.cad, on=!b.classList.contains('on'); dayOpen[d]=on; keepDay(); b.classList.toggle('on',on); b.setAttribute('aria-expanded',on); render(); return; }
    if(b.dataset.caall){ const on=b.dataset.caall==='1'; [...new Set(monthRows().map(r=>r.date))].forEach(d=>dayOpen[d]=on); keepDay(); render(); return; }
    if(b.dataset.canew){ form={type:b.dataset.canew}; render(); box.querySelector('[name=amt]').focus(); return; }
    if(b.dataset.cacancel){ form=null; render(); return; }
    if(b.dataset.caed){ form={id:b.dataset.caed}; render(); return; }
    if(b.dataset.carm){ const r=rows.get(b.dataset.carm); if(r&&confirm(`Padam rekod ${r.cat} ${RM(r.amt)}?`)) await fs.doc('cash/'+r.id).delete().catch(err=>alert(err.message)); return; }
    if(b.dataset.cacsv){
      const R=monthRows().sort((a,b)=>a.date.localeCompare(b.date));
      const csv=[['Tarikh','Jenis','Kategori','Amaun','Cara bayar','Catatan'],...R.map(r=>[r.date,r.type==='in'?'Masuk':'Keluar',r.cat,r.amt.toFixed(2),METH[r.method]||'',r.note||''])]
        .map(x=>x.map(v=>`"${String(v).replace(/"/g,'""')}"`).join(',')).join('\n');
      download(`kewangan-${month}.csv`,'﻿'+csv,'text/csv');
    }
  });
  box.addEventListener('change',e=>{
    if(e.target.name!=='cat') return;
    const w=box.querySelector('[data-newcat]'); if(!w) return;
    const on=e.target.value==='__new'; w.hidden=!on; const i=w.querySelector('input'); i.required=on; if(on) i.focus();
  });
  box.addEventListener('submit',async e=>{
    if(!e.target.dataset.caf) return; e.preventDefault();
    const f=Object.fromEntries(new FormData(e.target)), btn=e.target.querySelector('.pri'); btn.disabled=true;
    try{
      const d=await saveRow(f);
      if(!d){ btn.disabled=false; return; }
      if(form.id){ form=null; render(); return; }
      // rekod baru: kekalkan borang untuk rekod seterusnya (tarikh, kategori & cara bayar dikekalkan)
      const el=e.target; el.querySelector('[name=amt]').value=''; el.querySelector('[name=note]').value='';
      if(f.cat==='__new'){ const sel=el.querySelector('[name=cat]'); const o=document.createElement('option'); o.textContent=d.cat; sel.insertBefore(o,sel.lastElementChild); sel.value=d.cat;
        const w=el.querySelector('[data-newcat]'); w.hidden=true; w.querySelector('input').value=''; w.querySelector('input').required=false; }
      el.querySelector('[data-caok]').textContent=`✔ Disimpan: ${d.cat} ${RM(d.amt)}`;
      btn.disabled=false; el.querySelector('[name=amt]').focus();
    }
    catch(err){ btn.disabled=false; alert('Gagal simpan: '+(err.code==='permission-denied'?'Tiada kebenaran. Kemas kini peraturan Firebase.':err.message)); }
  });
}

/* Gaji automatik: db.paid → cash/pay_<kunci> */
const payId=k=>'pay_'+k.replace(/[^A-Za-z0-9_-]/g,'-');
let syncT=null;
function syncPay(){
  clearTimeout(syncT);
  syncT=setTimeout(async()=>{
    if(!ready||!db.paid) return;
    const want=new Map();
    Object.entries(db.paid).forEach(([k,v])=>{
      const m=k.match(/^(\d{4}-\d{2})(?:#(\d))?_(.+)$/); if(!m||!v) return;
      const e=emp(m[3]), per=m[2]?periodLabel(m[1],+m[2]):monthLabel(m[1]);
      want.set(payId(k),{date:v.date,type:'out',cat:'Gaji',amt:Math.round(+v.net*100)/100,method:'bank',note:`Gaji ${e?e.name:'(pekerja dipadam)'} · ${per}`,auto:'pay'});
    });
    const ops=[];
    want.forEach((d,id)=>{ const r=rows.get(id); if(!r||r.amt!==d.amt||r.date!==d.date||r.note!==d.note) ops.push(b=>b.set(fs.doc('cash/'+id),{...d,at:r?.at||Date.now()})); });
    rows.forEach((r,id)=>{ if(r.auto==='pay'&&!want.has(id)) ops.push(b=>b.delete(fs.doc('cash/'+id))); });
    for(let i=0;i<ops.length;i+=400){ const b=fs.batch(); ops.slice(i,i+400).forEach(f=>f(b)); await b.commit().catch(()=>{}); }
  },800);
}

window.addEventListener('alfaz:owner',()=>{
  fs=firebase.firestore();
  const nav=$('#nav'); if(nav&&!nav.querySelector('[data-t="cash"]')){ const b=document.createElement('button'); b.dataset.t='cash'; b.textContent='Kewangan'; nav.querySelector('[data-t="set"]').before(b); }
  const sec=document.createElement('section'); sec.id='t-cash'; sec.className='hide'; sec.innerHTML='<div class="card" id="cashBox"></div>';
  $('main').appendChild(sec); wire($('#cashBox')); render();
  fs.collection('cash').onSnapshot(s=>{
    s.docChanges().forEach(c=>c.type==='removed'?rows.delete(c.doc.id):rows.set(c.doc.id,{id:c.doc.id,...c.doc.data()}));
    if(!ready){ ready=true; syncPay(); }
    render(); window.dispatchEvent(new Event('alfaz:cash'));
  },err=>{ const b=$('#cashBox'); if(b) b.innerHTML=`<h2>💰 Kewangan</h2><div class="err">Tidak dapat membaca rekod kewangan: ${E(err.code==='permission-denied'?'Tiada kebenaran — kemas kini peraturan Firebase (firestore.rules).':err.message)}</div>`; });
  const _save=window.save; window.save=function(){ const r=_save.apply(this,arguments); syncPay(); return r; };
  if(location.hash==='#cash'){ const b=$('#nav [data-t="cash"]'); b&&b.click(); }
});
})();
