# SuperStreaming PWA Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Construir una PWA estática (Vanilla JS) que lee `config.json` y pinta una cuadrícula de botones que abren la app nativa de cada plataforma de streaming con fallback a la web, instalable y usable offline.

**Architecture:** App-shell estático servido por cualquier servidor web. `app.js` hace `fetch('config.json')`, aplica colores como CSS custom properties, pinta un grid de botones (tiles monograma) y gestiona el deeplink (`app_uri` con fallback temporizado a `web_url`). Un Service Worker cache-first precachea el app-shell para instalación y offline.

**Tech Stack:** HTML5, CSS3, JavaScript ES (Vanilla, sin build ni dependencias), Web App Manifest, Service Worker API. Verificación con un servidor estático local (`python -m http.server`) y DevTools/Lighthouse.

## Global Constraints

- Sin paso de build, sin frameworks, sin dependencias externas en runtime. Solo HTML/CSS/JS puro.
- Todo 100% local y estático. Prohibido: pagos, remesas, backend, autenticación, bases de datos externas.
- Sin peticiones a orígenes externos en tiempo de carga (los iconos son monogramas dibujados; nada de favicons remotos).
- Paleta obligatoria: fondo oscuro, primario naranja `#FF7F50`, secundario azul `#007BFF`.
- Colores primario/secundario se consumen desde `config.json` vía CSS custom properties (`--color-primary`, `--color-secondary`), no hardcodeados en el CSS salvo como fallback.
- Rutas relativas en todo (`start_url: "."`, registro de SW con scope relativo) para funcionar en subdirectorios.
- Nombre de caché versionado: `superstreaming-v1`.
- No es un repositorio git todavía. La Tarea 0 lo inicializa; todos los commits usan mensajes tipo Conventional Commits.

---

### Task 0: Inicializar repositorio y estructura base

**Files:**
- Create: `.gitignore`
- Create: `README.md`

**Interfaces:**
- Consumes: nada (primera tarea).
- Produces: repositorio git inicializado en la raíz del proyecto; carpeta de trabajo lista para el resto de tareas.

- [ ] **Step 1: Inicializar git**

Run:
```bash
git init
git branch -M main
```
Expected: `Initialized empty Git repository` y rama `main`.

- [ ] **Step 2: Crear `.gitignore`**

Create `.gitignore`:
```gitignore
# OS / editor
.DS_Store
Thumbs.db
*.swp
.vscode/

# Logs
*.log
```

- [ ] **Step 3: Crear `README.md`**

Create `README.md`:
```markdown
# SuperStreaming

PWA estática y minimalista: un panel personal con accesos directos a plataformas
de streaming. Al pulsar un botón intenta abrir la app nativa y, si no está
instalada, abre la versión web.

## Uso

Es 100% estático. Para desarrollo/prueba local:

```bash
python -m http.server 8000
```

Luego abre http://localhost:8000

## Configurar plataformas

Edita `config.json` (ver `platforms[]`). Sin build: guarda y recarga.

## Despliegue

Copia todos los archivos a cualquier servidor web que sirva por HTTPS
(requisito para instalar la PWA y registrar el Service Worker).
```

- [ ] **Step 4: Commit inicial**

```bash
git add .gitignore README.md docs
git commit -m "chore: init repo with README and spec/plan docs"
```
Expected: commit creado con los archivos base y la carpeta `docs/`.

---

### Task 1: Datos y app-shell mínimo (config.json + index.html + verificación de carga)

**Files:**
- Create: `config.json`
- Create: `index.html`
- Create: `styles.css` (esqueleto)
- Create: `app.js` (esqueleto de carga)

**Interfaces:**
- Consumes: nada de tareas previas.
- Produces:
  - `config.json` con forma `{ settings: {theme, primaryColor, secondaryColor}, platforms: [{id, name, color, icon, web_url, app_uri}] }`.
  - `index.html` con contenedores `#app-grid` (grid) y `#app-error` (mensaje de error).
  - `app.js` expone (a nivel de módulo, no global) las funciones que las tareas siguientes rellenarán: `loadConfig()`, `applySettings(settings)`, `renderGrid(platforms)`, `showError(message)`. En esta tarea solo `loadConfig()` y `showError()` tienen cuerpo real.

- [ ] **Step 1: Escribir el "test" manual de carga como archivo de verificación**

