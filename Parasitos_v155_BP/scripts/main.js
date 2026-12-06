import { registerInfectedGrove } from "./infected_grove.js";
import {
  world,
  system,
  ItemStack,
  EquipmentSlot,
  EntityComponentTypes,
  ItemComponentTypes,
  EntityDamageCause,
  CommandPermissionLevel,
  CustomCommandStatus,
  WeatherType
} from "@minecraft/server";

const COMP_EQUIPPABLE = EntityComponentTypes?.Equippable ?? "minecraft:equippable";
const COMP_HEALTH = EntityComponentTypes?.Health ?? "minecraft:health";
const COMP_ONFIRE = EntityComponentTypes?.OnFire ?? "minecraft:onfire";
const COMP_PROJECTILE = EntityComponentTypes?.Projectile ?? "minecraft:projectile";
const ITEM_DURABILITY = ItemComponentTypes?.Durability ?? "minecraft:durability";
const SLOT_MAINHAND = EquipmentSlot?.Mainhand ?? "Mainhand";

const PERM_ANY = CommandPermissionLevel?.Any ?? 0;
const CMD_SUCCESS = CustomCommandStatus?.Success ?? 0;
const WEATHER_CLEAR = WeatherType?.Clear ?? "Clear";

const DYN_BLOOD_ACTIVE = "parasitos:blood_moon_active";
const DYN_LAST_BLOOD_DAY = "parasitos:last_blood_moon_day";
const FOG_ID = "parasitos:blood_moon_fog";
const FOG_USER_TAG = "parasitos_luna_roja";
const SKYBOX_ENTITY_ID = "parasitos:blood_skybox";
const SKYBOX_TAG = "parasitos:skybox_active";

const HOST_TO_INFECTED = new Map([
  ["minecraft:bee",                "parasitos:infected_bee"],
  ["minecraft:sheep",              "parasitos:infected_sheep"],
  ["minecraft:cow",                "parasitos:infected_cow"],
  ["minecraft:mooshroom",          "parasitos:infected_cow"],
  ["minecraft:pig",                "parasitos:infected_pig"],
  ["minecraft:chicken",            "parasitos:infected_chicken"],
  ["minecraft:wolf",               "parasitos:infected_wolf"],
  ["minecraft:fox",                "parasitos:infected_fox"],
  ["minecraft:turtle",             "parasitos:infected_turtle"],
  ["minecraft:llama",              "parasitos:infected_llama"],
  ["minecraft:trader_llama",       "parasitos:infected_trader_llama"],
  ["minecraft:villager",           "parasitos:infected_human"],
  ["minecraft:villager_v2",        "parasitos:infected_human"],
  ["minecraft:wandering_trader",   "parasitos:infected_human"],
  ["minecraft:zombie",             "parasitos:infected_human"],
  ["minecraft:zombie_villager",    "parasitos:infected_human"],
  ["minecraft:zombie_villager_v2", "parasitos:infected_human"],
  ["minecraft:husk",               "parasitos:infected_human"],
  ["minecraft:pillager",           "parasitos:infected_human"],
  ["minecraft:vindicator",         "parasitos:infected_human"],
  ["minecraft:spider",             "parasitos:infected_spider"],
  ["minecraft:cave_spider",        "parasitos:infected_spider"],
  ["minecraft:iron_golem",         "parasitos:flesh_abomination"]
]);

const BURST_HOSTS = new Set([
  "minecraft:horse",
  "minecraft:donkey",
  "minecraft:mule",
  "minecraft:goat",
  "minecraft:rabbit",
  "minecraft:axolotl",
  "minecraft:dolphin"
]);

const VANILLA_NIGHT_MONSTERS = new Set([
  "minecraft:zombie",
  "minecraft:zombie_villager",
  "minecraft:zombie_villager_v2",
  "minecraft:husk",
  "minecraft:drowned",
  "minecraft:camel_husk",
  "minecraft:zombie_horse",
  "minecraft:skeleton",
  "minecraft:stray",
  "minecraft:bogged",
  "minecraft:parched",
  "minecraft:creeper",
  "minecraft:spider",
  "minecraft:cave_spider",
  "minecraft:witch",
  "minecraft:phantom",
  "minecraft:slime"
]);

const LLAMA_TYPES = new Set([
  "parasitos:infected_llama",
  "parasitos:infected_trader_llama"
]);

const FIRE_CAUSES = new Set(["fire", "fireTick", "lava", "magma"]);

// Weighted spawn table ONLY of Infected Host Mobs (NEVER flesh_abomination: Iron Golem only!)
const INFECTED_MOB_SPAWN_POOL = [
  { id: "parasitos:infected_bee",          weight: 3 },
  { id: "parasitos:infected_human",        weight: 20 },
  { id: "parasitos:infected_spider",       weight: 14 },
  { id: "parasitos:infected_sheep",        weight: 12 },
  { id: "parasitos:infected_cow",          weight: 11 },
  { id: "parasitos:infected_pig",          weight: 11 },
  { id: "parasitos:infected_wolf",         weight: 10 },
  { id: "parasitos:infected_fox",          weight: 8 },
  { id: "parasitos:infected_chicken",      weight: 8 },
  { id: "parasitos:infected_llama",        weight: 4 },
  { id: "parasitos:infected_trader_llama", weight: 2 }
];
const INFECTED_POOL_TOTAL_WEIGHT = INFECTED_MOB_SPAWN_POOL.reduce((acc, e) => acc + e.weight, 0);

// Poisonous effect profiles per infected food item (+10s / +200 ticks buff preserved)
const INFECTED_FOOD_EFFECTS = new Map([
  ["parasitos:infected_mutton",       { poisonTicks: 380, poisonAmp: 1, hungerTicks: 400, hungerAmp: 0, nauseaTicks: 300 }],
  ["parasitos:infected_beef",         { poisonTicks: 400, poisonAmp: 1, hungerTicks: 440, hungerAmp: 0, nauseaTicks: 300 }],
  ["parasitos:infected_porkchop",     { poisonTicks: 400, poisonAmp: 1, hungerTicks: 440, hungerAmp: 0, nauseaTicks: 300 }],
  ["parasitos:infected_chicken_meat", { poisonTicks: 400, poisonAmp: 1, hungerTicks: 480, hungerAmp: 1, nauseaTicks: 310 }],
  ["parasitos:infected_berries",      { poisonTicks: 360, poisonAmp: 1, hungerTicks: 340, hungerAmp: 0, nauseaTicks: 290 }],
  ["parasitos:infected_kelp",         { poisonTicks: 360, poisonAmp: 1, hungerTicks: 340, hungerAmp: 0, nauseaTicks: 300, slowTicks: 300 }],
  ["parasitos:infected_spider_eye",   { poisonTicks: 440, poisonAmp: 2, hungerTicks: 400, hungerAmp: 1, nauseaTicks: 320, blindTicks: 280 }]
]);

