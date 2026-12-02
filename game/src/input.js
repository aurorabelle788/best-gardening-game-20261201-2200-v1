// input.js — mouse and keyboard for Dewdrop Acres.
// Clicks are hit-tested against the hotspots render.js records each
// frame (plots, seed cards, tool belt, buttons), so what you see is
// exactly what you can click.
import { CROPS, cropById } from './plants.js';
import { buySeed, plantPlot, waterPlot, harvestPlot, endDay, showToast } from './state.js';

function inside(r, x, y) {
  return r && x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

function toCanvas(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * 1280,
    y: ((event.clientY - rect.top) / rect.height) * 720,
  };
}

function useToolOnPlot(state, sounds, index) {
  if (state.tool === 'plant') {
    if (plantPlot(state, index)) sounds.plant();
    else sounds.error();
  } else if (state.tool === 'water') {
    if (waterPlot(state, index)) sounds.water();
    else sounds.click();
  } else {
    if (harvestPlot(state, index)) {
      sounds.harvest();
      sounds.coin();
    } else sounds.error();
  }
}

export function attachInput(canvas, state, sounds) {
  canvas.addEventListener('mousemove', (event) => {
    const p = toCanvas(canvas, event);
    state.mouse.x = p.x;
    state.mouse.y = p.y;
    state.mouse.inside = true;
    state.hoverPlot = -1;
    for (const plot of state.hot.plots) {
      if (inside(plot, p.x, p.y)) {
        state.hoverPlot = plot.i;
        break;
      }
    }
  });

  canvas.addEventListener('mouseleave', () => {
    state.mouse.inside = false;
    state.hoverPlot = -1;
  });

  canvas.addEventListener('click', (event) => {
    const p = toCanvas(canvas, event);
    sounds.ensure();
    if (state.summary) {
      state.summary = null;
      sounds.daybreak();
      return;
    }
    if (state.showHelp) {
      state.showHelp = false;
      return;
    }
    const hot = state.hot;
    if (inside(hot.buttons.endDay, p.x, p.y)) {
      endDay(state);
      sounds.daybreak();
      return;
    }
    if (inside(hot.buttons.sound, p.x, p.y)) {
      state.muted = !state.muted;
      sounds.muted = state.muted;
      showToast(state, state.muted ? 'Sound off' : 'Sound on');
      return;
    }
    if (inside(hot.buttons.help, p.x, p.y)) {
      state.showHelp = true;
      return;
    }
    for (const tool of hot.tools) {
      if (inside(tool, p.x, p.y)) {
        state.tool = tool.tool;
        sounds.click();
        return;
      }
    }
    for (const seed of hot.seeds) {
      if (seed.buy && inside(seed.buy, p.x, p.y)) {
        if (buySeed(state, seed.id)) sounds.coin();
        else sounds.error();
        return;
      }
      if (inside(seed, p.x, p.y)) {
        state.selectedSeed = seed.id;
        state.tool = 'plant';
        sounds.click();
        return;
      }
    }
    for (const plot of hot.plots) {
      if (inside(plot, p.x, p.y)) {
        useToolOnPlot(state, sounds, plot.i);
        return;
      }
    }
  });

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key.toLowerCase();
    if (state.summary) {
      if (key === ' ' || key === 'enter') {
        state.summary = null;
        sounds.daybreak();
      }
      return;
    }
    if (key === ' ') {
      event.preventDefault();
      endDay(state);
      sounds.daybreak();
      return;
    }
    if (key === 'h' || key === '?') {
      state.showHelp = !state.showHelp;
      return;
    }
    if (key === 'm') {
      state.muted = !state.muted;
      sounds.muted = state.muted;
      showToast(state, state.muted ? 'Sound off' : 'Sound on');
      return;
    }
    if (key === '1') state.tool = 'plant';
    else if (key === '2') state.tool = 'water';
    else if (key === '3') state.tool = 'harvest';
    else if (['q', 'w', 'e', 'r', 't', 'y'].includes(key)) {
      const idx = ['q', 'w', 'e', 'r', 't', 'y'].indexOf(key);
      const crop = CROPS[idx];
      if (crop) {
        state.selectedSeed = crop.id;
        state.tool = 'plant';
      }
    } else {
      return;
    }
    sounds.click();
  });
}

// A headless smoke test hook: main.js exposes window.__dewdrop with the
// state and the tool functions, so a script can play the game and check
// the rules without a mouse.
export function exposeForTesting(state, api) {
  window.__dewdrop = { state, ...api };
}
