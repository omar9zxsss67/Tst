"""Prevent missing-texture regressions for items and spawn eggs."""
import json
from pathlib import Path
import unittest
ROOT=Path(__file__).resolve().parents[1]
RP=ROOT/'Parasitos_v155_RP'
BP=ROOT/'Parasitos_v155_BP'

class IconTests(unittest.TestCase):
    def test_all_atlas_images_exist(self):
        atlas=json.loads((RP/'textures/item_texture.json').read_text())['texture_data']
        for key,entry in atlas.items():
            with self.subTest(key=key):
                path=RP/(entry['textures']+'.png')
                self.assertTrue(path.is_file(),str(path))
                self.assertEqual(path.read_bytes()[:8],b'\x89PNG\r\n\x1a\n')

    def test_item_and_egg_references_resolve(self):
        atlas=json.loads((RP/'textures/item_texture.json').read_text())['texture_data']
        for p in (BP/'items').glob('*.json'):
            icon=json.loads(p.read_text())['minecraft:item']['components'].get('minecraft:icon')
            if isinstance(icon,str):self.assertIn(icon,atlas,p.name)
        for p in (RP/'entity').glob('*.json'):
            egg=json.loads(p.read_text())['minecraft:client_entity']['description'].get('spawn_egg',{})
            if 'texture' in egg:self.assertIn(egg['texture'],atlas,p.name)