const mutatedIds = new Set();
const infectKillsByEntity = new Map();
const cauterizedEntityTick = new Map();
const llamaSpitNextTick = new Map();
const playersWithHorizonFog = new Set();
const skyboxByPlayerId = new Map();

let bloodMoonActive = false;
let bloodMoonStateLoaded = false;

function isParasite(entity) {
  const tid = entity?.typeId ?? "";
  return tid.startsWith("parasitos:") && tid !== SKYBOX_ENTITY_ID;
}

function isCreativeOrSpectatorPlayer(entity) {
  try {
    const gm = String(entity?.getGameMode?.() ?? "").toLowerCase();
    return gm === "creative" || gm === "spectator";
  } catch {
    return false;
  }
}

function isSpectatorPlayer(entity) {
  try {
    return String(entity?.getGameMode?.() ?? "").toLowerCase() === "spectator";
  } catch {
    return false;
  }
}

function loadBloodMoonStateIfNeeded() {
  if (bloodMoonStateLoaded) return;
  try {
    bloodMoonActive = Boolean(world.getDynamicProperty(DYN_BLOOD_ACTIVE));
    bloodMoonStateLoaded = true;
  } catch {}
}

function setBloodMoonState(active) {
  bloodMoonActive = active;
  bloodMoonStateLoaded = true;
  try {
    world.setDynamicProperty(DYN_BLOOD_ACTIVE, active);
  } catch {}
}

function getLastAutoBloodMoonDay() {
  try {
    const v = world.getDynamicProperty(DYN_LAST_BLOOD_DAY);
    return typeof v === "number" ? v : -1;
  } catch {
    return -1;
  }
}

function setLastAutoBloodMoonDay(day) {
  try {
    world.setDynamicProperty(DYN_LAST_BLOOD_DAY, day);
  } catch {}
}

function getOwnerSkyboxTag(playerId) {
  return `parasitos:skybox_owner:${playerId}`;
}

// Session-safe per-player fog push (separate try/catch so remove never aborts push!)
function applyBloodMoonFogToPlayer(player) {
  if (!player || !player.isValid) return;
  if (player.dimension?.id !== "minecraft:overworld") {
    removeBloodMoonFogFromPlayer(player);
    return;
  }
  try {
    player.runCommand(`fog @s remove ${FOG_USER_TAG}`);
  } catch {}
  try {
    player.runCommand(`fog @s push ${FOG_ID} ${FOG_USER_TAG}`);
    playersWithHorizonFog.add(player.id);
  } catch {}
}

function removeBloodMoonFogFromPlayer(player) {
  if (!player || !player.isValid) return;
  try {
    player.runCommand(`fog @s remove ${FOG_USER_TAG}`);
  } catch {}
  playersWithHorizonFog.delete(player.id);
}

function applyBloodMoonFogToOverworldPlayers() {
  for (const p of world.getAllPlayers()) {
    if (!p || !p.isValid) continue;
    if (p.dimension?.id === "minecraft:overworld") {
      applyBloodMoonFogToPlayer(p);
    } else {
      removeBloodMoonFogFromPlayer(p);
    }
  }
}

function removeBloodMoonFogEverywhere() {
  for (const p of world.getAllPlayers()) {
    if (p?.isValid) {
      removeBloodMoonFogFromPlayer(p);
    }
  }
  playersWithHorizonFog.clear();
}

// Locks the R=210..364m unlit emissive skybox directly to the player across ALL Y (-64..320),
// behind all loaded terrain/oceans (zero bubble!) and visible from inside caves!
function ensurePlayerBloodSkybox(player, forceRecreate = false) {
  try {
    if (!player || !player.isValid) return;
    const dim = player.dimension;
    if (!dim || dim.id !== "minecraft:overworld") {
      removePlayerBloodSkybox(player.id);
      return;
    }

    const loc = player.location;
    const targetPos = { x: loc.x, y: loc.y + 0.1, z: loc.z };
    const ownerTag = getOwnerSkyboxTag(player.id);

    let skybox = skyboxByPlayerId.get(player.id);

    if (forceRecreate && skybox) {
      try {
        if (skybox.isValid) skybox.remove();
      } catch {}
      skybox = undefined;
      skyboxByPlayerId.delete(player.id);
    }

    if (!skybox || !skybox.isValid || skybox.dimension?.id !== "minecraft:overworld") {
      skybox = undefined;
      try {
        const existing = dim.getEntities({
          type: SKYBOX_ENTITY_ID,
          tags: [ownerTag]
        });
        if (forceRecreate) {
          for (const e of existing) {
            try { if (e?.isValid) e.remove(); } catch {}
          }
        } else if (existing.length > 0) {
          skybox = existing[0];
          for (let i = 1; i < existing.length; i++) {
            try { if (existing[i]?.isValid) existing[i].remove(); } catch {}
          }
        }
      } catch {}

      if (!skybox || !skybox.isValid) {
        skybox = dim.spawnEntity(SKYBOX_ENTITY_ID, targetPos);
        try {
          skybox.addTag(SKYBOX_TAG);
          skybox.addTag(ownerTag);
        } catch {}
      }
      skyboxByPlayerId.set(player.id, skybox);
    }

    skybox.teleport(targetPos, { rotation: { x: 0, y: 0 } });
  } catch {}
}

function removePlayerBloodSkybox(playerId) {
  const cached = skyboxByPlayerId.get(playerId);
  if (cached) {
    try {
      if (cached.isValid) cached.remove();
    } catch {}
    skyboxByPlayerId.delete(playerId);
  }
  try {
    const ow = world.getDimension("overworld");
    const ownerTag = getOwnerSkyboxTag(playerId);
    for (const e of ow.getEntities({ type: SKYBOX_ENTITY_ID, tags: [ownerTag] })) {
      try { if (e?.isValid) e.remove(); } catch {}
    }
  } catch {}
}