Create `verify/task1.md`:
```markdown
# Verificación Task 1
1. Ejecutar `python -m http.server 8000`.
2. Abrir http://localhost:8000
3. Consola SIN errores; `window.__superstreaming.config` contiene el JSON parseado.
4. Si se renombra temporalmente config.json, aparece el texto de error en #app-error.
```

- [ ] **Step 2: Crear `config.json` con las 4 plataformas semilla**

Create `config.json`:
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
    },
    {
      "id": "prime",
      "name": "Prime Video",
      "color": "#00A8E1",
      "icon": null,
      "web_url": "https://www.primevideo.com",
      "app_uri": "primevideo://"
    },
    {
      "id": "disney",
      "name": "Disney+",
      "color": "#113CCF",
      "icon": null,
      "web_url": "https://www.disneyplus.com",
      "app_uri": "disneyplus://"
    },
    {
      "id": "hbo",
      "name": "Max",
      "color": "#002BE7",
      "icon": null,
      "web_url": "https://www.max.com",
      "app_uri": "hbomax://"
    }
  ]
}
```

- [ ] **Step 3: Crear `index.html`**

Create `index.html`:
```html
<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="theme-color" content="#0d1117" />
  <title>SuperStreaming</title>
  <link rel="manifest" href="manifest.webmanifest" />
  <link rel="stylesheet" href="styles.css" />
</head>
<body>
  <header class="app-header">
    <h1 class="app-title">SuperStreaming</h1>
  </header>
  <main>
    <p id="app-error" class="app-error" hidden></p>
    <section id="app-grid" class="app-grid" aria-label="Plataformas"></section>
  </main>
  <script src="app.js"></script>
</body>
</html>
```

- [ ] **Step 4: Crear esqueleto de `styles.css`**

Create `styles.css`:
```css
:root {
  --color-primary: #FF7F50;
  --color-secondary: #007BFF;
  --color-bg: #0d1117;
  --color-surface: #161b22;
  --color-text: #e6edf3;
}

* { box-sizing: border-box; }

body {
  margin: 0;
  min-height: 100vh;
  background: var(--color-bg);
  color: var(--color-text);
  font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif;
}

.app-error {
  margin: 2rem;
  padding: 1rem;
  border: 1px solid var(--color-primary);
  border-radius: 8px;
  color: var(--color-primary);
}
```

- [ ] **Step 5: Crear `app.js` con carga y error, y hook de verificación**

Create `app.js`:
```javascript
'use strict';

const els = {
  grid: () => document.getElementById('app-grid'),
  error: () => document.getElementById('app-error'),
};

async function loadConfig() {
  const res = await fetch('config.json', { cache: 'no-cache' });
  if (!res.ok) throw new Error(`HTTP ${res.status} al cargar config.json`);
  return res.json();
}

function showError(message) {
  const el = els.error();
  el.textContent = message;
  el.hidden = false;
}

function applySettings(settings) {
  // Implementado en Task 2.
}

function renderGrid(platforms) {
  // Implementado en Task 2.
}

async function main() {
  try {
    const config = await loadConfig();
    window.__superstreaming = window.__superstreaming || {};
    window.__superstreaming.config = config; // hook de verificación (no sobrescribir)
    applySettings(config.settings);
    renderGrid(config.platforms);
  } catch (err) {
    console.error(err);
    showError('No se pudo cargar la configuración. Revisa config.json.');
  }
}

main();
```

- [ ] **Step 6: Ejecutar verificación**

Run:
```bash
python -m http.server 8000
```
Abrir http://localhost:8000 en el navegador. Expected: sin errores en consola; en consola `window.__superstreaming.config.platforms.length === 4`. Renombrar `config.json` temporalmente y recargar → aparece el mensaje de error en `#app-error`. Restaurar el nombre.

- [ ] **Step 7: Commit**

```bash
git add config.json index.html styles.css app.js verify/task1.md
git commit -m "feat: app-shell that loads config.json with error handling"
```

---

### Task 2: Renderizado del grid con tiles monograma y aplicación de colores

**Files:**
- Modify: `app.js` (rellenar `applySettings` y `renderGrid`, añadir `createTile`)
- Modify: `styles.css` (grid, botones, tiles)
- Create: `verify/task2.md`

