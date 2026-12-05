"""Rebuild the original bee pixel-art assets. Requires Pillow (pip install Pillow)."""
from pathlib import Path
from PIL import Image, ImageDraw
import random

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'Parasitos_v155_RP/textures/entity/parasitos'

def main():
    rng = random.Random(155)
    image = Image.new('RGBA', (64, 64), (0, 0, 0, 0))
    p = image.load()
    # 16px tiles: striped chitin, exposed flesh, face, wing, bone, dark legs.
    palettes = [((43,24,24), (145,91,36)), ((105,24,38), (166,51,60)),
                ((63,27,28), (101,45,31)), ((96,46,55), (180,125,126)),
                ((162,135,98), (218,194,142)), ((32,19,25), (64,31,40))]
    for tile, (dark, light) in enumerate(palettes):
        ox, oy = (tile % 4)*16, (tile // 4)*16
        for y in range(16):
            for x in range(16):
                base = light if (tile == 0 and (y//3)%2) or (tile != 0 and rng.random() < .3) else dark
                n = rng.randint(-9,9)
                alpha = 255
                if tile == 3:
                    # Ragged membranes, opaque pixel veins and transparent missing edges.
                    alpha = 0 if (x > 12 and (x+y)%4 < 2) else 255
                    base = (210,154,148) if x%5 == 0 or y == x//2+3 else base
                p[ox+x,oy+y] = tuple(max(0,min(255,c+n)) for c in base)+(alpha,)
    draw = ImageDraw.Draw(image)
    # Dedicated face tile (32..47, 0..15): dark sockets and diseased red eyes.
    for x in (33,42):
        draw.rectangle((x,3,x+4,9),fill=(20,8,15,255))
        draw.rectangle((x+1,4,x+3,7),fill=(245,39,47,255))
        draw.point((x+1,4),fill=(255,166,117,255))
    draw.line([(39,1),(38,5),(40,8),(39,14)], fill=(205,67,65,255),width=1)
    draw.rectangle((37,11,42,13),fill=(26,8,14,255))
    for x in (37,39,42): draw.point((x,11),fill=(224,197,147,255))
    OUT.mkdir(parents=True,exist_ok=True)
    image.save(OUT/'infected_bee.png')
    mers = Image.new('RGBA',(64,64),(0,0,210,0))
    for y in range(64):
        for x in range(64):
            r,g,b,a = image.getpixel((x,y))
            if r > 230 and g < 180 and a:
                mers.putpixel((x,y),(0,180,180,0))
    mers.save(OUT/'infected_bee_mers.tga')

if __name__ == '__main__': main()
