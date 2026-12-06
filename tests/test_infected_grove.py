"""Static custom-block integration checks (not a Minecraft schema validator)."""
import json
from pathlib import Path
import unittest
ROOT=Path(__file__).resolve().parents[1]
BP=ROOT/'Parasitos_v155_BP'
RP=ROOT/'Parasitos_v155_RP'
NAMES=('infected_oak_log','infected_oak_leaves','infected_bee_nest','infected_beehive')

def load(path):return json.loads(path.read_text())

class GroveTests(unittest.TestCase):
    def test_block_faces_and_loot_resolve(self):
        atlas=load(RP/'textures/terrain_texture.json')['texture_data']
        for name in NAMES:
            with self.subTest(name=name):
                block=load(BP/f'blocks/{name}.json')['minecraft:block']
                self.assertEqual(block['description']['identifier'],'parasitos:'+name)
                c=block['components']
                for face in c['minecraft:material_instances'].values():
                    self.assertIn(face['texture'],atlas)
                    self.assertTrue((RP/(atlas[face['texture']]['textures']+'.png')).is_file())
                loot=load(BP/c['minecraft:loot'])
                self.assertEqual(loot['pools'][0]['entries'][0]['name'],'parasitos:'+name)
                recipe=load(BP/f'recipes/{name}.json')['minecraft:recipe_shapeless']
                self.assertEqual(recipe['result']['item'],'parasitos:'+name)
                for lang in ('es_ES','es_MX','en_US'):
                    self.assertIn('tile.parasitos:'+name+'.name=',(RP/f'texts/{lang}.lang').read_text())

    def test_tree_component_registered_and_referenced(self):
        item=load(BP/'items/parasite_flesh.json')
        self.assertIn('parasitos:infect_tree',item['minecraft:item']['components'])
        self.assertIn('registerInfectedGrove(initEvent)',(BP/'scripts/main.js').read_text())
        script=(BP/'scripts/infected_grove.js').read_text()
        self.assertIn('"parasitos:infect_tree"',script)
        self.assertNotIn('runInterval',script)

    def test_nests_use_vanilla_cube_and_cardinal_facing(self):
        for name in ('infected_bee_nest','infected_beehive'):
            block=load(BP/f'blocks/{name}.json')['minecraft:block']
            self.assertEqual(block['components']['minecraft:geometry'],'minecraft:geometry.full_block')
            self.assertIn('minecraft:placement_direction',block['description']['traits'])
            self.assertEqual(len(block['permutations']),3)
