const artHeight = 42;
export const density = 4;
export const width = 54*density, height = artHeight*density;
export const palette = ['#50cafa','#ffcf44','#fff2cd','#69403b','#ed5050','#78c944','#b47af5','#305ec6','#ff92bf','#ff8929'];

// Pixel painting, sampled once. The last grain of each column faces the belt.
function pixel(x, y) {
  const oval = (cx, cy, rx, ry) => ((x-cx)/rx)**2 + ((y-cy)/ry)**2 <= 1;
  let color = oval(43, 8, 5, 5) ? 1 : 0;
  if (oval(7, 9, 7, 2) || oval(6, 7, 3, 3) || oval(50, 14, 7, 2)) color = 2;
  if (y >= 30 + 2*Math.sin(x/5)) color = 5;
  if (y >= 35 && Math.abs(x-27-3*Math.sin((y-35)/3)) < y-31) color = 1;
  for (const cx of [6, 46]) {
    if (x === cx && y >= 29 && y <= 35) color = 3;
    if (oval(cx, 26, 5, 6)) color = 5;
  }
  const dx = Math.abs(x-27);
  if (y >= 18 && y <= 35 && dx <= 11) {
    color = dx === 11 || y === 35 ? 3 : 2;
    if (oval(27, 30, 4, 5) || (dx <= 4 && y >= 30)) color = 3;
    if (oval(34, 27, 2, 2) || oval(20, 27, 2, 2) || (x === 29 && y === 31)) color = 1;
  }
  if (oval(27, 21, 17, 17) && y <= 21) {
    color = y === 21 || !oval(27, 21, 16, 16) ? 3 : 4;
    if (oval(23, 10, 3, 3) || oval(16, 17, 2, 2) ||
        oval(34, 14, 3, 3) || oval(26, 18, 2, 2)) color = 2;
  }
  if (y >= 34 && color === 5 && (x*17+y*13)%31 === 0) color = y%2 ? 2 : 4;
  return color;
}

export const maxLevel = 1000;
export const scenes = ['Ngôi nhà nấm','Hải đăng','Khinh khí cầu','Hoa mặt trời','Thuyền buồm','Đỉnh tuyết'];

function landscape(x, y, level, colors) {
  if (level === 1) return pixel(x,y);
  const scene = (level-1)%scenes.length;
  const variant = Math.floor((level-1)/scenes.length);
  const u = x - (22 + variant%11);
  const d = Math.abs(u);
  const v = y - (variant%5-2);
  const disk = (a,b,r) => a*a+b*b <= r*r;
  const sea = scene === 1 || scene === 4;
  const accent = colors > 6 ? 6 + variant%(colors-6) : 4;
  let c = scene === 0 ? pixel(u+27,v) : 0;
  if (scene) {
    if (disk(x-(variant%2 ? 8 : 45),y-8,5)) c = 1;
    if (disk(x-8,y-15,3) || (Math.abs(x-8)<8 && Math.abs(y-16)<2)) c = 2;
    if (y >= 28 + Math.floor(2*Math.sin((x+variant)/6))) c = sea ? (colors>7 ? 7 : 3) : 5;
    if (scene === 1) {
      if (v>=12 && v<=32 && d<=3+Math.floor((v-12)/6)) c = v%8<4 ? accent : 2;
      if (v>=8 && v<=12 && d<=4) c = d===4 ? 3 : 1;
      if (v>=3 && v<=8 && d<=v-3) c = 4;
      if (v>=27 && v<=32 && d<=1) c = 3;
    } else if (scene === 2) {
      if (disk(u,v-13,11) || (v>=13 && v<=26 && d<=15-v/2)) c = d<3 ? 1 : d<7 ? accent : 4;
      if (v>=26 && v<=29 && d===2) c = 3;
      if (v>=29 && v<=32 && d<=3) c = 3;
    } else if (scene === 3) {
      if (v>=15 && v<=33 && (d<=1 || disk(d-5,v-29+Math.floor(d/2),4))) c = 5;
      if (Math.hypot(u,v-15)<11+2*Math.cos(10*Math.atan2(v-15,u))) c = 1;
      if (disk(u,v-15,6)) c = 3;
    } else if (scene === 4) {
      if (v>=5 && v<=27 && u===0) c = 3;
      if (v>=6 && v<=24 && d>0 && d<(v-4)*.8) c = u<0 ? 2 : accent;
      if (v>=26 && v<=31 && d<42-v) c = v===26 ? 1 : 4;
    } else {
      if (v>=5+d && v<=32) c = v<14+Math.round(2*Math.cos(u)) ? 2 : u<0 ? 3 : accent;
      if (v>=19+Math.abs(d-16) && v<=33) c = 5;
    }
  }
  // Curved sediment layers become thinner as the campaign progresses.
  const depth = 4 + Math.floor((level-1)/100);
  const wave = Math.round(1.5*Math.sin((x+variant)/5)+Math.sin((x-variant)/3));
  if (y >= artHeight-depth+wave) {
    const band = Math.floor((y-artHeight+depth-wave)/(level<300 ? 3 : level<700 ? 2 : 1));
    return (band + level + Math.floor(x/(7+variant%8)))%colors;
  }
  return c;
}

