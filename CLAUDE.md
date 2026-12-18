# Laboratorio de Física IB — instrucciones del proyecto

Sitio estático publicado con GitHub Pages (rama `main`, carpeta raíz):
https://fisica-ib-lab.github.io/laboratorio-fisica/

Autor: Guillermo Escalante (profesor de Física IB, PD, NM y NS). Todo en **español**, para alumnos de 16 a 18 años.
El sitio acompaña las fichas del proyecto «Material de trabajo 2027» (carpeta de Drive «Física IB — Materiales»).

## Estructura

- `index.html` — portal tipo PhET: barra lateral izquierda con temas A–E desplegables y sus subtemas (A.1 Cinemática…);
  a la derecha, tarjetas con miniatura, título y referencia a la ficha («A.1 · Ficha 1.3.4–1.3.6»); buscador;
  temas sin simulaciones en gris («próximamente»).
- Enlace fijo en el menú: **«Práctica de past papers»** → https://script.google.com/macros/s/AKfycbxDHmHfbRNaGnRdTrSKG6PamDaMl_wWhwGceZfeOowrxNBUlfYSZgq5N6ZK6btmq1Oo/exec
  (se abre en pestaña nueva; las apps de Apps Script no se pueden incrustar).
- `sims/<codigo>-<nombre>/index.html` — cada simulación es una página aparte con botón para volver al portal.
- `catalogo.js` (o `.json`) — lista de simulaciones que alimenta el portal; añadir una simulación = carpeta nueva + una entrada.
- Sin servidor, sin cuentas, sin guardar datos de alumnos. Debe funcionar en computadora, proyector y celular.

## Diseño (igual que las figuras de las fichas)

- Fondo blanco. Rótulos en «píldora» redondeada: relleno azul muy claro, borde azul, texto azul marino oscuro.
- Colores por función: azul = posición y estructura; **naranja** = desplazamiento; **verde** = velocidad; **rojo** = aceleración y Δv.
- Tipografía Calibri con alternativa métrica Carlito; variables en cursiva; flechas con punta triangular sólida y trazo grueso.
- Coma decimal, unidades del SI, convención de signos: derecha y arriba +, izquierda y abajo −. Nada en inglés.

## Estilo de las animaciones (obligatorio en todas las simulaciones y miniaturas)

Referencia viva: la escena de `sims/A.1-tres-graficas/dibujo.js` (`crearEscena`) y su `miniatura.svg`.
Ilustración plana de montaje de laboratorio, con «un poquito» de detalle y sin recargar.

- **Trazo y relleno:** objetos con contorno oscuro `#1F2A36` de 1,2–1,5 px y rellenos planos, sin degradados ni sombras.
  Metal: claro `#E4E9EF`, brillo `#F6F8FA`, medio `#8A97A6`, oscuro `#5A6B7D`; aparatos electrónicos en pizarra `#2F3E4E`
  con detalle dorado `#E2B045`; cuerpos móviles en azul claro `#B5CFEC` con franja `#2E74B5`; banderín ámbar `#F2B84B`.
- **Mesa de laboratorio:** franja clara `#EFE8DC` (3 px) sobre franja madera `#D3AC84` (5 px) a todo el ancho.
- **Material real de laboratorio:** pista de aluminio con escala grabada, patas niveladoras y tope; carrito de laboratorio
  con topes y ruedas con rayos; sensor genérico (de movimiento, fuerza, puerta fotoeléctrica…) con cable e interfaz con pantalla.
  Sin marcas ni logotipos (nada de «Vernier», «PASCO»…).
- **Movimiento natural:** las ruedas giran sin deslizar (ángulo = recorrido / radio); un elemento decorativo con resorte
  amortiguado (banderín, cable, cuerda) que reacciona al movimiento y se asienta al pausar; pulsos o luz del sensor solo
  mientras se reproduce. Lo decorativo nunca altera la física ni sugiere una fuerza que no existe; respetar
  `prefers-reduced-motion`.
- **Rótulos:** pocos, en gris `#5A6B7D` a 12 px con línea guía corta («sensor de movimiento»); se atenúan si un objeto pasa encima.
  Magnitudes en píldora con su color (verde *v*, rojo *a*, naranja desplazamiento, azul posición).
- **Tamaño:** dibujar a tamaño base y ampliar todo el dibujo hasta 1,5 veces en pantallas altas; en celular se quita lo
  accesorio (interfaz) y se conserva lo esencial.
- **Miniatura del catálogo:** SVG 320 × 200 con el mismo montaje arriba y las gráficas o el resultado abajo.

## Primera simulación: «Un movimiento, tres gráficas» (A.1)

Carrito en una pista con regla (origen y «derecha +»), flechas de v (verde) y a (roja) a escala, panel de valores en vivo
(t, s, v, a, distancia recorrida, desplazamiento); gráficas s–t, v–t y a–t sincronizadas con línea vertical común;
controles: reproducir/pausar, ±0,1 s, velocidad ×0,25–×2, barra de tiempo, clic en gráfica para saltar.

1. **Explorar**: reposo; v constante (+ y −); acelera desde reposo; frena hasta detenerse; carrito cuesta arriba que sube, se
   detiene y vuelve con a constante; auto entre semáforos; corredor de 100 m; tren entre estaciones; ida y vuelta.
   Herramientas: tangente en s–t (= v), secante arrastrable (v media), tangente en v–t (= a), área bajo v–t con signo
   (= Δs) y sin signo (= distancia), área bajo a–t (= Δv), huellas cada 1 s, modo predicción (ocultar y revelar), rótulos por tramo.
2. **Construir**: hasta 6 tramos (duración, a o v constante, s₀, u) con deslizadores; dibujar la v–t arrastrando puntos; tabla resumen.
3. **Practicar** (ejercicios aleatorios, solo corrección inmediata, sin puntaje): movimiento → v–t; s–t → v–t; v–t → a–t;
   calcular desplazamiento y distancia desde v–t (número + unidad, con tolerancia); calcular pendientes; elegir la descripción;
   desafío «iguala la gráfica». Distractores basados en errores típicos; explicación y botón «ver el movimiento».

**Rigor:** cinemática exacta por tramos (aceleración uniforme), s y v continuas. Desde el 20 nov 2026 un tramo puede
traer `j` (a lineal en el tiempo: aceleración no uniforme, también exacta); nivel 3 tiene el caso «Aceleración no uniforme»
(auto cuya a baja de 2 a 0 m s⁻² en 6 s) con dos preguntas guiadas (las ecuaciones de a uniforme no valen; pendientes y áreas sí). Antes de publicar, verificar con código
en todas las situaciones y en 1000 ejercicios aleatorios: pendiente s–t = v, pendiente v–t = a, área v–t = Δs,
área a–t = Δv, distancia = suma de recorridos, respuesta correcta = cálculo.

