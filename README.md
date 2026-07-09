# SuperStreaming

PWA estática y minimalista: un panel personal con accesos directos a plataformas
de streaming. Al pulsar un botón intenta abrir la app nativa y, si no está
instalada, abre la versión web.

## Abrir como app de escritorio (Windows)

Doble clic en **`SuperStreaming.cmd`**. Abre la app en una ventana sin barras
(modo aplicación de Edge/Chrome), como si fuera un programa de escritorio. Al
cerrar esa ventana, el servidor local se detiene solo.

- **Cero dependencias e instalaciones:** usa PowerShell (ya viene en Windows)
  para servir la app en `http://localhost:8788`. No necesita Python ni Node.
- **Se necesita un servidor local** (no vale abrir `index.html` con doble clic):
  el Service Worker exige `localhost` y el navegador bloquea `fetch` desde
  `file://`.
- **Acceso directo con icono:** ejecuta **`Crear acceso directo.cmd`** una vez
  para poner un icono de SuperStreaming en el Escritorio.
- **Instalación permanente:** con la app abierta, usa el menú de Edge/Chrome →
  *Instalar SuperStreaming* para tener entrada en el menú Inicio.

Opciones del lanzador (opcional):

```bat
SuperStreaming.cmd                 :: puerto 8788 y abre la ventana de app
SuperStreaming.cmd -Port 9000      :: usa otro puerto
SuperStreaming.cmd -ServeOnly      :: solo sirve, sin abrir navegador
```

## Uso (servidor manual)

También es 100% estático y se puede servir con cualquier servidor:

```bash
python -m http.server 8000
```

Luego abre http://localhost:8000

## Configurar plataformas

Edita `config.json` (ver `platforms[]`). Sin build: guarda y recarga.

## Despliegue

Copia todos los archivos a cualquier servidor web que sirva por HTTPS
(requisito para instalar la PWA y registrar el Service Worker).

## Actualizar la app (caché)

El Service Worker sirve desde caché (`superstreaming-v1`). Tras cambiar archivos,
sube la versión del nombre de caché en `sw.js` (p. ej. `superstreaming-v2`) para
forzar la actualización en los clientes.

## Requisito HTTPS

La instalación de la PWA y el registro del Service Worker requieren HTTPS
(excepto en `localhost`). Sirve el sitio por HTTPS en producción.
