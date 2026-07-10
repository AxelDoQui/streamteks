'use strict';

/* ============ Estado local (localStorage, namespace streamteks.*) ============ */
const store = {
  get(key, fallback) {
    try {
      const v = localStorage.getItem('streamteks.' + key);
      return v == null ? fallback : JSON.parse(v);
    } catch (e) { return fallback; }
  },
  set(key, val) { try { localStorage.setItem('streamteks.' + key, JSON.stringify(val)); } catch (e) {} },
  remove(key) { try { localStorage.removeItem('streamteks.' + key); } catch (e) {} },
};

let defaultPlatforms = [];   // semilla de config.json
let searchTerm = '';

const els = {
  grid: () => document.getElementById('app-grid'),
  error: () => document.getElementById('app-error'),
  search: () => document.getElementById('search-input'),
  sort: () => document.getElementById('sort-select'),
  clock: () => document.getElementById('clock'),
  greeting: () => document.getElementById('greeting'),
  editor: () => document.getElementById('editor'),
  editorRows: () => document.getElementById('editor-rows'),
};

/* ============ Carga / config ============ */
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
  if (!settings) return;
  const root = document.documentElement.style;
  if (settings.primaryColor) root.setProperty('--color-primary', settings.primaryColor);
  if (settings.secondaryColor) root.setProperty('--color-secondary', settings.secondaryColor);
}

/* ============ Plataformas efectivas (config.json + tus ediciones) ============ */
// Si has editado la lista, esa manda; si no, las de fabrica de config.json.
// Las listas guardadas por versiones viejas del editor perdian el icono al
// guardar; aqui se recupera desde config.json emparejando por id o por nombre.
function getPlatforms() {
  const custom = store.get('platforms', null);
  if (!Array.isArray(custom)) return defaultPlatforms;
  return custom.map((p) => {
    if (!p || p.icon) return p;
    const seed = defaultPlatforms.find(
      (d) => d.id === p.id || slug(d.name) === slug(p.name)
    );
    return seed && seed.icon ? Object.assign({}, p, { icon: seed.icon }) : p;
  });
}
function savePlatforms(list) { store.set('platforms', list); }
function resetPlatforms() { store.remove('platforms'); }

/* ============ Favoritos / uso / orden ============ */
function getFavorites() { return store.get('favorites', []); }
function isFavorite(id) { return getFavorites().indexOf(id) !== -1; }
function toggleFavorite(id) {
  const f = getFavorites();
  const i = f.indexOf(id);
  if (i === -1) f.push(id); else f.splice(i, 1);
  store.set('favorites', f);
}
function bumpUsage(id) {
  const u = store.get('usage', {});
  u[id] = (u[id] || 0) + 1;
  store.set('usage', u);
}
function getSort() { return store.get('sort', 'favoritos'); }
function setSort(s) { store.set('sort', s); }

/* ============ Monograma / tile ============ */
function monogramLetter(name) {
  return (name || '?').trim().charAt(0).toUpperCase();
}

// config.json / tus datos locales son fuente de confianza; se inyectan tal cual.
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

/* ============ Abrir plataforma (web, misma ventana) ============ */
function openWeb(url) {
  window.location.href = url;
}
function openPlatform(platform) {
  bumpUsage(platform.id);
  openWeb(platform.web_url);
}

/* ============ Filtro + orden ============ */
function visiblePlatforms() {
  let list = getPlatforms().filter((p) => p && p.web_url);
  const term = searchTerm.trim().toLowerCase();
  if (term) list = list.filter((p) => (p.name || '').toLowerCase().indexOf(term) !== -1);

  const sort = getSort();
  if (sort === 'masusados') {
    const u = store.get('usage', {});
    list = list.slice().sort((a, b) => (u[b.id] || 0) - (u[a.id] || 0));
  } else if (sort === 'favoritos') {
    const fav = getFavorites();
    list = list.slice().sort((a, b) =>
      (fav.indexOf(b.id) !== -1 ? 1 : 0) - (fav.indexOf(a.id) !== -1 ? 1 : 0));
  }
  return list;
}

