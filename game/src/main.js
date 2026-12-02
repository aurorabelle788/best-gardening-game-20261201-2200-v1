// main.js — boot and frame loop for Dewdrop Acres.
// Loads the saved garden when there is one, applies a ?scene= preset
// when one is asked for (the screenshots use it), then draws every frame.
import { createGameState, loadGame, endDay, plantPlot, waterPlot, harvestPlot } from './state.js';
import { drawGame } from './render.js';
import { attachInput, exposeForTesting } from './input.js';
import { applyScene } from './scenes.js';
import { GardenSounds } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const errBox = document.getElementById('err');

// Any uncaught error is written into the page, so a headless run can
// prove the game loaded cleanly by reading the DOM.
window.addEventListener('error', (event) => {
  if (errBox) errBox.textContent = `ERROR: ${event.message}`;
});

const state = createGameState();
const sounds = new GardenSounds();
sounds.muted = state.muted;

const params = new URLSearchParams(window.location.search);
const scene = params.get('scene');
if (scene) {
  applyScene(state, scene);
} else {
  loadGame(state);
}
if (params.get('frozen') === '1') {
  state.frozen = true;
  state.time = 1.2;
}

attachInput(canvas, state, sounds);
exposeForTesting(state, { endDay, plantPlot, waterPlot, harvestPlot });

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!state.frozen) state.time += dt;
  drawGame(ctx, state);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
