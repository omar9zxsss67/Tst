"""Build one full-addon probe with only bee visual animation disabled.
Run: python tools/build_bee_animation_probe.py
Does not modify source entities, textures, geometry, AI or user inventory icons.
"""
import json
from zipfile import ZipFile
from build_diagnostics import ROOT, FOLDERS, basic_render_files, build

LABEL = 'F_ABEJA_SIN_ANIMACION'

def main():
    files = basic_render_files()
    key = FOLDERS[1] + '/entity/infected_bee.entity.json'
    client = json.loads(files[key])
    description = client['minecraft:client_entity']['description']
    description.pop('animations', None)
    description.pop('scripts', None)
    files[key] = json.dumps(client, indent=2, ensure_ascii=False).encode()
    build(LABEL, files)
    path = ROOT / 'artifacts' / f'Parasitos_DIAGNOSTICO_{LABEL}.mcaddon'
    with ZipFile(path) as archive:
        test = json.loads(archive.read(key))['minecraft:client_entity']['description']
        assert 'animations' not in test and 'scripts' not in test
        for relative in (
            FOLDERS[0] + '/entities/infected_bee.json',
            FOLDERS[0] + '/scripts/main.js',
            FOLDERS[0] + '/scripts/infected_grove.js',
            FOLDERS[1] + '/models/entity/infected_bee.geo.json',
            FOLDERS[1] + '/textures/entity/parasitos/infected_bee.png',
        ):
            assert archive.read(relative) == (ROOT / relative).read_bytes(), relative
    print('Verified: bee model, texture, AI and addon scripts unchanged.')

if __name__ == '__main__':
    main()