**Estado (13 nov 2026): simulación completa, pendiente de revisión del profesor.**
Archivos: `dibujo.js` (escena y gráficas), `sim.js` (Explorar niveles 1–3 y Construir), `ejercicios.js` (generador de
13 tipos de ejercicio, sin pantalla) y `practicar.js` (pantalla de Practicar). Herramientas de Explorar: «Pendiente»,
«Área», «Vel. media» (secante arrastrable en la s–t), «Huellas» (cada 1 s) y «Predecir» (oculta las gráficas hasta «Revelar»).
No queda nada pendiente del plan original.
Antes de publicar cambios: `node pruebas/verificar-cinematica.js` y `node pruebas/verificar-ejercicios.js` (0 fallos).
Practicar (20 nov 2026): + «Velocidad media», «Rapidez media» (con cambio de sentido; pistas: la otra media, signo, (u+v)/2)
y «De la a–t a la velocidad» (u ≠ 0; pista si olvida u o el signo del área) → 16 tipos.

## Segunda simulación: «Movimiento de proyectiles» (A.1) — `sims/A.1-proyectiles/`

Montaje: lanzador sujeto al borde de la mesa (ángulo θ, rapidez u, altura h en una varilla con escala), regla sobre la mesa,
bola de acero y bandeja de arena. La escala es la misma en x y en y; la vista se acerca a cada lanzamiento.
Colores: componente horizontal naranja, vertical violeta, velocidad verde, g roja. Cámara lenta por defecto (×0,25).

1. **Explorar**: nivel 1 (lanzamiento horizontal junto a una bola soltada a la vez), nivel 2 (oblicuo desde la mesa, con
   lanzamientos anteriores en gris) y nivel 3 (desde una altura, con comparación **cualitativa** con resistencia del aire:
   la bola «con aire» nunca muestra valores). Cuatro gráficas: x–t, y–t, vx–t, vy–t. Casillas: componentes, velocidad,
   aceleración, huellas cada 0,1 s.
2. **Acierta al blanco** (pestaña Construir): bandeja en una posición al azar que siempre tiene solución en la cuadrícula
   de los deslizadores; intentos marcados; modo «Calcula primero» (rapidez fija).
3. **Practicar**: 15 tipos (calcular, interpretar, gráficas y trayectorias, «coloca la bandeja»), con pista según el error.
   20 nov 2026: + desde una altura con ángulo: tiempo de vuelo (2.º grado, pista de raíz y de «misma altura»), v_y al llegar
   (negativa) y v_y en un instante (con signo); pistas de u vs u_y, signo de s y de a.

Nivel 3 con aire (20 nov 2026): casilla «Fuerzas sobre la bola con aire» → peso F_g y arrastre F_d opuesto a v, desde el
borde y alineadas con el centro; longitudes proporcionales (F_d/F_g = k v²/g), cualitativo, sin valores.
Archivos: `comun/proyectil.js` (física exacta; con aire, Runge–Kutta 4 con k = 0,30 m⁻¹), `comun/graficas.js` (dibujo común
para simulaciones nuevas), `escena.js`, `sim.js`, `ejercicios.js`, `practicar.js`.
Antes de publicar cambios: `node pruebas/verificar-proyectiles.js` y `node pruebas/verificar-ejercicios-proyectiles.js` (0 fallos).
**Estado (13 nov 2026): completa, pendiente de revisión del profesor.** Falta saber a qué apartados de la ficha A.1 corresponde
(la tarjeta dice «A.1 · Proyectiles»).

## Tercera simulación: «Ecuaciones del movimiento y caída libre» (A.1) — `sims/A.1-caida-libre/`

Montaje vertical: varilla con escala, electroimán que suelta la bola o lanzador vertical, puerta fotoeléctrica móvil con
cable e interfaz que muestra los tiempos de paso. Arriba +; s se mide desde el punto de salida (naranja).

**Hecho (13 nov 2026): Explorar**, pendiente de revisión del profesor. Nivel 1 caída desde el reposo (huellas cada 0,1 s
con las distancias 1 : 3 : 5), nivel 2 lanzamiento hacia arriba, nivel 3 tabla de las cuatro ecuaciones del Cuadernillo
(✓/✗ de s, u, v, a, t) con los valores de cada instante sustituidos.
**Hecho (20 nov 2026): «Plantear problemas» y «Practicar»**, pendientes de revisión del profesor.
`problemas.js` (sin pantalla): 10 plantillas con datos al azar (tiempo de caída, velocidad de llegada con signo,
desplazamiento a un tiempo, altura máxima, tiempo de subida, tiempo de vuelo desde un edificio [2.º grado, raíz positiva],
velocidad a un tiempo [puede ser negativa], segundo instante a una altura [2.º grado, raíz mayor], lanzamiento hacia abajo,
g de otro planeta) + en Practicar: puerta fotoeléctrica (v media = L/Δt = velocidad en el instante medio) y «Explica»
(6 preguntas: a en la cumbre, masas distintas, simetría, 1 : 3 : 5, misma rapidez al subir y bajar, pluma y bola con aire).
Cada plantilla trae los cinco valores reales (s, u, v, a, t), papeles (dato/incógnita/no interviene), avisos por error
típico (signo de a, s y u; «se suelta» ⇒ u = 0; v = 0 en la cumbre) y resolución paso a paso.
Plantear (`problemas-ui.js`): 1) papel y valor con signo de cada magnitud (±1 %), 2) ecuación del Cuadernillo (válida = contiene
la incógnita y solo datos; se dice si también servía otra), 3) resultado ±2 % con pista de signo/raíz; «Mostrar los datos» tras
3 intentos y «Ver resolución» tras 2. Esquema propio «no a escala» que solo muestra datos del enunciado (arriba +, s = 0).
Practicar: filtros por grupo, término de instrucción del IB, ±2 % (3 % en la puerta), pistas de signo y unidades.
Verificación: `node pruebas/verificar-problemas-caida.js` (1000 por tipo: las cuatro ecuaciones se cumplen con los cinco
valores, la respuesta coincide con `comun/proyectil.js`, cada ecuación válida despejada da la respuesta; 0 fallos).
Usa `comun/proyectil.js` (θ = 90° o u = 0). Verificación de Explorar: `node pruebas/verificar-caida-libre.js`.
La tarjeta dice «A.1 · Aceleración uniforme» (falta saber los apartados de la ficha).
**Añadidos (20 nov 2026)**, pendientes de revisión: nivel 1 casilla «Bola de espuma (con aire)» (k = 3 m⁻¹, se suelta a la
vez; curvas grises discontinuas en s–t, v–t y a–t hasta la velocidad terminal; sin valores; una pregunta guiada) y
**nivel 4 «Medir g»**: «Soltar y registrar» guarda s (±0,002 m) y t (±0,003 s, con dispersión aleatoria pequeña) al pasar
la bola por la puerta; tabla con t² ± 2tΔt, gráfica s frente a t² con barras de error, recta de mínimos cuadrados y rectas de
pendiente máxima y mínima (primer y último punto) ⇒ g = 2 × pendiente ± (con 1 cifra en la incertidumbre) y si 9,81 queda dentro.
`experimento.js` (sin pantalla); verificación `node pruebas/verificar-experimento-caida.js` (2000 experimentos; 0 fallos).

