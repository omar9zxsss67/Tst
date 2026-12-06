"""Build vanilla-derived grove textures and block definitions. Requires Pillow.
Does not write to textures/items or modify existing user icon files.
"""
import json
from pathlib import Path
from PIL import Image
ROOT=Path(__file__).resolve().parents[1]
BP=ROOT/'Parasitos_v155_BP'
RP=ROOT/'Parasitos_v155_RP'

def save(path,data):
    path.parent.mkdir(parents=True,exist_ok=True)
    path.write_text(json.dumps(data,indent=2,ensure_ascii=False)+'\n')

def main():
    terrain={'resource_pack_name':'parasitos_infeccion','texture_name':'atlas.terrain','padding':8,'num_mip_levels':4,'texture_data':{}}
    for source in sorted((ROOT/'tools/reference/blocks').iterdir()):
        image=Image.open(source).convert('RGBA')
        # Preserve every vanilla pixel's alpha, structural shading, grain and rings.
        for y in range(image.height):
            for x in range(image.width):
                r,g,b,a=image.getpixel((x,y))
                if not a:continue
                lum=(r+g+b)//3
                if lum<60:
                    color=(max(35,lum+18),max(8,lum//3),max(15,lum//2),a)
                else:
                    color=(min(240,lum//2+112),min(185,lum//2+50),min(180,lum//2+47),a)
                # Narrow irregular crimson veins, not random full recoloring.
                if (x*3+y*2+(y//4)*3)%19 in (0,1):
                    color=(138,14,20,a)
                image.putpixel((x,y),color)
        name='parasitos_'+source.stem
        output=RP/'textures/blocks/parasitos'/f'{name}.png'
        output.parent.mkdir(parents=True,exist_ok=True)
        image.save(output)
        terrain['texture_data'][name]={'textures':f'textures/blocks/parasitos/{name}'}
    save(RP/'textures/terrain_texture.json',terrain)
    definitions={
        'infected_oak_log':('wood',{'*':'log_oak','up':'log_oak_top','down':'log_oak_top'},2.0),
        'infected_oak_leaves':('grass',{'*':'leaves_oak'},0.3),
        'infected_bee_nest':('wood',{'*':'bee_nest_side','north':'bee_nest_front','up':'bee_nest_top','down':'bee_nest_bottom'},0.5),
        'infected_beehive':('wood',{'*':'beehive_side','north':'beehive_front','up':'beehive_top','down':'beehive_top'},0.6),
    }
    sounds={}
    for name,(sound,faces,hardness) in definitions.items():
        materials={face:{'texture':'parasitos_'+texture,'render_method':'alpha_test' if 'leaves' in name else 'opaque'} for face,texture in faces.items()}
        description={'identifier':'parasitos:'+name,'menu_category':{'category':'nature' if 'oak' in name else 'items'}}
        components={'minecraft:geometry':'minecraft:geometry.full_block','minecraft:material_instances':materials,'minecraft:destructible_by_mining':{'seconds_to_destroy':hardness},'minecraft:destructible_by_explosion':{'explosion_resistance':2 if 'leaves' not in name else 0.2},'minecraft:map_color':'#B86365','minecraft:loot':f'loot_tables/blocks/{name}.json'}
        permutations=[]
        if name in ('infected_bee_nest','infected_beehive'):
            description['traits']={'minecraft:placement_direction':{'enabled_states':['minecraft:cardinal_direction']}}
            for direction,angle in [('south',180),('east',90),('west',270)]:
                permutations.append({'condition':f"q.block_state('minecraft:cardinal_direction') == '{direction}'",'components':{'minecraft:transformation':{'rotation':[0,angle,0]}}})
        block={'description':description,'components':components}
        if permutations:block['permutations']=permutations
        save(BP/f'blocks/{name}.json',{'format_version':'1.21.80','minecraft:block':block})
        save(BP/f'loot_tables/blocks/{name}.json',{'pools':[{'rolls':1,'entries':[{'type':'item','name':'parasitos:'+name}]}]})
        vanilla={'infected_oak_log':'oak_log','infected_oak_leaves':'oak_leaves','infected_bee_nest':'bee_nest','infected_beehive':'beehive'}[name]
        save(BP/f'recipes/{name}.json',{'format_version':'1.20.10','minecraft:recipe_shapeless':{'description':{'identifier':'parasitos:'+name},'tags':['crafting_table'],'ingredients':[{'item':'minecraft:'+vanilla},{'item':'parasitos:parasite_flesh'}],'unlock':[{'item':'parasitos:parasite_flesh'}],'result':{'item':'parasitos:'+name,'count':1}}})
        sounds['parasitos:'+name]={'sound':sound}
    save(RP/'blocks.json',{'format_version':[1,1,0],**sounds})
    labels={'infected_oak_log':('Tronco de roble infectado','Infected Oak Log'),'infected_oak_leaves':('Hojas de roble infectadas','Infected Oak Leaves'),'infected_bee_nest':('Nido de abejas infectado','Infected Bee Nest'),'infected_beehive':('Colmena infectada','Infected Beehive')}
    for lang in ['es_ES','es_MX','en_US']:
        path=RP/f'texts/{lang}.lang';text=path.read_text()
        for name,pair in labels.items():
            key='tile.parasitos:'+name+'.name='
            text='\n'.join(line for line in text.splitlines() if not line.startswith(key))+'\n'
            text+=key+pair[1 if lang=='en_US' else 0]+'\n'
        path.write_text(text)

if __name__=='__main__':main()
