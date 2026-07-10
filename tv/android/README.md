# Android TV / Google TV

## 1. Generar el APK (una vez, en el PC)

1. Abre https://www.pwabuilder.com y pega `https://axeldoqui.github.io/streamteks/`.
2. Pulsa **Package for stores → Android**. En opciones: deja *display:
   standalone* y desactiva lo relacionado con Google Play si solo vas a hacer
   sideload. Descarga el `.zip`: dentro viene el `.apk` (y un
   `assetlinks.json`).
3. (Opcional, quita la barra de navegador) El `assetlinks.json` que genera
   PWABuilder debe publicarse en
   `https://axeldoqui.github.io/streamteks/.well-known/assetlinks.json` —
   crea la carpeta `.well-known/` en la raíz del repo con ese archivo y sube el
   cambio.

## 2. Instalar en la tele

1. En la TV: Ajustes → Seguridad → **Orígenes desconocidos** (permitir para la
   app con la que instales).
2. Pasa el APK a la tele: app **Send files to TV** (en móvil y TV), un USB, o
   `adb install` si tienes depuración activada.
3. Las apps instaladas por sideload no siempre aparecen en la fila del inicio:
   instala **Sideload Launcher** (Play Store de la TV) para lanzarla, o búscala
   en Ajustes → Aplicaciones.

Fire TV funciona igual (Downloader + orígenes desconocidos).