## Cuarta simulación: «Diagramas de cuerpo libre y segunda ley» (A.2) — `sims/A.2-fuerzas/`

Plan aprobado por el profesor (16 nov 2026). Siete montajes con selector: bloque en la mesa tirado por un dinamómetro
(fuerza constante, que crece poco a poco o que se suelta en 1 s; ángulo opcional), plano inclinado (con velocidad inicial
hacia arriba opcional), persona sobre una balanza en un ascensor (viaje de subida/bajada o aceleración constante, hasta caída
libre), máquina de Atwood con la polea colgada de un dinamómetro (marca 2F_T), bloque con masa colgante, cuerpo colgado de
dos cuerdas con un dinamómetro en cada una, y esfera de acero o vidrio en glicerina o aceite de ricino (Stokes, Re < 1).

Convenciones: símbolos **F_g** (peso), F_N, F_f, F_T, F_H, F_b, F_d con subíndice recto; colores por fuerza en `escena.js`
(`FZ`). **Todas las flechas salen del borde del cuerpo y están alineadas con su centro** (si se prolongan, pasan por el centro),
como en las figuras del profesor; las componentes salen del mismo punto. Dos fuerzas con la misma dirección y sentido sobre
el mismo cuerpo (empuje y arrastre) se separan 5 px para que no se pisen. Igual en el panel «Diagrama de cuerpo libre»
(modelo de partícula). La **fuerza neta va en un recuadro aparte, nunca dentro del diagrama**. Tabla «quién la ejerce → sobre quién».
Rigor: F_f estático = lo necesario para el reposo, ≤ μs F_N; al llegar a v = 0 el bloque se detiene y se vuelve a evaluar
(no retrocede); μd ≤ μs forzado en los controles; F_H sen θ ≤ 0,95 mg (el bloque no se despega).

Archivos: `comun/dinamica.js` (física, sin pantalla), `niveles.js` (situaciones y preguntas, sin pantalla), `escena.js`
(montajes, diagrama, barras, triángulo de fuerzas), `sim.js`.
Verificación: `node pruebas/verificar-dinamica.js` (≈2,4 millones de comprobaciones contra fórmulas analíticas) y
`node pruebas/verificar-niveles-fuerzas.js` (cada situación hace lo que dicen las preguntas y cada respuesta numérica
coincide con lo que mide la simulación). Las dos con 0 fallos antes de publicar.

**Hecho: etapas 1, 2, 3 (16 nov 2026) y 4 (17 nov 2026)**, pendientes de revisión del profesor.
- Etapa 1: los siete montajes en «Laboratorio libre» (selector de montajes y todos los deslizadores).
- Etapa 2: Explorar por niveles (34 preguntas): 1 Equilibrio y primera ley (riel sin rozamiento, velocidad constante con
  rozamiento, ascensor a velocidad constante, dos cuerdas, velocidad terminal); 2 Rozamiento (F_f estático = lo necesario,
  salto de μs F_N a μd F_N, soltar y frenar sin retroceder); 3 Plano y ascensor (normal mg cos θ, sentido del rozamiento,
  ángulo límite, fuerza con ángulo, balanza al arrancar y frenar, caída libre); 4 Sistemas unidos (Atwood, polea con
  dinamómetro, masas iguales, bloque con masa colgante, masa límite). Tarjeta de pregunta en el lateral (en celular, antes
  del montaje): opciones con comentario por error y explicación al acertar; valores con ±2 % calculados con los deslizadores
  actuales, pista y «Ver resolución» tras dos errores. «oculta» esconde el dato que daría la respuesta (μd, μs, ángulo límite).
- Etapa 3 (16 nov 2026): **Construir**, pendiente de revisión del profesor.
  Reto 1 «Diagrama de cuerpo libre» (12 situaciones: bloque en reposo, tirado, después de soltar, quieto/subiendo/bajando
  en el plano, persona en el ascensor que arranca hacia abajo, masa colgante, bloque unido a la masa colgante, dos cuerdas,
  esfera en glicerina, bloque sobre un carrito que acelera). Zona de trabajo con el cuerpo aislado (y el montaje al lado);
  las fichas se arrastran desde el banco (o se tocan) y la flecha se gira y alarga arrastrando su punta (cuadrícula de 5°);
  se quita soltándola sobre el cuerpo, con «Quitar flecha» o Supr. Banco con las siete fuerzas + distractores («fuerza del
  movimiento», «de inercia», «neta» y otros por situación). Las fuerzas correctas salen del modelo en ese instante
  (`construir-corrector.js`), salvo el carrito. Corrección en orden: distractor → sobra/repetida → falta (pista gradual:
  «falta una fuerza» → de contacto/a distancia → cuál) → dirección (±10°). «Ver solución» tras tres intentos.
  Reto 2 «Parejas de tercera ley» (9 preguntas): construir la pareja (quién, sobre quién, tipo, sentido, módulo) con los
  cuatro criterios marcados ✓/✗, y preguntas de opción (peso y normal, choque camión–auto, balanza del ascensor, Atwood).
  Archivos: `construir-datos.js`, `construir-corrector.js` (sin pantalla) y `construir.js`.
  Verificación: `node pruebas/verificar-construir-fuerzas.js` (0 fallos).
  Longitudes (17 nov 2026, pedido del profesor): además de cuáles y su dirección, se corrigen las longitudes, juzgadas a lo
  largo de la dirección correcta: en equilibrio las flechas se compensan (|ΣL| ≤ 25 % de la más larga); si acelera, la suma
  apunta hacia la aceleración (≥ 8 %) y en perpendicular se compensan (≤ 25 %). «Ver solución» dibuja longitudes proporcionales.
