// Puts the whole junction together. Each step lives in its own file.
import { buildBuildings } from './buildings.js';
import { buildBunting } from './bunting.js';
import { buildDebris, upgradeRubble } from './debris.js';
import { buildFires } from './fires.js';
import { buildGround } from './ground.js';
import { buildMetroViaduct, upgradeMetroViaduct } from './metroViaduct.js';
import { buildSouthBarricade } from './southBarricade.js';
import { buildStreetPoles } from './streetPoles.js';
import { scatterStreetProps } from './streetProps.js';
import { buildTrees, upgradeTrees } from './trees.js';
import { buildAbandonedVehicles, upgradeVehicles } from './vehicles.js';

/**
 * Builds the level from simple shapes. Needs no model files.
 * Buildings, trees and bunting draw from one seeded random sequence (core/math.js), so
 * changing their order changes how they look.
 */
export function buildWorld() {
  buildGround();
  buildBuildings();
  buildMetroViaduct();
  buildAbandonedVehicles();
  buildSouthBarricade();
  buildTrees();
  buildStreetPoles();
  buildBunting();
  buildDebris();
  buildFires();
}

/** Swaps simple shapes for glTF models and adds the details that only exist as models. Call once loadModels() has finished. */
export function addLoadedModelsToWorld() {
  upgradeVehicles();
  upgradeMetroViaduct();
  upgradeTrees();
  upgradeRubble();
  scatterStreetProps();
}
