// plants.js — the crop catalogue for Dewdrop Acres.
// Every crop is an original invention: its own name, look, schedule and
// season. Days and prices are tuned so no single crop is always right:
// fast crops pay little, slow crops pay a lot, and each season favours one.
export const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
export const SEASON_COLORS = {
  Spring: '#8fce6e',
  Summer: '#f2c14e',
  Autumn: '#e08a4e',
  Winter: '#7fb3d9',
};

export const CROPS = [
  {
    id: 'lettuce',
    name: 'Dew Lettuce',
    days: 1,
    seedCost: 2,
    sell: 5,
    season: null,
    blurb: 'Grows overnight, any season.',
    leaf: '#7bc96f',
    fruit: '#a8e063',
  },
  {
    id: 'sunpetal',
    name: 'Sunpetal',
    days: 2,
    seedCost: 4,
    sell: 12,
    season: 'Summer',
    blurb: 'Loves long sunny days.',
    leaf: '#4e9a51',
    fruit: '#ffd23f',
  },
  {
    id: 'carrot',
    name: 'Ember Carrot',
    days: 2,
    seedCost: 5,
    sell: 14,
    season: 'Autumn',
    blurb: 'Sweetest after cool nights.',
    leaf: '#5da864',
    fruit: '#e8722a',
  },
  {
    id: 'moonberry',
    name: 'Moonberry',
    days: 3,
    seedCost: 8,
    sell: 26,
    season: 'Spring',
    blurb: 'Berries glow at dusk.',
    leaf: '#3f7d4e',
    fruit: '#8e6fc0',
  },
  {
    id: 'melon',
    name: 'Star Melon',
    days: 4,
    seedCost: 12,
    sell: 40,
    season: 'Summer',
    blurb: 'Slow, heavy, worth the wait.',
    leaf: '#4c8a4f',
    fruit: '#5fae5f',
  },
  {
    id: 'turnip',
    name: 'Frost Turnip',
    days: 3,
    seedCost: 6,
    sell: 18,
    season: 'Winter',
    blurb: 'Thrives while the ground is cold.',
    leaf: '#6fae7d',
    fruit: '#e8e4da',
  },
];

export function cropById(id) {
  return CROPS.find((c) => c.id === id) || null;
}

export function seasonOfDay(day) {
  const d = (day - 1) % 28;
  return SEASONS[Math.floor(d / 7)];
}

export function seasonDayOf(day) {
  return ((day - 1) % 7) + 1;
}

export function yearOfDay(day) {
  return Math.floor((day - 1) / 28) + 1;
}

// A crop in its favourite season matures a day sooner and sells for half
// as much again. That is the game's central choice: plant now, or wait
// for the season that rewards this crop.
export function effectiveDays(crop, season) {
  if (crop.season && crop.season === season) return Math.max(1, crop.days - 1);
  return crop.days;
}

export function sellValue(crop, season) {
  if (crop.season && crop.season === season) return Math.round(crop.sell * 1.5);
  return crop.sell;
}

// Growth stage: 0 sprout, 1 growing, 2 nearly there, 3 ready to harvest.
export function stageOf(progress, days) {
  if (progress <= 0) return 0;
  if (progress >= days) return 3;
  const f = progress / days;
  if (f < 0.5) return 1;
  return 2;
}