- Etapa 4 (17 nov 2026): **Practicar**, pendiente de revisión del profesor. 19 tipos de ejercicio con datos al azar
  (`practicar-ejercicios.js`, sin pantalla) y término de instrucción del IB (Calcula, Determina, Explica): aceleración en la
  mesa, con fuerza oblicua y en el plano; ¿desliza o no? y valor del rozamiento; normal con fuerza oblicua; μd con velocidad
  constante; ángulo límite y μs a partir del ángulo; lectura de la balanza (sube/baja, acelera/frena); Atwood (a, F_T,
  dinamómetro de la polea); masa colgante (a, F_T); tensión en dos cuerdas; constante elástica (figura propia del resorte);
  velocidad terminal y viscosidad; y «Explica» (8 preguntas de razonamiento con comentario por opción). Filtros por grupo.
  Figura = montaje sin fuerzas ni lecturas (`sinLecturas`); al resolverlo se ven las fuerzas. ±2 %, pista (también para
  signo y unidades sin convertir), «Ver resolución» paso a paso tras dos errores. Sin puntaje.
  Verificación: `node pruebas/verificar-practicar-fuerzas.js` (1000 ejercicios por tipo: la respuesta coincide con lo que mide
  el modelo con los mismos datos; 0 fallos).
**Simulación A.2 completa (etapas 1–4)**, pendiente de revisión del profesor.

## Quinta simulación: «Choques, impulso y cantidad de movimiento» (A.2) — `sims/A.2-choques/`

Plan detallado en el doc «Simulación 4 · Choques e impulso (A.2) — descripción detallada» (claude.ai, 3 dic 2026); el profesor
dijo «sigue» sin marcar las decisiones, así que se tomaron las propuestas: modelo con coeficiente de restitución (al alumno no se
le nombra *e*: «Qué tan bien rebota», en %), rozamiento como casilla opcional, nombre «Choques, impulso y cantidad de movimiento»,
tarjeta «A.2 · Ficha 1.3.11–1.3.14». Ficha A.2: 1.3.11 (p, F = Δp/Δt, masa variable), 1.3.12 (impulso, F–t), 1.3.13
(conservación, explosiones; recuadro NS en 2D), 1.3.14 (energía en colisiones).

Física: `comun/choques.js` (sin pantalla). Riel de 0 a 2,00 m; carrito de 0,16 m con parachoques de 0,05 m (sensor de fuerza
incluido) en el lado que choca; masa 0,25–2,00 kg (carrito vacío 0,25 kg + pesas de 0,25 kg que se ven); velocidades −1 a +1 m s⁻¹.
Contacto bilineal exacto: compresión F = kδ, recuperación F = (k/e²)(δ − δres) ⇒ rapidez relativa final = e × inicial, F continua.
Rigidez (dos parachoques en serie): blando 500, medio 2000, rígido 10 000 N m⁻¹ (δmáx ≤ 0,10 m = los dos parachoques en todo el rango).
Velcro: se enganchan en δmáx. Explosión: émbolo k = 1500 N m⁻¹ comprimido √(2E/k) en A, placa rígida en B; pasador fuera en
t = 0,40 s; desde el reposo, en el centro del riel. Tope (montaje «Rebote contra el tope»): cara del sensor en x = 1,92 m, con
parachoques propio; solo elástico/inelástico. Fórmulas exactas: duración (π/2)√(μ/k)(1 + e), Fmáx = Δu√(μk).
Sin rozamiento: solución analítica (`exacta`). Con rozamiento (μ = 0,02, casilla): integrador paso a paso (H = 2 × 10⁻⁵ s,
fuerza de contacto con corrección trapezoidal; puede haber nuevo contacto). Fin: un carrito llega al extremo del riel, se
detienen, 3 s después del choque o 12 s. «F» es siempre la fuerza sobre B (en el tope, la del tope sobre A es −F).
Verificación: `node pruebas/verificar-choques.js` (≈2,6 millones de comprobaciones: p total constante, m dv/dt = F y −F,
área F–t = Δp, velocidades/duración/Fmáx = fórmulas, Ek según el tipo (e², pérdida máxima, +E), continuidad, sin
atravesarse, integrador = exacta, con rozamiento Δp total = impulso del rozamiento; 0 fallos).

Pantalla (`escena.js`, `sim.js`): colores A azul `#2E74B5`, B ámbar `#B06A00` (raya en las gráficas), fuerza de contacto
`#B5367A` desde el borde del cuerpo, cantidad de movimiento `#1F4D78`. Gráficas: v–t (A y B), F–t ampliada alrededor del
contacto (`hMin` nuevo en `comun/graficas.js`, también `fmtH`), p–t o Ek–t (selector; total en trazo grueso). Casillas: área
bajo la F–t (impulso acumulado, con su valor), fuerza media, valores, centro de masa, huellas cada 0,1 s, rozamiento, cámara
lenta en el choque (el contacto dura ≈ 2,5 s en pantalla). Lateral: tabla A | B | total (v, p, Ek), F, impulso hasta ahora,
Δt y Fmáx al terminar, mensaje del estado del choque (la Ek perdida se mide al terminar el contacto) y barras «antes del
choque / ahora» de p y Ek.

