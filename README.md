# SuperStreaming (nombre visible: StreamTeks)

PWA estática y minimalista: un panel personal con accesos directos a plataformas
de streaming. Al pulsar un botón se abre la web de la plataforma **en la misma
ventana**; el botón Atrás del navegador te devuelve al menú. Incluye buscador
(tecla `/`), favoritos, orden por más usados y un editor integrado (**✎ Editar**)
para añadir o cambiar plataformas sin tocar archivos.

## Abrir como app de escritorio (Windows)

Doble clic en **`SuperStreaming.cmd`**. Abre la app en una ventana sin barras
(modo aplicación de Edge/Chrome), como si fuera un programa de escritorio. Al
cerrar esa ventana, el servidor local se detiene solo.

- **Cero dependencias e instalaciones:** usa PowerShell (ya viene en Windows)
  para servir la app en `http://localhost:8788`. No necesita Python ni Node.
- **Se necesita un servidor local** (no vale abrir `index.html` con doble clic):
  el Service Worker exige `localhost` y el navegador bloquea `fetch` desde
  `file://`.
- **Acceso directo con icono:** ejecuta **`Crear acceso directo.cmd`** una vez
  para poner un icono de SuperStreaming en el Escritorio.

Opciones del lanzador (opcional):

```bat
SuperStreaming.cmd                 :: puerto 8788 y abre la ventana de app
SuperStreaming.cmd -Port 9000      :: usa otro puerto
SuperStreaming.cmd -ServeOnly      :: solo sirve, sin abrir navegador
```

## Instalar como app (menú Inicio, como una del store)

Para tenerla como una app instalada de verdad —icono propio, entrada en el menú
Inicio, ventana propia y que **se abra sin arrancar nada a mano**:

1. La **primera vez**, ábrela con `SuperStreaming.cmd`. Esto deja que el Service
   Worker guarde la app en caché.
2. Con la app abierta, en el menú de Edge/Chrome elige **Aplicaciones → Instalar
   SuperStreaming** (o el icono de instalar en la barra de direcciones).
3. A partir de ahí, lánzala desde el **menú Inicio** como cualquier app. Se abre
   **desde la caché aunque no haya servidor corriendo**; solo necesitas volver a
   usar `SuperStreaming.cmd` si editas `config.json` y quieres refrescar (ver
   *Actualizar la app*).

Al ser una PWA instalada tiene icono propio, entrada en el menú Inicio y
accesos directos (clic derecho en el icono) a Netflix, Prime Video, Disney+ y
HBO Max.

## Barra lateral en las plataformas

Al abrir una plataforma desde `SuperStreaming.cmd`, aparece una barra vertical
junto al borde derecho de la página con: **⬅ volver al menú** y, debajo, tus
**favoritos** (cada uno con su icono) para saltar de una plataforma a otra sin
pasar por el menú. La plataforma actual se marca con un borde naranja. Los
saltos cuentan para el orden «Más usados». La barra se atenúa sola al poco
tiempo para no molestar sobre el vídeo (vuelve al pasar el ratón) y se puede
**plegar** con su último botón (el estado se recuerda).

La dibuja una mini-extensión (`extension/`) que el lanzador carga
automáticamente en el perfil dedicado — no hay que instalar nada. Solo enseña
lo que ya está marcado como favorito en el menú, y se actualiza sola al
marcar/desmarcar. Si usas la PWA instalada (perfil normal de Edge) y también
la quieres ahí: `edge://extensions` → activar «Modo de desarrollador» →
«Cargar desempaquetada» → carpeta `extension/`.

## En Smart TV (Android TV, Samsung, LG)

La app está publicada en **https://axeldoqui.github.io/streamteks/** — puedes
abrirla directamente en el navegador de cualquier tele y guardarla como
marcador, o instalarla como app con los envoltorios de la carpeta
[`tv/`](tv/README.md) (se actualizan solos porque cargan la versión publicada).

## Uso (servidor manual)

También es 100% estático y se puede servir con cualquier servidor:

```bash
python -m http.server 8000
```

Luego abre http://localhost:8000

## Configurar plataformas

Lo más cómodo: botón **✎ Editar** dentro de la app (los cambios se guardan en
`localStorage`; **↺ Restablecer** vuelve a los valores de fábrica). También
puedes editar `config.json` (ver `platforms[]`) para cambiar los valores de
fábrica. Sin build: guarda y recarga.

Los iconos de las plataformas viven en `icons/platforms/*.png`; cada entrada de
`config.json` los referencia con su campo `icon`. Si una plataforma no tiene
icono (o el archivo falta), se muestra un monograma con su color.

## Despliegue

Copia todos los archivos a cualquier servidor web que sirva por HTTPS
(requisito para instalar la PWA y registrar el Service Worker).

## Actualizar la app (caché)

El Service Worker usa *stale-while-revalidate*: responde al instante desde la
caché y descarga la versión nueva en segundo plano, así los cambios se aplican
en la **siguiente** carga con conexión. Para forzar una actualización inmediata
en clientes instalados, sube la versión del nombre de caché en `sw.js` (la
constante `CACHE`, p. ej. `superstreaming-v9` → `superstreaming-v10`).

## Requisito HTTPS

La instalación de la PWA y el registro del Service Worker requieren HTTPS
(excepto en `localhost`). Sirve el sitio por HTTPS en producción.
