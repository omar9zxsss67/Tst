# Abeja parasitaria infectada

Primera ampliación del bestiario. No incluye todavía árboles, panales, miel infectada ni cambios a colmenas vanilla.

## Implementación

- Identificador: `parasitos:infected_bee`.
- 18 puntos de vida (9 corazones), daño base 4, ataque con enfriamiento de 1,5 segundos.
- Navegación y movimiento hover, vuelo y patrulla aérea mediante componentes nativos. No añade búsquedas de entidades por tick en JavaScript.
- Hostil al jugador y a los huéspedes seleccionados por el addon. Puede atacar repetidamente: no hereda la muerte tras picar de una abeja vanilla.
- Las abejas vanilla son huéspedes del sistema de incubación existente (60 ticks). Se incorporaron a los objetivos de los demás parásitos; la abeja infectada no pertenece a la familia vanilla `bee` para evitar contagios/represalias entre parásitos.
- Hereda los efectos probabilísticos contra jugadores, cauterización, interacción con guadaña y posibilidad de liberar larvas al morir del sistema general. No añade una segunda tirada de veneno propia.
- Botín: 1–2 tejidos parasitarios.
- Aparición natural nocturna, en superficie de biomas con etiquetas de bosque o llanura, peso 2 y densidad superficial 2. El límite de densidad de la regla natural no limita conversiones ni invocaciones.
- Peso 3 en la tabla general de oleadas/reemplazos. Esa tabla no restringe por bioma; en agua sigue eligiéndose la tortuga.

## Recursos

Modelo basado en la abeja vanilla oficial: mismos cubos, proporciones, antenas,
patas, aguijón, alas, pivotes y UV. Solo cambia el identificador de geometría.
La textura deriva del atlas vanilla y conserva rayas y transparencia; incorpora
manchas localizadas de tejido rojizo, ojos infectados y un tinte leve en las alas.
Las animaciones usan los nombres de huesos vanilla. Referencias en
`tools/reference/README.md`.

La distribución completa `Parasitos_v1.5.8_render_basico.mcaddon` conserva el ajuste
de renderizado de 1.5.7 que el usuario confirmó que funciona. No incluye PBR/MERS
ni material personalizado del cielo. El modelo anterior de silueta inventada fue
reemplazado; ya no se usa.

Huevo generador bicolor, traducciones `es_ES`, `es_MX` y `en_US`. Reutiliza eventos sonoros vanilla de abeja con tono reducido, sin archivos de audio externos.

Para regenerar los recursos gráficos originales:

```sh
python -m venv .venv
.venv/bin/pip install Pillow
.venv/bin/python tools/add_infected_bee.py
```

## Pruebas

Comprobaciones estáticas:

```sh
python -m unittest discover -s tests -v
```

### Lista de pruebas en Minecraft (pendiente de ejecución)

Usar la versión de Bedrock y Script API exigidas por los manifiestos existentes, con ambos packs activos. Activar el registro de contenido.

1. Invocar `/summon parasitos:infected_bee` y comprobar textura, alas visibles desde ambos lados, patas, ojos y ausencia de errores de contenido.
2. Obtener el huevo desde el inventario creativo; comprobar su nombre en español e inglés.
3. Pasar a supervivencia y comprobar persecución aérea, ataques repetidos y navegación alrededor de obstáculos. No debe atravesar bloques ni quedarse ascendiendo indefinidamente.
4. Invocar una abeja vanilla cerca de un parásito. Comprobar adquisición de objetivo, incubación y conversión única tras unos tres segundos; verificar también conversión si muere durante la incubación.
5. Comprobar que la abeja infectada contagia animales sin atacar a otros parásitos.
6. Comprobar botín y posible larva al morir; repetir con fuego y guadaña para verificar prevención de larvas.
7. Activar la Luna Roja con el comando existente y observar oleadas (la abeja tiene peso bajo, no aparición garantizada). Atención: ese comando ya modifica el tiempo absoluto del mundo.
8. Verificar apariciones naturales de noche en bosque/llanura, sonidos, descarga/recarga de chunks y multijugador.
9. Revisar el atlas con renderizado estándar y con el modo PBR compatible del dispositivo. Emisión, navegación, sonido y balance requieren validación dentro del juego.

No se ha ejecutado Minecraft desde este entorno; las pruebas estáticas no sustituyen estas comprobaciones.
