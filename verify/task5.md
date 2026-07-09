# Verificación Task 5
1. `python -m http.server 8000`; abrir la app; en DevTools → Application →
   Service Workers: SW "activated and running".
2. Recargar; en Network todo se sirve "(ServiceWorker)".
3. DevTools → Network → Offline; recargar: la app sigue cargando y pintando el grid.
4. Lighthouse (categoría PWA / "Installable"): sin errores bloqueantes de instalación.
