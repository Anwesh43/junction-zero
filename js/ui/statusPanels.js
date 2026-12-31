// The permanent HUD panels: health, stamina, weapon, score and level.
import { byId } from '../core/dom.js';
import { countLivingZombies } from '../state/entities.js';
import { game, GamePhase } from '../state/gameState.js';
import { inputMode } from '../state/inputState.js';
import { currentAmmo, player } from '../state/playerState.js';
import { WEAPON_SLOTS, WEAPONS } from '../weapons/weaponCatalog.js';

const LOW_AMMO_RATIO = 0.25;

let lastSnapshot = '';

function updateBars() {
  byId('hpb').style.width = `${(player.health / player.maxHealth) * 100}%`;
  byId('hpt').textContent = `${Math.ceil(player.health)} / ${player.maxHealth}`;
  byId('stb').style.width = `${(player.stamina / player.maxStamina) * 100}%`;
  byId('stt').textContent = `${Math.floor(player.stamina)} / ${player.maxStamina}`;
}

function getAmmoHint(weapon, { ammoInMagazine, reserveAmmo }) {
  if (player.reloadTimer > 0) return 'RELOADING…';
  if (ammoInMagazine === 0 && reserveAmmo === 0) return 'NO AMMO: switch weapon';
  if (ammoInMagazine <= Math.ceil(weapon.magazineSize * LOW_AMMO_RATIO)) {
    return inputMode.isTouch ? 'Low ammo: reload' : 'Low ammo: press R';
  }
  return '';
}

function renderWeaponSlot(weaponId, index) {
  const ownedClass = player.weapons[weaponId] ? 'own' : '';
  const currentClass = weaponId === player.currentWeapon ? 'cur' : '';
  return `<span class="${ownedClass} ${currentClass}">${index + 1} ${weaponId.toUpperCase()}</span>`;
}

function renderWeaponPanel(weapon, ammo) {
  const reserve = ammo.reserveAmmo === Infinity ? '∞' : ammo.reserveAmmo;
  byId('wname').textContent = weapon.name;
  byId('ammo').innerHTML = `${ammo.ammoInMagazine}<small> / ${reserve}</small>`;
  byId('reload').textContent = getAmmoHint(weapon, ammo);
  byId('slots').innerHTML = WEAPON_SLOTS.map(renderWeaponSlot).join('');
}

function renderScorePanel(weapon) {
  const damagePerShot = Math.round(weapon.damage * weapon.pelletsPerShot * player.damageMultiplier);
  byId('stats').innerHTML =
    `SCORE <b>${game.score}</b><br>KILLS <b>${game.kills}</b><br>` +
    `ATTACK <b>×${player.damageMultiplier.toFixed(2)}</b>` +
    `<span class="key-only" style="opacity:.8"> · ${damagePerShot} dmg/shot</span>`;
}

function renderLevelPanel(livingCount) {
  byId('lvlt').textContent = `LEVEL ${game.level}`;
  byId('lvls').textContent =
    game.phase === GamePhase.INTERMISSION
      ? `NEXT WAVE IN ${Math.ceil(game.intermissionTimer)}`
      : `ZOMBIES LEFT: ${livingCount + game.zombiesToSpawn}`;
}

export function updateStatusPanels() {
  updateBars();

  const weapon = WEAPONS[player.currentWeapon];
  const ammo = currentAmmo();
  const livingCount = countLivingZombies();

  // The text panels are only rebuilt when a value in them changed. List every such value here.
  const snapshot = [
    player.currentWeapon,
    ammo.ammoInMagazine,
    ammo.reserveAmmo,
    player.reloadTimer > 0,
    Object.keys(player.weapons),
    player.damageMultiplier,
    game.score,
    game.kills,
    game.level,
    game.phase,
    game.zombiesToSpawn,
    Math.ceil(game.intermissionTimer),
    livingCount,
  ].join('|');
  if (snapshot === lastSnapshot) return;
  lastSnapshot = snapshot;

  renderWeaponPanel(weapon, ammo);
  renderScorePanel(weapon);
  renderLevelPanel(livingCount);
}
