# StreamTeks en Smart TV

La app vive publicada en **https://axeldoqui.github.io/streamteks/** y estos
envoltorios solo la "enmarcan": instalas una vez en cada tele y las mejoras
llegan solas a todas las casas (la tele necesita internet, igual que para ver
Netflix).

**Vía rápida sin instalar nada:** abre esa URL en el navegador de la tele
(Samsung Internet, navegador de LG, TV Bro en Android TV) y guárdala como
marcador/favorito.

| Tele | Carpeta | Qué hay que hacer |
|---|---|---|
| Android TV / Google TV | [android/](android/) | Generar APK con PWABuilder e instalarlo por sideload |
| LG (webOS) | [webos/](webos/) | `.ipk` ya construido; instalar con modo desarrollador |
| Samsung (Tizen) | [tizen/](tizen/) | Empaquetar `config.xml` con Tizen Studio e instalar |

Nota importante: en la tele, cada plataforma se abre en su **versión web**
dentro del navegador de la app. Para Netflix/Prime/Disney+ la experiencia
buena en TV son sus apps nativas (que un navegador no puede lanzar); StreamTeks
en TV brilla para YouTube, Twitch, webs sin app y para tener tu panel unificado.
