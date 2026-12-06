// Pure deterministic small-oak footprint, also used by the Node tests.
export function infectedOakPlan() {
  const blocks = new Map();
  const put = (x, y, z, type) => blocks.set(`${x},${y},${z}`, { x, y, z, type });
  for (let y = 3; y <= 4; y++) {
    for (let x = -2; x <= 2; x++) {
      for (let z = -2; z <= 2; z++) {
        if (Math.abs(x) === 2 && Math.abs(z) === 2) continue;
        put(x, y, z, "parasitos:infected_oak_leaves");
      }
    }
  }
  for (let x = -1; x <= 1; x++) {
    for (let z = -1; z <= 1; z++) {
      put(x, 5, z, "parasitos:infected_oak_leaves");
      if (Math.abs(x) + Math.abs(z) <= 1) put(x, 6, z, "parasitos:infected_oak_leaves");
    }
  }
  for (let y = 0; y <= 4; y++) put(0, y, 0, "parasitos:infected_oak_log");
  put(1, 2, 0, "parasitos:infected_bee_nest");
  return [...blocks.values()];
}
