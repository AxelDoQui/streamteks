'use strict';

/*
  Corre en las webs de las plataformas (todo menos localhost). Pinta una barra
  vertical junto al borde derecho: "volver al menú", debajo los favoritos
  marcados en StreamTeks (cada uno con su icono) y un botón para plegarla.
  Los datos vienen de chrome.storage.local, que rellena sync.js.

  Detalles:
  - Los saltos a favoritos pasan por el menú (?open=<id>): así cuentan para
    "Más usados" y el menú hace location.replace, sin ensuciar el historial.
  - Estilos vía element.style (no <style> inline) para esquivar el CSP de cada
    sitio, y en shadow DOM para que el CSS de la página no interfiera.
  - Se atenúa sola tras unos segundos para no molestar sobre el vídeo, y un
    vigilante la re-inserta si la página reconstruye el DOM y la borra.
*/

const HOST_ID = 'streamteks-sidebar-host';
const DIM_AFTER_MS = 4000;

let state = { data: null, collapsed: false };
let hostEl = null;
let dimTimer = null;

function styled(tag, styles) {
  const el = document.createElement(tag);
  for (const k in styles) el.style.setProperty(k, styles[k], 'important');
  return el;
}

function sameSite(a, b) {
  try {
    const ha = new URL(a).hostname.replace(/^www\./, '');
    const hb = new URL(b).hostname.replace(/^www\./, '');
    return ha === hb || ha.endsWith('.' + hb) || hb.endsWith('.' + ha);
  } catch (e) { return false; }
}

function buttonBase(title, size) {
  const b = styled('button', {
    width: '40px', height: (size || 40) + 'px', padding: '0', border: 'none',
    'border-radius': '10px', cursor: 'pointer', display: 'flex',
    'align-items': 'center', 'justify-content': 'center',
    background: 'rgba(255,255,255,0.92)', 'box-shadow': '0 1px 4px rgba(0,0,0,0.35)',
    transition: 'transform 120ms ease', overflow: 'hidden', 'flex-shrink': '0',
  });
  b.title = title;
  b.setAttribute('aria-label', title);
  b.addEventListener('mouseenter', () => b.style.setProperty('transform', 'scale(1.12)', 'important'));
  b.addEventListener('mouseleave', () => b.style.setProperty('transform', 'scale(1)', 'important'));
  return b;
}

function glyph(text, color, px) {
  const s = styled('span', {
    color: color, 'font-weight': '700', 'font-size': (px || 18) + 'px',
    'line-height': '1', 'font-family': 'system-ui, sans-serif',
  });
  s.textContent = text;
  return s;
}

function setCollapsed(v) {
  try { chrome.storage.local.set({ sidebarCollapsed: v }); } catch (e) {}
  state.collapsed = v; // por si el evento onChanged no llega (contexto viejo)
  render();
}

function undim() {
  if (!hostEl) return;
  hostEl.style.setProperty('opacity', '1', 'important');
  clearTimeout(dimTimer);
  dimTimer = setTimeout(() => {
    if (hostEl) hostEl.style.setProperty('opacity', '0.35', 'important');
  }, DIM_AFTER_MS);
}

function render() {
  const old = document.getElementById(HOST_ID);
  if (old) old.remove();
  hostEl = null;
  const data = state.data;
  if (!data || !data.menuUrl) return;

  hostEl = styled('div', {
    position: 'fixed', top: '70px', right: '18px', 'z-index': '2147483647',
    transition: 'opacity 250ms ease',
  });
  hostEl.id = HOST_ID;
  hostEl.addEventListener('pointerenter', undim);
  const root = hostEl.attachShadow({ mode: 'open' });

  const bar = styled('div', {
    display: 'flex', 'flex-direction': 'column', gap: '10px',
    padding: '8px', 'border-radius': '14px',
    background: 'rgba(22,27,34,0.55)', 'backdrop-filter': 'blur(6px)',
  });

  if (state.collapsed) {
    const show = buttonBase('Mostrar barra StreamTeks', 28);
    show.appendChild(glyph('⟨', '#161b22', 14));
    show.addEventListener('click', () => setCollapsed(false));
    bar.appendChild(show);
  } else {
    // --- Volver al menú ---
    const back = buttonBase('Volver al menú StreamTeks');
    back.appendChild(glyph('⬅', '#161b22', 20));
    back.addEventListener('click', () => { location.href = data.menuUrl; });
    bar.appendChild(back);

    // --- Favoritos ---
    for (const p of data.items || []) {
      const isHere = sameSite(location.href, p.web_url);
      const btn = buttonBase(p.name);
      if (isHere) {
        btn.style.setProperty('outline', '2px solid #FF7F50', 'important');
        btn.style.setProperty('outline-offset', '1px', 'important');
      }
      if (p.icon) {
        const img = styled('img', {
          width: '100%', height: '100%', 'object-fit': 'contain', padding: '5px',
        });
        img.src = p.icon;
        img.alt = '';
        btn.appendChild(img);
      } else {
        btn.style.setProperty('background', p.color, 'important');
        btn.appendChild(glyph((p.name || '?').trim().charAt(0).toUpperCase(), '#fff'));
      }
      if (!isHere) {
        btn.addEventListener('click', () => {
          // Vía el menú: cuenta el uso y no deja páginas-puente en el historial.
          location.href = data.menuUrl + '?open=' + encodeURIComponent(p.id);
        });
      }
      bar.appendChild(btn);
    }

    // --- Plegar ---
    const hide = buttonBase('Ocultar barra', 22);
    hide.style.setProperty('background', 'rgba(255,255,255,0.55)', 'important');
    hide.appendChild(glyph('⟩', '#161b22', 12));
    hide.addEventListener('click', () => setCollapsed(true));
    bar.appendChild(hide);
  }

  root.appendChild(bar);
  (document.body || document.documentElement).appendChild(hostEl);
  undim();
}

try {
  chrome.storage.local.get(['streamteks', 'sidebarCollapsed'], (v) => {
    state = { data: v && v.streamteks, collapsed: !!(v && v.sidebarCollapsed) };
    render();
  });
  chrome.storage.onChanged.addListener((ch, area) => {
    if (area !== 'local') return;
    if (ch.streamteks) state.data = ch.streamteks.newValue;
    if (ch.sidebarCollapsed) state.collapsed = !!ch.sidebarCollapsed.newValue;
    if (ch.streamteks || ch.sidebarCollapsed) render();
  });
  // Algunas SPA reconstruyen el DOM y se llevan la barra por delante.
  setInterval(() => {
    if (hostEl && !hostEl.isConnected) {
      (document.body || document.documentElement).appendChild(hostEl);
    }
  }, 3000);
} catch (e) { /* contexto de extensión no disponible */ }
