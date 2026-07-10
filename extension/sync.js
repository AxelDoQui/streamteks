'use strict';

/*
  Corre SOLO en el menú (localhost). Copia a chrome.storage.local lo que la
  barra lateral necesita en las webs de las plataformas: URL del menú y los
  favoritos con su icono como data URL (así se ven aunque el servidor local
  no esté corriendo y sin problemas de contenido mixto en páginas https).
*/

function readStore(key, fallback) {
  try {
    const v = localStorage.getItem('streamteks.' + key);
    return v == null ? fallback : JSON.parse(v);
  } catch (e) { return fallback; }
}

async function effectivePlatforms() {
  const custom = readStore('platforms', null);
  if (Array.isArray(custom) && custom.length) return custom;
  try {
    const res = await fetch('config.json', { cache: 'no-cache' });
    const cfg = await res.json();
    return Array.isArray(cfg.platforms) ? cfg.platforms : [];
  } catch (e) { return []; }
}

async function toDataUrl(path) {
  try {
    const res = await fetch(path);
    if (!res.ok) return null;
    const blob = await res.blob();
    return await new Promise((resolve) => {
      const r = new FileReader();
      r.onload = () => resolve(r.result);
      r.onerror = () => resolve(null);
      r.readAsDataURL(blob);
    });
  } catch (e) { return null; }
}

let lastPayload = '';

async function sync() {
  const favs = readStore('favorites', []);
  const platforms = await effectivePlatforms();
  const items = [];
  for (const p of platforms) {
    if (!p || !p.web_url || favs.indexOf(p.id) === -1) continue;
    const item = { id: p.id, name: p.name, color: p.color || '#007BFF', web_url: p.web_url, icon: null };
    if (p.icon) item.icon = await toDataUrl(p.icon);
    items.push(item);
  }
  const payload = JSON.stringify({ menuUrl: location.origin + '/', items });
  if (payload === lastPayload) return; // nada que actualizar
  lastPayload = payload;
  try { chrome.storage.local.set({ streamteks: JSON.parse(payload) }); } catch (e) {}
}

sync();
setInterval(sync, 2000); // recoge cambios de favoritos hechos en el menú
