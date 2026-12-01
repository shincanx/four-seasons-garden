// Kebun Empat Musim — game configuration: seasons, crops, tools, prices.
// One job: every number and name the rest of the game reads. Nothing here
// touches the canvas or the game state.

export const VIEW_W = 1280;
export const VIEW_H = 720;

export const DAYS_PER_SEASON = 10;
export const YEAR_DAYS = 40;
export const GRID_COLS = 6;
export const GRID_ROWS = 4;
export const START_COINS = 40;
export const GOAL_COINS = 500;

// The four seasons of one garden year. `dry` is how fast a watered bed
// dries out: summer sun drinks twice as fast as the other seasons.
export const SEASONS = [
  { id: 'spring', name: 'Semi',   short: 'SEM', color: '#7ec850', dark: '#4d8f2f', sky: '#bfe8a8', dry: 1, blurb: 'Hujan ringan, tanah lembap' },
  { id: 'summer', name: 'Panas',  short: 'PAN', color: '#f2b234', dark: '#c07f10', sky: '#ffe9a8', dry: 2, blurb: 'Matahari terik, tanah cepat kering' },
  { id: 'autumn', name: 'Gugur',  short: 'GUG', color: '#e07b39', dark: '#a44e1c', sky: '#ffd9b0', dry: 1, blurb: 'Daun gugur, panen raya' },
  { id: 'winter', name: 'Dingin', short: 'DIN', color: '#7fb6d9', dark: '#3f7396', sky: '#cfe8f5', dry: 1, blurb: 'Embun beku, hanya yang tahan dingin tumbuh' },
];

// One crop per row. `season` is the season that rewards it: it grows twice
// as fast there. In winter every crop but the winter pair stalls. `glow`
// marks the firefly-berry family: it shines after dusk and fireflies gather
// around beds that need water. `yield` is how many pieces one harvest gives.
export const CROPS = [
  { key: 'lobak',  name: 'Lobak',      season: 'spring', growDays: 3, seedPrice: 3,  sellPrice: 8,  yield: 2, leaf: '#5da244', fruit: '#e85d75', shape: 'root' },
  { key: 'selada', name: 'Selada',     season: 'spring', growDays: 4, seedPrice: 4,  sellPrice: 10, yield: 2, leaf: '#8fce5f', fruit: '#c9e89a', shape: 'leafy' },
  { key: 'tomat',  name: 'Tomat',      season: 'summer', growDays: 6, seedPrice: 6,  sellPrice: 16, yield: 3, leaf: '#3f8f3a', fruit: '#e23b2e', shape: 'vine' },
  { key: 'jagung', name: 'Jagung',     season: 'summer', growDays: 7, seedPrice: 7,  sellPrice: 20, yield: 2, leaf: '#6faf3f', fruit: '#f7d54d', shape: 'tall' },
  { key: 'labu',   name: 'Labu',       season: 'autumn', growDays: 8, seedPrice: 8,  sellPrice: 26, yield: 2, leaf: '#4d8a35', fruit: '#ef7d1a', shape: 'pumpkin' },
  { key: 'wortel', name: 'Wortel',     season: 'autumn', growDays: 5, seedPrice: 5,  sellPrice: 12, yield: 3, leaf: '#58a34a', fruit: '#f08c1e', shape: 'root' },
  { key: 'kubis',  name: 'Kubis',      season: 'winter', growDays: 6, seedPrice: 6,  sellPrice: 15, yield: 2, leaf: '#7fb069', fruit: '#dcebb0', shape: 'leafy' },
  { key: 'bawang', name: 'Bawang',     season: 'winter', growDays: 4, seedPrice: 4,  sellPrice: 9,  yield: 3, leaf: '#7fb069', fruit: '#f2ead8', shape: 'blade' },
  { key: 'kunang', name: 'Beri Kunang', season: 'autumn', growDays: 9, seedPrice: 12, sellPrice: 40, yield: 1, leaf: '#5a7fd6', fruit: '#8fd0ff', shape: 'glow', glow: true },
];

export const CROP_BY_KEY = Object.fromEntries(CROPS.map((c) => [c.key, c]));

// Tools the player holds. The watering can is the default tool and is
// always drawn in the player's hand; the basket harvests, the shovel clears.
export const TOOLS = [
  { id: 'can',     name: 'Gembor',   key: '1', hint: 'Klik bedeng: siram' },
  { id: 'shovel',  name: 'Sekop',    key: '2', hint: 'Klik bedeng: bersihkan' },
  { id: 'basket',  name: 'Keranjang', key: '3', hint: 'Klik tanaman matang: panen' },
];

// Market Day (the last day of every season) pays this multiplier on crops
// of the season that is ending — the reward for planting with the season.
export const MARKET_DAY_BONUS = 1.5;
