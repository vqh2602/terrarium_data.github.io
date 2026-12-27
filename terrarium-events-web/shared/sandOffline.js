import { connectSand } from './games/sandRewards.js';
import { createSandGame } from './games/sand.js';
import { events } from './config.js';
import { tr, localizeShell } from './i18n.js';
import { sfx } from './sfx.js';
import { fx } from './fx.js';

const byId = id => document.getElementById(id);
localizeShell();
const handlers = globalThis.webkit?.messageHandlers;
const bridge = handlers?.terrariumEventV2;
const inApp = Boolean(bridge || handlers?.sandDev);
byId('modeBadge').textContent = tr(inApp ? 'SỰ KIỆN' : 'MÔ PHỎNG');
byId('title').textContent = events.sand.title;
byId('subtitle').textContent = events.sand.subtitle;
if (location.protocol === 'file:' || inApp) byId('backBtn').remove();
for (const id of ['refresh', 'demoLink', 'wallet', 'rewards']) byId(id).remove();
byId('demoReplay').hidden = inApp;
byId('demoReplay').onclick = () => location.reload();
byId('rulesBtn').onclick = () => alert(events.sand.rule);
byId('soundBtn').onclick = () => {
  byId('soundBtn').textContent = sfx.toggle() ? '🔇' : '🔊';
};
async function start() {
  const root = byId('play');
  if (!inApp) return createSandGame({root,isDemo:true}).update();
  root.textContent = tr('Đang đồng bộ…');
  try {
    if (!bridge) throw Error(tr('Cập nhật ứng dụng để chơi Tranh cát.'));
    const account = await connectSand(bridge,events.sand.campaignId);
    createSandGame({root,account}).update();
  } catch (error) {
    const info = document.createElement('p');
    info.textContent = String(error?.message || error);
    const retry = document.createElement('button');
    retry.className = 'btn btn-arcade';
    retry.textContent = tr('Đồng bộ');
    retry.onclick = start;
    root.replaceChildren(info,retry);
  }
}
start();
fx.init();
