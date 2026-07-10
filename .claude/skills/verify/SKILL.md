---
name: verify
description: Cómo arrancar y verificar StreamTeks/SuperStreaming end-to-end (servidor local + Edge headless con puppeteer-core)
---

# Verificar StreamTeks (SuperStreaming)

App 100% estática (sin build, sin deps). La UI vive en `index.html` + `app.js` +
`styles.css`; la configuración de fábrica en `config.json`; el estado del
usuario en `localStorage` con claves `streamteks.*` (`platforms`, `favorites`,
`usage`, `sort`).

## Arrancar

```powershell
pwsh -NoProfile -File superstreaming-launcher.ps1 -ServeOnly -Port 8899
```

- Correr en segundo plano; sirve en `http://localhost:8899/`.
- **Gotcha:** mutex de instancia única (`Local\SuperStreamingLauncher`). Si la
  app del usuario ya está abierta, el launcher sale a los 2 s. Alternativa sin
  mutex: cualquier servidor estático en la carpeta del repo.

## Conducir con Edge headless

`npm i puppeteer-core` (en un dir temporal) y lanzar con
`executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'`,
`headless: 'new'`.

- **Splash:** tapa la UI ~3,2 s en la primera carga de cada sesión. Saltarlo con
  `page.evaluateOnNewDocument(() => sessionStorage.setItem('ss-splash-shown','1'))`.
- **No cliquear** los botones de plataforma: navegan fuera (misma ventana).
- Selectores útiles: `.platform-card`, `img.platform-tile` (icono),
  `.platform-monogram` (fallback), `.fav-btn`, `#edit-btn`, `#editor-save`,
  `#editor-add`, filas del editor `.editor-row [data-field="name"|"url"|"color"]`.
- Estado simulado: escribir `localStorage['streamteks.platforms']` y `reload()`.

## Barra lateral (extensión `extension/`)

Para probarla, lanzar puppeteer con
`args: ['--disable-extensions-except=<repo>\\extension', '--load-extension=<repo>\\extension']`
(funciona en `headless: 'new'`). Flujo: abrir el menú, marcar favoritos,
esperar >2 s (el `sync.js` sondea cada 2 s y escribe en `chrome.storage.local`),
navegar a una página externa (p. ej. example.com) y buscar
`#streamteks-sidebar-host` (shadow DOM: botones = volver + favoritos).
En localhost no debe inyectarse.

## Flujos que vale la pena cubrir

1. Carga limpia → 11 tarjetas con `img.platform-tile` cargado (`naturalWidth>0`).
2. Editor: `#edit-btn` → `#editor-save` → `streamteks.platforms` debe conservar
   `icon`, `id` y `app_uri` (bug histórico: el editor los descartaba).
3. Lista guardada sin `icon` → `getPlatforms()` la sana desde `config.json`.
4. URLs del editor: "dazn.com" → `https://dazn.com`; `javascript:` se rechaza.
5. Tras cambiar archivos: subir `CACHE` en `sw.js` (stale-while-revalidate).
