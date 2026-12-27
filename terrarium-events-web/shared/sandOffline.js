// Single entry for web preview, offline play and the isolated iOS DEV bridge.
import { createSandGame } from './games/sand.js';
import { events } from './config.js';
import { tr, localizeShell } from './i18n.js';
import { sfx } from './sfx.js';
import { fx } from './fx.js';

const byId = id => document.getElementById(id);
localizeShell();
byId('modeBadge').textContent = globalThis.sandDevReceipts ? 'DEV' : tr('MÔ PHỎNG');
byId('title').textContent = events.sand.title;
byId('subtitle').textContent = events.sand.subtitle;
if (location.protocol === 'file:' || globalThis.sandDevReceipts) byId('backBtn').remove();
for (const id of ['refresh', 'demoLink', 'wallet', 'rewards']) byId(id).remove();
byId('demoReplay').hidden = false;
byId('demoReplay').onclick = () => location.reload();
byId('rulesBtn').onclick = () => alert(events.sand.rule);
byId('soundBtn').onclick = () => {
  byId('soundBtn').textContent = sfx.toggle() ? '🔇' : '🔊';
};
createSandGame({root: byId('play'), isDemo: true}).update();
fx.init();
