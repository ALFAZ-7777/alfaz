/* Alfaz Sistem — No. akaun staff: senarai untuk salin cepat (admin). */
(function(){
'use strict';
const E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const css=document.createElement('style');
css.textContent=`
#bkPop{position:fixed;inset:0;z-index:90;background:rgba(0,0,0,.5);display:grid;place-items:center;padding:16px}
#bkPop[hidden]{display:none}
#bkPop .in{background:var(--card);color:var(--text);width:100%;max-width:420px;max-height:86vh;overflow:auto;border-radius:22px;padding:16px;box-shadow:0 10px 40px rgba(0,0,0,.3);overscroll-behavior:contain}
#bkPop .bk-h{display:flex;align-items:center;gap:10px;margin:2px 0 12px}
#bkPop .bk-h b{font-size:18px;flex:1}
#bkPop .bk-x{width:36px;height:36px;border-radius:50%;border:0;background:var(--bg);color:var(--text);font-size:16px;cursor:pointer}
#bkPop .bk-q{width:100%;margin-bottom:10px}
#bkPop .bk-r{display:flex;align-items:center;gap:10px;padding:11px 2px;border-top:1px solid var(--line)}
#bkPop .bk-r:first-child{border-top:0}
#bkPop .bk-t{flex:1;min-width:0}
#bkPop .bk-t b{display:block;font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#bkPop .bk-t span{display:block;font-size:16px;font-variant-numeric:tabular-nums;letter-spacing:.3px;word-break:break-all}
#bkPop .bk-t small{display:block;color:var(--muted);font-size:12.5px}
#bkPop .bk-c{flex:none;border:0;border-radius:999px;padding:9px 14px;font:700 13.5px system-ui,sans-serif;background:var(--pri);color:#fff;cursor:pointer;min-width:72px}
#bkPop .bk-c.ok{background:var(--ok)}
#bkPop .bk-none{color:var(--muted);font-size:13px;margin-top:12px}
#bkPop .bk-all{width:100%;margin-top:12px}`;
document.head.appendChild(css);

const list=()=>(typeof db!=='undefined'&&db.employees||[]).filter(e=>!e.end||e.end>=(typeof today==='function'?today():''))
  .slice().sort((a,b)=>String(a.name).localeCompare(String(b.name)));
// "Maybank 1234 5678" -> bank "Maybank", no "12345678"
const split=s=>{ s=String(s||'').trim(); const m=s.match(/[\d][\d\s-]{4,}[\d]/); if(!m) return {bank:'',no:s};
  return {bank:(s.slice(0,m.index)+' '+s.slice(m.index+m[0].length)).replace(/[\s:–-]+/g,' ').trim(),no:m[0].replace(/[\s-]/g,'')}; };

async function copy(t){
  try{ await navigator.clipboard.writeText(t); return true; }catch(_){}
  const a=document.createElement('textarea'); a.value=t; a.style.cssText='position:fixed;opacity:0'; document.body.appendChild(a); a.select();
  let ok=false; try{ ok=document.execCommand('copy'); }catch(_){} a.remove(); return ok;
}
let pop;
function draw(q){
  const L=list(), has=L.filter(e=>String(e.bank||'').trim()), no=L.filter(e=>!String(e.bank||'').trim());
  const f=(q||'').toLowerCase(), S=has.filter(e=>!f||String(e.name).toLowerCase().includes(f));
  pop.querySelector('.bk-l').innerHTML=S.length?S.map(e=>{ const b=split(e.bank);
    return `<div class="bk-r"><div class="bk-t"><b>${E(e.name)}</b><span>${E(b.no)}</span>${b.bank?`<small>${E(b.bank)}</small>`:''}</div><button type="button" class="bk-c" data-v="${E(b.no)}">Salin</button></div>`; }).join('')
    :'<p class="muted" style="text-align:center;margin:18px 0">Tiada no. akaun.</p>';
  pop.querySelector('.bk-none').innerHTML=no.length?`Belum ada no. akaun: ${no.map(e=>E(e.name)).join(', ')}. Isi dalam Pekerja → Bank &amp; caruman.`:'';
  pop.querySelector('.bk-all').hidden=!has.length;
}
function open(){
  if(!pop){
    pop=document.createElement('div'); pop.id='bkPop'; pop.hidden=true;
    pop.innerHTML=`<div class="in"><div class="bk-h"><b>🏦 No. akaun staff</b><button type="button" class="bk-x" aria-label="Tutup">✕</button></div>
      <input class="bk-q" type="search" placeholder="Cari nama…"><div class="bk-l"></div>
      <button type="button" class="btn bk-all">Salin semua (nama + akaun)</button><p class="bk-none"></p></div>`;
    document.body.appendChild(pop);
    pop.onclick=async e=>{
      if(e.target===pop||e.target.closest('.bk-x')){ pop.hidden=true; return; }
      const c=e.target.closest('.bk-c');
      if(c){ if(await copy(c.dataset.v)){ c.textContent='✓ Disalin'; c.classList.add('ok'); setTimeout(()=>{ c.textContent='Salin'; c.classList.remove('ok'); },1500); } return; }
      const a=e.target.closest('.bk-all');
      if(a){ const t=list().filter(x=>String(x.bank||'').trim()).map(x=>x.name+' – '+String(x.bank).trim()).join('\n');
        if(await copy(t)){ a.textContent='✓ Semua disalin'; setTimeout(()=>{ a.textContent='Salin semua (nama + akaun)'; },1500); } }
    };
    pop.querySelector('.bk-q').oninput=e=>draw(e.target.value);
  }
  pop.querySelector('.bk-q').value=''; draw(''); pop.hidden=false;
}
document.addEventListener('keydown',e=>{ if(e.key==='Escape'&&pop) pop.hidden=true; });
window.alfazBank={open,split};

/* Medan "bank" dipecah jadi 2 kotak: Nama bank + No. akaun. Nilai disimpan seperti biasa ("Maybank 1122334455")
   dalam medan asal (tersembunyi), jadi data, slip & peraturan Firestore tidak berubah. */
const BANKS=['Maybank','CIMB','Public Bank','RHB','Hong Leong Bank','AmBank','Bank Islam','Bank Rakyat','BSN','Affin Bank','Alliance Bank','Bank Muamalat','Agrobank','OCBC','UOB','HSBC','Standard Chartered','MBSB Bank','Al Rajhi Bank','Kuwait Finance House','GXBank','Boost Bank','AEON Bank'];
const bcss=document.createElement('style');
bcss.textContent=`.bk-f input[name=bank]{display:none}.bk-f+div.bk-no{min-width:0}`;
document.head.appendChild(bcss);
if(!document.getElementById('bkBanks')){ const dl=document.createElement('datalist'); dl.id='bkBanks'; dl.innerHTML=BANKS.map(b=>`<option value="${E(b)}">`).join(''); document.body.appendChild(dl); }
function enhance(inp){
  if(inp.dataset.bk) return; inp.dataset.bk='1';
  const d=inp.closest('div'); if(!d) return; d.classList.add('bk-f');
  const lb=d.querySelector('label'); if(lb) lb.textContent='Nama bank';
  const nm=document.createElement('input'); nm.setAttribute('list','bkBanks'); nm.placeholder='Pilih / taip bank'; nm.autocomplete='off'; nm.maxLength=40;
  inp.after(nm);
  const d2=document.createElement('div'); d2.className='bk-no'+(d.classList.contains('ef-full')?' ef-full':'');
  d2.innerHTML='<label>No. akaun</label><input inputmode="numeric" autocomplete="off" maxlength="30" placeholder="Nombor sahaja">';
  d.after(d2); const no=d2.querySelector('input');
  const put=()=>{ inp.value=[nm.value.trim(),no.value.replace(/[^\d]/g,'')].filter(Boolean).join(' '); inp.dispatchEvent(new Event('input',{bubbles:true})); };
  nm.addEventListener('input',e=>{ e.stopPropagation(); put(); }); no.addEventListener('input',e=>{ e.stopPropagation(); put(); });
  inp._bk=()=>{ const b=split(inp.value); const hasNo=/\d/.test(b.no); nm.value=hasNo?b.bank:(b.bank||b.no); no.value=hasNo?b.no:''; };
  inp._bk();
}
const scan=()=>document.querySelectorAll('input[name=bank]:not([data-bk])').forEach(enhance);
scan(); new MutationObserver(scan).observe(document.body,{childList:true,subtree:true});
['editEmp','resetEmpForm'].forEach(n=>{ const o=window[n]; if(typeof o!=='function') return;
  window[n]=function(){ const r=o.apply(this,arguments); const i=document.querySelector('#empForm input[name=bank]'); if(i&&i._bk) i._bk(); return r; }; });
})();