**Interfaces:**
- Consumes: de Task 1, `loadConfig()`, `showError()`, `els`, y `main()` que ya llama a `applySettings(settings)` y `renderGrid(platforms)`.
- Produces:
  - `applySettings(settings)`: fija `--color-primary` y `--color-secondary` en `document.documentElement.style` desde `settings.primaryColor`/`settings.secondaryColor`.
  - `renderGrid(platforms)`: vacía `#app-grid` y añade un `<button class="platform-btn" data-id="...">` por plataforma; cada botón contiene un tile (imagen local si `icon`, si no monograma) y una etiqueta con `name`. Todavía SIN handler de clic (Task 3).
  - `createTile(platform)`: devuelve un `HTMLElement` del tile. Con `icon` truthy usa `<img src=icon>` con `onerror` que lo reemplaza por el monograma; si no, monograma con inicial de `name` sobre `platform.color || settings.secondaryColor`.
  - `monogramLetter(name)`: devuelve la primera letra en mayúscula de `name`.

- [ ] **Step 1: Escribir verificación**

Create `verify/task2.md`:
```markdown
# Verificación Task 2
1. `python -m http.server 8000`; abrir la app.
2. Se ven 4 tiles: N (rojo), P (azul), D (azul), M (azul), cada uno con su etiqueta.
3. `getComputedStyle(document.documentElement).getPropertyValue('--color-primary')` === '#FF7F50'.
4. Poner en un item `"icon": "icons/does-not-exist.png"` → ese tile cae a monograma sin romper.
```

- [ ] **Step 2: Implementar helpers y render en `app.js`**

Modify `app.js` — reemplazar los cuerpos vacíos de `applySettings` y `renderGrid` y añadir helpers:
```javascript
function applySettings(settings) {
  const root = document.documentElement.style;
  if (settings.primaryColor) root.setProperty('--color-primary', settings.primaryColor);
  if (settings.secondaryColor) root.setProperty('--color-secondary', settings.secondaryColor);
}

function monogramLetter(name) {
  return (name || '?').trim().charAt(0).toUpperCase();
}

function createMonogram(platform) {
  const span = document.createElement('span');
  span.className = 'platform-tile platform-monogram';
  span.textContent = monogramLetter(platform.name);
  span.style.background = platform.color || getComputedStyle(document.documentElement)
    .getPropertyValue('--color-secondary').trim();
  return span;
}

function createTile(platform) {
  if (platform.icon) {
    const img = document.createElement('img');
    img.className = 'platform-tile';
    img.src = platform.icon;
    img.alt = '';
    img.addEventListener('error', () => img.replaceWith(createMonogram(platform)));
    return img;
  }
  return createMonogram(platform);
}

function renderGrid(platforms) {
  const grid = els.grid();
  grid.textContent = '';
  platforms.forEach((platform) => {
    if (!platform.web_url || !platform.app_uri) {
      console.warn(`Plataforma omitida (falta web_url/app_uri): ${platform.id}`);
      return;
    }
    const btn = document.createElement('button');
    btn.className = 'platform-btn';
    btn.dataset.id = platform.id;
    btn.type = 'button';

    const label = document.createElement('span');
    label.className = 'platform-name';
    label.textContent = platform.name;

    btn.appendChild(createTile(platform));
    btn.appendChild(label);
    grid.appendChild(btn);
  });
}
```

- [ ] **Step 3: Estilos del grid y tiles en `styles.css`**

Modify `styles.css` — añadir al final:
```css
.app-header { padding: 1.5rem; text-align: center; }
.app-title { margin: 0; font-size: 1.5rem; letter-spacing: 0.02em; }
.app-title { color: var(--color-primary); }

.app-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
  gap: 1rem;
  padding: 1.5rem;
  max-width: 900px;
  margin: 0 auto;
}

.platform-btn {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.75rem;
  padding: 1.25rem 0.75rem;
  background: var(--color-surface);
  color: var(--color-text);
  border: 1px solid transparent;
  border-radius: 12px;
  cursor: pointer;
  transition: border-color 120ms ease, transform 120ms ease;
}
.platform-btn:hover { border-color: var(--color-secondary); transform: translateY(-2px); }
.platform-btn:focus-visible { outline: 2px solid var(--color-primary); outline-offset: 2px; }

.platform-tile {
  width: 64px;
  height: 64px;
  border-radius: 14px;
  object-fit: cover;
}
.platform-monogram {
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.75rem;
  font-weight: 700;
  color: #fff;
}
.platform-name { font-size: 0.95rem; }
```

