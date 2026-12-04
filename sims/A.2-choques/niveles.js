/* Simulación A.2 · Choques — Explorar por niveles: situaciones preparadas y preguntas guiadas.
   Sin pantalla (también lo cargan las pruebas con node). Siguen los apartados 1.3.11–1.3.14 de la ficha A.2.

   Cada pregunta usa una situación (montaje + valores). Tipos:
     · «opcion»: opciones [texto, ¿correcta?, comentario si se elige]; «explicacion» se muestra al acertar.
     · «valor»: respuesta(par) con los valores que haya en ese momento (si el alumno mueve los deslizadores, la respuesta
       cambia con ellos); ±2 % (o «tolAbs» para valores cercanos a cero); «pista» y «resolucion(par)» tras dos errores.
   «predecir: true»: la reproducción queda bloqueada hasta responder (primero se predice, después se comprueba).
   «oculta»: lo que no se muestra mientras la pregunta no esté resuelta, porque daría la respuesta:
     'despues'  → lecturas, valores y curvas de los dos cuerpos después del comienzo del choque;
     'despuesA' → solo los del cuerpo A (o el disco 1);
     'impulso'  → el impulso y la fuerza media (el área bajo la F–t sigue a la vista);
     'fuerza'   → solo la lectura de la fuerza (la de la mano, con la arena).
   «ajustes: true» abre el cuadro de ajustes porque la pregunta pide mover un control.
   «ver»: casillas que la situación enciende (area, media, cm, huellas, graf3: 'p' | 'Ek', comparar: rigideces superpuestas). */

