# Registro de Fuerza

Registro de entrenamiento de fuerza para cuatro bloques (empuje,
tracción, hombro y abdomen, y pierna). Se anota la carga, las series y las
repeticiones de cada ejercicio; al cerrar la sesión pasa al historial y se abre el bloque recomendado según
cuánto tiempo lleva sin entrenarse. El bloque D «Pierna», en rojo, incluye sentadilla libre,
prensa, extensión de gemelos y curl femoral tumbado, en ese orden. El bloque B
«Espalda y bíceps» termina con curl femoral sentado. Todos usan los campos
habituales de carga, series, repeticiones y notas.

## Diseño visual

Interfaz inspirada en Liquid Glass de iOS: superficies translúcidas, reflejos
suaves, tarjetas y controles redondeados, temas claro y oscuro y emojis puntuales
en Inicio. Usa tipografía del sistema (la de Apple en iPhone), sin descargar
fuentes. Mantiene las funciones, el formato de datos y el uso sin conexión.
El tema claro usa tarjetas blancas más opacas, contornos gris azulado y sombras
suaves sobre un fondo gris claro para distinguir mejor superficies y controles.
El tema oscuro utiliza fondo negro puro y superficies de cristal gris neutro.
El desenfoque se limita a cabecera, selector de atleta y barra de acciones;
sin soporte de `backdrop-filter` se conserva el fondo tintado y legible.
Respeta las preferencias de movimiento reducido y transparencia reducida.
En móvil, la cabecera tiene fondo sólido y sin desenfoque para evitar sombras
del contenido situado detrás; el icono del entrenador queda junto a «Gim».

