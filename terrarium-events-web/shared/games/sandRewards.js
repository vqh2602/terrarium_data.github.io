import { maxLevel } from './sandBoard.js';
import { catalog } from '../config.js';

export function sandRewards(level) {
  if (!Number.isInteger(level) || level<1 || level>maxLevel) throw RangeError('Invalid sand level');
  const items = {oxygen:100+50*Math.floor((level-1)/100)};
  if (level%5===0) items.gemstone = 2;
  if (level%10===0) items.fertilizer = 1;
  if (level%50===0) items.ticket = 1;
  if (level===100) items.sticker7 = 1;
  if (level===500) items.animal4 = 1;
  return items;
}

export function rewardText(items) {
  return Object.entries(items).map(([id,n])=>catalog[id] ? catalog[id].icon+' '+catalog[id].name+' × '+n : id+' × '+n).join(' · ');
}

// Preview balances are derived from unique receipts, never credited to a real garden.
export function devWallet(bridge = globalThis.webkit?.messageHandlers?.sandDev) {
  const key = 'terrarium.sand.dev.rewards.v1';
  let receipts = {};
  try {
    receipts = bridge ? globalThis.sandDevReceipts || {} : JSON.parse(localStorage.getItem(key)) || {};
  } catch { /* In-memory preview */ }
  function totals() {
    const sum = {};
    for (const items of Object.values(receipts)) {
      for (const [id,n] of Object.entries(items)) {
        if (Object.hasOwn(catalog,id) && Number.isSafeInteger(n)) sum[id]=(sum[id]||0)+n;
      }
    }
    return sum;
  }
  return {
    totals,
    async award(level) {
      const items = sandRewards(level);
      if (receipts[level]) return null;
      if (bridge) {
        const reply = await bridge.postMessage({level});
        if (!reply?.items || reply.level !== level) throw Error('Invalid DEV receipt');
        receipts[level] = reply.items;
        return reply.granted ? reply.items : null;
      }
      receipts[level] = items;
      try { localStorage.setItem(key,JSON.stringify(receipts)); } catch {}
      return items;
    }
  };
}

// A connected game never reads preview storage. Only an authenticated reply
// may advance the map, including after a lost response or a second device win.
export async function connectSand(bridge, campaignId) {
  const send = (action, fields = {}) => bridge.postMessage({
    version:2, action, payload:{eventId:'sand',campaignId,...fields}
  });
  const valid = n => Number.isInteger(n) && n>=0 && n<=maxLevel;
  const initial = await send('getContext');
  if (initial?.campaignId!==campaignId || !valid(initial.sandCompleted)) throw Error('Missing sand progress');
  let completed = initial.sandCompleted;
  let claimed = initial.sandSticker7Claimed === true;
  const campaign = {
    stickerClaimed:()=>claimed,
    read:()=>completed,
    current:()=>Math.min(maxLevel,completed+1),
    canEnter:n=>valid(n) && n>0 && n<=completed+1,
    isDone:n=>n<=completed
  };
  return {campaign, async award(level) {
    if (!campaign.canEnter(level)) throw Error('Locked level');
    if (campaign.isDone(level)) return null;
    const result = await send('completeSandLevel',{level});
    if (result?.campaignId!==campaignId || !valid(result.sandCompleted) ||
        result.sandCompleted<level || result.sandLevel!==level ||
        typeof result.sandGranted!=='boolean' || (result.sandGranted && !result.sandItems)) {
      throw Error('Unconfirmed completion');
    }
    completed = result.sandCompleted;
    claimed ||= result.sandSticker7Claimed === true || !!result.sandItems?.sticker7;
    return result.sandGranted ? result.sandItems : null;
  }};
}
