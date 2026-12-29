// This script runs before the intro is painted, so a return visit never flashes it.
(() => {
  'use strict';

  const seen = 'mcc-intro-seen';
  const query = new URLSearchParams(location.search);
  const replay = query.get('intro') === '1';
  function visited() {
    for (const name of ['localStorage', 'sessionStorage']) {
      try { if (window[name].getItem(seen) === '1') return true; } catch {}
    }
    return false;
  }
  function goHome() {
    const target = new URL('portal.html', location.href);
    const lang = new URLSearchParams(location.search).get('lang');
    if (['en','zh','ms'].includes(lang)) target.searchParams.set('lang', lang);
    location.replace(target.href);
  }
  if (!replay && visited()) {
    document.documentElement.hidden = true;
    goHome();
    return;
  }

  document.addEventListener('DOMContentLoaded', () => {
    for (const name of ['localStorage', 'sessionStorage']) {
      try { window[name].setItem(seen, '1'); break; } catch {}
    }
    // Keep the first visit out of Back history without breaking new-tab gestures.
    for (const link of document.querySelectorAll('.intro-enter, .brand')) {
      link.addEventListener('click', event => {
        if (event.button || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
        event.preventDefault();
        location.replace(link.href);
      });
    }
    window.addEventListener('pageshow', event => {
      if (event.persisted && !replay) goHome();
    });
    drawLine().catch(() => {
      // The portal and the station counts are usable even without canvas or map assets.
      document.querySelector('.intro-route').hidden = true;
    });
  });

  async function drawLine() {
    const root = document.querySelector('.intro-route');
    const canvas = root.querySelector('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const [{network}, {sites, tracks}, {project}] = await Promise.all([
      import('./network.js'), import('./geography.js'), import('./geo-map.js')
    ]);
    const labels = [...root.querySelectorAll('[data-stop]')];
    const stations = network.map(s => ({...s, point:project(sites[s.code])}));
    const bounds = [0,1].map(i => {
      const values = stations.map(s => s.point[i]);
      return [Math.min(...values),Math.max(...values)];
    });
    const [width,height] = bounds.map(([min,max]) => max-min);

    // Follow the map's two paths independently. The spur starts at Macallum, not KOMTAR.
    const paths = [[],[]];
    for (const s of stations) {
      if (!s.parent) continue;
      const branch = s.code === 'S30' || s.code === 'S31';
      paths[Number(branch)].push(...tracks[s.code].map(project));
    }
    // Space the particles by distance, irrespective of how densely each curve was sampled.
    const trails = paths.map(path => {
      const samples = [];
      const step = height / 400;
      let offset = 0;
      for (let i = 1; i < path.length; i++) {
        const [x,y] = path[i-1], dx = path[i][0]-x, dy = path[i][1]-y;
        const length = Math.hypot(dx,dy);
        while (offset < length) {
          samples.push([x + dx * offset / length, y + dy * offset / length]);
          offset += step;
        }
        offset -= length;
      }
      return samples;
    });

    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    let w, h, scale, ox, oy, accent, pearl, sea, sky;
    let request, start;
    const screen = ([x,y]) => [ox+(x-bounds[0][0])*scale, oy+(y-bounds[1][0])*scale];

    function layout() {
      w = root.clientWidth;
      h = root.clientHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w*dpr);
      canvas.height = Math.round(h*dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      scale = Math.min((w-118)/width, (h-62)/height);
      ox = (w-width*scale)/2;
      oy = (h-height*scale)/2;
      const zh = window.MutiaraI18n.getLanguage() === 'zh';
      for (const label of labels) {
        const s = stations.find(s => s.code === label.dataset.stop);
        const [x,y] = screen(s.point);
        label.style.left = x+'px';
        label.style.top = y+'px';
        label.textContent = zh ? s.zh : s.name;
      }
      const light = document.documentElement.dataset.theme === 'light';
      const colors = getComputedStyle(root);
      accent = colors.getPropertyValue('--bay-accent').trim();
      sky = colors.getPropertyValue('--bay-sky').trim();
      pearl = light ? '#073f56' : '#ffffff';
      sea = light ? '#28549b' : '#b4d8ff';
      paint(performance.now());
    }

    function dot(x,y,r,color,alpha = 1) {
      ctx.fillStyle = color;
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      ctx.arc(x,y,r,0,Math.PI*2);
      ctx.fill();
    }

    function paint(now) {
      cancelAnimationFrame(request);
      if (!w || !h || scale <= 0) return;
      const t = motion.matches ? 1 : Math.min(1,Math.max(0,(now-start)/4400));
      ctx.clearRect(0,0,w,h);
      for (const [branch,path] of trails.entries()) {
        const color = branch ? sea : accent;
        ctx.beginPath();
        for (const point of path) ctx.lineTo(...screen(point));
        ctx.strokeStyle = color;
        ctx.globalAlpha = 0.7;
        ctx.lineWidth = 1.6;
        ctx.shadowColor = color;
        ctx.shadowBlur = 7;
        ctx.stroke();
        ctx.shadowBlur = 0;
        const head = (t - (branch ? 0.59 : 0.02)) / (branch ? 0.29 : 0.63);
        for (let i=0; i<path.length; i++) {
          const [x,y] = screen(path[i]);
          const phase = i/path.length;
          const distance = head-phase;
          const flare = Math.max(0, 1-Math.abs(distance)/0.18);
          const drift = Math.max(0,Math.min(1,-distance*2.6));
          const angle = i*2.4 + t*4;
          const radius = (2+Math.pow(Math.sin(i*37.1),6)*30) * (0.65+drift*1.8+flare*0.4);
          dot(x+Math.cos(angle)*radius,y+Math.sin(angle)*radius,
            0.6+(i%7)*0.11,i%3 ? color : pearl,0.3+(i%5)*0.09+flare*0.3);
          if (flare) dot(x,y,2.2,pearl,flare);
        }
        if (head >= 0 && head < 1) {
          const [x,y] = screen(path[Math.floor(head*path.length)]);
          ctx.shadowColor = color;
          ctx.shadowBlur = 14;
          dot(x,y,5,color);
          dot(x,y,3.3,pearl);
          ctx.shadowBlur = 0;
        }
      }
      for (const s of stations) {
        const [x,y] = screen(s.point);
        const hub = ['S03','S20','S31'].includes(s.code);
        const color = s.code >= 'S30' ? sea : accent;
        const radius = hub ? 5.5 : s.provisional ? 2.6 : 3.1;
        if (hub) {
          dot(x,y,12,color,0.12);
          dot(x,y,8.5,color,0.25);
        }
        dot(x,y,radius,hub ? pearl : color);
        dot(x,y,radius-1.4,sky);
        if (hub) dot(x,y,2.1,color);
      }
      if (t < 1 && !document.hidden) request = requestAnimationFrame(paint);
    }

    function play() {
      start = performance.now();
      paint(start);
    }
    start = performance.now();
    new ResizeObserver(layout).observe(root);
    new MutationObserver(layout).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
    window.MutiaraI18n.onChange(layout);
    motion.addEventListener('change',play);
    document.addEventListener('visibilitychange', () => paint(performance.now()));
    root.addEventListener('pointerenter', () => {
      if (performance.now()-start > 4400) play();
    });
    layout();
  }
})();
