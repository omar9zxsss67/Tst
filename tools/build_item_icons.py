"""Generate original 16px inventory icons for every atlas entry. Requires Pillow."""
import json
import random
from pathlib import Path
from PIL import Image, ImageDraw
ROOT = Path(__file__).resolve().parents[1]
RP = ROOT / 'Parasitos_v155_RP'
DARK = '#471b28'
FLESH = '#cd817f'
RED = '#a52639'
BONE = '#e3cdb0'


def icon(name):
    im = Image.new('RGBA', (16,16))
    d = ImageDraw.Draw(im)
    if name.startswith('spawn_egg'):
        d.polygon([(6,1),(9,1),(12,5),(13,10),(11,14),(4,14),(2,11),(3,6)], fill=DARK)
        d.polygon([(6,2),(8,2),(11,6),(12,10),(10,13),(5,13),(3,10),(4,6)], fill='#8f494c')
        rng = random.Random(name)
        for _ in range(7):
            x,y=rng.randint(4,10),rng.randint(4,11)
            d.rectangle((x,y,x+1,y+1),fill=rng.choice([RED,FLESH,'#c7b59a']))
        d.point((6,3),fill='#f1bab0')
    elif 'scythe' in name:
        d.line([(4,14),(10,3)],fill=DARK,width=3)
        d.line([(4,14),(10,3)],fill='#825044',width=1)
        d.polygon([(4,2),(10,1),(14,4),(14,8),(12,5),(9,4),(4,4)],fill=BONE)
        d.line([(5,2),(10,2),(13,4)],fill=RED,width=1)
    elif 'serum' in name:
        d.rectangle((6,1,9,3),fill='#81523c')
        d.polygon([(5,4),(10,4),(10,6),(12,8),(12,13),(10,15),(5,15),(3,13),(3,8),(5,6)],fill=DARK)
        d.polygon([(5,7),(10,7),(11,9),(11,13),(9,14),(5,13),(4,11)],fill='#69baa0')
        d.line([(5,8),(5,11)],fill='#d3f4ce',width=1)
        d.rectangle((6,5,9,6),fill='#c8ddd0')
    elif 'bone' in name:
        d.line([(4,12),(11,5)],fill=DARK,width=5)
        for x,y in [(3,11),(5,13),(10,3),(12,5)]:d.rectangle((x-1,y-1,x+1,y+1),fill=BONE)
        d.line([(4,12),(11,5)],fill=BONE,width=3)
        d.rectangle((7,7,8,9),fill=RED)
    elif 'string' in name:
        d.line([(3,12),(2,8),(5,5),(10,4),(13,7),(11,11),(6,10),(5,7),(9,6)],fill=DARK,width=3)
        d.line([(3,12),(2,8),(5,5),(10,4),(13,7),(11,11),(6,10),(5,7),(9,6)],fill=FLESH,width=1)
    elif 'feather' in name:
        d.polygon([(2,14),(4,7),(10,1),(13,2),(14,6),(8,12)],fill=DARK)
        d.polygon([(4,11),(5,7),(10,2),(12,3),(12,6),(8,10)],fill=FLESH)
        d.line([(2,14),(11,4)],fill=BONE,width=1)
        d.line([(6,9),(10,8)],fill=RED)
    elif 'kelp' in name:
        d.line([(7,14),(8,3)],fill='#506044',width=2)
        for y in [3,6,9]:
            d.polygon([(8,y+3),(3,y+1),(3,y-1),(6,y),(8,y+1),(12,y-1),(13,y+1)],fill='#785345')
            d.point((5,y),fill=RED)
    elif 'berries' in name:
        d.line([(5,5),(8,2),(11,5)],fill='#556248',width=2)
        for x,y in [(4,7),(9,7),(7,11)]:
            d.rectangle((x-1,y-1,x+3,y+3),fill=DARK)
            d.rectangle((x,y,x+2,y+2),fill=RED)
            d.point((x,y),fill=FLESH)
    elif 'scute' in name:
        d.polygon([(2,10),(4,5),(8,2),(12,5),(14,10),(9,14),(5,13)],fill=DARK)
        d.polygon([(4,9),(5,6),(8,4),(11,6),(12,10),(8,12)],fill='#8c7358')
        d.line([(5,6),(8,8),(11,6)],fill=RED)
        d.line([(8,8),(8,12)],fill=RED)
    else:
        shapes = {
            'infected_leather':[(3,2),(6,3),(10,2),(13,5),(11,8),(13,13),(8,14),(3,12),(4,7),(2,5)],
            'infected_wool_tuft':[(2,6),(4,3),(8,3),(10,2),(13,6),(12,12),(8,14),(3,12)],
            'infected_spider_eye':[(2,8),(5,3),(10,3),(14,8),(10,13),(5,13)],
            'parasite_core':[(3,5),(6,2),(11,3),(14,7),(12,12),(7,14),(2,10)],
        }
        polygon=shapes.get(name,[(2,6),(5,3),(10,2),(14,5),(13,10),(9,14),(4,13),(1,10)])
        d.polygon(polygon,fill=DARK)
        mask=im.getchannel('A')
        rng=random.Random(name)
        for y in range(3,13):
            for x in range(3,13):
                if mask.getpixel((x,y)):
                    d.point((x,y),fill=rng.choice([FLESH,FLESH,RED,'#e2a09a','#85303d']))
        if 'eye' in name or 'core' in name:
            d.rectangle((6,5,10,10),fill=RED)
            d.line([(8,6),(8,9)],fill='#28101d',width=1)
            d.point((7,5),fill=BONE)
        elif 'chicken' in name:
            d.line([(10,9),(14,13)],fill=BONE,width=2)
    return im


def main():
    atlas=json.loads((RP/'textures/item_texture.json').read_text())
    for entry in atlas['texture_data'].values():
        path=RP/(entry['textures']+'.png')
        path.parent.mkdir(parents=True,exist_ok=True)
        if path.exists():
            continue  # Never overwrite the user's restored original icons.
        icon(path.stem).save(path)
    print('Generated',len(atlas['texture_data']),'inventory icons')

if __name__=='__main__': main()
