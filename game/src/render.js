// Kebun Empat Musim — everything the player sees. One job: draw the world
// on the canvas. Layout rectangles are exported so input can hit-test them.

import {
  CROPS,
  CROP_BY_KEY,
  GRID_COLS,
  GRID_ROWS,
  SEASONS,
  VIEW_W,
  VIEW_H,
} from './config.js';
import {
  dayInSeason,
  harvestValue,
  isMarketDay,
  isMature,
  isThirsty,
  isYearOver,
  seasonIndexOf,
  seasonOf,
  sellPriceToday,
  stageOf,
} from './world.js';

// ---- layout (shared with input.js) ---------------------------------------

const BED_W = 190;
const BED_H = 104;
const BED_GAP_X = 14;
const BED_GAP_Y = 10;
const GRID_X = 35;
const GRID_Y = 86;

export const LAYOUT = {
  beds: [],
  tools: [],
  seedPackets: [],
  harvestRows: [],
  sellAll: { x: 884, y: 622, w: 196, h: 24 },
  endDay: { x: 1104, y: 566, w: 152, h: 62 },
  messageBar: { x: 24, y: 650, w: 1232, h: 58 },
};

for (let r = 0; r < GRID_ROWS; r++) {
  for (let c = 0; c < GRID_COLS; c++) {
    LAYOUT.beds.push({
      x: GRID_X + c * (BED_W + BED_GAP_X),
      y: GRID_Y + r * (BED_H + BED_GAP_Y),
      w: BED_W,
      h: BED_H,
    });
  }
}

const TOOL_NAMES = ['can', 'shovel', 'basket'];
TOOL_NAMES.forEach((id, i) => {
  LAYOUT.tools.push({ id, x: 24 + i * 88, y: 566, w: 80, h: 74 });
});

CROPS.forEach((crop, i) => {
  const x = 320 + i * 60;
  LAYOUT.seedPackets.push({
    key: crop.key,
    x, y: 566, w: 56, h: 74,
    buy: { x: x + 30, y: 566, w: 26, h: 22 },
  });
});

CROPS.forEach((crop, i) => {
  LAYOUT.harvestRows.push({ key: crop.key, x: 884, y: 566 + i * 0, w: 196, h: 0 });
});

// ---- small drawing helpers ------------------------------------------------

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, size, color, weight = '600', align = 'left') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px "Segoe UI", Verdana, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

function soilColor(moisture) {
  if (moisture >= 3) return '#5a3d24';
  if (moisture === 2) return '#6e4a2c';
  if (moisture === 1) return '#8a6238';
  return '#a9805a';
}

// ---- plants ----------------------------------------------------------------

