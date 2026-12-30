// A fixed set of objects that are reused in turn. Short-lived visuals (tracers, smoke,
// blood, damage numbers) take the next item instead of creating a new one, so nothing is
// allocated while shooting. When every item is busy, the oldest one is recycled.

/**
 * @param {number} size number of items to create up front
 * @param {(index: number) => T} createItem
 * @template T
 */
export function createRingPool(size, createItem) {
  const items = Array.from({ length: size }, (_, index) => createItem(index));
  let nextIndex = 0;
  return {
    items,
    /** Returns the least recently used item. */
    next() {
      const item = items[nextIndex];
      nextIndex = (nextIndex + 1) % size;
      return item;
    },
  };
}
