// Spatial OS navigation, live Penang MYT telemetry clock, RBAC session countdown pill, and same-origin JSON client.
(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const {translate:tr, withLanguage:href, apply} = window.MutiaraI18n;
  let csrf = '', user = null, expiry, idle = 900, expiresAt = 0, clockTick;

  // Default to Midnight Spatial OS theme unless user explicitly chose Pearl Daylight
  function initTheme() {
    let theme = 'dark';
    try {
      const saved = localStorage.getItem('mcc-theme');
      if (saved === 'light' || saved === 'dark') theme = saved;
    } catch {}
    document.documentElement.dataset.theme = theme;
  }
  initTheme();

  // Keep the shared animation exclusive to the two waterfront screens.
  if (['intro','portal'].includes(document.body.dataset.page)) {
    window.addEventListener('pageswap', event => {
      if (!event.viewTransition) return;
      const destination = event.activation?.entry.url;
      const next = document.body.dataset.page === 'intro' ? 'portal.html' : 'index.html';
      if (!destination || new URL(destination).pathname !== new URL(next, location.href).pathname) {
        event.viewTransition.skipTransition();
      }
    });
  }

  function formatCountdown(seconds) {
    const s = Math.max(0, Math.floor(seconds));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return String(m).padStart(2, '0') + ':' + String(r).padStart(2, '0');
  }

  function formatPenangClock() {
    return new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Kuala_Lumpur',
      hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
    }).format(new Date()) + ' MYT';
  }

  function updateSessionPill() {
    const pill = $('#mcc-session-pill');
    if (pill && user) {
      const left = Math.max(0, Math.round((expiresAt - Date.now()) / 1000));
      const timer = pill.querySelector('.session-time');
      if (timer) timer.textContent = formatCountdown(left);
      pill.classList.toggle('expiring', left <= 120);
    }
    const mytEl = $('#mcc-live-clock');
    if (mytEl) mytEl.textContent = formatPenangClock();
  }

  function refreshSessionClock() {
    clearTimeout(expiry);
    clearInterval(clockTick);
    if (user) {
      expiresAt = Date.now() + idle * 1000;
      expiry = setTimeout(() => location.replace(href('login.html?expired=1')), idle * 1000);
    }
    updateSessionPill();
    clockTick = setInterval(updateSessionPill, 1000);
  }

  function localStart() {
    if ($('#local-start')) return;
    const params = new URLSearchParams(location.search);
    const page = document.body.dataset.page;
    const target = new URL('http://127.0.0.1:3229/');
    // Never pass through arbitrary URL parameters or details typed into the form.
    const allowed = ['login','portal','events','access','schedule','tracker','feedback','manage'];
    if (allowed.includes(page)) target.pathname = page + '.html';
    const registering = page === 'login' && params.get('mode') === 'register';
    if (registering) target.searchParams.set('mode','register');
    const next = params.get('next');
    if (page === 'login' && ['events.html','feedback.html','tracker.html','manage.html'].includes(next)) {
      target.searchParams.set('next',next);
    }
    target.searchParams.set('lang',window.MutiaraI18n.getLanguage());
    const dialog = document.createElement('dialog');
    dialog.id = 'local-start';
    dialog.setAttribute('aria-labelledby','local-start-title');
    dialog.innerHTML = `<strong>Mutiara Community Connect</strong>
      <h2 id="local-start-title">Open the local site</h2>
      <p>Opening an HTML file directly cannot connect to sign-in, registration or saved data.</p>
      <p>If the server is not running, open START.command on Mac or START.cmd on Windows in the project folder and leave the terminal open.</p>
      <a class="button teal" rel="noreferrer"></a>
      <small>http://127.0.0.1:3229</small>`;
    const link = dialog.querySelector('a');
    link.href = target.href;
    link.textContent = page !== 'login' ? 'Open local website' : registering ? 'Open local registration' : 'Open local sign-in';
    document.body.append(dialog);
    apply(dialog);
    dialog.addEventListener('cancel',event=>event.preventDefault());
    dialog.showModal();
  }

  function showError(error) {
    if (location.protocol === 'file:') return localStart();
    if (document.body.dataset.page === 'login' && $('#account-form').hidden) {
      const hint = $('#account-hint');
      hint.textContent = tr('Cannot connect to the account service. Check that the server is running and try again.');
      if (!$('#account-retry')) {
        const retry = document.createElement('button');
        retry.id = 'account-retry';
        retry.className = 'button teal';
        retry.textContent = tr('Reconnect');
        retry.onclick = () => location.reload();
        hint.after(retry);
      }
      return;
    }
    const notice = $('#system-message') || document.createElement('div');
    notice.id = 'system-message';
    notice.setAttribute('role', 'alert');
    notice.textContent = tr(error.message || 'Unable to load this page. Please reload.');
    $('.site-header').after(notice);
  }

  async function api(path, {method = 'GET', body} = {}) {
    if (!path.startsWith('/api/')) throw new Error('Unexpected API address.');
    const opts = {method, credentials: 'same-origin', cache: 'no-store', headers: {Accept: 'application/json'}};
    if (method !== 'GET') {
      opts.headers['X-CSRF-Token'] = csrf;
      opts.headers['Content-Type'] = 'application/json';
      opts.body = JSON.stringify(body || {});
    }
    const reply = await fetch(path, opts);
    const result = await reply.json().catch(() => ({error: 'Server unavailable. Please retry.'}));
    if (!reply.ok) {
      if (reply.status === 401 && user && !path.startsWith('/api/login')) {
        location.replace(href('login.html?expired=1'));
      }
      const error = new Error(result.error || 'Request failed.');
      error.status = reply.status;
      throw error;
    }
    if (result.csrf) csrf = result.csrf;
    if (path !== '/api/events?watch=1') refreshSessionClock();
    return result;
  }

  function setupThemeToggle(tools) {
    const waterfront = $('.lux-hero, .intro-scene');
    const themeBtn = $('.theme-toggle') || document.createElement('button');
    themeBtn.type = 'button';
    themeBtn.className = 'theme-toggle';
    const syncThemeBtn = () => {
      const dark = document.documentElement.dataset.theme === 'dark';
      if (waterfront) {
        $('meta[name="theme-color"]').content = getComputedStyle(waterfront).getPropertyValue('--bay-sky').trim();
      } else themeBtn.textContent = dark ? '☀' : '☾';
      themeBtn.setAttribute('aria-pressed', String(dark));
      themeBtn.setAttribute('aria-label', tr(dark ? '切换浅色模式' : '切换深色模式'));
      themeBtn.title = tr(dark ? 'Switch to light theme' : 'Switch to dark theme');
    };
    syncThemeBtn();
    function switchTheme() {
      const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
      document.documentElement.dataset.theme = next;
      try { localStorage.setItem('mcc-theme', next); } catch {}
      syncThemeBtn();
    }
    themeBtn.addEventListener('click', () => {
      if (waterfront && document.startViewTransition && matchMedia('(prefers-reduced-motion: no-preference)').matches) {
        document.startViewTransition(switchTheme);
      } else switchTheme();
    });
    window.MutiaraI18n?.onChange(syncThemeBtn);
    if (!themeBtn.isConnected) tools.append(themeBtn);
  }

  function navigation() {
    const menu = $('.menu-toggle'), nav = $('.main-nav'), link = $('[data-account-link]');
    const page = document.body.dataset.page;
    const tools = document.createElement('div');
    tools.className = 'mcc-nav-tools';

    if (user) {
      const staff = user.role !== 'citizen';
      if (staff) {
        $('[data-nav=feedback]')?.remove();
        $('[data-nav=tracker]').href = href('tracker.html?view=admin');
        $('[data-nav=tracker]').textContent = 'Review cases';
      }
      if (user.role === 'admin') $('[data-nav=manage]').hidden = false;
      link.textContent = 'Sign out';
      link.title = user.email + ' · ' + user.role;
      link.href = href('portal.html');
      link.addEventListener('click', async event => {
        event.preventDefault();
        try {
          await api('/api/logout', {method: 'POST'});
          location.replace(href('portal.html'));
        } catch (error) { showError(error); }
      });

      const pill = document.createElement('span');
      pill.id = 'mcc-session-pill';
      pill.className = 'session-pill';
      pill.dataset.role = user.role;
      pill.title = `${user.email} · Session auto-expires after inactivity`;
      const roleSpan = document.createElement('span');
      roleSpan.className = 'role-tag';
      roleSpan.textContent = user.role;
      const timeSpan = document.createElement('span');
      timeSpan.className = 'session-time';
      timeSpan.textContent = formatCountdown(idle);
      pill.append(roleSpan, timeSpan);
      tools.append(pill);
    }

    setupThemeToggle(tools);
    nav.append(tools);

    $('[data-nav="' + page + '"]')?.setAttribute('aria-current', 'page');
    const toggle = open => {
      nav.classList.toggle('open', open);
      menu.setAttribute('aria-expanded', String(open));
      menu.setAttribute('aria-label', tr(open ? '关闭导航' : '打开导航'));
      menu.textContent = open ? '×' : '☰';
    };
    menu.addEventListener('click', () => toggle(!nav.classList.contains('open')));
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && nav.classList.contains('open')) { toggle(false); menu.focus(); }
    });
    document.addEventListener('click', e => {
      if (nav.classList.contains('open') && !e.target.closest('.nav-wrap')) toggle(false);
    });
    window.addEventListener('pageshow', e => { if (e.persisted) location.reload(); });
    apply(nav);
    updateSessionPill();
  }

  function traffic(notices, stations) {
    const strip = $('#alert-strip');
    if (!strip) return;
    const latest = notices.slice().sort((a, b) => (b.updatedAt || b.start).localeCompare(a.updatedAt || a.start))[0];
    const link = $('.alert-scroll a');
    const label = $('.alert-scroll>span');
    if (latest && link && label) {
      const station = stations.find(s => s.id === latest.station);
      label.replaceChildren(document.createTextNode((station ? stationLabel(station) : '') + ' · ' + latest.road + ' · ' + latest.start.slice(0, 10) + ' '), link);
      link.href = href('schedule.html?notice=' + encodeURIComponent(latest.id));
    } else strip.hidden = true;
    const key = 'mcc-dismiss-' + latest?.id + '-' + latest?.start;
    try { if (localStorage.getItem(key) === '1') strip.hidden = true; } catch {}
    $('#close-alert')?.addEventListener('click', () => {
      strip.hidden = true;
      try { localStorage.setItem(key, '1'); } catch {}
    });
  }

  function stationLabel(s) {
    return tr(s.code + ' · ' + s.name + (s.provisional ? ' (Provisional)' : ''));
  }
  // The intro only needs presentation controls. Keep it independent of the account service.
  if (document.body.dataset.page === 'intro') {
    setupThemeToggle($('.nav-wrap'));
    return;
  }

  const bootstrap = location.protocol === 'file:'
    ? Promise.reject(new Error('Open the local site'))
    : api('/api/bootstrap');
  const ready = bootstrap.then(data => {
    window.MutiaraI18n.registerStations(data.stations);
    user = data.user;
    idle = data.idleSeconds;
    refreshSessionClock();
    navigation();
    traffic(data.notices, data.stations);
    return data;
  });
  ready.catch(showError);
  window.MCC = {api, ready, showError, stationLabel};
})();
