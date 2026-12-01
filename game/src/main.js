// Kebun Empat Musim — game loop and wiring. One job: start the world,
// bind input, and paint one frame after another. Rules live in world.js,
// drawing in render.js, shots in shots.js.

import { VIEW_W, VIEW_H } from './config.js';
import { bindInput } from './input.js';
import { drawGame } from './render.js';
import { worldForShot } from './shots.js';
import { createWorld } from './world.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot') || '';
const seed = Number.parseInt(params.get('seed') || '1', 10) || 1;
// A shot URL freezes the animation clock, so every render of the same
// shot is pixel-identical; live play animates.
const frozen = shot !== '';

const state = shot ? worldForShot(shot, seed) : createWorld(seed);

const canvas = document.getElementById('garden');
canvas.width = VIEW_W;
canvas.height = VIEW_H;
const ctx = canvas.getContext('2d');

// Restart is a fresh page load: input handlers close over this session's
// state, so a new year starts from a clean world.
// Debug handle for play-testing (read-only from the console).
window.__kebun = state;

bindInput(canvas, state, () => window.location.reload());

function frame(now) {
  const t = now / 1000;
  drawGame(ctx, state, t, frozen);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
