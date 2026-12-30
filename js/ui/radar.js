// The round minimap. It turns with the player, so "up" is always straight ahead.
import { ROAD_HALF_WIDTH, ROAD_LENGTH_LIMIT, SOUTH_BARRICADE_Z } from '../core/constants.js';
import { byId } from '../core/dom.js';
import { SPAWN_POINTS } from '../game/spawnPoints.js';
import { PICKUP_COLORS } from '../pickups/pickupTypes.js';
import { pickups, zombies } from '../state/entities.js';
import { view } from '../state/gameState.js';
import { player } from '../state/playerState.js';

const RADIUS = 85; // pixels; the canvas in index.html is twice this size
const RANGE = 45; // metres from the centre to the edge
const SCALE = RADIUS / RANGE; // pixels per metre

const ZOMBIE_DOTS = {
  giant: { color: '#ff00ff', radius: 5 },
  brute: { color: '#ff7a00', radius: 3.5 },
  constable: { color: '#ffd34a', radius: 3 },
  vendor: { color: '#9acd32', radius: 3 },
};
const DEFAULT_ZOMBIE_DOT = { color: '#ff2a2a', radius: 2.5 };

const ctx = byId('radar').getContext('2d');

const toCssColor = (hex) => `#${hex.toString(16).padStart(6, '0')}`;

/** Draws a dot at a position in the world. */
function drawDot(x, z, radius, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x * SCALE, z * SCALE, radius, 0, Math.PI * 2);
  ctx.fill();
}

/** Fills a rectangle given in world metres. */
function fillWorldRect(west, north, width, depth) {
  ctx.fillRect(west * SCALE, north * SCALE, width * SCALE, depth * SCALE);
}

function drawRoads() {
  const roadWidth = ROAD_HALF_WIDTH * 2;
  ctx.fillStyle = 'rgba(160,150,135,.28)';
  fillWorldRect(-ROAD_HALF_WIDTH, -ROAD_LENGTH_LIMIT, roadWidth, ROAD_LENGTH_LIMIT + SOUTH_BARRICADE_Z);
  fillWorldRect(-ROAD_LENGTH_LIMIT, -ROAD_HALF_WIDTH, ROAD_LENGTH_LIMIT * 2, roadWidth);
}

function drawPickups() {
  for (const { type, x, z } of pickups) {
    ctx.fillStyle = toCssColor(PICKUP_COLORS[type]);
    ctx.fillRect(x * SCALE - 3.5, z * SCALE - 3.5, 7, 7);
  }
}

function drawZombies() {
  for (const { type, position, isDead } of zombies) {
    if (isDead) continue;
    const { color, radius } = ZOMBIE_DOTS[type] ?? DEFAULT_ZOMBIE_DOT;
    drawDot(position.x, position.z, radius, color);
  }
}

/** The player's arrow in the centre, and a ring at half the range. */
function drawOverlay() {
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.moveTo(RADIUS, RADIUS - 7);
  ctx.lineTo(RADIUS - 5, RADIUS + 5);
  ctx.lineTo(RADIUS + 5, RADIUS + 5);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.15)';
  ctx.beginPath();
  ctx.arc(RADIUS, RADIUS, RADIUS * 0.5, 0, Math.PI * 2);
  ctx.stroke();
}

export function drawRadar() {
  ctx.clearRect(0, 0, RADIUS * 2, RADIUS * 2);
  ctx.save();
  ctx.beginPath();
  ctx.arc(RADIUS, RADIUS, RADIUS - 1, 0, Math.PI * 2);
  ctx.clip();

  // From here on, draw in world coordinates: the player is at the centre, facing up.
  ctx.translate(RADIUS, RADIUS);
  ctx.rotate(view.yaw);
  ctx.translate(-player.position.x * SCALE, -player.position.z * SCALE);

  drawRoads();
  for (const { x, z } of SPAWN_POINTS) drawDot(x, z, 5, 'rgba(255,60,40,.5)');
  drawPickups();
  drawZombies();
  ctx.restore();

  drawOverlay();
}
