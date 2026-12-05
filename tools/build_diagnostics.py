"""Build isolated diagnostic addons without changing the normal source packs.
Run: python tools/build_diagnostics.py
"""
import json
import subprocess
import uuid
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED

ROOT = Path(__file__).resolve().parents[1]
BASE = '51b09562f792fe1aec3a527817d8ffd1e1ee85cd'
FOLDERS = ('Parasitos_v155_BP', 'Parasitos_v155_RP')

def files_at_base():
    paths = subprocess.check_output(['git', 'ls-tree', '-r', '--name-only', BASE, '--', *FOLDERS], cwd=ROOT).decode().splitlines()
    return {p: subprocess.check_output(['git', 'show', f'{BASE}:{p}'], cwd=ROOT) for p in paths if not p.endswith('/.gitkeep')}

def current_files():
    return {p.relative_to(ROOT).as_posix(): p.read_bytes() for folder in FOLDERS for p in (ROOT / folder).rglob('*') if p.is_file() and p.name != '.gitkeep'}

def basic_render_files():
    """Diagnostic only: remove advanced rendering as a group, keep color textures."""
    files = current_files()
    files = {k: v for k, v in files.items()
             if not k.endswith('.texture_set.json')
             and not k.endswith('_mers.tga')
             and '/materials/' not in k}
    key = FOLDERS[1] + '/manifest.json'
    manifest = json.loads(files[key])
    manifest.pop('capabilities', None)
    files[key] = json.dumps(manifest, indent=2, ensure_ascii=False).encode()
    key = FOLDERS[1] + '/entity/blood_skybox.entity.json'
    client = json.loads(files[key])
    client['minecraft:client_entity']['description']['materials']['default'] = 'entity_alphatest'
    files[key] = json.dumps(client, indent=2, ensure_ascii=False).encode()
    return files


def build(label, files, no_script=False, folders=FOLDERS):
    files = {k: v for k, v in files.items() if k.split("/")[0] in folders}
    ids = {}
    manifests = {}
    for folder in folders:
        key = folder + '/manifest.json'
        data = json.loads(files[key])
        old = data['header']['uuid']
        ids[old] = str(uuid.uuid5(uuid.NAMESPACE_URL, f'parasitos-diagnostic/{label}/{old}'))
        manifests[key] = data
    for key, data in manifests.items():
        data['header'].update(name=f'PRUEBA {label} - ' + ('BP' if key.startswith(FOLDERS[0]) else 'RP'), description='Solo diagnostico. Activar sin otros packs y en un mundo nuevo.', version=[1, 0, 1])
        data['header']['uuid'] = ids[data['header']['uuid']]
        if no_script:
            data['modules'] = [m for m in data['modules'] if m['type'] != 'script']
            data['dependencies'] = [d for d in data.get('dependencies', []) if 'uuid' in d]
        for module in data['modules']:
            module['uuid'] = str(uuid.uuid5(uuid.NAMESPACE_URL, f'parasitos-diagnostic/{label}/{module["uuid"]}'))
            module['version'] = [1, 0, 1]
        data['dependencies'] = [d for d in data.get('dependencies', []) if 'uuid' not in d or d['uuid'] in ids]
        for dep in data.get('dependencies', []):
            if 'uuid' in dep:
                dep['uuid'] = ids[dep['uuid']]
                dep['version'] = [1, 0, 1]
        files[key] = json.dumps(data, indent=2, ensure_ascii=False).encode()
    if no_script:
        files = {k: v for k, v in files.items() if '/scripts/' not in k}
        # Script-registered components must not remain in a script-free pack.
        for key in list(files):
            if '/items/' in key and key.endswith('.json'):
                item = json.loads(files[key])
                components = item.get('minecraft:item', {}).get('components', {})
                for component in list(components):
                    if component.startswith('parasitos:'):
                        del components[component]
                files[key] = json.dumps(item, indent=2, ensure_ascii=False).encode()
    path = ROOT / 'artifacts' / f'Parasitos_DIAGNOSTICO_{label}.mcaddon'
    with ZipFile(path, 'w', ZIP_DEFLATED) as archive:
        for key, value in sorted(files.items()):
            archive.writestr(key, value)
    with ZipFile(path) as archive:
        assert archive.testzip() is None
        for folder in folders:
            json.loads(archive.read(folder + '/manifest.json'))
        if no_script:
            assert not any('/scripts/' in n for n in archive.namelist())
    print(path.name)

if __name__ == '__main__':
    build('A_SIN_ABEJA', files_at_base())
    build('B_SIN_SCRIPT', current_files(), no_script=True)

    build('C_SOLO_BP_SIN_SCRIPT', current_files(), no_script=True, folders=(FOLDERS[0],))
    build('D_SOLO_RECURSOS', current_files(), folders=(FOLDERS[1],))
    build('E_RECURSOS_BASICOS', basic_render_files(), folders=(FOLDERS[1],))