function removeAllBloodSkyboxes() {
  for (const [, ent] of skyboxByPlayerId) {
    try {
      if (ent?.isValid) ent.remove();
    } catch {}
  }
  skyboxByPlayerId.clear();

  for (const dimId of ["overworld", "nether", "the_end"]) {
    try {
      const dim = world.getDimension(dimId);
      for (const e of dim.getEntities({ type: SKYBOX_ENTITY_ID })) {
        try { if (e?.isValid) e.remove(); } catch {}
      }
    } catch {}
  }
}

function sweepOrphanedSkyboxes() {
  try {
    const ow = world.getDimension("overworld");
    const allSkyboxes = ow.getEntities({ type: SKYBOX_ENTITY_ID });
    if (!bloodMoonActive) {
      for (const e of allSkyboxes) {
        try { if (e?.isValid) e.remove(); } catch {}
      }
      skyboxByPlayerId.clear();
      return;
    }

    const activePlayerIds = new Set();
    const validEntityIds = new Set();
    for (const p of world.getAllPlayers()) {
      if (p?.isValid && p.dimension?.id === "minecraft:overworld") {
        activePlayerIds.add(p.id);
        const mapped = skyboxByPlayerId.get(p.id);
        if (mapped?.isValid) validEntityIds.add(mapped.id);
      }
    }

    for (const [pid] of skyboxByPlayerId) {
      if (!activePlayerIds.has(pid)) {
        removePlayerBloodSkybox(pid);
      }
    }

    for (const e of allSkyboxes) {
      if (!e || !e.isValid) continue;
      if (!validEntityIds.has(e.id)) {
        try { e.remove(); } catch {}
      }
    }
  } catch {}
}

function pickInfectedMob(inWater = false) {
  if (inWater) return "parasitos:infected_turtle";
  let roll = Math.random() * INFECTED_POOL_TOTAL_WEIGHT;
  for (const entry of INFECTED_MOB_SPAWN_POOL) {
    roll -= entry.weight;
    if (roll <= 0) return entry.id;
  }
  return "parasitos:infected_human";
}

function mapVanillaMonsterToInfected(entity) {
  const tid = entity?.typeId ?? "";
  if (entity?.isInWater) return "parasitos:infected_turtle";
  if (tid === "minecraft:spider" || tid === "minecraft:cave_spider") {
    return "parasitos:infected_spider";
  }
  if (
    tid === "minecraft:zombie" ||
    tid === "minecraft:zombie_villager" ||
    tid === "minecraft:zombie_villager_v2" ||
    tid === "minecraft:husk" ||
    tid === "minecraft:drowned"
  ) {
    return Math.random() < 0.55 ? "parasitos:infected_human" : pickInfectedMob(false);
  }
  return pickInfectedMob(false);
}

function countNearbyParasites(dim, loc, radius = 48) {
  try {
    return dim.getEntities({
      location: loc,
      maxDistance: radius,
      families: ["parasite"]
    }).length;
  } catch {
    return 0;
  }
}

function purgeAndReplaceVanillaMonsters(replaceQuotaPerPlayer = 6) {
  try {
    const overworld = world.getDimension("overworld");
    for (const p of world.getAllPlayers()) {
      if (!p || !p.isValid || p.dimension?.id !== "minecraft:overworld") continue;

      let converted = 0;
      const currentInfected = countNearbyParasites(overworld, p.location, 52);
      const maxConvert = Math.max(0, Math.min(replaceQuotaPerPlayer, 14 - currentInfected));

      let nearbyMonsters = [];
      try {
        nearbyMonsters = overworld.getEntities({
          location: p.location,
          maxDistance: 64,
          families: ["monster"]
        });
      } catch {
        continue;
      }

      for (const ent of nearbyMonsters) {
        if (!ent || !ent.isValid || isParasite(ent) || ent.typeId === SKYBOX_ENTITY_ID) continue;
        const tid = ent.typeId;
        const shouldPurge =
          VANILLA_NIGHT_MONSTERS.has(tid) ||
          (bloodMoonActive && tid === "minecraft:enderman");
        if (!shouldPurge) continue;
        if (ent.nameTag && ent.nameTag.length > 0) continue;

        const loc = { x: ent.location.x, y: ent.location.y, z: ent.location.z };
        const replacementId = mapVanillaMonsterToInfected(ent);
        try {
          ent.remove();
          if (converted < maxConvert) {
            overworld.spawnEntity(replacementId, loc);
            converted++;
          }
        } catch {}
      }
    }
  } catch {}
}

function spawnBloodMoonWaveForPlayer(player, desiredCount = 2) {
  try {
    if (!player || !player.isValid || isSpectatorPlayer(player)) return 0;
    const dim = player.dimension;
    if (!dim || dim.id !== "minecraft:overworld") return 0;

    const pLoc = player.location;
    const existing = countNearbyParasites(dim, pLoc, 48);
    if (existing >= 14) return 0;

    const toSpawn = Math.min(desiredCount, 14 - existing);
    let spawned = 0;

    for (let attempt = 0; attempt < toSpawn * 4 && spawned < toSpawn; attempt++) {
      const angle = Math.random() * Math.PI * 2;
      const dist = 16 + Math.random() * 13;
      const tx = Math.floor(pLoc.x + Math.cos(angle) * dist);
      const tz = Math.floor(pLoc.z + Math.sin(angle) * dist);

      let topBlock;
      try {
        topBlock = dim.getTopmostBlock({ x: tx, z: tz });
      } catch {
        continue;
      }
      if (!topBlock) continue;

      const isWaterBlock =
        topBlock.typeId === "minecraft:water" ||
        topBlock.typeId === "minecraft:flowing_water";
      if (topBlock.isLiquid && !isWaterBlock) continue;

      const sy = isWaterBlock ? topBlock.location.y + 0.2 : topBlock.location.y + 1.05;
      if (Math.abs(sy - pLoc.y) > 26) continue;

      const spawnPos = { x: tx + 0.5, y: sy, z: tz + 0.5 };
      const mobId = pickInfectedMob(isWaterBlock);
      try {
        dim.spawnEntity(mobId, spawnPos);
        spawned++;
      } catch {}
    }

    return spawned;
  } catch {
    return 0;
  }
}

