# v1.6.0 — Roble, nido y colmena infectados

## Alcance

Primera variante de árbol: **roble pequeño**, no todos los árboles del juego.
Conserva tronco vertical, copa de bloques y proporciones del roble pequeño de Minecraft;
la copa es un diseño determinista propio de ese tipo, no una copia exacta de cada
árbol generado por el motor. No cambia ni reemplaza árboles vanilla.

Bloques nuevos:

- `parasitos:infected_oak_log`
- `parasitos:infected_oak_leaves`
- `parasitos:infected_bee_nest` (nido natural)
- `parasitos:infected_beehive` (colmena artificial; «panal» en el uso coloquial)

Los nidos y colmenas conservan el cubo vanilla, sus caras diferenciadas y orientación
horizontal al colocarlos. El tronco de esta primera versión es vertical; las hojas
conservan las transparencias de la textura original y no decaen automáticamente.

## Diseño

Texturas derivadas de las oficiales de Mojang: vetas, anillos, hojas y cavidades
se conservan, con tejido rosado y venas carmesí basados en la paleta del cerdo infectado.
No se añadieron espinas ni modelos de silueta distinta. Se usan las caras originales
de nido natural y colmena de madera, no una textura genérica intercambiable.

Las texturas originales de inventario que el usuario subió fueron descargadas de
su rama y se mantienen intactas. No se ejecuta el generador de iconos.

## Cómo probar

1. Importar `artifacts/Parasitos_v1.6.0_render_basico.mcaddon`. Respaldar los mundos;
   probar primero uno nuevo, con únicamente ambos packs 1.6.0. Desactivar diagnósticos.
2. Obtener los bloques en creativo o mediante `/give @s parasitos:infected_bee_nest`.
3. Plantar un **brote de roble vanilla** en el Overworld, en un lugar abierto.
4. Usar **tejido parasitario** (`parasitos:parasite_flesh`) sobre el brote.
   En controles táctiles puede ser necesario usar la acción de interactuar/usar.
5. Se crea un roble de cinco troncos, copa hasta seis bloques sobre el brote y un
   nido lateral. Consume un tejido en supervivencia y ninguno en creativo.
6. Romper el nido o colmena en supervivencia libera hasta dos abejas infectadas,
   con tope de cuatro cercanas en 24 bloques. En creativo no libera abejas.
7. Cada bloque se puede fabricar con su equivalente vanilla + un tejido parasitario,
   en mesa de trabajo. También suelta su propio bloque al romperlo.

## Seguridad y rendimiento

No hay generación natural, propagación automática, escaneo por tick ni conversión
masiva del mundo. Solo se ejecuta por interacción o rotura de bloque por jugador.
Se comprueban las posiciones del árbol antes de colocarlo: únicamente se acepta el
brote de origen y aire en las otras posiciones. Construcciones, contenedores, hojas
y terreno existentes no se reemplazan. Se necesita un espacio aproximado de 5×5 y
7 de alto; el patrón no ocupa cada posición de ese volumen.
Si la colocación falla, se intenta revertir los bloques ya colocados, sin consumir
tejido. También se evita el crecimiento si se detecta una entidad ocupando la zona
del tronco. Una explosión o un comando no dispara la liberación por rotura de jugador.

## Límites de esta entrega

No incluye producción/recolección de miel o panal contaminado, abejas almacenadas,
crecimiento de brotes personalizados, corteza horizontal, hojas con decaimiento,
limpieza con suero ni aparición natural de bosques infectados. El nido no almacena
las abejas de Minecraft: las genera únicamente al romperse en supervivencia.

Se mantiene el renderizado básico de la versión que funcionó en el dispositivo:
el paquete distribuido excluye PBR/MERS y el material personalizado del cielo.
Las fuentes avanzadas se conservan en el repositorio para no borrar recursos del usuario.

## Validación

- `python -m unittest discover -s tests -v`
- `node --test tests/grove.test.mjs`
- `.venv/bin/python tools/build_infected_grove.py` regenera solo los recursos nuevos.
- `python tools/build_compat.py` empaqueta la distribución completa.

Las pruebas Node usan mocks para crecimiento, bloqueo por obstáculos, consumo,
reversión y límite de abejas; no equivalen a ejecutar la Script API en Minecraft.
Pendiente en juego: carga sin errores de contenido, iconos 3D de bloques, orientación
de las cuatro caras, interacción táctil, colisiones, botín y reentrada al mundo.
