// state.js — the garden's state: coins, seeds, harvest, plots, weather,
// goals and the day cycle. Water and soil moisture carry between days:
// a plot watered today is still damp tomorrow, and a crop only grows
// overnight if its soil was wet enough when the day ended.
import { CROPS, cropById, seasonOfDay, effectiveDays, sellValue } from './plants.js';
import { mulberry32 } from './rng.js';

export const PLOT_COUNT = 24;

export const GOAL_KINDS = [
  { type: 'harvest', n: 3, text: 'Harvest 3 crops' },
  { type: 'earn', n: 25, text: 'Earn 25 coins' },
  { type: 'plant', n: 4, text: 'Plant 4 seeds' },
  { type: 'water', n: 6, text: 'Water 6 plots' },
];

export function makeGoal(day) {
  const kind = GOAL_KINDS[(day - 1) % GOAL_KINDS.length];
  return { type: kind.type, n: kind.n, text: kind.text, done: false, progress: 0 };
}

// Weather is a pure function of the day, so the forecast is honest and
// a screenshot scene always shows the same sky.
export function weatherForDay(day) {
  const rng = mulberry32(day * 7919 + 13);
  const roll = rng();
  if (roll < 0.52) return 'sunny';
  if (roll < 0.8) return 'cloudy';
  return 'rainy';
}

export function createGameState() {
  const seeds = {};
  const harvest = {};
  for (const c of CROPS) {
    seeds[c.id] = 0;
    harvest[c.id] = 0;
  }
  seeds.lettuce = 3;
  seeds.sunpetal = 2;
  seeds.carrot = 1;
  return {
    day: 1,
    coins: 40,
    earned: 0,
    score: 0,
    harvested: 0,
    plantedToday: 0,
    wateredToday: 0,
    earnedToday: 0,
    seeds,
    harvest,
    plots: Array.from({ length: PLOT_COUNT }, () => ({ crop: null, progress: 0, moisture: 40 })),
    tool: 'water',
    selectedSeed: 'sunpetal',
    weather: weatherForDay(1),
    goal: makeGoal(1),
    muted: false,
    showHelp: false,
    toast: null,
    toasts: [],
    summary: null,
    mouse: { x: 640, y: 330, inside: false },
    hoverPlot: -1,
    time: 0,
    frozen: false,
    hot: { plots: [], seeds: [], tools: [], buttons: {} },
  };
}

export function seasonNow(state) {
  return seasonOfDay(state.day);
}

export function showToast(state, text, color) {
  state.toasts.push({ text, color: color || '#fff7d6', until: state.time + 2.4 });
  if (state.toasts.length > 4) state.toasts.shift();
}

export function buySeed(state, id) {
  const crop = cropById(id);
  if (!crop) return false;
  if (state.coins < crop.seedCost) {
    showToast(state, `Not enough coins for ${crop.name} (${crop.seedCost}c)`, '#ffb3a0');
    return false;
  }
  state.coins -= crop.seedCost;
  state.seeds[id] += 1;
  state.selectedSeed = id;
  state.tool = 'plant';
  showToast(state, `Bought 1 ${crop.name} seed`, '#d8f7c0');
  return true;
}

export function plantPlot(state, index) {
  const plot = state.plots[index];
  if (!plot || plot.crop) return false;
  const id = state.selectedSeed;
  if (state.seeds[id] <= 0) {
    showToast(state, `No ${cropById(id).name} seeds — click + to buy`, '#ffb3a0');
    return false;
  }
  plot.crop = id;
  plot.progress = 0;
  state.seeds[id] -= 1;
  state.plantedToday += 1;
  state.goal.progress = goalProgress(state);
  showToast(state, `Planted ${cropById(id).name}`, '#d8f7c0');
  return true;
}