function activateBloodMoon(options = {}) {
  const { forceCommand = false, autoDay = -1 } = options;
  try {
    const overworld = world.getDimension("overworld");

    if (forceCommand) {
      const absNow = world.getAbsoluteTime();
      const curDay = Math.floor(Math.max(0, absNow) / 24000);
      const baseCycle = Math.floor(curDay / 8) * 8;
      let targetDay = baseCycle + 7;
      if (targetDay < curDay) targetDay += 8;
      world.setAbsoluteTime(targetDay * 24000 + 14500);
      setLastAutoBloodMoonDay(targetDay);
    } else if (autoDay >= 0) {
      setLastAutoBloodMoonDay(autoDay);
    }

    // Clear weather so there is NEVER rain during the Blood Moon
    try {
      overworld.setWeather(WEATHER_CLEAR, 14000);
    } catch {}

    setBloodMoonState(true);
    applyBloodMoonFogToOverworldPlayers();
    purgeAndReplaceVanillaMonsters(6);

    const players = world.getAllPlayers();
    for (const p of players) {
      if (!p || !p.isValid) continue;
      try { p.onScreenDisplay?.setTitle(""); } catch {}
      if (p.dimension?.id === "minecraft:overworld") {
        ensurePlayerBloodSkybox(p, true);
      }

      try {
        p.playSound("mob.ravager.roar", { volume: 0.65, pitch: 0.50 });
      } catch {}

      const pRef = p;
      system.runTimeout(() => {
        if (bloodMoonActive && pRef?.isValid) {
          spawnBloodMoonWaveForPlayer(pRef, 3);
        }
      }, 30);
    }
  } catch {}
}

function deactivateBloodMoon(options = {}) {
  const { setMorning = false } = options;
  try {
    setBloodMoonState(false);

    if (setMorning) {
      const absNow = world.getAbsoluteTime();
      const nextDay = Math.floor(Math.max(0, absNow) / 24000) + 1;
      world.setAbsoluteTime(nextDay * 24000 + 1000);
      try {
        world.getDimension("overworld").setWeather(WEATHER_CLEAR, 14000);
      } catch {}
    }

    removeAllBloodSkyboxes();
    removeBloodMoonFogEverywhere();
    for (const p of world.getAllPlayers()) {
      try { p.onScreenDisplay?.setTitle(""); } catch {}
    }
  } catch {}
}

function spawnBloodBurst(dim, loc, heavy = false) {
  if (!dim || !loc) return;
  const center = { x: loc.x, y: loc.y + 0.65, z: loc.z };
  try {
    dim.spawnParticle("minecraft:redstone_ore_dust_particle", center);
    dim.spawnParticle("minecraft:lava_drip_particle", center);
    if (heavy) {
      dim.spawnParticle("minecraft:death_explosion_emitter", center);
    }
  } catch {}
}

function recordInfectionSuccess(_attacker) {
  // Evolution from normal mob kills disabled: flesh_abomination ONLY comes from infecting an Iron Golem!
}

function transformVictimIntoInfected(victim, attacker) {
  try {
    if (!victim || !victim.isValid) return false;
    const vid = victim.id;
    if (mutatedIds.has(vid)) return false;

    const targetType = HOST_TO_INFECTED.get(victim.typeId);
    const isBurst = BURST_HOSTS.has(victim.typeId);
    if (!targetType && !isBurst) return false;

    mutatedIds.add(vid);
    if (mutatedIds.size > 256) {
      const first = mutatedIds.values().next().value;
      mutatedIds.delete(first);
    }

    const dim = victim.dimension;
    const loc = { x: victim.location.x, y: victim.location.y, z: victim.location.z };
    const rot = victim.getRotation?.() ?? { x: 0, y: 0 };

    victim.remove();

    if (targetType) {
      const infected = dim.spawnEntity(targetType, loc);
      infected.setRotation(rot);
    } else {
      for (let i = 0; i < 2; i++) {
        dim.spawnEntity("parasitos:larva_parasito", {
          x: loc.x + (i === 0 ? -0.25 : 0.25),
          y: loc.y + 0.1,
          z: loc.z
        });
      }
    }

    spawnBloodBurst(dim, loc, true);
    try {
      dim.playSound("mob.zombie.infect", loc, { volume: 1.3, pitch: 0.72 });
      if (targetType === "parasitos:flesh_abomination") {
        dim.playSound("mob.irongolem.damage", loc, { volume: 1.4, pitch: 0.55 });
      }
      dim.playSound("mob.slime.big", loc, { volume: 1.1, pitch: 0.75 });
    } catch {}

    recordInfectionSuccess(attacker);
    return true;
  } catch {
    return false;
  }
}

function startHostIncubation(victim, attacker) {
  if (!victim || !victim.isValid) return;
  if (!HOST_TO_INFECTED.has(victim.typeId) && !BURST_HOSTS.has(victim.typeId)) return;

  spawnBloodBurst(victim.dimension, victim.location, false);
  try {
    victim.addEffect("slowness", 80, { amplifier: 2, showParticles: true });
  } catch {}

  if (!victim.hasTag("parasitos:incubating")) {
    victim.addTag("parasitos:incubating");
    const attackerRef = attacker;
    const victimRef = victim;
    system.runTimeout(() => {
      if (victimRef?.isValid) {
        transformVictimIntoInfected(victimRef, attackerRef);
      }
    }, 60);
  }
}

// ============================================================================
// 1. INTERCEPT ANY NATURAL VANILLA MONSTER SPAWN -> ONLY INFECTED MOBS!
// ============================================================================

if (world.afterEvents?.entitySpawn) {
  world.afterEvents.entitySpawn.subscribe((event) => {
    try {
      const ent = event.entity;
      if (!ent || !ent.isValid) return;
      if (ent.dimension?.id !== "minecraft:overworld") return;

      const tid = ent.typeId;
      if (tid === SKYBOX_ENTITY_ID) return;

      const isTargetVanilla =
        VANILLA_NIGHT_MONSTERS.has(tid) ||
        (bloodMoonActive && tid === "minecraft:enderman");
      if (!isTargetVanilla) return;

      const cause = String(event.cause ?? "");
      if (!bloodMoonActive && cause !== "Spawned" && cause !== "Transformed") return;

      const dim = ent.dimension;
      const loc = { x: ent.location.x, y: ent.location.y, z: ent.location.z };
      const replacementId = mapVanillaMonsterToInfected(ent);

      ent.remove();

      const allowReplace = bloodMoonActive ? Math.random() < 0.65 : Math.random() < 0.22;
      if (allowReplace && countNearbyParasites(dim, loc, 48) < (bloodMoonActive ? 14 : 6)) {
        dim.spawnEntity(replacementId, loc);
      }
    } catch {}
  });
}