/* ============ Render de la parrilla ============ */
function renderGrid() {
  const grid = els.grid();
  grid.textContent = '';
  const list = visiblePlatforms();

  if (!list.length) {
    const empty = document.createElement('p');
    empty.className = 'app-empty';
    empty.textContent = searchTerm
      ? 'Sin resultados.'
      : 'No hay plataformas. Pulsa "Editar" para añadir.';
    grid.appendChild(empty);
    return;
  }

  list.forEach((platform) => {
    const card = document.createElement('div');
    card.className = 'platform-card';

    const star = document.createElement('button');
    star.type = 'button';
    star.className = 'fav-btn' + (isFavorite(platform.id) ? ' is-fav' : '');
    star.textContent = isFavorite(platform.id) ? '★' : '☆';
    star.title = 'Favorito';
    star.setAttribute('aria-label', 'Favorito: ' + platform.name);
    star.setAttribute('aria-pressed', String(isFavorite(platform.id)));
    star.addEventListener('click', (e) => {
      e.stopPropagation();
      toggleFavorite(platform.id);
      renderGrid();
    });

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

    card.appendChild(star);
    card.appendChild(btn);
    grid.appendChild(card);
  });
}

/* ============ Volver al menu ============ */
function goHome() {
  window.scrollTo(0, 0);
  if (defaultPlatforms.length || store.get('platforms', null)) {
    renderGrid();
  } else {
    window.location.href = '.';
  }
}

/* ============ Reloj + saludo ============ */
function pad2(n) { return String(n).padStart(2, '0'); }
function updateClock() {
  const now = new Date();
  const c = els.clock();
  if (c) c.textContent = pad2(now.getHours()) + ':' + pad2(now.getMinutes());
  const g = els.greeting();
  if (g) {
    const h = now.getHours();
    g.textContent = h < 6 ? 'Buenas noches'
      : h < 13 ? 'Buenos días'
      : h < 21 ? 'Buenas tardes'
      : 'Buenas noches';
  }
}

