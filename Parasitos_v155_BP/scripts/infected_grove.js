import { world, system, BlockPermutation, EquipmentSlot, EntityComponentTypes } from "@minecraft/server";
import { infectedOakPlan } from "./grove_plan.js";

const NESTS = new Set(["parasitos:infected_bee_nest", "parasitos:infected_beehive"]);
const AIR = new Set(["minecraft:air", "minecraft:cave_air", "minecraft:void_air"]);
const PLAN = infectedOakPlan();

function creative(player) {
  return ["creative", "spectator"].includes(String(player.getGameMode()).toLowerCase());
}

function growFromSapling(event) {
  const player = event.source;
  const origin = event.block;
  if (player?.typeId !== "minecraft:player" || origin?.typeId !== "minecraft:oak_sapling") return;
  if (player.dimension.id !== "minecraft:overworld") {
    player.sendMessage("§cEl roble infectado necesita plantarse en el Overworld.");
    return;
  }
  const slot = player.getComponent(EntityComponentTypes.Equippable)?.getEquipmentSlot(EquipmentSlot.Mainhand);
  const stack = slot?.getItem();
  if (stack?.typeId !== "parasitos:parasite_flesh") return;
  const dimension = origin.dimension;
  const base = origin.location;
  const changes = [];
  try {
    // Preflight the entire footprint before editing anything: no structures,
    // containers, foliage, entities or terrain are overwritten by convenience.
    for (const entry of PLAN) {
      const block = dimension.getBlock({ x: base.x + entry.x, y: base.y + entry.y, z: base.z + entry.z });
      const isOrigin = entry.x === 0 && entry.y === 0 && entry.z === 0;
      if (!block || !(isOrigin ? block.typeId === "minecraft:oak_sapling" : AIR.has(block.typeId))) {
        player.sendMessage("§cDejá libre el espacio del árbol: 5×5 y 7 bloques de alto.");
        return;
      }
      changes.push({ block, old: block.permutation, next: BlockPermutation.resolve(entry.type) });
    }
    // Avoid generating a tree through a player or mob.
    const occupied = dimension.getEntities({
      location: { x: base.x + 0.5, y: base.y + 3.5, z: base.z + 0.5 },
      maxDistance: 8
    });
    // Block collisions are already preflighted; entities can move away normally.
    // Only prevent trunk/low-nest overlap where a player could become trapped.
    for (const entity of occupied) {
      const p = entity.location;
      if (p.y < base.y + 5 && p.y + 1.8 > base.y && p.x >= base.x - 0.3 && p.x < base.x + 1.3 && p.z >= base.z - 0.3 && p.z < base.z + 1.3) {
        player.sendMessage("§cAlejate del brote para que crezca el tronco.");
        return;
      }
    }
    let applied = 0;
    try {
      for (const change of changes) {
        change.block.setPermutation(change.next);
        applied++;
      }
      if (!creative(player)) {
        if (stack.amount > 1) { stack.amount--; slot.setItem(stack); }
        else slot.setItem(undefined);
      }
    } catch (error) {
      for (let i = applied - 1; i >= 0; i--) {
        try { changes[i].block.setPermutation(changes[i].old); } catch {}
      }
      throw error;
    }
    dimension.playSound("mob.zombie.infect", base, { volume: 0.8, pitch: 0.7 });
    player.sendMessage("§dEl parásito ha invadido el roble y su nido.");
  } catch (error) {
    console.warn(`[parasitos:grove] No se pudo completar el crecimiento: ${error}`);
  }
}

export function registerInfectedGrove(initEvent) {
  initEvent.itemComponentRegistry.registerCustomComponent("parasitos:infect_tree", { onUseOn: growFromSapling });
}

world.afterEvents.playerBreakBlock.subscribe((event) => {
  if (!NESTS.has(event.brokenBlockPermutation.type.id) || creative(event.player)) return;
  const dimension = event.dimension;
  const base = event.block.location;
  system.run(() => {
    try {
      const nearby = dimension.getEntities({ type: "parasitos:infected_bee", location: base, maxDistance: 24 }).length;
      const count = Math.max(0, Math.min(2, 4 - nearby));
      let spawned = 0;
      for (const offset of [{ x: 0.5, y: 0.3, z: 0.5 }, { x: 1.5, y: 0.3, z: 0.5 }, { x: -0.5, y: 0.3, z: 0.5 }]) {
        if (spawned >= count) break;
        const pos = { x: base.x + offset.x, y: base.y + offset.y, z: base.z + offset.z };
        const block = dimension.getBlock(pos);
        if (!block || !AIR.has(block.typeId)) continue;
        dimension.spawnEntity("parasitos:infected_bee", pos);
        spawned++;
      }
    } catch (error) {
      console.warn(`[parasitos:grove] No se pudo liberar abejas: ${error}`);
    }
  });
});
