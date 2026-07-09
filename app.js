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
  const root = document.documentElement.style;
  if (settings.primaryColor) root.setProperty('--color-primary', settings.primaryColor);
  if (settings.secondaryColor) root.setProperty('--color-secondary', settings.secondaryColor);
}

function monogramLetter(name) {
  return (name || '?').trim().charAt(0).toUpperCase();
}

// config.json is the trusted local data source; values are injected as-is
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

// Abre la plataforma (version web) en la MISMA ventana. A proposito NO se lanza
// la app nativa: una app nativa (p. ej. la de Netflix del Store) se abre como un
// programa aparte y no tiene forma de "volver" a StreamTeks. Abriendo la web en
// la misma ventana, el boton Atras del navegador siempre regresa al menu (y como
// PWA instalada, al salir del scope aparece una barra con "atras").
function openWeb(url) {
  window.location.href = url;
}

function openPlatform(platform) {
  openWeb(platform.web_url);
}

// Vuelve al menu: oculta el aviso, sube arriba y re-pinta la parrilla desde la
// config ya cargada (o recarga si aun no habia config).
function goHome() {
  window.scrollTo(0, 0);
  const cfg = window.__superstreaming && window.__superstreaming.config;
  if (cfg && cfg.platforms) {
    renderGrid(cfg.platforms);
  } else {
    window.location.href = '.';
  }
}

// Exponer para verificación/degradación manual.
window.__superstreaming = window.__superstreaming || {};
window.__superstreaming.openPlatform = openPlatform;
window.__superstreaming.goHome = goHome;

function renderGrid(platforms) {
  const grid = els.grid();
  grid.textContent = '';
  platforms.forEach((platform) => {
    if (!platform.web_url) {
      console.warn(`Plataforma omitida (falta web_url): ${platform.id}`);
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
    btn.addEventListener('click', () => openPlatform(platform));
    grid.appendChild(btn);
  });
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

// Splash de inicio: se muestra solo la primera vez por sesion; saltable con
// clic o tecla. La parrilla se pinta detras mientras tanto.
function initSplash() {
  const splash = document.getElementById('splash-screen');
  if (!splash) return;
  if (document.documentElement.classList.contains('no-splash')) {
    splash.remove(); // ya se mostro en esta sesion
    return;
  }
  try { sessionStorage.setItem('ss-splash-shown', '1'); } catch (e) {}
  document.body.classList.add('splashing');

  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const delay = reduce ? 800 : 3200;

  let done = false;
  function dismiss() {
    if (done) return;
    done = true;
    splash.style.opacity = '0';
    setTimeout(() => {
      splash.remove();
      document.body.classList.remove('splashing');
    }, 400);
  }
  const timer = setTimeout(dismiss, delay);
  splash.addEventListener('click', () => { clearTimeout(timer); dismiss(); });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') { clearTimeout(timer); dismiss(); }
  }, { once: true });
}

const homeBtn = document.getElementById('home-btn');
if (homeBtn) homeBtn.addEventListener('click', goHome);

initSplash();
main();

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').catch((err) => {
      console.warn('Registro de Service Worker fallido:', err);
    });
  });
}