// ============================================================================
// 2. INFINITE BLOOD SKYBOX LOCK (1-TICK) & CYCLE SYNC (ZERO BUBBLE, CAVE-SAFE)
// ============================================================================

// Every tick (20 Hz): locks each Overworld player's R=210..364m skybox to their position
// across ALL elevations Y=-64..320 so caves see the red sky and flying NEVER exits it!
system.runInterval(() => {
  loadBloodMoonStateIfNeeded();
  if (!bloodMoonActive) return;

  for (const p of world.getAllPlayers()) {
    if (!p || !p.isValid) continue;
    if (p.dimension?.id === "minecraft:overworld") {
      ensurePlayerBloodSkybox(p, false);
    } else if (skyboxByPlayerId.has(p.id)) {
      removePlayerBloodSkybox(p.id);
    }
  }
}, 1);

// Day/Night Luna Roja cycle check, fog sync & orphan skybox cleanup (every 40 ticks = 2.0s)
system.runInterval(() => {
  loadBloodMoonStateIfNeeded();

  let absTime = 0;
  let timeOfDay = 0;
  try {
    absTime = world.getAbsoluteTime();
    timeOfDay = world.getTimeOfDay();
  } catch {
    return;
  }

  const day = Math.floor(Math.max(0, absTime) / 24000);
  const isNightWindow = timeOfDay >= 12650 && timeOfDay <= 23150;
  const isDawnOrDay = timeOfDay < 12400 || timeOfDay >= 23450;

  if (!bloodMoonActive) {
    if (day >= 7 && (day % 8 === 7) && isNightWindow && getLastAutoBloodMoonDay() !== day) {
      activateBloodMoon({ forceCommand: false, autoDay: day });
      return;
    }
    sweepOrphanedSkyboxes();
  } else {
    if (isDawnOrDay) {
      deactivateBloodMoon({ setMorning: false });
      return;
    }

    for (const p of world.getAllPlayers()) {
      if (!p || !p.isValid) continue;
      if (p.dimension?.id === "minecraft:overworld") {
        if (!playersWithHorizonFog.has(p.id)) {
          applyBloodMoonFogToPlayer(p);
        }
      } else if (playersWithHorizonFog.has(p.id)) {
        removeBloodMoonFogFromPlayer(p);
      }
    }
    sweepOrphanedSkyboxes();
  }
}, 40);

// Blood Moon Infected Mob Horde Spawner (every 140 ticks = 7.0s)
system.runInterval(() => {
  if (!bloodMoonActive) return;
  for (const p of world.getAllPlayers()) {
    const waveSize = Math.random() < 0.45 ? 3 : 2;
    spawnBloodMoonWaveForPlayer(p, waveSize);
  }
}, 140);

if (world.afterEvents?.playerSpawn) {
  world.afterEvents.playerSpawn.subscribe((event) => {
    try {
      loadBloodMoonStateIfNeeded();
      const player = event.player;
      const isInitial = Boolean(event.initialSpawn);
      if (!player || !player.isValid) return;

      // /fog stack resets on relog AND on death/respawn
      playersWithHorizonFog.delete(player.id);

      system.runTimeout(() => {
        if (!player?.isValid) return;
        try { player.onScreenDisplay?.setTitle(""); } catch {}
        if (bloodMoonActive && player.dimension?.id === "minecraft:overworld") {
          applyBloodMoonFogToPlayer(player);
          ensurePlayerBloodSkybox(player, true);
        } else {
          removePlayerBloodSkybox(player.id);
          removeBloodMoonFogFromPlayer(player);
        }
      }, 12);

      // Post-world-load client warmup refresh (MCPE initial ~140-tick entity/fog warmup)
      if (isInitial) {
        system.runTimeout(() => {
          if (!player?.isValid) return;
          if (bloodMoonActive && player.dimension?.id === "minecraft:overworld") {
            applyBloodMoonFogToPlayer(player);
            ensurePlayerBloodSkybox(player, true);
          }
        }, 150);
      }
    } catch {}
  });
}

if (world.afterEvents?.playerLeave) {
  world.afterEvents.playerLeave.subscribe((event) => {
    try {
      const pid = event.playerId;
      if (!pid) return;
      playersWithHorizonFog.delete(pid);
      removePlayerBloodSkybox(pid);
    } catch {}
  });
}

if (world.afterEvents?.playerDimensionChange) {
  world.afterEvents.playerDimensionChange.subscribe((event) => {
    try {
      const player = event.player;
      if (!player || !player.isValid) return;
      playersWithHorizonFog.delete(player.id);
      if (bloodMoonActive && player.dimension?.id === "minecraft:overworld") {
        applyBloodMoonFogToPlayer(player);
        ensurePlayerBloodSkybox(player, true);
      } else {
        removePlayerBloodSkybox(player.id);
        removeBloodMoonFogFromPlayer(player);
      }
    } catch {}
  });
}

if (system.afterEvents?.scriptEventReceive) {
  system.afterEvents.scriptEventReceive.subscribe((event) => {
    try {
      const id = String(event.id ?? "").toLowerCase();
      if (id === "parasitos:lunaroja") {
        activateBloodMoon({ forceCommand: true });
      } else if (id === "parasitos:normal" || id === "parasitos:finlunaroja") {
        deactivateBloodMoon({ setMorning: true });
      }
    } catch {}
  });
}

// ============================================================================
// 3. STRICT WATER-ONLY COMBAT FOR INFECTED TURTLE & INFECTED LLAMA BLOOD-SPIT
// ============================================================================

