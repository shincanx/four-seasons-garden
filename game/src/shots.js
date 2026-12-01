// Kebun Empat Musim — deterministic screenshot states. One job: build the
// exact garden a `?shot=<name>&seed=<n>` URL shows, so screenshots are
// reproducible renders of the game's own code. No gameplay here.

import { createWorld } from './world.js';

function setBed(state, index, crop, growth, moisture) {
  state.beds[index] = { crop, growth, moisture, tilled: true };
}

// start: day 1 of spring, empty tilled beds, can in hand, starter seeds.
function shotStart(state) {
  state.message = 'Selamat datang di Kebun Empat Musim! Pilih benih, tanam, lalu siram.';
  state.message2 = 'Musim Semi, hari 1 — lobak dan selada tumbuh 2x lebih cepat sekarang.';
  state.cursor = { x: 320, y: 300 };
  state.hoverBed = 7;
}

// mid: summer day 4 — crops at every stage, two thirsty beds with
// fireflies overhead, a first harvest already in the basket.
function shotMid(state) {
  state.day = 14;
  state.coins = 86;
  state.seeds = { lobak: 2, selada: 1, tomat: 4, jagung: 3, kunang: 1 };
  state.harvest = { lobak: 4, selada: 2 };
  setBed(state, 0, 'tomat', 4, 3);   // stage 2, vine with buds
  setBed(state, 1, 'jagung', 2, 2);  // stage 1, young stalk
  setBed(state, 2, 'lobak', 3, 1);   // mature radish
  setBed(state, 3, 'tomat', 6, 3);   // mature tomato
  setBed(state, 4, 'selada', 1, 0);  // thirsty sprout
  setBed(state, 5, 'kunang', 5, 2);  // glowing berries, stage 2
  setBed(state, 6, 'jagung', 5, 3);  // stage 2
  setBed(state, 7, 'lobak', 1, 0);   // thirsty sprout
  setBed(state, 8, 'selada', 4, 2);  // mature lettuce
  setBed(state, 9, 'tomat', 1, 3);   // young vine
  setBed(state, 12, 'kunang', 8, 1); // almost ripe glow berries
  setBed(state, 13, 'jagung', 7, 3); // mature corn
  setBed(state, 14, 'lobak', 2, 2);  // stage 1
  setBed(state, 18, 'tomat', 3, 0);  // thirsty, stage 1
  setBed(state, 20, 'selada', 2, 3); // stage 1
  state.selectedSeed = 'tomat';
  state.tool = 'can';
  state.cursor = { x: 500, y: 330 };
  state.hoverBed = 4;
  state.message = 'Hari 14 — Musim Panas. Tomat dan jagung tumbuh 2x lebih cepat!';
  state.message2 = 'Kunang-kunang berkumpul di bedeng yang haus — siram yang ditandai HAUS.';
}

// harvest: autumn market day — ripe pumpkins and carrots, a full basket,
// the season calendar on autumn, bonus prices on.
function shotHarvest(state) {
  state.day = 30;
  state.coins = 214;
  state.seeds = { labu: 2, wortel: 3, kubis: 2, bawang: 4, kunang: 1 };
  state.harvest = { labu: 4, wortel: 6, tomat: 3, kunang: 2 };
  setBed(state, 0, 'labu', 8, 2);    // mature pumpkin
  setBed(state, 1, 'wortel', 5, 3);  // mature carrot
  setBed(state, 2, 'labu', 6, 1);    // stage 2
  setBed(state, 3, 'wortel', 3, 2);  // stage 1
  setBed(state, 4, 'kubis', 4, 3);   // stage 2 cabbage
  setBed(state, 5, 'kunang', 9, 2);  // mature glow berries
  setBed(state, 6, 'labu', 8, 3);    // mature pumpkin
  setBed(state, 7, 'bawang', 2, 2);  // young onion
  setBed(state, 8, 'wortel', 5, 1);  // mature carrot
  setBed(state, 9, 'kubis', 1, 3);   // sprout
  setBed(state, 12, 'labu', 5, 0);   // thirsty, stage 2
  setBed(state, 13, 'wortel', 4, 2); // stage 2
  setBed(state, 14, 'kunang', 6, 3); // stage 2 glow
  setBed(state, 18, 'bawang', 4, 2); // mature onion
  setBed(state, 19, 'kubis', 3, 1);  // stage 1
  state.selectedSeed = 'labu';
  state.tool = 'can';
  state.cursor = { x: 130, y: 200 };
  state.hoverBed = 0;
  state.message = 'Hari 30 — HARI PASAR! Labu, wortel & Beri Kunang laku 1,5x hari ini.';
  state.message2 = 'Panen yang berbingkai emas, lalu JUAL SEMUA di laci panen.';
}

const SHOTS = { start: shotStart, mid: shotMid, harvest: shotHarvest };

// Build the world for a shot name (or a fresh world when unknown).
export function worldForShot(shot, seed) {
  const state = createWorld(seed);
  const build = SHOTS[shot];
  if (build) build(state);
  return state;
}
