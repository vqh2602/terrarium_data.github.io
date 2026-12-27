import { sfx } from '../sfx.js';
import { lap } from './sandBoard.js';

// One reusable loop per material. Generate at the device sample rate only
// after a gesture, and vary gain from physics rather than sounding every grain.
function layer(ctx, kind) {
  const rate = ctx.sampleRate;
  const length = Math.round(rate*lap/1000);
  const buffer = ctx.createBuffer(1,length,rate);
  const samples = buffer.getChannelData(0);
  let low = 0, mid = 0, grit = 0;
  const slow = 1-Math.exp(-2*Math.PI*450/rate);
  const fast = 1-Math.exp(-2*Math.PI*2600/rate);
  const decay = Math.exp(-1/(rate*.002));
  for (let i=0; i<length; i++) {
    const phase = i/length;
    const noise = Math.random()*2-1;
    low += slow*(noise-low);
    mid += fast*(noise-mid);
    if (kind === 'belt') {
      const roller = (phase*24)%1;
      samples[i] = .12*Math.sin(2*Math.PI*phase*408) + .42*low +
        Math.exp(-roller*32)*(.5*mid+.22*Math.sin(roller*220));
    } else if (kind === 'intake') {
      samples[i] = (mid-low)*(.85+.12*Math.sin(2*Math.PI*phase*17));
    } else {
      grit = Math.random()<700/rate ? Math.random() : grit*decay;
      samples[i] = (.19+grit)*(noise-mid)*.65;
    }
    samples[i] *= Math.min(1,i/128,(length-1-i)/128);
  }
  const source = ctx.createBufferSource();
  const gain = ctx.createGain();
  gain.gain.value = 0;
  source.buffer = buffer;
  source.loop = true;
  source.connect(gain);
  gain.connect(ctx.destination);
  source.start();
  return {source, volume: gain.gain};
}

export function createSandAudio() {
  let layers, ctx, running = false, unlocked = false;
  function stop() {
    if (!layers) return;
    for (const {source,volume} of layers) {
      volume.setTargetAtTime(0,ctx.currentTime,.006);
      source.stop(ctx.currentTime+.04);
    }
    layers = null;
  }
  function sync() {
    if (!running || document.hidden || sfx.muted || !unlocked) return stop();
    if (layers) return;
    ctx = sfx._ensure();
    if (!ctx?.createBufferSource) return;
    layers = ['belt','intake','sand'].map(kind=>layer(ctx,kind));
    layers[0].volume.setTargetAtTime(.075,ctx.currentTime,.08);
  }
  function unlock() {
    unlocked = true;
    if (ctx?.state === 'suspended' && !sfx.muted) ctx.resume().catch(()=>{});
    sync();
  }
  for (const event of ['pointerdown','touchend','keydown','click']) {
    document.addEventListener(event,unlock,{capture:true, passive:true});
  }
  document.addEventListener('visibilitychange',sync);
  window.addEventListener('pagehide',stop);
  window.addEventListener('pageshow',sync);
  sfx.onMuteChange = sync;
  return {
    run(value) { running = value; sync(); },
    motion(taken, falling) {
      if (!layers) return;
      const now = ctx.currentTime;
      const intake = layers[1].volume;
      const sand = layers[2].volume;
      if (taken) {
        intake.setTargetAtTime(.11+.07*Math.min(1,taken/32),now,.012);
        intake.setTargetAtTime(0,now+.045,.055);
      }
      if (falling) {
        sand.setTargetAtTime(.06+.09*Math.min(1,falling/500),now,.024);
        sand.setTargetAtTime(0,now+.06,.09);
      }
    }
  };
}
