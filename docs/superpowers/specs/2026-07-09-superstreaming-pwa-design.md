# SuperStreaming — Diseño de la PWA

**Fecha:** 2026-07-09
**Estado:** Aprobado (pendiente de revisión del spec por el usuario)

## 1. Objetivo

Panel de control personal, minimalista y estático (PWA) que centraliza accesos
directos a plataformas de streaming. Al pulsar cada botón se intenta abrir la app
nativa de la plataforma y, si no está disponible, se abre su versión web.

No hay backend, ni pagos, ni remesas, ni bases de datos externas. Todo es 100%
local y estático: se despliega copiando archivos a cualquier servidor web.

## 2. Decisiones de diseño

| Aspecto | Decisión | Motivo |
|---|---|---|
| Stack | HTML5 + CSS3 + JavaScript puro (Vanilla), sin build | Máxima ligereza, cero dependencias, despliegue por copia de archivos |
| Datos | `config.json` leído con `fetch`, editado a mano | 100% estático; sin persistencia en navegador |
| Dispositivo objetivo | Escritorio (Windows 11) | Determina la estrategia de deeplink |
| Deeplinks | Intento de `app_uri` con fallback temporizado a `web_url` | En Windows, apps de Microsoft Store registran esquemas URI; si no hay app, cae a la web |
| Iconos | Tiles monograma (inicial + color de marca) | Sin imágenes externas → funciona offline; minimalista |
| PWA | `manifest.webmanifest` + Service Worker cache-first | Instalable y utilizable sin conexión |
| Errores | Mensaje visible en pantalla si el JSON falla; fallback de icono a monograma | Evita páginas en blanco y roturas silenciosas |
| Paleta | Fondo oscuro, azul (`#007BFF`) y naranja (`#FF7F50`) | Requisito corporativo del brief |

## 3. Estructura del proyecto

```
SuperStreaming/
├── index.html            # Estructura mínima + enlaces a manifest/CSS/JS
├── styles.css            # Tema oscuro, paleta azul/naranja, grid responsive
├── app.js                # Carga config.json, pinta el grid, gestiona clics/deeplinks
├── config.json           # "Base de datos" local (editada a mano)
├── manifest.webmanifest  # Metadatos PWA (nombre, colores, iconos, display)
├── sw.js                 # Service Worker: precache del app-shell (cache-first)
└── icons/
    ├── icon-192.png      # Icono de la PWA (obligatorio para instalar)
    └── icon-512.png      # Icono de la PWA (maskable / alta resolución)
```

## 4. Modelo de datos (`config.json`)

```json
{
  "settings": {
    "theme": "dark",
    "primaryColor": "#FF7F50",
    "secondaryColor": "#007BFF"
  },
  "platforms": [
    {
      "id": "netflix",
      "name": "Netflix",
      "color": "#E50914",
      "icon": null,
      "web_url": "https://www.netflix.com/browse",
      "app_uri": "netflix://"
    }
  ]
}
```

Campos por plataforma:

- `id` (string, requerido): identificador único, usado como `key` interna.
- `name` (string, requerido): texto mostrado y fuente de la inicial del monograma.
- `color` (string, opcional): color de fondo del tile monograma. Si falta, se usa
  `settings.secondaryColor`.
- `icon` (string | null, opcional): ruta a un icono **local** si en el futuro se
  quiere una imagen en vez del monograma. `null` = usar monograma.
- `web_url` (string, requerido): URL web de fallback.
- `app_uri` (string, requerido): esquema URI nativo a intentar primero.

Plataformas semilla: Netflix, Prime Video, Disney+, Max (según el brief original),
cada una con su `color` de marca.

## 5. Flujo de la aplicación (`app.js`)

1. `fetch('config.json')` → parseo. Si falla la red o el parseo, renderizar un
   mensaje de error visible y detener.
2. Aplicar `settings`: inyectar `primaryColor`/`secondaryColor` como CSS custom
   properties en `:root` (`--color-primary`, `--color-secondary`).
3. Recorrer `platforms` y, por cada una, crear un botón con:
   - Tile: si `icon` es truthy, `<img>` local con `onerror` → monograma; si no,
     monograma (inicial de `name` sobre `color`).
   - Etiqueta: `name`.
   - Handler de clic → estrategia de deeplink.

### Estrategia de deeplink (A)

```
onClick(platform):
  registrar el momento actual
  intentar abrir app_uri (asignando window.location o un iframe oculto)
  programar un timeout de ~800 ms:
    si document.visibilityState sigue === 'visible' (no perdimos foco):
      abrir web_url  (la app no estaba instalada)
  si la pestaña pierde visibilidad/foco antes del timeout:
    cancelar el fallback (la app se abrió)
```

Notas de implementación:

- La detección se apoya en `document.visibilityState` y en el evento `blur`/
  `visibilitychange`. Es heurística, no determinista; es el estándar de facto.
- Degradar a "solo web" (estrategia B) debe ser trivial: un flag o rama única.
- Evitar diálogos molestos del SO: usar un iframe/`location` con manejo de errores
  donde el navegador lo permita.

## 6. PWA

### `manifest.webmanifest`

- `name` / `short_name`: "SuperStreaming".
- `start_url`: `.` (relativo, para funcionar en subdirectorios).
- `display`: `standalone`.
- `background_color` / `theme_color`: acordes al tema oscuro.
- `icons`: `icon-192.png`, `icon-512.png` (incluir `purpose: "any maskable"`).

### `sw.js` (Service Worker)

- `install`: precache del app-shell: `index.html`, `styles.css`, `app.js`,
  `config.json`, iconos de la PWA. `skipWaiting()`.
- `activate`: limpiar cachés antiguas por nombre/versión; `clients.claim()`.
- `fetch`: estrategia **cache-first** con fallback a red para el app-shell.
- Versionado del nombre de caché (p. ej. `superstreaming-v1`) para invalidar al
  actualizar.
- Registro del SW desde `app.js` tras `window.load`, con guarda de compatibilidad
  (`if ('serviceWorker' in navigator)`).

## 7. Estilos (`styles.css`)

- Tema oscuro por defecto; colores primario/secundario vía CSS custom properties
  alimentadas desde `config.json`.
- Cuadrícula responsive con CSS Grid (`repeat(auto-fill, minmax(...))`).
- Botones grandes, táctiles, con foco visible (accesibilidad de teclado).
- Sin librerías CSS; todo en un único archivo.

## 8. Manejo de errores

- `config.json` no carga o es JSON inválido → mensaje claro en pantalla, no página
  en blanco.
- Icono local que no carga (`<img onerror>`) → fallback a tile monograma.
- Plataforma sin `web_url` o `app_uri` → se omite y se registra aviso en consola.

## 9. Verificación (criterios de aceptación)

- Levantar un servidor estático local (p. ej. `python -m http.server`) y cargar la
  app sin errores en consola.
- El grid se pinta con las 4 plataformas semilla y sus colores de marca.
- Un clic dispara el intento de `app_uri` y, si no hay app, abre `web_url`.
- DevTools/Lighthouse reconoce la app como **instalable** (manifest válido + SW
  registrado + servida por HTTP).
- La app carga desde caché tras una segunda visita sin conexión.

## 10. Fuera de alcance (YAGNI)

- Editor de plataformas dentro de la app / persistencia en `localStorage`.
- Pagos, remesas, autenticación, backend o bases de datos externas.
- Iconos con logos de marca reales (se usan monogramas; queda como extensión futura
  vía el campo `icon` local).
- Detección de dispositivo móvil (el objetivo es escritorio; la estrategia A
  funciona igualmente si se abre en móvil).
