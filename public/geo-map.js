import {sites,tracks,roads} from './geography.js';

// Offline OpenFreeMap mosaic, zoom 12, x 3187–3191, y 1985–1988.
// One tile is 4096 units. Keep the same Web Mercator projection at every zoom.
export function project([lon,lat]) {
  return [((lon+180)/360*4096-3187)*4096,
    ((1-Math.asinh(Math.tan(lat*Math.PI/180))/Math.PI)*2048-1985)*4096];
}
const width=20480, height=16384;
const coords=Object.fromEntries(Object.entries(sites).map(([code,ll])=>[code,project(ll)]));
const paths=Object.entries(tracks).map(([code,points])=>[code,points.map(project).map(p=>p.join(',')).join(' ')]);
const labels=[
  ['George Town',100.326,5.421,1],['Butterworth',100.378,5.413,1],
  ['Pulau Pinang',100.252,5.369,1],['Selat Selatan',100.349,5.288,1,'sea'],
  ['Pulau Jerejak',100.318,5.319,1],['Balik Pulau',100.2349,5.3507,1],
  ['Ayer Itam',100.27784,5.40187,1],['Perai',100.38219,5.38708,1],
  ['Batu Maung',100.28127,5.28599,1],['Teluk Kumbar',100.23243,5.29058,1],
  ['Paya Terubong',100.27488,5.37873,2],['Sungai Ara',100.26816,5.32071,2],
  ['Relau',100.27509,5.3388,2],['Bayan Baru',100.28524,5.32487,2],
  ['Seberang Jaya',100.40246,5.39494,2],['Bagan Dalam',100.37103,5.39101,2],
  ['Batu Lanchang',100.30612,5.39033,2],['Bayan Lepas',100.2596,5.29481,2],
  ['Permatang Damar Laut',100.26992,5.27699,2],['Tanjong Tokong',100.30563,5.451,2]
];
const ns='http://www.w3.org/2000/svg';
function element(type,attrs,parent) {
  const node=document.createElementNS(ns,type);
  for(const [key,val] of Object.entries(attrs)) node.setAttribute(key,val);
  parent.append(node);
  return node;
}

function drawTracks(svg) {
  element('image',{href:'penang-osm.svg',width,height},svg);
  for(const outline of [true,false]) {
    for(const [code,path] of paths) {
      element('polyline',{'data-segment':code,points:path,fill:'none',
        class:outline?'route-outline':code>='S30'?'route-branch':'route-island',
        stroke:outline?'#fffdf6':code>='S30'?'#2758b8':'#ba3044',
        'stroke-width':outline?7:4,'stroke-linecap':'round','stroke-linejoin':'round',
        'vector-effect':'non-scaling-stroke',...(code==='S02'?{'stroke-dasharray':'6 6'}:{})},svg);
    }
  }
}

// A responsive preview uses an HTML marker at the center of the alignment.
export function stationMap(svg,code,span=1800) {
  drawTracks(svg);
  const [cx,cy]=coords[code];
  svg.setAttribute('viewBox',[cx-span/2,cy-span/2,span,span].join(' '));
}

// The point is the nearby station, never a guessed address for a meeting.
export function venueMap(svg,code) {
  stationMap(svg,code,1100);
  const [cx,cy]=coords[code];
  element('circle',{cx,cy,r:75,fill:'#073f50','fill-opacity':'.22'},svg);
  element('circle',{cx,cy,r:32,fill:'#093646',stroke:'white','stroke-width':11,class:'venue-point'},svg);
}

