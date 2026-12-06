"""Infect the vanilla bee texture without changing its UV layout or silhouette.
Requires Pillow. Reference assets and origin: tools/reference/README.md.
"""
from pathlib import Path
from PIL import Image
import json

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'Parasitos_v155_RP/textures/entity/parasitos'


def main():
    image = Image.open(ROOT / 'tools/reference/bee.png').convert('RGBA')
    # Retain vanilla stripes and shading; muted ochre rather than replacing the bee.
    for y in range(18):
        for x in range(34):
            r, g, b, a = image.getpixel((x, y))
            if not a:
                continue
            if r > 150 and g > 90:
                image.putpixel((x, y), (int(r*.82), int(g*.69), int(b*.67), a))
    # Localized flesh patches on body faces, respecting the original opaque mask.
    for cx, cy, radius in ((5, 12, 2), (24, 12, 2), (20, 5, 2), (30, 15, 1)):
        for y in range(cy-radius, cy+radius+1):
            for x in range(cx-radius, cx+radius+1):
                if abs(x-cx)+abs(y-cy) <= radius and image.getpixel((x,y))[3]:
                    color = (151, 43, 49, 255) if (x+y)%3 else (89, 24, 33, 255)
                    image.putpixel((x,y), color)
    # Vanilla eye shapes stay in place; only their colors change.
    for y in range(13, 16):
        for x in (10, 11, 15, 16):
            image.putpixel((x,y), (125, 20, 33, 255))
    for x in (11, 15):
        image.putpixel((x,13), (248, 75, 65, 255))
    # Subtle pink tint on existing wing pixels, preserving their alpha exactly.
    original = Image.open(ROOT / 'tools/reference/bee.png').convert('RGBA')
    for y in range(18, 34):
        for x in range(30):
            r,g,b,a = original.getpixel((x,y))
            if a:
                image.putpixel((x,y), (r, int(g*.82), int(b*.82), a))
    OUT.mkdir(parents=True, exist_ok=True)
    image.save(OUT / 'infected_bee.png')
    mers = Image.new('RGBA', image.size, (0, 0, 210, 0))
    for x in (11,15):
        mers.putpixel((x,13), (0,180,180,0))
    mers.save(OUT / 'infected_bee_mers.tga')
    # Exact vanilla cubes, UVs, pivots and bones; only namespace is changed.
    geo = json.loads((ROOT / 'tools/reference/bee.geo.json').read_text())
    geo['minecraft:geometry'][0]['description']['identifier'] = 'geometry.parasitos.infected_bee'
    (ROOT / 'Parasitos_v155_RP/models/entity/infected_bee.geo.json').write_text(
        json.dumps(geo, indent=2) + '\n')

if __name__ == '__main__':
    main()
