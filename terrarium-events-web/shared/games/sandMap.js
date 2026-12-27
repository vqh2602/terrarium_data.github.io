import { el } from '../ui.js';
import { tr } from '../i18n.js';
import { maxLevel, scenes } from './sandBoard.js';
import { sfx } from '../sfx.js';

const key = 'terrarium.sand.completed.v2';
export const perMap = 10;
function demoProgress() {
  const demoKey = 'terrarium.sand.demo.v1';
  const done = new Set();
  let current = 1;
  const valid = n => Number.isInteger(n) && n>=1 && n<=maxLevel;
  try {
    const saved = globalThis.sandDevReceipts
      ? {current:globalThis.sandDevCurrent,done:Object.keys(globalThis.sandDevReceipts).map(Number)}
      : JSON.parse(localStorage.getItem(demoKey));
    if (valid(saved?.current)) current = saved.current;
    if (Array.isArray(saved?.done)) saved.done.filter(valid).forEach(n=>done.add(n));
  } catch { /* Session only. */ }
  return {
    read: () => done.size,
    current: () => current,
    canEnter: valid,
    isDone: level => done.has(level),
    finish(level) {
      if (!valid(level)) return;
      done.add(level);
      current = Math.min(level+1,maxLevel);
      try { localStorage.setItem(demoKey, JSON.stringify({current,done:[...done]})); } catch {}
    }
  };
}

export function progress(isDemo = false) {
  if (isDemo) return demoProgress();
  let completed = 0;
  function read() {
    try {
      const saved = localStorage.getItem(key);
      const n = saved === null ? Number(localStorage.getItem('terrarium.sand.level.v1'))-1 : Number(saved);
      if (Number.isInteger(n) && n>=0 && n<=maxLevel) completed = Math.max(completed,n);
    } catch { /* Keep session progress if storage is unavailable. */ }
    return completed;
  }
  return {
    read,
    canEnter: level => level>=1 && level<=Math.min(maxLevel,read()+1),
    isDone: level => level<=read(),
    current: () => Math.min(maxLevel,read()+1),
    finish(level) {
      if (level !== read()+1 || level>maxLevel) return;
      completed = level;
      try { localStorage.setItem(key,String(completed)); } catch {}
    }
  };
}

const points = [[54,354],[151,337],[253,309],[225,242],[120,251],
  [55,201],[115,146],[231,159],[255,82],[155,49]];
const themes = [
  ['#b7e9db','#82c995','#4a9c76','🍄','🌲'],
  ['#b2e7ff','#5ec4cb','#3094ae','🐚','🌴'],
  ['#ffdbaf','#f5b38b','#cd8170','🎈','☁️'],
  ['#ffefad','#c4dc76','#82b15d','🌻','🌿'],
  ['#c6dcff','#87c2ef','#538bca','⛵','🐋'],
  ['#eadfff','#b1bee3','#8896c8','🏔️','❄️']
];

export function renderMap(panel, campaign, playing, enter, page = Math.floor(((playing||campaign.current())-1)/perMap)) {
  const start = page*perMap+1;
  const cleared = campaign.read();
  const current = campaign.current();
  const [sky,land,hill,a,b] = themes[page%themes.length];
  const navigate = n => renderMap(panel,campaign,playing,enter,n);
  const header = el('div',null,'sand-map-header');
  const prev = el('button','‹','icon-btn');
  const next = el('button','›','icon-btn');
  prev.disabled = page===0;
  next.disabled = start+perMap>maxLevel;
  prev.setAttribute('aria-label',tr('Vùng trước'));
  next.setAttribute('aria-label',tr('Vùng sau'));
  prev.onclick = () => navigate(page-1);
  next.onclick = () => navigate(page+1);
  const picker = el('select');
  picker.setAttribute('aria-label',tr('Chọn vùng'));
  for (let i=0;i<maxLevel/perMap;i++) {
    const option = el('option',tr('Vùng')+' '+(i+1)+' · '+(i*perMap+1)+'–'+((i+1)*perMap));
    option.value = i;
    picker.append(option);
  }
  picker.value = page;
  picker.onchange = () => navigate(Number(picker.value));
  header.append(prev,picker,next);
  const path = el('div',null,'sand-land');
  const route = points.map(([x,y],i) => {
    if (!i) return 'M'+x+' '+y;
    const [px,py] = points[i-1];
    const mid = (px+x)/2;
    return 'C'+mid+' '+py+' '+mid+' '+y+' '+x+' '+y;
  }).join(' ');
  path.innerHTML = `<svg aria-hidden="true" viewBox="0 0 320 400">
    <rect width="320" height="400" fill="${sky}"/>
    <circle cx="55" cy="54" r="26" fill="#fff4bb"/>
    <path fill="${hill}" d="M0 133L89 39L153 105L210 24L320 139V400H0Z"/>
    <path fill="#ffffffbc" d="M64 66L89 39L112 63L91 57L82 65ZM188 55L210 24L234 49L208 45Z"/>
    <path fill="${land}" d="M0 106Q80 82 164 120T320 96V400H0Z"/>
    <path fill="${hill}" opacity=".52" d="M0 278Q55 308 150 278T320 264V400H0Z"/>
    <g fill="none" stroke-linecap="round" stroke-linejoin="round">
      <path d="${route}" stroke="#41321e25" stroke-width="22"/>
      <path d="${route}" stroke="#ffebbc" stroke-width="16"/>
      <path d="${route}" stroke="#bd8f56" stroke-dasharray="2 8" stroke-width="3"/>
    </g>
    <g font-size="29"><text x="13" y="143">${a}</text><text x="257" y="221">${b}</text>
    <text x="23" y="291">${b}</text><text x="176" y="392">${a}</text></g>
  </svg>`;
  points.forEach(([x,y],i)=>{
    const level = start+i;
    const state = campaign.isDone(level) ? 'done' : level===(playing||current) ? 'current' : campaign.canEnter(level) ? 'available' : 'locked';
    const node = el('button',level,'sand-stop '+state);
    node.style.left = x/320*100+'%';
    node.style.top = y/400*100+'%';
    node.disabled = state==='locked';
    node.setAttribute('aria-label',tr('Màn')+' '+level+' · '+tr(scenes[(level-1)%scenes.length])+' · '+tr(
      state==='done'?'Đã qua':state==='locked'?'Chưa mở':'Đang mở'));
    node.onclick = () => { if (campaign.canEnter(level)) enter(level); };
    path.append(node);
  });
  const action = el('button',tr('Tiếp tục')+' · '+tr('Màn')+' '+(playing||current),'btn btn-arcade');
  action.onclick = () => enter(playing||current);
  const count = el('span',cleared+' / '+maxLevel+' ✓');
  const footer = el('div',null,'sand-map-header');
  footer.append(count,action);
  panel.replaceChildren(header,path,footer);
  panel.onclick = () => sfx.tap();
}
