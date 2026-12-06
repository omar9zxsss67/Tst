import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';

const load = source => import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'));
const { infectedOakPlan } = await load(readFileSync('Parasitos_v155_BP/scripts/grove_plan.js', 'utf8'));
const plan = infectedOakPlan();
let breakHandler;
let scheduled = [];
globalThis.__groveApi = {
  world: { afterEvents: { playerBreakBlock: { subscribe(fn) { breakHandler = fn; } } } },
  system: { run(fn) { scheduled.push(fn); } },
  BlockPermutation: { resolve(type) { return { type: { id: type } }; } },
  EquipmentSlot: { Mainhand: 'mainhand' },
  EntityComponentTypes: { Equippable: 'equippable' },
  infectedOakPlan
};
const source = readFileSync('Parasitos_v155_BP/scripts/infected_grove.js', 'utf8').replace(/^import .*;\n/gm, '');
const { registerInfectedGrove } = await load('const {world, system, BlockPermutation, EquipmentSlot, EntityComponentTypes, infectedOakPlan} = globalThis.__groveApi;\n' + source);
let useOn;
registerInfectedGrove({ itemComponentRegistry: { registerCustomComponent(id, hooks) { useOn = hooks.onUseOn; } } });

function fixture(obstacle = false, failOnce = false) {
  const blocks = new Map();
  const key = p => `${p.x},${p.y},${p.z}`;
  for (const entry of plan) {
    const origin = !entry.x && !entry.y && !entry.z;
    const block = {
      typeId: origin ? 'minecraft:oak_sapling' : 'minecraft:air',
      location: { x: entry.x, y: entry.y, z: entry.z },
      permutation: { type: { id: origin ? 'minecraft:oak_sapling' : 'minecraft:air' } },
      setPermutation(p) {
        if (failOnce && entry.type === 'parasitos:infected_oak_log') {
          failOnce = false;
          throw new Error('simulated placement failure');
        }
        this.permutation = p;
        this.typeId = p.type.id;
      }
    };
    blocks.set(key(entry), block);
  }
  if (obstacle) blocks.get('2,3,0').typeId = 'minecraft:chest';
  let stack = { typeId: 'parasitos:parasite_flesh', amount: 2 };
  const dimension = { id: 'minecraft:overworld', getBlock(p) { return blocks.get(key(p)); }, getEntities() { return []; }, playSound() {} };
  for (const block of blocks.values()) block.dimension = dimension;
  const player = { typeId: 'minecraft:player', dimension, getGameMode() { return 'survival'; }, sendMessage() {}, getComponent() { return { getEquipmentSlot() { return { getItem() { return { ...stack }; }, setItem(s) { stack = s; } }; } }; } };
  return { blocks, player, dimension, origin: blocks.get('0,0,0'), stack: () => stack };
}

test('small oak plan is bounded, unique and includes one nest', () => {
  assert.equal(new Set(plan.map(p => `${p.x},${p.y},${p.z}`)).size, plan.length);
  assert.equal(plan.filter(p => p.type.endsWith('oak_log')).length, 5);
  assert.equal(plan.filter(p => p.type.endsWith('bee_nest')).length, 1);
  assert.ok(plan.every(p => Math.abs(p.x) <= 2 && Math.abs(p.z) <= 2 && p.y >= 0 && p.y <= 6));
});
test('growth places tree and consumes only one flesh; repeated event cannot regrow', () => {
  const f = fixture();
  useOn({ source: f.player, block: f.origin });
  assert.ok([...f.blocks.values()].every(b => b.typeId.startsWith('parasitos:')));
  assert.equal(f.stack().amount, 1);
  useOn({ source: f.player, block: f.origin });
  assert.equal(f.stack().amount, 1);
});
test('obstacle aborts without changing sapling or consuming flesh', () => {
  const f = fixture(true);
  useOn({ source: f.player, block: f.origin });
  assert.equal(f.origin.typeId, 'minecraft:oak_sapling');
  assert.equal(f.blocks.get('2,3,0').typeId, 'minecraft:chest');
  assert.equal(f.stack().amount, 2);
});
test('placement failure rolls back prior changes without consuming flesh', () => {
  const f = fixture(false, true);
  const warn = console.warn;
  console.warn = () => {};
  try { useOn({ source: f.player, block: f.origin }); } finally { console.warn = warn; }
  assert.equal(f.origin.typeId, 'minecraft:oak_sapling');
  assert.equal(f.stack().amount, 2);
  assert.ok([...f.blocks.values()].every(b => !b.typeId.startsWith('parasitos:')));
});
test('breaking nests caps nearby bees and does nothing in creative', () => {
  let spawned = 0;
  let nearby = 3;
  const dimension = { getEntities() { return Array(nearby); }, getBlock() { return { typeId: 'minecraft:air' }; }, spawnEntity() { spawned++; } };
  const event = { brokenBlockPermutation: { type: { id: 'parasitos:infected_bee_nest' } }, dimension, block: { location: { x: 0, y: 0, z: 0 } }, player: { getGameMode() { return 'survival'; } } };
  breakHandler(event);
  scheduled.splice(0).forEach(fn => fn());
  assert.equal(spawned, 1);
  nearby = 4;
  breakHandler(event);
  scheduled.splice(0).forEach(fn => fn());
  assert.equal(spawned, 1);
  event.player.getGameMode = () => 'creative';
  breakHandler(event);
  assert.equal(scheduled.length, 0);
});