system.runInterval(() => {
  for (const dimId of ["overworld", "nether", "the_end"]) {
    let dim;
    try {
      dim = world.getDimension(dimId);
    } catch {
      continue;
    }

    let turtles = [];
    try {
      turtles = dim.getEntities({ families: ["infected_turtle"] });
    } catch {
      continue;
    }
    if (turtles.length === 0) continue;

    for (const turtle of turtles) {
      try {
        if (!turtle || !turtle.isValid) continue;

        let hasWaterPrey = false;
        const nearby = dim.getEntities({
          location: turtle.location,
          maxDistance: 22.0
        });

        for (const cand of nearby) {
          if (!cand || !cand.isValid || cand.id === turtle.id) continue;
          if (isParasite(cand) || cand.typeId === SKYBOX_ENTITY_ID) continue;
          if (!cand.isInWater) continue;

          const isValidPlayer =
            cand.typeId === "minecraft:player" && !isCreativeOrSpectatorPlayer(cand);
          const isValidHost =
            HOST_TO_INFECTED.has(cand.typeId) ||
            BURST_HOSTS.has(cand.typeId) ||
            cand.typeId === "minecraft:iron_golem" ||
            cand.typeId === "minecraft:snow_golem";

          if (isValidPlayer || isValidHost) {
            hasWaterPrey = true;
            break;
          }
        }

        const currentlyDisabled = turtle.hasTag("parasitos:water_combat_off");
        if (hasWaterPrey && currentlyDisabled) {
          turtle.removeTag("parasitos:water_combat_off");
          turtle.triggerEvent("parasitos:enable_water_combat");
        } else if (!hasWaterPrey && !currentlyDisabled) {
          turtle.addTag("parasitos:water_combat_off");
          turtle.triggerEvent("parasitos:disable_water_combat");
        }
      } catch {}
    }
  }
}, 14);

system.runInterval(() => {
  const now = system.currentTick;
  for (const dimId of ["overworld", "nether", "the_end"]) {
    let dim;
    try {
      dim = world.getDimension(dimId);
    } catch {
      continue;
    }

    try {
      const spits = dim.getEntities({
        type: "minecraft:llama_spit",
        tags: ["parasitos:blood_spit"]
      });
      for (const s of spits) {
        if (s?.isValid) {
          dim.spawnParticle("minecraft:redstone_ore_dust_particle", s.location);
        }
      }
    } catch {}

    let llamas = [];
    try {
      llamas = dim.getEntities({ families: ["infected_llama"] });
    } catch {
      continue;
    }
    if (llamas.length === 0) continue;

    for (const llama of llamas) {
      try {
        if (!llama || !llama.isValid) continue;
        const nextAllowed = llamaSpitNextTick.get(llama.id) ?? 0;
        if (now < nextAllowed) continue;

        const lLoc = llama.location;
        const candidates = dim.getEntities({
          location: lLoc,
          maxDistance: 13.0
        });

        let bestTarget = null;
        let bestDistSq = 9999;

        for (const cand of candidates) {
          if (!cand || !cand.isValid || cand.id === llama.id) continue;
          if (isParasite(cand) || cand.typeId === SKYBOX_ENTITY_ID) continue;

          const isValidPlayer =
            cand.typeId === "minecraft:player" && !isCreativeOrSpectatorPlayer(cand);
          const isValidHost =
            HOST_TO_INFECTED.has(cand.typeId) ||
            BURST_HOSTS.has(cand.typeId) ||
            cand.typeId === "minecraft:iron_golem" ||
            cand.typeId === "minecraft:snow_golem";

          if (!isValidPlayer && !isValidHost) continue;

          const dx = cand.location.x - lLoc.x;
          const dy = cand.location.y - lLoc.y;
          const dz = cand.location.z - lLoc.z;
          const dSq = dx * dx + dy * dy + dz * dz;

          if (dSq < 12.25 || dSq > 156.25) continue;
          if (dSq < bestDistSq) {
            bestDistSq = dSq;
            bestTarget = cand;
          }
        }

        if (!bestTarget) continue;

        const isTrader = llama.typeId === "parasitos:infected_trader_llama";
        llamaSpitNextTick.set(llama.id, now + (isTrader ? 68 : 78));
        if (llamaSpitNextTick.size > 200) {
          const oldest = llamaSpitNextTick.keys().next().value;
          llamaSpitNextTick.delete(oldest);
        }

        const dx = bestTarget.location.x - lLoc.x;
        const dy = (bestTarget.location.y + 0.9) - (lLoc.y + 1.52);
        const dz = bestTarget.location.z - lLoc.z;
        const horiz = Math.max(0.2, Math.hypot(dx, dz));
        const nx = dx / horiz;
        const nz = dz / horiz;

        const spawnPos = {
          x: lLoc.x + nx * 0.85,
          y: lLoc.y + 1.52,
          z: lLoc.z + nz * 0.85
        };

        const proj = dim.spawnEntity("minecraft:llama_spit", spawnPos);
        proj.addTag("parasitos:blood_spit");
        if (isTrader) proj.addTag("parasitos:trader_spit");

        const projComp = proj.getComponent(COMP_PROJECTILE);
        if (projComp) {
          const speed = 1.18;
          const dist3d = Math.max(0.5, Math.hypot(dx, dy, dz));
          const vel = {
            x: (dx / dist3d) * speed,
            y: (dy / dist3d) * speed + Math.min(0.28, horiz * 0.018),
            z: (dz / dist3d) * speed
          };
          projComp.shoot(vel, { source: llama, uncertainty: 1.4 });
        }

        dim.spawnParticle("minecraft:redstone_ore_dust_particle", spawnPos);
        dim.spawnParticle("minecraft:lava_drip_particle", spawnPos);
        dim.playSound("mob.llama.spit", lLoc, { volume: 1.25, pitch: isTrader ? 0.62 : 0.68 });
        dim.playSound("mob.slime.squish", lLoc, { volume: 0.85, pitch: 0.78 });
      } catch {}
    }
  }
}, 20);

