import { maxLevel } from './sandBoard.js';
import { catalog } from '../config.js';

export function sandRewards(level) {
  if (!Number.isInteger(level) || level<1 || level>maxLevel) throw RangeError('Invalid sand level');
  const items = {oxygen:100+50*Math.floor((level-1)/100)};
  if (level%5===0) items.gemstone = 2;
  if (level%10===0) items.fertilizer = 1;
  if (level%50===0) items.ticket = 1;
  return items;
}

export function rewardText(items) {
  return Object.entries(items).map(([id,n])=>catalog[id].icon+' '+catalog[id].name+' × '+n).join(' · ');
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