/* ============ Editor de plataformas ============ */
function slug(s) {
  return (s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || ('p' + Date.now());
}
function editorInput(type, value, ph, field) {
  const i = document.createElement('input');
  i.type = type;
  i.value = value;
  if (ph) i.placeholder = ph;
  i.className = 'editor-input';
  i.dataset.field = field;
  return i;
}
function editorRow(p) {
  p = p || {};
  const row = document.createElement('div');
  row.className = 'editor-row';
  // Campos que el formulario no muestra pero no deben perderse al guardar.
  if (p.id) row.dataset.id = p.id;
  if (p.icon) row.dataset.icon = p.icon;
  if (p.app_uri) row.dataset.appUri = p.app_uri;
  row.appendChild(editorInput('text', p.name || '', 'Nombre', 'name'));
  row.appendChild(editorInput('url', p.web_url || '', 'https://…', 'url'));
  row.appendChild(editorInput('color', p.color || '#007BFF', '', 'color'));
  const del = document.createElement('button');
  del.type = 'button';
  del.className = 'editor-del';
  del.textContent = '🗑';
  del.title = 'Quitar';
  del.addEventListener('click', () => row.remove());
  row.appendChild(del);
  return row;
}
function buildEditorRows(list) {
  const cont = els.editorRows();
  if (!cont) return;
  cont.textContent = '';
  list.forEach((p) => cont.appendChild(editorRow(p)));
}
// Acepta "netflix.com" (le pone https://) y rechaza esquemas no web (javascript:, file:…).
function normalizeUrl(u) {
  u = (u || '').trim();
  if (!u) return '';
  if (/^https?:\/\//i.test(u)) return u;
  if (/^[a-z][a-z0-9+.-]*:/i.test(u)) return '';
  return 'https://' + u;
}
function collectEditor() {
  const cont = els.editorRows();
  const list = [];
  cont.querySelectorAll('.editor-row').forEach((row) => {
    const name = row.querySelector('[data-field="name"]').value.trim();
    const url = normalizeUrl(row.querySelector('[data-field="url"]').value);
    const color = row.querySelector('[data-field="color"]').value;
    if (!name || !url) return; // omite filas incompletas
    // El id original se conserva para no romper favoritos ni contador de uso.
    const p = { id: row.dataset.id || slug(name), name, web_url: url, color };
    if (row.dataset.icon) p.icon = row.dataset.icon;
    else {
      // Plataforma nueva: icono automático a partir del dominio (si no hay
      // red o no existe, la parrilla ya cae sola al monograma).
      try {
        p.icon = 'https://www.google.com/s2/favicons?domain='
          + new URL(url).hostname + '&sz=128';
      } catch (e) {}
    }
    if (row.dataset.appUri) p.app_uri = row.dataset.appUri;
    list.push(p);
  });
  return list;
}
function openEditor() {
  const ed = els.editor();
  if (!ed) return;
  buildEditorRows(getPlatforms());
  ed.hidden = false;
  const first = ed.querySelector('.editor-input');
  if (first) first.focus();
}
function closeEditor() {
  const ed = els.editor();
  if (ed) ed.hidden = true;
  const btn = document.getElementById('edit-btn');
  if (btn) btn.focus(); // devuelve el foco a quien abrió el diálogo
}
function saveEditor() { savePlatforms(collectEditor()); closeEditor(); renderGrid(); }
function addEditorRow() { const c = els.editorRows(); if (c) c.appendChild(editorRow({ color: '#007BFF' })); }
function resetEditor() { resetPlatforms(); buildEditorRows(getPlatforms()); renderGrid(); }

function exportConfig() {
  const data = JSON.stringify({ platforms: getPlatforms() }, null, 2);
  const blob = new Blob([data], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'streamteks-config.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function importConfig(file) {
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(reader.result);
      const list = Array.isArray(parsed) ? parsed : parsed.platforms;
      if (Array.isArray(list)) { savePlatforms(list); buildEditorRows(getPlatforms()); renderGrid(); }
      else throw new Error('formato');
    } catch (e) { window.alert('Archivo no válido.'); }
  };
  reader.readAsText(file);
}

/* ============ Cableado de controles ============ */
function bind(id, ev, fn) { const el = document.getElementById(id); if (el) el.addEventListener(ev, fn); }
function wireControls() {
  const s = els.search();
  if (s) s.addEventListener('input', () => { searchTerm = s.value; renderGrid(); });

  const sortSel = els.sort();
  if (sortSel) {
    sortSel.value = getSort();
    sortSel.addEventListener('change', () => { setSort(sortSel.value); renderGrid(); });
  }

  window.addEventListener('keydown', (e) => {
    const tag = (document.activeElement && document.activeElement.tagName) || '';
    const typing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
    if (e.key === '/' && !typing && s) { e.preventDefault(); s.focus(); }
    else if (e.key === 'Escape' && s && document.activeElement === s) {
      s.value = ''; searchTerm = ''; renderGrid(); s.blur();
    } else if (e.key === 'Escape') {
      const ed = els.editor();
      if (ed && !ed.hidden) closeEditor();
    }
  });

  bind('home-btn', 'click', goHome);
  bind('edit-btn', 'click', openEditor);
  bind('editor-close', 'click', closeEditor);
  bind('editor-save', 'click', saveEditor);
  bind('editor-add', 'click', addEditorRow);
  bind('editor-reset', 'click', resetEditor);
  bind('editor-export', 'click', exportConfig);
  const imp = document.getElementById('editor-import');
  if (imp) imp.addEventListener('change', () => { if (imp.files && imp.files[0]) importConfig(imp.files[0]); });
  const overlay = els.editor();
  if (overlay) overlay.addEventListener('click', (e) => { if (e.target === overlay) closeEditor(); });
}

/* ============ Arranque ============ */
async function main() {
  try {
    const config = await loadConfig();
    defaultPlatforms = Array.isArray(config.platforms) ? config.platforms : [];
    window.__superstreaming = window.__superstreaming || {};
    window.__superstreaming.config = config; // hook de verificación (no sobrescribir)
    applySettings(config.settings);

    // Jump list y barra lateral: ?open=<id> abre esa plataforma directamente.
    // replace() borra esta página-puente del historial: Atrás desde la
    // plataforma vuelve a donde estabas, no a una redirección en bucle.
    const openId = new URLSearchParams(window.location.search).get('open');
    if (openId) {
      const p = getPlatforms().find((x) => x.id === openId);
      if (p) { bumpUsage(p.id); window.location.replace(p.web_url); return; }
    }

    renderGrid();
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

// Exponer para verificación / uso manual.
window.__superstreaming = window.__superstreaming || {};
Object.assign(window.__superstreaming, {
  openPlatform, goHome, renderGrid,
  _test: { getPlatforms, visiblePlatforms, toggleFavorite, setSort, savePlatforms, resetPlatforms,
    setSearch(t) { searchTerm = t; } },
});

wireControls();
updateClock();
setInterval(updateClock, 30000);
initSplash();
main();

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').catch((err) => {
      console.warn('Registro de Service Worker fallido:', err);
    });
  });
}