Referencias visuales de código abierto consultadas:
[simple-liquid-glass](https://github.com/lucaperullo/simple-liquid-glass) y
[liquid-glass](https://github.com/dpawlikowski/liquid-glass). La implementación
es CSS propio; no incorpora código ni dependencias de estos proyectos.

## Navegación

La barra inferior flota en una cápsula redondeada de fondo opaco en ambos temas,
separada de los bordes y con
espacio reservado para no tapar el final del contenido. Usa iconos vectoriales,
incluida una mancuerna con discos redondeados en Entrenar. Da acceso a **Inicio, Entrenar, Calendario e Historial**, en
ese orden. Inicio reúne la recomendación, estadísticas, semana, última sesión,
récords y resumen. En ordenador, la tarjeta del próximo bloque ocupa dos tercios
del ancho y las tres estadísticas se apilan a su derecha; el calendario semanal
y el resto del contenido quedan debajo a todo el ancho. En móvil se conserva
la distribución anterior. Entrenar contiene el selector de bloques y su rutina.
Calendario reúne el mes, el ritmo de las semanas que caben en el ancho disponible y las marcas de Otros.
Historial empieza por progresión y comparación, continúa con el resumen y termina
con todas las sesiones. El enlace antiguo `#progreso` abre ahora Historial.

## Funciones

- **Inicio personal**: recomienda el bloque cuya última sesión es más antigua.
  En móvil, el emoji acompaña al texto que presenta la recomendación.
  Los bloques todavía sin sesiones tienen prioridad; en empates se usa el orden
  A, B, C y D. Puedes elegir cualquiera y registrar varios el mismo día. La
  recomendación se recalcula al terminar, eliminar o importar sesiones y al abrir
  la app; no usa los borradores ni las marcas de Otros. Muestra actividad reciente, mejores
  cargas. En Calendario hay un mapa de constancia que ajusta el número de semanas al ancho disponible y marca los días
  entrenados sin sumar kilos. Las letras de los
  días acompañan a cada fila y rotan para que hoy siempre quede abajo.
  Encima de «Tu referencia» hay un calendario semanal de lunes a domingo:
  permite avanzar o retroceder con flechas o deslizando sobre los días, seleccionar
  una fecha y consultar sus sesiones completadas en el historial. Un círculo rodea
  los días entrenados con el color del bloque (dividido en segmentos si hay varios)
  y «Volver a hoy» recupera la fecha actual. Solo muestra
  sesiones guardadas del atleta activo; no genera entrenamientos previstos.
- **Ayuda durante la sesión**: cada ejercicio muestra la última referencia en
  una pastilla con el color del bloque, sin etiqueta de objetivo. Una nueva mejor
  carga recibe un aviso especial.
- **Cargas decimales**: los campos aceptan tanto coma como punto en móvil
  (`42,5` y `42.5` se guardan como la misma carga), durante el entrenamiento y
  al editar el historial. Puedes indicar cualquier carga decimal sin saltos
  obligatorios de 2,5 kg ni un máximo establecido por el formulario.
- **Variantes de ejercicio**: los dos huecos de remo permiten elegir entre
  máquina de palanca, polea baja, remo de arriba y remo en T; la extensión de
  hombro permite seleccionar ejecución bilateral o unilateral. Cada variante
  conserva su propia serie dentro del bloque correspondiente en Progresión.
  Cambiar de variante empieza con los campos vacíos; si ya hay carga, series,
  repeticiones o notas, pide confirmación antes de vaciarlos. Cancelar conserva
  la variante y lo anotado. Al elegir un remo, la última referencia, el entrenador y la comparación de
  sesiones siguen esa variante aunque cambies entre el primer y el segundo
  hueco. Los pesos de variantes distintas se mantienen separados. Al
  cargar historiales anteriores, las sesiones personales de septiembre de 2026
  se reclasifican automáticamente para eliminar los nombres genéricos.

- **Varios atletas**: al abrir se elige quién entrena. Cada uno tiene su propio
  ciclo, borrador e historial. Se pueden añadir y renombrar. La eliminación de
  atletas está deshabilitada para evitar borrar sus registros por accidente.
- **Progresión** empieza por Press de banca inclinado si tiene datos; si no,
  selecciona un ejercicio con registros. Conserva los cambios manuales de ejercicio
  mientras usas la app. Muestra la carga máxima de cada sesión, con mejor marca,
  última carga y variación. «Ver tabla» muestra la fecha, el bloque, la carga y
  las notas del ejercicio seleccionado en cada sesión. En **Fondos**, el gráfico,
  las fichas y las tablas usan la media de repeticiones por serie. Anota en Notas
  un número entero de repeticiones por cada serie (por ejemplo, `7 8 9 8` con
  cuatro series da 8). Se admiten espacios, comas, punto y coma y barras como
  separadores. Si la cantidad de números no coincide con las series, esa sesión
  queda sin media. También se calculan las medias de las sesiones guardadas.
  Debajo se pueden comparar hasta tres sesiones de un mismo bloque, ejercicio a ejercicio,
  mediante tres líneas de carga y una tabla con cargas, series y repeticiones.
- **Selector de bloques en móvil**: cada bloque muestra la letra a la izquierda
  y el nombre y el enfoque del día a su derecha.
- **Color por bloque**: pecho y tríceps usa naranja, espalda y bíceps azul,
  hombro y abdomen verde, y pierna rojo mientras se registra cada entrenamiento.
- **Calendario**: cada día tiene su casilla, el número arriba a la izquierda y
  etiquetas rectangulares con la letra, el nombre y el color de cada bloque
  realizado o de Otros. En móvil se ve también el mes completo en siete columnas:
  cada casilla contiene la fecha arriba a la izquierda y puntos de 9 px con los colores de los bloques
  realizados y de Otros, sin letras diminutas ni una agenda que haya que recorrer.
  La leyenda queda justo debajo del mes. Tocar cualquier día abre un diálogo con
  su fecha y sus actividades, cada bloque y Otros con su color; los días vacíos
  muestran un mensaje. Pulsar un bloque abre esa sesión concreta en Historial.
  Otros no enlaza al historial porque solo guarda una fecha.
  En escritorio se mantiene la cuadrícula con etiquetas de letra y nombre completo.
  El calendario permite consultar también meses anteriores.
  En escritorio completa la primera y última semana con fechas del mes anterior y siguiente.
  Esas fechas y sus etiquetas aparecen atenuadas, conservando el acceso a las
  sesiones para consultar una semana completa sin cambiar de mes.
  Debajo está **Otros**: «Marcar un día» abre un diálogo con el selector de fecha
  nativo del dispositivo. Permite marcar o desmarcar una fecha pasada o actual
  en morado, sin nombres, notas ni entradas en el historial. Solo se guarda la
  fecha por atleta, también en las copias JSON. No cuenta como sesión ni cambia
  el ciclo, el ritmo o las estadísticas. El calendario mensual muestra una etiqueta por bloque y otra para Otros;
  repetir un bloque el mismo día no duplica su etiqueta. El semanal conserva
  los círculos divididos en segmentos por bloque y Otros.
  Al abrir un bloque desde el diálogo se restablece el orden del historial por
  fecha y se enfoca y resalta esa sesión durante cinco segundos. El calendario
  semanal de Inicio conserva el acceso directo a todas las sesiones de su día.
- **Historial** completo con las cargas, series, repeticiones y notas de cada
  sesión. Las sesiones cerradas se pueden corregir desde el botón del lápiz;
  los abdominales se anotan con series y notas, sin campos de carga ni
  repeticiones. Los registros antiguos conservan sus repeticiones originales.
  El botón de dos papeles, a la izquierda del lápiz, copia esa sesión al
  portapapeles como texto para pegarla donde quieras. Todas usan la misma
  plantilla: fecha y hora, bloque, ejercicios numerados con carga, series y
  repeticiones disponibles, notas y sensaciones si las hay.
- **Sensaciones del entrenamiento**: al terminar se puede escribir una nota
  opcional de hasta 2000 caracteres. Aparece debajo de la cabecera de la sesión
  y antes de los ejercicios en el historial. Se puede corregir con el lápiz y se
  incluye en las copias JSON; dejarla vacía no muestra un apartado adicional.
- **Orden del historial**: el botón cuadrado de flechas junto al título permite
  ver todas las sesiones de la más reciente a la más antigua o al revés. Las
  opciones de bloque A, B, C y D muestran solo ese bloque, con sus sesiones más
  recientes primero. La consulta no altera los registros y vuelve al orden
  inicial al recargar o cambiar de atleta. El cuadrado de flechas contiene un
  selector nativo como el de Ejercicio en Progresión: al tocarlo directamente,
  el dispositivo abre su propio menú de opciones. No usa un menú personalizado
  ni una apertura simulada con JavaScript.
- **Controles al final del registro**: terminar, guardar y vaciar quedan debajo
  de los ejercicios, sin flotar sobre los campos al desplazarse.
- **Resumen directo** con el número de entrenamientos (días distintos, según la
  fecha local) y la última actividad realizada. El selector de atletas usa el
  mismo recuento por días y el texto «entrenamientos» para cada atleta.
  Cerrar varios bloques el mismo día
  cuenta una sola vez en el total y en «Este mes»; cada bloque se conserva por
  separado en el historial. «Ritmo» cuenta días entrenados sin pausas de más de
  siete días entre ellos. Los días marcados como «Otros» no suman entrenamientos.
- **Bloque E · Entreno personalizado**, en dorado y debajo de C y D en móvil.
  Empieza vacío: pulsa **Añadir ejercicio** y escribe su nombre o usa el mismo
  tipo de desplegable que en el resto de la app: **Elegir ya existente** ofrece
  todos los ejercicios y variantes de A–D, aunque todavía no tengan registros,
  además de los nombres creados por el atleta. Se agrupan en orden A, B, C, D y E,
  respetando el orden de la rutina y mostrando cada nombre una sola vez.
  Escribir un nombre nuevo añade
  un ejercicio reutilizable. Progresión muestra cada ejercicio una sola vez y
  reúne sus registros de todos los bloques; hacer press de banca inclinado en E
  suma datos al mismo ejercicio de A. Los ejercicios y el borrador se
  conservan al recargar; para cambiar la selección puedes quitar o añadir filas.
  E aparece en el filtro del historial, en Progresión, en la comparación de
  sesiones y en el calendario. Fondos y Abdominales conservan sus campos
  específicos. El bloque es opcional y no cambia la recomendación entre A–D.
  Utiliza el formato de datos vigente, sin migrar ni borrar los registros previos.
  El dorsal **Entreno X** cuenta días distintos e incluye el día actual: cerrar
  varios bloques hoy no aumenta ese número.
- **Ejercicios extra en A–E**: al pulsar **Añadir ejercicio** puedes escribir un
  nombre nuevo o usar **Elegir ya existente**. Los programados mantienen su bloque
  A–D en el catálogo; todos los añadidos se agrupan en E, independientemente del
  entrenamiento donde los uses. Un mismo nombre comparte referencias, progresión
  y comparación entre bloques, conservando cada registro en su fecha original.
  Las variantes con nombres distintos siguen separadas. Al cerrar, un extra con
  nombre se guarda aunque no tenga cifras: por ejemplo, **Cinta** con la nota
  **3 km**, o **3 km en cinta** como nombre. No añade tonelaje ni inventa un peso
  para el gráfico. Los ejercicios programados sin completar no se añaden al
  historial por tener ya un nombre en la rutina.
  Este cambio evita nuevas omisiones; no reconstruye registros antiguos que ya
  se guardaron sin el extra. La lista de extras no indica en qué fechas se hizo
  cada ejercicio: recuperar una omisión pasada requiere confirmar su fecha y
  corregir esa sesión o una copia, sin añadirlo a otros días por suposición.
- **Copiar la última sesión** del bloque para partir de lo que ya se hizo.
- **Entrenador local**: consulta ejercicios por nombre, compara sus tres últimas
  referencias con fechas y notas, recupera la última sesión del bloque, resume
  las sesiones de los últimos siete o treinta días, o del mes actual, y revisa los
  campos pendientes del borrador. Las coincidencias
  ambiguas ofrecen botones para elegir (por ejemplo, los dos remos). Conserva el
  ejercicio de la conversación para consultas como «¿Y la carga?».
  Su guía conversacional cubre 24 temas: técnica, calentamiento, descansos,
  series, RIR, cargas, recuperación, alternativas, organización, nutrición y
  otros conceptos. Responde según la intención de la pregunta, puede combinar
  hasta tres temas y consulta ejercicios de otros bloques sin cambiar el registro.
  Recuerda temporalmente el objetivo, experiencia, tiempo disponible, días y peso
  corporal que indiques explícitamente. Si describes fatiga o poco margen de
  esfuerzo, no añade repeticiones a la propuesta de progresión. Distingue lo que
  le cuentas de las sesiones guardadas. «He hecho 3×10 con 20,5 kg» permite
  comentar esas series y su esfuerzo sin añadir una sesión. Las opciones para continuar
  y las aclaraciones conservan la pregunta original. Puedes pedir respuestas
  más breves o con más detalle y reiniciar el chat con el botón de su cabecera.
  Prepara propuestas explicadas por ejercicio: repetir referencias, probar una
  repetición más o reducir series. Separa variantes y deja vacíos los campos sin
  referencia; no aumenta automáticamente los kilos ni deduce recuperación o
  ganancias de fuerza de las cifras. Tres referencias iguales son una señal para
  revisar, no un diagnóstico de estancamiento. Ante una consulta sobre dolor
  retira la propuesta pendiente.
  Al aplicar completa solo campos vacíos por defecto; sustituir cifras requiere
  confirmación si ya hay anotaciones. Conserva notas y permite deshacer mientras
  no se haya vuelto a editar el borrador. Si los datos cambian, exige revisar una
  propuesta actualizada. El chat es temporal (máximo 60 mensajes), se reinicia al
  recargar o cambiar de atleta/bloque, y no forma parte de las copias JSON. Al
  cambiar de bloque conserva el objetivo y los datos de contexto del mismo atleta;
  cambiar de atleta o iniciar una conversación nueva los elimina de la memoria.
  Funciona sin conexión mediante reglas locales, sin IA remota ni envío del
  historial. Las propuestas son referencias editables, no prescripciones físicas.
  No contiene un modelo de lenguaje ni entiende cualquier pregunta libre: ante
  dudas sin cobertura pide concretar. [Guía, ejemplos y fuentes](docs/entrenador.md).
- **Instalable y sin conexión**: es una PWA con service worker; una vez abierta
  funciona en el gimnasio aunque no haya cobertura. En Chrome y Edge aparece el
  botón «Instalar» al final de Calendario; en iPhone se añade desde *Compartir → Añadir a
  pantalla de inicio* (Safari no ofrece el botón a la página).
- **Datos locales**: todo se guarda en `localStorage`, sin servidor ni cuentas.
  Al final de Calendario están la descarga y restauración de copias en JSON.
  No hay una opción para borrar el registro completo del atleta.
  La restauración comprueba la estructura antes de sustituir datos y conserva
  el registro anterior si el navegador no permite guardar. Las sesiones
  importadas se ordenan por fecha; al compararlas, los ejercicios omitidos no
  desplazan las cargas de los demás y las variantes se mantienen separadas.

## Acceso

No hay contraseñas ni cuentas: la pantalla de inicio es un selector de atleta,
como el de un televisor. Separa los registros de cada persona en el mismo
dispositivo, pero **no protege los datos** de quien tenga el teléfono
desbloqueado. Si algún día hace falta acceso real, el sitio ya está preparado
para ponerle un proveedor de autenticación delante (Vercel + Auth.js, Clerk,
etc.) sin tocar la interfaz.

Dentro de la misma pestaña no se vuelve a preguntar (`sessionStorage`), así que
recargar a media sesión no echa a nadie fuera.

## Estructura

```
index.html                 documento
assets/styles.css          sistema visual (tokens, retícula, componentes)
assets/app.js              atletas, registro, gráfico e historial
assets/coach-knowledge.js  guía y alias del entrenador sin conexión
assets/boot.js             tema y pantalla inicial antes del primer pintado
assets/icon.svg            icono vectorial
assets/icon-*.png          iconos de la PWA (192, 512 y maskable)
assets/apple-touch-icon.png
assets/manifest.webmanifest
sw.js                      service worker (modo sin conexión)
vercel.json                cabeceras, cleanUrls y redirección de /gim.html
```

Sin dependencias, sin paso de compilación: el sitio es estático.

## Ayuda para desarrollar este proyecto

El proyecto incluye nueve [perfiles de trabajo](docs/desarrollo/README.md)
inspirados en Agency Agents y adaptados a esta aplicación personal. Son pequeñas
guías para que el asistente revise mejor el código, la facilidad de uso, los
datos y el funcionamiento sin conexión. No añaden funciones ni IA a la app,
no necesitan instalar nada y no configuran otros proyectos ni la cuenta.

Puedes pedir los cambios con palabras normales, por ejemplo: «Revisa que no se
pierda lo que anoto al recargar, sin cambiar nada todavía». El asistente elegirá
el perfil adecuado siguiendo `AGENTS.md`. La guía incluye también ejemplos para
seleccionarlos expresamente.

## En local

Hace falta un servidor (las rutas son absolutas y el service worker no funciona
sobre `file://`):

```bash
python3 -m http.server 8000
```

Y abrir <http://localhost:8000>. `localhost` cuenta como contexto seguro, así
que la PWA se puede probar entera.

Al cambiar archivos, sube `VERSION` en `sw.js` para renovar la caché.
El respaldo offline se usa también ante errores HTTP y, cuando ya hay una
copia en caché, tras 3,5 segundos de espera de la red. Visitar otro documento
del sitio no reemplaza la página de la aplicación guardada sin conexión.

Las comprobaciones del entrenador se ejecutan con Node, sin instalar paquetes:

```bash
node tests/coach.test.cjs
node tests/integrity.test.cjs
node tests/entry-editing.test.cjs
node tests/calendar.test.cjs
node tests/training-days.test.cjs
node tests/custom-training.test.cjs
node tests/recommendation.test.cjs
node tests/offline.test.cjs
node tests/navigation.test.cjs
node --check assets/app.js
node --check assets/coach-knowledge.js
node --check assets/boot.js
node --check sw.js
```

Cubren referencias, separación de variantes, consultas, campos pendientes,
conservación de notas, propuestas desactualizadas y deshacer sin pisar ediciones.
También comprueban intención, contexto, preguntas múltiples, cálculos, negaciones
y consultas a ejercicios de otros bloques sin cambiar el registro.
La prueba de navegación cubre las cuatro vistas, el foco, la selección y los
enlaces antiguos a Progresión. El DOM mínimo de la prueba no sustituye la revisión del chat en el navegador.
Las pruebas de integridad usan datos ficticios para comprobar importaciones,
fallos de escritura, migraciones, orden y comparación. Las de offline simulan
el service worker; no sustituyen una prueba de instalación en Safari/iOS.

## Desplegar en Vercel

La aplicación está desplegada en Vercel y el repositorio incluye su configuración
en `vercel.json`. El vínculo local de la CLI vive en `.vercel/` y no se versiona.

Opción A, desde el panel de Vercel: *Add New → Project*, importar este
repositorio y desplegar. La configuración se detecta sola (*Framework preset:
Other*, sin *build command*, *output directory* la raíz).

Opción B, desde la terminal:

```bash
npx vercel link
npx vercel --prod
```

`vercel link` es el paso que crea el vínculo con la cuenta y escribe `.vercel/`
(ignorado por git).

Después de subir a GitHub, comprueba también el despliegue de **Production** en
Vercel: un `git push` correcto no confirma que la web pública se haya actualizado.
El `VERSION` de `/sw.js` en la URL de producción debe coincidir con el del
repositorio. El shell evita la caché HTTP al actualizarse y conserva su caché
offline. Si la aplicación ya estaba abierta, recarga tras el aviso de nueva
versión; el borrador se guarda antes de salir.

## Datos anteriores

El contenido del almacén pasa a la versión 5 para añadir `otherDays`, una lista
de fechas locales (`AAAA-MM-DD`) por atleta para las marcas de Otros. Se conserva
la clave `gim.v3` del navegador y se leen las copias de versiones 3 y 4 con esa
lista vacía cuando no existe. Las nuevas copias indican versión 5; se rechazan
fechas inválidas al importar. La versión 4 añadió `note` a cada sesión: los datos
anteriores conservan sensaciones vacías, y las nuevas se validan como texto y se
limitan a 2000 caracteres.

La primera versión guardaba en la clave `gymData` de `localStorage`, y la
siguiente en `gim.v2`. Al abrir el sitio, lo que haya se convierte al formato
actual (`gim.v3`) y queda como un atleta llamado «Manuel», con su historial y lo
que estuviera anotado a medias. Las claves antiguas se conservan intactas.