if (world.afterEvents?.projectileHitEntity) {
  world.afterEvents.projectileHitEntity.subscribe((event) => {
    try {
      const proj = event.projectile;
      const source = event.source;
      const hitInfo = event.getEntityHit?.();
      const victim = hitInfo?.entity;
      if (!victim || !victim.isValid || victim.typeId === SKYBOX_ENTITY_ID) return;

      const isBloodSpit =
        Boolean(proj?.hasTag?.("parasitos:blood_spit")) ||
        Boolean(source && LLAMA_TYPES.has(source.typeId));
      if (!isBloodSpit) return;

      if (isParasite(victim)) return;

      const isTraderSpit =
        Boolean(proj?.hasTag?.("parasitos:trader_spit")) ||
        source?.typeId === "parasitos:infected_trader_llama";

      spawnBloodBurst(victim.dimension, victim.location, false);

      if (victim.typeId === "minecraft:player") {
        if (!isCreativeOrSpectatorPlayer(victim)) {
          try {
            victim.applyDamage(isTraderSpit ? 4 : 3, {
              cause: EntityDamageCause?.magic ?? "magic"
            });
            victim.addEffect("poison", 70, { amplifier: 0, showParticles: true });
            victim.addEffect("slowness", 50, { amplifier: 0, showParticles: false });
          } catch {}
        }
        return;
      }

      if (HOST_TO_INFECTED.has(victim.typeId) || BURST_HOSTS.has(victim.typeId)) {
        try {
          victim.applyDamage(3, { cause: EntityDamageCause?.entityAttack ?? "entityAttack" });
        } catch {}
        startHostIncubation(victim, source);
      }
    } catch {}
  });
}

// ============================================================================
// 4. HOST INFECTION, LIVING SCYTHE, PURIFIER SERUM & INFECTED FOODS
// ============================================================================

world.afterEvents.entityHurt.subscribe((event) => {
  try {
    const hurt = event.hurtEntity;
    const attacker = event.damageSource?.damagingEntity;
    const cause = String(event.damageSource?.cause ?? "");
    if (!hurt || hurt.typeId === SKYBOX_ENTITY_ID) return;

    if (attacker && isParasite(attacker)) {
      if (attacker.typeId === "parasitos:infected_turtle" && !hurt.isInWater) {
        try {
          attacker.addTag("parasitos:water_combat_off");
          attacker.triggerEvent("parasitos:disable_water_combat");
        } catch {}
        return;
      }

      if (hurt.typeId === "minecraft:player") {
        if (!isCreativeOrSpectatorPlayer(hurt) && Math.random() < 0.30) {
          try {
            hurt.addEffect("poison", 80, { amplifier: 0, showParticles: true });
            hurt.addEffect("hunger", 120, { amplifier: 1, showParticles: false });
          } catch {}
        }
        return;
      }

      if (HOST_TO_INFECTED.has(hurt.typeId) || BURST_HOSTS.has(hurt.typeId)) {
        startHostIncubation(hurt, attacker);
      }
      return;
    }

    if (isParasite(hurt)) {
      if (FIRE_CAUSES.has(cause)) {
        cauterizedEntityTick.set(hurt.id, system.currentTick);
      }

      if (attacker && attacker.typeId === "minecraft:player") {
        const equip = attacker.getComponent(COMP_EQUIPPABLE);
        const mainItem = equip?.getEquipment(SLOT_MAINHAND);
        if (mainItem?.typeId === "parasitos:living_scythe") {
          cauterizedEntityTick.set(hurt.id, system.currentTick);
          if (cause === "entityAttack") {
            try {
              hurt.applyDamage(8, { cause: EntityDamageCause?.magic ?? "magic" });
              spawnBloodBurst(hurt.dimension, hurt.location, false);
            } catch {}
          }
        } else if (mainItem?.typeId === "parasitos:purifier_serum" && cause === "entityAttack") {
          cauterizedEntityTick.set(hurt.id, system.currentTick);
          try {
            hurt.setOnFire(8, true);
            hurt.applyDamage(16, { cause: EntityDamageCause?.fire ?? "fire" });
            hurt.dimension.playSound("random.fizz", hurt.location, { volume: 1.1, pitch: 1.3 });
          } catch {}
        }
      }
    }
  } catch {}
});

world.afterEvents.entityDie.subscribe((event) => {
  try {
    const dead = event.deadEntity;
    const killer = event.damageSource?.damagingEntity;
    const cause = String(event.damageSource?.cause ?? "");
    if (!dead || dead.typeId === SKYBOX_ENTITY_ID) return;

    llamaSpitNextTick.delete(dead.id);

    if ((HOST_TO_INFECTED.has(dead.typeId) || BURST_HOSTS.has(dead.typeId)) &&
        ((killer && isParasite(killer)) || dead.hasTag("parasitos:incubating"))) {
      if (!mutatedIds.has(dead.id)) {
        mutatedIds.add(dead.id);
        const dim = dead.dimension;
        const loc = { x: dead.location.x, y: dead.location.y, z: dead.location.z };
        const targetType = HOST_TO_INFECTED.get(dead.typeId);
        system.run(() => {
          try {
            if (targetType) {
              dim.spawnEntity(targetType, loc);
            } else {
              dim.spawnEntity("parasitos:larva_parasito", loc);
            }
            spawnBloodBurst(dim, loc, true);
            dim.playSound("mob.zombie.infect", loc, { volume: 1.3, pitch: 0.72 });
            if (targetType === "parasitos:flesh_abomination") {
              dim.playSound("mob.irongolem.damage", loc, { volume: 1.4, pitch: 0.55 });
            }
            recordInfectionSuccess(killer);
          } catch {}
        });
      }
      return;
    }

    if (isParasite(dead) && dead.typeId !== "parasitos:larva_parasito") {
      const now = system.currentTick;
      const wasCauterized =
        FIRE_CAUSES.has(cause) ||
        Boolean(dead.getComponent(COMP_ONFIRE)) ||
        (now - (cauterizedEntityTick.get(dead.id) ?? -999) <= 40);

      cauterizedEntityTick.delete(dead.id);
      infectKillsByEntity.delete(dead.id);

      if (killer && killer.typeId === "minecraft:player") {
        const equip = killer.getComponent(COMP_EQUIPPABLE);
        if (equip?.getEquipment(SLOT_MAINHAND)?.typeId === "parasitos:living_scythe") {
          try {
            const hp = killer.getComponent(COMP_HEALTH);
            if (hp && hp.currentValue < hp.effectiveMax) {
              hp.setCurrentValue(Math.min(hp.effectiveMax, hp.currentValue + 2));
            }
          } catch {}
          return;
        }
      }

      if (wasCauterized) return;

      const isBoss = dead.typeId === "parasitos:flesh_abomination";
      const chance = isBoss ? 1.0 : 0.35;
      if (Math.random() <= chance) {
        const count = isBoss ? 2 : 1;
        const dim = dead.dimension;
        const loc = { x: dead.location.x, y: dead.location.y, z: dead.location.z };
        system.run(() => {
          try {
            const nearbyLarvae = dim.getEntities({
              type: "parasitos:larva_parasito",
              location: loc,
              maxDistance: 24
            });
            if (nearbyLarvae.length >= 8) return;
            for (let i = 0; i < count; i++) {
              dim.spawnEntity("parasitos:larva_parasito", {
                x: loc.x + (i * 0.3 - 0.15),
                y: loc.y + 0.15,
                z: loc.z
              });
            }
            spawnBloodBurst(dim, loc, false);
            dim.playSound("mob.slime.squish", loc, { volume: 1.2, pitch: 0.7 });
          } catch {}
        });
      }
    }
  } catch {}
});

