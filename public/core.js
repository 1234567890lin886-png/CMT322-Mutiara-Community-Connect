// Shared navigation, session lifecycle and same-origin JSON client.
(() => {
  'use strict';
  const $ = selector=>document.querySelector(selector);
  const {translate:tr,withLanguage:href,apply}=window.MutiaraI18n;
  let csrf='',user=null,expiry,idle;
  function refreshSessionClock() {
    clearTimeout(expiry);
    if(user) expiry=setTimeout(()=>location.replace(href('login.html?expired=1')),idle*1000);
  }
  function showError(error) {
    const notice=$('#system-message')||document.createElement('div');
    notice.id='system-message';
    notice.setAttribute('role','alert');
    notice.textContent=tr(error.message||'Unable to load this page. Please reload.');
    $('.site-header').after(notice);
  }
  async function api(path,{method='GET',body}={}) {
    if(!path.startsWith('/api/'))throw new Error('Unexpected API address.');
    const opts={method,credentials:'same-origin',cache:'no-store',headers:{Accept:'application/json'}};
    if(method!=='GET'){
      opts.headers['X-CSRF-Token']=csrf;
      opts.headers['Content-Type']='application/json';
      opts.body=JSON.stringify(body||{});
    }
    const reply=await fetch(path,opts);
    const result=await reply.json().catch(()=>({error:'Server unavailable. Please retry.'}));
    if(!reply.ok){
      if(reply.status===401 && user && !path.startsWith('/api/login'))location.replace(href('login.html?expired=1'));
      const error=new Error(result.error||'Request failed.');
      error.status=reply.status;
      throw error;
    }
    if(result.csrf)csrf=result.csrf;
    refreshSessionClock();
    return result;
  }
  function navigation() {
    const menu=$('.menu-toggle'),nav=$('.main-nav'),link=$('[data-account-link]');
    const page=document.body.dataset.page;
    if(user){
      const staff=user.role!=='citizen';
      if(staff) {
        $('[data-nav=feedback]')?.remove();
        $('[data-nav=tracker]').href=href('tracker.html?view=admin');
        $('[data-nav=tracker]').textContent='Review cases';
      }
      link.textContent='Sign out';
      link.title=user.email+' · '+user.role;
      link.href=href('index.html');
      link.addEventListener('click',async event=>{
        event.preventDefault();
        try {
          await api('/api/logout',{method:'POST'});
          location.replace(href('index.html'));
        }catch(error){showError(error);}
      });
    }
    $('[data-nav="'+page+'"]')?.setAttribute('aria-current','page');
    const toggle=open=>{
      nav.classList.toggle('open',open);
      menu.setAttribute('aria-expanded',String(open));
      menu.setAttribute('aria-label',tr(open?'关闭导航':'打开导航'));
      menu.textContent=open?'×':'☰';
    };
    menu.addEventListener('click',()=>toggle(!nav.classList.contains('open')));
    document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('open')){toggle(false);menu.focus();}});
    document.addEventListener('click',e=>{if(nav.classList.contains('open')&&!e.target.closest('.nav-wrap'))toggle(false);});
    window.addEventListener('pageshow',e=>{if(e.persisted)location.reload();});
    apply(nav);
  }
  function traffic(notices,stations) {
    const strip=$('#alert-strip');
    if(!strip)return;
    const latest=notices.slice().sort((a,b)=>(b.updatedAt||b.start).localeCompare(a.updatedAt||a.start))[0];
    const link=$('.alert-scroll a');
    const label=$('.alert-scroll>span');
    if(latest&&link&&label){
      const station=stations.find(s=>s.id===latest.station);
      label.replaceChildren(document.createTextNode((station?.name||'')+' · '+latest.road+' · '+latest.start.slice(0,10)+' '),link);
      link.href=href('schedule.html?notice='+encodeURIComponent(latest.id));
    }else strip.hidden=true;
    const key='mcc-dismiss-'+latest?.id+'-'+latest?.start;
    try{if(localStorage.getItem(key)==='1')strip.hidden=true;}catch{}
    $('#close-alert')?.addEventListener('click',()=>{strip.hidden=true;try{localStorage.setItem(key,'1');}catch{}});
  }
  const ready=api('/api/bootstrap').then(data=>{
    user=data.user;
    idle=data.idleSeconds;
    refreshSessionClock();
    navigation();
    traffic(data.notices,data.stations);
    return data;
  });
  ready.catch(showError);
  window.MCC={api,ready,showError};
})();
