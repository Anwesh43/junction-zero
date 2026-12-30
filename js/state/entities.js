// Live objects in the street. Kept apart from the code that creates and updates them so that
// the radar, the shooting code and the spawners can all read the lists without import cycles.

/** Zombies, including dead ones still playing their death animation (zombies/zombieFactory.js). */
export const zombies = [];

/** Items lying on the ground (pickups/pickupFactory.js). */
export const pickups = [];

export const countLivingZombies = () => zombies.filter((zombie) => !zombie.isDead).length;
