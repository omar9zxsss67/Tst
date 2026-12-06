# Diagnóstico de cierres

Estos paquetes NO son correcciones confirmadas ni versiones para continuar una partida.
Tienen UUID propios para no reemplazar el addon normal, pero comparten identificadores
internos: nunca activar dos variantes ni el addon normal simultáneamente.

Antes de probar: copiar los mundos importantes, desactivar recursos globales ajenos y
usar un mundo NUEVO por prueba, sin otros addons. Cerrar completamente Minecraft entre
pruebas. Probar primero que un mundo sin ningún pack abre y permite volver a entrar.

## A_SIN_ABEJA

Contiene los archivos de los packs del commit base anterior a la incorporación de la
abeja, con identidad de paquete independiente. Mantiene el script y cielo originales.
No prueba exclusivamente la entidad: revierte todo el conjunto de cambios de la abeja.
Crear un mundo, esperar un minuto, salir y volver a entrar.

## B_SIN_SCRIPT

Contiene las definiciones y recursos actuales, incluida la abeja, pero NO registra ni
incluye el script JavaScript ni su dependencia de API. No funcionan el contagio
programado, la Luna Roja programada ni los componentes personalizados de objetos.
Las referencias a componentes personalizados de objetos se eliminan en esta variante
para que no haya componentes sin registrar. Esta variante solo prueba carga, recursos
y comportamiento nativo.
Crear otro mundo, esperar, salir y volver a entrar. Si se mantiene estable, invocar
`/summon parasitos:infected_bee` con trucos habilitados y observar si el cierre se
produce justo al aparecer. No abrir una partida habitual con esta variante.

## Interpretación (indicios, no conclusiones definitivas)

- A falla: el fallo no requiere los cambios de la abeja; revisar el addon base,
  compatibilidad, recursos, script y dispositivo.
- A funciona y B falla: revisar recursos/definiciones actuales; si solo falla al
  invocar la abeja, su representación/comportamiento son los principales candidatos.
- B funciona y la versión normal falla: investigar la ejecución del script o su
  interacción con las entidades; no demuestra por sí solo un fallo de la API.
- Ambas funcionan: revisar interacción completa y condiciones de reproducción.
- Un mundo sin packs también falla: investigar instalación/dispositivo/recursos globales.

Solicitar versión exacta de Minecraft, modelo del dispositivo, punto del cierre y
registro de contenido completo. Las líneas [Scripting][verbose] que anuncian una
resolución de versión de API no identifican por sí solas una causa de cierre.

Generación reproducible: `python tools/build_diagnostics.py`.
No se ejecutó Minecraft en el entorno de desarrollo.


## Segunda ronda: separación de packs

Resultados del usuario: A se cierra; B original también se cierra durante la carga y
muestra errores de componentes de objetos. No se conoce todavía la causa del cierre.
B se regeneró sin referencias a componentes personalizados de objetos. Se incluyen:

- **C_SOLO_BP_SIN_SCRIPT**: únicamente comportamiento, sin script ni dependencia del
  RP; objetos sin componentes personalizados. No valida texturas, sonido ni modelos;
  los mobs personalizados pueden ser invisibles al no haber RP. No usar en partidas.
- **D_SOLO_RECURSOS**: únicamente RP, sin dependencia de BP. Conserva materiales,
  texturas, MERS y capacidad PBR; no ejecuta código ni genera las entidades del addon.
  Los modelos de mobs personalizados no se prueban en ejecución porque no hay BP.

Activar C como comportamiento o D como recursos, NUNCA ambos a la vez ni con otro
pack. Usar mundos nuevos independientes y recursos globales desactivados. Mantener
el mismo modo gráfico para comparar. Si D falla, probarlo por separado con modo gráfico
básico (sin Vibrant Visuals/RTX, si el dispositivo ofrece esas opciones).

Si C falla y D no: priorizar definiciones del BP/carga de contenido. Si D falla y C no:
priorizar RP/renderizado. Si ambos funcionan: investigar combinación y recursos de
entidades activados al aparecer. Si ambos fallan: comprobar un mundo sin packs,
versión exacta y dispositivo antes de atribuir una causa. Ningún resultado aislado
prueba una causa definitiva. No es necesario repetir A.

## Tercera ronda: recursos básicos

El usuario informa que C carga sin cierre, pero D se cierra. Esto reproduce el cierre
con el RP solo; no identifica todavía el archivo responsable ni excluye fallos
adicionales en otros subsistemas.

**E_RECURSOS_BASICOS** conserva los recursos de D excepto el conjunto de renderizado
avanzado: retira la capacidad PBR, texture sets, mapas MERS y materiales personalizados;
el cliente del cielo referencia el material estándar `entity_alphatest`.
Solo contiene RP, sin BP ni script. Las texturas de color, modelos, animaciones,
controladores, niebla y sonidos permanecen. No promete conservar el aspecto del cielo.

Probar E solo como recursos de un mundo nuevo, sin recursos globales ni otros packs,
con el mismo modo gráfico usado al probar D. Si E carga, el siguiente paso es separar
PBR/MERS del material personalizado; esta prueba no permite distinguirlos entre sí.
Si E se cierra, seguir revisando los recursos conservados y la compatibilidad del
cliente. E no es todavía una corrección validada ni una versión completa para jugar.

## F: Molang .y/.z al generar abejas infectadas

El usuario indica que los mensajes «unable to find member variable .y/.z» aparecen
al colocar abejas infectadas. Es una correlación de reproducción, no identifica
por sí sola la expresión responsable. Las expresiones locales de la animación de
la abeja no contienen accesos .y/.z explícitos.

`Parasitos_DIAGNOSTICO_F_ABEJA_SIN_ANIMACION.mcaddon` es el addon completo con render
básico y UUID de prueba independientes, conservando scripts, árbol, iconos originales,
textura, geometría y comportamiento de la abeja. Solo desactiva las referencias
que ejecutan la animación visual de la abeja; sus alas quedan quietas, pero conserva
vuelo y combate. No es una solución definitiva ni una nueva versión estable.

Activar únicamente BP/RP de F en un mundo nuevo sin otros packs. Invocar una abeja
con `/summon parasitos:infected_bee` en un lugar vacío. Observar si aparecen mensajes
nuevos (el historial de errores anteriores no se borra automáticamente).
Si desaparece el error, investigar la ruta de animación. Si persiste, la animación
local no es necesaria para reproducirlo: revisar render/controller, geometría,
comportamiento, efectos y registro completo. No cambiar el diseño por esta prueba.

Generación: `python tools/build_bee_animation_probe.py`.
