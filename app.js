'use strict';

const els = {
  grid: () => document.getElementById('app-grid'),
  error: () => document.getElementById('app-error'),
  toast: () => document.getElementById('app-toast'),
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

// Lanza el esquema nativo (p. ej. netflix://) SIN navegar la ventana del menu:
// un iframe oculto lo intenta. Si hay app registrada, el SO la abre; si no,
// no ocurre nada visible y la parrilla sigue intacta (nunca te deja atascado).
function tryNativeApp(uri) {
  const frame = document.createElement('iframe');
  frame.style.display = 'none';
  frame.setAttribute('aria-hidden', 'true');
  frame.src = uri;
  document.body.appendChild(frame);
  setTimeout(() => frame.remove(), 1500);
}

// Abre la web en otra ventana/pestaña. Devuelve true si lo logro; NUNCA navega
// la ventana del menu (asi nunca se pierde la parrilla). Si el navegador
// bloquea la ventana emergente, el llamador muestra un enlace no destructivo.
function openWeb(url) {
  const win = window.open(url, '_blank');
  if (win) {
    win.opener = null; // proteccion anti reverse-tabnabbing
    return true;
  }
  return false;
}

// Aviso no destructivo cuando la ventana emergente se bloqueo: un enlace que el
// usuario pulsa (gesto de usuario => el navegador no lo bloquea).
function showFallbackLink(platform) {
  const toast = els.toast();
  if (!toast) { window.open(platform.web_url, '_blank'); return; }
  toast.textContent = '';
  const span = document.createElement('span');
  span.textContent = `¿No se abrió ${platform.name}? `;
  const link = document.createElement('a');
  link.href = platform.web_url;
  link.target = '_blank';
  link.rel = 'noopener';
  link.textContent = `Abrir ${platform.name}`;
  toast.appendChild(span);
  toast.appendChild(link);
  toast.hidden = false;
}

function openPlatform(platform, opts = {}) {
  if (opts.webOnly) {
    if (!openWeb(platform.web_url)) showFallbackLink(platform);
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

  // Intento de app nativa sin navegar la ventana (iframe oculto).
  tryNativeApp(platform.app_uri);

  fallbackTimer = setTimeout(() => {
    cleanup();
    if (!cancelled && document.visibilityState === 'visible') {
      if (!openWeb(platform.web_url)) showFallbackLink(platform);
    }
  }, FALLBACK_MS);
}

// Vuelve al menu: oculta el aviso, sube arriba y re-pinta la parrilla desde la
// config ya cargada (o recarga si aun no habia config).
function goHome() {
  const toast = els.toast();
  if (toast) toast.hidden = true;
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
