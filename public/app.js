/* Mutiara Community Connect · public portal and role-specific case views. */
(async () => {
  'use strict';
  const {api,ready}=window.MCC;
  const {user,stations,roads,notices,pedestrian,businesses}=await ready;
  const page=document.body.dataset.page;
  const records=page==='tracker'?(await api('/api/tickets')).tickets:[];
  const allTickets=()=>records;
  const accountRole=()=>user?.role;
  const stages = [
    {title:'已提交',owner:'工单记录'},
    {title:'项目组核实',owner:'项目组'},
    {title:'机构协调',owner:'机构协调部门'},
    {title:'已完成',owner:'工单记录'}
  ];
  const progressNames = ['已提交','项目组核实','机构协调','已完成'];
  const $=(selector,root=document)=>root.querySelector(selector);
  const $$=(selector,root=document)=>[...root.querySelectorAll(selector)];
  const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const tr=value=>window.MutiaraI18n?.translate(value)||value;
  const langHref=href=>window.MutiaraI18n?.withLanguage(href)||href;
  const apply=root=>window.MutiaraI18n?.apply(root);
  const myt=new Date(Date.now()+8*3600000).toISOString();
  const reference={date:myt.slice(0,10),time:myt.slice(11,16),zone:'Asia/Kuala_Lumpur'};
  const localStamp=(date,time)=>`${date}T${time}`;
  const addDays=(date,days)=>{const d=new Date(`${date}T00:00:00Z`);d.setUTCDate(d.getUTCDate()+days);return d.toISOString().slice(0,10);};
  const formatDateTime=value=>{
    if(!value)return tr('未记录');
    const date=new Date(value);
    if(Number.isNaN(date.getTime())||!/[zZ]|[+-]\d\d:\d\d$/.test(value))return value.replace('T',' ');
    return new Intl.DateTimeFormat(window.MutiaraI18n?.locale()||'en-GB',{timeZone:reference.zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false}).format(date);
  };
  const stationName=id=>{const s=stations.find(x=>x.id===id);return s?(window.MutiaraI18n?.getLanguage()==='zh'?`${s.name}（${s.zh}）`:s.name):id==='other'?tr('其他地点'):id||tr('未记录');};
  const option=(value,label)=>`<option value="${esc(value)}">${esc(tr(label))}</option>`;
  const noticeStart=n=>n.start.slice(0,10),noticeEnd=n=>n.end.slice(0,10);
  function noticeWindows(n){
    const startDate=noticeStart(n),endDate=noticeEnd(n),startTime=n.start.slice(11,16),endTime=n.end.slice(11,16),overnight=endTime<=startTime;
    const windows=[];
    for(let date=startDate;date<=endDate;date=addDays(date,1)){
      const finish=overnight?addDays(date,1):date;
      if(localStamp(finish,endTime)>n.end)break;
      windows.push({start:localStamp(date,startTime),end:localStamp(finish,endTime)});
    }
    return windows;
  }
  function noticeStatus(n,stamp){const windows=noticeWindows(n);if(windows.some(w=>w.start<=stamp&&stamp<w.end))return '进行中';return windows.some(w=>stamp<w.start)?'即将开始':'已结束';}
  function affectsDate(n,date){return noticeWindows(n).some(w=>w.start.slice(0,10)<=date&&date<=w.end.slice(0,10));}
  function timeRange(n){return `${n.start.slice(11,16)}–${n.end.slice(11,16)}${n.end.slice(11,16)<=n.start.slice(11,16)?` ${tr('次日')}`:''}`;}
  function requestSignIn(){
    const next=location.pathname.split('/').pop()+location.search+location.hash;
    location.replace(langHref('login.html?next='+encodeURIComponent(next)));
  }
  function initAccount(){
    const params=new URLSearchParams(location.search);
    const registering=params.get('mode')==='register';
    const target=params.get('next')||'';
    const next=/^(feedback|tracker)\.html(?:[?#]|$)/.test(target)?target:'';
    const form=$('#account-form');
    const password=form.elements.password;
    const submit=$('#account-submit');
    const message=$('#account-error');
    let error=params.has('expired')?'Session expired. Please sign in again.':'';
    const showError=value=>{error=value;message.textContent=tr(value);};
    showError(error);
    window.MutiaraI18n?.onChange(()=>showError(error));

    if(registering){
      $('#account-title').textContent='Citizen registration';
      $('#account-hint').textContent='Create an account to submit feedback and track your cases. Use at least 8 characters for your password.';
      submit.textContent='Register';
      password.autocomplete='new-password';
      password.minLength=8;
    }else{
      $('#account-hint').textContent='Sign in with a citizen or staff account.';
    }
    const switchLink=$('#account-switch');
    switchLink.textContent=registering?'Back to sign in':'Create a citizen account';
    const switchParams=new URLSearchParams({mode:registering?'login':'register'});
    if(next)switchParams.set('next',next);
    switchLink.href=langHref('login.html?'+switchParams);
    apply(document.querySelector('.account-page'));

    form.addEventListener('submit',async event=>{
      event.preventDefault();
      if(submit.disabled)return;
      showError('');
      submit.disabled=true;
      const email=form.elements.email.value.trim().toLowerCase();
      const secret=password.value;
      try {
        const {user}=await api(registering?'/api/register':'/api/login',{method:'POST',body:{email,password:secret}});
        const fallback={admin:'tracker.html?view=admin',reviewer:'tracker.html?view=admin',citizen:'index.html'};
        const destination=next.startsWith('feedback') && user.role!=='citizen'?fallback[user.role]:next||fallback[user.role];
        location.replace(langHref(destination));
      }catch(error){
        showError(error.message);
      }finally{
        submit.disabled=false;
      }
    });
  }
  function initHome(){
    $('#places-list').innerHTML=[...stations.map(s=>option(s.name,s.name)),...roads.map(r=>option(r.name,r.name))].join('');
    $('#hero-search').addEventListener('submit',e=>{e.preventDefault();const q=$('#search-place').value.trim();if(q)location.href=langHref(`schedule.html?q=${encodeURIComponent(q)}`);});
    const line=$('#station-line');
    line.innerHTML=stations.map((s,i)=>`<button class="station-button" type="button" role="tab" id="station-tab-${s.id}" data-station="${s.id}" aria-selected="${i===0}" tabindex="${i===0?0:-1}" aria-controls="station-detail"><span class="node"></span><strong>${esc(s.name)}</strong><small>${esc(s.zh)}</small></button>`).join('');
    function select(id){
      const s=stations.find(x=>x.id===id);if(!s)return;
      $$('.station-button').forEach(b=>{const selected=b.dataset.station===id;b.setAttribute('aria-selected',String(selected));b.tabIndex=selected?0:-1;});
      $$('[data-map-station]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mapStation===id)));
      const related=[...notices].reverse().filter(n=>n.station===id||id==='jelutong'&&n.station==='sri-pinang');
      const impact=related.find(n=>noticeStatus(n,localStamp(reference.date,reference.time))==='进行中')||related[0];
      const detail=$('#station-detail');detail.setAttribute('aria-labelledby',`station-tab-${id}`);
      detail.innerHTML=`<div><span class="eyebrow">${esc(s.area)} / ${tr('沿线地点')}</span><h3>${esc(stationName(id))}</h3><p>${tr('相关道路')}: ${esc(s.road)}</p><p>${tr('相关通告')}: ${impact?esc(tr(impact.title)):tr('此地点没有模拟通告')}</p><a class="text-link" href="${langHref(`schedule.html?place=${encodeURIComponent(id)}`)}">${tr('查看此区域通告 ↗')}</a></div><div class="detail-grid"><div><small>${tr('模拟施工活动')}</small><strong>${esc(tr(s.phase))}</strong></div><div><small>${tr('模拟道路影响')}</small><strong>${esc(tr(s.traffic))}</strong></div><div><small>${tr('当前模拟状态')}</small><strong>${impact?tr(noticeStatus(impact,localStamp(reference.date,reference.time))):tr('无通告')}</strong></div><div><small>${tr('更多信息')}</small><a class="text-link" href="${langHref(`access.html?area=${encodeURIComponent(id)}`)}">${tr('查看步行与商铺通行 ↗')}</a><a class="text-link" href="${langHref(`feedback.html?station=${encodeURIComponent(id)}`)}">${tr('反馈该区域问题 ↗')}</a></div></div>`;
      apply(detail);
      renderStationAccess(id,impact);
    }
    let pinScrollTimer;
    let scrollFrame;
    let originalScrollBehavior;
    function cancelMapTransition(){
      clearTimeout(pinScrollTimer);
      if(scrollFrame!==undefined)cancelAnimationFrame(scrollFrame);
      scrollFrame=undefined;
      if(originalScrollBehavior!==undefined){
        document.documentElement.style.scrollBehavior=originalScrollBehavior;
        originalScrollBehavior=undefined;
      }
    }
    function showStationArrival(id){
      const tab=$(`#station-tab-${id}`);
      const detail=$('#station-detail');
      $$('.station-button.map-arrival').forEach(button=>button.classList.remove('map-arrival'));
      detail.classList.remove('map-arrival');
      // Restart the animation when the same map point is clicked again.
      void detail.offsetWidth;
      tab.classList.add('map-arrival');
      detail.classList.add('map-arrival');
      tab.focus({preventScroll:true});
    }
    function scrollToStation(id){
      const section=$('#stations');
      if(window.matchMedia('(prefers-reduced-motion: reduce)').matches){
        section.scrollIntoView({behavior:'auto'});
        showStationArrival(id);
        return;
      }
      const margin=parseFloat(getComputedStyle(section).scrollMarginTop)||0;
      const startY=window.scrollY;
      const targetY=Math.max(0,section.getBoundingClientRect().top+startY-margin);
      const distance=targetY-startY;
      const started=performance.now();
      const duration=1250;
      originalScrollBehavior=document.documentElement.style.scrollBehavior;
      document.documentElement.style.scrollBehavior='auto';
      function frame(now){
        const progress=Math.min((now-started)/duration,1);
        const eased=1-Math.pow(1-progress,4);
        window.scrollTo(0,startY+distance*eased);
        if(progress<1){
          scrollFrame=requestAnimationFrame(frame);
        }else{
          scrollFrame=undefined;
          document.documentElement.style.scrollBehavior=originalScrollBehavior;
          originalScrollBehavior=undefined;
          showStationArrival(id);
        }
      }
      scrollFrame=requestAnimationFrame(frame);
    }
    line.addEventListener('click',e=>{
      const button=e.target.closest('[data-station]');
      if(!button)return;
      cancelMapTransition();
      select(button.dataset.station);
    });
    line.addEventListener('keydown',e=>{
      if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
      e.preventDefault();
      cancelMapTransition();
      const buttons=$$('.station-button',line),i=buttons.indexOf(document.activeElement);
      const next=e.key==='Home'?0:e.key==='End'?buttons.length-1:(i+(e.key==='ArrowRight'?1:-1)+buttons.length)%buttons.length;
      buttons[next].focus();
      select(buttons[next].dataset.station);
    });
    window.addEventListener('wheel',cancelMapTransition,{passive:true});
    window.addEventListener('touchstart',cancelMapTransition,{passive:true});
    $('.map-pins').addEventListener('click',e=>{
      const pin=e.target.closest('[data-map-station]');
      if(!pin)return;
      cancelMapTransition();
      select(pin.dataset.mapStation);
      showPinTooltip(pin);
      $('#map-selection-status').textContent=`${tr('已选择')} ${stationName(pin.dataset.mapStation)}`;
      pinScrollTimer=setTimeout(()=>scrollToStation(pin.dataset.mapStation),700);
    });
    function showPinTooltip(pin){
      $('.map-pin.showing-tooltip')?.classList.remove('showing-tooltip');
      $('.pin-tooltip')?.remove();
      const station=stations.find(item=>item.id===pin.dataset.mapStation);
      if(!station)return;
      const tip=document.createElement('span');
      tip.className='pin-tooltip';
      tip.textContent=`${tr('已选择')} ${stationName(station.id)}`;
      pin.classList.add('showing-tooltip');
      pin.appendChild(tip);
      requestAnimationFrame(()=>tip.classList.add('visible'));
      setTimeout(()=>{
        tip.remove();
        if(!pin.querySelector('.pin-tooltip'))pin.classList.remove('showing-tooltip');
      },2600);
    }
    window.MutiaraI18n?.onChange(()=>select($('.station-button[aria-selected="true"]')?.dataset.station||'komtar'));
    const initialStation=new URLSearchParams(location.search).get('station');
    select(stations.some(station=>station.id===initialStation)?initialStation:'usm');
    const metrics=[stations.length,notices.length,pedestrian.length,businesses.length];
    $$('[data-counter]').forEach((el,i)=>{el.dataset.counter=metrics[i];el.textContent=String(metrics[i]).padStart(2,'0');});
  }
  function renderStationAccess(id,notice){
    const section=$('#station-access');
    const walk=pedestrian.find(item=>item.station===id);
    const shop=businesses.find(item=>item.station===id);
    const area=encodeURIComponent(id);
    const cards=[
      {
        type:'Road construction', title:notice?.road, description:notice?.detail,
        extra:notice?timeRange(notice):'', link:'View construction notice',
        href:`schedule.html?place=${encodeURIComponent(notice?.station||id)}${notice?`&notice=${encodeURIComponent(notice.id)}`:''}`
      },
      {
        type:'Pedestrian access', title:walk?.title, description:walk?.description,
        link:'View walking routes', href:`access.html?area=${area}`
      },
      {
        type:'Shop access', title:shop?.name, description:shop?.walk, extra:shop?`${tr('替代停车')} · ${tr(shop.parking)}`:'',
        link:'View shop access', href:`access.html?area=${area}#business`
      }
    ];
    $('#access-station-name').textContent=stationName(id);
    $('#station-access-cards').innerHTML=cards.map(card=>`<article class="station-access-card">
      <span class="eyebrow">${tr(card.type)}</span>
      <h3>${esc(tr(card.title||'No update for this station'))}</h3>
      ${card.description?`<p>${esc(tr(card.description))}</p>`:''}
      ${card.extra?`<p class="station-access-extra">${esc(card.extra)}</p>`:''}
      <a class="text-link" href="${langHref(card.href)}">${tr(card.link)} <span aria-hidden="true">↗</span></a>
    </article>`).join('');
    apply(section);
  }
  function initSchedule(){
    const params=new URLSearchParams(location.search),place=$('#filter-place'),type=$('#filter-type'),period=$('#filter-period'),date=$('#filter-date'),time=$('#filter-time'),search=$('#filter-search');
    place.innerHTML+=stations.map(s=>option(s.id,`${s.name}（${s.zh}）`)).join('')+roads.map(r=>option(`road:${r.name}`,r.name)).join('');
    place.value=params.get('place')||'';type.value=params.get('type')||'';period.value=params.get('period')||'';
    date.value=params.get('date')||(period.value==='today'?reference.date:'');
    time.value=params.get('time')||reference.time;
    search.value=params.get('q')||'';
    function sync(){
      if(period.value==='today'&&!date.value)date.value=reference.date;
      if(!time.value)time.value=reference.time;
      for(const [key,value] of [['place',place.value],['type',type.value],['period',period.value],['date',date.value],['time',time.value],['q',search.value.trim()]]){
        if(value&&!(key==='time'&&value===reference.time))params.set(key,value);
        else params.delete(key);
      }
      params.delete('notice');
      history.replaceState(null,'',`${location.pathname}${params.size?`?${params}`:''}`);
      render();
    }
    function render(){
      const query=search.value.trim().toLocaleLowerCase(),stamp=localStamp(date.value||reference.date,time.value||reference.time);
      $('#simulation-reference').textContent=`${date.value||reference.date} ${time.value||reference.time} MYT`;
      $('#date-scope').textContent=date.value?`${tr('仅显示所选日期的通告')}: ${date.value}`:tr('显示全部模拟日期');
      const filtered=[...notices].reverse().filter(n=>{
        const station=stations.find(item=>item.id===n.station);
        const searchable=[n.title,n.detail,n.road,station?.name,station?.zh,station?.area]
          .flatMap(value=>value?[value,tr(value)]:[]).join(' ').toLocaleLowerCase();
        return (!date.value||affectsDate(n,date.value))
          &&(!query||searchable.includes(query))
          &&(!place.value||n.station===place.value||place.value===`road:${n.road}`)
          &&(!type.value||n.type===type.value)
          &&(!period.value
            ||period.value==='day'&&n.period==='day'
            ||period.value==='night'&&n.period==='night'
            ||period.value==='today'&&affectsDate(n,date.value||reference.date)
            ||period.value==='upcoming'&&noticeStatus(n,stamp)==='即将开始');
      });
      $('#notice-count').textContent=`${tr('施工通告数量')} · ${filtered.length}`;
      $('#notice-list').innerHTML=filtered.length?filtered.map(n=>`<article class="notice-card" id="${n.id}"><div><div class="notice-top"><span class="pill ${n.level}">${tr(n.levelText)}</span><span class="pill status">${tr(noticeStatus(n,stamp))}</span><span class="eyebrow">${tr(n.type)}</span></div><h2>${esc(tr(n.title))}</h2><p>${esc(tr(n.detail))}</p><div class="notice-facts"><span>${tr('区域')} <strong>${esc(stationName(n.station))}</strong></span><span>${tr('受影响道路')} <strong>${esc(n.road)}</strong></span><span>${tr('日期')} <strong>${n.start.slice(0,10)} ${tr('至')} ${n.end.slice(0,10)}</strong></span><span>${tr('每日限制时间')} <strong>${timeRange(n)}</strong></span><span>${tr('可能受影响人群')} <strong>${esc(tr(n.people))}</strong></span><span>${tr('模拟替代通行')} <strong>${n.route.map(step=>esc(tr(step))).join('<br>')}</strong></span><span>${tr('资料更新')} <strong>${n.updatedAt?esc(formatDateTime(n.updatedAt)):tr('示例数据，更新时间未提供')}</strong></span></div></div></article>`).join(''):`<div class="empty-state"><strong>${tr('没有匹配的通告')}</strong><p>${date.value?`${tr('所选日期没有通告，请调整日期或清除筛选。')} (${date.value})`:tr('请更换地点、时段或搜索词。')}</p><button type="button" class="button subtle" id="reset-empty">${tr('清除筛选')}</button></div>`;
      apply($('#notice-list'));
      $('#reset-empty')?.addEventListener('click',()=>$('#notice-filters').reset());
      if(params.has('notice')){const card=document.getElementById(params.get('notice'));if(card)card.scrollIntoView({block:'center'});params.delete('notice');}
    }
    [place,type,period,date,time].forEach(el=>el.addEventListener('change',sync));search.addEventListener('input',sync);
    $('#notice-filters').addEventListener('reset',()=>setTimeout(()=>{date.value='';time.value=reference.time;search.value='';sync();},0));
    window.MutiaraI18n?.onChange(render);
    render();
  }
  function activateTabs(tabs,panels,index){tabs.forEach((tab,i)=>{const on=i===index;tab.setAttribute('aria-selected',String(on));tab.tabIndex=on?0:-1;panels[i].hidden=!on;});}
  function tabKeys(e,tabs,activate){if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();const i=tabs.indexOf(document.activeElement);const next=e.key==='Home'?0:e.key==='End'?tabs.length-1:(i+(e.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length;tabs[next].focus();activate(next);}
  function initAccess(){
    const filter=$('#access-area'),tabs=[$('#tab-pedestrian'),$('#tab-business')],panels=[$('#panel-pedestrian'),$('#panel-business')];
    filter.value=new URLSearchParams(location.search).get('area')||'';
    function render(){const selected=filter.value,walk=pedestrian.filter(p=>!selected||p.station===selected),shops=businesses.filter(b=>!selected||b.station===selected);
      $('#pedestrian-list').innerHTML=walk.length?walk.map((p,i)=>`<article class="access-item"><div class="access-number">${String(i+1).padStart(2,'0')}</div><div><span class="eyebrow">${esc(tr(p.place))}</span><h3>${esc(tr(p.title))}</h3><p>${esc(tr(p.description))}</p><div class="access-meta"><span><strong>${tr('原受影响通道')}</strong>${esc(tr(p.original||'本演示未确认'))}</span><span><strong>${tr('替代路线')}</strong>${esc(tr(p.alternative||'本演示未确认'))}</span><span><strong>${tr('步行距离')}</strong>${esc(tr(p.distance||'本演示未确认'))}</span><span><strong>${tr('无障碍 / 无台阶')}</strong>${esc(tr(p.accessible))}</span><span><strong>${tr('照明')}</strong>${esc(tr(p.lighting))}</span><span><strong>${tr('现场引导员')}</strong>${esc(p.marshal.replaceAll('、',', '))}</span><span><strong>${tr('适用时段')}</strong>${esc(tr(p.period||'本演示未确认'))}</span></div></div></article>`).join(''):`<div class="empty-state">${tr('此区域没有演示步行通道信息。')}</div>`;
      $('#business-list').innerHTML=shops.length?shops.map(b=>`<article class="business-card"><span class="business-kind">${esc(tr(b.kind))}</span><h3>${esc(tr(b.name))}</h3><span class="pill teal-pill">${tr('演示商铺 · 未核实')}</span><dl><dt>${tr('所在位置')}</dt><dd>${esc(tr(b.place))}</dd><dt>${tr('进店入口')}</dt><dd>${esc(tr(b.walk))}</dd><dt>${tr('替代停车')}</dt><dd>${esc(tr(b.parking))}</dd><dt>${tr('施工通行影响')}</dt><dd>${tr('围挡附近入口调整（模拟）')}</dd><dt>${tr('核实状态')}</dt><dd>${tr('本演示未确认')}</dd></dl></article>`).join(''):`<div class="empty-state">${tr('此区域没有演示商铺信息。')}</div>`;
      apply($('#pedestrian-list'));apply($('#business-list'));
    }
    function activate(i){activateTabs(tabs,panels,i);$('.tabs').dataset.active=i?'business':'pedestrian';history.replaceState(null,'',langHref(`access.html${filter.value?`?area=${encodeURIComponent(filter.value)}`:''}#${i?'business':'pedestrian'}`));}
    tabs.forEach((tab,i)=>{tab.addEventListener('click',()=>activate(i));tab.addEventListener('keydown',e=>tabKeys(e,tabs,activate));});
    filter.addEventListener('change',()=>{render();activate(tabs.findIndex(t=>t.getAttribute('aria-selected')==='true'));});
    window.MutiaraI18n?.onChange(render);render();activate(location.hash==='#business'?1:0);
  }
  function initFeedback(){
    const role=accountRole();
    if(role!=='citizen'){
      if(role==='reviewer'||role==='admin')location.replace(langHref('tracker.html?view=admin'));
      else requestSignIn();
      return;
    }
    $('#feedback-main').hidden=false;
    const form=$('#feedback-form'),station=$('#report-station'),road=$('#report-road'),photo=$('#report-photo');let photoData='',photoPending=false,photoRequest=0;
    station.innerHTML+=stations.map(s=>option(s.id,`${s.name}（${s.zh}）`)).join('')+option('other','其他 / 未列出地点');
    function updateUnlisted(){const unlisted=station.value==='other'||road.value==='other';$('#unlisted-location-field').hidden=!unlisted;$('#unlisted-location').required=unlisted;}function updateRoads(){const unlisted=station.value==='other',current=road.value;road.disabled=unlisted;road.required=!unlisted;const matching=roads.filter(r=>!station.value||r.station===station.value||station.value==='jelutong'&&r.name==='Jalan Jelutong');road.innerHTML=option('','请选择路段')+matching.map(r=>option(r.name,r.name)).join('')+option('other','其他 / 未列出道路');if(matching.some(r=>r.name===current)||current==='other')road.value=current;updateUnlisted();apply(road);}
    station.addEventListener('change',updateRoads);road.addEventListener('change',updateUnlisted);const preset=new URLSearchParams(location.search).get('station');if(stations.some(s=>s.id===preset))station.value=preset;updateRoads();
    $('#report-description').addEventListener('input',e=>$('#description-count').textContent=`${e.target.value.length} / 1000`);
    function error(name,message){const el=$(`#error-${name}`),input=$(`[name="${name}"]`,form);if(el){el.dataset.source=message;el.textContent=tr(message);}input?.setAttribute('aria-invalid',String(!!message));input?.closest('.field')?.classList.toggle('invalid',!!message);}
    function clearErrors(){['name','contact','role','station','road','unlistedLocation','landmark','incidentAt','category','urgency','description','photo'].forEach(name=>error(name,''));}
    function compressImage(file){return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onerror=reject;reader.onload=()=>{const img=new Image();img.onerror=reject;img.onload=()=>{const scale=Math.min(1,640/Math.max(img.width,img.height)),canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(img.width*scale));canvas.height=Math.max(1,Math.round(img.height*scale));canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);resolve(canvas.toDataURL('image/jpeg',.68));};img.src=reader.result;};reader.readAsDataURL(file);});}
    photo.addEventListener('change',async()=>{
      const request=++photoRequest;
      const preview=$('#photo-preview');
      photoData='';
      photoPending=false;
      preview.hidden=true;
      preview.replaceChildren();
      error('photo','');
      const file=photo.files?.[0];
      if(!file)return;
      if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>8*1024*1024){
        error('photo','请选择小于 8 MB 的 JPG、PNG 或 WebP 图片。');
        photo.value='';
        return;
      }
      photoPending=true;
      try{
        const image=await compressImage(file);
        if(request!==photoRequest)return;
        photoData=image;
        preview.innerHTML=`<img src="${image}" alt="${tr('所选现场照片缩略图')}"><span>${esc(file.name)}</span><button type="button" id="remove-photo">${tr('移除')}</button>`;
        preview.hidden=false;
        $('#remove-photo').onclick=()=>{
          photo.value='';
          photoData='';
          preview.hidden=true;
        };
      }catch{
        if(request!==photoRequest)return;
        error('photo','图片无法读取，请换一张图片。');
        photo.value='';
      }finally{
        if(request===photoRequest)photoPending=false;
      }
    });
    window.MutiaraI18n?.onChange(()=>$$('.error[data-source]',form).forEach(el=>el.textContent=tr(el.dataset.source)));
    let submitting=false;
    const dialog=$('#success-dialog');
    $('#new-feedback').onclick=()=>dialog.close();
    dialog.addEventListener('close',()=>{
      submitting=false;
      form.querySelector('[type="submit"]').disabled=false;
      form.reset();
      photoData='';
      $('#photo-preview').hidden=true;
      $('#description-count').textContent='0 / 1000';
      updateRoads();
      $('#reporter-name').focus();
    });
    form.addEventListener('submit',async e=>{e.preventDefault();if(submitting)return;if(accountRole()!=='citizen'){requestSignIn();return;}clearErrors();const data=Object.fromEntries(new FormData(form));let firstInvalid=null;const fail=(name,message)=>{error(name,message);firstInvalid ||= $(`[name="${name}"]`,form);};
      if(!data.name?.trim())fail('name','请填写姓名。');const contact=data.contact?.trim()||'';if(!contact)fail('contact','请填写邮箱或电话。');else if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact)&&!(/^\+?[0-9\s()-]{8,18}$/.test(contact)&&contact.replace(/\D/g,'').length>=8))fail('contact','请输入有效邮箱或至少 8 位数字的电话号码。');
      if(!data.role)fail('role','请选择身份。');if(!data.station)fail('station','请选择一项。');if(data.station!=='other'&&!data.road)fail('road','请选择一项。');if((data.station==='other'||data.road==='other')&&!data.unlistedLocation?.trim())fail('unlistedLocation','请填写其他地点或道路。');if(!data.landmark?.trim())fail('landmark','请填写准确位置或地标。');if(!data.incidentAt)fail('incidentAt','请选择事件日期与时间。');if(!data.category)fail('category','请选择一项。');if(!data.urgency)fail('urgency','请选择一项。');if((data.description||'').trim().length<15)fail('description','请至少填写 15 个字。');if(photoPending)fail('photo','图片正在处理，请稍候再提交。');
      if(firstInvalid){firstInvalid.focus();return;}submitting=true;const button=form.querySelector('[type="submit"]');button.disabled=true;button.setAttribute('aria-busy','true');
      const ticket={name:data.name.trim(),contact,role:data.role,station:data.station,
        road:data.road==='other'||data.station==='other'?data.unlistedLocation.trim():data.road,
        landmark:data.landmark.trim(),incidentAt:data.incidentAt,category:data.category,
        urgency:data.urgency,description:data.description.trim(),photo:photoData};
      let id;
      try{
        const result=await api('/api/tickets',{method:'POST',body:ticket});
        id=result.ticket.id;
      }catch(err){
        error('description',err.message);$('#report-description').focus();
        submitting=false;button.disabled=false;button.removeAttribute('aria-busy');return;
      }
      button.removeAttribute('aria-busy');$('#success-ticket').textContent=id;$('#copy-ticket').textContent=tr('复制工单号');$('#success-dialog').showModal();$('#go-tracker').href=langHref(`tracker.html?ticket=${encodeURIComponent(id)}`);$('#copy-ticket').onclick=async()=>{try{await navigator.clipboard.writeText(id);$('#copy-ticket').textContent=tr('已复制工单号');}catch{$('#copy-ticket').textContent=tr('无法复制，请手动选择工单号');}};
    });
  }
  function initTracker(){
    const tabs=[$('#view-public'),$('#view-admin')],panels=[$('#public-panel'),$('#admin-panel')],search=$('#ticket-id');let activeId='';
    const canReview=()=>['reviewer','admin'].includes(accountRole());
    const visibleTabs=canReview()?tabs:[tabs[0]];
    tabs[1].hidden=!canReview();
    if(!canReview())$('.view-switch').hidden=true;
    function view(i){if(i&&!canReview())i=0;activateTabs(tabs,panels,i);if(i)renderAdmin();else if(activeId)renderTicket(activeId);history.replaceState(null,'',langHref(`tracker.html${activeId?`?ticket=${encodeURIComponent(activeId)}&view=${i?'admin':'public'}`:`?view=${i?'admin':'public'}`}`));}
    visibleTabs.forEach((tab,i)=>{tab.addEventListener('click',()=>view(i));tab.addEventListener('keydown',e=>tabKeys(e,visibleTabs,view));});
    function renderTicket(id){
      const t=allTickets().find(ticket=>ticket.id.toUpperCase()===id.toUpperCase());
      if(!t){activeId='';$('#ticket-search-error').textContent=tr('未找到该工单。请核对完整编号。');$('#ticket-result').innerHTML='';return;}activeId=t.id;search.value=t.id;$('#ticket-search-error').textContent='';const events=Array.isArray(t.events)?t.events:[],current=Math.max(0,Math.min(3,Number(t.status)||0)),latest=events[current]?.reply||tr('暂无进度说明');
      $('#ticket-result').innerHTML=`<article class="ticket-result-card"><div class="ticket-result-top"><div><span class="eyebrow">${tr('案例')} ${esc(t.id)}</span><h2>${esc(tr(t.category))} · ${esc(stationName(t.station))}</h2><p>${esc(tr(t.description))}</p>${t.photo?`<div class="ticket-photo-box"><small>${tr('现场照片附件')}</small><img src="${esc(t.photo)}" alt="${tr('社区反馈现场照片')}"></div>`:''}</div><span class="pill ${current===3?'teal-pill':current===0?'status':'medium'}">${tr(progressNames[current])}</span></div><div class="ticket-summary"><span>${tr('工单号')} <strong>${esc(t.id)}</strong></span><span>${tr('路段')} <strong>${esc(t.road)}</strong></span><span>${tr('准确位置或地标')} <strong>${esc(t.landmark||tr('未记录'))}</strong></span><span>${tr('事件时间')} <strong>${esc(t.incidentAt?.replace('T',' ')||tr('未记录'))}</strong></span><span>${tr('提交时间')} <strong>${formatDateTime(t.created)}</strong></span></div>${t.department?`<p><strong>${tr('Assigned department')}</strong> · ${esc(departmentName(t.department))}</p>`:''}<p class="latest-response"><strong>${tr('最近更新')}</strong> ${esc(tr(latest))}</p><p class="next-step"><strong>${tr('下一步')}</strong> ${current===3?tr('工单已完成。'):tr(stages[current+1].title)}</p><div class="progress-summary" role="progressbar" aria-label="${tr('工单处理进度')}" aria-valuemin="1" aria-valuemax="4" aria-valuenow="${current+1}" aria-valuetext="${tr(progressNames[current])}"><div class="progress-line"><span class="progress-fill" style="width:${current/3*100}%"></span></div><div class="progress-steps">${stages.map((s,i)=>`<div class="progress-step ${i<=current?'lit':''}"><span class="circle">${i+1}</span><span>${tr(progressNames[i])}</span></div>`).join('')}</div></div><ol class="timeline">${stages.map((stage,i)=>{const event=events[i];return `<li class="${i<current?'done':i===current?'current':'future'}"><div class="timeline-marker"></div><div class="timeline-content"><h3>${i+1}. ${tr(stage.title)}</h3><time>${event?.time?formatDateTime(event.time):tr('尚未开始')} · ${tr(stage.owner)}</time><p>${event?.reply?esc(tr(event.reply)):tr('等待上一阶段完成')}</p>${event?.updates?.length?`<ul class=\"history-updates\">${event.updates.map(u=>`<li>${formatDateTime(u.time)} · ${esc(tr(u.reply))}</li>`).join('')}</ul>`:''}</div></li>`;}).join('')}</ol></article>`;apply($('#ticket-result'));
    }
    $('#ticket-search').addEventListener('submit',e=>{e.preventDefault();const id=search.value.trim().toUpperCase();if(!id){$('#ticket-search-error').textContent=tr('请输入工单号。');search.focus();return;}if(!/^LRT-\d{4}-\d+$/.test(id)){$('#ticket-search-error').textContent=tr('工单号格式应为 LRT-2026-001。');search.focus();return;}renderTicket(id);});
    $$('[data-example]').forEach(b=>b.addEventListener('click',()=>renderTicket(b.dataset.example)));
    const own=records.filter(ticket=>!ticket.isExample);
    if(user?.role==='citizen'&&own.length){
      const holder=$('#own-cases');
      holder.append(tr('My reports'));
      for(const ticket of own) {
        const btn=document.createElement('button');
        btn.type='button';btn.textContent=ticket.id;
        btn.addEventListener('click',()=>renderTicket(ticket.id));
        holder.append(btn);
      }
    }
    const departments=new Map([
      ['','Unassigned'],['engineering','Engineering team'],
      ['traffic','Traffic coordination'],['site','Site management']
    ]);
    const departmentName=id=>tr(departments.get(id)||departments.get(''));
    const urgencyRank=new Map([['紧急安全问题',0],['中度影响',1],['一般咨询',2]]);
    const adminStation=$('#admin-station');
    if(canReview())adminStation.innerHTML+=stations.map(station=>option(station.id,station.name)).join('')+
      option('other','其他地点');

    function reviewDetails(ticket){
      const photo=/^data:image\/jpeg;base64,[a-z0-9+/=]+$/i.test(ticket.photo||'')?
        `<img src="${esc(ticket.photo)}" alt="${tr('社区反馈现场照片')}" loading="lazy">`:'';
      return `<details class="review-details">
        <summary>${tr('Case details')}</summary>
        <dl>
          <dt>${tr('准确位置或地标')}</dt><dd>${esc(ticket.landmark||tr('未记录'))}</dd>
          <dt>${tr('事件时间')}</dt><dd>${esc(formatDateTime(ticket.incidentAt))}</dd>
          <dt>${tr('Reporter')}</dt><dd>${esc(ticket.name||tr('未记录'))}</dd>
          <dt>${tr('Contact')}</dt><dd>${esc(ticket.contact||tr('未记录'))}</dd>
        </dl>
        <p>${esc(tr(ticket.description))}</p>
        ${photo}
        ${ticket.assignments?.length?`<h4>${tr('Assignment history')}</h4>
          <ul>${ticket.assignments.map(entry=>`<li>${esc(formatDateTime(entry.time))} · ${esc(departmentName(entry.department))}</li>`).join('')}</ul>`:''}
      </details>`;
    }
    function renderAdmin(){
      if(!canReview()){
        $('#admin-body').replaceChildren();
        return;
      }
      const status=$('#admin-filter').value;
      const station=adminStation.value;
      const urgency=$('#admin-urgency').value;
      const tickets=allTickets().filter(ticket=>
        (!status||String(ticket.status)===status)&&
        (!station||ticket.station===station)&&(!urgency||ticket.urgency===urgency)
      ).sort((a,b)=>
        Number(a.status===3)-Number(b.status===3)||
        (urgencyRank.get(a.urgency)??3)-(urgencyRank.get(b.urgency)??3)||
        a.created.localeCompare(b.created)
      );
      const closed=tickets.filter(t=>t.status===3).length;
      $('#case-totals').textContent=[tr('Open cases')+' '+(tickets.length-closed),tr('Closed cases')+' '+closed,
        tr('Resolution rate')+' '+(tickets.length?Math.round(100*closed/tickets.length)+'%':'—')].join(' · ');
      $('#admin-count').textContent=`${tickets.length} · ${tr('Cases matching your filters')}`;
      $('#admin-body').innerHTML=tickets.length?tickets.map(t=>{
        const current=Math.max(0,Math.min(3,Number(t.status)||0));
        const locked=current===3?'disabled':'';
        const id=esc(t.id);
        return `<tr data-ticket="${id}">
          <td data-label="${tr('工单 / 地点')}"><strong>${id}</strong>${t.isExample?'<small class="sample-flag">'+tr('Public example')+'</small>':''}<span>${esc(stationName(t.station))} · ${esc(t.road)}</span>${reviewDetails(t)}</td>
          <td data-label="${tr('类别与紧急程度')}"><strong>${esc(tr(t.category))}</strong><span>${esc(tr(t.urgency))}</span></td>
          <td data-label="${tr('处理状态')}">
            <label class="sr-only" for="status-${id}">${id} ${tr('处理状态')}</label>
            <select id="status-${id}" data-status ${locked}>
              <option value="${current}" selected>${tr(progressNames[current])}</option>
              ${current<3?`<option value="${current+1}">${tr(progressNames[current+1])}</option>`:''}
            </select>
          </td>
          <td data-label="${tr('Assigned department')}">
            <label class="sr-only" for="department-${id}">${id} ${tr('Assigned department')}</label>
            <select id="department-${id}" data-department ${locked}>
              ${[...departments].map(([key,label])=>`<option value="${key}" ${key===(t.department||'')?'selected':''}>${esc(tr(label))}</option>`).join('')}
            </select>
          </td>
          <td data-label="${tr('Progress update')}">
            <label class="sr-only" for="reply-${id}">${id} ${tr('Progress update')}</label>
            <input id="reply-${id}" data-reply maxlength="300" placeholder="${tr('填写有意义的进度更新')}" ${locked}>
            <small class="row-error" role="alert"></small>
          </td>
          <td data-label="${tr('操作')}"><button class="button teal" type="button" data-save ${locked}>${tr('保存更新')}</button></td>
        </tr>`;
      }).join(''):`<tr><td colspan="6">${tr('当前筛选下没有工单。')}</td></tr>`;
    }
    [adminStation,$('#admin-filter'),$('#admin-urgency')].forEach(filter=>
      filter.addEventListener('change',renderAdmin)
    );
    let savedCaseId='';
    const showSavedMessage=()=>{
      $('#admin-message').textContent=savedCaseId?`${savedCaseId} · ${tr('Case changes saved.')}`:'';
    };
    $('#admin-body').addEventListener('click',async event=>{
      const button=event.target.closest('[data-save]');
      if(!button||!canReview())return;
      const row=button.closest('tr');
      const ticket=allTickets().find(item=>item.id===row.dataset.ticket);
      if(!ticket)return;
      const current=Number(ticket.status);
      const next=Number($('[data-status]',row).value);
      const department=$('[data-department]',row).value;
      const input=$('[data-reply]',row);
      const reply=input.value.trim();
      const error=$('.row-error',row);
      const assignmentChanged=department!==(ticket.department||'');
      if(current===3){
        error.textContent=tr('已完成案例不可更改。');
        return;
      }
      if(next!==current&&next!==current+1){
        error.textContent=tr('只能前进一个阶段。');
        return;
      }
      if(!departments.has(department))return;
      if((reply||next!==current||!assignmentChanged)&&reply.length<10){
        error.textContent=tr('请填写至少 10 个字符的具体更新。');
        input.focus();
        return;
      }
      button.disabled=true;
      try{
        const result=await api('/api/tickets/'+encodeURIComponent(ticket.id),{
          method:'PATCH',body:{status:next,department,reply,version:ticket.version}
        });
        Object.assign(ticket,result.ticket);
        savedCaseId=ticket.id;
        showSavedMessage();
        renderAdmin();
      }catch(err){
        error.textContent=tr(err.message);
        button.disabled=false;
      }
    });
    const param=new URLSearchParams(location.search);renderTicket(param.get('ticket')||own[0]?.id||'LRT-2026-002');view(param.get('view')==='admin'?1:0);
    window.MutiaraI18n?.onChange(()=>{if(activeId)renderTicket(activeId);if(!panels[1].hidden){renderAdmin();showSavedMessage();}});
  }
  const pages={index:initHome,schedule:initSchedule,access:initAccess,feedback:initFeedback,tracker:initTracker,login:initAccount};
  pages[page]?.();
})().catch(window.MCC.showError);
