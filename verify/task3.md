# Verificación Task 3
1. `python -m http.server 8000`; abrir la app.
2. Pulsar "Netflix": si la app de Store está instalada, se abre; si no, a los ~0.8 s
   se abre https://www.netflix.com/browse en pestaña nueva.
3. En un dispositivo/entorno sin la app: SIEMPRE cae a la web.
4. Llamar en consola `window.__superstreaming.openPlatform(window.__superstreaming.config.platforms[0], {webOnly:true})`
   abre directamente la web sin esperar.