(function (raiz) {
  'use strict';
  const Ch = raiz.Choques || (typeof require !== 'undefined' ? require('../../comun/choques.js') : null);
  const v = (x) => `<span class="var">${x}</span>`;
  const s_ = (x, s) => `${v(x)}<sub>${s}</sub>`;
  const n = (x, d) => { const r = Math.abs(x) < 0.5 * Math.pow(10, -d) ? 0 : x; return (r < 0 ? '−' : '') + Math.abs(r).toFixed(d).replace('.', ','); };
  const n3 = (x) => { const a = Math.abs(x); return n(x, a >= 100 ? 0 : a >= 10 ? 1 : a >= 1 ? 2 : 3); };
  const ek = `${s_('E', 'k')}`;

  /* ---------- Fórmulas (independientes del simulador; las pruebas las comparan con lo que mide) ---------- */
  const e_ = (p) => p.tipo === 'elastico' ? 1 : p.tipo === 'unidos' ? 0 : p.rebote / 100;
  const F = {
    // dos carritos
    vFin: (p) => { const M = p.mA + p.mB, P = p.mA * p.uA + p.mB * p.uB, du = p.uA - p.uB, e = e_(p); return [(P - p.mB * e * du) / M, (P + p.mA * e * du) / M]; },
    Ek0: (p) => 0.5 * p.mA * p.uA * p.uA + 0.5 * p.mB * p.uB * p.uB,
    Ek1: (p) => { const [a, b] = F.vFin(p); return 0.5 * p.mA * a * a + 0.5 * p.mB * b * b; },
    // tope
    dpTope: (p) => -p.mA * (1 + e_(p)) * p.uA,
    durTope: (p) => Math.PI / 2 * Math.sqrt(p.mA / Ch.RIGIDEZ[p.rigidez]) * (1 + e_(p)),
    // explosión desde el reposo
    vExpl: (p) => { const M = p.mA + p.mB, mu = p.mA * p.mB / M, vr = Math.sqrt(2 * p.E / mu); return [-p.mB / M * vr, p.mA / M * vr]; },
    // arena
    vArena: (p, masaArena) => p.mA * p.uA / (p.mA + masaArena),
    // mesa de aire
    mesa: (p) => {
      const r = Ch.MESA.r, b = p.b / 100, M = p.mA + p.mB, e = e_(p);
      const s = b / (2 * r), c = Math.sqrt(1 - s * s), nn = [c, -s], u1n = p.uA * c;
      const v1n = (p.mA - e * p.mB) / M * u1n, v2n = p.mA * (1 + e) / M * u1n;
      const v1 = [p.uA - u1n * nn[0] + v1n * nn[0], -u1n * nn[1] + v1n * nn[1]], v2 = [v2n * nn[0], v2n * nn[1]];
      return { v1, v2, P1: [p.mA * v1[0], p.mA * v1[1]], P2: [p.mB * v2[0], p.mB * v2[1]], ang: Math.acos(Math.max(-1, Math.min(1, (v1[0] * v2[0] + v1[1] * v2[1]) / (Math.hypot(...v1) * Math.hypot(...v2) || 1)))) * 180 / Math.PI };
    }
  };

  /* ---------- Situaciones ---------- */
  const B = { tipo: 'elastico', rebote: 50, rigidez: 'medio', mA: 0.5, mB: 0.5, uA: 0.6, uB: 0, E: 0.2, R: 0.25, mantener: 'libre', b: 5 };
  const S = (nombre, montaje, par, extra) => Object.assign({ nombre, montaje, par: Object.assign({}, B, par) }, extra || {});
  const SIT = {
    topeResorte: S('Rebote con resorte', 'tope', { tipo: 'elastico', mA: 0.5, uA: 0.6 }),
    topeGoma: S('Rebote con goma', 'tope', { tipo: 'inelastico', rebote: 50, mA: 0.5, uA: 0.6 }),
    topeArea: S('El área bajo la F–t', 'tope', { tipo: 'elastico', mA: 0.5, uA: 0.6 }, { ver: { area: true } }),
    rigideces: S('Tres parachoques', 'tope', { tipo: 'elastico', mA: 1, uA: 0.5, rigidez: 'medio' }, { ver: { comparar: true, area: true } }),
    blando: S('Parachoques blando', 'tope', { tipo: 'elastico', mA: 1, uA: 0.5, rigidez: 'blando' }, { ver: { media: true } }),

    velcro: S('Quedan unidos', 'dos', { tipo: 'unidos', mA: 0.5, mB: 0.5, uA: 0.6, uB: 0 }),
    velcroPesado: S('Carrito pesado contra uno ligero', 'dos', { tipo: 'unidos', mA: 2, mB: 0.25, uA: 0.5, uB: 0 }),
    velcroFrente: S('Choque de frente', 'dos', { tipo: 'unidos', mA: 0.5, mB: 1, uA: 0.6, uB: -0.2 }),

    elasIguales: S('Elástico, masas iguales', 'dos', { tipo: 'elastico', mA: 0.5, mB: 0.5, uA: 0.6, uB: 0 }),
    elasLigero: S('A ligero contra B pesado', 'dos', { tipo: 'elastico', mA: 0.25, mB: 1, uA: 0.6, uB: 0 }),
    elasPesado: S('A pesado contra B ligero', 'dos', { tipo: 'elastico', mA: 1, mB: 0.25, uA: 0.6, uB: 0 }),
    gomaIguales: S('Inelástico, masas iguales', 'dos', { tipo: 'inelastico', rebote: 50, mA: 0.5, mB: 0.5, uA: 0.6, uB: 0 }),
    elasEnergia: S('¿Dónde está la energía?', 'dos', { tipo: 'elastico', mA: 0.5, mB: 0.5, uA: 0.6, uB: 0, rigidez: 'blando' }, { ver: { graf3: 'Ek' } }),

    explIgual: S('Explosión, masas iguales', 'dos', { tipo: 'explosion', mA: 0.5, mB: 0.5, E: 0.2 }),
    explDist: S('Explosión, masas distintas', 'dos', { tipo: 'explosion', mA: 1.5, mB: 0.5, E: 0.2 }),
    explCM: S('El centro de masa', 'dos', { tipo: 'explosion', mA: 1.5, mB: 0.5, E: 0.2 }, { ver: { cm: true } }),

    rozChoque: S('Choque con rozamiento', 'dos', { tipo: 'elastico', mA: 0.5, mB: 0.5, uA: 0.8, uB: 0, rigidez: 'blando' }, { roz: true }),
    arena: S('Arena que cae en el carrito', 'arena', { mA: 0.5, uA: 0.6, R: 0.25, mantener: 'libre' }),
    arenaMano: S('Arena y velocidad constante', 'arena', { mA: 0.5, uA: 0.6, R: 0.25, mantener: 'mano' }),

    mesa: S('Mesa de aire: discos iguales', 'mesa', { tipo: 'elastico', mA: 0.5, mB: 0.5, uA: 0.6, b: 5 }),
    mesaInel: S('Mesa de aire: inelástico', 'mesa', { tipo: 'inelastico', rebote: 50, mA: 0.5, mB: 0.5, uA: 0.6, b: 5 })
  };

  /* ---------- Niveles ---------- */
  const NIVELES = [
    { nombre: 'Cantidad de movimiento y rebote', corto: 'p y rebote', apartado: '1.3.11', preguntas: [
      { sit: 'topeResorte', tipo: 'opcion',
        texto: `Pulsa «Empezar». El carrito A va hacia el tope y rebota. Con la derecha como sentido positivo, ¿qué signo tiene su cantidad de movimiento ${v('p')} antes y después del rebote?`,
        opciones: [
          ['Positivo antes y positivo después.', false, 'Después del rebote el carrito va hacia la izquierda. ¿Qué signo tiene su velocidad?'],
          ['Positivo antes y negativo después.', true],
          ['Negativo antes y positivo después.', false, 'Antes del choque va hacia la derecha, el sentido positivo.'],
          ['No tiene signo: la cantidad de movimiento es una magnitud escalar.', false, `${v('p')} = ${v('mv')} es un vector, con la dirección y el sentido de la velocidad.`]
        ],
        explicacion: `${v('p')} = ${v('mv')} tiene el signo de la velocidad. Antes: ${v('p')} = +${n3(0.5 * 0.6)} kg m s⁻¹; después: ${v('p')} = −${n3(0.5 * 0.6)} kg m s⁻¹. El módulo es el mismo, pero el vector cambió.` },
      { sit: 'topeResorte', tipo: 'valor', unidad: 'kg m s⁻¹', oculta: ['despues', 'impulso'],
        texto: `El parachoques de resorte es elástico: el carrito sale con la misma rapidez con que llega. Calcula la variación de su cantidad de movimiento Δ${v('p')} = ${s_('p', 'final')} − ${s_('p', 'inicial')}, con su signo.`,
        respuesta: F.dpTope,
        pista: `No es cero: la velocidad cambia de +${v('u')} a −${v('u')}. Escribe cada ${v('p')} con su signo y réstalas.`,
        errores: [{ valor: (p) => 0, texto: 'Δp no es cero: aunque la rapidez sea la misma, la velocidad cambió de sentido.' },
          { valor: (p) => -F.dpTope(p), texto: 'Revisa el signo: la variación apunta hacia la izquierda, el sentido negativo.' }],
        resolucion: (p) => `${s_('p', 'inicial')} = ${n3(p.mA)} × ${n3(p.uA)} = ${n3(p.mA * p.uA)} kg m s⁻¹; ${s_('p', 'final')} = ${n3(p.mA)} × (−${n3(p.uA)}) = −${n3(p.mA * p.uA)} kg m s⁻¹.<br>Δ${v('p')} = −${n3(p.mA * p.uA)} − ${n3(p.mA * p.uA)} = <b>${n3(F.dpTope(p))} kg m s⁻¹</b>` },
      { sit: 'topeArea', tipo: 'opcion',
        texto: `La casilla «Área bajo la ${v('F')}–${v('t')}» está activada. Avanza hasta que termine el contacto. ¿Cómo es el área sombreada (el impulso del tope sobre A) comparada con la Δ${v('p')} de la pregunta anterior?`,
        opciones: [
          ['Es igual a Δp, también en el signo.', true],
          ['Es igual a la mitad de Δp, porque el carrito solo se frena hasta parar.', false, 'El tope sigue empujando mientras el resorte se estira de nuevo: actúa durante la frenada y durante la vuelta.'],
          ['No tiene relación con Δp: el área es una fuerza por un tiempo.', false, 'Fuerza por tiempo (N s) tiene las mismas unidades que kg m s⁻¹. Compara los dos números.']
        ],
        explicacion: `Impulso = área bajo la ${v('F')}–${v('t')} = Δ${v('p')} (ecuación A.2.9 de la ficha: ${v('J')} = ${v('F')}Δ${v('t')} = Δ${v('p')}). 1 N s = 1 kg m s⁻¹.` },
      { sit: 'topeGoma', tipo: 'opcion',
        texto: `Ahora el parachoques es de goma: el carrito vuelve solo con el 50 % de la rapidez. Comparado con el rebote con resorte, ¿cómo es el módulo de Δ${v('p')}?`,
        opciones: [
          ['Mayor, porque la goma frena más al carrito.', false, `Calcula los dos: ${v('m')}(${v('u')} + ${v('u')}) frente a ${v('m')}(${v('u')} + 0,5${v('u')}).`],
          ['Menor, porque el carrito vuelve más despacio.', true],
          ['Igual, porque el carrito llega con la misma velocidad.', false, `Δ${v('p')} depende también de cómo sale. Fíjate en la velocidad final.`]
        ],
        explicacion: `|Δ${v('p')}| = ${v('m')}(${v('u')} + ${v('v')}): con resorte ${n3(0.5 * 1.2)} kg m s⁻¹; con goma ${n3(0.5 * 0.9)} kg m s⁻¹. Un rebote «más elástico» necesita más impulso, porque el tope tiene que frenar al carrito y además lanzarlo de vuelta.` },
      { sit: 'topeGoma', tipo: 'opcion',
        texto: `Durante el contacto, ¿la fuerza del tope es la fuerza resultante sobre el carrito?`,
        opciones: [
          ['Sí: el peso y la normal del riel se anulan y no hay rozamiento.', true],
          ['No: hay que sumarle el peso del carrito.', false, 'El peso es vertical y lo anula la normal del riel. En la dirección del movimiento solo actúa el tope.'],
          ['No: también actúa la fuerza del movimiento del carrito.', false, 'No existe una «fuerza del movimiento». Las fuerzas son interacciones con otros cuerpos.']
        ],
        explicacion: `Aquí ${s_('F', 'neta')} = ${s_('F', 'tope')}, así que el área bajo su gráfica es Δ${v('p')}. En una pelota que rebota en el suelo, en cambio, ${s_('F', 'neta')} = ${s_('F', 'suelo')} − ${v('mg')} (error frecuente de la ficha, 1.3.12).` },
      { sit: 'topeGoma', tipo: 'valor', unidad: 'N', oculta: ['despues'],
        texto: `Pulsa «Empezar» y espera a que termine el contacto: la tabla da su duración Δ${v('t')}. Con el 50 % de rebote, calcula la fuerza media que el tope ejerce sobre el carrito.`,
        respuesta: (p) => -F.dpTope(p) / F.durTope(p),
        pista: `${s_('F', 'media')} = |Δ${v('p')}| / Δ${v('t')}, con Δ${v('p')} = ${v('m')}(${v('u')} + 0,5${v('u')}).`,
        resolucion: (p) => `|Δ${v('p')}| = ${n3(p.mA)} × (${n3(p.uA)} + ${n3(p.uA * e_(p))}) = ${n3(-F.dpTope(p))} kg m s⁻¹; Δ${v('t')} = ${n(F.durTope(p), 4)} s.<br>${s_('F', 'media')} = ${n3(-F.dpTope(p))} / ${n(F.durTope(p), 4)} = <b>${n3(-F.dpTope(p) / F.durTope(p))} N</b>` }
    ] },

    { nombre: 'Impulso y tiempo de contacto', corto: 'Impulso', apartado: '1.3.12', preguntas: [
      { sit: 'rigideces', tipo: 'opcion',
        texto: `El mismo carrito rebota contra tres parachoques elásticos: blando, medio (el de color) y rígido (los grises). ¿Cuál da la mayor fuerza máxima?`,
        opciones: [
          ['El blando, porque se deforma más.', false, 'Mira las tres curvas de la gráfica F–t: ¿cuál llega más arriba?'],
          ['El rígido.', true],
          ['Los tres dan la misma, porque el carrito es el mismo.', false, 'El impulso es el mismo, pero la forma del pulso no. Compara las alturas.']
        ],
        explicacion: `El rígido detiene al carrito en menos tiempo, así que la fuerza tiene que ser mayor. El blando alarga el contacto y la fuerza máxima baja.` },
      { sit: 'rigideces', tipo: 'opcion',
        texto: `Ahora compara las áreas bajo las tres curvas. ¿Cómo son?`,
        opciones: [
          ['Iguales: los tres producen la misma Δp.', true],
          ['La del rígido es mayor, porque su fuerza es mayor.', false, 'Más alta, pero más angosta. El área es el impulso, que es igual a Δp.'],
          ['La del blando es mayor, porque dura más.', false, 'Más ancha, pero más baja. El carrito llega y sale igual en los tres casos.']
        ],
        explicacion: `En los tres casos el carrito llega con la misma velocidad y sale con la misma: Δ${v('p')} es igual, así que el impulso (el área) también. Lo que cambia es cómo se reparte en el tiempo.` },
      { sit: 'blando', tipo: 'valor', unidad: 'N', oculta: ['impulso'],
        texto: `Con el parachoques blando, el carrito de 1,0 kg llega a 0,50 m s⁻¹ y sale con la misma rapidez. La casilla «Fuerza media» dibuja el rectángulo de igual área. Mira la duración del contacto en la gráfica y calcula la fuerza media.`,
        respuesta: (p) => -F.dpTope(p) / F.durTope(p),
        pista: `${s_('F', 'media')} = |Δ${v('p')}| / Δ${v('t')}. Lee Δ${v('t')} en la gráfica F–t (desde que empieza hasta que vuelve a cero).`,
        tol: 0.05,
        resolucion: (p) => `|Δ${v('p')}| = ${n3(p.mA)} × 2 × ${n3(p.uA)} = ${n3(-F.dpTope(p))} kg m s⁻¹; Δ${v('t')} = ${n(F.durTope(p), 4)} s.<br>${s_('F', 'media')} = <b>${n3(-F.dpTope(p) / F.durTope(p))} N</b> (se acepta ±5 % por la lectura de la gráfica)` },
      { sit: 'blando', tipo: 'opcion',
        texto: `¿Por qué un airbag reduce las lesiones en un choque?`,
        opciones: [
          ['Reduce la variación de la cantidad de movimiento de la persona.', false, 'La persona pasa de la misma velocidad a cero con o sin airbag: Δp es la misma.'],
          ['Aumenta el tiempo de frenado y reduce la fuerza media.', true],
          ['Reduce el impulso sobre la persona.', false, 'Impulso = Δp, que no cambia. Es como el parachoques blando frente al rígido.'],
          ['Aumenta la masa de la persona.', false, 'La masa no cambia. Piensa en el parachoques blando.']
        ],
        explicacion: `Igual que el parachoques blando: mismo impulso, más tiempo ⇒ menos fuerza media (${s_('F', 'media')} = Δ${v('p')} / Δ${v('t')}). Por lo mismo sirven las zonas de deformación, los cascos y flexionar las rodillas al caer.` },
      { sit: 'blando', tipo: 'opcion',
        texto: `En la gráfica, compara la fuerza máxima con la fuerza media del rectángulo.`,
        opciones: [
          ['La fuerza máxima es mayor que la media.', true],
          ['Son iguales.', false, 'Solo serían iguales si la fuerza fuera constante durante todo el contacto. Mira la forma de la curva.'],
          ['La fuerza media es mayor que la máxima.', false, 'La media nunca puede superar al valor más alto.']
        ],
        explicacion: `La fuerza crece desde cero y vuelve a cero. Por eso la máxima es mayor que la media; aquí, unas 1,6 veces (π/2 para un pulso con forma de medio seno). En una pregunta con gráfica triangular, la máxima es el doble de la media.` }
    ] },

    { nombre: 'Quedan unidos', corto: 'Quedan unidos', apartado: '1.3.13', preguntas: [
      { sit: 'velcro', tipo: 'valor', unidad: 'm s⁻¹', oculta: ['despues'],
        texto: `A (0,50 kg) va a 0,60 m s⁻¹ hacia B (0,50 kg), que está en reposo. Con el velcro, quedan unidos. Calcula su velocidad común después del choque y luego pulsa «Empezar» para comprobarlo.`,
        respuesta: (p) => F.vFin(p)[0],
        pista: `Cantidad de movimiento total antes = después: ${s_('m', 'A')}${s_('u', 'A')} + ${s_('m', 'B')}${s_('u', 'B')} = (${s_('m', 'A')} + ${s_('m', 'B')})${v('v')}.`,
        errores: [{ valor: (p) => p.uA + p.uB, texto: 'Las velocidades no se suman: lo que se conserva es la cantidad de movimiento total.' }],
        resolucion: (p) => `${v('v')} = (${n3(p.mA)} × ${n3(p.uA)} + ${n3(p.mB)} × ${n3(p.uB)}) / (${n3(p.mA)} + ${n3(p.mB)}) = <b>${n3(F.vFin(p)[0])} m s⁻¹</b>` },
      { sit: 'velcro', tipo: 'opcion',
        texto: `Mira la gráfica ${v('F')}–${v('t')} durante el contacto. ¿Cómo es la fuerza de A sobre B comparada con la de B sobre A?`,
        opciones: [
          ['Iguales y opuestas en cada instante.', true],
          ['La de A sobre B es mayor, porque A se movía.', false, 'Las dos curvas son simétricas respecto al eje. Moverse no da más fuerza.'],
          ['Solo son iguales al final del contacto.', false, 'Compara las dos curvas punto a punto.']
        ],
        explicacion: `Tercera ley de Newton: en cada instante ${s_('F', 'AB')} = −${s_('F', 'BA')}, y actúan durante el mismo tiempo. Por eso sus impulsos son iguales y opuestos y la cantidad de movimiento que gana B la pierde A.` },
      { sit: 'velcroPesado', tipo: 'opcion', predecir: true,
        texto: `A tiene 2,0 kg y B solo 0,25 kg (como un camión y un auto pequeño). Antes de pulsar «Empezar»: durante el choque, ¿qué carrito recibe una fuerza mayor?`,
        opciones: [
          ['B, porque es más ligero.', false, 'Lo que es distinto es el efecto de la fuerza, no la fuerza. Pulsa «Empezar» y compara las dos curvas de la F–t.'],
          ['A, porque tiene más masa.', false, 'La masa no da más fuerza en una interacción. Compara las dos curvas de la F–t.'],
          ['Las dos fuerzas son iguales en módulo.', true]
        ],
        explicacion: `Tercera ley: las fuerzas son iguales y opuestas, sean cuales sean las masas (el mosquito y el parabrisas, de la ficha). Ahora pulsa «Empezar» y compruébalo en la gráfica F–t.` },
      { sit: 'velcroPesado', tipo: 'opcion',
        texto: `En el mismo choque, ¿qué carrito cambia más su velocidad?`,
        opciones: [
          ['B, el ligero.', true],
          ['A, el pesado.', false, 'Los dos reciben el mismo impulso. ¿A cuál le cambia más la velocidad un mismo Δp?'],
          ['Los dos igual, porque reciben el mismo impulso.', false, 'Mismo impulso = misma Δp, no misma Δv. Mira la gráfica v–t.']
        ],
        explicacion: `Los dos tienen la misma |Δ${v('p')}|, y Δ${v('v')} = Δ${v('p')} / ${v('m')}: el ligero cambia mucho más su velocidad. Por eso los ocupantes del auto pequeño sufren más en un choque con un camión.` },
      { sit: 'velcroFrente', tipo: 'valor', unidad: 'm s⁻¹', oculta: ['despues'], tolAbs: 0.002,
        texto: `Choque de frente: A (0,50 kg) a +0,60 m s⁻¹ y B (1,0 kg) a −0,20 m s⁻¹. Quedan unidos. Calcula su velocidad (con signo) después del choque.`,
        respuesta: (p) => F.vFin(p)[0],
        pista: `Escribe cada velocidad con su signo: B va hacia la izquierda.`,
        errores: [{ valor: (p) => (p.mA * p.uA - p.mB * p.uB) / (p.mA + p.mB), texto: 'Revisa el signo de la velocidad de B: va hacia la izquierda, así que su p es negativa.' }],
        resolucion: (p) => `${v('v')} = (${n3(p.mA)} × ${n3(p.uA)} + ${n3(p.mB)} × (${n3(p.uB)})) / ${n3(p.mA + p.mB)} = ${n3(p.mA * p.uA + p.mB * p.uB)} / ${n3(p.mA + p.mB)} = <b>${n3(F.vFin(p)[0])} m s⁻¹</b>` },
      { sit: 'velcroFrente', tipo: 'valor', unidad: 'J', oculta: ['despues'],
        texto: `¿Cuánta energía cinética se pierde en ese choque?`,
        respuesta: (p) => F.Ek0(p) - F.Ek1(p),
        pista: `Calcula ${ek} = ½${v('mv')}² de cada carrito antes, y la de los dos juntos después, y réstalas.`,
        resolucion: (p) => `Antes: ½ × ${n3(p.mA)} × ${n3(p.uA)}² + ½ × ${n3(p.mB)} × ${n3(p.uB)}² = ${n3(F.Ek0(p))} J. Después: ½ × ${n3(p.mA + p.mB)} × ${n3(F.vFin(p)[0])}² = ${n3(F.Ek1(p))} J.<br>Se pierden <b>${n3(F.Ek0(p) - F.Ek1(p))} J</b>, que pasan a energía interna del velcro y de los parachoques (y a sonido).` }
    ] },

    { nombre: 'Elástico e inelástico', corto: 'Energía', apartado: '1.3.14', preguntas: [
      { sit: 'elasIguales', tipo: 'opcion', predecir: true,
        texto: `Choque elástico entre carritos iguales; B está en reposo. Antes de pulsar «Empezar»: ¿qué hacen después del choque?`,
        opciones: [
          ['Siguen juntos a la mitad de la velocidad.', false, 'Eso pasa cuando quedan unidos, y entonces se pierde energía cinética. Aquí el choque es elástico.'],
          ['A se detiene y B sale con la velocidad que llevaba A.', true],
          ['A rebota hacia atrás y B apenas se mueve.', false, 'Eso pasaría si B fuera mucho más pesado. Aquí las masas son iguales.']
        ],
        explicacion: `Con masas iguales y choque elástico se intercambian las velocidades: es la única solución que conserva a la vez ${v('p')} y ${ek}. Es el péndulo de Newton. Pulsa «Empezar» para verlo.` },
      { sit: 'elasLigero', tipo: 'opcion', predecir: true,
        texto: `Ahora A (0,25 kg) choca de forma elástica con B (1,0 kg) en reposo. Antes de pulsar «Empezar»: ¿qué hace A después?`,
        opciones: [
          ['Rebota hacia la izquierda.', true],
          ['Se detiene.', false, 'Eso solo pasa con masas iguales. Aquí B es cuatro veces más pesado.'],
          ['Sigue hacia la derecha, más despacio.', false, 'Eso pasa cuando A es el más pesado. Pulsa «Empezar» y míralo.']
        ],
        explicacion: `El ligero rebota en el pesado, como una pelota contra una pared. Con estos valores: ${s_('v', 'A')} = ${n3(F.vFin({ tipo: 'elastico', mA: 0.25, mB: 1, uA: 0.6, uB: 0 })[0])} m s⁻¹ y ${s_('v', 'B')} = ${n3(F.vFin({ tipo: 'elastico', mA: 0.25, mB: 1, uA: 0.6, uB: 0 })[1])} m s⁻¹.` },
      { sit: 'elasPesado', tipo: 'opcion', predecir: true,
        texto: `Al revés: A (1,0 kg) choca de forma elástica con B (0,25 kg) en reposo. Antes de pulsar «Empezar»: ¿qué pasa?`,
        opciones: [
          ['A sigue hacia la derecha, más despacio, y B sale más rápido de lo que iba A.', true],
          ['A se detiene y B sale con la velocidad de A.', false, 'Eso es con masas iguales. Aquí A es cuatro veces más pesado.'],
          ['B sale con la misma velocidad que A, sin que A se frene.', false, 'Entonces aumentaría la cantidad de movimiento total. Algo tiene que perder A.']
        ],
        explicacion: `El pesado apenas se frena y el ligero sale disparado: aquí ${s_('v', 'B')} = ${n3(F.vFin({ tipo: 'elastico', mA: 1, mB: 0.25, uA: 0.6, uB: 0 })[1])} m s⁻¹, más que los 0,60 m s⁻¹ de A (el máximo, con B muy ligero, sería el doble).` },
      { sit: 'elasPesado', tipo: 'valor', unidad: 'J',
        texto: `Comprueba que ese choque es elástico: con las velocidades de la tabla después del choque, calcula la energía cinética total.`,
        respuesta: (p) => F.Ek1(p),
        pista: `${ek} total = ½${s_('m', 'A')}${s_('v', 'A')}² + ½${s_('m', 'B')}${s_('v', 'B')}². Compárala con la de antes: ½ × 1,0 × 0,60² = 0,18 J.`,
        resolucion: (p) => { const [a, b] = F.vFin(p); return `½ × ${n3(p.mA)} × ${n3(a)}² + ½ × ${n3(p.mB)} × ${n3(b)}² = <b>${n3(F.Ek1(p))} J</b>, igual que antes (${n3(F.Ek0(p))} J): el choque es elástico. Así se responde un «Muestre que la colisión es elástica» (M25 TZ2 P2 1(a)).`; } },
      { sit: 'gomaIguales', tipo: 'valor', unidad: 'J',
        texto: `Carritos iguales con parachoques de goma (rebotan al 50 %). Con las velocidades de la tabla, calcula cuánta energía cinética se pierde en el choque.`,
        respuesta: (p) => F.Ek0(p) - F.Ek1(p),
        pista: `${ek} total antes − ${ek} total después, con ${ek} = ½${v('mv')}² de cada carrito.`,
        resolucion: (p) => { const [a, b] = F.vFin(p); return `Antes: ½ × ${n3(p.mA)} × ${n3(p.uA)}² = ${n3(F.Ek0(p))} J. Después: ½ × ${n3(p.mA)} × ${n3(a)}² + ½ × ${n3(p.mB)} × ${n3(b)}² = ${n3(F.Ek1(p))} J.<br>Se pierden <b>${n3(F.Ek0(p) - F.Ek1(p))} J</b>. La cantidad de movimiento total, en cambio, es la misma: ${n3(p.mA * p.uA)} kg m s⁻¹.`; } },
      { sit: 'elasEnergia', tipo: 'opcion',
        texto: `La tercera gráfica muestra ${ek}–${v('t')}. Aunque el choque es elástico, la energía cinética total baja durante el contacto. ¿Dónde está esa energía en ese momento?`,
        opciones: [
          ['Se perdió como calor; al final se recupera de alguna forma.', false, 'Si se convirtiera en energía interna no volvería. Aquí vuelve toda.'],
          ['Está almacenada como energía elástica en los resortes comprimidos.', true],
          ['Pasó al tope del riel.', false, 'En este choque no interviene ningún tope. Fíjate en lo que se comprime.']
        ],
        explicacion: `Durante el contacto, parte de la ${ek} se guarda como energía elástica en los parachoques. En un choque elástico se devuelve toda; en uno inelástico, parte queda como energía interna.` }
    ] },

    { nombre: 'Explosiones', corto: 'Explosiones', apartado: '1.3.13–1.3.14', preguntas: [
      { sit: 'explIgual', tipo: 'opcion',
        texto: `Los carritos están en reposo con un émbolo comprimido entre ellos. Pulsa «Empezar»: a los 0,4 s se quita el pasador. ¿Cuánto vale la cantidad de movimiento total después?`,
        opciones: [
          ['Cero, como antes.', true],
          ['Aumenta, porque los dos carritos se mueven.', false, 'Mira la línea gruesa de la gráfica p–t: las cantidades de movimiento de A y B tienen signos opuestos.'],
          ['Es igual a la de B, porque A va hacia atrás.', false, 'La cantidad de movimiento hacia atrás también cuenta, con signo negativo. Mira la línea gruesa de la p–t.']
        ],
        explicacion: `Las fuerzas del émbolo sobre A y sobre B son internas, iguales y opuestas: ${s_('p', 'A')} + ${s_('p', 'B')} = 0 en todo momento. En una explosión la cantidad de movimiento total no cambia (Practica 1.3.13 (b) de la ficha).` },
      { sit: 'explDist', tipo: 'valor', unidad: 'm s⁻¹', oculta: ['despuesA'],
        texto: `Ahora A tiene 1,5 kg y B 0,50 kg. Pulsa «Empezar» y lee la velocidad de B al final. Sin mirar la de A, calcula la velocidad de A (con signo).`,
        respuesta: (p) => F.vExpl(p)[0],
        pista: `Desde el reposo: ${s_('m', 'A')}${s_('v', 'A')} + ${s_('m', 'B')}${s_('v', 'B')} = 0.`,
        errores: [{ valor: (p) => -F.vExpl(p)[0], texto: 'A sale hacia la izquierda: su velocidad es negativa.' }],
        resolucion: (p) => { const [a, b] = F.vExpl(p); return `${s_('v', 'A')} = −${s_('m', 'B')}${s_('v', 'B')} / ${s_('m', 'A')} = −${n3(p.mB)} × ${n3(b)} / ${n3(p.mA)} = <b>${n3(a)} m s⁻¹</b>`; } },
      { sit: 'explDist', tipo: 'valor', unidad: '', oculta: ['despues'],
        texto: `En la misma explosión, ¿cuánto vale el cociente ${s_('E', 'k,B')} / ${s_('E', 'k,A')}? (Pista: no hace falta saber la energía del émbolo).`,
        respuesta: (p) => p.mA / p.mB,
        pista: `Las dos cantidades de movimiento tienen el mismo módulo, y ${ek} = ${v('p')}² / 2${v('m')}.`,
        errores: [{ valor: (p) => p.mB / p.mA, texto: 'Al revés: con la misma p, tiene más energía el de menor masa.' }, { valor: () => 1, texto: 'La energía no se reparte por igual: depende de la masa.' }],
        resolucion: (p) => `${s_('E', 'k,B')} / ${s_('E', 'k,A')} = (${v('p')}² / 2${s_('m', 'B')}) / (${v('p')}² / 2${s_('m', 'A')}) = ${s_('m', 'A')} / ${s_('m', 'B')} = ${n3(p.mA)} / ${n3(p.mB)} = <b>${n3(p.mA / p.mB)}</b>. El ligero se lleva tres veces más energía.` },
      { sit: 'explDist', tipo: 'opcion',
        texto: `Antes de la explosión no había energía cinética. ¿De dónde sale la que tienen los carritos después?`,
        opciones: [
          ['De la energía elástica del resorte comprimido del émbolo.', true],
          ['De la cantidad de movimiento, que se transforma en energía.', false, 'La cantidad de movimiento total era cero y sigue siendo cero: no se gasta ni se transforma.'],
          ['De la fuerza neta sobre el sistema.', false, 'Sobre el sistema no hay fuerza externa neta: por eso su p total no cambia.']
        ],
        explicacion: `En una explosión la ${ek} total aumenta: sale de energía elástica (aquí, el émbolo) o química (un petardo). La cantidad de movimiento total sigue siendo cero.` },
      { sit: 'explCM', tipo: 'opcion',
        texto: `Con «Centro de masa» activado, pulsa «Empezar». ¿Qué hace el centro de masa de los dos carritos?`,
        opciones: [
          ['Se queda quieto.', true],
          ['Se mueve hacia B, el más ligero.', false, 'Mira el marcador blanco y negro sobre el riel durante toda la explosión.'],
          ['Se mueve hacia A, el más pesado.', false, 'Mira el marcador blanco y negro sobre el riel.']
        ],
        explicacion: `La velocidad del centro de masa es ${s_('p', 'total')} / ${v('M')}. Si la p total no cambia, tampoco cambia la velocidad del centro de masa: aquí era cero y sigue siendo cero.` }
    ] },

    { nombre: '¿Cuándo se conserva p?', corto: 'Sistemas', apartado: '1.3.11 y 1.3.13', preguntas: [
      { sit: 'rozChoque', tipo: 'opcion',
        texto: `Ahora el riel tiene rozamiento. Pulsa «Empezar» y mira la línea gruesa de la gráfica p–t. ¿Qué le pasa a la cantidad de movimiento total?`,
        opciones: [
          ['No cambia nunca, porque los carritos solo chocan entre ellos.', false, 'Mira la línea gruesa: baja antes y después del choque.'],
          ['Disminuye poco a poco, pero casi no cambia durante el choque.', true],
          ['Disminuye de golpe en el choque.', false, 'Fíjate en el instante del choque: la línea gruesa casi no salta.']
        ],
        explicacion: `El rozamiento es una fuerza externa al sistema de los dos carritos, así que la ${v('p')} total disminuye. Durante el contacto, en cambio, casi no cambia.` },
      { sit: 'rozChoque', tipo: 'opcion',
        texto: `¿Por qué la cantidad de movimiento total casi no cambia durante el choque, aunque haya rozamiento?`,
        opciones: [
          ['Porque el rozamiento desaparece mientras los carritos se tocan.', false, 'El rozamiento sigue actuando. Compara cuánto dura el choque con cuánto dura el recorrido.'],
          ['Porque el contacto dura muy poco: el impulso del rozamiento es muy pequeño frente al de los parachoques.', true],
          ['Porque las fuerzas de los parachoques anulan el rozamiento.', false, 'Las fuerzas entre los carritos son internas y se anulan entre sí; no anulan una fuerza externa.']
        ],
        explicacion: `Impulso del rozamiento ≈ ${v('μ')}${v('Mg')}Δ${v('t')}, con un Δ${v('t')} de unas centésimas de segundo; el de los parachoques es mucho mayor. Por eso se usa la conservación de p «justo antes» y «justo después» del choque, aunque haya rozamiento.` },
      { sit: 'topeResorte', tipo: 'opcion',
        texto: `En el rebote contra el tope, ¿se conserva la cantidad de movimiento del carrito?`,
        opciones: [
          ['Sí, porque es un choque elástico.', false, 'Ser elástico se refiere a la energía cinética. La cantidad de movimiento del carrito cambió de signo.'],
          ['No: el tope, fijo a la mesa y a la Tierra, ejerce una fuerza externa sobre el carrito.', true],
          ['Solo se conserva su módulo, y eso basta.', false, 'La conservación es del vector. Aquí cambió de +mv a −mv.']
        ],
        explicacion: `Para el carrito solo, el tope es externo. En el sistema carrito + Tierra sí se conserva: la Tierra recibe la Δ${v('p')} opuesta, pero su velocidad apenas cambia por su enorme masa (Practica 1.3.13 (e)).` },
      { sit: 'arena', tipo: 'opcion', predecir: true,
        texto: `Cae arena verticalmente en el carrito mientras avanza, sin fuerzas horizontales sobre él. Antes de pulsar «Empezar»: ¿qué le pasa a su velocidad?`,
        opciones: [
          ['No cambia, porque nada lo empuja hacia atrás.', false, 'Pulsa «Empezar» y mira la v–t. Piensa en la cantidad de movimiento horizontal de carrito + arena.'],
          ['Disminuye.', true],
          ['Aumenta, porque la arena lo empuja hacia abajo.', false, 'La arena cae en vertical: no tiene cantidad de movimiento horizontal que dar.']
        ],
        explicacion: `La arena llega sin velocidad horizontal: la ${v('p')} horizontal de carrito + arena se conserva y la masa aumenta, así que ${v('v')} = ${s_('m', '0')}${v('u')} / ${v('m')} disminuye. Es la Practica 1.3.11 (c) de la ficha. Pulsa «Empezar» para verlo.` },
      { sit: 'arena', tipo: 'valor', unidad: 'm s⁻¹', oculta: ['despues'],
        texto: `El carrito vacío tiene 0,50 kg y va a 0,60 m s⁻¹ cuando empieza a caer la arena. Calcula su velocidad cuando lleva 0,50 kg de arena.`,
        respuesta: (p) => F.vArena(p, 0.5),
        pista: `${v('p')} horizontal antes = después: ${s_('m', '0')}${v('u')} = (${s_('m', '0')} + ${s_('m', 'arena')})${v('v')}.`,
        resolucion: (p) => `${v('v')} = ${n3(p.mA)} × ${n3(p.uA)} / (${n3(p.mA)} + 0,50) = <b>${n3(F.vArena(p, 0.5))} m s⁻¹</b>` },
      { sit: 'arenaMano', tipo: 'valor', unidad: 'N', oculta: ['fuerza'],
        texto: `Ahora una mano tira del carrito con un dinamómetro para que siga a 0,60 m s⁻¹ mientras cae arena a 0,25 kg s⁻¹. ¿Qué fuerza marca el dinamómetro?`,
        respuesta: (p) => p.R * p.uA,
        pista: `Cada segundo hay que llevar 0,25 kg de arena de 0 a 0,60 m s⁻¹: ${v('F')} = Δ${v('p')}/Δ${v('t')}.`,
        errores: [{ valor: (p) => p.R * 9.81, texto: 'La fuerza vertical de la arena no tiene que ver: la mano tira en horizontal.' }],
        resolucion: (p) => `${v('F')} = Δ${v('p')} / Δ${v('t')} = (Δ${v('m')}/Δ${v('t')}) × ${v('v')} = ${n3(p.R)} × ${n3(p.uA)} = <b>${n3(p.R * p.uA)} N</b>, aunque el carrito no acelere (por eso ${v('F')} = Δ${v('p')}/Δ${v('t')} es más general que ${v('F')} = ${v('ma')}).` }
    ] },

    { nombre: 'Choques en dos dimensiones', corto: 'En 2D', ns: true, apartado: 'NS', preguntas: [
      { sit: 'mesa', tipo: 'opcion',
        texto: `Mesa de aire vista desde arriba: el disco A va hacia la derecha y golpea al disco B, en reposo, de forma oblicua. Antes del choque, ¿cuánto vale la componente ${v('y')} de la cantidad de movimiento total?`,
        opciones: [
          ['Cero: el disco A se mueve solo en la dirección x y el B está quieto.', true],
          ['Es igual a la componente x.', false, 'El disco A se mueve horizontalmente: su velocidad no tiene componente y.'],
          ['No se puede saber hasta que choquen.', false, 'Antes del choque basta con las velocidades iniciales.']
        ],
        explicacion: `${s_('p', 'y')} total = 0 antes y, por la conservación por componentes, también después: las componentes ${v('y')} de los dos discos serán iguales y opuestas.` },
      { sit: 'mesa', tipo: 'opcion', predecir: true,
        texto: `Discos iguales y choque elástico. Antes de pulsar «Empezar»: ¿qué ángulo formarán sus velocidades después del choque?`,
        opciones: [
          ['0°: salen juntos en la misma dirección.', false, 'Eso solo pasaría si quedaran unidos. Pulsa «Empezar» y míralo.'],
          ['90°.', true],
          ['180°: salen en sentidos opuestos.', false, 'Entonces la componente x total sería menor que la de antes. Pulsa «Empezar».']
        ],
        explicacion: `Con masas iguales, ${v('p')} y ${ek} se conservan a la vez solo si las velocidades finales son perpendiculares: el triángulo de cantidades de movimiento es rectángulo (teorema de Pitágoras con ${s_('v', 'A')}² = ${s_('v', 'A')}′² + ${s_('v', 'B')}′²). Lo ves en el billar.` },
      { sit: 'mesa', tipo: 'valor', unidad: 'kg m s⁻¹', oculta: ['despuesA'],
        texto: `Pulsa «Empezar» y lee en la tabla la componente ${s_('p', 'y')} del disco B después del choque. Sin mirar la del disco A, calcula ${s_('p', 'Ay')} después del choque (con signo).`,
        respuesta: (p) => F.mesa(p).P1[1],
        pista: `Antes del choque ${s_('p', 'y')} total = 0, así que después ${s_('p', 'Ay')} + ${s_('p', 'By')} = 0.`,
        errores: [{ valor: (p) => -F.mesa(p).P1[1], texto: 'Revisa el signo: el disco A sale hacia el lado contrario que el disco B.' }],
        resolucion: (p) => `${s_('p', 'Ay')} = −${s_('p', 'By')} = −(${n3(F.mesa(p).P2[1])}) = <b>${n3(F.mesa(p).P1[1])} kg m s⁻¹</b>` },
      { sit: 'mesa', tipo: 'opcion',
        texto: `La tercera gráfica dibuja los vectores cantidad de movimiento. ¿Qué muestra el triángulo?`,
        opciones: [
          [`${s_('p', 'A')}′ + ${s_('p', 'B')}′, puestos uno tras otro, llegan justo a la punta de ${s_('p', 'A')} (antes).`, true],
          [`Los módulos cumplen ${s_('p', 'A')} = ${s_('p', 'A')}′ + ${s_('p', 'B')}′.`, false, 'Se suman los vectores, no los módulos. Mide los lados del triángulo: la suma de dos lados es mayor que el tercero.'],
          ['El disco B se lleva toda la cantidad de movimiento.', false, 'El disco A sigue moviéndose: también tiene cantidad de movimiento después.']
        ],
        explicacion: `La conservación de p en 2D es vectorial: el polígono de las cantidades de movimiento de después se cierra sobre el vector de antes (recuadro NS de 1.3.13).` },
      { sit: 'mesaInel', tipo: 'opcion', predecir: true,
        texto: `Ahora el choque es inelástico (rebote al 50 %), con discos iguales. Antes de pulsar «Empezar»: ¿qué ángulo forman las velocidades después?`,
        opciones: [
          ['Sigue siendo 90°.', false, 'Los 90° salen de conservar también la Ek. Pulsa «Empezar» y mira el triángulo.'],
          ['Menos de 90°.', true],
          ['Más de 90°.', false, 'Para formar más de 90° tendría que ganarse energía cinética. Pulsa «Empezar».']
        ],
        explicacion: `Si se pierde energía cinética, el triángulo ya no es rectángulo y el ángulo entre las velocidades es menor que 90°. Con estos valores: ${n(F.mesa({ tipo: 'inelastico', rebote: 50, mA: 0.5, mB: 0.5, uA: 0.6, b: 5 }).ang, 0)}°.` }
    ] }
  ];

  const api = { SIT, NIVELES, F, e_ };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else raiz.NivelesChoques = api;
})(this);
