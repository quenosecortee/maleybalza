# SFL: ¡QUE NO NOS ALCANCE LUZU!

Endless runner 3D de tres carriles hecho con Three.js (incluido en `js/three.min.js`), con nombre de jugador y **ranking mundial**.

## Publicar en Netlify (con ranking mundial)
El ranking usa una función de Netlify (`netlify/functions/scores.mjs`) que guarda los puntajes en Netlify Blobs (viene incluido en tu sitio, sin cuentas extra).
Como hay una función con una dependencia, **no alcanza con arrastrar la carpeta**: subilo con una de estas dos formas.

### Opción A: GitHub (la más cómoda)
1. Subí esta carpeta a un repositorio de GitHub.
2. En Netlify: *Add new site → Import an existing project* y elegí el repositorio. No hace falta configurar nada: `netlify.toml` ya indica todo.
3. Cada vez que subas cambios, Netlify actualiza el sitio.

### Opción B: línea de comandos
1. Instalá Node.js (https://nodejs.org).
2. En esta carpeta: `npm install`
3. `npm install -g netlify-cli` y después `netlify login`
4. `netlify deploy --prod` (la primera vez te deja crear el sitio; cuando pregunte la carpeta a publicar, escribí `.`).

Si el ranking no carga, abrí la pestaña *Functions* del sitio en Netlify y revisá que aparezca `scores`.

## Ranking: cómo funciona
- El nombre es opcional: al entrar por primera vez se puede poner uno o jugar sin nombre (aparece como "Anónimo"). Se puede cambiar desde el menú.
- Al terminar cada partida se envía el puntaje. Hay dos rankings: **Mejor partida** y **Total acumulado** (suma de todas las partidas del jugador).
- Se muestra el top 10 de cada uno y tu posición. Se guardan hasta 2000 jugadores.
- Sin conexión al servidor (por ejemplo abriendo `index.html` desde el disco) el juego funciona igual, pero el ranking dice "no disponible".
- Es un ranking simple: el servidor descarta puntajes imposibles para el tiempo jugado, pero no es a prueba de tramposos decididos.

## Controles
- **Celular:** deslizá el dedo: cada deslizamiento mueve un solo carril (para ir de punta a punta, dos deslizamientos). Arriba = saltar, abajo = agacharse. Botones táctiles opcionales (botón ✛ de arriba). Tocá el círculo central para la habilidad.
- **Computadora:** flechas o A/D/W/S, Espacio = saltar, Shift/E = habilidad, P/Esc = pausa.

## Estructura
- `js/util.js` utilidades, geometrías por lotes, partículas
- `js/audio.js` música y efectos sintetizados con WebAudio
- `js/chars.js` personajes 3D (Male, Balza y la tele de Luzu TV)
- `js/world.js` escenarios, obstáculos, coleccionables, generador de filas siempre esquivables
- `js/net.js` nombre del jugador y comunicación con el ranking
- `js/game.js` menú, partida, controles, HUD, captura y fin de partida
- `netlify/functions/scores.mjs` y `netlify/lib/board.mjs` servidor del ranking

## Reemplazar los personajes por modelos propios
Los personajes están en `js/chars.js` como "rigs" con la misma estructura (`root > model > hips > torso > head / armL / armR`, `hips > legL / legR`) y un método `update(dt, estado)`. Para usar modelos .glb propios, escribí una función que devuelva un objeto con esas mismas propiedades y registrala en `SFL.Chars.builders` (`male`, `balza`, `luzu`).