**Hecho: etapa 1 (3 dic 2026) — motor físico + Laboratorio libre**, pendiente de revisión del profesor.
**Hecho: etapa 2 (3 dic 2026) — Explorar por niveles**, pendiente de revisión del profesor.
Montajes nuevos en `comun/choques.js`: «arena» (masa variable exacta: arena que cae en vertical a ritmo R en una caja,
hasta 1,5 kg; libre ⇒ p horizontal constante, v = m₀u/m; «mano» ⇒ v = u y F = Ru; empieza a caer en t = 0,30 s) y
«mesa» (NS: mesa de aire 1,2 × 0,6 m vista desde arriba, discos lisos de r = 5 cm, parámetro de impacto b, choque
instantáneo con impulso por la línea de los centros y restitución e). Escena de cada uno en `escena.js`
(`dibujarMesa`, `dibujarTriangulo`: triángulo de cantidades de movimiento). En la mesa, las gráficas son px–t, py–t y el triángulo;
en la arena, v–t, m–t y p–t. Selector de montaje en el laboratorio libre: dos carritos, tope, arena, [NS] mesa de aire.
`niveles.js` (sin pantalla): 7 niveles, 39 preguntas — 1 p y rebote (1.3.11), 2 Impulso (1.3.12; tres rigideces
superpuestas en la F–t, fuerza media, airbag, Fmáx/Fmedia = π/2), 3 Quedan unidos (1.3.13; tercera ley, Δv del ligero),
4 Energía (1.3.14; intercambio de velocidades, rebote del ligero, «Muestre que es elástico», energía en los resortes),
5 Explosiones (p total 0, vA a partir de vB, cociente de Ek = mA/mB, centro de masa quieto), 6 Sistemas (rozamiento:
p baja salvo en el contacto; tope = fuerza externa; arena), 7 [NS] En 2D (py total 0, 90° con masas iguales y elástico,
p_Ay = −p_By, triángulo, < 90° si es inelástico). Claves: «predecir» bloquea Empezar, la barra y las curvas fantasma (y
pone ejes simétricos) hasta responder; «oculta»: 'despues', 'despuesA', 'impulso', 'fuerza' → «?» en tabla, píldoras,
barras «ahora» y curvas cortadas en t1. Corrección: ±2 % (`tol`, `tolAbs`), `errores` con pista propia, signo y unidades.
Verificación: `node pruebas/verificar-niveles-choques.js` (estructura; cada respuesta numérica = lo que mide la
simulación con los valores de la situación y con ~120 variaciones; lo que afirma cada pregunta de opción; 0 fallos) y
`pruebas/verificar-choques.js` con arena y mesa (≈3,3 millones de comprobaciones; 0 fallos).
**Hecho: etapa 3 (4 dic 2026) — Construir**, pendiente de revisión del profesor. `construir-datos.js` (sin pantalla: situaciones,
cuadrículas de arrastre y corrección) y `construir.js` (lienzo `cLienzo` + tarjeta lateral; cada valor también se puede escribir).
Reto 1 «Predice el después» (8): flechas de v′ arrastrables (cuadrícula 0,01 m s⁻¹, ±1,5) y barras p/Ek «antes / tu después»;
corrección en orden p (±5 % o la cuadrícula) → energía según el tipo (elástico: Ek igual; inelástico: separación = % de la
aproximación; velcro: misma v; explosión: Ek = E) → no atravesarse → v (±0,03); la solución sale de `comun/choques.js`;
«Ver el choque en el laboratorio» abre la situación en el laboratorio libre. Reto 2 «Dibuja la F–t» (6, incluye pelota
contra pared y rígido/blando): pulso triangular desde t = 0, se corrige Δt (±3 %), signo y área = Δp (±5 %).
Reto 3 «Parejas de impulsos» (3 dibujos + 3 de opción): F de B sobre A a partir de la de A sobre B (comienzo/final ±4 %,
signo, módulo ±5 %, pico ±5 %). Reto 4 [NS] «Cierra el triángulo» (4: tres de la mesa de aire con pA′ dado y explosión en
tres fragmentos): vector arrastrable (cuadrícula 0,005), módulo ±5 % y dirección ±3°. «Ver solución» (en gris) tras tres intentos.
Verificación: `node pruebas/verificar-construir-choques.js` (soluciones = simulación; la solución en la cuadrícula pasa;
en toda la cuadrícula del reto 1 solo pasa lo que está a ≤ 0,03 de la solución; los errores típicos se detienen en el paso
esperado; 0 fallos).
**Hecho: etapa 4 (4 dic 2026) — Practicar**, pendiente de revisión del profesor. **Simulación completa (etapas 1–4).**
`practicar-ejercicios.js` (sin pantalla): 20 tipos con datos al azar, término de instrucción del IB, `errores` con pista propia
por error típico y `corregir(e, x)` común (±2 %, `tolAbs` para velocidades pequeñas; signo y unidades). Grupos: Cantidad de
movimiento (p con g y km h⁻¹; |Δp| en un rebote; fuerza media del suelo = Δp/Δt + mg; manguera o arena F = (Δm/Δt)v;
rebote oblicuo 2mv cos θ), Impulso (v final con FΔt en ms; área bajo F–t triangular o trapecio; Fmáx = 2|Δp|/Δt;
de F–t a p–t, de opción), Conservación (quedan unidos con signos; de frente dado vA′, datos del simulador; retroceso;
impulso sobre B = −Δp_A), Energía (Ek = p²/2m; Ek perdida; «Muestra que» elástico o no, de opción; explosión con E;
¿es posible? vagones, de opción), Explica (8) y NS · 2D (tercer fragmento; choque oblicuo en la mesa de aire). «Todos» no
incluye NS. `practicar.js`: figuras propias solo con datos del enunciado (carritos, pared o suelo, rebote oblicuo con θ,
gráfica F–t, manguera, arena, vectores). Verificación: `node pruebas/verificar-practicar-choques.js` (1000 por tipo: respuesta =
lo que mide `comun/choques.js` o un cálculo independiente; exacta y a 3 cifras pasan; cada error típico da su pista;
una sola opción correcta y es la que da la simulación; textos sin NaN; 0 fallos).

## Sexta simulación: «Trabajo, energía y potencia» (A.3) — `sims/A.3-energia/`

Plan en el doc «Simulación 5 · Energía y Sankey (A.3) — descripción detallada» (claude.ai, 10 dic 2026); el profesor dijo
«sigue» sin marcar decisiones ⇒ se tomaron las propuestas: nombre «Trabajo, energía y potencia», pista de tramos rectos
(exacta), pelota con aire con valores, Ep desde el tramo horizontal (fija), densidad de energía solo en Practicar.
Falta saber los números de apartado de la ficha A.3 para la tarjeta (ahora dice «A.3 · Trabajo, energía y potencia»).

Física: `comun/energia.js` (sin pantalla). Tres montajes:
- «pista»: rampa de bajada (15–45°, sale 10 cm por debajo de su extremo, altura h), tramo horizontal de 0,80 m (1,10 m con el
  lanzador) y rampa de subida de 1,20 m; carrito de 0,16 m (0,25–1 kg). Por tramos con a constante; rozamiento μ mg cos φ
  (μs = μd); uniones cortas sin pérdida; lanzador = resorte sin masa (MAS exacto con el equilibrio corrido por el rozamiento),
  se separa en la longitud natural; topes: el choque se lleva toda la Ek (térmica «tope»). Sin rozamiento termina al volver
  por segunda vez a v = 0 (`tVuelta`); con rozamiento, al quedar en reposo (+1 s) o a los 20 s.
- «vertical»: pelota (0,05–0,5 kg, u 2–6 m s⁻¹); con aire F_d = C v² con C = 0,015 kg m⁻¹ (la misma pelota para cualquier
  masa; las livianas se frenan más), RK4 de 0,5 ms con la energía disipada integrada a la vez.
- «motor»: rampa de 1,50 m (5–30°), arranque 0,5 s, rapidez constante y frenado (a ≤ 0,8 g(sen θ + μ cos θ) para que la cuerda
  siempre tire) de la marca 0,15 a 1,35 m; F_T = m(a + g sen θ + μ g cos θ), P = F_T v, eléctrica = P/η. Aquí Ep se mide desde
  la salida (E0 = 0; todo sale de la eléctrica).
