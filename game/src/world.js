// Kebun Empat Musim — the garden state and its rules. One job: what the
// garden is and how a day changes it. No drawing and no input here.

import {
  CROPS,
  CROP_BY_KEY,
  DAYS_PER_SEASON,
  GRID_COLS,
  GRID_ROWS,
  MARKET_DAY_BONUS,
  SEASONS,
  START_COINS,
  YEAR_DAYS,
} from './config.js';

export function seasonIndexOf(day) {
  return Math.min(SEASONS.length - 1, Math.floor((day - 1) / DAYS_PER_SEASON));
}

export function seasonOf(day) {
  return SEASONS[seasonIndexOf(day)];
}

export function dayInSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

export function isMarketDay(day) {
  return dayInSeason(day) === DAYS_PER_SEASON;
}

export function isYearOver(state) {
  return state.day > YEAR_DAYS;
}

// A fresh garden: tilled beds, damp soil, a starter purse and starter seeds.
export function createWorld(seed) {
  const beds = [];
  for (let i = 0; i < GRID_COLS * GRID_ROWS; i++) {
    beds.push({ crop: null, growth: 0, moisture: 2, tilled: true });
  }
  return {
    seed,
    day: 1,
    coins: START_COINS,
    seeds: { lobak: 6, selada: 4, kunang: 1 },
    harvest: {},
    beds,
    tool: 'can',
    selectedSeed: 'lobak',
    cursor: { x: 640, y: 300 },
    hoverBed: -1,
    message: 'Selamat datang di Kebun Empat Musim! Pilih benih, tanam, lalu siram.',
    message2: 'Akhiri hari dengan Spasi. Hari Pasar tiap akhir musim bayar lebih.',
    earned: 0,
    planted: 0,
    watered: 0,
    harvestedCount: 0,
  };
}

// How fast a crop grows on a watered day in this season: twice as fast in
// its own season, stalled in winter unless it is a winter crop.
export function growthRate(crop, seasonId) {
  if (crop.season === seasonId) return 2;
  if (seasonId === 'winter') return 0;
  return 1;
}

export function stageOf(bed) {
  if (!bed.crop) return 0;
  const crop = CROP_BY_KEY[bed.crop];
  const p = Math.min(1, bed.growth / crop.growDays);
  if (p >= 1) return 3;
  if (p >= 0.66) return 2;
  if (p >= 0.3) return 1;
  return 0;
}

export function isMature(bed) {
  return !!bed.crop && bed.growth >= CROP_BY_KEY[bed.crop].growDays;
}

export function isThirsty(bed) {
  return !!bed.crop && !isMature(bed) && bed.moisture <= 0;
}

// Plant the selected seed on an empty bed. Returns true when it took.
export function plantSeed(state, bedIndex, cropKey) {
  const bed = state.beds[bedIndex];
  const crop = CROP_BY_KEY[cropKey];
  if (!bed || !crop || bed.crop || !bed.tilled) return false;
  if ((state.seeds[cropKey] || 0) <= 0) {
    state.message = `Tidak ada benih ${crop.name} — beli dulu di kantong benih.`;
    return false;
  }
  state.seeds[cropKey] -= 1;
  bed.crop = cropKey;
  bed.growth = 0;
  if (bed.moisture <= 0) bed.moisture = 1;
  state.planted += 1;
  const season = seasonOf(state.day);
  state.message = `${crop.name} ditanam — ${crop.season === season.id ? 'musimnya! Tumbuh 2x lebih cepat.' : `tumbuh ${crop.growDays} hari (musim ${SEASONS.find((s) => s.id === crop.season).name} lebih cepat).`}`;
  return true;
}

// Water a bed: soil soaks to full. Returns true when it did anything.
export function waterBed(state, bedIndex) {
  const bed = state.beds[bedIndex];
  if (!bed || !bed.tilled) return false;
  if (bed.moisture >= 3) {
    state.message = 'Bedeng ini sudah basah kuyup.';
    return false;
  }
  bed.moisture = 3;
  state.watered += 1;
  state.message = bed.crop
    ? `Disiram! ${CROP_BY_KEY[bed.crop].name} bisa tumbuh besok.`
    : 'Tanah disiram sampai lembap.';
  return true;
}

// Harvest a mature crop into the basket. Returns pieces gained.
export function harvestBed(state, bedIndex) {
  const bed = state.beds[bedIndex];
  if (!bed || !isMature(bed)) return 0;
  const crop = CROP_BY_KEY[bed.crop];
  const pieces = crop.yield;
  state.harvest[bed.crop] = (state.harvest[bed.crop] || 0) + pieces;
  state.harvestedCount += pieces;
  bed.crop = null;
  bed.growth = 0;
  state.message = `Panen ${pieces} ${crop.name}! Jual di laci panen — Hari Pasar bayar lebih.`;
  return pieces;
}

