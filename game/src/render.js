// render.js — every pixel of Dewdrop Acres, drawn on one canvas.
// Layout is fixed at 1280x720 so screenshots are always the same frame:
// top bar, season calendar, seed panel, harvest panel, four beds, tool belt.
import { CROPS, SEASONS, SEASON_COLORS, cropById, seasonOfDay, seasonDayOf, yearOfDay, effectiveDays, sellValue, stageOf } from './plants.js';
import { goalProgress, weatherForDay } from './state.js';

export const LAYOUT = {
  W: 1280,
  H: 720,
  topH: 56,
  calY: 56,
  calH: 34,
  leftX: 8,
  leftW: 288,
  rightX: 984,
  rightW: 288,
  gardenX: 304,
  gardenY: 98,
  bedW: 322,
  bedH: 258,
  plotW: 96,
  plotH: 104,
  beltY: 648,
  beltH: 52,
};

export function bedOrigin(bed) {
  const x = LAYOUT.gardenX + 8 + (bed % 2) * (LAYOUT.bedW + 16);
  const y = LAYOUT.gardenY + Math.floor(bed / 2) * (LAYOUT.bedH + 10);
  return { x, y };
}

export function plotRect(bed, col, row) {
  const o = bedOrigin(bed);
  return {
    x: o.x + 9 + col * (LAYOUT.plotW + 8),
    y: o.y + 30 + row * (LAYOUT.plotH + 8),
    w: LAYOUT.plotW,
    h: LAYOUT.plotH,
  };
}

export function plotIndex(bed, col, row) {
  return bed * 6 + row * 3 + col;
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, font, color, align) {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(s, x, y);
}

function lerpColor(a, b, f) {
  const pa = [parseInt(a.slice(1, 3), 16), parseInt(a.slice(3, 5), 16), parseInt(a.slice(5, 7), 16)];
  const pb = [parseInt(b.slice(1, 3), 16), parseInt(b.slice(3, 5), 16), parseInt(b.slice(5, 7), 16)];
  const m = pa.map((v, i) => Math.round(v + (pb[i] - v) * f));
  return `rgb(${m[0]},${m[1]},${m[2]})`;
}

// ---- plants: one recognisable drawing per crop and stage ----

