// scenes.js — deterministic starting gardens for the entry's screenshots.
// A scene is the game's own state, set through the same fields real play
// writes: day, coins, seeds, harvest and every plot. The game renders a
// scene exactly as it renders a garden the player grew themselves.
// Open with ?scene=cover (or planting, harvest, winter) and &frozen=1 to
// hold the animation clock still for a screenshot.
import { cropById, effectiveDays, seasonOfDay } from './plants.js';

function setPlot(state, index, cropId, progress, moisture) {
  const plot = state.plots[index];
  plot.crop = cropId;
  plot.progress = progress;
  plot.moisture = moisture;
}

function stageProgress(state, cropId, stage) {
  const crop = cropById(cropId);
  const days = effectiveDays(crop, seasonOfDay(state.day));
  if (stage === 0) return 0;
  if (stage === 1) return Math.max(1, Math.floor(days * 0.4));
  if (stage === 2) return Math.max(1, days - 1);
  return days;
}

function fillGarden(state, layout) {
  // layout: one entry per plot, "crop:stage" or null; moisture varies so
  // the soil reads damp in some beds and dry in others.
  for (let i = 0; i < layout.length; i++) {
    const cell = layout[i];
    if (!cell) {
      state.plots[i].crop = null;
      state.plots[i].progress = 0;
      state.plots[i].moisture = 30 + ((i * 37) % 40);
      continue;
    }
    const [cropId, stage] = cell.split(':');
    setPlot(state, i, cropId, stageProgress(state, cropId, Number(stage)), 45 + ((i * 29) % 50));
  }
}

export function applyScene(state, name) {
  if (name === 'cover') {
    // Summer, day 10: every growth stage on show, the can in hand.
    state.day = 10;
    state.coins = 86;
    state.earned = 142;
    state.score = 480;
    state.seeds = { lettuce: 4, sunpetal: 3, carrot: 2, moonberry: 1, melon: 1, turnip: 0 };
    state.harvest = { lettuce: 6, sunpetal: 4, carrot: 2, moonberry: 1, melon: 0, turnip: 0 };
    state.tool = 'water';
    state.selectedSeed = 'sunpetal';
    state.mouse = { x: 642, y: 361, inside: true };
    fillGarden(state, [
      'lettuce:3', 'sunpetal:2', 'carrot:1', 'moonberry:0', 'lettuce:1', 'sunpetal:3',
      'melon:2', 'sunpetal:1', 'lettuce:2', 'carrot:3', 'moonberry:2', 'lettuce:0',
      'carrot:2', 'melon:1', 'sunpetal:0', 'lettuce:3', 'moonberry:1', 'carrot:0',
      'sunpetal:2', 'lettuce:1', 'melon:3', 'carrot:2', 'sunpetal:3', 'lettuce:2',
    ]);
  } else if (name === 'planting') {
    // Spring, day 2: fresh beds, first sprouts, trowel in hand.
    state.day = 2;
    state.coins = 34;
    state.earned = 12;
    state.score = 90;
    state.seeds = { lettuce: 5, sunpetal: 3, carrot: 2, moonberry: 2, melon: 0, turnip: 0 };
    state.harvest = { lettuce: 1, sunpetal: 0, carrot: 0, moonberry: 0, melon: 0, turnip: 0 };
    state.tool = 'plant';
    state.selectedSeed = 'moonberry';
    state.mouse = { x: 470, y: 480, inside: true };
    fillGarden(state, [
      'lettuce:1', 'moonberry:2', null, null, 'sunpetal:1', null,
      null, 'lettuce:0', null, 'carrot:0', null, null,
      null, null, null, null, null, null,
      null, null, null, null, null, null,
    ]);
  } else if (name === 'harvest') {
    // Autumn, day 17: beds full of ready crops, basket in hand.
    state.day = 17;
    state.coins = 148;
    state.earned = 310;
    state.score = 940;
    state.seeds = { lettuce: 2, sunpetal: 1, carrot: 4, moonberry: 0, melon: 0, turnip: 2 };
    state.harvest = { lettuce: 11, sunpetal: 7, carrot: 6, moonberry: 3, melon: 1, turnip: 0 };
    state.tool = 'harvest';
    state.selectedSeed = 'carrot';
    state.mouse = { x: 700, y: 300, inside: true };
    fillGarden(state, [
      'carrot:3', 'carrot:3', 'lettuce:3', 'moonberry:3', 'moonberry:1', 'lettuce:3',
      'melon:3', 'carrot:3', 'lettuce:2', 'carrot:3', 'moonberry:2', 'lettuce:3',
      'carrot:3', 'lettuce:3', 'lettuce:0', 'moonberry:3', 'lettuce:3', 'carrot:3',
      'lettuce:2', 'carrot:3', 'lettuce:3', 'carrot:3', 'moonberry:3', 'lettuce:3',
    ]);
  } else if (name === 'winter') {
    // Winter, day 24: frost turnips in the snow, can in hand.
    state.day = 24;
    state.coins = 63;
    state.earned = 205;
    state.score = 610;
    state.seeds = { lettuce: 0, sunpetal: 0, carrot: 1, moonberry: 0, melon: 0, turnip: 4 };
    state.harvest = { lettuce: 8, sunpetal: 5, carrot: 5, moonberry: 2, melon: 1, turnip: 2 };
    state.tool = 'water';
    state.selectedSeed = 'turnip';
    state.mouse = { x: 620, y: 430, inside: true };
    fillGarden(state, [
      'turnip:3', 'turnip:2', 'turnip:1', 'turnip:0', 'turnip:3', 'turnip:2',
      'turnip:1', 'turnip:3', 'turnip:0', 'turnip:2', 'turnip:3', 'turnip:1',
      'lettuce:2', 'turnip:2', 'turnip:3', 'turnip:1', 'turnip:0', 'turnip:2',
      'turnip:3', 'turnip:1', 'turnip:2', 'turnip:3', 'turnip:0', 'turnip:1',
    ]);
  } else {
    return false;
  }
  state.weather = state.day % 3 === 0 ? 'cloudy' : 'sunny';
  if (name === 'winter') state.weather = 'cloudy';
  state.goal.progress = 0;
  return true;
}
