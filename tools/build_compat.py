"""Build full basic-render addon: python tools/build_compat.py.
Keeps advanced source assets intact; removes them only from this distribution.
"""
import json
from zipfile import ZipFile, ZIP_DEFLATED
from build_diagnostics import ROOT, FOLDERS, basic_render_files


def main():
    files = basic_render_files()
    version = [1, 5, 8]
    manifests = {}
    for folder in FOLDERS:
        key = folder + '/manifest.json'
        data = json.loads(files[key])
        data['header']['version'] = version
        kind = 'Infección' if folder == FOLDERS[0] else 'Recursos'
        data['header']['name'] = f'Parásitos: {kind} v1.5.8 (Render básico)'
        data['header']['description'] = 'Versión completa con abeja infectada. Sin PBR/MERS ni material personalizado del cielo. Compatibilidad en evaluación.'
        for module in data['modules']:
            module['version'] = version
        for dep in data.get('dependencies', []):
            if 'uuid' in dep:
                dep['version'] = version
        manifests[data['header']['uuid']] = data
        files[key] = json.dumps(data, indent=2, ensure_ascii=False).encode()
    # Align the resource pack labels visible in localized pack lists.
    for lang in ('es_ES', 'es_MX', 'en_US'):
        key = FOLDERS[1] + f'/texts/{lang}.lang'
        text = files[key].decode()
        lines = []
        for line in text.splitlines():
            if line.startswith('pack.name='):
                line = 'pack.name=Parásitos: Recursos v1.5.8 (Render básico)'
            elif line.startswith('pack.description='):
                line = 'pack.description=Texturas y modelos con render básico, sin PBR/MERS.'
            lines.append(line)
        files[key] = ('\n'.join(lines) + '\n').encode()
    for manifest in manifests.values():
        for dep in manifest.get('dependencies', []):
            if 'uuid' in dep:
                assert dep['version'] == manifests[dep['uuid']]['header']['version']
    path = ROOT / 'artifacts/Parasitos_v1.5.8_render_basico.mcaddon'
    with ZipFile(path, 'w', ZIP_DEFLATED) as archive:
        for key, value in sorted(files.items()):
            archive.writestr(key, value)
    with ZipFile(path) as archive:
        assert archive.testzip() is None
        names = archive.namelist()
        assert FOLDERS[0] + '/scripts/main.js' in names
        assert FOLDERS[0] + '/entities/infected_bee.json' in names
        assert not any(n.endswith(('.texture_set.json', '_mers.tga')) or '/materials/' in n for n in names)
        for name in names:
            if name.endswith('.json'):
                json.loads(archive.read(name))
        item = json.loads(archive.read(FOLDERS[0] + '/items/living_scythe.json'))
        assert 'parasitos:scythe_weapon' in item['minecraft:item']['components']
    print(path)

if __name__ == '__main__':
    main()
