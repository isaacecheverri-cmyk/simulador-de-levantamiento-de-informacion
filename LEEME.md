# Simulador de Levantamiento de Información — actualización

## Archivos
Se mantienen los archivos originales y se actualizan:
- `motor.js`: incorpora preguntas de verdadero/falso, completar espacios y relacionar conceptos.
- `interfaz.js`: dibuja y captura respuestas para los nuevos formatos.
- `textos.js`: añade los nombres de los formatos.
- `estilos.css`: estilos de los nuevos controles.
- `prueba.js`: adapta las pruebas automáticas a los formatos adicionales.

## Instalación en GitHub
Reemplaza los archivos de tu repositorio por los incluidos en este paquete, conservando sus nombres y la misma estructura de carga de `index.html`. No es necesario cambiar `index.html`, `lector.js`, `analizador.js` ni `util.js`.

## Modalidades
Cada ronda sigue teniendo 10 preguntas: una pregunta de selección múltiple por competencia y una segunda pregunta cuyo formato varía entre selección múltiple ICFES, análisis de relaciones, verdadero/falso, completar y relacionar conceptos.
