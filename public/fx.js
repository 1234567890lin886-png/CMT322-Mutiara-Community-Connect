/* ============================================================================
   Mutiara Community Connect — Refined Quiet-Luxury Interactive Engine (v3.1)
   Zero external dependencies · 100% CSP compliant ('self')
   2. Sleek Inline 24-Hour Time Scrubber synced live to Map Pins & Station Rail
   4. Gentle Pointer Sheen on Cards & 3D Foil Tilt on Boarding-Pass E-Pass
   5. Global Minimal Command Palette (Ctrl+K / ⌘K) + Subtle Chime & Confetti
   ============================================================================ */
(() => {
  'use strict';

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const tr = v => window.MutiaraI18n?.translate(v) || v;
  const langHref = href => window.MutiaraI18n?.withLanguage(href) || href;

  function playChime(type = 'success') {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      const ctx = new AC();
      const now = ctx.currentTime;
      const notes = type === 'scan' ? [784, 1046.5] : [523.25, 784];
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + i * 0.08);
        gain.gain.setValueAtTime(0.0001, now + i * 0.08);
        gain.gain.exponentialRampToValueAtTime(0.045, now + i * 0.08 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.08 + 0.22);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + i * 0.08);
        osc.stop(now + i * 0.08 + 0.24);
      });
      setTimeout(() => ctx.close().catch(() => {}), 700);
    } catch {}
  }

  function celebrate(originX = window.innerWidth / 2, originY = window.innerHeight * 0.38, tone = 'success') {
    playChime(tone);
    if (reducedMotion) return;
    const canvas = document.createElement('canvas');
    canvas.className = 'fx-confetti-canvas';
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = window.innerWidth * dpr;
    canvas.height = window.innerHeight * dpr;
    document.body.appendChild(canvas);
    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);

    const colors = ['#14B8A6', '#E2E8F0', '#94A3B8', '#F59E0B', '#FFFFFF'];
    const particles = Array.from({ length: 56 }, () => {
      const angle = Math.random() * Math.PI * 2;
      const speed = 2.5 + Math.random() * 8;
      return {
        x: originX, y: originY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 3.2,
        size: 3 + Math.random() * 4.5,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.2,
        color: colors[Math.floor(Math.random() * colors.length)],
        life: 1
      };
    });

    const start = performance.now();
    function frame(now) {
      const elapsed = now - start;
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      let alive = false;
      for (const p of particles) {
        p.x += p.vx; p.y += p.vy; p.vy += 0.2; p.vx *= 0.985; p.rot += p.vrot;
        p.life = Math.max(0, 1 - elapsed / 1250);
        if (p.life > 0) {
          alive = true;
          ctx.save();
          ctx.globalAlpha = p.life;
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.6);
          ctx.restore();
        }
      }
      if (alive) requestAnimationFrame(frame);
      else canvas.remove();
    }
    requestAnimationFrame(frame);
  }

  // --- 2. Sleek Inline 24-Hour Time Scrubber (Zero Visual Clutter) ---
  function initTimeSimulator(bootstrapData) {
    const mount = document.getElementById('sim-mount');
    if (!mount || !bootstrapData?.notices) return;
    const { stations, notices } = bootstrapData;

    mount.innerHTML = `
      <div class="lux-scrubber">
        <button type="button" class="lux-play-btn" id="sim-play" aria-pressed="false" aria-label="Play 24-hour corridor simulation">▶</button>
        <div class="lux-scrubber-track">
          <div class="lux-scrubber-meta">
            <span class="lux-scrubber-label">Demo · 2 Nov</span>
            <strong id="sim-clock">23:00 MYT</strong>
            <span id="sim-active-count" class="lux-scrubber-count"></span>
          </div>
          <label class="sr-only" for="sim-range">Simulation time of day</label>
          <input id="sim-range" class="lux-range" type="range" min="0" max="1439" step="15" value="1380">
        </div>
      </div>`;

    const range = mount.querySelector('#sim-range');
    const clockEl = mount.querySelector('#sim-clock');
    const countEl = mount.querySelector('#sim-active-count');
    const playBtn = mount.querySelector('#sim-play');

    function isActiveAtMinute(notice, mins) {
      const stamp = '2026-11-02T'+String(Math.floor(mins/60)).padStart(2,'0')+':'+String(mins%60).padStart(2,'0');
      if (stamp<notice.start || stamp>=notice.end) return false;
      const startMin = Number(notice.start.slice(11, 13)) * 60 + Number(notice.start.slice(14, 16));
      const endMin = Number(notice.end.slice(11, 13)) * 60 + Number(notice.end.slice(14, 16));
      return endMin > startMin ? (mins >= startMin && mins < endMin) : (mins >= startMin || mins < endMin);
    }

    function updateSim(mins) {
      const hh = String(Math.floor(mins / 60)).padStart(2, '0');
      const mm = String(mins % 60).padStart(2, '0');
      clockEl.textContent = `${hh}:${mm} MYT`;

      let activeTotal = 0;
      for (const st of stations) {
        const hits = notices.filter(n => n.station === st.id && isActiveAtMinute(n, mins));
        activeTotal += hits.length;
        const severity = hits.some(n => n.level === 'high') ? 'high' : hits.some(n => n.level === 'medium') ? 'medium' : hits.length ? 'low' : 'clear';
        const mapPin = document.querySelector(`[data-map-station="${st.id}"]`);
        if (mapPin) mapPin.dataset.simStatus = severity;
        const stBtn = document.querySelector(`.station-button[data-station="${st.id}"]`);
        if (stBtn) stBtn.dataset.simStatus = severity;
      }
      const suffix = {zh:'条生效',en:'active',ms:'aktif'}[window.MutiaraI18n.getLanguage()];
      countEl.textContent = activeTotal+' '+suffix;
      document.dispatchEvent(new Event('simulationchange'));
    }

    window.MutiaraI18n.onChange(()=>updateSim(Number(range.value)));
    range.addEventListener('input', () => updateSim(Number(range.value)));

    let playing = false, timer = null;
    playBtn.addEventListener('click', () => {
      playing = !playing;
      playBtn.setAttribute('aria-pressed', String(playing));
      playBtn.textContent = playing ? '⏸' : '▶';
      if (playing) {
        timer = setInterval(() => {
          const next = (Number(range.value) + 15) % 1440;
          range.value = String(next);
          updateSim(next);
        }, 300);
      } else clearInterval(timer);
    });

    updateSim(Number(range.value));
  }

  // --- 4. Subtle Pointer Sheen on Cards & 3D Foil Tilt on E-Pass ---
  function initSpotlights() {
    if (reducedMotion) return;
    const selector = '.quick-card, .kpi-tile, .chart-card, .notice-card, .station-access-card, .commute-card';
    document.addEventListener('pointermove', e => {
      const card = e.target.closest(selector);
      if (card) {
        const r = card.getBoundingClientRect();
        card.style.setProperty('--mx', (e.clientX - r.left).toFixed(1) + 'px');
        card.style.setProperty('--my', (e.clientY - r.top).toFixed(1) + 'px');
        card.classList.add('fx-spot');
      }
      const pass = e.target.closest('.epass-card');
      if (pass) {
        const r = pass.getBoundingClientRect();
        const nx = (e.clientX - r.left) / r.width;
        const ny = (e.clientY - r.top) / r.height;
        pass.style.setProperty('--rx', ((0.5 - ny) * 10).toFixed(2) + 'deg');
        pass.style.setProperty('--ry', ((nx - 0.5) * 10).toFixed(2) + 'deg');
        pass.style.setProperty('--gx', (nx * 100).toFixed(1) + '%');
        pass.style.setProperty('--gy', (ny * 100).toFixed(1) + '%');
        pass.classList.add('epass-tilting');
      }
    }, { passive: true });

    document.addEventListener('pointerout', e => {
      const pass = e.target.closest('.epass-card');
      if (pass && !pass.contains(e.relatedTarget)) {
        pass.classList.remove('epass-tilting');
        pass.style.removeProperty('--rx');
        pass.style.removeProperty('--ry');
      }
    });
  }

  // --- 5. Minimal Global Command Palette (Ctrl+K / ⌘K) ---
  function initCommandPalette(bootstrapData) {
    const navTools = document.querySelector('.mcc-nav-tools');
    if (navTools && !document.getElementById('mcc-cmd-trigger')) {
      const trigger = document.createElement('button');
      trigger.type = 'button';
      trigger.id = 'mcc-cmd-trigger';
      trigger.className = 'cmd-trigger';
      trigger.setAttribute('aria-label', 'Quick search (Ctrl+K)');
      trigger.innerHTML = '<span>⌘K</span>';
      navTools.prepend(trigger);
      trigger.addEventListener('click', openPalette);
    }

    const dialog = document.createElement('dialog');
    dialog.id = 'mcc-cmd-dialog';
    dialog.className = 'cmd-dialog';
    dialog.setAttribute('aria-label', 'Quick Command Palette');
    dialog.innerHTML = `
      <div class="cmd-head">
        <span class="cmd-icon" aria-hidden="true">⌕</span>
        <input id="mcc-cmd-input" type="search" placeholder="Search stations, pages, or commands…" autocomplete="off">
        <kbd>ESC</kbd>
      </div>
      <ul id="mcc-cmd-list" class="cmd-list" role="listbox"></ul>
      <div class="cmd-foot">
        <span><kbd>↑↓</kbd> Navigate</span>
        <span><kbd>↵</kbd> Open</span>
        <span>Mutiara</span>
      </div>`;
    document.body.appendChild(dialog);

    const input = dialog.querySelector('#mcc-cmd-input');
    const list = dialog.querySelector('#mcc-cmd-list');
    let activeIdx = 0, currentItems = [];

    function buildItems() {
      const items = [
        { group: 'Page', label: tr('Replay intro'), sub: 'index.html', run: () => location.href = langHref('index.html?intro=1') },
        { group: 'Page', label: 'Corridor Overview', sub: 'portal.html', run: () => location.href = langHref('portal.html') },
        { group: 'Page', label: 'Construction Schedule', sub: 'schedule.html', run: () => location.href = langHref('schedule.html') },
        { group: 'Page', label: 'Access Guide', sub: 'access.html', run: () => location.href = langHref('access.html') },
        { group: 'Page', label: 'Community Briefings & QR', sub: 'events.html', run: () => location.href = langHref('events.html') },
        { group: 'Page', label: 'Case Tracker', sub: 'tracker.html', run: () => location.href = langHref('tracker.html') },
        { group: 'Page', label: 'Submit Feedback', sub: 'feedback.html', run: () => location.href = langHref('feedback.html') },
        { group: 'Theme', label: 'Toggle Dark / Light Mode', sub: 'Appearance', run: () => document.querySelector('.theme-toggle')?.click() },
        { group: 'Lang', label: 'English (EN)', sub: 'Language', run: () => document.querySelector('[data-lang="en"]')?.click() },
        { group: 'Lang', label: '简体中文 (ZH)', sub: '语言', run: () => document.querySelector('[data-lang="zh"]')?.click() },
        { group: 'Lang', label: 'Bahasa Melayu (BM)', sub: 'Bahasa', run: () => document.querySelector('[data-lang="ms"]')?.click() }
      ];
      if (bootstrapData?.user?.role === 'admin') {
        items.splice(6, 0, { group: 'Admin', label: 'Manage Updates', sub: 'manage.html', run: () => location.href = langHref('manage.html') });
      }
      for (const s of (bootstrapData?.stations || [])) {
        items.push({ group: 'Station', label: window.MCC.stationLabel(s), sub: [s.zh,s.area,s.road].join(' · '),
          run: () => location.href = langHref(`portal.html?station=${encodeURIComponent(s.id)}#stations`) });
      }
      return items;
    }

    function renderList() {
      const q = input.value.trim().toLowerCase();
      const all = buildItems();
      currentItems = q ? all.filter(it => (it.label + ' ' + it.sub + ' ' + it.group).toLowerCase().includes(q)).slice(0, 9) : all.slice(0, 9);
      activeIdx = Math.min(activeIdx, Math.max(0, currentItems.length - 1));
      list.innerHTML = currentItems.length
        ? currentItems.map((it, idx) => `
          <li role="option" aria-selected="${idx === activeIdx}" data-cmd-idx="${idx}" class="${idx === activeIdx ? 'active' : ''}">
            <span class="cmd-tag">${esc(it.group)}</span>
            <div><strong>${esc(it.label)}</strong><small>${esc(it.sub)}</small></div>
          </li>`).join('')
        : '<li class="cmd-empty">No matching results.</li>';
    }

    function openPalette() {
      input.value = ''; activeIdx = 0; renderList();
      if (!dialog.open) dialog.showModal();
      input.focus();
    }
    function runItem(idx) { const target = currentItems[idx]; dialog.close(); if (target) target.run(); }

    input.addEventListener('input', () => { activeIdx = 0; renderList(); });
    input.addEventListener('keydown', e => {
      if (e.key === 'ArrowDown') { e.preventDefault(); activeIdx = (activeIdx + 1) % Math.max(1, currentItems.length); renderList(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); activeIdx = (activeIdx - 1 + Math.max(1, currentItems.length)) % Math.max(1, currentItems.length); renderList(); }
      else if (e.key === 'Enter' && currentItems.length) { e.preventDefault(); runItem(activeIdx); }
    });
    list.addEventListener('click', e => { const li = e.target.closest('[data-cmd-idx]'); if (li) runItem(Number(li.dataset.cmdIdx)); });
    dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
    document.addEventListener('keydown', e => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (dialog.open) dialog.close();
        else openPalette();
      }
    });
  }

  function initCountersAndReveal() {
    if (reducedMotion) return;
    document.querySelectorAll('[data-counter]').forEach(el => {
      const target = Number(el.dataset.counter || el.textContent) || 0;
      const start = performance.now(), dur = 750;
      const step = now => {
        const p = Math.min(1, (now - start) / dur);
        el.textContent = String(Math.round(target * (1 - Math.pow(1 - p, 3)))).padStart(2, '0');
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });

    const targets = document.querySelectorAll('.lux-section, .mcc-analytics, .ev-row');
    if (!('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) { entry.target.classList.add('fx-visible'); io.unobserve(entry.target); }
      }
    }, { threshold: 0.05 });
    targets.forEach(el => { el.classList.add('fx-reveal'); io.observe(el); });
  }

  window.MCCFX = { celebrate, playChime };

  window.MCC?.ready?.then(data => {
    initTimeSimulator(data);
    initSpotlights();
    initCommandPalette(data);
    initCountersAndReveal();
  }).catch(() => {});
})();
