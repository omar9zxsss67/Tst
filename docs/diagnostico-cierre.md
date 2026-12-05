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
Pueden aparecer avisos sobre componentes de objetos no registrados; no probar esos
objetos. Esta variante solo prueba carga, recursos y comportamiento nativo.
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
