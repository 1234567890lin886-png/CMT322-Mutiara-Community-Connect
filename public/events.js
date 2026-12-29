(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const modal = $('#ev-dialog'), content = $('#ev-content'), cancel = $('#ev-confirm');
  const schedule = $('#ev-schedule'), status = $('#ev-status'), analytics = $('#ev-analytics');
  const t = window.briefingLabel;
  const esc = value => String(value ?? '').replace(/[&<>"']/g,
    c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
  const translated = value => esc(window.briefingText(value));
  const ui=window.briefingUI({t,esc,translated});
  const btn = (action, label, variant = 'subtle') =>
    `<button type="button" class="button ${variant}" data-action="${action}">${t(label)}</button>`;
  let user, staff, selected, data, stations = [], loading = false;
  let cameraStream = null, scanTimer = null;

  function stopCamera() {
    if (scanTimer) { cancelAnimationFrame(scanTimer); scanTimer = null; }
    if (cameraStream) {
      cameraStream.getTracks().forEach(track => track.stop());
      cameraStream = null;
    }
  }
  modal.addEventListener('close', stopCamera);

  function dateLabel(value, options) {
    return new Date(value + '+08:00').toLocaleDateString(window.MutiaraI18n.locale(), {
      ...options, timeZone:'Asia/Kuala_Lumpur'
    });
  }

  function timeLabel(e) {
    const day = s => dateLabel(s,{day:'numeric',month:'short'});
    const same = e.startsAt.slice(0,10) === e.endsAt.slice(0,10);
    return `${e.startsAt.slice(11)} – ${same ? '' : day(e.endsAt)+' '}${e.endsAt.slice(11)} MYT`;
  }

  function showMessage(text, error = false) {
    status.textContent = text;
    status.classList.toggle('ev-error',error);
  }

  function renderAnalytics() {
    if (!analytics) return;
    if (!staff || !data) { analytics.hidden = true; return; }
    analytics.hidden = false;
    const evs = data.events || [];
    const tasks = data.tasks || [];
    const totalCap = evs.reduce((s, e) => s + e.capacity, 0);
    const totalConf = evs.reduce((s, e) => s + e.confirmed, 0);
    const totalWait = evs.reduce((s, e) => s + e.waiting, 0);
    const doneTasks = tasks.filter(x => x.status === 'done').length;
    const taskPct = tasks.length ? Math.round((doneTasks * 100) / tasks.length) : 0;
    const {count,avg:avgFb,attendance}=ui.totals(evs);

    const circ = 2 * Math.PI * 38;
    const dash = ((taskPct / 100) * circ).toFixed(1);

    const bars = evs.map(e => {
      const confPct = e.capacity ? Math.round((e.confirmed / e.capacity) * 100) : 0;
      const inPct = e.capacity ? Math.round(((e.checkedIn || 0) / e.capacity) * 100) : 0;
      return `
        <div class="bar-row">
          <span title="${translated(e.title)}">${translated(e.title)}</span>
          <div class="bar-track" aria-label="${e.confirmed} confirmed, ${e.checkedIn || 0} checked in of ${e.capacity}">
            <div class="bar-fill orange" style="width:${confPct}%;opacity:.35;position:absolute;inset:0 auto 0 0"></div>
            <div class="bar-fill" style="width:${inPct}%;position:relative"></div>
          </div>
          <b>${e.checkedIn || 0}/${e.confirmed}</b>
        </div>`;
    }).join('');

    analytics.innerHTML = `
      <div class="analytics-head">
        <h2>${t('analyticsTitle')}</h2>
        <span class="pill teal-pill">${evs.length} ${t('dayUnit')} · ${totalWait} ${t('waiting').toLowerCase()}</span>
      </div>
      <div class="analytics-kpis">
        <div class="kpi-tile"><small>${t('kpiConfirmed')}</small><strong>${totalConf} / ${totalCap}</strong><span>${totalCap ? Math.round((totalConf * 100) / totalCap) : 0}% ${t('seatsFilled')}</span></div>
        <div class="kpi-tile"><small>${t('kpiAttendance')}</small><strong>${attendance.rate ? attendance.rate + '%' : '—'}</strong><span>${attendance.checked} / ${attendance.confirmed} · ${t('completedOnly')}</span></div>
        <div class="kpi-tile"><small>${t('kpiTasks')}</small><strong>${doneTasks} / ${tasks.length}</strong><span>${taskPct}% ${t('readyUnit')}</span></div>
        <div class="kpi-tile"><small>${t('kpiRating')}</small><strong>${avgFb === '—' ? '—' : '★ ' + avgFb}</strong><span>${count} ${t('reviews')}</span></div>
      </div>
      <div class="analytics-charts">
        <div class="chart-card">
          <h3>${t('funnelTitle')}</h3>
          ${bars || '<p>No briefings yet.</p>'}
        </div>
        <div class="chart-card">
          <h3>${t('donutTitle')}</h3>
          <div class="donut-wrap">
            <svg class="donut-svg" viewBox="0 0 100 100" role="img" aria-label="${taskPct}% tasks completed">
              <circle cx="50" cy="50" r="38" fill="none" stroke="rgba(148,163,184,0.22)" stroke-width="11"/>
              <circle cx="50" cy="50" r="38" fill="none" stroke="#00A896" stroke-width="11"
                stroke-linecap="round" stroke-dasharray="${dash} ${circ.toFixed(1)}" transform="rotate(-90 50 50)"/>
              <text x="50" y="54" text-anchor="middle" font-size="18" font-weight="800" fill="currentColor">${taskPct}%</text>
            </svg>
            <div class="donut-legend">
              <div><strong>${doneTasks}</strong> ${t('done')}</div>
              <div><strong>${tasks.filter(x => x.status === 'doing').length}</strong> ${t('doing')}</div>
              <div><strong>${tasks.filter(x => x.status === 'todo').length}</strong> ${t('todo')}</div>
            </div>
          </div>
        </div>
      </div>
      <p class="ev-method">${t('reportNote')}</p>
      ${ui.breakdown(evs)}`;
  }

  function booking(e) {
    const r = e.registration;
    const opens=e.open && !e.checkinOpen
      ? `<small class="ev-opening">${t('checkinFrom')} · ${esc(e.checkinStartsAt.replace('T',' '))} MYT</small>` : '';
    const places = e.capacity - e.confirmed;
    const availability = `<strong>${places} / ${e.capacity} ${t('available')}</strong>
      <progress value="${places}" max="${e.capacity}" aria-label="${t('available')}"></progress>`;
    if (staff) {
      const tasks = data.tasks.filter(task => task.eventId === e.id);
      const pct=ui.rate(e);
      const access=e.requests ? `<button type="button" class="button subtle" data-action="requests">${t('needs')} (${e.pending}/${e.requests})</button>` : '';
      return `<div class="ev-stats">${t('confirmed')} <b>${e.confirmed} / ${e.capacity}</b>
        ${t('waiting')} <b>${e.waiting}</b> ${t('checked')} <b>${e.checkedIn}${pct ? ' ('+pct+'%)' : ''}</b>
        ${t('tasksDone')} <b>${tasks.filter(task=>task.status==='done').length} / ${tasks.length}</b>
        ${t('avgScore')} <b>${e.avgRating ? '★ ' + e.avgRating + ' (' + e.ratingCount + ')' : '—'}</b>
        ${e.requests?`${t('accessPending')} <b>${e.pending}</b>`:''}</div>
        ${opens}<div class="ev-actions">${e.checkinOpen ? btn('checkin','checkin','teal') : e.open?'':t('ended')}
          ${access}${btn('tasks','tasks')} ${user.role==='admin' ? btn('edit','edit') : ''}</div>`;
    }
    const rateControl = r?.canRate
      ? `<button type="button" class="button subtle" data-action="rate">${r.myRating ? `${t('rateEdit')} (★${r.myRating})` : `★ ${t('rateBtn')}`}</button>`
      : '';
    const support = r?.needsHandled == null ? '' :
      `<small class="ev-support-status">${t('needs')} · ${t(r.needsHandled?'requestDone':'requestPending')}</small>`;
    if (!e.open) return `${support}<strong>${t('ended')}</strong>${r?.checkedInAt ? t('checked') : ''}${rateControl}`;
    if (!r) {
      const loginHref = esc(window.MutiaraI18n.withLanguage('login.html?next=events.html'));
      return availability + (user
        ? btn('register',places ? 'register' : 'join','teal')
        : `<a class="button teal" href="${loginHref}">${t('signin')}</a>`);
    }
    const entry = r.code ? `<strong>${t(r.checkedInAt ? 'checked' : 'confirmed')}</strong>${btn('pass','view','teal')}${r.checkedInAt?'<small>'+t('afterEnd')+'</small>':''}`
      : `<strong>${t('position')} ${r.waitPosition}</strong><small>${t('promotion')}</small>`;
    return entry + support + (r.code ? opens : '') + (r.checkedInAt ? '' : btn('cancel','cancel','ev-link'));
  }

  const speakers = new Map([['komtar','komtarTeam'],['usm','usmTeam'],['bayan-baru','bayanTeam']]);
  function visit(e) {
    const teamKey = speakers.get(e.id);
    const customSpeaker = e.speaker ? `<p><strong>${esc(e.speaker)}</strong></p>` : '';
    const detailCopy = e.details.bio ? `<p>${esc(e.details.bio)}</p>` : teamKey ? `<p>${t(teamKey)}</p>` : '';
    const station = stations.find(item => item.id === e.station);
    if (!station && !teamKey && !e.speaker && !e.details.bio) return '';
    const params = new URLSearchParams({station:e.station, briefing:e.id});
    const href = window.MutiaraI18n.withLanguage('portal.html?'+params+'#stations');
    const map = station ? `<a href="${esc(href)}">${t('map')} · ${esc(window.MCC.stationLabel(station))}</a>
      <small>${t('mapNote')}</small>` : '';
    return `<details class="ev-visit">
      <summary>${t(station ? (teamKey || e.speaker ? 'visit' : 'map') : 'speakerOnly')}<span class="sr-only"> · ${translated(e.title)}</span></summary>
      ${customSpeaker}${detailCopy}
      ${map}
    </details>`;
  }

  function render() {
    document.querySelectorAll('.briefings [data-label], .ev-dialog [data-label]').forEach(el=>el.textContent=t(el.dataset.label));
    if (!data) return;
    $('#ev-new').hidden = user?.role !== 'admin';
    $('#ev-export').hidden = !staff;
    $('#ev-print').hidden = !staff;
    renderAnalytics();
    ui.inbox(data);
    const expandedDetails = [...schedule.querySelectorAll('.ev-row')].map(row=>[row.id,
      [...row.querySelectorAll('details')].map(el=>el.open)]);
    const focused=document.activeElement;
    const row=focused.closest('.ev-row');
    const focusIndex=row?[...row.querySelectorAll('summary,button,a')].indexOf(focused):-1;
    schedule.innerHTML = data.events.map(e => `
      <article class="ev-row" id="event-${esc(e.id)}" data-id="${esc(e.id)}">
        <time class="ev-date" datetime="${esc(e.startsAt)}+08:00">
          <b>${esc(e.startsAt.slice(8,10))}</b>
          <span>${dateLabel(e.startsAt,{month:'short',year:'numeric'})}</span>
          <small>${dateLabel(e.startsAt,{weekday:'long'})}</small>
        </time>
        <div class="ev-description">
          <h2>${translated(e.title)} ${e.avgRating ? `<span class="rating-pill">★ ${e.avgRating} (${e.ratingCount})</span>` : ''}</h2>
          <div class="ev-time">${timeLabel(e)}</div>
          <div class="ev-location">${translated(e.location)}</div>
          <p><strong>${t('agenda')}</strong> ${translated(e.agenda)}</p>
          ${e.announcement ? `<aside><strong>${t('announcement')}</strong> ${translated(e.announcement)}</aside>` : ''}
          ${ui.programme(e)}
          ${visit(e)}
        </div>
        <div class="ev-booking">${booking(e)}</div>
      </article>`).join('') || t('empty');
    for(const [id,states] of expandedDetails){
      document.getElementById(id)?.querySelectorAll('details').forEach((el,i)=>{el.open=!!states[i];});
    }
    if(focusIndex>=0) document.getElementById(row.id)?.querySelectorAll('summary,button,a')[focusIndex]?.focus({preventScroll:true});
  }

  // Keep a passive poll separate from writes, forms and the idle timer.
  let polling=false;
  async function watch() {
    const blocked=()=>document.hidden || loading || modal.open || cancel.open || document.body.classList.contains('ev-printing');
    if (!data || blocked() || polling) return;
    polling=true;
    const previous=data;
    try {
      const next=await window.MCC.api('/api/events?watch=1');
      if (blocked() || data!==previous) return;
      if (next.viewer!==(user?.id??null)) {location.reload();return;}
      if ($('#ev-live').textContent!==t('liveUpdates')) $('#ev-live').textContent=t('liveUpdates');
      if (JSON.stringify(next)===JSON.stringify(data)) return;
      const latest=next.messages[0];
      data=next;
      render();
      if (latest && latest.id!==previous.messages[0]?.id) {
        const e=data.events.find(item=>item.id===latest.eventId);
        showMessage(t('msg_'+latest.kind)+' · '+window.briefingText(e.title));
      } else {
        const changed=next.events.find(e=>e.announcement && previous.events.find(old=>old.id===e.id)?.announcement!==e.announcement);
        if(changed)showMessage(t('announcement')+' · '+window.briefingText(changed.title)+' · '+window.briefingText(changed.announcement));
      }
    } catch { $('#ev-live').textContent=t('retryLive'); }
    finally { polling=false; }
  }
  setInterval(watch,8000);
  document.addEventListener('visibilitychange',watch);

  async function refresh() {
    data = await window.MCC.api('/api/events');
    if (data.viewer!==(user?.id??null)) {location.reload();return;}
    render();
  }

  function showDialog(title, html) {
    stopCamera();
    content.innerHTML = `<div class="ev-bar"><h2 id="ev-dialog-title">${t(title)}</h2>
      ${btn('close','close')}</div>${selected ? `<p><b>${translated(selected.title)}</b>
      <br>${dateLabel(selected.startsAt,{day:'numeric',month:'long',year:'numeric'})} · ${timeLabel(selected)}
      <br>${translated(selected.location)}</p>` : ''}
      ${html}<div id="ev-error" tabindex="-1" role="alert" class="ev-error"></div>`;
    if (!modal.open) modal.showModal();
  }

  function input(name,label,max,value='',type='text',attrs='required') {
    return `<label>${t(label)}<input name="${name}" type="${type}" value="${esc(value)}"
      maxlength="${max}" ${attrs}></label>`;
  }
  function submit(label) {
    return `<button class="button teal" type="submit">${t(label)}</button>`;
  }

  function editForm() {
    const e = selected || {};
    const timeAttrs=e.checkedIn ? 'readonly' : 'required';
    showDialog(selected ? 'edit' : 'create',`<form data-op="edit">
      ${input('title','title',100,e.title)}
      ${input('location','location',160,e.location)}
      <label>${t('station')}
        <select name="station">
          <option value="">${t('noStation')}</option>
          ${stations.map(s=>`<option value="${esc(s.id)}" ${s.id===e.station?'selected':''}>${esc(window.MCC.stationLabel(s))}</option>`).join('')}
        </select>
      </label>
      ${input('speaker','speaker',160,e.speaker || '','text','')}
      <div class="ev-grid">${input('startsAt','start',16,e.startsAt,'datetime-local',timeAttrs)}
      ${input('endsAt','end',16,e.endsAt,'datetime-local',timeAttrs)}</div>
      ${e.checkedIn?`<small>${t('timeLocked')}</small>`:''}
      <label>${t('agenda')}<textarea name="agenda" rows="3" maxlength="1200" required>${esc(e.agenda)}</textarea></label>
      <label>${t('announcement')}<textarea name="announcement" rows="2" maxlength="600">${esc(e.announcement)}</textarea></label>
      ${input('capacity','capacity',4,e.capacity??30,'number',`min="${e.confirmed||1}" max="5000" required`)}
      ${ui.settings(e)}
      ${submit('publish')}</form>`);
  }

  // Fetch private details only on demand. Do not leave them in a closed dialog.
  let requestView=0;
  modal.addEventListener('close',()=>{
    if (!modal.open) {
      requestView++;
      content.replaceChildren();
    }
  });
  async function requestForm() {
    const view=++requestView, id=selected.id;
    showDialog('needs',`<p role="status">${t('loading')}</p>`);
    const current=()=>view===requestView && modal.open && selected?.id===id;
    try {
      const {requests}=await window.MCC.api(`/api/events/${id}/requests`);
      if (!current()) return;
      const forms=requests.map(r=>`<form data-op="requests/${esc(r.id)}" class="ev-support">
        <div><b>${esc(r.name)}</b><span>${t(r.handled?'requestDone':'requestPending')}</span></div>
        <p>${esc(r.request)}</p>
        <input type="hidden" name="handled" value="${!r.handled}">
        ${submit(r.handled?'reopen':'arrange')}
      </form>`).join('');
      showDialog('needs',`<p>${t('requestScope')}</p>${forms || t('emptyRequests')}`);
    } catch (error) {
      if (current()) { showDialog('needs',''); $('#ev-error').textContent=error.message; }
    }
  }

  function taskForm() {
    const tasks = data.tasks.filter(task => task.eventId === selected.id);
    showDialog('tasks',tasks.map(task=>`
      <form class="ev-task" data-op="tasks/${esc(task.id)}">
        <div><b>${translated(task.title)}</b><br>${translated(task.owner)} · ${esc(task.due)}</div>
        <select name="status" aria-label="${t('status')}">${['todo','doing','done'].map(key=>
          `<option value="${key}" ${key===task.status?'selected':''}>${t(key)}</option>`).join('')}</select>
        ${submit('save')}
      </form>`).join('') + `
      <form data-op="tasks">
        ${input('title','taskTitle',140)}
        <div class="ev-grid">${input('owner','owner',80)}${input('due','due',10,'','date')}</div>
        <input type="hidden" name="status" value="todo">${submit('add')}
      </form>`);
  }

  function rateForm() {
    const r = selected.registration || {};
    const current = r.myRating || 5;
    showDialog('rateTitle', `<form data-op="rate">
      <p>${t('ratePrompt')}</p>
      <div class="star-picker" role="group" aria-label="${t('rateTitle')}">
        ${[1,2,3,4,5].map(n => `<button type="button" class="star-btn ${n <= current ? 'lit' : ''}" data-star="${n}" aria-pressed="${n===current}" aria-label="${n} / 5">★</button>`).join('')}
      </div>
      <input type="hidden" name="rating" value="${current}">
      <label>${t('rateComment')}<textarea name="comment" rows="3" maxlength="300">${esc(r.myComment || '')}</textarea></label>
      ${submit('save')}</form>`);
    content.querySelectorAll('[data-star]').forEach(star => {
      star.addEventListener('click', () => {
        const val = Number(star.dataset.star);
        content.querySelector('[name="rating"]').value = String(val);
        content.querySelectorAll('[data-star]').forEach(s => { s.classList.toggle('lit', Number(s.dataset.star)<=val); s.setAttribute('aria-pressed',String(Number(s.dataset.star)===val)); });
      });
    });
  }

  function downloadIcs(e) {
    const toUtc = stamp => {
      const dt = new Date(stamp + ':00+08:00');
      return dt.toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
    };
    const safe = str => String(str || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Mutiara Community Connect//CMT322//EN',
      'BEGIN:VEVENT',
      'UID:' + e.id + '@mutiara-connect.local',
      'DTSTAMP:' + new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z',
      'DTSTART:' + toUtc(e.startsAt),
      'DTEND:' + toUtc(e.endsAt),
      'SUMMARY:' + safe(e.title),
      'LOCATION:' + safe(e.location),
      'DESCRIPTION:' + safe(e.agenda + (e.registration?.code ? '\nPass code: ' + e.registration.code : '')),
      'END:VEVENT',
      'END:VCALENDAR'
    ].join('\r\n');
    download(new Blob([ics], {type:'text/calendar;charset=utf-8'}), `mutiara-${e.id}.ics`);
  }

  function showPass() {
    const r = selected.registration;
    const formattedCode = r.code.match(/.{4}/g).join('-');
    showDialog(r.checkedInAt ? 'checked' : 'confirmed',`
      <div class="epass-card">
        <div class="epass-header">
          <div>
            <small>MUTIARA LINE · OFFICIAL E-PASS</small>
            <strong>${esc(r.name)}</strong>
          </div>
          <span class="epass-badge">${r.checkedInAt ? t('checked') : t('confirmed')}</span>
        </div>
        <div class="epass-body ev-pass" style="border-top:0;padding-top:16px">
          <canvas id="ev-pass" role="img" aria-label="${t('view')}"></canvas>
          <div class="epass-divider"></div>
          <div class="epass-code-row">
            <code>${esc(formattedCode)}</code>
            <button type="button" class="button subtle" style="min-height:32px;padding:4px 10px;font-size:12px" data-action="copycode">${t('copyCode')}</button>
          </div>
          <small>${t('private')}</small>
          <div class="epass-actions">
            ${btn('download','download','teal')}
            ${btn('ics','addCalendar','subtle')}
          </div>
        </div>
      </div>`);
    const canvas = $('#ev-pass');
    if (!window.qrcode) {
      canvas.hidden = true;
      $('[data-action="download"]').hidden = true;
      return;
    }
    const qr = window.qrcode(0,'M');
    qr.addData(r.code);
    qr.make();
    const count = qr.getModuleCount(), size = 12;
    canvas.width = canvas.height = (count + 8) * size;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.fillStyle = '#0A2540';
    for (let y = 0; y < count; y++) {
      for (let x = 0; x < count; x++) {
        if (qr.isDark(y,x)) ctx.fillRect((x+4)*size,(y+4)*size,size,size);
      }
    }
  }

  async function startCameraScanner(field) {
    const error = $('#ev-error');
    const viewport = $('#ev-cam-wrap');
    const video = $('#ev-cam-video');
    const camStatus = $('#ev-cam-status');
    const toggleBtn = $('[data-action="togglecam"]');
    if (cameraStream) {
      stopCamera();
      viewport.hidden = true;
      camStatus.textContent = '';
      toggleBtn.textContent = t('cameraStart');
      return;
    }
    error.textContent = '';
    if (!navigator.mediaDevices?.getUserMedia || !window.jsQR) {
      error.textContent = t('cameraUnavailable');
      error.focus();
      return;
    }
    try {
      toggleBtn.disabled=true;
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } }, audio: false
      });
      if (!modal.open || !video.isConnected) {stream.getTracks().forEach(track=>track.stop());return;}
      cameraStream=stream;
      video.srcObject = stream;
      await video.play();
      if(stream!==cameraStream) return;
      viewport.hidden = false;
      toggleBtn.textContent = t('cameraStop');
      camStatus.textContent = t('cameraScanning');
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      let lastTick = 0;
      const tick = now => {
        if (!cameraStream) return;
        if (now - lastTick >= 130 && video.readyState >= 2) {
          lastTick = now;
          const scale = Math.min(1, 640 / Math.max(video.videoWidth || 640, video.videoHeight || 480));
          canvas.width = Math.max(1, Math.round(video.videoWidth * scale));
          canvas.height = Math.max(1, Math.round(video.videoHeight * scale));
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          const frame = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const hit = window.jsQR(frame.data, canvas.width, canvas.height);
          if (hit && /^[0-9A-F]{20}$/.test(hit.data)) {
            field.value = hit.data;
            stopCamera();
            viewport.hidden = true;
            toggleBtn.textContent = t('cameraStart');
            camStatus.textContent = t('cameraReady');
            window.MCCFX?.playChime('scan');
            field.focus();
            return;
          }
        }
        scanTimer = requestAnimationFrame(tick);
      };
      scanTimer = requestAnimationFrame(tick);
    } catch {
      stopCamera();
      error.textContent = t('cameraUnavailable');
      error.focus();
    } finally {toggleBtn.disabled=false;}
  }

  function checkInForm() {
    showDialog('checkin',`<form data-op="checkin">
      <div class="scanner-box">
        <div class="scanner-head">
          <strong>${t('qrEntry')}</strong>
          <button type="button" class="button subtle" data-action="togglecam">${t('cameraStart')}</button>
        </div>
        <div id="ev-cam-wrap" class="scanner-viewport" hidden>
          <video id="ev-cam-video" playsinline muted></video>
          <div class="scanner-frame"></div>
          <div class="scanner-laser"></div>
        </div>
        <small id="ev-cam-status" role="status" style="color:var(--teal);font-weight:700"></small>
        <label>${t('scan')}<input id="ev-photo" type="file" accept="image/*"></label>
        <small>${t('local')}</small>
      </div>
      ${input('code','manual',40,'','text','required autocomplete="off"')}
      ${submit('checkin')}</form>`);
  }

  async function scan(file, field) {
    if (!file) return;
    if ($('#ev-photo')) $('#ev-photo').value='';
    const error = $('#ev-error');
    field.value = '';
    error.textContent = '';
    let bitmap;
    try {
      if (file.size > 12000000) throw new Error();
      bitmap = await createImageBitmap(file);
      const canvas = document.createElement('canvas');
      const ratio = Math.min(1, 1400 / Math.max(bitmap.width, bitmap.height));
      canvas.width = Math.round(bitmap.width * ratio);
      canvas.height = Math.round(bitmap.height * ratio);
      const ctx = canvas.getContext('2d');
      ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const result = window.jsQR(image.data, canvas.width, canvas.height);
      if (!/^[0-9A-F]{20}$/.test(result?.data)) throw new Error();
      field.value = result.data;
      field.focus();
    } catch {
      error.textContent = t('scanError');
      error.focus();
    } finally {
      bitmap?.close();
    }
  }

  function download(blob, name) {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
  }

  function printReport({rows,total}) {
    function reportRow(row,isTotal=false) {
      const [title,startsAt,capacity,confirmed,waiting,attended,pct,assigned,done,score]=row;
      const label=isTotal ? t('total') : translated(title)+'<br><small>'+esc(startsAt.replace('T',' '))+' MYT</small>';
      const rate=pct ? pct+'%' : '—';
      const context=isTotal ? `${row[17]}/${row[16]}` : row[15]==='Live'?t('liveRate'):row[15]==='Upcoming'?t('notYet'):'';
      return `<tr><th scope="row">${label}</th><td>${capacity}</td><td>${confirmed}</td>
        <td>${waiting}</td><td>${attended}</td><td>${rate}${context?`<br><small>${context}</small>`:''}</td>
        <td>${done} / ${assigned}</td><td>${esc(score || '—')}</td></tr>`;
    }
    const body=rows.map(row=>reportRow(row)).join('');
    const stamp = new Date().toLocaleString(window.MutiaraI18n.locale(),{
      timeZone:'Asia/Kuala_Lumpur',dateStyle:'medium',timeStyle:'short'
    });
    const headings = ['briefing','seats','confirmed','waiting','checked','attendancePct','tasksDone','avgScore'];
    const report = $('#ev-report');
    report.innerHTML = `<strong>Mutiara Community Connect</strong>
      <h1 id="ev-report-heading">${t('report')}</h1>
      <p>${t('reportTime')} · ${stamp} MYT</p>
      <table><thead><tr>${headings.map(k=>'<th scope="col">'+t(k)+'</th>').join('')}</tr></thead>
        <tbody>${body}</tbody><tfoot>${reportRow(total,true)}</tfoot></table>
      ${ui.breakdown(data.events,true)}<p>${t('reportNote')}</p><small>${t('sample')}</small>`;
    document.body.classList.add('ev-printing');
    window.print();
  }
  window.addEventListener('afterprint',()=>document.body.classList.remove('ev-printing'));

  async function exportReport(print) {
    if (!staff || loading) return;
    loading = true;
    try {
      await refresh();
    } catch (error) {
      showMessage(error.message, true);
      return;
    } finally {
      loading = false;
    }
    if (data.events.some(e => !Number.isInteger(e.checkedIn))) {
      location.reload();
      return;
    }
    const report=ui.report(data.events,data.tasks);
    if (print) return printReport(report);
    const rows=[...report.rows,report.total];
    rows.unshift(['Briefing','Start MYT','Capacity','Confirmed','Waitlisted','Checked in','Checked in / Confirmed %','Tasks','Done','Rating /5 (count)','Students','Residents','Businesses','Other','Unspecified','Status','Completed confirmed','Completed checked in']);
    const cell = value => '"' + String(value).replace(/^\s*[=+\-@]/,"'$&").replace(/"/g,'""') + '"';
    const csv = rows.map(row => row.map(cell).join(',')).join('\r\n');
    download(new Blob(['\uFEFF',csv],{type:'text/csv;charset=utf-8'}),'mutiara-attendance.csv');
  }

  async function mutate(operation, body = {}) {
    if (loading) return;
    loading = true;
    const id = selected?.id;
    const endpoint = '/api/events' + (id ? `/${id}/${operation}` : '');
    const button = modal.open ? content.querySelectorAll('button') : [];
    button.forEach(b => b.disabled = true);
    let saved = false;
    try {
      const result = await window.MCC.api(endpoint, {method:'POST', body});
      saved = true;
      stopCamera();
      modal.close();
      await refresh();
      selected = data.events.find(e => e.id === id);
      let message = t('saved');
      if (operation === 'register') {
        if (selected?.registration?.code) { showPass(); window.MCCFX?.celebrate(); }
        else if (selected?.registration?.waitPosition) message = t('waitConfirm') + ' ' + t('position') + ' ' + selected.registration.waitPosition;
      }
      if (operation === 'cancel') message = t('cancelled');
      if (operation === 'checkin') { message = t('checked') + ' · ' + result.name; window.MCCFX?.celebrate(window.innerWidth / 2, window.innerHeight * 0.35, 'scan'); }
      if (operation === 'rate') { message = t('rateSaved'); window.MCCFX?.celebrate(); }
      if (operation.startsWith('tasks')) taskForm();
      if (operation.startsWith('requests/')) await requestForm();
      showMessage(message);
      if (!modal.open) status.focus();
    } catch (error) {
      if (modal.open) { $('#ev-error').textContent=error.message; $('#ev-error').focus(); }
      else {
        showMessage(saved ? t('retry') : error.message, true);
        status.focus();
      }
    } finally {
      button.forEach(b => b.disabled = false);
      loading = false;
    }
  }

  content.addEventListener('change', event => {
    if (event.target.id === 'ev-photo') {
      stopCamera();
      $('#ev-cam-wrap').hidden=true;
      $('[data-action="togglecam"]').textContent=t('cameraStart');
      $('#ev-cam-status').textContent='';
      scan(event.target.files?.[0], content.querySelector('[name="code"]'));
    }
  });
  content.addEventListener('submit', event => {
    event.preventDefault();
    const form = event.target;
    const body = Object.fromEntries(new FormData(form));
    if (form.dataset.op.startsWith('requests/')) body.handled = body.handled==='true';
    if (form.dataset.op === 'edit') body.capacity = Number(body.capacity);
    if (form.dataset.op === 'rate') body.rating = Number(body.rating);
    mutate(form.dataset.op, body);
  });
  cancel.addEventListener('close', () => { if (cancel.returnValue === 'cancel') mutate('cancel'); });
  document.addEventListener('click', event => {
    const button = event.target.closest('.briefings [data-action], .ev-dialog [data-action]');
    if (!button || loading) return;
    const row = button.closest('[data-id]');
    if (row) selected = data.events.find(e => e.id === row.dataset.id);
    switch (button.dataset.action) {
      case 'register':
        showDialog(selected.confirmed < selected.capacity ? 'register' : 'join',`
          <form data-op="register">${input('name','name',80,'','text','autocomplete="name" required')}
          ${ui.profile(selected)}<small>${esc(user.email)}</small>${submit('confirm')}</form>`);
        break;
      case 'pass': showPass(); break;
      case 'cancel': cancel.returnValue = 'keep'; cancel.showModal(); break;
      case 'download': $('#ev-pass').toBlob(blob => download(blob, `mutiara-${selected.id}.png`)); break;
      case 'ics': downloadIcs(selected); break;
      case 'copycode': {
        const formatted = selected?.registration?.code?.match(/.{4}/g)?.join('-') || '';
        navigator.clipboard?.writeText(formatted).then(() => {
          button.textContent = t('copied');
          setTimeout(() => { button.textContent = t('copyCode'); }, 1800);
        }).catch(() => {});
        break;
      }
      case 'togglecam': startCameraScanner(content.querySelector('[name="code"]')); break;
      case 'checkin': checkInForm(); break;
      case 'requests': requestForm(); break;
      case 'tasks': taskForm(); break;
      case 'edit': editForm(); break;
      case 'rate': rateForm(); break;
      case 'close': stopCamera(); modal.close(); break;
    }
  });
  $('#ev-new').onclick = () => { if (!loading) { selected = null; editForm(); } };
  function exportCsv(){ return exportReport(false); }
  $('#ev-export').onclick = exportCsv;
  $('#ev-print').onclick = () => exportReport(true);
  async function init() {
    if (loading) return;
    loading = true;
    try {
      showMessage(t('loading'));
      ({user, stations} = await window.MCC.ready);
      staff = ['admin','reviewer'].includes(user?.role);
      await refresh();
      showMessage('');
      if (location.hash.startsWith('#event-')) document.getElementById(location.hash.slice(1))?.scrollIntoView();
    } catch (error) { showMessage(error.message, true); }
    finally { loading = false; }
  }
  $('#ev-refresh').onclick = init;
  window.MutiaraI18n.onChange(render);
  init();
})();