- [ ] **Step 4: Ejecutar verificación**

Run `python -m http.server 8000`, abrir la app. Expected: 4 tiles con monograma y color correctos; `--color-primary` === `#FF7F50`; un `icon` inexistente cae a monograma sin errores en consola (solo se registra el `error` del `<img>`).

- [ ] **Step 5: Commit**

```bash
git add app.js styles.css verify/task2.md
git commit -m "feat: render platform grid with monogram tiles and themed colors"
```

---

### Task 3: Lógica de deeplink (app_uri con fallback temporizado a web_url)

**Files:**
- Modify: `app.js` (añadir `openPlatform`, conectar el handler de clic en `renderGrid`)
- Create: `verify/task3.md`

**Interfaces:**
- Consumes: de Task 2, los `<button class="platform-btn">` creados en `renderGrid` y el objeto `platform`.
- Produces:
  - `openPlatform(platform, opts)`: intenta abrir `platform.app_uri`; programa un `setTimeout(FALLBACK_MS)` que, si `document.visibilityState === 'visible'`, abre `platform.web_url` en `window.open(url, '_blank', 'noopener')` (o `location.href` si `_blank` es bloqueado). Si la pestaña pierde visibilidad (`visibilitychange`) o foco (`blur`) antes del timeout, se cancela el fallback. `opts.webOnly === true` salta el intento de app y abre directamente la web (estrategia B, para degradar).
  - Constante `FALLBACK_MS = 800`.
  - En `renderGrid`, cada botón registra `addEventListener('click', () => openPlatform(platform))`.

- [ ] **Step 1: Escribir verificación**

Create `verify/task3.md`:
```markdown
# Verificación Task 3
1. `python -m http.server 8000`; abrir la app.
2. Pulsar "Netflix": si la app de Store está instalada, se abre; si no, a los ~0.8 s
   se abre https://www.netflix.com/browse en pestaña nueva.
3. En un dispositivo/entorno sin la app: SIEMPRE cae a la web.
4. Llamar en consola `window.__superstreaming.openPlatform(window.__superstreaming.config.platforms[0], {webOnly:true})`
   abre directamente la web sin esperar.
```

- [ ] **Step 2: Implementar `openPlatform` en `app.js`**

Modify `app.js` — añadir antes de `renderGrid`:
```javascript
const FALLBACK_MS = 800;

function openWeb(url) {
  const win = window.open(url, '_blank', 'noopener');
  if (!win) window.location.href = url; // popup bloqueado → navegar
}

function openPlatform(platform, opts = {}) {
  if (opts.webOnly) {
    openWeb(platform.web_url);
    return;
  }

  let fellBack = false;
  const cancel = () => { fellBack = true; cleanup(); };
  function cleanup() {
    document.removeEventListener('visibilitychange', onHidden);
    window.removeEventListener('blur', cancel);
  }
  function onHidden() {
    if (document.visibilityState === 'hidden') cancel();
  }

  document.addEventListener('visibilitychange', onHidden);
  window.addEventListener('blur', cancel);

  // Intento de abrir la app nativa.
  window.location.href = platform.app_uri;

  setTimeout(() => {
    cleanup();
    if (!fellBack && document.visibilityState === 'visible') {
      openWeb(platform.web_url);
    }
  }, FALLBACK_MS);
}

// Exponer para verificación/degradación manual.
window.__superstreaming = window.__superstreaming || {};
window.__superstreaming.openPlatform = openPlatform;
```

- [ ] **Step 3: Conectar el handler en `renderGrid`**

Modify `app.js` — dentro de `renderGrid`, tras crear `btn` y antes de `grid.appendChild(btn)`, añadir:
```javascript
    btn.addEventListener('click', () => openPlatform(platform));
```

- [ ] **Step 4: Ejecutar verificación**

Run `python -m http.server 8000`, abrir la app y seguir `verify/task3.md`. Expected: en un entorno sin las apps de Store instaladas, cada clic abre la web tras ~0.8 s; `webOnly:true` abre inmediatamente. Sin errores en consola.

- [ ] **Step 5: Commit**

```bash
git add app.js verify/task3.md
git commit -m "feat: deeplink open with app_uri attempt and timed web fallback"
```

---

### Task 4: PWA — manifest, iconos e instalabilidad