estado(t): Ek, Ep, Ee (= E_H en pantalla), Eroz, Etope, Eaire, Emotor, Eelec, Eterm, total, W {peso, normal, roz, resorte,
tope, aire, cuerda}, fuerzas (Fg, FN, Ff con signo, Fres, FT, Fd), P, Pe.
Colores de energía (`FORMAS` en `escena.js`): Ek verde, Ep azul, E_H magenta `#B5367A` (como F_H), térmica terracota
(rozamiento `#A8461F`, tope, aire, motor en tonos), eléctrica dorado. Fuerzas con los colores de A.2 (`FZ`), a escala
(6,5 N⁻¹ px; 12 en la pelota), salvo que una fuerza muy pequeña (el rozamiento) se dibuja con 11 px como mínimo.
Verificación: `node pruebas/verificar-energia.js` (≈13 millones de comprobaciones: total = E0 (o E0 + eléctrica), ΣW = ΔEk,
W del peso = −mgΔh, segunda ley, v = ds/dt, continuidad, no sale de la pista, térmica no baja, reposo con |F_f| ≤ μF_N,
rapidez al pie de la rampa y al salir del resorte, misma altura sin rozamiento, tiro vertical, motor: P = Fv, ∫P dt = W =
área F–s, ∫Pe dt = eléctrica, rendimiento ≤ η; 0 fallos).

Pantalla (`escena.js`, `sim.js`): selector de montaje; escena (pista de aluminio con patas, topes, lanzador, sensor de
movimiento con cable e interfaz con mini barras; carrito girado según la pista con ruedas que giran y banderín; cota h,
línea «Ep = 0», píldoras v e y; flechas de fuerza desde el borde; huellas cada 0,1 s; pista teñida donde pasó con
rozamiento); paneles: barras de energía (térmica apilada por origen, total, eléctrica recibida), Sankey en vivo (entrada a la
izquierda, lo que sigue en el sistema a la derecha, lo disipado hacia abajo; escala fija = energía de entrada total;
rendimiento al llegar en el motor) y gráfica con selector (E–t, E–s o E–y, F–s con el área = trabajo, P–t en el motor).
Lateral: controles, lecturas (energías, F_T, P = F_T v, potencia y energía eléctrica) y tabla de trabajos (cada fuerza, ΣW y ΔEk).
**Hecho: etapa 1 (10 dic 2026) — motor físico + laboratorio libre**, pendiente de revisión del profesor.
**Hecho: etapa 2 (11 dic 2026) — Explorar por niveles**, pendiente de revisión del profesor. `niveles.js` (sin pantalla):
6 niveles, 42 preguntas — 1 Energía mecánica (total constante, v = √(2gh), la masa no cuenta, misma altura con otra
rampa, v a 0,10 m, altura máxima del tiro vertical, cumbre), 2 Trabajo (normal = 0, W del peso = mgh, ángulo 90° − θ en
Fs cos θ, no depende del camino, área F–s de la cuerda, W de la cuerda sin rozamiento = ΔEp, W neto = 0 a v constante),
3 Rozamiento (sube menos, total constante, energía disipada en el tramo horizontal y en la rampa con cos θ, v al pie, signo
de W_f, al final todo es térmica = mgh), 4 Resorte (E_H, área del triángulo, v de salida, altura, doble compresión ⇒ ×4,
compresión para llegar a 0,20 m, vuelve a comprimir lo mismo), 5 Potencia (F_T a v constante, P = Fv, potencia mayor al
final del arranque, potencia eléctrica = P/η, rendimiento total = Ep/eléctrica, por qué es menor que η, más rapidez ⇒
más potencia y la misma energía), 6 Aire (tarda más en bajar, vuelve más lento, energía disipada en todo el vuelo y en la
subida —con «medir(sol)»: la respuesta sale de lo que se lee—, se disipa más al subir, la pelota pesada pierde una fracción
mucho menor). Claves: «predecir» bloquea Empezar y la barra y oculta la tercera gráfica; «oculta»: 'cin' (v, Ek), 'alt'
(y o s, Ep), 'elas' (E_H y total), 'term', 'trab' (tabla de trabajos), 'pot' (F_T, P, eléctrica), 'rend' → «?» en tabla,
píldoras, barras, Sankey y medidor; con cualquier clave la tercera gráfica dice «se muestra al resolver la pregunta».
Corrección como en A.2 (±2 %, `tol`, `tolAbs`, `errores` con pista propia, signo y unidades; `valorMedido` con «medir»).
Verificación: `node pruebas/verificar-niveles-energia.js` (estructura; cada respuesta numérica = lo que mide la simulación
con los valores de la situación y con ~120 variaciones; lo que afirma cada pregunta de opción; 0 fallos).
**Hecho: etapa 3 (11 dic 2026) — Construir**, pendiente de revisión del profesor. `construir-datos.js` (sin pantalla) y
`construir.js` (lienzo `cLienzo`; en el reto 2, además, `cEscena` con el montaje en ese instante y sin valores).
Reto 1 «Dibuja el Sankey» (10: lámpara incandescente y LED, motor que levanta una carga, auto, central de gas con densidad de
energía, hervidor, persona que sube una escalera y tres de la simulación —carrito con rozamiento, motor y rampa, lanzador—):
banco de salidas con distractores («energía que desaparece», química en una lámpara, nuclear…), valor de cada flecha
(se escribe o se arrastra la banda; cuadrícula 1 % de la entrada), útil → / disipada ↓ (por defecto «disipada»: no se
sugiere la respuesta) y rendimiento. Corrección en orden: distractor → falta → clasificación → suma = entrada (±2 %) →
cada valor (±máx(0,5 % de la entrada, 3 % del valor)) → rendimiento (±máx(0,5, 2 %); pistas: % disipado, sin ×100, > 100 %).
Reto 2 «Barras de energía» (8, todas de la simulación: mitad de la bajada, después del tramo horizontal, cima con
rozamiento, salida del resorte con y sin rozamiento, cumbre con y sin aire, motor a mitad de la subida): barras «al salir»
fijas y «tu predicción» arrastrables + total apilado; corrección: suma = total o eléctrica (±2,5 %) → barras que deben ser 0
(o no) → cada barra ±3 % del total. Reto 3 «Trabajo como área» (6: comprimir un resorte, estirar uno ya estirado
—trapecio—, fuerza que crece y luego es constante, rozamiento negativo, fuerza oblicua F cos θ, cuerda del motor en tres
escalones): puntos o escalones arrastrables, área sombreada con su valor, corrección signo → forma (±5 % del eje) → W
(±2 %, errores típicos con pista). «Ver solución» tras tres intentos; «Verlo en el laboratorio» abre el montaje
(`abrirLaboratorio(cfg)` en sim.js). Verificación: `node pruebas/verificar-construir-energia.js` (sumas, valores = simulación,
la solución exacta, en la cuadrícula y a 3 cifras pasa, lo que el alumno calcula con los datos redondeados del enunciado
pasa, cada error típico se detiene en su paso; 0 fallos).
**Hecho: etapa 4 (11 dic 2026) — Practicar**, pendiente de revisión del profesor. **Simulación completa (etapas 1–4).**
`practicar-ejercicios.js` (sin pantalla): 23 tipos con datos al azar, término de instrucción del IB, `errores` con pista propia
y `corregir(e, x)` común (±2 %; signo y unidades). Si con los datos sorteados un error típico queda a ≤ 5 % de la respuesta
(p. ej. cos 15° ≈ 1), se sortea de nuevo y, si no, esa pista no se usa. Grupos: Trabajo (Fs cos θ con cuerda oblicua; área
bajo F–s, triángulo o trapecio; trabajo del peso en una rampa con signo), Energía (Ek = p²/2m; E_H con Δx en cm; rapidez
de salida del lanzador; compresión para llegar a una altura), Conservación (rapidez abajo, también con u ≠ 0 en una
montaña rusa; altura máxima; rapidez a una altura; trabajo neto = ΔEk con km h⁻¹), Rozamiento (energía disipada μmgd;
rapidez al pie con rozamiento y cos θ; distancia de frenado; fuerza media de rozamiento), Potencia (P = mgh/t de una grúa;
P = Fv con km h⁻¹; potencia en una cuesta con rozamiento), Rendimiento y Sankey (rendimiento de un motor; energía de entrada
dado η; leer un Sankey: rendimiento o la flecha que falta; masa de combustible con la densidad de energía y η) y Explica (8).
`practicar.js`: figuras propias solo con datos del enunciado (cuerda oblicua, gráfica F–s, rampa, resorte, tiro vertical,
suelo con rozamiento o auto que frena, grúa, motor en la rampa y Sankey con «?» en la flecha que falta).
Verificación: `node pruebas/verificar-practicar-energia.js` (1000 por tipo: respuesta = lo que mide `comun/energia.js`
—lanzador, rampa con y sin rozamiento, tiro vertical, motor— o un cálculo independiente —cinemática, producto escalar,
integral numérica—; exacta y a 3 cifras pasan, un 6 % lejos no; cada error típico da su pista; una sola opción correcta;
textos sin NaN; 0 fallos).

