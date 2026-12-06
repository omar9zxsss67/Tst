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
    original = image.copy()
    # Match the existing pig palette: pale exposed tissue and deep red lesions.
    # Retain atlas alpha, exact UV layout and recognizable striped segmentation.
    for y in range(18):
        for x in range(34):
            r, g, b, a = original.getpixel((x, y))
            if not a:
                continue
            if r > 150 and g > 90:
                shade = ((x * 7 + y * 11) % 5) * 5
                color = (218-shade, 151-shade, 147-shade, a)
            else:
                color = (105 + (x+y)%3*12, 23, 34, a)
            image.putpixel((x,y), color)
    for cx, cy, radius in ((5,12,3),(24,12,3),(20,5,3),(30,15,2),(13,5,2)):
        for y in range(max(0,cy-radius), min(18,cy+radius+1)):
            for x in range(max(0,cx-radius), min(34,cx+radius+1)):
                if abs(x-cx)+abs(y-cy) <= radius and original.getpixel((x,y))[3]:
                    color = (138,14,20,255) if (x+y)%3 else (77,12,24,255)
                    image.putpixel((x,y),color)
        if original.getpixel((cx,cy))[3]:
            image.putpixel((cx,cy),(241,192,173,255))
    # Infected face, retaining vanilla eye positions rather than an angry reskin.
    for y in range(13,16):
        for x in (10,11,15,16):
            image.putpixel((x,y),(66,9,20,255))
    for x in (11,15):
        image.putpixel((x,13),(246,62,54,255))
    image.putpixel((13,14),(138,14,20,255))
    image.putpixel((13,15),(99,12,27,255))
    # Diseased pale membranes with blood-red veins, preserving every alpha pixel.
    for y in range(18,34):
        for x in range(30):
            r,g,b,a = original.getpixel((x,y))
            if a:
                color = (155,42,53,a) if (x+2*y)%7 == 0 else (224,174,171,a)
                image.putpixel((x,y),color)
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