function drawLeaves(ctx, cx, baseY, size, color, count, spread) {
  ctx.fillStyle = color;
  for (let i = 0; i < count; i++) {
    const a = -Math.PI / 2 + (i - (count - 1) / 2) * spread;
    const len = size * (0.8 + 0.2 * ((i * 37) % 3) / 2);
    const ex = cx + Math.cos(a) * len;
    const ey = baseY - Math.abs(Math.sin(a)) * len * 0.9;
    ctx.beginPath();
    ctx.ellipse((cx + ex) / 2, (baseY + ey) / 2, len * 0.32, len * 0.5, a, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawFruit(ctx, cx, cy, r, color, glow) {
  if (glow) {
    const g = ctx.createRadialGradient(cx, cy, 1, cx, cy, r * 3);
    g.addColorStop(0, 'rgba(160,210,255,0.9)');
    g.addColorStop(1, 'rgba(160,210,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.beginPath();
  ctx.arc(cx - r * 0.3, cy - r * 0.3, r * 0.28, 0, Math.PI * 2);
  ctx.fill();
}

// Draw one crop at growth stage 0..3. `t` is the animation clock (frozen
// for screenshots so renders are deterministic).
function drawPlant(ctx, crop, stage, cx, baseY, t, seedJitter) {
  const sway = Math.sin(t * 1.4 + seedJitter) * 2;
  const s = stage;
  if (crop.shape === 'root') {
    drawLeaves(ctx, cx + sway, baseY, 12 + s * 7, crop.leaf, 3 + s, 0.7);
    if (s >= 2) {
      ctx.fillStyle = crop.fruit;
      ctx.beginPath();
      ctx.arc(cx + sway, baseY - 4, 7 + s * 2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (crop.shape === 'leafy') {
    ctx.fillStyle = crop.leaf;
    for (let i = 0; i < 3 + s * 2; i++) {
      const a = (i / (3 + s * 2)) * Math.PI * 2 + seedJitter;
      const r = 9 + s * 5;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * r * 0.7 + sway, baseY - 10 - Math.sin(a) * r * 0.4, r * 0.62, 0, Math.PI * 2);
      ctx.fill();
    }
    if (s >= 3) drawFruit(ctx, cx + sway, baseY - 14, 6, crop.fruit, false);
  } else if (crop.shape === 'vine') {
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx, baseY);
    ctx.quadraticCurveTo(cx + sway, baseY - 26 - s * 12, cx + sway * 2, baseY - 40 - s * 10);
    ctx.stroke();
    drawLeaves(ctx, cx + sway, baseY - 12 - s * 8, 10 + s * 3, crop.leaf, 3, 0.9);
    if (s >= 2) {
      drawFruit(ctx, cx - 12 + sway, baseY - 26 - s * 6, 6, crop.fruit, false);
      drawFruit(ctx, cx + 13 + sway, baseY - 34 - s * 6, 6, crop.fruit, false);
    }
    if (s >= 3) drawFruit(ctx, cx + sway, baseY - 46, 7, crop.fruit, false);
  } else if (crop.shape === 'tall') {
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(cx, baseY);
    ctx.lineTo(cx + sway, baseY - 44 - s * 12);
    ctx.stroke();
    drawLeaves(ctx, cx + sway, baseY - 18 - s * 10, 14 + s * 3, crop.leaf, 4, 1.0);
    if (s >= 2) {
      ctx.fillStyle = crop.fruit;
      ctx.beginPath();
      ctx.ellipse(cx + 10 + sway, baseY - 30 - s * 6, 6, 11, 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (crop.shape === 'pumpkin') {
    drawLeaves(ctx, cx + sway, baseY - 6, 16 + s * 5, crop.leaf, 4, 0.8);
    if (s >= 2) {
      ctx.fillStyle = crop.fruit;
      ctx.beginPath();
      ctx.arc(cx + sway, baseY - 10, 9 + s * 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#c85a10';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx + sway, baseY - 18 - s * 3);
      ctx.lineTo(cx + sway, baseY - 26 - s * 3);
      ctx.stroke();
    }
  } else if (crop.shape === 'blade') {
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 3;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(cx + i * 5, baseY);
      ctx.quadraticCurveTo(cx + i * 7 + sway, baseY - 18 - s * 8, cx + i * 9 + sway, baseY - 26 - s * 10);
      ctx.stroke();
    }
    if (s >= 2) {
      ctx.fillStyle = crop.fruit;
      ctx.beginPath();
      ctx.ellipse(cx + sway, baseY - 4, 7, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (crop.shape === 'glow') {
    // Beri Kunang: blue leaves and berries that shine.
    drawLeaves(ctx, cx + sway, baseY - 8, 12 + s * 5, crop.leaf, 4, 0.8);
    if (s >= 1) {
      drawFruit(ctx, cx - 10 + sway, baseY - 22 - s * 5, 4 + s, crop.fruit, true);
      drawFruit(ctx, cx + 11 + sway, baseY - 28 - s * 5, 4 + s, crop.fruit, true);
    }
    if (s >= 3) drawFruit(ctx, cx + sway, baseY - 38, 6, crop.fruit, true);
  }
  if (s === 0) {
    // A fresh sprout: two tiny leaves only.
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, baseY);
    ctx.lineTo(cx - 5, baseY - 9);
    ctx.moveTo(cx, baseY);
    ctx.lineTo(cx + 5, baseY - 9);
    ctx.stroke();
  }
}

// ---- the watering can, drawn in the player's hand --------------------------

function drawCan(ctx, x, y, scale, tilt) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.scale(scale, scale);
  // Body
  ctx.fillStyle = '#3f7d9e';
  rr(ctx, -16, -12, 30, 24, 6);
  ctx.fill();
  ctx.fillStyle = '#356b88';
  rr(ctx, -16, -12, 30, 8, 6);
  ctx.fill();
  // Spout with rose head
  ctx.strokeStyle = '#3f7d9e';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(12, -4);
  ctx.lineTo(26, -14);
  ctx.stroke();
  ctx.fillStyle = '#2f5f78';
  ctx.beginPath();
  ctx.arc(28, -15, 5, 0, Math.PI * 2);
  ctx.fill();
  // Handle
  ctx.strokeStyle = '#2f5f78';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-14, -10);
  ctx.quadraticCurveTo(-26, -14, -22, 4);
  ctx.stroke();
  // Water drops falling from the rose
  ctx.fillStyle = '#7fc4e8';
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(30 + i * 4, -6 + i * 7, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// ---- fireflies: they gather over thirsty beds -------------------------------

function drawFireflies(ctx, state, t, rngSeed) {
  const thirsty = state.beds
    .map((b, i) => ({ b, i }))
    .filter(({ b }) => isThirsty(b));
  const spots = [];
  thirsty.forEach(({ i }) => {
    const bed = LAYOUT.beds[i];
    spots.push({ x: bed.x + bed.w / 2, y: bed.y + 18 });
  });
  // A couple of strays drift over the garden even when nothing is thirsty.
  spots.push({ x: 640, y: 130 });
  const n = spots.length * 2;
  for (let i = 0; i < n; i++) {
    const spot = spots[i % spots.length];
    const ph = rngSeed + i * 1.7;
    const x = spot.x + Math.sin(t * 0.7 + ph) * 26 + Math.cos(t * 0.31 + ph * 2) * 10;
    const y = spot.y + Math.cos(t * 0.9 + ph) * 12;
    const tw = 0.45 + 0.55 * Math.abs(Math.sin(t * 2.2 + ph));
    const g = ctx.createRadialGradient(x, y, 0.5, x, y, 9);
    g.addColorStop(0, `rgba(255, 240, 130, ${0.85 * tw})`);
    g.addColorStop(1, 'rgba(255, 240, 130, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = `rgba(255, 246, 170, ${tw})`;
    ctx.beginPath();
    ctx.arc(x, y, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ---- panels ------------------------------------------------------------------

function drawTopBar(ctx, state) {
  const season = seasonOf(state.day);
  const g = ctx.createLinearGradient(0, 0, 0, 72);
  g.addColorStop(0, season.sky);
  g.addColorStop(1, '#fdf8ec');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, 72);

  text(ctx, 'KEBUN EMPAT MUSIM', 24, 24, 24, '#2e4a1f', '800');
  text(ctx, 'Four Seasons Garden  •  tanam • siram • panen', 24, 50, 13, '#5a6b45');

  // Season calendar: four blocks, ten day-dots each, today marked.
  const calX = 470;
  const calW = 120;
  SEASONS.forEach((s, si) => {
    const x = calX + si * (calW + 6);
    const current = si === seasonIndexOf(state.day);
    ctx.fillStyle = s.color;
    ctx.globalAlpha = current ? 1 : 0.45;
    rr(ctx, x, 10, calW, 52, 8);
    ctx.fill();
    ctx.globalAlpha = 1;
    if (current) {
      ctx.strokeStyle = '#2e4a1f';
      ctx.lineWidth = 3;
      rr(ctx, x, 10, calW, 52, 8);
      ctx.stroke();
    }
    text(ctx, s.name.toUpperCase(), x + 10, 24, 13, '#ffffff', '800');
    text(ctx, `${si + 1}`, x + calW - 12, 24, 12, 'rgba(255,255,255,0.85)', '700', 'right');
    for (let d = 0; d < 10; d++) {
      const dx = x + 10 + d * 10.2;
      const dy = 48;
      const dayNo = si * 10 + d + 1;
      const isToday = dayNo === state.day;
      const isPast = dayNo < state.day;
      ctx.beginPath();
      ctx.arc(dx, dy, isToday ? 5.5 : 3.6, 0, Math.PI * 2);
      ctx.fillStyle = isToday ? '#ffd94d' : isPast ? 'rgba(255,255,255,0.95)' : 'rgba(255,255,255,0.35)';
      ctx.fill();
      if (isToday) {
        ctx.strokeStyle = '#2e4a1f';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }
  });

  // Day, coins, market badge.
  text(ctx, `Hari ${Math.min(state.day, 40)}/40`, 1075, 22, 18, '#2e4a1f', '800', 'right');
  ctx.fillStyle = '#fff3c4';
  rr(ctx, 1096, 10, 160, 26, 13);
  ctx.fill();
  ctx.strokeStyle = '#d9a400';
  ctx.lineWidth = 1.5;
  rr(ctx, 1096, 10, 160, 26, 13);
  ctx.stroke();
  // Coin purse: a gold coin drawn beside the balance.
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath();
  ctx.arc(1112, 23, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#d9a400';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  text(ctx, 'k', 1112, 24, 12, '#7a5b00', '800', 'center');
  text(ctx, `${state.coins} koin`, 1128, 23, 16, '#7a5b00', '800');
  if (isMarketDay(state.day) && !isYearOver(state)) {
    ctx.fillStyle = '#e23b2e';
    rr(ctx, 1096, 42, 160, 22, 11);
    ctx.fill();
    text(ctx, '★ HARI PASAR! ★', 1176, 53, 13, '#ffffff', '800', 'center');
  } else {
    text(ctx, `Panen: ${harvestValue(state)} koin`, 1176, 53, 12, '#5a6b45', '700', 'center');
  }
}

function drawBed(ctx, state, bedIndex, t) {
  const bed = state.beds[bedIndex];
  const r = LAYOUT.beds[bedIndex];
  const hover = state.hoverBed === bedIndex;

  ctx.fillStyle = soilColor(bed.moisture);
  rr(ctx, r.x, r.y, r.w, r.h, 10);
  ctx.fill();
  // Tilled furrows.
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 2;
  for (let i = 1; i <= 3; i++) {
    const y = r.y + (r.h / 4) * i;
    ctx.beginPath();
    ctx.moveTo(r.x + 10, y);
    ctx.lineTo(r.x + r.w - 10, y);
    ctx.stroke();
  }
  if (hover) {
    ctx.strokeStyle = '#ffd94d';
    ctx.lineWidth = 3;
    rr(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.stroke();
  }
  if (!bed.crop) {
    if (bed.moisture >= 2) {
      text(ctx, 'siap ditanam', r.x + r.w / 2, r.y + r.h / 2, 12, 'rgba(255,255,255,0.5)', '600', 'center');
    }
    return;
  }
  const crop = CROP_BY_KEY[bed.crop];
  const stage = stageOf(bed);
  const cx = r.x + r.w / 2;
  const baseY = r.y + r.h - 16;
  if (isMature(bed)) {
    ctx.strokeStyle = 'rgba(255, 217, 77, 0.9)';
    ctx.lineWidth = 3;
    rr(ctx, r.x + 3, r.y + 3, r.w - 6, r.h - 6, 8);
    ctx.stroke();
  }
  drawPlant(ctx, crop, stage, cx, baseY, t, bedIndex * 1.3);
  text(ctx, crop.name, cx, r.y + 14, 12, 'rgba(255,255,255,0.92)', '700', 'center');
  if (isMature(bed)) {
    ctx.fillStyle = '#ffd94d';
    rr(ctx, cx - 34, r.y + r.h - 24, 68, 17, 8);
    ctx.fill();
    text(ctx, 'PANEN!', cx, r.y + r.h - 15, 11, '#5a3d00', '800', 'center');
  } else if (isThirsty(bed)) {
    // A water drop drawn above the bed: this plant is thirsty.
    ctx.fillStyle = '#7fc4e8';
    ctx.beginPath();
    ctx.arc(cx + 62, r.y + 18, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx + 62, r.y + 6);
    ctx.lineTo(cx + 68, r.y + 16);
    ctx.lineTo(cx + 56, r.y + 16);
    ctx.closePath();
    ctx.fill();
    text(ctx, 'HAUS', cx + 62, r.y + 36, 10, '#bfe3f5', '800', 'center');
  } else {
    const pct = Math.round((bed.growth / crop.growDays) * 100);
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    rr(ctx, cx - 26, r.y + r.h - 22, 52, 14, 7);
    ctx.fill();
    text(ctx, `${pct}%`, cx, r.y + r.h - 14, 10, '#ffffff', '700', 'center');
  }
}

function drawTools(ctx, state) {
  text(ctx, 'PERKAKAS — di tangan:', 24, 556, 12, '#5a6b45', '800');
  const labels = { can: 'Gembor', shovel: 'Sekop', basket: 'Keranjang' };
  LAYOUT.tools.forEach((slot) => {
    const active = state.tool === slot.id;
    ctx.fillStyle = active ? '#fff3c4' : '#f4efe2';
    rr(ctx, slot.x, slot.y, slot.w, slot.h, 10);
    ctx.fill();
    ctx.strokeStyle = active ? '#d9a400' : '#c9bfa4';
    ctx.lineWidth = active ? 3 : 1.5;
    rr(ctx, slot.x, slot.y, slot.w, slot.h, 10);
    ctx.stroke();
    if (slot.id === 'can') drawCan(ctx, slot.x + 40, slot.y + 30, 1.0, -0.15);
    if (slot.id === 'shovel') {
      ctx.strokeStyle = '#8a6b3f';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(slot.x + 40, slot.y + 12);
      ctx.lineTo(slot.x + 40, slot.y + 44);
      ctx.stroke();
      ctx.fillStyle = '#9aa0a6';
      ctx.beginPath();
      ctx.moveTo(slot.x + 40, slot.y + 58);
      ctx.lineTo(slot.x + 30, slot.y + 42);
      ctx.lineTo(slot.x + 50, slot.y + 42);
      ctx.closePath();
      ctx.fill();
    }
    if (slot.id === 'basket') {
      ctx.fillStyle = '#b07a3f';
      rr(ctx, slot.x + 22, slot.y + 30, 36, 20, 6);
      ctx.fill();
      ctx.strokeStyle = '#8a5a28';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(slot.x + 40, slot.y + 30, 12, Math.PI, 0);
      ctx.stroke();
      drawFruit(ctx, slot.x + 32, slot.y + 26, 5, '#e23b2e', false);
      drawFruit(ctx, slot.x + 46, slot.y + 24, 5, '#f7d54d', false);
    }
    text(ctx, labels[slot.id], slot.x + 40, slot.y + 62, 11, '#4a3f28', '700', 'center');
    if (active) {
      // "In hand" tag sits inside the top of the slot, clear of the header.
      ctx.fillStyle = '#d9a400';
      rr(ctx, slot.x + 10, slot.y + 3, 60, 14, 7);
      ctx.fill();
      text(ctx, 'DI TANGAN', slot.x + 40, slot.y + 10, 9, '#ffffff', '800', 'center');
    }
  });
}

function drawSeedPackets(ctx, state) {
  text(ctx, 'KANTONG BENIH — klik untuk memilih • tombol + untuk beli', 320, 556, 12, '#5a6b45', '800');
  LAYOUT.seedPackets.forEach((slot) => {
    const crop = CROP_BY_KEY[slot.key];
    const count = state.seeds[slot.key] || 0;
    const selected = state.selectedSeed === slot.key;
    ctx.fillStyle = selected ? '#dff0c8' : '#f4efe2';
    rr(ctx, slot.x, slot.y, slot.w, slot.h, 8);
    ctx.fill();
    ctx.strokeStyle = selected ? '#4d8f2f' : '#c9bfa4';
    ctx.lineWidth = selected ? 3 : 1.5;
    rr(ctx, slot.x, slot.y, slot.w, slot.h, 8);
    ctx.stroke();
    // Seed packet: sprout icon top-left, buy button top-right, name and
    // count below — nothing overlaps the button.
    ctx.fillStyle = crop.leaf;
    ctx.beginPath();
    ctx.arc(slot.x + 13, slot.y + 15, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.arc(slot.x + 13, slot.y + 15, 3, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, crop.name, slot.x + 28, slot.y + 36, 9, '#4a3f28', '700', 'center');
    text(ctx, `x${count}`, slot.x + 28, slot.y + 52, 15, count > 0 ? '#2e4a1f' : '#b04a3a', '800', 'center');
    text(ctx, `${crop.seedPrice} k`, slot.x + 28, slot.y + 66, 10, '#7a6a45', '600', 'center');
    // Buy button.
    ctx.fillStyle = state.coins >= crop.seedPrice ? '#4d8f2f' : '#b9b09a';
    rr(ctx, slot.buy.x, slot.buy.y, slot.buy.w, slot.buy.h, 5);
    ctx.fill();
    text(ctx, '+', slot.buy.x + 13, slot.buy.y + 11, 14, '#ffffff', '800', 'center');
  });
}

function drawHarvest(ctx, state) {
  text(ctx, 'LACI PANEN — klik untuk jual', 884, 556, 12, '#5a6b45', '800');
  const entries = CROPS.filter((c) => (state.harvest[c.key] || 0) > 0);
  ctx.fillStyle = '#f4efe2';
  rr(ctx, 884, 566, 196, 52, 10);
  ctx.fill();
  ctx.strokeStyle = '#c9bfa4';
  ctx.lineWidth = 1.5;
  rr(ctx, 884, 566, 196, 52, 10);
  ctx.stroke();
  LAYOUT.harvestRows = [];
  if (entries.length === 0) {
    text(ctx, 'Belum ada panen.', 982, 584, 12, '#8a7a5a', '600', 'center');
    text(ctx, 'Panen tanaman matang!', 982, 604, 11, '#8a7a5a', '600', 'center');
  } else {
    // Two rows fit: with more kinds, show the first and count the rest.
    const shown = entries.length > 2 ? entries.slice(0, 1) : entries.slice(0, 2);
    shown.forEach((crop, i) => {
      const y = 584 + i * 18;
      ctx.fillStyle = crop.fruit;
      ctx.beginPath();
      ctx.arc(900, y, 5, 0, Math.PI * 2);
      ctx.fill();
      text(ctx, `${crop.name} x${state.harvest[crop.key]}`, 912, y, 12, '#4a3f28', '700');
      text(ctx, `@${sellPriceToday(state, crop.key)}`, 1070, y, 12, '#7a5b00', '800', 'right');
      LAYOUT.harvestRows.push({ key: crop.key, x: 884, y: y - 9, w: 196, h: 18 });
    });
    if (entries.length > shown.length) text(ctx, `+${entries.length - shown.length} jenis lagi…`, 982, 602, 11, '#8a7a5a', '600', 'center');
  }
  // Sell-all button, below the panel and clear of the message bar.
  const b = LAYOUT.sellAll;
  ctx.fillStyle = entries.length > 0 ? '#c07f10' : '#b9b09a';
  rr(ctx, b.x, b.y, b.w, b.h, 8);
  ctx.fill();
  text(ctx, `JUAL SEMUA (${harvestValue(state)} koin)`, b.x + b.w / 2, b.y + b.h / 2 + 1, 12, '#ffffff', '800', 'center');
}

function drawEndDay(ctx, state) {
  const b = LAYOUT.endDay;
  ctx.fillStyle = isYearOver(state) ? '#b9b09a' : '#4d8f2f';
  rr(ctx, b.x, b.y, b.w, b.h, 12);
  ctx.fill();
  ctx.strokeStyle = '#2e5a1a';
  ctx.lineWidth = 2;
  rr(ctx, b.x, b.y, b.w, b.h, 12);
  ctx.stroke();
  text(ctx, 'AKHIRI HARI', b.x + b.w / 2, b.y + 26, 16, '#ffffff', '800', 'center');
  text(ctx, 'tombol Spasi', b.x + b.w / 2, b.y + 46, 11, 'rgba(255,255,255,0.85)', '600', 'center');
}

function drawMessageBar(ctx, state) {
  const bar = LAYOUT.messageBar;
  ctx.fillStyle = '#2e4a1f';
  rr(ctx, bar.x, bar.y, bar.w, bar.h, 10);
  ctx.fill();
  text(ctx, state.message, bar.x + 16, bar.y + 18, 14, '#ffffff', '600');
  text(ctx, state.message2, bar.x + 16, bar.y + 40, 12, '#cfe8b0', '600');
}

function drawYearEnd(ctx, state) {
  ctx.fillStyle = 'rgba(20, 30, 12, 0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#fdf8ec';
  rr(ctx, 340, 180, 600, 330, 16);
  ctx.fill();
  ctx.strokeStyle = '#d9a400';
  ctx.lineWidth = 3;
  rr(ctx, 340, 180, 600, 330, 16);
  ctx.stroke();
  text(ctx, 'TAHUN SELESAI!', 640, 230, 34, '#2e4a1f', '800', 'center');
  text(ctx, `Kamu menanam ${state.planted} tanaman, menyiram ${state.watered}x,`, 640, 280, 16, '#4a3f28', '600', 'center');
  text(ctx, `dan memanen ${state.harvestedCount} hasil kebun.`, 640, 306, 16, '#4a3f28', '600', 'center');
  text(ctx, `Total dari panen: ${state.earned} koin  •  Saldo akhir: ${state.coins} koin`, 640, 344, 16, '#7a5b00', '800', 'center');
  text(ctx, state.earned >= 500 ? '★ Target 500 koin TERCAPAI — kebunmu makmur! ★'
    : 'Target 500 koin belum tercapai — coba lagi musim depan!', 640, 384, 15, state.earned >= 500 ? '#4d8f2f' : '#b04a3a', '800', 'center');
  text(ctx, 'Tekan R untuk berkebun satu tahun lagi', 640, 440, 14, '#5a6b45', '600', 'center');
}

// ---- the whole frame ---------------------------------------------------------

export function drawGame(ctx, state, t, frozen) {
  const season = seasonOf(state.day);
  // Garden backdrop: soft grass with a soil path under the beds.
  const g = ctx.createLinearGradient(0, 72, 0, VIEW_H);
  g.addColorStop(0, '#a8d98a');
  g.addColorStop(1, '#7ec850');
  ctx.fillStyle = g;
  ctx.fillRect(0, 72, VIEW_W, 476);
  ctx.fillStyle = '#8a6b3f';
  ctx.fillRect(0, 540, VIEW_W, 8);
  ctx.fillStyle = '#efe7d2';
  ctx.fillRect(0, 548, VIEW_W, VIEW_H - 548);

  drawTopBar(ctx, state);
  for (let i = 0; i < state.beds.length; i++) drawBed(ctx, state, i, frozen ? 0 : t);
  drawFireflies(ctx, state, frozen ? 0.6 : t, state.seed);
  drawTools(ctx, state);
  drawSeedPackets(ctx, state);
  drawHarvest(ctx, state);
  drawEndDay(ctx, state);
  drawMessageBar(ctx, state);

  // The watering can in the player's hand, at the cursor.
  if (state.tool === 'can' && !isYearOver(state)) {
    drawCan(ctx, state.cursor.x + 14, state.cursor.y - 6, 1.15, -0.2);
    ctx.strokeStyle = 'rgba(255, 217, 77, 0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(state.cursor.x, state.cursor.y, 12, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (isYearOver(state)) drawYearEnd(ctx, state);
}
