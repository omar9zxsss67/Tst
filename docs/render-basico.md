# Distribución completa con render básico 1.5.7

## Evidencia

El usuario probó Minecraft 1.26.60.4 en un POCO X7 Pro:
- C (BP sin script): no se cierra.
- D (RP original solo): se cierra.
- E (RP básico solo): no se cierra.

La diferencia D/E implica el conjunto retirado (capacidad PBR, texture sets/MERS,
material personalizado del cielo). No distingue el archivo culpable ni demuestra
que todos los modos gráficos del dispositivo fallen. No hay evidencia para
atribuirlo a falta de potencia o al script.

## Paquete completo candidato

`artifacts/Parasitos_v1.5.7_render_basico.mcaddon` conserva entidades, abeja,
script y sus componentes de objetos, recetas, botín y recursos de color. Aplica
la misma transformación de renderizado que E. No es la prueba sin scripts.
Contiene BP y RP en carpetas. Mantiene UUID del addon normal, con versiones y
dependencias entre packs elevadas a 1.5.7 para facilitar su actualización.

Los archivos fuente avanzados permanecen intactos. La transformación se aplica
al construir esta distribución con `python tools/build_compat.py`.

## Cambios visuales y límites

Sin mapas MERS ni capacidad PBR; los ojos mantienen el color rojo sin la emisión
avanzada. El cielo usa `entity_alphatest`, no el material personalizado. Su aspecto,
transparencia, iluminación y profundidad pueden diferir mucho del original.
Se conserva la lógica de Luna Roja, pero su representación debe probarse: que E
cargue no valida la entidad del cielo porque E no la genera. No se garantiza el
cielo rojo original, su visibilidad desde cuevas ni una tasa de FPS.

## Instalación y comprobación pendientes

Respaldar los mundos antes de importar. Desactivar A/B/C/D/E y versiones antiguas
en el mundo; activar solo el BP y RP normales 1.5.7. Probar en un mundo nuevo sin
otros addons/recursos globales, entrar, salir y volver a entrar; invocar la abeja
y probar una Luna Roja solo en ese mundo de pruebas (el comando altera la hora).

La integridad del ZIP, JSON, dependencias y presencia de script/componentes se
comprueban al construir. El paquete completo aún requiere prueba en el dispositivo;
el éxito de E es evidencia parcial, no una corrección total confirmada.


## Actualización visual 1.5.8

El usuario confirmó que 1.5.7 completa funciona y mostró la abeja en juego, pero
pidió respetar la silueta vanilla. La versión 1.5.8 usa la geometría oficial vanilla
con textura derivada infectada y conserva los ajustes de render básico de 1.5.7.
El generador `tools/build_compat.py` ahora produce 1.5.8. Las pruebas verifican que
los huesos/cubos/UV/pivotes coincidan con la referencia vanilla; la nueva apariencia
requiere confirmación en juego.

## Actualización 1.5.9: infección marcada e iconos

La abeja conserva exactamente el modelo vanilla; la textura cambia a tejido
rosado con lesiones carmesí, segmentación oscura y membranas con venas rojizas,
usando la paleta del cerdo infectado como referencia. Conserva el canal alfa vanilla.

Se identificó que las 30 entradas de `textures/item_texture.json` apuntaban a PNG
inexistentes en `textures/items/parasitos`. Se añadieron 30 iconos originales de
16×16, con siluetas según el objeto y variantes de huevos generadores. La abeja
continúa con huevo bicolor nativo (sin requerir imagen propia).

Regeneración: `.venv/bin/python tools/build_item_icons.py` (Pillow requerido).
Pruebas nuevas verifican existencia y firma PNG de cada ruta del atlas, y que
objetos y huevos con textura referencien claves existentes. La distribución
`Parasitos_v1.5.9_render_basico.mcaddon` incluye los iconos. Validación visual
dentro del juego aún pendiente; usar solo BP y RP 1.5.9, sin pruebas diagnósticas.
