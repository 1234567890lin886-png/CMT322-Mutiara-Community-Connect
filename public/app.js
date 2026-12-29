import {createMap,venueMap,stationMap} from './geo-map.js';
import {routeBetween} from './network.js';
import {drawDiagram} from './diagram.js';
/* Mutiara Community Connect (Enhanced v2.2) · public portal, smart commute planner, and role-specific case views. */
(async () => {
  'use strict';
  const {api, ready, stationLabel} = window.MCC;
  const {user, stations, roads, notices, pedestrian, businesses} = await ready;
  const roadNames = [...new Set(roads.map(r => r.name))];
  const page = document.body.dataset.page;
  const records = page === 'tracker' ? (await api('/api/tickets')).tickets : [];
  const allTickets = () => records;
  const accountRole = () => user?.role;
  const stages = [
    {title:'已提交', owner:'工单记录'},
    {title:'项目组核实', owner:'项目组'},
    {title:'机构协调', owner:'机构协调部门'},
    {title:'已完成', owner:'工单记录'}
  ];
  const progressNames = ['已提交','项目组核实','机构协调','已完成'];
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const tr = value => window.MutiaraI18n?.translate(value) || value;
  const langHref = href => window.MutiaraI18n?.withLanguage(href) || href;
  const apply = root => window.MutiaraI18n?.apply(root);
  const myt = new Date(Date.now() + 8 * 3600000).toISOString();
  const reference = {date:myt.slice(0,10), time:myt.slice(11,16), zone:'Asia/Kuala_Lumpur'};
  const localStamp = (date, time) => `${date}T${time}`;
  const addDays = (date, days) => { const d = new Date(`${date}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + days); return d.toISOString().slice(0,10); };
  const formatDateTime = value => {
    if (!value) return tr('未记录');
    const date = new Date(value);
    if (Number.isNaN(date.getTime()) || !/[zZ]|[+-]\d\d:\d\d$/.test(value)) return value.replace('T',' ');
    return new Intl.DateTimeFormat(window.MutiaraI18n?.locale() || 'en-GB', {timeZone:reference.zone, year:'numeric', month:'2-digit', day:'2-digit', hour:'2-digit', minute:'2-digit', hour12:false}).format(date);
  };
  const stationName = id => {
    const s = stations.find(x => x.id === id);
    return s ? stationLabel(s) : id === 'other' ? tr('其他地点') : id || tr('未记录');
  };
  const option = (value, label) => `<option value="${esc(value)}">${esc(tr(label))}</option>`;
  const noticeStart = n => n.start.slice(0,10), noticeEnd = n => n.end.slice(0,10);
  function noticeWindows(n) {
    const startDate = noticeStart(n), endDate = noticeEnd(n), startTime = n.start.slice(11,16), endTime = n.end.slice(11,16), overnight = endTime <= startTime;
    const windows = [];
    for (let date = startDate; date <= endDate; date = addDays(date, 1)) {
      const finish = overnight ? addDays(date, 1) : date;
      if (localStamp(finish, endTime) > n.end) break;
      windows.push({start:localStamp(date, startTime), end:localStamp(finish, endTime)});
    }
    return windows;
  }
  function noticeStatus(n, stamp) {
    const windows = noticeWindows(n);
    if (windows.some(w => w.start <= stamp && stamp < w.end)) return '进行中';
    return windows.some(w => stamp < w.start) ? '即将开始' : '已结束';
  }
  function affectsDate(n, date) { return noticeWindows(n).some(w => w.start.slice(0,10) <= date && date <= w.end.slice(0,10)); }
  function timeRange(n) { return `${n.start.slice(11,16)}–${n.end.slice(11,16)}${n.end.slice(11,16) <= n.start.slice(11,16) ? ` ${tr('次日')}` : ''}`; }
  function requestSignIn() {
    const next = location.pathname.split('/').pop() + location.search + location.hash;
    location.replace(langHref('login.html?next=' + encodeURIComponent(next)));
  }

  function initAccount() {
    const params = new URLSearchParams(location.search);
    const registering = params.get('mode') === 'register';
    const target = params.get('next') || '';
    const next = /^(feedback|tracker|events|manage)\.html(?:[?#]|$)/.test(target) ? target : '';
    const form = $('#account-form');
    const password = form.elements.password;
    const submit = $('#account-submit');
    const message = $('#account-error');
    let error = params.has('expired') ? 'Session expired. Please sign in again.' : '';
    const showError = value => { error = value; message.textContent = tr(value); };
    showError(error);
    window.MutiaraI18n?.onChange(() => showError(error));

    if (registering) {
      $('#account-title').textContent = 'Citizen registration';
      $('#account-hint').textContent = 'Create an account to submit feedback and track your cases. Use at least 8 characters for your password.';
      submit.textContent = 'Register';
      password.autocomplete = 'new-password';
      password.minLength = 8;
    } else {
      $('#account-hint').textContent = 'Sign in with a citizen or staff account.';
    }
    const switchLink = $('#account-switch');
    switchLink.textContent = registering ? 'Back to sign in' : 'Create a citizen account';
    const switchParams = new URLSearchParams({mode: registering ? 'login' : 'register'});
    if (next) switchParams.set('next', next);
    switchLink.href = langHref('login.html?' + switchParams);
    apply(document.querySelector('.account-page'));

    form.addEventListener('submit', async event => {
      event.preventDefault();
      if (submit.disabled) return;
      showError('');
      submit.disabled = true;
      submit.textContent = tr(registering ? 'Creating account…' : 'Signing in…');
      const email = form.elements.email.value.trim().toLowerCase();
      const secret = password.value;
      try {
        const {user} = await api(registering ? '/api/register' : '/api/login', {method:'POST', body:{email, password:secret}});
        const fallback = {admin:'manage.html', reviewer:'tracker.html?view=admin', citizen:'portal.html'};
        const destination = next.startsWith('feedback') && user.role !== 'citizen' ? fallback[user.role] : next || fallback[user.role];
        location.replace(langHref(destination));
      } catch (err) {
        showError(err.message);
        submit.textContent = tr(registering ? 'Register' : 'Sign in');
        submit.disabled = false;
      }
    });
    // Do not allow a native form submission while the session is loading.
    form.hidden = switchLink.hidden = submit.disabled = false;
  }

  function initCommutePlanner(geo) {
    const form = $('#commute-form');
    const fromSel = $('#commute-from');
    const toSel = $('#commute-to');
    const winSel = $('#commute-window');
    const out = $('#commute-result');
    if (!form || !fromSel || !toSel || !out) return;

    const fillSelects = () => {
      const prevFrom = fromSel.value || 'komtar';
      const prevTo = toSel.value || 'usm';
      const opts = stations.map(s => option(s.id, stationLabel(s))).join('');
      fromSel.innerHTML = opts;
      toSel.innerHTML = opts;
      fromSel.value = stations.some(s => s.id === prevFrom) ? prevFrom : stations[0]?.id || '';
      toSel.value = stations.some(s => s.id === prevTo) ? prevTo : stations[stations.length - 1]?.id || '';
    };

    const assess = () => {
      const ids = routeBetween(fromSel.value,toSel.value);
      if (!ids.length) return;
      const corridor = ids.map(id => stations.find(s => s.id === id));
      const transfer = ids.includes('komtar') && ids.includes('bagan-luar');
      const hints = [transfer && tr('在五条路站（S19）换乘。'),
        corridor.some(s => s.provisional) && tr('行程包含预留站址，仅供施工影响查询。')].filter(Boolean);
      const stopIds = new Set(corridor.map(s => s.id));
      const stamp = winSel.value;

      const hits = notices.filter(n => {
        if (!stopIds.has(n.station)) return false;
        if (stamp === 'all') return true;
        return noticeStatus(n, stamp) === '进行中';
      });
      const walkHits = pedestrian.filter(p => stopIds.has(p.station));
      const shopHits = businesses.filter(b => stopIds.has(b.station));
      const hasHigh = hits.some(n => n.level === 'high');
      const hasMed = hits.some(n => n.level === 'medium' || n.level === 'low');
      const riskClass = hasHigh ? 'level-high' : hasMed ? 'level-medium' : 'level-clear';
      const headline = hasHigh
        ? tr('沿线有高优先级通告，请查看详情。')
        : hasMed
          ? tr('沿线有施工通告，请查看详情。')
          : tr('当前筛选条件下没有匹配的通告。');

      const chips = corridor.map(s => {
        const stHits = hits.filter(n => n.station === s.id);
        const cls = stHits.some(n => n.level === 'high') ? 'hit-high' : stHits.length ? 'hit-medium' : '';
        return `<span data-stop="${esc(s.code)}" class="commute-chip ${cls}">${esc(stationName(s.id))}${stHits.length ? ` · ${stHits.length}` : ''}</span>`;
      }).join('');

      const cards = hits.length
        ? hits.map(n => `
            <article class="commute-card">
              <span class="pill ${esc(n.level)}">${esc(tr(n.levelText))}</span>
              <h3>${esc(tr(n.title))}</h3>
              <p>${esc(stationName(n.station))} · ${esc(n.road)} (${esc(timeRange(n))})</p>
              <p><strong>${tr('模拟替代通行')}:</strong> ${esc(tr(n.route?.[0] || ''))}</p>
              <a class="text-link" href="${langHref('schedule.html?place=' + encodeURIComponent(n.station) + '&notice=' + encodeURIComponent(n.id))}">${tr('查看详情')} ↗</a>
            </article>`).join('')
        : `<article class="commute-card">
            <span class="pill teal-pill">${tr('暂无通告')}</span>
            <h3>${esc(stationName(corridor[0].id))} → ${esc(stationName(corridor[corridor.length - 1].id))}</h3>
            <p>${tr('仅供课程演示，实际路况请查阅官方通告。')}</p>
            <a class="text-link" href="${langHref('access.html?area=' + encodeURIComponent(toSel.value))}">${tr('查看步行路线')} ↗</a>
          </article>`;

      out.innerHTML = `
        <div class="commute-banner ${riskClass}">
          <div><strong>${esc(headline)}</strong> (${corridor.length} ${tr('沿线站点')} · ${hits.length} ${tr('施工通告数量')} · ${walkHits.length} ${tr('步行通道')} · ${shopHits.length} ${tr('本地商家信息')})</div>
          <a class="text-link" href="${langHref('events.html')}">${tr('社区说明会')} ↗</a>
        </div>
        ${hints.length ? `<p class="plan-hints">${esc(hints.join(" "))}</p>` : ""}
        <div class="commute-stops">${chips}</div>
        <button type="button" class="button subtle" id="trip-map">${tr('在地图上查看此路线')} ↗</button>
        <div class="commute-cards">${cards}</div>`;
      $('#trip-map').onclick = () => geo.showTrip(corridor);
      apply(out);
    };

    fillSelects();
    assess();
    form.addEventListener('submit', e => { e.preventDefault(); assess(); });
    [fromSel, toSel, winSel].forEach(el => el.addEventListener('change', assess));
    window.MutiaraI18n?.onChange(() => { fillSelects(); assess(); });
  }

  // The marker represents the nearest station. Use the public event record
  // for the actual room/address, so a URL cannot supply misleading venue text.
  async function showVenue(briefing, station, selectStation) {
    const {events} = await api('/api/events');
    const event = events.find(e => e.id === briefing && e.station === station);
    const pin = $$('[data-map-station]').find(p => p.dataset.mapStation === station);
    if (!event || !pin) return;
    const panel = $('#briefing-venue');
    const render = () => {
      const labels = {
        en:['Briefing venue','Nearby station','Briefings'],
        zh:['说明会场地','附近车站','返回说明会'],
        ms:['Tempat taklimat','Stesen berdekatan','Taklimat']
      }[window.MutiaraI18n.getLanguage()];
      panel.innerHTML = `<div>
        <span class="eyebrow">${labels[0]}</span>
        <h2>${esc(window.briefingText(event.title))}</h2>
        <p>${esc(window.briefingText(event.location))}</p>
        <a href="#line-map" class="text-link">${labels[1]} · ${esc(stationName(station))}</a>
        <a class="button subtle" href="${esc(langHref('events.html'))}">${labels[2]}</a>
      </div>
      <div class="venue-preview"><svg class="venue-map" aria-hidden="true"></svg>
        <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap · OpenFreeMap · OpenMapTiles</a>
      </div>`;
      venueMap($('.venue-map',panel),stations.find(s=>s.id===station).code);
      $('a[href="#line-map"]',panel).onclick = () => selectStation(station);
    };
    render();
    panel.hidden = false;
    window.MutiaraI18n.onChange(render);
  }

  function initHome() {
    drawDiagram($('.map-pins'),stations);
    const geo = createMap(stations,id=>{
      cancelMapTransition();
      select(id);
      $('#map-selection-status').textContent = stationName(id);
    },scrollToStation);
    $('#places-list').innerHTML = [...stations.map(s => option(s.code+' · '+s.name,stationLabel(s))), ...roadNames.map(name => option(name,name))].join('');
    $('#hero-search').addEventListener('submit', e => {
      e.preventDefault();
      const q = $('#search-place').value.trim();
      const match = stations.find(s => [s.code,s.name,s.zh,s.code+' · '+s.name,stationLabel(s),s.id]
        .some(v => v.toLowerCase() === q.toLowerCase())) ||
        stations.find(s => s.zh.includes(q) || s.name.toLowerCase().includes(q.toLowerCase()));
      if (q && match) {
        geo.locate(match);
        $('#line-map').scrollIntoView({block:'center'});
      } else if (q) location.href = langHref(`schedule.html?q=${encodeURIComponent(q)}`);
    });
    const line = $('#station-line'), detail = $('#station-detail');
    const filter = $('#station-filter'), toggle = $('#station-toggle');
    const mobile = matchMedia('(max-width: 760px)');
    const currentTab = () => $('[aria-selected=true]',line);
    const isChinese = () => window.MutiaraI18n.getLanguage() === 'zh';
    const primary = s => esc(isChinese() ? s.zh : s.name);
    const icon = path => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>`;
    const arrow = icon('M4 12h16m-7-7 7 7-7 7');
    const stationType = s => s.provisional ? '预留站' : s.id === 'macallum' ? '换乘站' : '';
    line.innerHTML = stations.map(s => `
      ${s.code==='S30' ? '<div class="branch-label" role="presentation">跨海支线 · 由 S19 分出</div>' : ''}
      <button class="station-button" type="button" role="tab" id="station-tab-${esc(s.id)}"
        data-station="${esc(s.id)}" aria-selected="false" tabindex="-1" aria-controls="station-detail">
        <span class="node">${esc(s.code)}</span>
        <span class="stop-name" translate="no"><span lang="zh-CN">${esc(s.zh)}</span><span>${esc(s.name)}</span></span>
        ${stationType(s) ? `<span class="stop-type">${tr(stationType(s))}</span>` : ''}
        <span class="stop-alert" title="${tr('模拟通告生效中')}"><span class="sr-only">${tr('模拟通告生效中')}</span></span>
      </button>`).join('');
    const tabs = $$('.station-button',line);
    const normalize = str => str.toLowerCase().replace(/[\s.-]/g,'');
    const searchTerms = stations.map(s => [s.code,s.zh,s.name,s.id,s.area].map(normalize));

    function reveal(tab, center=false) {
      if (!tab || !line.clientHeight || tab.hidden) return;
      const top = tab.offsetTop, bottom = top + tab.offsetHeight;
      if (center || bottom <= line.scrollTop || top >= line.scrollTop + line.clientHeight) {
        line.scrollTop = top - (line.clientHeight - tab.offsetHeight)/2;
      } else if (top < line.scrollTop) line.scrollTop = top;
      else if (bottom > line.scrollTop + line.clientHeight) line.scrollTop = bottom - line.clientHeight;
    }
    const up = $('#station-up'), down = $('#station-down');
    function updatePaging() {
      up.disabled = line.scrollTop <= 1;
      down.disabled = line.scrollTop + line.clientHeight >= line.scrollHeight - 1;
    }
    for (const [button,step] of [[up,-1],[down,1]]) {
      button.onclick = () => line.scrollBy({
        top:step * Math.max(60,line.clientHeight - 60),
        behavior:matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'
      });
    }
    line.addEventListener('scroll',updatePaging);
    function filterStations() {
      const q = normalize(filter.value);
      line.classList.toggle('filtered', !!q);
      const matches = tabs.filter((tab,i) => {
        tab.hidden = !searchTerms[i].some(term => term.includes(q));
        return !tab.hidden;
      });
      const active = currentTab();
      const entry = active && !active.hidden ? active : matches[0];
      for (const tab of tabs) tab.tabIndex = tab===entry ? 0 : -1;
      $('#station-count').textContent = q ? matches.length+' / '+tabs.length : tabs.length;
      $('#station-empty').hidden = !!matches.length;
      if (q) line.scrollTop = 0;
      else reveal(active,true);
      updatePaging();
    }
    function expand(open) {
      toggle.setAttribute('aria-expanded',String(open));
      if (open) reveal(currentTab(),true);
    }
    filterStations();
    new ResizeObserver(() => {
      if (!filter.value) reveal(currentTab());
      updatePaging();
    }).observe(line);
    toggle.onclick = () => expand(toggle.getAttribute('aria-expanded')!=='true');
    filter.addEventListener('focus',()=>expand(true));
    filter.addEventListener('click',()=>expand(true));
    filter.oninput = () => { expand(true); filterStations(); };
    $('#station-empty button').onclick = () => {
      filter.value = '';
      filterStations();
      filter.focus();
    };
    filter.onkeydown = e => {
      if (e.isComposing) return;
      const matches = tabs.filter(tab => !tab.hidden);
      if (e.key==='Enter' && filter.value.trim() && matches.length) {
        e.preventDefault();
        pickTab(matches[0]);
      } else if (['ArrowDown','ArrowUp'].includes(e.key) && matches.length) {
        e.preventDefault();
        expand(true);
        const tab = e.key==='ArrowDown' ? matches[0] : matches.at(-1);
        reveal(tab);
        tab.focus({preventScroll:true});
      } else if (e.key==='Escape' && !filter.value) {
        expand(false);
        if (mobile.matches) toggle.focus();
      }
    };

    let rendered, lastNotice;
    function select(id,scroll=true) {
      const s = stations.find(x => x.id === id);
      if (!s) return;
      if (scroll) {
        if (filter.value) {
          filter.value = '';
          filterStations();
        }
        expand(false);
        for (const tab of tabs) {
          const selected = tab.dataset.station === id;
          tab.setAttribute('aria-selected', String(selected));
          tab.tabIndex = selected ? 0 : -1;
        }
        $$('[data-map-station]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mapStation === id)));
        reveal(currentTab());
        geo.select(s);
      }
      const related = [...notices].reverse().filter(n => n.station === id);
      const simTime = Number($('#sim-range')?.value ?? 1380);
      const stamp = '2026-11-02T'+String(Math.floor(simTime/60)).padStart(2,'0')+':'+String(simTime%60).padStart(2,'0');
      const impact = related.find(n => noticeStatus(n, stamp) === '进行中') || related[0];
      const status = impact && noticeStatus(impact,stamp);
      // Keep the preview, keyboard focus and live region stable during playback.
      const state = id+'|'+window.MutiaraI18n.getLanguage();
      const empty = !impact && !pedestrian.some(item=>item.station===id) && !businesses.some(item=>item.station===id);
      const noticeText = impact ? `<strong>${tr(status)}</strong> · ${esc(tr(impact.title))}`
        : tr(empty ? '本站暂无模拟施工或通行更新' : '此地点没有模拟通告');
      const noticeKey = impact?.id+'|'+status;
      if (rendered===state) {
        const fact = $('.stop-fact[data-active]',detail);
        if (lastNotice!==noticeKey) {
          lastNotice=noticeKey;
          fact.dataset.active=String(status==='进行中');
          $('span',fact).innerHTML=noticeText;
          renderStationAccess(id,impact);
        }
        return;
      }
      rendered = state;
      lastNotice = noticeKey;
      const adjacent = stations.filter(a=>a.parent===id || s.parent===a.id);
      const links = adjacent.map(a => `<button type="button" class="nearby" data-go="${esc(a.id)}" data-back="${s.parent===a.id}">
        ${arrow}<span translate="no"><b>${esc(a.code)}</b> ${primary(a)}</span></button>`);
      const key = encodeURIComponent(id);
      detail.setAttribute('aria-labelledby', 'station-tab-'+id);
      detail.innerHTML = `
        <div class="stop-map">
          <svg class="venue-map" preserveAspectRatio="xMidYMid slice" aria-hidden="true"></svg>
          <span class="stop-marker" aria-hidden="true">${esc(s.code)}</span>
          <button type="button" data-locate>${icon('M3 10V4h6m6 0h6v6m0 4v6h-6m-6 0H3v-6M9 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0')}${tr('在地图上定位')}</button>
          <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap · OpenFreeMap · OpenMapTiles</a>
        </div>
        <div class="stop-info">
          <div class="stop-title">
            <h3 translate="no"><span class="stop-code">${esc(s.code)}</span> ${primary(s)}</h3>
            <span class="stop-type">${tr(stationType(s)||'规划站')}</span>
          </div>
          <p class="stop-place" translate="no">${isChinese() ? esc(s.name)+' · ' : ''}${esc(s.area)}</p>
          <div class="stop-fact">${icon('M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0ZM9 10a3 3 0 1 0 6 0 3 3 0 0 0-6 0')}
            <span><span>${tr('示例道路或工区')}</span> <strong translate="no">${esc(s.road)}</strong></span>
          </div>
          <div class="stop-fact" data-active="${status==='进行中'}">${icon('M3 17h18l-2-3v-4a7 7 0 0 0-14 0v4ZM10 21h4')}
            <span>${noticeText}</span>
          </div>
          <h4>${tr('相邻站点')}</h4>
          <div class="stop-neighbors">${links.join('')}</div>
        </div>
        <nav class="stop-actions">
          <a href="${langHref('schedule.html?place='+key)}">${tr('站点通告')} ↗</a>
          <a href="${langHref('access.html?area='+key)}">${tr('步行通道')} ↗</a>
          <a href="${langHref('access.html?area='+key+'#business')}">${tr('商铺通行')} ↗</a>
          <a href="${langHref('feedback.html?station='+key)}">${tr('问题反馈')} ↗</a>
        </nav>`;
      stationMap($('.venue-map',detail),s.code);
      apply(detail);
      renderStationAccess(id, impact);
    }
    function focusStation() {
      (mobile.matches ? toggle : currentTab()).focus({preventScroll:true});
    }
    function pickTab(tab) {
      cancelMapTransition();
      select(tab.dataset.station);
      focusStation();
    }
    detail.addEventListener('click',e=>{
      const next = e.target.closest('[data-go]')?.dataset.go;
      if (next) {
        select(next);
        focusStation();
      } else if (e.target.closest('[data-locate]')) {
        geo.locate(stations.find(s=>s.id===currentTab().dataset.station));
        $('#line-map').scrollIntoView({block:'center'});
        $('#geo-view').focus({preventScroll:true});
      }
    });
    let pinScrollTimer, scrollFrame, originalScrollBehavior;
    function cancelMapTransition() {
      clearTimeout(pinScrollTimer);
      if (scrollFrame !== undefined) cancelAnimationFrame(scrollFrame);
      scrollFrame = undefined;
      if (originalScrollBehavior !== undefined) {
        document.documentElement.style.scrollBehavior = originalScrollBehavior;
        originalScrollBehavior = undefined;
      }
    }
    function showStationArrival() {
      reveal(currentTab(),true);
      detail.classList.remove('map-arrival');
      void detail.offsetWidth;
      detail.classList.add('map-arrival');
      focusStation();
    }
    function scrollToStation() {
      cancelMapTransition();
      const section = $('#stations');
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        section.scrollIntoView({behavior:'auto'});
        showStationArrival();
        return;
      }
      const margin = parseFloat(getComputedStyle(section).scrollMarginTop) || 0;
      const startY = window.scrollY;
      const targetY = Math.max(0, section.getBoundingClientRect().top + startY - margin);
      const distance = targetY - startY;
      const started = performance.now(), duration = 1100;
      originalScrollBehavior = document.documentElement.style.scrollBehavior;
      document.documentElement.style.scrollBehavior = 'auto';
      function frame(now) {
        const progress = Math.min((now - started) / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 4);
        window.scrollTo(0, startY + distance * eased);
        if (progress < 1) scrollFrame = requestAnimationFrame(frame);
        else {
          scrollFrame = undefined;
          document.documentElement.style.scrollBehavior = originalScrollBehavior;
          originalScrollBehavior = undefined;
          showStationArrival();
        }
      }
      scrollFrame = requestAnimationFrame(frame);
    }
    line.addEventListener('click', e => {
      const tab = e.target.closest('[data-station]');
      if (tab) pickTab(tab);
    });
    line.addEventListener('keydown', e => {
      if (e.key==='Escape') {
        filter.focus();
        return;
      }
      if (!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(e.key)) return;
      e.preventDefault();
      cancelMapTransition();
      const buttons = tabs.filter(tab=>!tab.hidden), i = buttons.indexOf(document.activeElement);
      const step = ['ArrowDown','ArrowRight'].includes(e.key) ? 1 : -1;
      const next = e.key === 'Home' ? 0 : e.key === 'End' ? buttons.length - 1 : (i + step + buttons.length) % buttons.length;
      const tab = buttons[next];
      if (!filter.value && !mobile.matches) select(tab.dataset.station);
      reveal(tab);
      tab.focus({preventScroll:true});
    });
    window.addEventListener('wheel', cancelMapTransition, {passive:true});
    window.addEventListener('touchstart', cancelMapTransition, {passive:true});
    $('.map-pins').addEventListener('click', e => {
      const pin = e.target.closest('[data-map-station]');
      if (!pin) return;
      cancelMapTransition();
      select(pin.dataset.mapStation);
      $('#map-selection-status').textContent = `${tr('已选择')} ${stationName(pin.dataset.mapStation)}`;
      pinScrollTimer = setTimeout(() => scrollToStation(), 650);
    });
    window.MutiaraI18n?.onChange(() => {
      const tab = currentTab();
      select(tab.dataset.station,false);
      geo.select(stations.find(s=>s.id===tab.dataset.station));
      requestAnimationFrame(() => { reveal(tab); updatePaging(); });
    });
    const params = new URLSearchParams(location.search);
    const initialStation = params.get('station');
    if (params.has('briefing')) {
      showVenue(params.get('briefing'),initialStation,id=>geo.locate(stations.find(s=>s.id===id))).catch(window.MCC.showError);
    }
    select(stations.some(station => station.id === initialStation) ? initialStation : 'usm');
    const metrics = [stations.length, notices.length, pedestrian.length, businesses.length];
    $$('[data-counter]').forEach((el, i) => { el.dataset.counter = metrics[i]; el.textContent = String(metrics[i]).padStart(2, '0'); });
    initCommutePlanner(geo);
    document.addEventListener('simulationchange',()=>{
      select(currentTab().dataset.station,false);
    });
    $('#sim-range')?.dispatchEvent(new Event('input'));
  }

  function renderStationAccess(id, notice) {
    const section = $('#station-access');
    const walk = pedestrian.find(item => item.station === id);
    const shop = businesses.find(item => item.station === id);
    const area = encodeURIComponent(id);
    const cards = [
      {type:'Road construction', title:notice?.road, description:notice?.detail, extra:notice ? timeRange(notice) : '',
        link:'View construction notice', href:`schedule.html?place=${encodeURIComponent(notice?.station || id)}${notice ? `&notice=${encodeURIComponent(notice.id)}` : ''}`},
      {type:'Pedestrian access', title:walk?.title, description:walk?.description, link:'View walking routes', href:`access.html?area=${area}`},
      {type:'Shop access', title:shop?.name, description:shop?.walk, extra:shop ? `${tr('替代停车')} · ${tr(shop.parking)}` : '', link:'View shop access', href:`access.html?area=${area}#business`}
    ];
    $('#access-station-name').textContent = stationName(id);
    const updates = cards.filter(card => card.title);
    const grid = $('#station-access-cards');
    section.hidden = updates.length===0;
    grid.innerHTML = updates.map(card => `<article class="station-access-card">
      <span class="eyebrow">${tr(card.type)}</span>
      <h3>${esc(tr(card.title))}</h3>
      ${card.description ? `<p>${esc(tr(card.description))}</p>` : ''}
      ${card.extra ? `<p class="station-access-extra">${esc(card.extra)}</p>` : ''}
      <a class="text-link" href="${langHref(card.href)}">${tr(card.link)} <span aria-hidden="true">↗</span></a>
    </article>`).join('');
    apply(section);
  }

  function initSchedule() {
    const params = new URLSearchParams(location.search), place = $('#filter-place'), type = $('#filter-type'), period = $('#filter-period'), date = $('#filter-date'), time = $('#filter-time'), search = $('#filter-search');
    place.innerHTML += stations.map(s => option(s.id, stationLabel(s))).join('') + roadNames.map(name => option(`road:${name}`, name)).join('');
    place.value = params.get('place') || '';
    type.value = params.get('type') || '';
    period.value = params.get('period') || '';
    date.value = params.get('date') || (period.value === 'today' ? reference.date : '');
    time.value = params.get('time') || reference.time;
    search.value = params.get('q') || '';
    function sync() {
      if (period.value === 'today' && !date.value) date.value = reference.date;
      if (!time.value) time.value = reference.time;
      for (const [key, value] of [['place',place.value],['type',type.value],['period',period.value],['date',date.value],['time',time.value],['q',search.value.trim()]]) {
        if (value && !(key === 'time' && value === reference.time)) params.set(key, value);
        else params.delete(key);
      }
      params.delete('notice');
      history.replaceState(null, '', `${location.pathname}${params.size ? `?${params}` : ''}`);
      render();
    }
    function render() {
      const query = search.value.trim().toLocaleLowerCase(), stamp = localStamp(date.value || reference.date, time.value || reference.time);
      $('#simulation-reference').textContent = `${date.value || reference.date} ${time.value || reference.time} MYT`;
      $('#date-scope').textContent = date.value ? `${tr('仅显示所选日期的通告')}: ${date.value}` : tr('显示全部模拟日期');
      const filtered = [...notices].reverse().filter(n => {
        const station = stations.find(item => item.id === n.station);
        const searchable = [n.title, n.detail, n.road, station?.code, station?.name, station?.zh, station?.area]
          .flatMap(value => value ? [value, tr(value)] : []).join(' ').toLocaleLowerCase();
        return (!date.value || affectsDate(n, date.value))
          && (!query || searchable.includes(query))
          && (!place.value || n.station === place.value || place.value === `road:${n.road}`)
          && (!type.value || n.type === type.value)
          && (!period.value
            || period.value === 'day' && n.period === 'day'
            || period.value === 'night' && n.period === 'night'
            || period.value === 'today' && affectsDate(n, date.value || reference.date)
            || period.value === 'upcoming' && noticeStatus(n, stamp) === '即将开始');
      });
      $('#notice-count').textContent = `${tr('施工通告数量')} · ${filtered.length}`;
      $('#notice-list').innerHTML = filtered.length ? filtered.map(n => `<article class="notice-card" id="${esc(n.id)}"><div><div class="notice-top"><span class="pill ${esc(n.level)}">${esc(tr(n.levelText))}</span><span class="pill status">${esc(tr(noticeStatus(n, stamp)))}</span><span class="eyebrow">${esc(tr(n.type))}</span></div><h2>${esc(tr(n.title))}</h2><p>${esc(tr(n.detail))}</p><div class="notice-facts"><span>${tr('区域')} <strong>${esc(stationName(n.station))}</strong></span><span>${tr('受影响道路')} <strong>${esc(n.road)}</strong></span><span>${tr('日期')} <strong>${esc(n.start.slice(0,10))} ${tr('至')} ${esc(n.end.slice(0,10))}</strong></span><span>${tr('每日限制时间')} <strong>${esc(timeRange(n))}</strong></span><span>${tr('可能受影响人群')} <strong>${esc(tr(n.people))}</strong></span><span>${tr('模拟替代通行')} <strong>${n.route.map(step => esc(tr(step))).join('<br>')}</strong></span><span>${tr('资料更新')} <strong>${n.updatedAt ? esc(formatDateTime(n.updatedAt)) : tr('示例数据，更新时间未提供')}</strong></span></div></div></article>`).join('') : `<div class="empty-state"><strong>${tr('没有匹配的通告')}</strong><p>${date.value ? `${tr('所选日期没有通告，请调整日期或清除筛选。')} (${esc(date.value)})` : tr('请更换地点、时段或搜索词。')}</p><button type="button" class="button subtle" id="reset-empty">${tr('清除筛选')}</button></div>`;
      apply($('#notice-list'));
      $('#reset-empty')?.addEventListener('click', () => $('#notice-filters').reset());
      if (params.has('notice')) { const card = document.getElementById(params.get('notice')); if (card) card.scrollIntoView({block:'center'}); params.delete('notice'); }
    }
    [place, type, period, date, time].forEach(el => el.addEventListener('change', sync));
    search.addEventListener('input', sync);
    $('#notice-filters').addEventListener('reset', () => setTimeout(() => { date.value = ''; time.value = reference.time; search.value = ''; sync(); }, 0));
    window.MutiaraI18n?.onChange(render);
    render();
  }

  function activateTabs(tabs, panels, index) {
    tabs.forEach((tab, i) => {
      const on = i === index;
      tab.setAttribute('aria-selected', String(on));
      tab.tabIndex = on ? 0 : -1;
      panels[i].hidden = !on;
    });
  }
  function tabKeys(e, tabs, activate) {
    if (!['ArrowLeft','ArrowRight','Home','End'].includes(e.key)) return;
    e.preventDefault();
    const i = tabs.indexOf(document.activeElement);
    const next = e.key === 'Home' ? 0 : e.key === 'End' ? tabs.length - 1 : (i + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
    tabs[next].focus();
    activate(next);
  }

  function initAccess() {
    const filter = $('#access-area'), tabs = [$('#tab-pedestrian'), $('#tab-business')], panels = [$('#panel-pedestrian'), $('#panel-business')];
    filter.innerHTML += stations.map(s => option(s.id, stationLabel(s))).join('');
    filter.value = new URLSearchParams(location.search).get('area') || '';
    function render() {
      const selected = filter.value, walk = pedestrian.filter(p => !selected || p.station === selected), shops = businesses.filter(b => !selected || b.station === selected);
      $('#pedestrian-list').innerHTML = walk.length ? walk.map((p, i) => `<article class="access-item"><div class="access-number">${String(i+1).padStart(2,'0')}</div><div><span class="eyebrow">${esc(tr(p.place))}</span><h3>${esc(tr(p.title))}</h3><p>${esc(tr(p.description))}</p><div class="access-meta"><span><strong>${tr('原受影响通道')}</strong>${esc(tr(p.original || '本演示未确认'))}</span><span><strong>${tr('替代路线')}</strong>${esc(tr(p.alternative || '本演示未确认'))}</span><span><strong>${tr('步行距离')}</strong>${esc(tr(p.distance || '本演示未确认'))}</span><span><strong>${tr('无障碍 / 无台阶')}</strong>${esc(tr(p.accessible))}</span><span><strong>${tr('照明')}</strong>${esc(tr(p.lighting))}</span><span><strong>${tr('现场引导员')}</strong>${esc(p.marshal.replaceAll('、', ', '))}</span><span><strong>${tr('适用时段')}</strong>${esc(tr(p.period || '本演示未确认'))}</span></div></div></article>`).join('') : `<div class="empty-state">${tr('此区域没有演示步行通道信息。')}</div>`;
      $('#business-list').innerHTML = shops.length ? shops.map(b => `<article class="business-card"><span class="business-kind">${esc(tr(b.kind))}</span><h3>${esc(tr(b.name))}</h3><span class="pill teal-pill">${tr('演示商铺 · 未核实')}</span><dl><dt>${tr('所在位置')}</dt><dd>${esc(tr(b.place))}</dd><dt>${tr('进店入口')}</dt><dd>${esc(tr(b.walk))}</dd><dt>${tr('替代停车')}</dt><dd>${esc(tr(b.parking))}</dd><dt>${tr('施工通行影响')}</dt><dd>${tr('围挡附近入口调整（模拟）')}</dd><dt>${tr('核实状态')}</dt><dd>${tr('本演示未确认')}</dd></dl></article>`).join('') : `<div class="empty-state">${tr('此区域没有演示商铺信息。')}</div>`;
      apply($('#pedestrian-list'));
      apply($('#business-list'));
    }
    function activate(i) {
      activateTabs(tabs, panels, i);
      $('.tabs').dataset.active = i ? 'business' : 'pedestrian';
      history.replaceState(null, '', langHref(`access.html${filter.value ? `?area=${encodeURIComponent(filter.value)}` : ''}#${i ? 'business' : 'pedestrian'}`));
    }
    tabs.forEach((tab, i) => { tab.addEventListener('click', () => activate(i)); tab.addEventListener('keydown', e => tabKeys(e, tabs, activate)); });
    filter.addEventListener('change', () => { render(); activate(tabs.findIndex(t => t.getAttribute('aria-selected') === 'true')); });
    window.MutiaraI18n?.onChange(render);
    render();
    activate(location.hash === '#business' ? 1 : 0);
  }

  function initFeedback() {
    const role = accountRole();
    if (role !== 'citizen') {
      if (role === 'reviewer' || role === 'admin') location.replace(langHref('tracker.html?view=admin'));
      else requestSignIn();
      return;
    }
    $('#feedback-main').hidden = false;
    const form = $('#feedback-form'), station = $('#report-station'), road = $('#report-road'), photo = $('#report-photo');
    let photoData = '', photoPending = false, photoRequest = 0;
    station.innerHTML += stations.map(s => option(s.id, stationLabel(s))).join('') + option('other', '其他 / 未列出地点');
    function updateUnlisted() { const unlisted = station.value === 'other' || road.value === 'other'; $('#unlisted-location-field').hidden = !unlisted; $('#unlisted-location').required = unlisted; }
    function updateRoads() {
      const unlisted = station.value === 'other', current = road.value;
      road.disabled = unlisted; road.required = !unlisted;
      const matching = roads.filter(r => !station.value || r.station === station.value);
      road.innerHTML = option('', '请选择路段') + [...new Set(matching.map(r=>r.name))].map(name=>option(name,name)).join('') + option('other', '其他 / 未列出道路');
      if (matching.some(r => r.name === current) || current === 'other') road.value = current;
      updateUnlisted();
      apply(road);
    }
    station.addEventListener('change', updateRoads);
    road.addEventListener('change', updateUnlisted);
    const preset = new URLSearchParams(location.search).get('station');
    if (stations.some(s => s.id === preset)) station.value = preset;
    updateRoads();
    $('#report-description').addEventListener('input', e => $('#description-count').textContent = `${e.target.value.length} / 1000`);
    function error(name, message) {
      const el = $(`#error-${name}`), input = $(`[name="${name}"]`, form);
      if (el) { el.dataset.source = message; el.textContent = tr(message); }
      input?.setAttribute('aria-invalid', String(!!message));
      input?.closest('.field')?.classList.toggle('invalid', !!message);
    }
    function clearErrors() { ['name','contact','role','station','road','unlistedLocation','landmark','incidentAt','category','urgency','description','photo'].forEach(name => error(name, '')); }
    function compressImage(file) {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = reject;
        reader.onload = () => {
          const img = new Image();
          img.onerror = reject;
          img.onload = () => {
            const scale = Math.min(1, 640 / Math.max(img.width, img.height)), canvas = document.createElement('canvas');
            canvas.width = Math.max(1, Math.round(img.width * scale));
            canvas.height = Math.max(1, Math.round(img.height * scale));
            canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
            resolve(canvas.toDataURL('image/jpeg', .68));
          };
          img.src = reader.result;
        };
        reader.readAsDataURL(file);
      });
    }
    photo.addEventListener('change', async () => {
      const request = ++photoRequest, preview = $('#photo-preview');
      photoData = ''; photoPending = false; preview.hidden = true; preview.replaceChildren(); error('photo', '');
      const file = photo.files?.[0];
      if (!file) return;
      if (!['image/jpeg','image/png','image/webp'].includes(file.type) || file.size > 8 * 1024 * 1024) {
        error('photo', '请选择小于 8 MB 的 JPG、PNG 或 WebP 图片。'); photo.value = ''; return;
      }
      photoPending = true;
      try {
        const image = await compressImage(file);
        if (request !== photoRequest) return;
        photoData = image;
        preview.innerHTML = `<img src="${image}" alt="${tr('所选现场照片缩略图')}"><span>${esc(file.name)}</span><button type="button" id="remove-photo">${tr('移除')}</button>`;
        preview.hidden = false;
        $('#remove-photo').onclick = () => { photo.value = ''; photoData = ''; preview.hidden = true; };
      } catch {
        if (request !== photoRequest) return;
        error('photo', '图片无法读取，请换一张图片。'); photo.value = '';
      } finally { if (request === photoRequest) photoPending = false; }
    });
    window.MutiaraI18n?.onChange(() => $$('.error[data-source]', form).forEach(el => el.textContent = tr(el.dataset.source)));
    let submitting = false;
    const dialog = $('#success-dialog');
    $('#new-feedback').onclick = () => dialog.close();
    dialog.addEventListener('close', () => {
      submitting = false; form.querySelector('[type="submit"]').disabled = false; form.reset(); photoData = '';
      $('#photo-preview').hidden = true; $('#description-count').textContent = '0 / 1000'; updateRoads(); $('#reporter-name').focus();
    });
    form.addEventListener('submit', async e => {
      e.preventDefault();
      if (submitting) return;
      if (accountRole() !== 'citizen') { requestSignIn(); return; }
      clearErrors();
      const data = Object.fromEntries(new FormData(form));
      let firstInvalid = null;
      const fail = (name, message) => { error(name, message); firstInvalid ||= $(`[name="${name}"]`, form); };
      if (!data.name?.trim()) fail('name', '请填写姓名。');
      const contact = data.contact?.trim() || '';
      if (!contact) fail('contact', '请填写邮箱或电话。');
      else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact) && !(/^\+?[0-9\s()-]{8,18}$/.test(contact) && contact.replace(/\D/g, '').length >= 8)) fail('contact', '请输入有效邮箱或至少 8 位数字的电话号码。');
      if (!data.role) fail('role', '请选择身份。');
      if (!data.station) fail('station', '请选择一项。');
      if (data.station !== 'other' && !data.road) fail('road', '请选择一项。');
      if ((data.station === 'other' || data.road === 'other') && !data.unlistedLocation?.trim()) fail('unlistedLocation', '请填写其他地点或道路。');
      if (!data.landmark?.trim()) fail('landmark', '请填写准确位置或地标。');
      if (!data.incidentAt) fail('incidentAt', '请选择事件日期与时间。');
      if (!data.category) fail('category', '请选择一项。');
      if (!data.urgency) fail('urgency', '请选择一项。');
      if ((data.description || '').trim().length < 15) fail('description', '请至少填写 15 个字。');
      if (photoPending) fail('photo', '图片正在处理，请稍候再提交。');
      if (firstInvalid) { firstInvalid.focus(); return; }
      submitting = true;
      const button = form.querySelector('[type="submit"]');
      button.disabled = true; button.setAttribute('aria-busy', 'true');
      const ticket = {
        name:data.name.trim(), contact, role:data.role, station:data.station,
        road:data.road === 'other' || data.station === 'other' ? data.unlistedLocation.trim() : data.road,
        landmark:data.landmark.trim(), incidentAt:data.incidentAt, category:data.category,
        urgency:data.urgency, description:data.description.trim(), photo:photoData
      };
      let id;
      try {
        const result = await api('/api/tickets', {method:'POST', body:ticket});
        id = result.ticket.id;
      } catch (err) {
        error('description', err.message); $('#report-description').focus();
        submitting = false; button.disabled = false; button.removeAttribute('aria-busy'); return;
      }
      button.removeAttribute('aria-busy');
      $('#success-ticket').textContent = id;
      $('#copy-ticket').textContent = tr('复制工单号');
      $('#success-dialog').showModal();
      window.MCCFX?.celebrate();
      $('#go-tracker').href = langHref(`tracker.html?ticket=${encodeURIComponent(id)}`);
      $('#copy-ticket').onclick = async () => {
        try { await navigator.clipboard.writeText(id); $('#copy-ticket').textContent = tr('已复制工单号'); }
        catch { $('#copy-ticket').textContent = tr('无法复制，请手动选择工单号'); }
      };
    });
  }

  function initTracker() {
    const tabs = [$('#view-public'), $('#view-admin')], panels = [$('#public-panel'), $('#admin-panel')], search = $('#ticket-id');
    let activeId = '';
    const canReview = () => ['reviewer','admin'].includes(accountRole());
    const visibleTabs = canReview() ? tabs : [tabs[0]];
    tabs[1].hidden = !canReview();
    if (!canReview()) $('.view-switch').hidden = true;
    function view(i) {
      if (i && !canReview()) i = 0;
      activateTabs(tabs, panels, i);
      if (i) renderAdmin();
      else if (activeId) renderTicket(activeId);
      history.replaceState(null, '', langHref(`tracker.html${activeId ? `?ticket=${encodeURIComponent(activeId)}&view=${i ? 'admin' : 'public'}` : `?view=${i ? 'admin' : 'public'}`}`));
    }
    visibleTabs.forEach((tab, i) => { tab.addEventListener('click', () => view(i)); tab.addEventListener('keydown', e => tabKeys(e, visibleTabs, view)); });
    function renderTicket(id) {
      const t = allTickets().find(ticket => ticket.id.toUpperCase() === id.toUpperCase());
      if (!t) { activeId = ''; $('#ticket-search-error').textContent = tr('未找到该工单。请核对完整编号。'); $('#ticket-result').innerHTML = ''; return; }
      activeId = t.id; search.value = t.id; $('#ticket-search-error').textContent = '';
      const events = Array.isArray(t.events) ? t.events : [], current = Math.max(0, Math.min(3, Number(t.status) || 0)), latest = events[current]?.reply || tr('暂无进度说明');
      const safePhoto = /^data:image\/jpeg;base64,[a-z0-9+/=]+$/i.test(t.photo || '')
        ? `<div class="ticket-photo-box"><small>${tr('现场照片附件')}</small><img src="${esc(t.photo)}" alt="${tr('社区反馈现场照片')}"></div>` : '';
      $('#ticket-result').innerHTML = `<article class="ticket-result-card"><div class="ticket-result-top"><div><span class="eyebrow">${tr('案例')} ${esc(t.id)}</span><h2>${esc(tr(t.category))} · ${esc(stationName(t.station))}</h2><p>${esc(tr(t.description))}</p>${safePhoto}</div><span class="pill ${current===3?'teal-pill':current===0?'status':'medium'}">${tr(progressNames[current])}</span></div><div class="ticket-summary"><span>${tr('工单号')} <strong>${esc(t.id)}</strong></span><span>${tr('路段')} <strong>${esc(t.road)}</strong></span><span>${tr('准确位置或地标')} <strong>${esc(t.landmark || tr('未记录'))}</strong></span><span>${tr('事件时间')} <strong>${esc(t.incidentAt?.replace('T',' ') || tr('未记录'))}</strong></span><span>${tr('提交时间')} <strong>${formatDateTime(t.created)}</strong></span></div>${t.department ? `<p><strong>${tr('Assigned department')}</strong> · ${esc(departmentName(t.department))}</p>` : ''}<p class="latest-response"><strong>${tr('最近更新')}</strong> ${esc(tr(latest))}</p><p class="next-step"><strong>${tr('下一步')}</strong> ${current===3 ? tr('工单已完成。') : tr(stages[current+1].title)}</p><div class="progress-summary" role="progressbar" aria-label="${tr('工单处理进度')}" aria-valuemin="1" aria-valuemax="4" aria-valuenow="${current+1}" aria-valuetext="${tr(progressNames[current])}"><div class="progress-line"><span class="progress-fill" style="width:${current/3*100}%"></span></div><div class="progress-steps">${stages.map((s,i)=>`<div class="progress-step ${i<=current?'lit':''}"><span class="circle">${i+1}</span><span>${tr(progressNames[i])}</span></div>`).join('')}</div></div><ol class="timeline">${stages.map((stage,i)=>{const event=events[i];return `<li class="${i<current?'done':i===current?'current':'future'}"><div class="timeline-marker"></div><div class="timeline-content"><h3>${i+1}. ${tr(stage.title)}</h3><time>${event?.time?formatDateTime(event.time):tr('尚未开始')} · ${tr(stage.owner)}</time><p>${event?.reply?esc(tr(event.reply)):tr('等待上一阶段完成')}</p>${event?.updates?.length?`<ul class="history-updates">${event.updates.map(u=>`<li>${formatDateTime(u.time)} · ${esc(tr(u.reply))}</li>`).join('')}</ul>`:''}</div></li>`;}).join('')}</ol></article>`;
      apply($('#ticket-result'));
    }
    $('#ticket-search').addEventListener('submit', e => {
      e.preventDefault();
      const id = search.value.trim().toUpperCase();
      if (!id) { $('#ticket-search-error').textContent = tr('请输入工单号。'); search.focus(); return; }
      if (!/^LRT-\d{4}-\d+$/.test(id)) { $('#ticket-search-error').textContent = tr('工单号格式应为 LRT-2026-001。'); search.focus(); return; }
      renderTicket(id);
    });
    $$('[data-example]').forEach(b => b.addEventListener('click', () => renderTicket(b.dataset.example)));
    const own = records.filter(ticket => !ticket.isExample);
    if (user?.role === 'citizen' && own.length) {
      const holder = $('#own-cases');
      holder.append(tr('My reports'));
      for (const ticket of own) {
        const btn = document.createElement('button');
        btn.type = 'button'; btn.textContent = ticket.id;
        btn.addEventListener('click', () => renderTicket(ticket.id));
        holder.append(btn);
      }
    }
    const departments = new Map([['','Unassigned'],['engineering','Engineering team'],['traffic','Traffic coordination'],['site','Site management']]);
    const departmentName = id => tr(departments.get(id) || departments.get(''));
    const urgencyRank = new Map([['紧急安全问题',0],['中度影响',1],['一般咨询',2]]);
    const adminStation = $('#admin-station');
    if (canReview()) adminStation.innerHTML += stations.map(station => option(station.id, stationLabel(station))).join('') + option('other', '其他地点');

    function renderCaseAnalytics(filtered) {
      const box = $('#case-analytics');
      if (!box) return;
      if (!canReview()) { box.hidden = true; return; }
      box.hidden = false;
      const total = filtered.length;
      const closed = filtered.filter(t => t.status === 3).length;
      const open = total - closed;
      const urgent = filtered.filter(t => t.urgency === '紧急安全问题').length;
      const pct = total ? Math.round((closed * 100) / total) : 0;
      const circ = 2 * Math.PI * 38;
      const dash = ((pct / 100) * circ).toFixed(1);

      const catCounts = new Map();
      for (const t of filtered) catCounts.set(t.category, (catCounts.get(t.category) || 0) + 1);
      const maxCat = Math.max(1, ...catCounts.values());
      const catBars = [...catCounts.entries()].sort((a, b) => b[1] - a[1]).map(([cat, count]) => `
        <div class="bar-row">
          <span>${esc(tr(cat))}</span>
          <div class="bar-track"><div class="bar-fill" style="width:${Math.round((count / maxCat) * 100)}%"></div></div>
          <b>${count}</b>
        </div>`).join('');

      box.innerHTML = `
        <div class="analytics-head">
          <h2>${tr('工单处理实时分析')}</h2>
          <span class="pill teal-pill">${total} ${tr('匹配的工单')}</span>
        </div>
        <div class="analytics-kpis">
          <div class="kpi-tile"><small>${tr('待处理')}</small><strong>${open}</strong><span>${tr('正在跟进')}</span></div>
          <div class="kpi-tile"><small>${tr('已结案')}</small><strong>${closed}</strong><span>${tr('已完成')}</span></div>
          <div class="kpi-tile"><small>${tr('结案率')}</small><strong>${total ? pct + '%' : '—'}</strong><span>${closed}/${total}</span></div>
          <div class="kpi-tile"><small>${tr('紧急安全问题')}</small><strong>${urgent}</strong><span>${tr('高优先级')}</span></div>
        </div>
        <div class="analytics-charts">
          <div class="chart-card">
            <h3>${tr('按问题类别分布')}</h3>
            ${catBars || `<p>${tr('当前筛选下没有工单。')}</p>`}
          </div>
          <div class="chart-card">
            <h3>${tr('结案率')}</h3>
            <div class="donut-wrap">
              <svg class="donut-svg" viewBox="0 0 100 100" role="img" aria-label="${pct}% resolved">
                <circle cx="50" cy="50" r="38" fill="none" stroke="rgba(148,163,184,0.22)" stroke-width="11"/>
                <circle cx="50" cy="50" r="38" fill="none" stroke="#00A896" stroke-width="11"
                  stroke-linecap="round" stroke-dasharray="${dash} ${circ.toFixed(1)}" transform="rotate(-90 50 50)"/>
                <text x="50" y="54" text-anchor="middle" font-size="18" font-weight="800" fill="currentColor">${pct}%</text>
              </svg>
              <div class="donut-legend">
                <div><strong>${closed}</strong> ${tr('已结案')}</div>
                <div><strong>${open}</strong> ${tr('待处理')}</div>
                <div><strong>${urgent}</strong> ${tr('紧急安全问题')}</div>
              </div>
            </div>
          </div>
        </div>`;
    }

    function reviewDetails(ticket) {
      const photo = /^data:image\/jpeg;base64,[a-z0-9+/=]+$/i.test(ticket.photo || '')
        ? `<img src="${esc(ticket.photo)}" alt="${tr('社区反馈现场照片')}" loading="lazy">` : '';
      return `<details class="review-details">
        <summary>${tr('Case details')}</summary>
        <dl>
          <dt>${tr('准确位置或地标')}</dt><dd>${esc(ticket.landmark || tr('未记录'))}</dd>
          <dt>${tr('事件时间')}</dt><dd>${esc(formatDateTime(ticket.incidentAt))}</dd>
          <dt>${tr('Reporter')}</dt><dd>${esc(ticket.name || tr('未记录'))}</dd>
          <dt>${tr('Contact')}</dt><dd>${esc(ticket.contact || tr('未记录'))}</dd>
        </dl>
        <p>${esc(tr(ticket.description))}</p>
        ${photo}
        ${ticket.assignments?.length ? `<h4>${tr('Assignment history')}</h4><ul>${ticket.assignments.map(entry => `<li>${esc(formatDateTime(entry.time))} · ${esc(departmentName(entry.department))}</li>`).join('')}</ul>` : ''}
      </details>`;
    }

    function renderAdmin() {
      if (!canReview()) { $('#admin-body').replaceChildren(); return; }
      const status = $('#admin-filter').value, station = adminStation.value, urgency = $('#admin-urgency').value;
      const tickets = allTickets().filter(ticket =>
        (!status || String(ticket.status) === status) && (!station || ticket.station === station) && (!urgency || ticket.urgency === urgency)
      ).sort((a, b) =>
        Number(a.status === 3) - Number(b.status === 3) ||
        (urgencyRank.get(a.urgency) ?? 3) - (urgencyRank.get(b.urgency) ?? 3) ||
        a.created.localeCompare(b.created)
      );
      const closed = tickets.filter(t => t.status === 3).length;
      $('#case-totals').textContent = [tr('Open cases') + ' ' + (tickets.length - closed), tr('Closed cases') + ' ' + closed,
        tr('Resolution rate') + ' ' + (tickets.length ? Math.round(100 * closed / tickets.length) + '%' : '—')].join(' · ');
      renderCaseAnalytics(tickets);
      $('#admin-count').textContent = `${tickets.length} · ${tr('Cases matching your filters')}`;
      $('#admin-body').innerHTML = tickets.length ? tickets.map(t => {
        const current = Math.max(0, Math.min(3, Number(t.status) || 0)), locked = current === 3 ? 'disabled' : '', id = esc(t.id);
        return `<tr data-ticket="${id}">
          <td data-label="${tr('工单 / 地点')}"><strong>${id}</strong>${t.isExample ? '<small class="sample-flag">' + tr('Public example') + '</small>' : ''}<span>${esc(stationName(t.station))} · ${esc(t.road)}</span>${reviewDetails(t)}</td>
          <td data-label="${tr('类别与紧急程度')}"><strong>${esc(tr(t.category))}</strong><span>${esc(tr(t.urgency))}</span></td>
          <td data-label="${tr('处理状态')}">
            <label class="sr-only" for="status-${id}">${id} ${tr('处理状态')}</label>
            <select id="status-${id}" data-status ${locked}>
              <option value="${current}" selected>${tr(progressNames[current])}</option>
              ${current < 3 ? `<option value="${current + 1}">${tr(progressNames[current + 1])}</option>` : ''}
            </select>
          </td>
          <td data-label="${tr('Assigned department')}">
            <label class="sr-only" for="department-${id}">${id} ${tr('Assigned department')}</label>
            <select id="department-${id}" data-department ${locked}>
              ${[...departments].map(([key, label]) => `<option value="${key}" ${key === (t.department || '') ? 'selected' : ''}>${esc(tr(label))}</option>`).join('')}
            </select>
          </td>
          <td data-label="${tr('Progress update')}">
            <label class="sr-only" for="reply-${id}">${id} ${tr('Progress update')}</label>
            <input id="reply-${id}" data-reply maxlength="300" placeholder="${tr('填写有意义的进度更新')}" ${locked}>
            <small class="row-error" role="alert"></small>
          </td>
          <td data-label="${tr('操作')}"><button class="button teal" type="button" data-save ${locked}>${tr('保存更新')}</button></td>
        </tr>`;
      }).join('') : `<tr><td colspan="6">${tr('当前筛选下没有工单。')}</td></tr>`;
    }
    [adminStation, $('#admin-filter'), $('#admin-urgency')].forEach(filter => filter.addEventListener('change', renderAdmin));
    let savedCaseId = '';
    const showSavedMessage = () => { $('#admin-message').textContent = savedCaseId ? `${savedCaseId} · ${tr('Case changes saved.')}` : ''; };
    $('#admin-body').addEventListener('click', async event => {
      const button = event.target.closest('[data-save]');
      if (!button || !canReview()) return;
      const row = button.closest('tr'), ticket = allTickets().find(item => item.id === row.dataset.ticket);
      if (!ticket) return;
      const current = Number(ticket.status), next = Number($('[data-status]', row).value), department = $('[data-department]', row).value;
      const input = $('[data-reply]', row), reply = input.value.trim(), error = $('.row-error', row), assignmentChanged = department !== (ticket.department || '');
      if (current === 3) { error.textContent = tr('已完成案例不可更改。'); return; }
      if (next !== current && next !== current + 1) { error.textContent = tr('只能前进一个阶段。'); return; }
      if (!departments.has(department)) return;
      if ((reply || next !== current || !assignmentChanged) && reply.length < 10) { error.textContent = tr('请填写至少 10 个字符的具体更新。'); input.focus(); return; }
      button.disabled = true;
      try {
        const result = await api('/api/tickets/' + encodeURIComponent(ticket.id), {method:'PATCH', body:{status:next, department, reply, version:ticket.version}});
        Object.assign(ticket, result.ticket);
        savedCaseId = ticket.id;
        showSavedMessage();
        renderAdmin();
      } catch (err) {
        error.textContent = tr(err.message);
        button.disabled = false;
      }
    });
    const param = new URLSearchParams(location.search);
    renderTicket(param.get('ticket') || own[0]?.id || 'LRT-2026-002');
    view(param.get('view') === 'admin' ? 1 : 0);
    window.MutiaraI18n?.onChange(() => { if (activeId) renderTicket(activeId); if (!panels[1].hidden) { renderAdmin(); showSavedMessage(); } });
  }
  const pages = {index:initHome, portal:initHome, schedule:initSchedule, access:initAccess, feedback:initFeedback, tracker:initTracker, login:initAccount};
  pages[page]?.();
})().catch(window.MCC.showError);
