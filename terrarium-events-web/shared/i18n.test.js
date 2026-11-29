import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { resolveLanguage, tr } from './i18n.js';
import { itemDisplayName, resolveItemImage } from './ui.js';
import { resolveStateAssets, stateAssetIds } from './assets.js';

test('app language overrides URL and Vietnamese device language', () => {
  assert.equal(resolveLanguage({ nativeLanguage: 'en', search: '?lang=vi', browserLanguage: 'vi-VN' }), 'en');
  assert.equal(resolveLanguage({ search: '?lang=en', browserLanguage: 'vi-VN' }), 'en');
  assert.equal(resolveLanguage({ search: '?language=vi-VN', browserLanguage: 'en-US' }), 'vi');
  assert.equal(resolveLanguage({ browserLanguage: 'vi-VN' }), 'vi');
  assert.equal(resolveLanguage({ nativeLanguage: 'ja', browserLanguage: 'vi-VN' }), 'en');
});

test('English templates preserve dynamic names and reward history prefers current asset names', () => {
  assert.equal(tr`Lịch sử nhận quà (${5})`, 'Reward history (5)');
  assert.equal(tr`Cắt 1 cây ${'Aloe {1}'} trưởng thành (Lv.3+) trong khu vườn về lại Lv.1 để đặt lên kệ thu hoạch?`,
    'Reset one mature Aloe {1} (Lv.3+) in your garden to Lv.1 and place it on the harvest shelf?');
  assert.equal(itemDisplayName('fertilizer', { fertilizer: { name: 'Fertilizer' } }, 'Phân bón'), 'Fertilizer');
});

test('Vietnamese explicitly selected in the app preserves source text', () => {
  const moduleURL = new URL('./i18n.js', import.meta.url).href;
  const output = execFileSync(process.execPath, ['--input-type=module', '-e', `
    globalThis.terrariumLanguage = 'vi';
    globalThis.location = { search: '?lang=en' };
    const { language, tr } = await import(${JSON.stringify(moduleURL)});
    console.log(language, tr('Nhận vào kho'));
  `], { encoding: 'utf8' });
  assert.equal(output.trim(), 'vi Nhận vào kho');
});

test('artwork resolution includes historical gifts and newly claimed gifts outside current rewards', async () => {
  const event = { rewardIds: ['oxygen'] };
  const snapshot = {
    wallet: [{ id: 'plant9' }], pending: [{ rewardId: 'pot10' }],
    monthlyRewards: [{ rewardId: 'shovel' }],
    harvest: { requirements: [{ plantId: 'plant2' }], rewards: [{ id: 'gemstone' }] },
    round: { revealed: { 0: 'plant8', 1: null } }, lastSpin: { symbols: ['7', 'pot10'] }
  };
  assert.deepEqual(new Set(stateAssetIds(event, snapshot)),
    new Set(['oxygen', 'plant9', 'pot10', 'shovel', 'plant2', 'gemstone', 'plant8']));
  let requested;
  const assets = await resolveStateAssets(event, snapshot, { oxygen: { image: 'cached' } }, async ids => {
    requested = ids;
    return Object.fromEntries(ids.map(id => [id, { image: `https://example.com/${id}.png` }]));
  });
  assert.equal(requested.includes('oxygen'), false);
  assert.equal(resolveItemImage('plant9', assets), 'https://example.com/plant9.png');
  const next = await resolveStateAssets(event, { wallet: [{ id: 'plant18' }] }, assets,
    async ids => {
      assert.deepEqual(ids, ['plant18']);
      return { plant18: { image: 'https://example.com/plant18.png' } };
    });
  assert.equal(resolveItemImage('plant18', next), 'https://example.com/plant18.png');
});