**Files:**
- Create: `manifest.webmanifest`
- Create: `icons/icon-192.png`
- Create: `icons/icon-512.png`
- Create: `verify/task4.md`

**Interfaces:**
- Consumes: `index.html` de Task 1 (ya enlaza `manifest.webmanifest`).
- Produces: manifest válido e iconos referenciados; la app pasa a ser instalable (junto con el SW de Task 5).

- [ ] **Step 1: Escribir verificación**

Create `verify/task4.md`:
```markdown
# Verificación Task 4
1. `python -m http.server 8000`; abrir la app en Chrome/Edge.
2. DevTools → Application → Manifest: sin errores; nombre "SuperStreaming",
   display "standalone", 2 iconos listados y cargando.
```

- [ ] **Step 2: Crear `manifest.webmanifest`**

Create `manifest.webmanifest`:
```json
{
  "name": "SuperStreaming",
  "short_name": "SuperStreaming",
  "description": "Panel de accesos directos a plataformas de streaming.",
  "start_url": ".",
  "scope": ".",
  "display": "standalone",
  "orientation": "portrait",
  "background_color": "#0d1117",
  "theme_color": "#0d1117",
  "icons": [
    { "src": "icons/icon-192.png", "sizes": "192x192", "type": "image/png", "purpose": "any maskable" },
    { "src": "icons/icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "any maskable" }
  ]
}
```

- [ ] **Step 3: Generar los iconos PNG (192 y 512) con un script local**

Generar dos PNG cuadrados con fondo `#0d1117` y una "S" naranja centrada. Usar el siguiente script Node sin dependencias (escribe PNG mínimos vía canvas del navegador NO; en su lugar genera con un data-uri). Si Node/canvas no está disponible, alternativa manual: crear los PNG con cualquier editor a 192×192 y 512×512.

Preferido — con ImageMagick si está instalado:
```bash
mkdir -p icons
magick -size 192x192 xc:'#0d1117' -gravity center -fill '#FF7F50' -pointsize 130 -annotate 0 'S' icons/icon-192.png
magick -size 512x512 xc:'#0d1117' -gravity center -fill '#FF7F50' -pointsize 350 -annotate 0 'S' icons/icon-512.png
```
Expected: `icons/icon-192.png` y `icons/icon-512.png` creados. Verificar dimensiones abriendo los archivos.

(Si no hay ImageMagick, el ejecutor debe generar dos PNG cuadrados válidos de esas dimensiones por otro medio antes de continuar; no dejar placeholders.)

- [ ] **Step 4: Ejecutar verificación**

Run `python -m http.server 8000`. En DevTools → Application → Manifest: sin advertencias de iconos; ambos iconos cargan. Expected: manifest válido.

- [ ] **Step 5: Commit**

```bash
git add manifest.webmanifest icons/ verify/task4.md
git commit -m "feat: add web app manifest and PWA icons"
```

---

### Task 5: Service Worker cache-first (offline + instalable)

**Files:**
- Create: `sw.js`
- Modify: `app.js` (registrar el Service Worker)
- Create: `verify/task5.md`

**Interfaces:**
- Consumes: todo el app-shell de Tasks 1–4 (`index.html`, `styles.css`, `app.js`, `config.json`, `manifest.webmanifest`, iconos).
- Produces:
  - `sw.js`: caché `superstreaming-v1`; `install` precachea el app-shell + `skipWaiting()`; `activate` borra cachés con otro nombre + `clients.claim()`; `fetch` responde cache-first con fallback a red.
  - En `app.js`, registro del SW tras `window.load` con guarda `'serviceWorker' in navigator` y scope relativo (`register('sw.js')`).

- [ ] **Step 1: Escribir verificación**

Create `verify/task5.md`:
```markdown
# Verificación Task 5
1. `python -m http.server 8000`; abrir la app; en DevTools → Application →
   Service Workers: SW "activated and running".
2. Recargar; en Network todo se sirve "(ServiceWorker)".
3. DevTools → Network → Offline; recargar: la app sigue cargando y pintando el grid.
4. Lighthouse (categoría PWA / "Installable"): sin errores bloqueantes de instalación.
```

- [ ] **Step 2: Crear `sw.js`**

