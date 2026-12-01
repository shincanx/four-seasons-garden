// Kebun Empat Musim — mouse and keyboard input. One job: translate raw
// pointer and key events into game actions, using render's layout for
// hit-testing. No drawing and no rules here.

import { LAYOUT } from './render.js';
import {
  buySeed,
  clearBed,
  endDay,
  harvestBed,
  isYearOver,
  plantSeed,
  sellAllHarvest,
  sellHarvest,
  waterBed,
} from './world.js';

function inside(x, y, r) {
  return x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
}

function canvasPoint(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * canvas.width,
    y: ((event.clientY - rect.top) / rect.height) * canvas.height,
  };
}

// Click a bed: the tool in hand decides what happens.
function actOnBed(state, bedIndex) {
  if (isYearOver(state)) return;
  if (state.tool === 'can') waterBed(state, bedIndex);
  else if (state.tool === 'shovel') clearBed(state, bedIndex);
  else if (state.tool === 'basket') harvestBed(state, bedIndex);
  else if (state.tool === 'seed') plantSeed(state, bedIndex, state.selectedSeed);
}

export function bindInput(canvas, state, onRestart) {
  canvas.addEventListener('mousemove', (event) => {
    const p = canvasPoint(canvas, event);
    state.cursor = p;
    state.hoverBed = -1;
    for (let i = 0; i < LAYOUT.beds.length; i++) {
      if (inside(p.x, p.y, LAYOUT.beds[i])) {
        state.hoverBed = i;
        break;
      }
    }
  });

  canvas.addEventListener('click', (event) => {
    const p = canvasPoint(canvas, event);
    state.cursor = p;

    for (const slot of LAYOUT.tools) {
      if (inside(p.x, p.y, slot)) {
        state.tool = slot.id;
        state.message = slot.id === 'can'
          ? 'Gembor di tangan — klik bedeng untuk menyiram.'
          : slot.id === 'shovel'
            ? 'Sekop di tangan — klik tanaman untuk mencabutnya.'
            : 'Keranjang di tangan — klik tanaman matang untuk memanen.';
        return;
      }
    }
    for (const slot of LAYOUT.seedPackets) {
      if (inside(p.x, p.y, slot.buy)) {
        buySeed(state, slot.key);
        return;
      }
      if (inside(p.x, p.y, slot)) {
        state.selectedSeed = slot.key;
        state.tool = 'seed';
        state.message = `Benih ${slot.key} dipilih — klik bedeng kosong untuk menanam.`;
        return;
      }
    }
    for (const row of LAYOUT.harvestRows) {
      if (inside(p.x, p.y, row)) {
        sellHarvest(state, row.key, 1);
        return;
      }
    }
    if (inside(p.x, p.y, LAYOUT.sellAll)) {
      sellAllHarvest(state);
      return;
    }
    if (inside(p.x, p.y, LAYOUT.endDay)) {
      endDay(state);
      return;
    }
    for (let i = 0; i < LAYOUT.beds.length; i++) {
      if (inside(p.x, p.y, LAYOUT.beds[i])) {
        actOnBed(state, i);
        return;
      }
    }
  });

  window.addEventListener('keydown', (event) => {
    if (event.key === '1') {
      state.tool = 'can';
      state.message = 'Gembor di tangan — klik bedeng untuk menyiram.';
    } else if (event.key === '2') {
      state.tool = 'shovel';
      state.message = 'Sekop di tangan — klik tanaman untuk mencabutnya.';
    } else if (event.key === '3') {
      state.tool = 'basket';
      state.message = 'Keranjang di tangan — klik tanaman matang untuk memanen.';
    } else if (event.key === ' ') {
      event.preventDefault();
      endDay(state);
    } else if (event.key === 'r' || event.key === 'R') {
      if (isYearOver(state)) onRestart();
    }
  });
}
