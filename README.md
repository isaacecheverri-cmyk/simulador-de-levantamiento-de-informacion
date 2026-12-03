# Simulador de Levantamiento de Información

## Ejecutar
Mantén juntos `index.html`, las carpetas `css/` y `js/`, y `datos_prueba/`. Abre `index.html` en un navegador moderno. Para compartirlo, publícalo con GitHub Pages.

## Publicar gratis con GitHub Pages
1. Crea un repositorio **público** en GitHub.
2. Descomprime este ZIP en tu computador.
3. En GitHub, usa **Add file → Upload files** y arrastra el contenido descomprimido: `index.html` y las carpetas `css`, `js`, `datos_prueba` y `pruebas`. No subas solo el ZIP ni una carpeta adicional que contenga todo.
4. Confirma el commit en la rama `main`.
5. Abre **Settings → Pages**. En **Build and deployment**, elige **Deploy from a branch**, `main`, y `/ (root)`. Guarda.
6. Espera a que aparezca la URL publicada, similar a `https://TU-USUARIO.github.io/NOMBRE-REPOSITORIO/`.

## Funcionamiento
El simulador analiza el archivo en el navegador. Después de cargarlo, muestra el informe ejecutivo; al iniciar la prueba genera preguntas basadas en los datos, y al finalizar muestra el perfil de desempeño. No se envían los archivos de datos a un servidor.

## Cambios recientes
- Lector de Excel en streaming: lee todas las hojas, ignora celdas vacías con formato y elige la tabla principal (se puede cambiar de hoja en el informe).
- Informe ejecutivo limpio: sin avisos técnicos ni listado de columnas.
- Preguntas en formato ICFES: contexto + tabla con datos reales, 4 opciones (A–D); tipos I (única respuesta), IV (múltiple respuesta) y III (análisis de relaciones).
