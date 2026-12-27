import test from 'node:test';
import assert from 'node:assert/strict';
import { newBoard, collect, suction, width, height, settle, beltPosition, lap } from './games/sandBoard.js';

test('only exposed matching grains fit, up to remaining capacity', () => {
  const board = newBoard();
  const row = board.columns[0];
  const bin = {color:row.at(-1),left:1};
  assert.equal(collect(board, {color:99,left:3}, 0), -1);
  assert.equal(collect(board, bin, 0), 0);
  assert.equal(bin.left,0);
  assert.equal(row.at(-1), -1);
  assert.equal(collect(board,bin,0), -1);
  assert.equal(board.remaining,width*height-1);
});

test('grains slide sideways, descend one cell per step and stop at floor', () => {
  const board = newBoard();
  for (const column of board.columns) column.fill(-1);
  board.columns[0][height-3] = 2;
  board.columns[0][height-2] = 3;
  board.columns[0][height-1] = 4;
  board.moving = true;
  settle(board);
  assert.equal(board.columns[1][height-1],3);
  assert.equal(board.columns[0][height-2],2);
  assert.equal(board.columns[0][height-1],4);
  settle(board);
  assert.equal(board.columns[0][height-2],2);
  settle(board);
  assert.equal(board.moving,false);
});

test('belt moves at constant speed and wraps only fully outside the frame', () => {
  let previous = beltPosition(0,0,4);
  for(let t=1;t<=lap;t++) {
    const x = beltPosition(t,0,4);
    if (x<previous) assert.ok(previous>width*1.075 && x < -width*.075);
    else assert.ok(Math.abs(x-previous-width*1.16/lap)<1e-10);
    previous=x;
  }
});

test('1000 distinct, solvable paintings with increasing challenge', () => {
  const pictures = new Set();
  let previous = newBoard();
  for (let level=1; level<=1000; level++) {
    const board = newBoard(level);
    pictures.add(board.columns.map(c=>c.join('')).join(''));
    assert.equal(new Set(board.tray.map(b => b.color)).size, 6+Math.floor((level-1)/200));
    assert.ok(board.slots <= previous.slots && board.tray.length >= previous.tray.length);
    previous = board;
    const counts = Array(10).fill(0);
    for (const column of board.columns) for (const c of column) counts[c]++;
    for (const bin of board.tray) counts[bin.color]-=bin.left;
    assert.ok(counts.every(n=>n===0));
    if (level!==1 && level%100!==0) continue;
    // Drain exposed grains, then let gravity refill the floor.
    const bins = Array.from({length:10},(_,i)=>board.tray.filter(b=>b.color===i));
    while (board.remaining) {
      const before = board.remaining;
      for(let x=0;x<width;x++) {
        const color = board.columns[x][height-1];
        if (color<0) continue;
        const bin = bins[color].find(b=>b.left);
        assert.equal(collect(board,bin,x),x);
      }
      while (board.moving) settle(board);
      assert.ok(board.remaining<before);
    }
    assert.ok(board.tray.every(bin => bin.left === 0));
  }
  assert.equal(pictures.size,1000);
});

test('fine sand intake scales with density and respects capacity', () => {
  const board = newBoard();
  for (const c of board.columns) c[height-1]=2;
  const bin={color:2,left:19};
  suction(board,bin,30);
  assert.equal(bin.left,3);
  suction(board,bin,70);
  assert.equal(bin.left,0);
  assert.equal(board.remaining,width*height-19);
});

import { progress, perMap } from './games/sandMap.js';

test('map migrates old progress, unlocks in order and retains the highest cleared level', t => {
  const store = new Map([['terrarium.sand.level.v1','10']]);
  globalThis.localStorage = {getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)};
  t.after(()=>{delete globalThis.localStorage;});
  const campaign = progress();
  assert.equal(campaign.current(),10);
  campaign.finish(11);
  assert.equal(campaign.current(),10);
  campaign.finish(10);
  campaign.finish(2);
  assert.equal(progress().current(),perMap+1);
  for(let n=11;n<=1000;n++) campaign.finish(n);
  assert.equal(progress().current(),1000);
  assert.equal(progress().read(),1000);
});

test('demo allows every level without unlocking the live campaign', t => {
  const store = new Map();
  globalThis.localStorage = {getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)};
  t.after(()=>{delete globalThis.localStorage;});
  const demo = progress(true);
  for (let i=1;i<=1000;i++) assert.ok(demo.canEnter(i));
  demo.finish(1000);
  assert.equal(progress(true).read(),1);
  assert.equal(progress(true).isDone(999),false);
  assert.equal(progress().canEnter(2),false);
  assert.equal(progress().read(),0);
});

import {devWallet,sandRewards} from './games/sandRewards.js';
test('DEV rewards: milestone stacking, replay and native retries', async () => {
  const wallet=devWallet();
  assert.deepEqual(await wallet.award(1),{oxygen:100});
  assert.equal(await wallet.award(1),null);
  assert.deepEqual(await wallet.award(1000),{oxygen:550,gemstone:2,fertilizer:1,ticket:1});
  assert.equal(wallet.totals().oxygen,650);
  assert.deepEqual(sandRewards(100),{oxygen:100,gemstone:2,fertilizer:1,ticket:1,sticker7:1});
  assert.equal(sandRewards(200).sticker7,undefined);
  assert.equal(sandRewards(499).animal4,undefined);
  assert.deepEqual(await wallet.award(500),{oxygen:300,gemstone:2,fertilizer:1,ticket:1,animal4:1});
  assert.equal(await wallet.award(500),null);
  assert.equal(wallet.totals().animal4,1);
  assert.throws(()=>sandRewards(1001));
  let calls=0;
  const native=devWallet({postMessage:async ({level})=>{
    if (++calls===1) throw Error('offline');
    return {level,granted:true,items:{oxygen:123}};
  }});
  await assert.rejects(native.award(2));
  assert.deepEqual(await native.award(2),{oxygen:123});
  assert.equal(await native.award(2),null);
  assert.equal(calls,2);
});

import {connectSand} from './games/sandRewards.js';
test('signed-in maps isolate users, ignore demo progress and require native confirmation',async()=>{
  const campaignId='sand-2026-12';
  const user=n=>({postMessage:async({action,payload})=>{
    assert.equal(payload.campaignId,campaignId);
    if(action==='getContext') return {campaignId,sandCompleted:n};
    assert.deepEqual(payload,{eventId:'sand',campaignId,level:n+1});
    return {campaignId,sandCompleted:n+1,sandLevel:n+1,sandGranted:true,sandItems:{oxygen:100}};
  }});
  const a=await connectSand(user(9),campaignId), b=await connectSand(user(0),campaignId);
  assert.equal(a.campaign.current(),10);
  await assert.rejects(a.award(11));
  assert.deepEqual(await a.award(10),{oxygen:100});
  assert.equal(await a.award(10),null);
  assert.equal(a.campaign.current(),11);
  assert.equal(b.campaign.current(),1);
  await assert.rejects(connectSand({postMessage:async()=>({})},campaignId));
  const failed=await connectSand({postMessage:async({action})=>action==='getContext'?{campaignId,sandCompleted:0}:{}},campaignId);
  await assert.rejects(failed.award(1));
  assert.equal(failed.campaign.current(),1);
});