// Clear a bed back to empty tilled soil.
export function clearBed(state, bedIndex) {
  const bed = state.beds[bedIndex];
  if (!bed || !bed.crop) return false;
  const name = CROP_BY_KEY[bed.crop].name;
  bed.crop = null;
  bed.growth = 0;
  state.message = `${name} dicabut. Bedeng kosong lagi.`;
  return true;
}

export function buySeed(state, cropKey) {
  const crop = CROP_BY_KEY[cropKey];
  if (!crop) return false;
  if (state.coins < crop.seedPrice) {
    state.message = `Koin kurang untuk benih ${crop.name} (${crop.seedPrice} koin).`;
    return false;
  }
  state.coins -= crop.seedPrice;
  state.seeds[cropKey] = (state.seeds[cropKey] || 0) + 1;
  state.message = `Beli 1 benih ${crop.name} (${crop.seedPrice} koin).`;
  return true;
}

// What one piece of this crop sells for today (Market Day bonus included).
export function sellPriceToday(state, cropKey) {
  const crop = CROP_BY_KEY[cropKey];
  const season = seasonOf(state.day);
  const bonus = isMarketDay(state.day) && crop.season === season.id ? MARKET_DAY_BONUS : 1;
  return Math.round(crop.sellPrice * bonus);
}

export function sellHarvest(state, cropKey, count) {
  const have = state.harvest[cropKey] || 0;
  const n = Math.min(have, count);
  if (n <= 0) return 0;
  const price = sellPriceToday(state, cropKey);
  state.harvest[cropKey] -= n;
  if (state.harvest[cropKey] === 0) delete state.harvest[cropKey];
  const coins = n * price;
  state.coins += coins;
  state.earned += coins;
  state.message = `Jual ${n} ${CROP_BY_KEY[cropKey].name} @ ${price} = ${coins} koin${isMarketDay(state.day) ? ' (bonus Hari Pasar!)' : ''}.`;
  return coins;
}

export function sellAllHarvest(state) {
  let total = 0;
  for (const key of Object.keys(state.harvest)) total += sellHarvest(state, key, 999);
  if (total === 0) state.message = 'Laci panen kosong — belum ada yang bisa dijual.';
  return total;
}

// End the day: watered crops grow, soil dries (twice as fast in summer),
// the season may turn, and the year may end. Returns a short summary.
export function endDay(state) {
  if (isYearOver(state)) return 'Tahun sudah selesai.';
  const season = seasonOf(state.day);
  let grew = 0;
  let stalled = 0;
  for (const bed of state.beds) {
    if (!bed.crop) {
      bed.moisture = Math.max(0, bed.moisture - 1);
      continue;
    }
    if (isMature(bed)) {
      bed.moisture = Math.max(0, bed.moisture - season.dry);
      continue;
    }
    if (bed.moisture > 0) {
      bed.growth += growthRate(CROP_BY_KEY[bed.crop], season.id);
      grew += 1;
    } else {
      stalled += 1;
    }
    bed.moisture = Math.max(0, bed.moisture - season.dry);
  }
  state.day += 1;
  if (isYearOver(state)) {
    state.message = `Tahun selesai! Kamu meraih ${state.earned} koin dari panen.`;
    state.message2 = state.earned >= 500
      ? 'Target 500 koin tercapai — kebunmu makmur!'
      : 'Target 500 koin belum tercapai — coba lagi musim depan!';
    return state.message;
  }
  const next = seasonOf(state.day);
  const parts = [];
  if (grew > 0) parts.push(`${grew} tanaman tumbuh`);
  if (stalled > 0) parts.push(`${stalled} kehausan (siram!)`);
  let summary = `Hari ${state.day} — ${next.name}. ${parts.join(', ') || 'Kebun tenang'}.`;
  if (next.id !== season.id) summary += ` Musim berganti ke ${next.name}!`;
  if (isMarketDay(state.day)) summary += ' HARI PASAR: harga tanaman musim ini naik!';
  state.message = summary;
  state.message2 = next.blurb;
  return summary;
}

// Total value of everything still in the harvest basket, at today's prices.
export function harvestValue(state) {
  return Object.entries(state.harvest)
    .reduce((sum, [key, n]) => sum + n * sellPriceToday(state, key), 0);
}

export { CROPS };
