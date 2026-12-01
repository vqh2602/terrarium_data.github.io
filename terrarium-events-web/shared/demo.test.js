import test from 'node:test';
import assert from 'node:assert/strict';
import { createDemo } from './demo.js';
import { getSlotSpinCost } from './config.js';
test('slot gives 1 free spin per day, then spends level-scaled oxygen and retries are idempotent', async () => {
 const call = createDemo(() => 0, { level: 12, oxygenBalance: 1500 });
 const a = await call('spin', { requestId: 'a' });
 assert.equal(a.spins, 0);
 assert.equal(a.oxygenBalance, 1500);
 assert.equal(a.lastSpin.oxygenCost, 0);
 assert.equal((await call('spin', { requestId: 'a' })).spins, a.spins);
 // Second spin (level 12 -> 580 oxygen)
 const b = await call('spin', { requestId: 'b' });
 assert.equal(b.oxygenBalance, 920);
 assert.equal(b.lastSpin.oxygenCost, 580);
 // Third spin (level 12 -> 580 oxygen, leaves 340 oxygen)
 const c = await call('spin', { requestId: 'c' });
 assert.equal(c.oxygenBalance, 340);
 // Fourth spin fails due to insufficient oxygen (340 < 580)
 await assert.rejects(call('spin', { requestId: 'd' }));
 const won = await call('claimReward', {eventId:'slot',rewardId:a.pending[0].id});
 assert.equal(won.wallet.length, 1);
 await assert.rejects(call('claimReward', {eventId:'slot',rewardId:a.pending[0].id}));
});
test('slot oxygen cost is 500 for lv1-10 and scales exponentially from lv11+', () => {
 assert.equal(getSlotSpinCost(1), 500);
 assert.equal(getSlotSpinCost(10), 500);
 assert.equal(getSlotSpinCost(11), 540);
 assert.equal(getSlotSpinCost(12), 580);
 assert.equal(getSlotSpinCost(100), 509460);
 assert.ok(getSlotSpinCost(15) > getSlotSpinCost(12));
 assert.ok(getSlotSpinCost(20) > getSlotSpinCost(15));
});
test('milestones reject unmet and duplicate claims', async () => {
 const call = createDemo();
 await assert.rejects(call('claimReward', {eventId:'oxygen',milestone:10000}));
 await assert.rejects(call('claimReward', {eventId:'level',milestone:50}));
 const s = await call('claimReward', {eventId:'level',milestone:5}); assert.equal(s.wallet.length,1);
 await assert.rejects(call('claimReward', {eventId:'level',milestone:5}));
});
test('daily is limited to once per day', async () => {
 const call = createDemo(); const s = await call('checkIn'); assert.equal(s.day,1);
 await assert.rejects(call('checkIn'));
});
test('match uses 16 tiles (4x4), hides secret board, stops at first pair', async () => {
 const call = createDemo(() => .999); const s = await call('startRound');
 assert.equal(s.round.board, undefined);
 assert.equal(s.round.attempts, 2);
 await assert.rejects(call('startRound'));
 await call('revealTile', {roundId:s.round.id,index:15});
 await assert.rejects(call('revealTile', {roundId:s.round.id,index:16}));
 await assert.rejects(call('revealTile', {roundId:s.round.id,index:15}));
 await call('revealTile', {roundId:s.round.id,index:14});
 await call('revealTile', {roundId:s.round.id,index:0});
 const won = await call('revealTile', {roundId:s.round.id,index:4});
 assert.equal(won.round.ended,true); assert.equal(won.pending.length,1);
 await assert.rejects(call('revealTile',{roundId:s.round.id,index:8}));
});
test('match distinguishes oxygen_1000 from oxygen_2000 and grants 2000 on match', async () => {
 const call = createDemo(() => .999, { oxygenBalance: 1000 });
 const s = await call('startRound');
 // Index 2 is oxygen_1000, index 3 is oxygen_2000 -> must NOT match
 await call('revealTile', { roundId: s.round.id, index: 2 });
 const miss = await call('revealTile', { roundId: s.round.id, index: 3 });
 assert.equal(miss.round.ended, false);
 assert.equal(miss.pending.length, 0);
 // Index 7 and index 3 are both oxygen_2000 -> must match and grant 2000 oxygen
 await call('revealTile', { roundId: s.round.id, index: 7 });
 const won = await call('revealTile', { roundId: s.round.id, index: 3 });
 assert.equal(won.round.ended, true);
 assert.equal(won.pending[0].rewardId, 'oxygen');
 assert.equal(won.pending[0].quantity, 2000);
 const claimed = await call('claimReward', { eventId: 'match', rewardId: won.pending[0].id });
 assert.equal(claimed.oxygenBalance, 3000);
});
test('match ends after two failed pairs and allows paid oxygen round', async () => {
 const call=createDemo(()=>.999, { level: 12, oxygenBalance: 700 }); const s=await call('startRound');
 assert.equal(s.oxygenBalance, 700);
 for (const index of [0,1,2,3]) await call('revealTile',{roundId:s.round.id,index});
 const end=await call('getContext'); assert.equal(end.round.ended,true); assert.equal(end.round.attempts,0); assert.equal(end.pending.length,0);
 const paid = await call('startRound', { requestId: 'm-paid-1' });
 assert.equal(paid.oxygenBalance, 120);
 assert.equal(paid.round.attempts, 2);
 assert.equal(paid.round.oxygenCost, 580);
 for (const index of [0,1,2,3]) await call('revealTile',{roundId:paid.round.id,index});
 await assert.rejects(call('startRound', { requestId: 'm-paid-2' }));
});
test('monthly generates 30 rewards covering all 5 types and supports VIP x2 check-in', async () => {
 const call = createDemo(Math.random, { monthKey: '2026-11', isVIP: true });
 const ctx = await call('getContext', { eventId: 'monthly' });
 assert.equal(ctx.monthlyRewards.length, 30);
 const types = new Set(ctx.monthlyRewards.map(r => r.rewardId));
 for (const id of ['oxygen', 'gemstone', 'ticket', 'fertilizer', 'shovel']) {
  assert.equal(types.has(id), true, `Missing ${id}`);
 }
 const firstReward = ctx.monthlyRewards[0];
 const claimed = await call('monthlyCheckIn', { eventId: 'monthly', requestId: 'm-1' });
 assert.equal(claimed.monthlyDay, 1);
 assert.equal(claimed.monthlyCheckedToday, true);
 assert.equal(claimed.wallet[0].quantity, firstReward.quantity * 2);
 assert.equal((await call('monthlyCheckIn', { eventId: 'monthly', requestId: 'm-1' })).monthlyDay, 1);
 await assert.rejects(call('monthlyCheckIn', { eventId: 'monthly', requestId: 'm-2' }));
});
test('non-VIP monthly rewards exclude gemstone, ticket, and shovel', async () => {
 const call = createDemo(Math.random, { monthKey: '2026-11', isVIP: false });
 const ctx = await call('getContext', { eventId: 'monthly' });
 assert.equal(ctx.monthlyRewards.length, 30);
 const disallowed = new Set(['gemstone', 'ticket', 'shovel']);
 for (const r of ctx.monthlyRewards) {
  assert.equal(disallowed.has(r.rewardId), false, `Unexpected non-VIP reward: ${r.rewardId}`);
 }
});