export function createMap(stations,onPick,onDetails) {
  const root=document.getElementById('line-map');
  const find=id=>document.getElementById(id);
  const panel=find('geo-panel'), view=find('geo-view'), svg=find('geo-svg');
  const picker=find('geo-select'), diagram=root.querySelector('.map-pins');
  const compact=()=>view.clientWidth<405;
  const points=Object.values(coords);
  const bounds=[0,1].map(i=>[Math.min(...points.map(p=>p[i])),Math.max(...points.map(p=>p[i]))]);
  let center=bounds.map(([a,b])=>(a+b)/2), zoom=1, selected, scale=1;
  const maxZoom=7;
  drawTracks(svg);
  const names=labels.concat(roads).map(([name,x,y,min,kind])=>{
    const node=document.createElement('span');
    node.className='geo-place '+(kind||'');
    node.textContent=name;
    node.translate=false;
    view.append(node);
    return {node,xy:project([x,y]),min};
  });
  const markers=stations.map(s=>{
    const node=document.createElement('button');
    node.type='button';
    node.className='geo-pin'+(s.provisional?' reserved':'')+(s.id==='macallum'?' junction':'')+(s.code>='S30'?' mainland':'');
    node.dataset.geoStation=s.id;
    const tag=document.createElement('span');
    tag.translate=false;
    node.append(tag);
    picker.add(new Option(window.MCC.stationLabel(s),s.id));
    node.onclick=e=>{
      // Touch targets can overlap at overview scale. Resolve marker taps by
      // distance, while clicks on text and keyboard activation stay explicit.
      if (!e.detail || e.target===tag) return onPick(s.id);
      const rect=view.getBoundingClientRect();
      const distance=m=>{
        const [x,y]=screen(m.xy);
        return Math.hypot(x+rect.left-e.clientX,y+rect.top-e.clientY);
      };
      const nearest=markers.reduce((best,m)=>distance(m)<distance(best)?m:best);
      onPick(nearest.s.id);
    };
    node.onfocus=()=>{
      if(node.matches(':focus-visible') && !visible(coords[s.code],24)) {
        center=coords[s.code].slice(); paint();
      }
    };
    view.append(node);
    return {s,node,tag,xy:coords[s.code]};
  });

  function screen([x,y]) {
    return [(x-center[0])*scale+view.clientWidth/2,(y-center[1])*scale+view.clientHeight/2];
  }
  function visible(xy,pad=0) {
    const [x,y]=screen(xy);
    return x>pad && y>pad && x<view.clientWidth-pad && y<view.clientHeight-pad;
  }
  function place(node,x,y) {
    node.style.left=x+'px';node.style.top=y+'px';
  }
  function paint() {
    const w=view.clientWidth,h=view.clientHeight;
    if (!w||!h) return;
    const fit=Math.min((w-(w<310?45:compact()?68:105))/(bounds[0][1]-bounds[0][0]),
      (h-100)/(bounds[1][1]-bounds[1][0]));
    scale=Math.max(fit,w/width,h/height)*zoom;
    const dx=w/scale/2,dy=h/scale/2;
    center=[Math.max(dx,Math.min(width-dx,center[0])),Math.max(dy,Math.min(height-dy,center[1]))];
    svg.setAttribute('viewBox',[center[0]-dx,center[1]-dy,dx*2,dy*2].join(' '));
    const used=[[w-52,h-149,w,h],[0,h-31,w,h],[0,0,36,44]];
    const collides=box=>used.some(r=>box[0]<r[2] && box[2]>r[0] && box[1]<r[3] && box[3]>r[1]);
    for(const {node,xy} of markers) {
      const [x,y]=screen(xy);
      place(node,x,y);
      used.push([x-8,y-8,x+8,y+8]);
    }
    const priorities=['S20','S31','S03','S19','A01','S30','S13','S08','S15'];
    function rank(s) {return s.id===selected?.id?-1:priorities.includes(s.code)?priorities.indexOf(s.code):99;}
    for(const {s,node,tag,xy} of [...markers].sort((a,b)=>rank(a.s)-rank(b.s))) {
      if(!visible(xy)||node.classList.contains('geo-muted')) {tag.hidden=true;continue;}
      const [x,y]=screen(xy);
      const full=s.id===selected?.id || zoom>=1.5 || (priorities.includes(s.code) && (s.code!=='S19'||zoom>1));
      const text=window.MutiaraI18n.getLanguage()==='zh'?s.zh:s.name;
      const preferLeft=['S30','S31','S02','S09','S19','S08','S20','S17','S12','S06','S04'].includes(s.code);
      tag.classList.remove('vertical');
      search: for (const value of full?[s.code+' '+text,s.code]:[s.code]) {
        if(tag.textContent!==value)tag.textContent=value;
        tag.hidden=false;
        const tw=tag.offsetWidth,th=tag.offsetHeight;
        for(const off of [0,-5,5,-10,10,-16,16]) for(const left of [preferLeft,!preferLeft]) {
          const x0=left?x-tw-12:x+12;
          const box=[x0-1,y+off-th/2-1,x0+tw+1,y+off+th/2+1];
          if(x0>=2 && x0+tw<w-2 && y+off>th/2 && y+off<h-th/2 && !collides(box)) {
            used.push(box);
            tag.classList.toggle('west',left);
            tag.style.marginTop=off+'px';
            break search;
          }
        }
        if (value===s.code) for(const off of [-22,22]) {
          const box=[x-tw/2-1,y+off-th/2-1,x+tw/2+1,y+off+th/2+1];
          if(box[0]>=2 && box[2]<=w-2 && box[1]>0 && box[3]<h && !collides(box)){
            used.push(box);
            tag.classList.remove('west');
            tag.classList.add('vertical');
            tag.style.marginTop=off+'px';
            break search;
          }
        }
        tag.hidden=true;
      }
    }
    for(const {node,xy,min} of names) {
      const [x,y]=screen(xy);
      const half=node.textContent.length*3.35+4,box=[x-half,y-11,x+half,y+11];
      node.hidden=zoom<min||x<half||x+half>w||y<10||y>h-10||collides(box);
      if(!node.hidden) {place(node,x,y);used.push(box);}
    }
    const pxKm=scale*4096*4096/(40075*Math.cos(5.34*Math.PI/180));
    const km=[5,2,1,.5,.2,.1].find(d=>d*pxKm<=90)||.1;
    const ruler=find('geo-scale');
    ruler.style.width=km*pxKm+'px';
    const measure=km>=1?km+' km':km*1000+' m';
    if(ruler.textContent!==measure)ruler.textContent=measure;
    find('geo-plus').disabled=zoom===maxZoom;
    find('geo-minus').disabled=zoom===1;
  }
  function clearTrip() {
    for (const node of root.querySelectorAll('.geo-muted'))node.classList.remove('geo-muted');
    find('geo-trip').hidden=true;
  }
  function showTrip(stops) {
    mode(true);
    onPick(stops[0].id);
    const codes=new Set(stops.map(s=>s.code));
    const active=new Set(stops.filter(s=>stops.some(other=>other.id===s.parent)).map(s=>s.code));
    const vertices=stops.flatMap(s=>active.has(s.code)?tracks[s.code].map(project):[coords[s.code]]);
    for (const path of svg.querySelectorAll('polyline')) path.classList.toggle('geo-muted',!active.has(path.dataset.segment));
    for (const {s,node} of markers) node.classList.toggle('geo-muted',!codes.has(s.code));
    find('geo-trip').hidden=false;
    find('geo-pair').textContent=stops[0].code+' → '+stops.at(-1).code;
    const extent=[0,1].map(i=>[Math.min(...vertices.map(v=>v[i])),Math.max(...vertices.map(v=>v[i]))]);
    center=extent.map(([a,b])=>(a+b)/2);
    const fit=Math.min((view.clientWidth-96)/Math.max(1,extent[0][1]-extent[0][0]),
      (view.clientHeight-115)/Math.max(1,extent[1][1]-extent[1][0]));
    zoom=Math.max(1,Math.min(maxZoom,fit*zoom/scale));
    paint();
    root.scrollIntoView({block:'center'});
  }
  function fitLine() {
    center=bounds.map(([a,b])=>(a+b)/2);
    zoom=1;paint();
  }
  function reset() {
    clearTrip();
    fitLine();
  }
  function magnify(factor,x=0,y=0) {
    const next=Math.max(1,Math.min(maxZoom,zoom*factor));
    if(next===zoom)return;
    if(next===1)return fitLine();
    center=[center[0]+x/scale*(1-zoom/next),center[1]+y/scale*(1-zoom/next)];
    zoom=next;paint();
  }
  function focusSite() {
    if(!selected)return;
    center=coords[selected.code].slice(); zoom=Math.max(zoom,3);paint();
  }
  function select(s) {
    const changed=selected?.id!==s.id;
    if (changed) clearTrip();
    selected=s;
    picker.value=s.id;
    for (const m of markers) {
      m.node.setAttribute('aria-pressed',String(m.s.id===s.id));
      m.node.setAttribute('aria-label',window.MCC.stationLabel(m.s));
      m.node.title=window.MCC.stationLabel(m.s);
    }
    const [lon,lat,osm]=sites[s.code];
    const link=find('geo-source');
    link.href='https://www.openstreetmap.org/node/'+osm;
    link.textContent=lat.toFixed(5)+'° N, '+lon.toFixed(5)+'° E ↗';
    if(changed && zoom>1 && !visible(coords[s.code],56))center=coords[s.code].slice();
    paint();
  }
  function mode(geo) {
    panel.hidden=!geo;diagram.hidden=geo;
    find('geo-tab').setAttribute('aria-pressed',String(geo));
    find('plan-tab').setAttribute('aria-pressed',String(!geo));
    find('plan-caption').hidden=geo;
    find('geo-caption').hidden=!geo;
    if(geo)paint();
  }
  find('geo-tab').onclick=()=>mode(true);
  find('plan-tab').onclick=()=>mode(false);
  find('geo-fit').onclick=reset;
  find('geo-clear').onclick=reset;
  find('geo-plus').onclick=()=>magnify(1.5);
  find('geo-minus').onclick=()=>magnify(1/1.5);
  find('geo-focus').onclick=focusSite;
  find('geo-details').onclick=()=>onDetails(selected.id);
  picker.onchange=()=>{onPick(picker.value);focusSite();};
  view.onkeydown=e=>{
    const delta={ArrowLeft:[-60,0],ArrowRight:[60,0],ArrowUp:[0,-60],ArrowDown:[0,60]}[e.key];
    if(delta) {center=center.map((v,i)=>v+delta[i]/scale);paint();}
    else if (e.key==='+'||e.key==='=')magnify(1.5);
    else if (e.key==='-')magnify(1/1.5);
    else if(e.key==='0')reset();
    else return;
    e.preventDefault();
  };
  view.closest('.geo-frame').addEventListener('wheel',e=>{
    // Wheels report pixels, lines or pages. Limit large ticks and retain pinch sensitivity.
    const unit=e.deltaMode===WheelEvent.DOM_DELTA_LINE ? 32 :
      e.deltaMode===WheelEvent.DOM_DELTA_PAGE ? view.clientHeight : 1;
    if(!e.deltaY)return;
    e.preventDefault();
    const delta=e.deltaY*unit*((e.ctrlKey||e.metaKey) ? 0.007 : 0.0025);
    const factor=Math.exp(-Math.max(-.4,Math.min(.4,delta)));
    const r=view.getBoundingClientRect();
    magnify(factor,e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2);
  },{passive:false});
  const pointers=new Map();
  let dragged=false;
  function gesture() {
    const [p,q=p]=[...pointers.values()];
    return [(p[0]+q[0])/2,(p[1]+q[1])/2,Math.hypot(p[0]-q[0],p[1]-q[1])];
  }
  view.onpointerdown=e=>{
    if(e.button!==0)return;
    if(!pointers.size)dragged=false;
    pointers.set(e.pointerId,[e.clientX,e.clientY]);
    e.target.setPointerCapture(e.pointerId);
  };
  let paintFrame;
  view.onpointermove=e=>{
    if(!pointers.has(e.pointerId))return;
    const [x,y,d]=gesture(),prev=pointers.get(e.pointerId);
    if(!dragged&&Math.hypot(e.clientX-prev[0],e.clientY-prev[1])<4)return;
    dragged=true;
    pointers.set(e.pointerId,[e.clientX,e.clientY]);
    const [a,b,len]=gesture();
    center[0]+=(x-a)/scale;center[1]+=(y-b)/scale;
    if(d>0) {
      const r=view.getBoundingClientRect();
      magnify(len/d,a-r.left-r.width/2,b-r.top-r.height/2);
    } else if (!paintFrame) paintFrame=requestAnimationFrame(()=>{paintFrame=null;paint();});
  };
  view.onlostpointercapture=view.onpointerup=view.onpointercancel=e=>pointers.delete(e.pointerId);
  view.addEventListener('click',e=>{if(dragged&&e.detail>0)e.stopPropagation();},true);
  new ResizeObserver(paint).observe(view);
  mode(true);
  return {select,showTrip,locate(s){mode(true);onPick(s.id);focusSite();}};
}
