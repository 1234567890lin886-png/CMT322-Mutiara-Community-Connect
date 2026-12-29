// The spine runs north to south. The offset track is the cross-sea branch.
// Coordinates are diagram units, not geographic locations.
function position(s) {
  switch (s.code) {
    case 'S30': return [58,1];
    case 'S31': return [58,3];
    case 'A01': return [46,19];
    default: return [46,20 - Number(s.code.slice(1))];
  }
}

export function drawDiagram(root,stations,selected='') {
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 100 19');
  svg.setAttribute('preserveAspectRatio','none');
  svg.setAttribute('aria-hidden','true');
  const byId = new Map(stations.map(s => [s.id,s]));
  for (const s of stations) {
    const [x,y]=position(s);
    if (s.parent) {
      const [px,py]=position(byId.get(s.parent));
      const edge=document.createElementNS(svg.namespaceURI,'line');
      for (const [attr,n] of Object.entries({x1:px,y1:py,x2:x,y2:y})) edge.setAttribute(attr,n);
      edge.setAttribute('vector-effect','non-scaling-stroke');
      if (s.code==='S30' || s.code==='S31') edge.classList.add('sea-link');
      svg.append(edge);
    }
  }
  root.replaceChildren(svg);
  for (const s of stations) {
    const [x,y]=position(s);
    const left = x===46 && (y<=4 || y%2===0);
    const pin=document.createElement(selected ? 'span' : 'button');
    pin.style.setProperty('--x', x+'%');
    pin.style.setProperty('--y', y/19*100+'%');
    pin.className='plan-stop'+(left?' west':'')+(s.provisional?' provisional':'')+
      (s.id==='macallum'?' interchange':'')+(s.id===selected?' venue-point':'');
    if (!selected) {
      pin.type='button';
      pin.dataset.mapStation=s.id;
      pin.setAttribute('aria-label',window.MCC.stationLabel(s));
      const code=document.createElement('b');
      code.textContent=s.code;
      const name=document.createElement('span');
      name.textContent=s.name;
      name.translate=false;
      pin.append(code,name);
    }
    root.append(pin);
  }
}