## Séptima simulación: «Movimiento circular» (A.2) — `sims/A.2-circular/`

Plan en el doc «A.2 Movimiento circular — descripción de la simulación» (claude.ai, 18 dic 2026); el profesor dijo «sigue» sin
marcar decisiones ⇒ se tomaron las propuestas: disco en mesa de aire (no tapón: la cuerda nunca quedaría horizontal), auto en
curva y en loma añadidos al plan, F_T para la tensión (T es el período), F_V para la varilla, g = 9,81, √(5gr) marcada
[Con A.3], «Medir μs» al final del nivel 3. Tarjeta «A.2 · Ficha 1.3.15–1.3.17» (cinemática, plano horizontal, plano vertical).
Límites de la ficha: en el plano vertical solo se **pregunta** arriba y abajo; sin curvas peraltadas.

Física: `comun/circular.js` (sin pantalla; vectores [x, y, z] siempre en 3D, z arriba). `simular(cfg)` → `estado(t)` con pos, v, a,
fuerzas, neta, `circular` (si no gira, r y w son null). Montajes:
- «disco»: mesa de aire 2,2 × 1,2 m, sentido ±1, `corte` (instante) ⇒ recta tangente hasta el borde.
- «plataforma»: radio 0,35 m, una o dos monedas (P y Q), ω fija o creciente (0,2 rad s⁻²); umbral (ω²r)² + (αr)² = (μs g)²; al
  deslizar la primera, ω queda fija y F_f = μd mg contra la velocidad relativa (RK4, 0,2 ms); al salir del borde cae 0,08 m. μd ≤ μs − 0,05.
- «curva»: recta 0,7r, media vuelta y recta; si v² > μs g r derrapa con ruedas bloqueadas (recta tangente, a = μd g).
- «conico»: soporte a 1,20 m, θ ≤ 70° (el control de ω se limita), ω² ≤ g/L ⇒ cuelga vertical; solo movimiento estable; `corte` ⇒ parábola.
- «vertical»: tipo rizo | cuerda | varilla; φ desde abajo. Libre: RK4 + suelta en cos φ = (2gr − u²)/(3gr), parábola de duración 4v_z/g
  hasta volver a la circunferencia; u² ≤ 2gr oscila. Rizo: entra y sale por pista horizontal de 1,6r. Varilla: rapidez constante y
  F_V = ma − mg completa (con parte tangencial fuera de arriba y abajo).
- «loma»: arco de ±10° y laderas rectas de 0,3r; rapidez constante. En el borde del arco despega con 0,8 % menos que √(gr):
  `enFranja(v, r)` da esas rapideces y los controles las saltan.
`variacionV(sol, t, giro)`: triángulo de velocidades (|Δv|/Δt → v²/r).
Verificación: `node pruebas/verificar-circular.js` (≈6,7 millones de comprobaciones: ΣF = ma con a también derivada numéricamente,
v tangente, a hacia el centro = v²/r, 4π²mr/T², continuidad al cortar/deslizar/despegar, energía, umbrales, F_f ≤ μs F_N, medio
paso, valores del doc; con errores puestos a propósito la prueba falla; 0 fallos).

Pantalla (`escena.js`, `sim.js`): usa también `../A.2-fuerzas/escena.js` (colores `FZ`, `salida`, `flechasFuerza`; se añade FV `#46525F`).
**Nunca hay una flecha «fuerza centrípeta»**: F_neta va en recuadro aparte con su nota («apunta al centro: hace de fuerza
centrípeta», «no apunta al centro: la rapidez está cambiando»…). Si se ven a y las fuerzas, la flecha de a se corre 10 px (las de fuerza
siguen alineadas con el centro) y los valores de las fuerzas quedan en el diagrama. Paneles: diagrama de cuerpo libre (siempre de
lado; en horizontal, el plano contiene F_neta y el centro queda a la izquierda); variación de v con «Giro en Δt» o, en vertical y
loma, comparación de dos puntos; gráfica con selector (F_neta frente a ω², ω, v, f, r, con límite μs F_N y «Registrar punto»; fuerza
frente a la posición; F_N frente a v en la loma). Botón «Cortar la cuerda/el hilo». Cámara lenta automática según el período, hasta que
el alumno elige la rapidez; los movimientos periódicos se repiten solos.
**Hecho: etapa 1 (18 dic 2026) — motor físico + laboratorio libre**, pendiente de revisión del profesor.
Falta: etapa 2 (Explorar, 6 niveles ≈ 40 preguntas y «Medir μs»), 3 (Construir, 4 retos), 4 (Practicar, 27 tipos).

