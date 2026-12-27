import { devWallet, rewardText, sandRewards } from './sandRewards.js';
import { progress, renderMap } from './sandMap.js';
import { createSandAudio } from './sandAudio.js';
import { el } from '../ui.js';
import { tr } from '../i18n.js';
import { fx } from '../fx.js';
import { sfx } from '../sfx.js';
import { width, height, palette, scenes, maxLevel, newBoard, suction, settle, beltPosition, lap } from './sandBoard.js';

const names = ['Xanh biển','Vàng','Kem','Nâu','Đỏ','Xanh lá','Tím','Lam đậm','Hồng','Cam'];
const step = 1000/60;
export function createSandGame({root, isDemo = false, account}) {
  const audio = createSandAudio();
  const campaign = isDemo ? progress(true) : account.campaign;
  const wallet = isDemo ? devWallet() : account;
  const prize = el('div',null,'sand-prize');
  prize.setAttribute('role','status');
  async function award() {
    sort.disabled = mapButton.disabled = true;
    prize.textContent = tr('Đang đồng bộ…');
    try {
      const items = await wallet.award(board.level);
      if (isDemo) campaign.finish(board.level);
      prize.textContent = items ? (isDemo ? '🎁 DEV · ' : '🎁 ')+rewardText(items) : tr('Quà đã nhận.');
      sort.disabled = mapButton.disabled = false;
    } catch {
      const retry = el('button',tr('Thử nhận lại'),'btn btn-ghost btn-sm');
      retry.onclick = award;
      prize.replaceChildren(retry);
    }
  }
  const map = el('section', null, 'sand-map');
  map.setAttribute('aria-label',tr('Bản đồ'));
  const region = el('div');
  const mapButton = el('button',tr('Bản đồ'),'btn btn-ghost btn-sm sand-map-open');
  mapButton.onclick = showMap;
  const returning = new Map();
  const canvas = el('canvas');
  canvas.width = width*3;
  canvas.height = height*3;
  const caption = el('strong', null, 'sand-caption');
  const pen = canvas.getContext('2d');
  const belt = el('div', null, 'sand-belt');
  const tray = el('div', null, 'sand-tray');
  const hud = el('div', null, 'sand-hud');
  const total = el('strong');
  const meter = el('progress');
  meter.max = width*height;
  const sort = el('button', null, 'btn btn-ghost btn-sm');
  const hint = el('div', null, 'sand-hint');
  hint.setAttribute('role','status');
  hud.append(total, meter, sort);
  let board, active, frame, previous, elapsed, simulated, sorting, selected;

  const painted = new Int8Array(width*height).fill(-2);
  function paint() {
    board.columns.forEach((column,x) => column.forEach((color,row) => {
      const index = x*height+row;
      if (painted[index] === color) return;
      painted[index] = color;
      const y = row*3;
      if (color < 0) {
        pen.clearRect(x*3,y,3,3);
        return;
      }
      pen.fillStyle = palette[color];
      pen.fillRect(x*3,y,3,3);
      // Stable, fine highlights without a visible tile grid.
      const shade = (x*31+row*17+x*row*7)%13;
      pen.fillStyle = shade<6 ? 'rgba(0,0,0,.16)' : 'rgba(255,255,255,.32)';
      pen.fillRect(x*3+shade%2,y+shade%3,2,1);
    }));
  }

  function refresh() {
    meter.value = meter.max-board.remaining;
    total.textContent = meter.value + ' / ' + meter.max;
    sort.textContent = tr(!board.remaining ? (board.level === maxLevel ? 'Bản đồ' : 'Màn tiếp') : sorting ? 'Xong' : 'Xếp lại');
    hint.textContent = tr(!board.remaining ? (board.level === maxLevel && !isDemo ? 'Hoàn thành 1.000 màn!' : 'Đã hút hết cát!') : sorting ? 'Chọn hai hộp để đổi chỗ.' :
      active.size ? 'Chạm hộp đang chạy để thu về.' : 'Chọn màu đang lộ ở đáy tranh.');
    tray.replaceChildren();
    board.tray.forEach((bin,i) => {
      const cell = el('div');
      if (returning.has(bin)) {
        cell.classList.add('sand-target');
      } else if (!bin.left) {
        const full = el('span', '✓', 'sand-bin sand-full');
        full.style.setProperty('--paint', palette[bin.color]);
        cell.append(full);
      } else if (!active.has(bin)) {
        const button = makeBin(bin);
        button.dataset.color = bin.color;
        button.disabled = !sorting && active.size >= board.slots;
        button.classList.toggle('chosen', selected === i);
        button.onclick = () => {
          sfx.tap();
          if (sorting) {
            if (selected == null) selected = i;
            else {
              const list = board.tray;
              [list[i], list[selected]] = [list[selected], list[i]];
              selected = null;
            }
          } else launch(bin);
          refresh();
        };
        cell.append(button);
      }
      tray.append(cell);
    });
    highlight();
  }

  function highlight() {
    const exposed = new Set(board.columns.map(column => column.at(-1)));
    for (const button of tray.querySelectorAll('button')) {
      button.classList.toggle('ready', exposed.has(Number(button.dataset.color)));
    }
  }

  function makeBin(bin) {
    const button = el('button', bin.left, 'sand-bin');
    button.style.setProperty('--paint', palette[bin.color]);
    button.setAttribute('aria-label', tr(names[bin.color]) + ' ' + bin.left);
    return button;
  }

  function launch(bin) {
    const button = makeBin(bin);
    button.setAttribute('aria-label', tr('Thu về') + ' · ' + tr(names[bin.color]));
    button.onclick = () => { sfx.tap(); remove(bin); };
    const used = new Set([...active.values()].map(item => item.slot));
    let slot = 0;
    while (used.has(slot)) slot++;
    active.set(bin, {button, slot, lastHit: simulated});
    button.style.left = '0';
    positionBin(button,slot);
    belt.append(button);
    if (frame == null) {
      previous = performance.now();
      frame = requestAnimationFrame(tick);
    }
  }

  function remove(bin) {
    if (!active.has(bin)) return;
    const {button} = active.get(bin);
    const from = button.getBoundingClientRect();
    const target = tray.children[board.tray.indexOf(bin)].getBoundingClientRect();
    const origin = root.getBoundingClientRect();
    active.delete(bin);
    button.remove();
    if (button.animate && !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      // Move outside the clipped belt. Reserve the cell across tray refreshes.
      const flight = el('span', bin.left || '✓', 'sand-bin sand-return');
      flight.setAttribute('aria-hidden', 'true');
      flight.style.setProperty('--paint', palette[bin.color]);
      Object.assign(flight.style, {
        left: (target.left-origin.left-root.clientLeft)+'px',
        top: (target.top-origin.top-root.clientTop)+'px',
        width: target.width+'px', height: target.height+'px'
      });
      root.append(flight);
      const dx = from.left-target.left;
      const dy = from.top-target.top;
      const animation = flight.animate([
        {transform: 'translate('+dx+'px,'+dy+'px) scale('+
          from.width/target.width+','+from.height/target.height+')'},
        {transform: 'translate('+dx*.55+'px,'+(dy*.55-26)+'px) scale(1.08)', offset:.42},
        {transform: 'translateY(2px) scale(.94)', offset:.87},
        {transform: 'none'}
      ], {duration:420, easing:'cubic-bezier(.28,.05,.22,1)'});
      returning.set(bin, {animation,flight});
      animation.onfinish = animation.oncancel = () => {
        if (!returning.delete(bin)) return;
        flight.remove();
        refresh();
      };
    }
    refresh();
    if (!board.remaining) {
      award();
      belt.style.animationPlayState = 'paused';
      audio.run(false);
      sfx.claim();
      fx.celebrate();
    }
  }

  function positionBin(button,slot) {
    const x = beltPosition(elapsed,slot,board.slots);
    // translate percentages are relative to the bin (15% of belt width).
    button.style.transform = 'translate3d('+(x/width*100/0.15-50)+'%,0,0)';
  }

  // Physics has a fixed clock. Display positions interpolate at the screen's
  // refresh rate, including while a bin passes through the clipped edges.
  function tick(now) {
    elapsed += Math.max(0, Math.min(100, now-previous));
    previous = now;
    const remaining = board.remaining;
    let falling = 0;
    let dirty = false;
    while (simulated+step <= elapsed) {
      simulated += step;
      if (board.moving) {
        falling += settle(board);
        dirty = true;
      }
      for (const [bin, item] of active) {
        const center = Math.floor(beltPosition(simulated,item.slot,board.slots));
        const x = suction(board,bin,center);
        if (x < 0) {
          if (simulated-item.lastHit >= lap) remove(bin);
          continue;
        }
        dirty = true;
        item.lastHit = simulated;
        item.button.textContent = bin.left;
        const stream = el('i');
        stream.style.cssText = 'left:'+((x+.5)/width*100)+'%;background:currentColor;color:'+palette[bin.color];
        stream.style.setProperty('--drift', ((center-x+8)/width*100)+'cqw');
        belt.append(stream);
        setTimeout(() => stream.remove(), 150);
        if (!bin.left) remove(bin);
      }
    }
    for (const {button,slot} of active.values()) {
      positionBin(button,slot);
    }
    if (dirty) {
      audio.motion(remaining-board.remaining,falling);
      paint();
      highlight();
      meter.value = meter.max-board.remaining;
      total.textContent = meter.value + ' / ' + meter.max;
    }
    frame = active.size || board.moving ? requestAnimationFrame(tick) : null;
  }

  function showMap() {
    cancelAnimationFrame(frame);
    frame = null;
    audio.run(false);
    for (const {animation} of returning.values()) animation.pause();
    root.classList.add('sand-mapping');
    map.hidden = false;
    const subtitle = document.getElementById('subtitle');
    if (subtitle) subtitle.textContent = tr('Bản đồ');
    const playing = board?.remaining ? board.level : null;
    const claimed = isDemo ? campaign.isDone(100) : campaign.stickerClaimed();
    const milestone = el('div',null,'sand-prize');
    const status = claimed ? '✓ '+tr('Quà đã nhận.') : campaign.isDone(100)
      ? tr('Cập nhật ứng dụng để nhận quà.') : tr('Vượt màn 100 nhận sticker miễn phí');
    milestone.textContent = '🎐 '+tr('Chuông gió cá sứ')+' · '+status;
    if (!claimed && !isDemo && !campaign.isDone(100)) {
      const bar = document.createElement('progress');
      bar.max = 100;
      bar.value = campaign.read();
      bar.setAttribute('aria-label',tr('Chuông gió cá sứ'));
      milestone.append(el('br'),bar,' '+bar.value+'/100');
    }
    map.replaceChildren(milestone,region);
    renderMap(region,campaign,playing,level => {
      root.classList.remove('sand-mapping');
      map.hidden = true;
      if (playing !== level) return reset(level);
      if (subtitle) subtitle.textContent = tr(scenes[(level-1)%scenes.length]);
      for (const {animation} of returning.values()) animation.play();
      audio.run(true);
      previous = performance.now();
      if (active.size || board.moving) frame = requestAnimationFrame(tick);
    });
    if (isDemo) {
      const summary = el('div',tr('Kho DEV')+' · '+(rewardText(wallet.totals()) || '—'),'sand-prize');
      map.prepend(summary);
    }
  }

  function reset(level) {
    for (const {animation,flight} of returning.values()) {
      animation.cancel();
      flight.remove();
    }
    returning.clear();
    cancelAnimationFrame(frame);
    frame = selected = null;
    sorting = false;
    elapsed = simulated = 0;
    active = new Map();
    board = newBoard(level);
    prize.textContent = campaign.isDone(level) ? tr('Quà đã nhận.') : (isDemo ? '🎁 DEV · ' : '🎁 ')+rewardText(sandRewards(level));
    const title = tr(scenes[(level-1)%scenes.length]);
    canvas.setAttribute('aria-label', title);
    const subtitle = document.getElementById('subtitle');
    if (subtitle) subtitle.textContent = title;
    caption.textContent = tr('Màn') + ' ' + level + ' / ' + maxLevel + ' · ' + board.slots + ' ' + tr('vị trí');
    caption.prepend(mapButton);
    belt.style.setProperty('--lap', lap+'ms');
    belt.replaceChildren();
    belt.style.animationPlayState = 'running';
    audio.run(true);
    paint();
    launch(board.tray.find(bin => bin.color === board.columns[0].at(-1)));
    refresh();
  }
  sort.onclick = () => {
    sfx.tap();
    if (!board.remaining) {
      if (board.level === maxLevel) return showMap();
      return reset(board.level+1);
    }
    sorting = !sorting;
    selected = null;
    refresh();
  };
  return { update() {
    if (root.contains(canvas)) return;
    root.replaceChildren(caption, hud, canvas, belt, hint, tray, map);
    root.insertBefore(prize,tray);
    showMap();
  }};
}
