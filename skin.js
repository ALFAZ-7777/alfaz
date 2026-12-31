/* Alfaz Sistem — gaya "kaca lembut": latar gradient, kad bulat separa telus, butang pil,
   menu bawah terapung (admin & portal staff). Dimuatkan paling akhir supaya mengatasi gaya lain.
   Hanya rupa — tiada logik data. */
(function(){
'use strict';
const css=document.createElement('style'); css.id='skinCss';
css.textContent=`
:root{--glass:rgba(255,255,255,.74);--glass-b:rgba(255,255,255,.95);--ink:#0f1a14;--shadow:0 6px 22px rgba(10,84,48,.07);
  --blob1:#d6f2e1;--blob2:#fff2c2;--blob3:#e4eee8;--base:#f4f7f5}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]){--glass:rgba(28,33,40,.78);--glass-b:rgba(255,255,255,.06);--ink:#e8efe9;--shadow:0 6px 22px rgba(0,0,0,.35);
  --blob1:#0f2a1c;--blob2:#2a2410;--blob3:#141a20;--base:#101419}}
:root[data-theme="dark"]{--glass:rgba(28,33,40,.78);--glass-b:rgba(255,255,255,.06);--ink:#e8efe9;--shadow:0 6px 22px rgba(0,0,0,.35);
  --blob1:#0f2a1c;--blob2:#2a2410;--blob3:#141a20;--base:#101419}
html{background:var(--base)}
body{background:radial-gradient(120% 55% at 0% 0%,var(--blob1) 0,transparent 55%),radial-gradient(90% 45% at 100% 8%,var(--blob2) 0,transparent 55%),radial-gradient(90% 60% at 50% 100%,var(--blob3) 0,transparent 60%),var(--base);background-attachment:fixed;min-height:100vh}
.card{background:var(--glass);border:1px solid var(--glass-b);border-radius:22px;box-shadow:var(--shadow);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px)}
.card .card{box-shadow:none}
.stat{border-radius:16px}
input,select,textarea{border-radius:12px}
.btn{border-radius:12px}
.btn.pri{border-radius:999px}
.btn.dark{background:var(--ink);border-color:var(--ink);color:var(--base);border-radius:999px;font-weight:700}
.tag{border-radius:999px}
#sheet .in,.fsheet.open,.st-sheet.open{border-radius:26px 26px 0 0}
#gate .card{border-radius:22px}

@media (max-width:700px){
  /* bar atas telus: logo, nama, butang bulat */
  header{background:transparent!important;border:0!important;position:sticky;top:0;-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px)}
  header .top h1,header .top h1 *{color:var(--ink)!important;font-weight:800}
  .hdr-logo{box-shadow:0 2px 8px rgba(0,0,0,.08)}
  #mBtn{border:0!important;border-radius:50%!important;width:42px!important;height:42px!important;background:var(--glass)!important;color:var(--ink)!important;box-shadow:var(--shadow)}
  #mBtn .dot{border-color:var(--base)!important}
  .card{border-radius:22px}
  main{padding-bottom:calc(104px + env(safe-area-inset-bottom,0px))!important}
  /* menu bawah terapung (admin) */
  #botnav{left:50%!important;right:auto!important;bottom:calc(14px + env(safe-area-inset-bottom,0px))!important;transform:translateX(-50%);width:auto!important;
    display:flex!important;gap:8px;padding:7px!important;border-radius:999px;border:1px solid var(--glass-b)!important;background:var(--glass)!important;
    -webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);box-shadow:0 10px 30px rgba(10,84,48,.16)!important;gap:7px!important}
  #botnav[hidden]{display:none!important}
  #botnav button{position:relative}
  #botnav button[hidden]{display:none!important}
  @media (max-width:370px){ #botnav{gap:4px!important;padding:5px!important} #botnav button{width:43px!important;height:43px!important} #botnav button i.ic{font-size:19px} }
  #botnav .bn-n{position:absolute;top:-3px;right:-3px;min-width:18px;height:18px;padding:0 4px;border-radius:99px;background:var(--bad);color:#fff;font:800 11px/18px system-ui,sans-serif;text-align:center;box-shadow:0 0 0 2px var(--card)}
  #botnav button{width:48px;height:48px;font-size:0!important;gap:0!important;padding:0!important;border-radius:50%;background:var(--card)!important;border:1px solid var(--line)!important;justify-content:center;color:var(--ink)!important}
  #botnav button span{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}
  #botnav button svg,#botnav button.on svg{width:24px!important;height:24px!important;padding:0!important;background:none!important;border-radius:0!important}
  #botnav button i.ic{font-style:normal;font-size:21px;line-height:1}
  #botnav button.on i.ic.mn{color:var(--base)}
  #botnav button:has(i.ic) svg{display:none!important}
  #botnav button.on{background:var(--ink)!important;border-color:var(--ink)!important;color:var(--base)!important}
  #pwaBtn{bottom:calc(96px + env(safe-area-inset-bottom,0px))!important}
}
/* menu bawah terapung (portal staff) */
body.pt-on #pwaBtn{bottom:calc(92px + env(safe-area-inset-bottom,0px))!important}
body.pt-on #gate{padding-bottom:calc(110px + env(safe-area-inset-bottom,0px))!important}
#ptNav{left:50%!important;right:auto!important;bottom:calc(14px + env(safe-area-inset-bottom,0px))!important;transform:translateX(-50%);
  display:flex!important;gap:7px;padding:7px!important;border-radius:999px;border:1px solid var(--glass-b)!important;background:var(--glass)!important;
  -webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);box-shadow:0 10px 30px rgba(10,84,48,.16)}
#ptNav button{width:48px;height:48px;padding:0!important;border-radius:50%;background:var(--card)!important;border:1px solid var(--line)!important;justify-content:center;font-size:0!important;gap:0!important}
#ptNav button i{font-size:21px!important;filter:none!important;opacity:1!important}
#ptNav button.on{background:var(--ink)!important;border-color:var(--ink)!important}
#ptNav button.pt-plus{background:conic-gradient(from 200deg,#2fbf6e,#ffc20e,#0a5430,#2fbf6e)!important;border:0!important}
#ptNav button.pt-plus i{color:#fff;font-weight:800;font-style:normal}
.sd-hero{position:relative;overflow:hidden;border-radius:20px;padding:16px;margin:-2px -2px 16px;background:linear-gradient(135deg,var(--card),var(--blob2))}
.sd-hero .sd-ht{font-size:21px;font-weight:800;line-height:1.2;margin:10px 0 14px;position:relative;z-index:1}
.sd-hero .sd-em{position:absolute;right:16px;top:18px;font-size:52px}
.sd-hero .sd-go{width:100%;padding:13px;font-size:15.5px}
.sd-mh{font-weight:800;font-size:14.5px;margin:12px 2px 4px}
.sd-row{display:flex;align-items:center;gap:12px;width:100%;text-align:left;padding:11px 12px;border-radius:16px;border:1px solid var(--line);background:var(--card);margin-top:8px;font:inherit;color:var(--text);cursor:pointer}
.sd-row .sd-ic{width:38px;height:38px;border-radius:50%;background:var(--pri-soft);display:grid;place-items:center;flex:none}
.sd-row .sd-tx{flex:1;min-width:0}.sd-row .sd-tx small{display:block;color:var(--muted);font-size:12.5px}
.sd-row .sd-ar{width:30px;height:30px;border-radius:50%;background:var(--bg);display:grid;place-items:center;font-size:13px;flex:none}
#ptNav .d{top:-2px!important;left:auto!important;right:-2px;font-size:10px!important}
`;
document.head.appendChild(css);
// ikon menu bawah admin: sama seperti portal staff (emoji berwarna)
const BI={dash:'🏠',time:'⏱️',leave:'📅',pay:'💰',todo:'📝',more:'☰'};
const bico=()=>document.querySelectorAll('#botnav button[data-b]').forEach(b=>{ if(b.querySelector('i.ic')) return; const e=BI[b.dataset.b]; if(!e) return;
  const i=document.createElement('i'); i.className='ic'+(e==='☰'?' mn':''); i.textContent=e; b.prepend(i); });
bico(); document.addEventListener('DOMContentLoaded',bico); setTimeout(bico,500);
// pastikan gaya ini sentiasa paling akhir (modul lain mungkin menambah gaya kemudian)
new MutationObserver(()=>{ if(document.head.lastElementChild!==css) document.head.appendChild(css); }).observe(document.head,{childList:true});
})();
