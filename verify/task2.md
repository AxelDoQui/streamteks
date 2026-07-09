# Verificación Task 2
1. `python -m http.server 8000`; abrir la app.
2. Se ven 4 tiles: N (rojo), P (azul), D (azul), M (azul), cada uno con su etiqueta.
3. `getComputedStyle(document.documentElement).getPropertyValue('--color-primary')` === '#FF7F50'.
4. Poner en un item `"icon": "icons/does-not-exist.png"` → ese tile cae a monograma sin romper.