function drawLeaves(ctx, cx, y, s, color, t) {
  const sway = Math.sin(t * 1.4 + cx * 0.05) * 1.5 * s;
  ctx.fillStyle = color;
  for (const [dx, dy, rx, ry, rot] of [[-8, -4, 9, 4, -0.5], [8, -4, 9, 4, 0.5], [0, -9, 8, 5, 0]]) {
    ctx.save();
    ctx.translate(cx + sway + dx * s, y + dy * s);
    ctx.rotate(rot);
    ctx.beginPath();
    ctx.ellipse(0, 0, rx * s, ry * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawPlant(ctx, crop, stage, cx, baseY, s, t) {
  const sway = Math.sin(t * 1.2 + cx * 0.07) * 2 * s;
  ctx.save();
  ctx.translate(sway, 0);
  if (stage === 0) {
    // Sprout: two tiny leaves poking out of the soil.
    ctx.fillStyle = crop.leaf;
    ctx.beginPath();
    ctx.ellipse(cx - 4 * s, baseY - 4 * s, 5 * s, 3 * s, -0.5, 0, Math.PI * 2);
    ctx.ellipse(cx + 4 * s, baseY - 4 * s, 5 * s, 3 * s, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5a3d24';
    ctx.beginPath();
    ctx.arc(cx, baseY - 1 * s, 2 * s, 0, Math.PI * 2);
    ctx.fill();
  } else if (stage === 1) {
    // Growing: a short stem with young leaves.
    ctx.strokeStyle = '#4e8a4f';
    ctx.lineWidth = 3 * s;
    ctx.beginPath();
    ctx.moveTo(cx, baseY);
    ctx.lineTo(cx, baseY - 18 * s);
    ctx.stroke();
    drawLeaves(ctx, cx, baseY - 14 * s, 0.8 * s, crop.leaf, t);
  } else if (stage === 2) {
    // Nearly there: the plant's shape, fruit just forming.
    ctx.strokeStyle = '#4e8a4f';
    ctx.lineWidth = 4 * s;
    ctx.beginPath();
    ctx.moveTo(cx, baseY);
    ctx.lineTo(cx, baseY - 30 * s);
    ctx.stroke();
    drawLeaves(ctx, cx, baseY - 22 * s, 1.1 * s, crop.leaf, t);
    drawFruit(ctx, crop, cx, baseY - 34 * s, 5 * s, 0.7);
  } else {
    // Ready: full plant, ripe fruit, a glow that says "pick me".
    const pulse = 0.5 + 0.5 * Math.sin(t * 3 + cx);
    ctx.strokeStyle = `rgba(255, 210, 63, ${0.35 + 0.35 * pulse})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, baseY - 26 * s, 30 * s, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#4e8a4f';
    ctx.lineWidth = 4 * s;
    ctx.beginPath();
    ctx.moveTo(cx, baseY);
    ctx.lineTo(cx, baseY - 32 * s);
    ctx.stroke();
    drawLeaves(ctx, cx, baseY - 24 * s, 1.25 * s, crop.leaf, t);
    drawFruit(ctx, crop, cx, baseY - 38 * s, 8 * s, 1);
    drawSparkle(ctx, cx - 18 * s, baseY - 48 * s, 3 * s, t);
    drawSparkle(ctx, cx + 20 * s, baseY - 30 * s, 2.5 * s, t + 1);
  }
  ctx.restore();
}

function drawFruit(ctx, crop, x, y, r, alpha) {
  ctx.globalAlpha = alpha;
  ctx.fillStyle = crop.fruit;
  if (crop.id === 'sunpetal') {
    // A yellow bloom: petals around a dark centre.
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(x + Math.cos(a) * r, y + Math.sin(a) * r, r * 0.75, r * 0.4, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#c47f17';
    ctx.beginPath();
    ctx.arc(x, y, r * 0.55, 0, Math.PI * 2);
    ctx.fill();
  } else if (crop.id === 'carrot') {
    // Orange root tip poking out of the soil.
    ctx.beginPath();
    ctx.moveTo(x - r * 0.7, y - r * 0.4);
    ctx.lineTo(x + r * 0.7, y - r * 0.4);
    ctx.lineTo(x, y + r * 1.4);
    ctx.closePath();
    ctx.fill();
  } else if (crop.id === 'melon') {
    // A big striped melon resting on the ground.
    ctx.beginPath();
    ctx.ellipse(x, y + r * 0.9, r * 1.5, r * 1.1, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#3f7d44';
    ctx.lineWidth = 1.5;
    for (const dx of [-0.7, 0, 0.7]) {
      ctx.beginPath();
      ctx.moveTo(x + dx * r, y - r * 0.1);
      ctx.quadraticCurveTo(x + dx * r * 1.2, y + r, x + dx * r, y + r * 1.9);
      ctx.stroke();
    }
  } else if (crop.id === 'turnip') {
    // A pale root bulb, half buried, with a frost glint.
    ctx.beginPath();
    ctx.ellipse(x, y + r * 0.5, r * 1.1, r, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#b06a9e';
    ctx.beginPath();
    ctx.ellipse(x, y - r * 0.5, r * 0.8, r * 0.4, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (crop.id === 'moonberry') {
    // A cluster of purple berries.
    for (const [dx, dy, br] of [[-6, 0, 5], [5, -2, 5], [0, 5, 5], [-1, -6, 4]]) {
      ctx.beginPath();
      ctx.arc(x + dx * (r / 6), y + dy * (r / 6), br * (r / 6), 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#c9b3e8';
      ctx.beginPath();
      ctx.arc(x + dx * (r / 6) - 1.5, y + dy * (r / 6) - 1.5, 1.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = crop.fruit;
    }
  } else {
    // Lettuce: a ruffled green head.
    for (const [dx, dy, br] of [[-7, 2, 7], [7, 2, 7], [0, -4, 8], [0, 4, 7]]) {
      ctx.beginPath();
      ctx.arc(x + dx * (r / 7), y + dy * (r / 7), br * (r / 7), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#c9ec9a';
    ctx.beginPath();
    ctx.arc(x, y, r * 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawSparkle(ctx, x, y, r, t) {
  const a = 0.4 + 0.6 * Math.abs(Math.sin(t * 2 + x));
  ctx.globalAlpha = a;
  ctx.fillStyle = '#fff3b0';
  ctx.beginPath();
  ctx.moveTo(x, y - r * 2);
  ctx.lineTo(x + r * 0.6, y - r * 0.6);
  ctx.lineTo(x + r * 2, y);
  ctx.lineTo(x + r * 0.6, y + r * 0.6);
  ctx.lineTo(x, y + r * 2);
  ctx.lineTo(x - r * 0.6, y + r * 0.6);
  ctx.lineTo(x - r * 2, y);
  ctx.lineTo(x - r * 0.6, y - r * 0.6);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;
}

// ---- the tool cursor: the watering can in hand ----

function drawToolCursor(ctx, tool, x, y, t) {
  ctx.save();
  ctx.translate(x, y);
  if (tool === 'water') {
    // Watering can, tilted, with falling drops.
    ctx.fillStyle = '#5b8dd9';
    ctx.beginPath();
    ctx.ellipse(0, 0, 16, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#3a5a8a';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#4a76b8';
    ctx.beginPath();
    ctx.moveTo(12, -4);
    ctx.lineTo(26, -14);
    ctx.lineTo(30, -8);
    ctx.lineTo(14, 4);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#4a76b8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(-12, -2, 8, Math.PI * 0.6, Math.PI * 1.6);
    ctx.stroke();
    ctx.fillStyle = '#7fb3e8';
    const drop = (t * 60) % 18;
    for (const dx of [26, 31, 28]) {
      ctx.beginPath();
      ctx.arc(dx, -6 + drop, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (tool === 'plant') {
    // Trowel with a seed.
    ctx.fillStyle = '#8a5a33';
    ctx.fillRect(-2, -14, 5, 14);
    ctx.fillStyle = '#c9c9c9';
    ctx.beginPath();
    ctx.moveTo(-7, 0);
    ctx.lineTo(7, 0);
    ctx.lineTo(0, 16);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#e8b64c';
    ctx.beginPath();
    ctx.arc(10, -16, 3, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Harvest basket.
    ctx.strokeStyle = '#8a5a33';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, -2, 12, Math.PI, 0);
    ctx.stroke();
    ctx.fillStyle = '#b07a45';
    ctx.beginPath();
    ctx.moveTo(-13, -2);
    ctx.lineTo(13, -2);
    ctx.lineTo(9, 12);
    ctx.lineTo(-9, 12);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#8e6fc0';
    ctx.beginPath();
    ctx.arc(-4, -5, 4, 0, Math.PI * 2);
    ctx.arc(5, -5, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// ---- panels ----

function drawTopBar(ctx, state) {
  const season = seasonOfDay(state.day);
  ctx.fillStyle = '#2f5d3a';
  ctx.fillRect(0, 0, LAYOUT.W, LAYOUT.topH);
  text(ctx, 'Dewdrop Acres', 16, 36, 'bold 26px Georgia, serif', '#fff7d6');
  // Coins.
  ctx.fillStyle = '#f2c14e';
  ctx.beginPath();
  ctx.arc(268, 28, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8a5a10';
  ctx.font = 'bold 13px Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('C', 268, 33);
  text(ctx, `${state.coins} coins`, 286, 33, 'bold 17px Verdana, sans-serif', '#fff7d6');
  // Day and season.
  text(ctx, `Day ${state.day}  ·  ${season}  ·  Year ${yearOfDay(state.day)}`, 560, 33, 'bold 17px Verdana, sans-serif', '#fff7d6', 'center');
  // Weather.
  const w = state.weather;
  const wLabel = w === 'sunny' ? 'Sunny' : w === 'cloudy' ? 'Cloudy' : 'Rainy';
  text(ctx, wLabel, 800, 33, '16px Verdana, sans-serif', '#ffe9a8', 'center');
  if (w === 'sunny') {
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath();
    ctx.arc(748, 28, 9, 0, Math.PI * 2);
    ctx.fill();
  } else if (w === 'cloudy') {
    ctx.fillStyle = '#dfe6ea';
    ctx.beginPath();
    ctx.arc(744, 28, 7, 0, Math.PI * 2);
    ctx.arc(754, 28, 9, 0, Math.PI * 2);
    ctx.arc(764, 28, 7, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = '#7fb3e8';
    for (const dx of [-6, 0, 6]) {
      ctx.beginPath();
      ctx.arc(752 + dx, 34, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#b9c4cc';
    ctx.beginPath();
    ctx.arc(748, 24, 7, 0, Math.PI * 2);
    ctx.arc(758, 24, 9, 0, Math.PI * 2);
    ctx.fill();
  }
  // Buttons: End Day, Sound, Help. Positions land in state.hot.
  const hot = state.hot.buttons;
  hot.endDay = { x: 900, y: 10, w: 150, h: 36 };
  ctx.fillStyle = '#f2c14e';
  rr(ctx, 900, 10, 150, 36, 8);
  ctx.fill();
  text(ctx, 'End Day  (Space)', 975, 34, 'bold 15px Verdana, sans-serif', '#4a3200', 'center');
  hot.sound = { x: 1062, y: 10, w: 96, h: 36 };
  ctx.fillStyle = '#4a7a52';
  rr(ctx, 1062, 10, 96, 36, 8);
  ctx.fill();
  text(ctx, state.muted ? 'Sound: Off' : 'Sound: On', 1110, 34, '14px Verdana, sans-serif', '#fff7d6', 'center');
  hot.help = { x: 1170, y: 10, w: 46, h: 36 };
  ctx.fillStyle = '#4a7a52';
  rr(ctx, 1170, 10, 46, 36, 8);
  ctx.fill();
  text(ctx, '?', 1193, 34, 'bold 17px Verdana, sans-serif', '#fff7d6', 'center');
}

function drawCalendar(ctx, state) {
  ctx.fillStyle = '#f7f0dd';
  ctx.fillRect(0, LAYOUT.calY, LAYOUT.W, LAYOUT.calH);
  text(ctx, 'Season calendar', 16, LAYOUT.calY + 22, 'bold 13px Verdana, sans-serif', '#5a4a2a');
  const cellW = 30;
  const x0 = 150;
  const y = LAYOUT.calY + 6;
  for (let d = 1; d <= 28; d++) {
    const season = SEASONS[Math.floor((d - 1) / 7)];
    const x = x0 + (d - 1) * (cellW + 2);
    const current = d === ((state.day - 1) % 28) + 1;
    ctx.fillStyle = current ? '#f2c14e' : SEASON_COLORS[season] + '55';
    rr(ctx, x, y, cellW, 22, 4);
    ctx.fill();
    if (current) {
      ctx.strokeStyle = '#8a5a10';
      ctx.lineWidth = 2;
      rr(ctx, x, y, cellW, 22, 4);
      ctx.stroke();
    }
    text(ctx, `${d}`, x + cellW / 2, y + 16, 'bold 11px Verdana, sans-serif', '#3a2f1a', 'center');
    if ((d - 1) % 7 === 0) {
      text(ctx, season, x, y - 1 + 0, 'bold 10px Verdana, sans-serif', '#5a4a2a');
    }
  }
  const season = seasonOfDay(state.day);
  text(ctx, `${season} · day ${seasonDayOf(state.day)} of 7`, 1060, LAYOUT.calY + 22, 'bold 13px Verdana, sans-serif', '#5a4a2a');
}

function drawSeedPanel(ctx, state) {
  const x = LAYOUT.leftX;
  const w = LAYOUT.leftW;
  ctx.fillStyle = '#fffaf0';
  rr(ctx, x, 98, w, 606, 10);
  ctx.fill();
  ctx.strokeStyle = '#d8c9a3';
  ctx.lineWidth = 1;
  rr(ctx, x, 98, w, 606, 10);
  ctx.stroke();
  text(ctx, 'Seed inventory', x + 14, 124, 'bold 16px Verdana, sans-serif', '#3a5a2f');
  text(ctx, 'Click a seed to plant it.  + buys one.', x + 14, 144, '11px Verdana, sans-serif', '#7a6a4a');
  state.hot.seeds = [];
  let y = 154;
  for (const crop of CROPS) {
    const owned = state.seeds[crop.id];
    const selected = state.selectedSeed === crop.id && state.tool === 'plant';
    ctx.fillStyle = selected ? '#e8f5d8' : '#f7f0dd';
    rr(ctx, x + 10, y, w - 20, 56, 8);
    ctx.fill();
    if (selected) {
      ctx.strokeStyle = '#4e8a4f';
      ctx.lineWidth = 2;
      rr(ctx, x + 10, y, w - 20, 56, 8);
      ctx.stroke();
    }
    // Seed icon: a little sprout in the crop's colours.
    drawPlant(ctx, crop, 1, x + 34, y + 44, 0.55, state.time);
    text(ctx, crop.name, x + 58, y + 22, 'bold 14px Verdana, sans-serif', '#2f3a24');
    const season = seasonOfDay(state.day);
    const days = effectiveDays(crop, season);
    const fav = crop.season === season ? '  ★ in season!' : crop.season ? `  · loves ${crop.season}` : '';
    text(ctx, `${days}d · ${crop.seedCost}c a seed${fav}`, x + 58, y + 40, '12px Verdana, sans-serif', '#5a6a4a');
    text(ctx, `x${owned}`, x + w - 66, y + 34, 'bold 16px Verdana, sans-serif', owned > 0 ? '#2f5d3a' : '#b0a080');
    // Buy button.
    const buy = { x: x + w - 52, y: y + 12, w: 34, h: 32 };
    ctx.fillStyle = state.coins >= crop.seedCost ? '#4e8a4f' : '#b9c4b0';
    rr(ctx, buy.x, buy.y, buy.w, buy.h, 6);
    ctx.fill();
    text(ctx, '+', buy.x + 17, buy.y + 23, 'bold 18px Verdana, sans-serif', '#ffffff', 'center');
    state.hot.seeds.push({ x: x + 10, y, w: w - 20, h: 56, id: crop.id, buy });
    y += 64;
  }
  // Season tip.
  const season = seasonOfDay(state.day);
  const fav = CROPS.filter((c) => c.season === season);
  ctx.fillStyle = '#fdf3d0';
  rr(ctx, x + 10, y + 6, w - 20, 74, 8);
  ctx.fill();
  text(ctx, `${season} tip`, x + 22, y + 30, 'bold 13px Verdana, sans-serif', '#8a5a10');
  text(ctx, `${fav.map((c) => c.name).join(' + ')} grow a day`, x + 22, y + 50, '12px Verdana, sans-serif', '#5a4a2a');
  text(ctx, 'faster and sell for 50% more now.', x + 22, y + 66, '12px Verdana, sans-serif', '#5a4a2a');
  text(ctx, 'Water carries overnight: wet soil', x + 14, 668, '11px Verdana, sans-serif', '#7a6a4a');
  text(ctx, 'grows crops while you sleep. Rain', x + 14, 684, '11px Verdana, sans-serif', '#7a6a4a');
  text(ctx, 'waters every bed for free.', x + 14, 700, '11px Verdana, sans-serif', '#7a6a4a');
}

function drawHarvestPanel(ctx, state) {
  const x = LAYOUT.rightX;
  const w = LAYOUT.rightW;
  ctx.fillStyle = '#fffaf0';
  rr(ctx, x, 98, w, 606, 10);
  ctx.fill();
  ctx.strokeStyle = '#d8c9a3';
  ctx.lineWidth = 1;
  rr(ctx, x, 98, w, 606, 10);
  ctx.stroke();
  text(ctx, 'Harvest inventory', x + 14, 124, 'bold 16px Verdana, sans-serif', '#3a5a2f');
  let y = 140;
  let totalValue = 0;
  const season = seasonOfDay(state.day);
  for (const crop of CROPS) {
    const n = state.harvest[crop.id];
    const value = n * sellValue(crop, season);
    totalValue += value;
    text(ctx, crop.name, x + 14, y + 16, '13px Verdana, sans-serif', '#2f3a24');
    text(ctx, `x${n}`, x + 170, y + 16, 'bold 13px Verdana, sans-serif', n > 0 ? '#2f5d3a' : '#b0a080');
    text(ctx, `${value}c`, x + w - 16, y + 16, '13px Verdana, sans-serif', '#5a6a4a', 'right');
    y += 26;
  }
  text(ctx, `Harvest value: ${totalValue}c`, x + 14, y + 20, 'bold 13px Verdana, sans-serif', '#2f5d3a');
  // Daily goal.
  const g = state.goal;
  const prog = goalProgress(state);
  const gy = y + 44;
  ctx.fillStyle = g.done || prog >= g.n ? '#e8f5d8' : '#fdf3d0';
  rr(ctx, x + 10, gy, w - 20, 66, 8);
  ctx.fill();
  text(ctx, "Today's goal", x + 22, gy + 20, 'bold 13px Verdana, sans-serif', '#8a5a10');
  text(ctx, `${g.text}  —  ${Math.min(prog, g.n)}/${g.n}`, x + 22, gy + 40, '13px Verdana, sans-serif', '#5a4a2a');
  text(ctx, prog >= g.n ? 'Done! +15c at dusk' : 'Finish it before dusk', x + 22, gy + 58, '12px Verdana, sans-serif', '#7a6a4a');
  // Score and forecast.
  const sy = gy + 80;
  text(ctx, `Score: ${state.score}`, x + 14, sy + 18, 'bold 15px Verdana, sans-serif', '#2f5d3a');
  text(ctx, `Earned all season: ${state.earned}c`, x + 14, sy + 40, '13px Verdana, sans-serif', '#5a6a4a');
  const fy = sy + 56;
  ctx.fillStyle = '#e8f1f7';
  rr(ctx, x + 10, fy, w - 20, 52, 8);
  ctx.fill();
  const tomorrowWeather = weatherForDay(state.day + 1);
  const fwMeaning =
    tomorrowWeather === 'rainy' ? 'free watering!' : tomorrowWeather === 'sunny' ? 'soil dries fast' : 'slow drying';
  text(ctx, "Tomorrow's forecast", x + 22, fy + 20, 'bold 13px Verdana, sans-serif', '#3a5a7a');
  text(ctx, `${tomorrowWeather} — ${fwMeaning}`, x + 22, fy + 40, '12px Verdana, sans-serif', '#5a6a7a');
  text(ctx, 'Keys: 1 plant · 2 water · 3 harvest', x + 14, 668, '11px Verdana, sans-serif', '#7a6a4a');
  text(ctx, 'Q W E R T Y pick a seed · Space ends day', x + 14, 684, '11px Verdana, sans-serif', '#7a6a4a');
  text(ctx, 'Click a plot to use the tool in hand.', x + 14, 700, '11px Verdana, sans-serif', '#7a6a4a');
}

function drawGarden(ctx, state) {
  const t = state.time;
  const season = seasonOfDay(state.day);
  // Lawn.
  const g = ctx.createLinearGradient(0, LAYOUT.gardenY, 0, 640);
  if (season === 'Winter') {
    g.addColorStop(0, '#dfe9ee');
    g.addColorStop(1, '#c3d4de');
  } else if (season === 'Autumn') {
    g.addColorStop(0, '#b9c98a');
    g.addColorStop(1, '#9db36a');
  } else {
    g.addColorStop(0, '#a5cf7e');
    g.addColorStop(1, '#86b364');
  }
  ctx.fillStyle = g;
  ctx.fillRect(LAYOUT.gardenX, LAYOUT.gardenY, 672, 542);
  // Drifting clouds and a sun.
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (let i = 0; i < 3; i++) {
    const cx = LAYOUT.gardenX + ((t * 6 + i * 260) % 720);
    const cy = LAYOUT.gardenY + 14 + i * 10;
    ctx.beginPath();
    ctx.arc(cx, cy, 12, 0, Math.PI * 2);
    ctx.arc(cx + 14, cy + 2, 9, 0, Math.PI * 2);
    ctx.fill();
  }
  // Butterflies.
  if (season !== 'Winter') {
    for (let i = 0; i < 2; i++) {
      const bx = LAYOUT.gardenX + 120 + i * 300 + Math.sin(t * 0.7 + i * 2) * 40;
      const by = LAYOUT.gardenY + 60 + Math.cos(t * 0.9 + i) * 18;
      const flap = Math.sin(t * 10 + i) * 0.6;
      ctx.fillStyle = i === 0 ? '#e8a0c0' : '#f2c14e';
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(flap * 0.4);
      ctx.beginPath();
      ctx.ellipse(-4, 0, 5, 3, -0.5, 0, Math.PI * 2);
      ctx.ellipse(4, 0, 5, 3, 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
  // Snow in winter.
  if (season === 'Winter') {
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    for (let i = 0; i < 24; i++) {
      const sx = LAYOUT.gardenX + ((i * 97 + t * 12) % 672);
      const sy = LAYOUT.gardenY + ((i * 53 + t * 22) % 542);
      ctx.beginPath();
      ctx.arc(sx, sy, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Beds.
  state.hot.plots = [];
  const bedNames = ['Bed A', 'Bed B', 'Bed C', 'Bed D'];
  for (let bed = 0; bed < 4; bed++) {
    const o = bedOrigin(bed);
    ctx.fillStyle = '#8a5a33';
    rr(ctx, o.x, o.y, LAYOUT.bedW, LAYOUT.bedH, 10);
    ctx.fill();
    ctx.fillStyle = '#6f4525';
    rr(ctx, o.x + 5, o.y + 5, LAYOUT.bedW - 10, LAYOUT.bedH - 10, 8);
    ctx.fill();
    text(ctx, bedNames[bed], o.x + 12, o.y + 22, 'bold 13px Verdana, sans-serif', '#f7e8c8');
    for (let row = 0; row < 2; row++) {
      for (let col = 0; col < 3; col++) {
        const idx = plotIndex(bed, col, row);
        const r = plotRect(bed, col, row);
        const plot = state.plots[idx];
        const wet = plot.moisture / 100;
        ctx.fillStyle = lerpColor('#c49a68', '#7d5a38', wet);
        rr(ctx, r.x, r.y, r.w, r.h, 7);
        ctx.fill();
        // Soil speckles.
        ctx.fillStyle = 'rgba(0,0,0,0.12)';
        for (let s = 0; s < 5; s++) {
          const sx = r.x + 12 + ((idx * 31 + s * 17) % 72);
          const sy = r.y + 12 + ((idx * 13 + s * 29) % 80);
          ctx.beginPath();
          ctx.arc(sx, sy, 2, 0, Math.PI * 2);
          ctx.fill();
        }
        if (plot.crop) {
          const crop = cropById(plot.crop);
          const days = effectiveDays(crop, season);
          const stage = stageOf(plot.progress, days);
          drawPlant(ctx, crop, stage, r.x + r.w / 2, r.y + r.h - 16, 1, t);
          if (stage === 3) {
            text(ctx, 'READY', r.x + r.w / 2, r.y + 14, 'bold 10px Verdana, sans-serif', '#fff3b0', 'center');
          }
        } else {
          text(ctx, 'empty', r.x + r.w / 2, r.y + r.h / 2 + 4, '11px Verdana, sans-serif', 'rgba(60,40,20,0.45)', 'center');
        }
        // Moisture bar.
        ctx.fillStyle = 'rgba(0,0,0,0.25)';
        ctx.fillRect(r.x + 8, r.y + r.h - 8, r.w - 16, 4);
        ctx.fillStyle = wet > 0.66 ? '#5b8dd9' : wet > 0.3 ? '#7fb3e8' : '#e8b64c';
        ctx.fillRect(r.x + 8, r.y + r.h - 8, (r.w - 16) * wet, 4);
        // Hover ring.
        if (state.hoverPlot === idx) {
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2;
          rr(ctx, r.x, r.y, r.w, r.h, 7);
          ctx.stroke();
        }
        state.hot.plots.push({ x: r.x, y: r.y, w: r.w, h: r.h, i: idx });
      }
    }
  }
}

function drawToolBelt(ctx, state) {
  const y = LAYOUT.beltY;
  const tools = [
    { id: 'plant', label: 'Plant  (1)', hint: 'Trowel' },
    { id: 'water', label: 'Water  (2)', hint: 'Watering can' },
    { id: 'harvest', label: 'Harvest  (3)', hint: 'Basket' },
  ];
  text(ctx, 'Tool in hand:', 400, y + 32, 'bold 14px Verdana, sans-serif', '#fff7d6');
  state.hot.tools = [];
  let x = 520;
  for (const tool of tools) {
    const selected = state.tool === tool.id;
    ctx.fillStyle = selected ? '#f2c14e' : '#4a7a52';
    rr(ctx, x, y, 108, LAYOUT.beltH, 9);
    ctx.fill();
    if (selected) {
      ctx.strokeStyle = '#fff7d6';
      ctx.lineWidth = 2;
      rr(ctx, x, y, 108, LAYOUT.beltH, 9);
      ctx.stroke();
    }
    drawToolCursor(ctx, tool.id, x + 16, y + 26, state.time);
    text(ctx, tool.label, x + 48, y + 24, 'bold 12px Verdana, sans-serif', selected ? '#4a3200' : '#fff7d6');
    text(ctx, tool.hint, x + 48, y + 40, '11px Verdana, sans-serif', selected ? '#6a4a10' : '#cfe3c8');
    state.hot.tools.push({ x, y, w: 108, h: LAYOUT.beltH, tool: tool.id });
    x += 118;
  }
  const seed = cropById(state.selectedSeed);
  const seedShort = seed.name.split(' ').pop();
  text(ctx, `${seedShort} x${state.seeds[seed.id]}`, 968, y + 32, '13px Verdana, sans-serif', '#fff7d6', 'right');
}

function drawToasts(ctx, state) {
  const now = state.time;
  state.toasts = state.toasts.filter((t) => t.until > now);
  let y = 620;
  for (const toast of state.toasts) {
    const alpha = Math.min(1, (toast.until - now) / 0.6);
    ctx.globalAlpha = alpha;
    ctx.font = 'bold 14px Verdana, sans-serif';
    const w = ctx.measureText(toast.text).width + 24;
    ctx.fillStyle = 'rgba(47, 93, 58, 0.92)';
    rr(ctx, 640 - w / 2, y, w, 28, 8);
    ctx.fill();
    ctx.fillStyle = toast.color;
    ctx.textAlign = 'center';
    ctx.fillText(toast.text, 640, y + 19);
    ctx.globalAlpha = 1;
    y -= 34;
  }
}

function drawSummary(ctx, state) {
  const s = state.summary;
  if (!s) return;
  ctx.fillStyle = 'rgba(20, 30, 20, 0.55)';
  ctx.fillRect(0, 0, LAYOUT.W, LAYOUT.H);
  ctx.fillStyle = '#fffaf0';
  rr(ctx, 440, 220, 400, 260, 12);
  ctx.fill();
  ctx.strokeStyle = '#d8c9a3';
  rr(ctx, 440, 220, 400, 260, 12);
  ctx.stroke();
  text(ctx, `Night falls — Day ${s.day} ends`, 640, 258, 'bold 19px Georgia, serif', '#2f5d3a', 'center');
  text(ctx, `${s.grew} crop${s.grew === 1 ? '' : 's'} grew overnight`, 640, 296, '15px Verdana, sans-serif', '#3a2f1a', 'center');
  text(ctx, `${s.ready} crop${s.ready === 1 ? '' : 's'} ready to harvest`, 640, 322, '15px Verdana, sans-serif', '#3a2f1a', 'center');
  text(ctx, `Tomorrow: ${s.weather} in ${s.season}`, 640, 348, '15px Verdana, sans-serif', '#3a2f1a', 'center');
  if (s.bonus > 0) text(ctx, `Goal complete! +${s.bonus} coins`, 640, 374, 'bold 15px Verdana, sans-serif', '#2f5d3a', 'center');
  text(ctx, 'Click anywhere to start the new day', 640, 420, '13px Verdana, sans-serif', '#7a6a4a', 'center');
  text(ctx, 'Water carries over — wet soil keeps growing.', 640, 444, '12px Verdana, sans-serif', '#7a6a4a', 'center');
}

function drawHelp(ctx, state) {
  if (!state.showHelp) return;
  ctx.fillStyle = 'rgba(20, 30, 20, 0.55)';
  ctx.fillRect(0, 0, LAYOUT.W, LAYOUT.H);
  ctx.fillStyle = '#fffaf0';
  rr(ctx, 390, 170, 500, 380, 12);
  ctx.fill();
  text(ctx, 'How to play Dewdrop Acres', 640, 210, 'bold 20px Georgia, serif', '#2f5d3a', 'center');
  const lines = [
    'Plant seeds, water the soil, harvest when ripe.',
    'Crops only grow overnight if their soil is wet.',
    'Rain waters every bed for free. Sun dries soil fast.',
    'Each season favours a crop: it grows a day sooner',
    'and sells for 50% more. Plant with the season!',
    '',
    'Mouse: click a plot to use the tool in hand.',
    'Keys: 1 plant · 2 water · 3 harvest · Space ends day',
    'Q W E R T Y pick a seed · M toggles sound',
    '',
    'Finish the daily goal before dusk for +15 coins.',
    'Press H or click ? to close this help.',
  ];
  let y = 244;
  for (const line of lines) {
    text(ctx, line, 640, y, '14px Verdana, sans-serif', '#3a2f1a', 'center');
    y += 24;
  }
}

// ---- the frame ----

export function drawGame(ctx, state) {
  const t = state.time;
  // Page background behind the panels.
  ctx.fillStyle = '#efe7d2';
  ctx.fillRect(0, 0, LAYOUT.W, LAYOUT.H);
  drawTopBar(ctx, state);
  drawCalendar(ctx, state);
  drawGarden(ctx, state);
  drawSeedPanel(ctx, state);
  drawHarvestPanel(ctx, state);
  // Tool belt sits on a dark strip across the garden's foot.
  ctx.fillStyle = '#2f5d3a';
  ctx.fillRect(LAYOUT.gardenX, LAYOUT.beltY - 4, 672, 60);
  drawToolBelt(ctx, state);
  drawToasts(ctx, state);
  drawSummary(ctx, state);
  drawHelp(ctx, state);
  // The tool in hand follows the mouse.
  if (state.mouse.inside && !state.summary && !state.showHelp) {
    drawToolCursor(ctx, state.tool, state.mouse.x, state.mouse.y, t);
  }
  // Hover tooltip over a plot.
  if (state.hoverPlot >= 0 && !state.summary && !state.showHelp) {
    const plot = state.plots[state.hoverPlot];
    const label = plot.crop
      ? `${cropById(plot.crop).name} — ${Math.round(plot.moisture)}% wet`
      : `Empty bed — ${Math.round(plot.moisture)}% wet`;
    ctx.font = '12px Verdana, sans-serif';
    const w = ctx.measureText(label).width + 18;
    const tx = Math.min(Math.max(state.mouse.x + 14, 8), LAYOUT.W - w - 8);
    const ty = Math.max(state.mouse.y - 30, 96);
    ctx.fillStyle = 'rgba(30, 45, 30, 0.92)';
    rr(ctx, tx, ty, w, 24, 6);
    ctx.fill();
    ctx.fillStyle = '#fff7d6';
    ctx.textAlign = 'left';
    ctx.fillText(label, tx + 9, ty + 16);
  }
}