Create `sw.js`:
```javascript
'use strict';

const CACHE = 'superstreaming-v1';
const APP_SHELL = [
  '.',
  'index.html',
  'styles.css',
  'app.js',
  'config.json',
  'manifest.webmanifest',
  'icons/icon-192.png',
  'icons/icon-512.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(APP_SHELL)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  event.respondWith(
    caches.match(request).then((cached) => cached || fetch(request))
  );
});
```

- [ ] **Step 3: Registrar el SW en `app.js`**

Modify `app.js` — añadir al final del archivo:
```javascript
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').catch((err) => {
      console.warn('Registro de Service Worker fallido:', err);
    });
  });
}
```

- [ ] **Step 4: Ejecutar verificación**

Run `python -m http.server 8000`, abrir la app y seguir `verify/task5.md`. Expected: SW activo; recarga desde SW; funciona offline; Lighthouse marca la app como instalable.

- [ ] **Step 5: Commit**

```bash
git add sw.js app.js verify/task5.md
git commit -m "feat: cache-first service worker for offline and installability"
```

---

### Task 6: Verificación integral y notas de despliegue

**Files:**
- Modify: `README.md` (sección de despliegue/HTTPS y actualización de caché)
- Create: `verify/final.md`

**Interfaces:**
- Consumes: la app completa de Tasks 1–5.
- Produces: checklist de aceptación final ejecutado y documentado; notas de despliegue.

- [ ] **Step 1: Crear checklist final**

Create `verify/final.md`:
```markdown
# Verificación final (criterios de aceptación del spec)
- [ ] La app carga sin errores de consola con `python -m http.server`.
- [ ] El grid pinta las 4 plataformas con sus colores de marca.
- [ ] Un clic intenta app_uri y, sin app, abre web_url (~0.8 s).
- [ ] DevTools/Lighthouse reconoce la app como instalable.
- [ ] La app carga offline en la segunda visita.
- [ ] `--color-primary` = #FF7F50 y `--color-secondary` = #007BFF vienen de config.json.
```

- [ ] **Step 2: Ejecutar el checklist completo**

Run `python -m http.server 8000` y recorrer cada punto de `verify/final.md`, marcándolos. Expected: todos los ítems pasan. Si alguno falla, aplicar la corrección mínima en el archivo implicado y volver a verificar.

- [ ] **Step 3: Añadir notas de despliegue al README**

Modify `README.md` — añadir sección al final:
```markdown
## Actualizar la app (caché)

El Service Worker sirve desde caché (`superstreaming-v1`). Tras cambiar archivos,
sube la versión del nombre de caché en `sw.js` (p. ej. `superstreaming-v2`) para
forzar la actualización en los clientes.

## Requisito HTTPS

La instalación de la PWA y el registro del Service Worker requieren HTTPS
(excepto en `localhost`). Sirve el sitio por HTTPS en producción.
```

- [ ] **Step 4: Commit**

```bash
git add README.md verify/final.md
git commit -m "docs: final acceptance checklist and deployment notes"
```

---

## Self-Review (completado por el autor del plan)

**Cobertura del spec:**
- Estructura de directorios → Tasks 0–5 crean exactamente los archivos del spec §3.
- `config.json` como base local → Task 1.
- Lógica que lee JSON y pinta el grid → Tasks 1–2.
- Botón: intento de URI nativo con fallback web → Task 3 (`openPlatform`, estrategia A; `webOnly` para degradar a B).
- Tiles monograma / iconos offline → Task 2 (`createTile`/`createMonogram`).
- manifest + Service Worker instalable/offline → Tasks 4–5.
- Manejo de errores (JSON inválido, icono roto, plataforma incompleta) → Tasks 1–2.
- Colores desde config vía CSS custom properties → Task 2 (`applySettings`).
- Verificación (servidor estático, Lighthouse, offline) → Tasks 1–6.

**Placeholder scan:** Sin "TBD/TODO" pendientes. La única rama condicional (generación de iconos sin ImageMagick) especifica explícitamente que no se deben dejar placeholders y da criterio de aceptación (dimensiones correctas).

**Consistencia de tipos/nombres:** `loadConfig`, `showError`, `applySettings`, `renderGrid`, `createTile`, `createMonogram`, `monogramLetter`, `openPlatform`, `openWeb`, `FALLBACK_MS`, caché `superstreaming-v1` — nombres usados de forma idéntica en las tareas que los definen y consumen. `window.__superstreaming` se crea en Task 1 y se extiende (no se sobrescribe) en Task 3.
