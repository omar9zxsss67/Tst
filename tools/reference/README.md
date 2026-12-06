# Vanilla bee reference

Source: Mojang's official Bedrock samples (downloaded 2026-12-05):
- https://github.com/Mojang/bedrock-samples/blob/main/resource_pack/models/entity/bee.geo.json
- https://github.com/Mojang/bedrock-samples/blob/main/resource_pack/textures/entity/bee/bee.png

These are Minecraft reference assets, not original artwork by this project.
The infection texture is a derivative of the vanilla bee atlas. Geometry is retained
without changes to cubes, pivots, bones or UVs; only its identifier is namespaced.
Repository licensing information: https://github.com/Mojang/bedrock-samples

## Vanilla block sources for the grove

`blocks/` contains unmodified reference textures downloaded 2026-12-05 from:
https://github.com/Mojang/bedrock-samples/tree/main/resource_pack/textures/blocks

Files: log_oak.png, log_oak_top.png, leaves_oak.tga, bee_nest_bottom.png,
bee_nest_front.png, bee_nest_side.png, bee_nest_top.png, beehive_front.png,
beehive_side.png, beehive_top.png. Minecraft assets belong to their respective
owners. `tools/build_infected_grove.py` creates derivative color textures and
preserves the original alpha masks; it does not modify these references.