export function newBoard(level = 1) {
  if (!Number.isInteger(level) || level<1 || level>maxLevel) throw RangeError('Invalid sand level');
  const colors = 6 + Math.floor((level-1)/200);
  const slots = level<=350 ? 4 : level<=750 ? 3 : 2;
  const binCount = 18 + Math.floor((level-1)/80);
  const counts = Array(colors).fill(0);
  const columns = Array.from({length: width}, (_, x) =>
    Int8Array.from({length: height}, (_, y) => {
      const color = landscape(Math.floor(x/density), Math.floor(y/density), level, colors);
      counts[color]++;
      return color;
    }));
  // Add small sky accents for any colors absent from this scene.
  counts.forEach((n, color) => {
    if (n) return;
    for (const x of [2+color*4,3+color*4,4+color*4]) {
      const y = x === 3+color*4 ? 2 : 1;
      counts[columns[x][y]]--;
      columns[x][y] = color;
      counts[color]++;
    }
  });
  // Split capacity proportionally, keeping even the rarest color playable.
  const parts = counts.map(n => Number(n>0));
  for (let i = parts.filter(Boolean).length; i < binCount; i++) {
    const sizes = counts.map((n, c) => n ? n / parts[c] : 0);
    parts[sizes.indexOf(Math.max(...sizes))]++;
  }
  const tray = [];
  for (let i = 0; i < Math.max(...parts); i++) {
    counts.forEach((n, color) => {
      if (i < parts[color]) tray.push({color, left: Math.floor(n/parts[color]) + Number(i < n%parts[color])});
    });
  }
  return {columns, tray, slots, level, phase: 0, moving: false, remaining: width*height};
}

// Fixed grid, -1 means air. Bottom-up traversal moves a grain at most one
// cell per step. Alternate the sweep so slopes don't drift to one side.
export function settle(board) {
  if (!board.moving) return 0;
  let moved = 0;
  const grid = board.columns;
  const phase = ++board.phase;
  board.moving = false;
  for (let y=height-2; y>=0; y--) {
    const dir = (phase+y)%2 ? 1 : -1;
    for (let x=dir>0 ? 0 : width-1; x>=0 && x<width; x+=dir) {
      const grain = grid[x][y];
      if (grain < 0) continue;
      let target = x;
      if (grid[x][y+1] !== -1) {
        // Slip down either side of a supported grain into a lower pocket.
        const side = (x*13+y*7+phase)%5 < 2 ? -1 : 1;
        if (grid[x+side]?.[y+1] === -1) target += side;
        else if (grid[x-side]?.[y+1] === -1) target -= side;
        else continue;
      }
      moved++;
      grid[target][y+1] = grain;
      grid[x][y] = -1;
      board.moving = true;
    }
  }
  return moved;
}

// A bin draws only from the exposed bottom row within its mouth.
const mouth = [0];
for (let dx=1; dx<=density*3; dx++) mouth.push(-dx, dx);

export function collect(board, bin, center) {
  if (!bin.left) return -1;
  for (const delta of mouth) {
    const x = center+delta;
    if (board.columns[x]?.[height-1] !== bin.color) continue;
    board.columns[x][height-1] = -1;
    board.remaining--;
    bin.left--;
    board.moving = true;
    return x;
  }
  return -1;
}

// Scale throughput with grain count without spawning a DOM node per grain.
export function suction(board, bin, center) {
  let first = -1;
  for (let i=0; i<density*density; i++) {
    const x = collect(board,bin,center);
    if (x<0) break;
    if (first<0) first=x;
  }
  return first;
}

export const lap = 3456;
export function beltPosition(ms, slot, slots) {
  const padding = width*.08;
  const distance = width+2*padding;
  return ((ms/lap + slot/slots + padding/distance)%1)*distance-padding;
}