export function waterPlot(state, index) {
  const plot = state.plots[index];
  if (!plot) return false;
  const before = plot.moisture;
  plot.moisture = Math.min(100, plot.moisture + 55);
  if (plot.moisture > before) {
    state.wateredToday += 1;
    state.goal.progress = goalProgress(state);
  }
  return plot.moisture > before;
}

export function harvestPlot(state, index) {
  const plot = state.plots[index];
  if (!plot || !plot.crop) return false;
  const crop = cropById(plot.crop);
  const days = effectiveDays(crop, seasonNow(state));
  if (plot.progress < days) {
    showToast(state, `${crop.name} is not ready yet`, '#ffe9a8');
    return false;
  }
  const value = sellValue(crop, seasonNow(state));
  plot.crop = null;
  plot.progress = 0;
  plot.moisture = Math.max(0, plot.moisture - 10);
  state.harvest[crop.id] += 1;
  state.coins += value;
  state.earned += value;
  state.earnedToday += value;
  state.score += value + 10;
  state.harvested += 1;
  state.goal.progress = goalProgress(state);
  showToast(state, `Harvested ${crop.name}  +${value}c`, '#ffe9a8');
  return true;
}

export function goalProgress(state) {
  const g = state.goal;
  if (g.type === 'harvest') return state.harvested;
  if (g.type === 'earn') return state.earnedToday;
  if (g.type === 'plant') return state.plantedToday;
  if (g.type === 'water') return state.wateredToday;
  return 0;
}

export function goalMet(state) {
  return goalProgress(state) >= state.goal.n;
}

// Ending the day is where the garden lives: crops grow only if their
// soil was wet, moisture dries or rain refills it, and the season moves on.
export function endDay(state) {
  const season = seasonNow(state);
  const weather = state.weather;
  let grew = 0;
  let ready = 0;
  for (const plot of state.plots) {
    if (weather === 'rainy') {
      plot.moisture = Math.max(plot.moisture, 85);
    } else if (weather === 'sunny') {
      plot.moisture = Math.max(0, plot.moisture - 30);
    } else {
      plot.moisture = Math.max(0, plot.moisture - 18);
    }
    if (plot.crop) {
      const crop = cropById(plot.crop);
      const days = effectiveDays(crop, season);
      if (plot.moisture >= 30 && plot.progress < days) {
        plot.progress += 1;
        grew += 1;
      }
      if (plot.progress >= days) ready += 1;
    }
  }
  const bonus = goalMet(state) && !state.goal.done ? 15 : 0;
  if (bonus > 0) {
    state.coins += bonus;
    state.score += 50;
    state.goal.done = true;
  }
  state.day += 1;
  state.weather = weatherForDay(state.day);
  state.goal = makeGoal(state.day);
  state.plantedToday = 0;
  state.wateredToday = 0;
  state.earnedToday = 0;
  state.harvested = 0;
  state.summary = {
    day: state.day - 1,
    grew,
    ready,
    bonus,
    weather: state.weather,
    season: seasonOfDay(state.day),
  };
  saveGame(state);
  return state.summary;
}

const SAVE_KEY = 'dewdrop-acres-save-v1';

export function saveGame(state) {
  try {
    const data = {
      day: state.day,
      coins: state.coins,
      earned: state.earned,
      score: state.score,
      seeds: state.seeds,
      harvest: state.harvest,
      plots: state.plots,
    };
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
  } catch {
    // Storage may be unavailable (private mode, hosted sandbox): the
    // game plays on in memory either way.
  }
}

export function loadGame(state) {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return false;
    const data = JSON.parse(raw);
    if (!data || !Array.isArray(data.plots) || data.plots.length !== PLOT_COUNT) return false;
    state.day = data.day;
    state.coins = data.coins;
    state.earned = data.earned;
    state.score = data.score;
    state.seeds = data.seeds;
    state.harvest = data.harvest;
    state.plots = data.plots;
    state.weather = weatherForDay(state.day);
    state.goal = makeGoal(state.day);
    return true;
  } catch {
    return false;
  }
}
