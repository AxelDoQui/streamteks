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