const InfectedFoodComponent = {
  onConsume(event) {
    try {
      const player = event.source;
      const itemStack = event.itemStack;
      if (!player || !player.isValid) return;

      const typeId = itemStack?.typeId ?? "";
      const profile = INFECTED_FOOD_EFFECTS.get(typeId) ?? {
        poisonTicks: 380,
        poisonAmp: 1,
        hungerTicks: 400,
        hungerAmp: 0,
        nauseaTicks: 300
      };

      try {
        player.addEffect("poison", profile.poisonTicks, {
          amplifier: profile.poisonAmp,
          showParticles: true
        });
      } catch {}
      if (profile.hungerTicks) {
        try {
          player.addEffect("hunger", profile.hungerTicks, {
            amplifier: profile.hungerAmp ?? 0,
            showParticles: true
          });
        } catch {}
      }
      if (profile.nauseaTicks) {
        try {
          player.addEffect("nausea", profile.nauseaTicks, {
            amplifier: 0,
            showParticles: false
          });
        } catch {}
      }
      if (profile.slowTicks) {
        try {
          player.addEffect("slowness", profile.slowTicks, {
            amplifier: 0,
            showParticles: false
          });
        } catch {}
      }
      if (profile.blindTicks) {
        try {
          player.addEffect("blindness", profile.blindTicks, {
            amplifier: 0,
            showParticles: false
          });
        } catch {}
      }

      try {
        player.playSound("mob.slime.squish", { volume: 0.9, pitch: 0.68 });
        player.dimension.spawnParticle("minecraft:redstone_ore_dust_particle", {
          x: player.location.x,
          y: player.location.y + 1.2,
          z: player.location.z
        });
      } catch {}
    } catch {}
  }
};

const PurifierItemComponent = {
  onUse(event) {
    try {
      const player = event.source;
      if (!player) return;

      const negEffects = ["poison", "wither", "hunger", "nausea", "weakness", "slowness", "blindness"];
      for (const eff of negEffects) {
        try { player.removeEffect(eff); } catch {}
      }
      player.addEffect("regeneration", 160, { amplifier: 1, showParticles: true });
      player.addEffect("fire_resistance", 600, { amplifier: 0, showParticles: true });

      try {
        player.playSound("random.drink");
        player.dimension.spawnParticle("minecraft:villager_happy", {
          x: player.location.x,
          y: player.location.y + 1.0,
          z: player.location.z
        });
      } catch {}

      if (!isCreativeOrSpectatorPlayer(player)) {
        const equip = player.getComponent(COMP_EQUIPPABLE);
        const slot = equip?.getEquipmentSlot(SLOT_MAINHAND);
        if (slot && slot.hasItem()) {
          const item = slot.getItem();
          if (item.amount > 1) {
            item.amount -= 1;
            slot.setItem(item);
          } else {
            slot.setItem(new ItemStack("minecraft:glass_bottle", 1));
          }
        }
      }
    } catch {}
  }
};

const ScytheWeaponComponent = {
  onMineBlock(event) {
    try {
      const player = event.source;
      if (!player || isCreativeOrSpectatorPlayer(player)) return;
      const equip = player.getComponent(COMP_EQUIPPABLE);
      const slot = equip?.getEquipmentSlot(SLOT_MAINHAND);
      if (!slot || !slot.hasItem()) return;
      const item = slot.getItem();
      const dur = item?.getComponent(ITEM_DURABILITY);
      if (!dur) return;
      if (dur.damage + 2 >= dur.maxDurability) {
        slot.setItem(undefined);
        player.playSound("random.break");
      } else {
        dur.damage += 2;
        slot.setItem(item);
      }
    } catch {}
  }
};

// ============================================================================
// 5. STARTUP REGISTRATION: CUSTOM ITEM COMPONENTS & SILENT SLASH COMMANDS
// ============================================================================

system.beforeEvents.startup.subscribe((initEvent) => {
  const { itemComponentRegistry, customCommandRegistry } = initEvent;
  registerInfectedGrove(initEvent);

  if (itemComponentRegistry) {
    itemComponentRegistry.registerCustomComponent("parasitos:purifier_item", PurifierItemComponent);
    itemComponentRegistry.registerCustomComponent("parasitos:scythe_weapon", ScytheWeaponComponent);
    itemComponentRegistry.registerCustomComponent("parasitos:infected_food", InfectedFoodComponent);
  }

  if (customCommandRegistry) {
    try {
      customCommandRegistry.registerCommand(
        {
          name: "parasitos:lunaroja",
          description: "Activa la Luna Roja y el cielo Rojo Sangre infinito.",
          permissionLevel: PERM_ANY,
          cheatsRequired: false
        },
        (_origin) => {
          system.run(() => {
            activateBloodMoon({ forceCommand: true });
          });
          return { status: CMD_SUCCESS };
        }
      );

      customCommandRegistry.registerCommand(
        {
          name: "parasitos:normal",
          description: "Termina la Luna Roja y restaura el dia normal.",
          permissionLevel: PERM_ANY,
          cheatsRequired: false
        },
        (_origin) => {
          system.run(() => {
            deactivateBloodMoon({ setMorning: true });
          });
          return { status: CMD_SUCCESS };
        }
      );

      customCommandRegistry.registerCommand(
        {
          name: "parasitos:finlunaroja",
          description: "Termina la Luna Roja y restaura el dia normal.",
          permissionLevel: PERM_ANY,
          cheatsRequired: false
        },
        (_origin) => {
          system.run(() => {
            deactivateBloodMoon({ setMorning: true });
          });
          return { status: CMD_SUCCESS };
        }
      );
    } catch {}
  }
});
