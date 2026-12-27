import test from 'node:test';
import assert from 'node:assert/strict';
import { createSandAudio } from './games/sandAudio.js';
import { sfx } from './sfx.js';

test('sand audio follows gestures, intake, gravity, mute, visibility and completion', t => {
  const sources = [];
  const gains = [];
  globalThis.document = new EventTarget();
  globalThis.window = new EventTarget();
  window.AudioContext = class {};
  t.after(() => {
    delete globalThis.window;
    delete globalThis.document;
    sfx.ctx = null;
    delete sfx.onMuteChange;
  });
  sfx.ctx = {
    sampleRate: 44100, currentTime: 1,
    createBuffer(_, length) {
      const data = new Float32Array(length);
      return {getChannelData:()=>data};
    },
    createBufferSource() {
      const source = {connect(){}, start(){}, stop(){this.stopped=true;}};
      sources.push(source);
      return source;
    },
    createGain() {
      const targets = [];
      gains.push(targets);
      return {gain:{setTargetAtTime(value){targets.push(value);}},connect(){}};
    }
  };
  const audio = createSandAudio();
  audio.run(true);
  assert.equal(sources.length,0);
  document.dispatchEvent(new Event('pointerdown'));
  document.dispatchEvent(new Event('click'));
  assert.equal(sources.length,3);
  for (const source of sources) {
    const data = source.buffer.getChannelData(0);
    assert.ok(data.some(v=>Math.abs(v)>.1));
    assert.ok(data.every(v=>Number.isFinite(v) && Math.abs(v)<=1));
  }
  assert.ok(gains[0][0]>0);
  audio.motion(12,0);
  assert.ok(gains[1][0]>0);
  assert.equal(gains[2].length,0);
  audio.motion(0,100);
  assert.ok(gains[2][0]>0);
  sfx.toggle();
  assert.ok(sources.every(s=>s.stopped));
  sfx.toggle();
  assert.equal(sources.length,6);
  document.hidden=true;
  document.dispatchEvent(new Event('visibilitychange'));
  assert.ok(sources.every(s=>s.stopped));
  document.hidden=false;
  document.dispatchEvent(new Event('visibilitychange'));
  assert.equal(sources.length,9);
  audio.run(false);
  assert.ok(sources.every(s=>s.stopped));
});