## Preguntas guiadas en Explorar de A.1 (20 nov 2026) — pendientes de revisión del profesor

Tarjeta común `comun/guia.js` + `comun/guia.css` (arriba del lateral de Explorar, como en A.2): preguntas de opción
(comentario por distractor y explicación) y de valor (±2 %, pista de signo, pista por error típico, «Ver resolución» tras dos
errores); puntos por pregunta, Anterior/Siguiente, «Reiniciar» la situación. «oculta» pone «?» en las lecturas que darían la
respuesta (`guia-oculto`; una `.caja` entera muestra «Se muestra al resolver la pregunta»); lo dibujado en el lienzo se
consulta con `Guia.oculto('pildoras' | 'cotas' | 'pildoraS')`. Las respuestas se calculan con el modelo que se ve (siguen
valiendo si el alumno mueve los deslizadores). Preguntas sin pantalla en `sims/A.1-*/preguntas.js`
(tres gráficas 20, proyectiles 18, caída libre 17). Verificación: `node pruebas/verificar-preguntas-a1.js` (cada opción correcta
comprobada con el modelo, cada valor igual al calculado a mano, resoluciones coherentes con 300 juegos de deslizadores al azar; 0 fallos).

## Materiales para docentes — `materiales/`

`materiales/index.html` (página de venta) muestra las tres piezas incrustadas en filas alternadas (descripción angosta | visor ancho, `ver/?…&incrustado`) y enlaza al visor `materiales/ver/?sub=A.1&doc=alumno|docente|presentacion&p=N`:
fichas como cuaderno (doble página con giro de hoja; una página en celular) y diapositivas como presentación (tira de miniaturas,
las ocultas marcadas «Solución»). Ficha del alumno, versión docente y presentación **completas**, en imágenes WebP con marca de
agua grabada («IB Seven · Física IB» en diagonal y línea de contacto); el profesor quiere que se vean enteras y en alta resolución.
Imágenes y datos en `materiales/<subtema>/` (`datos.js` con páginas, secciones y diapositivas ocultas). Se generan desde los
archivos de «03 Materiales finales/Tema A» con LibreOffice (necesita `libreoffice-math` para las ecuaciones) → PDF → 170 ppp.
Imágenes nuevas: `python3 herramientas/vista-previa.py ARCHIVO.pdf materiales/<código>/<doc>` (WebP con marca «IB Seven · Física IB»
y abajo solo «Muestra · IB Seven», **sin nombres ni Telegram**; las de A.1 se corrigieron así el 17 nov 2026).
El visor carga cada `datos.js` con una etiqueta `<script>` propia en `ver/index.html`; cada material puede definir `volver`,
`accion` (botón amarillo), y en cada documento `marcadas`, `marcaCorta` y `marcaLarga` (por defecto, soluciones ocultas).

**Catálogo (17 nov 2026):** todo el Tema A figura como completo. Cada fila se despliega con lo que trae el subtema
(`materiales/contenido.js`: páginas, apartados, ejemplos, práctica y preguntas tipo examen, sacados de la ficha del alumno final).
«Ver completo» solo en A.1 (objeto `MUESTRA` del script). Añadir un subtema listo = una entrada en `contenido.js`.

**Voz de empresa:** los textos públicos hablan como IB Seven («te enviamos», «escríbenos»), nunca en primera persona del profesor
ni con su nombre.

**Recursos gratuitos «Física NM · Noviembre 2026» — `materiales/noviembre-2026/`** (la antigua `prueba1-noviembre-2026/`
redirige aquí): pestañas Prueba 1A, 1B y 2 sobre un visor incrustado (`ver/?sub=N26-P1A|N26-P1B|N26-P2&doc=presentacion`,
imágenes en `materiales/N26-*`; `?prueba=1a|1b|2` abre una pestaña) y, debajo, un **registro único** con casillas para elegir
qué recibir. El navegador recuerda al docente (`localStorage` «ibseven-registro-recursos»; no usar «ibseven-docente», que
borra `comun/docentes.js`) y marca «ya enviado»; si vuelve, solo pulsa enviar. Recurso nuevo = imágenes con
`herramientas/vista-previa.py` + `datos.js` (secciones por OCR) + una entrada en `RECURSOS` de la página + una fila en la
pestaña «Recursos» de la hoja (nombre idéntico, ID de Drive, nombre del PDF, Activo). El formulario envía a la aplicación web
de Apps Script `herramientas/registro-docentes.gs` (versión 2: una fila por docente en «Registros», junta los PDF en correos
de ≤ 18 MB, aviso al profesor con enlace de WhatsApp; versión 3: `enviarNovedades` diario ≈ 8 a. m. con los recursos publicados después del registro, columna E «Publicado» de «Recursos»); su URL va en `REGISTRO_URL` (hoja «IB Seven · Registros de docentes»
de ibseven.oficial). Anuncio verde «Gratis para docentes» en el portal (vista de docentes) y tarjeta en la página de materiales.

## Fases (revisión del profesor entre cada una)

1. Portal + Explorar (3–4 situaciones). 2. Herramientas de gráficas. 3. Construir. 4. Practicar + desafío.
5. Verificación final, publicación, copia en Drive («03 Materiales finales/Laboratorio») y código QR.

## Publicación

Toda página nueva lleva `<link rel="icon" type="image/png" href="…/favicon.png?v=1">` (ruta relativa a la raíz).

Commits directos a `main` (GitHub Pages publica solo). Mensajes de commit en español.
**Antes de cada commit que se publique: `node herramientas/sellar-version.js`.** Pone `?v=AAAAMMDDhhmm` en todos los .js y .css
locales de las páginas, para que los navegadores descarguen los archivos nuevos en vez de usar la copia guardada (GitHub Pages
deja que el navegador guarde cada archivo unos 10 minutos; con el sello, a lo sumo la página tarda eso en renovarse).
Archivo nuevo de .js o .css enlazado desde una página: el sello se le pone solo al ejecutar el script.
Los alumnos no deben ver respuestas fuera de la corrección del ejercicio que están resolviendo.
