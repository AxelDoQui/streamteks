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

const FALLBACK_MS = 800;
const pending = new Set();

function openWeb(url) {
  const win = window.open(url, '_blank');
  if (win) {
    win.opener = null;        // keep reverse-tabnabbing protection
  } else {
    window.location.href = url; // only a truly-blocked popup falls through
  }
}

function openPlatform(platform, opts = {}) {
  if (opts.webOnly) {
    openWeb(platform.web_url);
    return;
  }

  if (pending.has(platform.id)) return; // evita doble apertura por clics repetidos
  pending.add(platform.id);

  let cancelled = false;
  let fallbackTimer = null;
  const cancel = () => { cancelled = true; cleanup(); };
  function cleanup() {
    if (fallbackTimer) { clearTimeout(fallbackTimer); fallbackTimer = null; }
    document.removeEventListener('visibilitychange', onHidden);
    window.removeEventListener('blur', cancel);
    pending.delete(platform.id);
  }
  function onHidden() {
    if (document.visibilityState === 'hidden') cancel();
  }

  document.addEventListener('visibilitychange', onHidden);
  window.addEventListener('blur', cancel);

  // Intento de abrir la app nativa.
  window.location.href = platform.app_uri;

  fallbackTimer = setTimeout(() => {
    cleanup();
    if (!cancelled && document.visibilityState === 'visible') {
      openWeb(platform.web_url);
    }
  }, FALLBACK_MS);
}

// Exponer para verificación/degradación manual.
window.__superstreaming = window.__superstreaming || {};
window.__superstreaming.openPlatform = openPlatform;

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

main();

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').catch((err) => {
      console.warn('Registro de Service Worker fallido:', err);
    });
  });
}
