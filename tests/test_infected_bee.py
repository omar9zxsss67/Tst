"""Static integration checks; run: python -m unittest discover -s tests -v."""
import json
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
BP = ROOT / 'Parasitos_v155_BP'
RP = ROOT / 'Parasitos_v155_RP'
ID = 'parasitos:infected_bee'

def load(path):
    return json.loads(path.read_text())

class InfectedBeeTests(unittest.TestCase):
    def test_all_pack_json_parses(self):
        for pack in (BP, RP):
            for path in pack.rglob('*.json'):
                with self.subTest(path=path):
                    load(path)

    def test_flight_and_combat(self):
        entity = load(BP / 'entities/infected_bee.json')['minecraft:entity']
        self.assertEqual(entity['description']['identifier'], ID)
        components = entity['components']
        for key in ('can_fly', 'movement.hover', 'navigation.hover',
                    'behavior.random_hover', 'behavior.melee_box_attack'):
            self.assertIn('minecraft:' + key, components)
        self.assertNotIn('minecraft:navigation.walk', components)
        self.assertIn('parasite', components['minecraft:type_family']['family'])
        self.assertTrue((BP / components['minecraft:loot']['table']).is_file())

    def test_vanilla_bee_geometry_preserved(self):
        reference = load(ROOT / 'tools/reference/bee.geo.json')['minecraft:geometry'][0]
        actual = load(RP / 'models/entity/infected_bee.geo.json')['minecraft:geometry'][0]
        self.assertEqual(reference['bones'], actual['bones'])
        for field in ('texture_width', 'texture_height', 'visible_bounds_width', 'visible_bounds_height'):
            self.assertEqual(reference['description'][field], actual['description'][field])

    def test_hover_height_is_an_object_range(self):
        components = load(BP / 'entities/infected_bee.json')['minecraft:entity']['components']
        height = components['minecraft:behavior.random_hover']['hover_height']
        self.assertIsInstance(height, dict)
        self.assertEqual(set(height), {'min', 'max'})
        self.assertLessEqual(height['min'], height['max'])

    def test_pack_versions_match_dependencies(self):
        manifests = [load(pack / 'manifest.json') for pack in (BP, RP)]
        versions = {m['header']['uuid']: m['header']['version'] for m in manifests}
        for manifest in manifests:
            for dependency in manifest.get('dependencies', []):
                if 'uuid' in dependency:
                    self.assertEqual(dependency['version'], versions[dependency['uuid']])

    def test_contagion_and_wave_integration(self):
        script = (BP / 'scripts/main.js').read_text()
        self.assertIn('["minecraft:bee",                "parasitos:infected_bee"]', script)
        self.assertIn('{ id: "parasitos:infected_bee",', script)
        for path in (BP / 'entities').glob('*.json'):
            data = load(path)['minecraft:entity']['components']
            if 'minecraft:behavior.nearest_attackable_target' in data:
                self.assertIn('"bee"', json.dumps(data['minecraft:behavior.nearest_attackable_target']), path.name)

    def test_resources_and_geometry(self):
        client = load(RP / 'entity/infected_bee.entity.json')['minecraft:client_entity']['description']
        self.assertEqual(client['identifier'], ID)
        texture = RP / (client['textures']['default'] + '.png')
        self.assertEqual(texture.read_bytes()[:8], b'\x89PNG\r\n\x1a\n')
        geo = load(RP / 'models/entity/infected_bee.geo.json')['minecraft:geometry'][0]
        self.assertEqual(geo['description']['identifier'], client['geometry']['default'])
        bones = {b['name'] for b in geo['bones']}
        animations = load(RP / 'animations/infected_bee.animation.json')['animations']
        for animation in client['animations'].values():
            self.assertTrue(set(animations[animation]['bones']) <= bones)
        for bone in geo['bones']:
            if 'parent' in bone:
                self.assertIn(bone['parent'], bones)
            for cube in bone.get('cubes', []):
                if isinstance(cube['uv'], list):
                    self.assertTrue(all(0 <= value < 64 for value in cube['uv']))
                    continue
                for uv in cube['uv'].values():
                    for start, size in zip(uv['uv'], uv['uv_size']):
                        self.assertLessEqual(start + size, 64)
        self.assertIn(ID, load(RP / 'sounds.json')['entity_sounds']['entities'])
        for lang in ('es_ES', 'es_MX', 'en_US'):
            self.assertIn('entity.' + ID + '.name=', (RP / f'texts/{lang}.lang').read_text())

    def test_spawn_is_low_density_surface_only(self):
        rule = load(BP / 'spawn_rules/infected_bee.json')['minecraft:spawn_rules']
        self.assertEqual(rule['description']['identifier'], ID)
        condition = rule['conditions'][0]
        self.assertNotIn('minecraft:spawns_underground', condition)
        self.assertEqual(condition['minecraft:density_limit']['surface'], 2)

if __name__ == '__main__':
    unittest.main()
