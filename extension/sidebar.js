'use strict';

/*
  Corre en las webs de las plataformas (todo menos localhost). Pinta una barra
  vertical junto al borde derecho: primero "volver al menú" y debajo los
  favoritos marcados en StreamTeks, cada uno con su icono. Los datos vienen de
  chrome.storage.local, que rellena sync.js cuando el menú está abierto.

  Estilos vía element.style (no <style> inline) para esquivar el CSP de cada
  sitio, y dentro de un shadow DOM para que el CSS de la página no interfiera.
*/

const HOST_ID = 'streamteks-sidebar-host';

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

function buttonBase(title) {
  const b = styled('button', {
    width: '40px', height: '40px', padding: '0', border: 'none',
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

function render(data) {
  const old = document.getElementById(HOST_ID);
  if (old) old.remove();
  if (!data || !data.menuUrl) return;

  const host = styled('div', {
    position: 'fixed', top: '70px', right: '18px', 'z-index': '2147483647',
  });
  host.id = HOST_ID;
  const root = host.attachShadow({ mode: 'open' });

  const bar = styled('div', {
    display: 'flex', 'flex-direction': 'column', gap: '10px',
    padding: '8px', 'border-radius': '14px',
    background: 'rgba(22,27,34,0.55)', 'backdrop-filter': 'blur(6px)',
  });

  // --- Volver al menú ---
  const back = buttonBase('Volver al menú StreamTeks');
  const arrow = styled('span', {
    'font-size': '20px', 'line-height': '1', color: '#161b22', 'font-weight': '700',
  });
  arrow.textContent = '⬅';
  back.appendChild(arrow);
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
      const letter = styled('span', {
        color: '#fff', 'font-weight': '700', 'font-size': '18px',
        'font-family': 'system-ui, sans-serif',
      });
      letter.textContent = (p.name || '?').trim().charAt(0).toUpperCase();
      btn.appendChild(letter);
    }
    if (!isHere) btn.addEventListener('click', () => { location.href = p.web_url; });
    bar.appendChild(btn);
  }

  root.appendChild(bar);
  (document.body || document.documentElement).appendChild(host);
}

try {
  chrome.storage.local.get('streamteks', (v) => render(v && v.streamteks));
  chrome.storage.onChanged.addListener((ch, area) => {
    if (area === 'local' && ch.streamteks) render(ch.streamteks.newValue);
  });
} catch (e) { /* contexto de extensión no disponible */ }
