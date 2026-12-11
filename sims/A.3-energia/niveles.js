/* Simulación A.3 · Trabajo, energía y potencia — Explorar por niveles: situaciones preparadas y preguntas guiadas.
   Sin pantalla (también lo cargan las pruebas con node).

   Cada pregunta usa una situación (montaje + valores). Tipos:
     · «opcion»: opciones [texto, ¿correcta?, comentario si se elige]; «explicacion» se muestra al acertar.
     · «valor»: respuesta(par) con los valores que haya en ese momento (si el alumno mueve los deslizadores, la respuesta
       cambia con ellos); ±2 % (o «tol»); «pista», «errores» (pista propia por error típico) y «resolucion(par)».
   «predecir: true»: la reproducción queda bloqueada hasta responder (primero se predice, después se comprueba).
   «oculta»: lo que no se muestra mientras la pregunta no esté resuelta, porque daría la respuesta
     (con cualquier clave, la tercera gráfica también se oculta):
       'cin'  → v y Ek            'alt'  → y (o s) y Ep          'elas' → E_H y el total (que es la E_H inicial)
       'term' → energía térmica   'trab' → tabla de trabajos     'pot'  → F_T, P, potencia y energía eléctricas
       'rend' → el rendimiento del Sankey
   «medir(sol)»: en lugar de respuesta(par), cuando la respuesta sale de lo que se lee en la simulación (con aire);
     devuelve { valor, … } y la resolución recibe (par, medida); «errores» con valorMedido(medida).
   «ajustes: true» abre el cuadro de ajustes porque la pregunta pide mover un control.
   Situación: { nombre, montaje, par, graf (tercera gráfica), fuerzas (casilla) }. */

(function (raiz) {
  'use strict';
  const v = (x) => `<span class="var">${x}</span>`;
  const s_ = (x, s) => `${v(x)}<sub>${s}</sub>`;
  const n = (x, d) => { const r = Math.abs(x) < 0.5 * Math.pow(10, -d) ? 0 : x; return (r < 0 ? '−' : '') + Math.abs(r).toFixed(d).replace('.', ','); };
  const n3 = (x) => { const a = Math.abs(x); return n(x, a >= 100 ? 0 : a >= 10 ? 1 : a >= 1 ? 2 : 3); };
  const G = 9.81, RAD = Math.PI / 180;
  const ek = s_('E', 'k'), ep = s_('E', 'p'), eh = s_('E', 'H');
  const sen = (g) => Math.sin(g * RAD), cos = (g) => Math.cos(g * RAD);

  /* ---------- Datos fijos del montaje (los mismos que comun/energia.js; las pruebas lo comprueban) ---------- */
  const L0 = 0.80;          // tramo horizontal con salida en la rampa (m)
  const D_MOTOR = 1.20;     // recorrido del carrito del motor (de la marca 0,15 m a la de 1,35 m)
  const META = 0.20;        // altura que pide la pregunta 4.6 (m)

  /* ---------- Fórmulas (independientes del simulador; las pruebas las comparan con lo que mide) ---------- */
  const F = {
    vPie: (p) => Math.sqrt(2 * G * p.h - 2 * p.mu * G * cos(p.thA) * (p.h / sen(p.thA))),    // al llegar al tramo horizontal
    vAltura: (p, y) => Math.sqrt(2 * G * (p.h - y)),                                          // sin rozamiento
    Wpeso: (p) => p.m * G * p.h,
    Eroz: (p, d, th) => p.mu * p.m * G * cos(th) * d,
    EH: (p) => 0.5 * p.k * p.dx * p.dx,
    vResorte: (p) => p.dx * Math.sqrt(p.k / p.m),
    hResorte: (p) => p.k * p.dx * p.dx / (2 * p.m * G),
    dxPara: (p, h) => Math.sqrt(2 * p.m * G * h / p.k),
    hMax: (p) => p.u * p.u / (2 * G),
    FT: (p) => p.m * G * (sen(p.th) + p.mu * cos(p.th)),
    Wcuerda: (p) => p.m * G * D_MOTOR * (sen(p.th) + p.mu * cos(p.th)),
    rendimiento: (p) => 100 * (p.eta / 100) * sen(p.th) / (sen(p.th) + p.mu * cos(p.th))
  };

  /* ---------- Situaciones ---------- */
  const B = {
    pista: { salida: 'rampa', m: 0.5, h: 0.3, thA: 30, thB: 30, mu: 0, k: 200, dx: 0.06 },
    vertical: { m: 0.1, u: 4, aire: 'no' },
    motor: { m: 0.5, th: 15, mu: 0.05, v: 0.3, eta: 70 }
  };
  const S = (nombre, montaje, par, extra) => Object.assign({ nombre, montaje, par: Object.assign({}, B[montaje], par) }, extra || {});
  const SIT = {
    rampa: S('Rampas sin rozamiento', 'pista', {}),
    rampaPesada: S('El doble de masa', 'pista', { m: 1 }),
    rampaEmpinada: S('Subida más empinada', 'pista', { thB: 45 }),
    vertical: S('Pelota hacia arriba', 'vertical', { m: 0.1, u: 4 }),
    rampaFuerzas: S('Las fuerzas sobre el carrito', 'pista', {}, { fuerzas: true }),
    rampa45: S('Bajada más empinada', 'pista', { thA: 45 }, { fuerzas: true }),
    motorFs: S('La cuerda del motor', 'motor', { mu: 0 }, { graf: 'Fs' }),
    motorSinRoz: S('Motor sin rozamiento', 'motor', { mu: 0 }),
    rozRampa: S('Rampas con rozamiento', 'pista', { mu: 0.1 }),
    resorte: S('Lanzador de resorte', 'pista', { salida: 'resorte', k: 250, dx: 0.05 }, { graf: 'Fs' }),
    resorteDoble: S('El doble de compresión', 'pista', { salida: 'resorte', k: 250, dx: 0.1 }),
    resorteMeta: S('Llegar a 0,20 m', 'pista', { salida: 'resorte', k: 200, dx: 0.05 }),
    motor: S('Motor y rampa', 'motor', {}, { graf: 'Pt' }),
    motorRapido: S('Subir más rápido', 'motor', { v: 0.5 }, { graf: 'Pt' }),
    aire: S('Pelota con aire', 'vertical', { m: 0.05, u: 6, aire: 'si' }),
    airePesada: S('Pelota pesada con aire', 'vertical', { m: 0.5, u: 6, aire: 'si' })
  };

  /* ---------- Niveles ---------- */
  const NIVELES = [
    { nombre: 'Energía mecánica', corto: 'Energía mecánica', preguntas: [
      { sit: 'rampa', tipo: 'opcion',
        texto: `Pulsa «Empezar». Mientras el carrito baja por la rampa, mira la barra «total». ¿Qué le pasa a la energía total?`,
        opciones: [
          ['Aumenta, porque el carrito gana rapidez.', false, `Gana ${ek}, pero pierde la misma cantidad de ${ep}. Mira la barra «total».`],
          ['Disminuye, porque el carrito pierde altura.', false, `Pierde ${ep}, pero gana la misma cantidad de ${ek}. Mira la barra «total».`],
          ['No cambia: la energía potencial gravitatoria se convierte en cinética.', true]
        ],
        explicacion: `Sin rozamiento, ${ek} + ${ep} = constante: la energía mecánica se conserva. Lo que pierde una forma lo gana la otra.` },
      { sit: 'rampa', tipo: 'valor', unidad: 'm s⁻¹', oculta: ['cin'],
        texto: `Sin rozamiento, calcula la rapidez con la que el carrito llega al tramo horizontal. La altura de salida ${v('h')} está en el montaje.`,
        respuesta: (p) => F.vPie(p),
        pista: `Iguala la energía potencial que pierde con la cinética que gana: ${v('mgh')} = ½${v('mv')}².`,
        errores: [{ valor: (p) => Math.sqrt(G * p.h), texto: `Revisa el despeje: de ${v('mgh')} = ½${v('mv')}² sale ${v('v')}² = 2${v('gh')}.` },
          { valor: (p) => 2 * G * p.h, texto: `Ese es ${v('v')}²: falta sacar la raíz cuadrada.` },
          { valor: (p) => p.m * G * p.h, texto: `Esa es la energía (en J), no la rapidez.` }],
        resolucion: (p) => `${v('mgh')} = ½${v('mv')}² ⇒ ${v('v')} = √(2${v('gh')}) = √(2 × 9,81 × ${n3(p.h)}) = <b>${n3(F.vPie(p))} m s⁻¹</b>` },
      { sit: 'rampaPesada', tipo: 'opcion', predecir: true,
        texto: `Ahora el carrito lleva pesas: tiene el doble de masa (1,00 kg) y sale de la misma altura. Antes de pulsar «Empezar»: ¿con qué rapidez llega al tramo horizontal, comparada con la de antes?`,
        opciones: [
          ['El doble.', false, `Tiene el doble de ${ep}, pero también hace falta el doble de energía para la misma rapidez. Pulsa «Empezar».`],
          ['La mitad.', false, 'Pulsa «Empezar» y compara la píldora de la velocidad con la de antes.'],
          ['La misma.', true],
          [`√2 veces mayor.`, false, `Eso pasaría con el doble de altura, no con el doble de masa.`]
        ],
        explicacion: `En ${v('mgh')} = ½${v('mv')}² la masa está en los dos lados y se cancela: ${v('v')} = √(2${v('gh')}) no depende de ${v('m')}. Las energías sí son el doble.` },
      { sit: 'rampaEmpinada', tipo: 'opcion', predecir: true,
        texto: `La rampa de subida ahora tiene 45° (antes, 30°). Sin rozamiento, ¿hasta qué altura subirá el carrito?`,
        opciones: [
          ['Más alto, porque la rampa es más empinada.', false, `La altura la fija la energía, no la forma de la rampa. Pulsa «Empezar».`],
          ['Más bajo, porque le cuesta más subir.', false, `Sube menos distancia por la rampa, pero ¿y la altura? Pulsa «Empezar».`],
          [`A la misma altura de la que salió (${v('h')}).`, true]
        ],
        explicacion: `Al llegar arriba ${ek} = 0, así que toda la energía vuelve a ser ${ep} = ${v('mgh')}: la misma altura, por cualquier camino. Lo que cambia es la distancia recorrida sobre la rampa.` },
      { sit: 'rampa', tipo: 'valor', unidad: 'm s⁻¹', oculta: ['cin'],
        texto: `En la rampa de subida, el carrito pasa por una altura de 0,10 m. ¿Qué rapidez tiene en ese punto?`,
        respuesta: (p) => F.vAltura(p, 0.1),
        pista: `Entre la salida y ese punto, el carrito pierde ${v('mg')}(${v('h')} − 0,10) de energía potencial, que pasa a cinética.`,
        errores: [{ valor: (p) => Math.sqrt(2 * G * 0.1), texto: 'Usa la altura que bajó desde la salida, no la altura a la que está.' },
          { valor: (p) => F.vPie(p), texto: `Esa es la rapidez abajo. A 0,10 m de altura todavía tiene algo de ${ep}.` }],
        resolucion: (p) => `½${v('mv')}² = ${v('mg')}(${v('h')} − 0,10) ⇒ ${v('v')} = √(2 × 9,81 × (${n3(p.h)} − 0,10)) = <b>${n3(F.vAltura(p, 0.1))} m s⁻¹</b>` },
      { sit: 'vertical', tipo: 'valor', unidad: 'm', oculta: ['alt'],
        texto: `La pelota sale hacia arriba con la rapidez ${v('u')} del control. Sin aire, calcula la altura máxima que alcanza.`,
        respuesta: F.hMax,
        pista: `En la cumbre toda la energía cinética inicial es potencial: ½${v('mu')}² = ${v('mgh')}.`,
        errores: [{ valor: (p) => p.u * p.u / G, texto: `Revisa el despeje: ${v('h')} = ${v('u')}² / (2${v('g')}).` },
          { valor: (p) => p.u / G, texto: `Eso es el tiempo de subida (${v('u')}/${v('g')}), no la altura.` }],
        resolucion: (p) => `½${v('mu')}² = ${v('mgh')} ⇒ ${v('h')} = ${v('u')}² / (2${v('g')}) = ${n3(p.u)}² / (2 × 9,81) = <b>${n3(F.hMax(p))} m</b>` },
      { sit: 'vertical', tipo: 'opcion',
        texto: `Detén la pelota en la cumbre (usa ◀ ▶). ¿Cómo está repartida su energía mecánica?`,
        opciones: [
          [`Toda es ${ep}: en la cumbre ${v('v')} = 0.`, true],
          [`La mitad es ${ek} y la mitad ${ep}.`, false, `Eso pasa a la mitad de la altura máxima. Mira la píldora de la velocidad en la cumbre.`],
          [`Toda es ${ek}, porque la pelota sigue en movimiento.`, false, `En la cumbre la pelota se detiene un instante.`]
        ],
        explicacion: `Lanzada en vertical, en la cumbre ${v('v')} = 0 y ${ek} = 0: toda la energía mecánica es ${ep}. (En un tiro oblicuo, en cambio, en la cumbre queda la ${ek} de la velocidad horizontal.)` }
    ] },

    { nombre: 'Trabajo de una fuerza', corto: 'Trabajo', preguntas: [
      { sit: 'rampaFuerzas', tipo: 'opcion',
        texto: `La casilla «Fuerzas» está activada. Mientras el carrito baja por la rampa, ¿cuánto trabajo hace la normal ${s_('F', 'N')}?`,
        opciones: [
          ['Cero: es perpendicular al desplazamiento.', true],
          ['Positivo: empuja al carrito hacia arriba.', false, `La normal no empuja a lo largo de la pista. ¿Qué ángulo forma con el desplazamiento?`],
          [`Negativo: igual al del peso, con signo contrario.`, false, `Mira la tabla de trabajos: el peso sí trabaja, la normal no.`]
        ],
        explicacion: `${v('W')} = ${v('Fs')} cos ${v('θ')} con ${v('θ')} = 90° ⇒ ${v('W')} = 0. Una fuerza perpendicular al movimiento no cambia la energía del cuerpo.` },
      { sit: 'rampaFuerzas', tipo: 'valor', unidad: 'J', oculta: ['trab', 'cin', 'alt'],
        texto: `Calcula el trabajo que hace el peso ${s_('F', 'g')} desde la salida hasta el pie de la rampa (con su signo).`,
        respuesta: F.Wpeso,
        pista: `El trabajo del peso solo depende de cuánto baja el cuerpo: ${s_('W', 'g')} = ${v('mg')}Δ${v('h')} (positivo si baja).`,
        errores: [{ valor: (p) => -F.Wpeso(p), texto: 'Revisa el signo: el peso apunta hacia abajo y el carrito baja, así que su trabajo es positivo.' },
          { valor: (p) => p.m * G * p.h / sen(p.thA), texto: `Usaste la distancia sobre la rampa sin el coseno: el peso no apunta a lo largo de la rampa.` },
          { valor: (p) => G * p.h, texto: 'Falta la masa: el peso es F = mg.' }],
        resolucion: (p) => `${s_('W', 'g')} = ${v('mg')}${v('h')} = ${n3(p.m)} × 9,81 × ${n3(p.h)} = <b>${n3(F.Wpeso(p))} J</b><br>Es la ${ep} que pierde el carrito.` },
      { sit: 'rampaFuerzas', tipo: 'valor', unidad: '°', tol: 0.005, tolAbs: 0.5,
        texto: `Comprueba el resultado anterior con ${v('W')} = ${v('Fs')} cos ${v('θ')}: el carrito recorre ${v('s')} = ${v('h')} / sen ${s_('θ', 'rampa')} a lo largo de la rampa. ¿Qué ángulo ${v('θ')} forman el peso y el desplazamiento?`,
        respuesta: (p) => 90 - p.thA,
        pista: `El peso es vertical; el desplazamiento va a lo largo de la rampa, que está inclinada respecto de la horizontal el ángulo del control.`,
        errores: [{ valor: (p) => p.thA, texto: `Ese es el ángulo de la rampa con la horizontal. El peso es vertical: ¿qué ángulo forma con la rampa?` },
          { valor: (p) => 90 + p.thA, texto: 'El carrito baja: el ángulo entre el peso (hacia abajo) y el desplazamiento es menor que 90°.' }],
        resolucion: (p) => `${v('θ')} = 90° − ${n(p.thA, 0)}° = <b>${n(90 - p.thA, 0)}°</b><br>${v('W')} = ${v('mg')} × (${v('h')} / sen ${n(p.thA, 0)}°) × cos ${n(90 - p.thA, 0)}° = ${v('mgh')}, porque cos(90° − ${v('α')}) = sen ${v('α')}.` },
      { sit: 'rampa45', tipo: 'opcion', predecir: true,
        texto: `Ahora la rampa de bajada tiene 45° y el carrito sale de la misma altura. Antes de pulsar «Empezar»: ¿cómo es el trabajo del peso hasta el pie de la rampa?`,
        opciones: [
          ['Mayor, porque la rampa es más empinada.', false, `El peso es el mismo y el carrito baja la misma altura. Pulsa «Empezar» y mira la tabla de trabajos.`],
          ['Menor, porque el recorrido es más corto.', false, `El recorrido es más corto, pero el ángulo con el peso es menor. Pulsa «Empezar».`],
          ['El mismo.', true]
        ],
        explicacion: `${s_('W', 'g')} = ${v('mg')}Δ${v('h')} no depende del camino: el peso es una fuerza conservativa. Por eso tiene sentido hablar de energía potencial gravitatoria.` },
      { sit: 'motorFs', tipo: 'opcion',
        texto: `En el montaje del motor, pulsa «Empezar». La tercera gráfica es la fuerza de la cuerda ${s_('F', 'T')} frente a la posición ${v('s')}. ¿Qué representa el área sombreada bajo la gráfica?`,
        opciones: [
          ['El trabajo que la cuerda hizo sobre el carrito hasta ese punto.', true],
          ['La potencia del motor.', false, `El área de una ${v('F')}–${v('s')} tiene unidades de N × m = J. ¿Es eso una potencia?`],
          ['La energía cinética del carrito.', false, `Compara el área con la ${ek} de la tabla: no coinciden.`]
        ],
        explicacion: `${v('W')} = área bajo la gráfica ${v('F')}–${v('s')} (también cuando ${v('F')} cambia). Aquí son tres rectángulos: arranque, rapidez constante y frenado.` },
      { sit: 'motorSinRoz', tipo: 'valor', unidad: 'J', oculta: ['trab', 'alt', 'pot'],
        texto: `Sin rozamiento, el motor sube el carrito 1,20 m a lo largo de la rampa (de la marca «salida» a «llegada»), y en las dos marcas el carrito está quieto. Calcula el trabajo total de la cuerda.`,
        respuesta: F.Wcuerda,
        pista: `Al principio y al final ${v('v')} = 0, así que todo el trabajo de la cuerda queda como ${ep}: ${v('W')} = ${v('mg')}Δ${v('h')}, con Δ${v('h')} = 1,20 sen ${v('θ')}.`,
        errores: [{ valor: (p) => p.m * G * D_MOTOR, texto: `1,20 m es la distancia sobre la rampa; la altura que sube es 1,20 sen ${v('θ')}.` },
          { valor: (p) => p.m * G * D_MOTOR * cos(p.th), texto: 'Revisa la altura: es el seno del ángulo, no el coseno.' }],
        resolucion: (p) => `Δ${v('h')} = 1,20 × sen ${n(p.th, 0)}° = ${n3(D_MOTOR * sen(p.th))} m<br>${s_('W', 'T')} = Δ${ep} = ${n3(p.m)} × 9,81 × ${n3(D_MOTOR * sen(p.th))} = <b>${n3(F.Wcuerda(p))} J</b>` },
      { sit: 'motorSinRoz', tipo: 'opcion',
        texto: `Mientras el carrito sube a rapidez constante, ¿cuánto vale el trabajo de la fuerza resultante sobre él?`,
        opciones: [
          ['Cero, porque la energía cinética no cambia.', true],
          ['Es el trabajo de la cuerda, que es la única fuerza que lo hace subir.', false, `También trabaja el peso, en contra. Suma los trabajos de la tabla en ese tramo.`],
          [`Es igual a la ${ep} que gana.`, false, `Esa es la parte que hace la cuerda. El peso hace un trabajo igual y negativo.`]
        ],
        explicacion: `Teorema del trabajo y la energía: ${s_('W', 'neto')} = Δ${ek}. A rapidez constante, Δ${ek} = 0: el trabajo de la cuerda y el del peso se compensan.` }
    ] },

    { nombre: 'Rozamiento y energía disipada', corto: 'Rozamiento', preguntas: [
      { sit: 'rozRampa', tipo: 'opcion', predecir: true,
        texto: `Ahora la pista tiene rozamiento (${v('μ')} = 0,10). Antes de pulsar «Empezar»: ¿hasta qué altura sube el carrito en la otra rampa?`,
        opciones: [
          [`Hasta ${v('h')}, como antes.`, false, `El rozamiento hace un trabajo negativo durante todo el recorrido. Pulsa «Empezar».`],
          [`Menos que ${v('h')}.`, true],
          [`Más que ${v('h')}, porque el rozamiento lo ayuda a frenar en la subida.`, false, `Llegar más alto necesitaría más energía de la que tenía al salir. Pulsa «Empezar».`]
        ],
        explicacion: `Parte de la energía mecánica se convierte en energía térmica (las ruedas, los ejes y la pista se calientan un poco), así que llega con menos ${ep}.` },
      { sit: 'rozRampa', tipo: 'opcion',
        texto: `Mira la barra «total» durante el movimiento con rozamiento. ¿Qué le pasa?`,
        opciones: [
          ['Disminuye, porque el rozamiento destruye energía.', false, `La energía no se destruye. ¿Qué barra crece mientras baja la mecánica?`],
          ['No cambia: la energía mecánica que falta está como energía térmica.', true],
          ['Aumenta, porque se produce calor.', false, `La térmica aparece a costa de la mecánica: mira las dos barras a la vez.`]
        ],
        explicacion: `La energía total se conserva siempre. Lo que no se conserva es la energía mecánica: la «perdida» se disipa como térmica, que ya no vuelve al movimiento.` },
      { sit: 'rozRampa', tipo: 'valor', unidad: 'J', oculta: ['term', 'trab'],
        texto: `Calcula la energía que se disipa la primera vez que el carrito cruza el tramo horizontal (0,80 m).`,
        respuesta: (p) => F.Eroz(p, L0, 0),
        pista: `En el tramo horizontal ${s_('F', 'N')} = ${v('mg')}, así que ${s_('F', 'f')} = ${v('μmg')}; la energía disipada es ${s_('F', 'f')} × distancia.`,
        errores: [{ valor: (p) => p.mu * p.m * G, texto: 'Esa es la fuerza de rozamiento (en N). Multiplícala por la distancia.' },
          { valor: (p) => p.m * G * L0, texto: `Falta el coeficiente ${v('μ')}: el rozamiento es ${v('μ')}${s_('F', 'N')}.` },
          { valor: (p) => -F.Eroz(p, L0, 0), texto: 'La energía disipada es positiva (el trabajo del rozamiento es el que lleva el signo menos).' }],
        resolucion: (p) => `${s_('F', 'f')} = ${v('μmg')} = ${n3(p.mu)} × ${n3(p.m)} × 9,81 = ${n3(p.mu * p.m * G)} N<br>${s_('E', 'disipada')} = ${s_('F', 'f')}${v('d')} = ${n3(p.mu * p.m * G)} × 0,80 = <b>${n3(F.Eroz(p, L0, 0))} J</b>` },
      { sit: 'rozRampa', tipo: 'valor', unidad: 'J', oculta: ['term', 'trab', 'cin'],
        texto: `Ahora en la rampa de bajada: el carrito recorre ${v('d')} = ${v('h')} / sen ${s_('θ', 'rampa')} sobre ella. Calcula la energía disipada en la bajada.`,
        respuesta: (p) => F.Eroz(p, p.h / sen(p.thA), p.thA),
        pista: `En una rampa la normal es ${v('mg')} cos ${v('θ')}, así que ${s_('F', 'f')} = ${v('μmg')} cos ${v('θ')}.`,
        errores: [{ valor: (p) => p.mu * p.m * G * p.h / sen(p.thA), texto: `En la rampa la normal no es ${v('mg')}: es ${v('mg')} cos ${v('θ')}.` },
          { valor: (p) => p.mu * p.m * G * p.h / sen(p.thA) * sen(p.thA), texto: `Revisa la normal: es ${v('mg')} cos ${v('θ')}, no ${v('mg')} sen ${v('θ')}.` }],
        resolucion: (p) => `${v('d')} = ${n3(p.h)} / sen ${n(p.thA, 0)}° = ${n3(p.h / sen(p.thA))} m; ${s_('F', 'f')} = ${v('μmg')} cos ${n(p.thA, 0)}° = ${n3(p.mu * p.m * G * cos(p.thA))} N<br>${s_('E', 'disipada')} = ${n3(p.mu * p.m * G * cos(p.thA))} × ${n3(p.h / sen(p.thA))} = <b>${n3(F.Eroz(p, p.h / sen(p.thA), p.thA))} J</b>` },
      { sit: 'rozRampa', tipo: 'valor', unidad: 'm s⁻¹', oculta: ['cin', 'term', 'trab'],
        texto: `Con el resultado anterior, calcula la rapidez con la que el carrito llega al tramo horizontal.`,
        respuesta: F.vPie,
        pista: `½${v('mv')}² = ${v('mgh')} − (energía disipada en la bajada).`,
        errores: [{ valor: (p) => Math.sqrt(2 * G * p.h), texto: 'Esa sería la rapidez sin rozamiento. Resta la energía disipada en la bajada.' }],
        resolucion: (p) => { const Ed = F.Eroz(p, p.h / sen(p.thA), p.thA); return `½${v('mv')}² = ${n3(p.m * G * p.h)} − ${n3(Ed)} = ${n3(p.m * G * p.h - Ed)} J<br>${v('v')} = √(2 × ${n3(p.m * G * p.h - Ed)} / ${n3(p.m)}) = <b>${n3(F.vPie(p))} m s⁻¹</b>`; } },
      { sit: 'rozRampa', tipo: 'opcion',
        texto: `¿Qué signo tiene el trabajo del rozamiento sobre el carrito?`,
        opciones: [
          ['Negativo: el rozamiento siempre se opone al movimiento.', true],
          ['Positivo cuando baja y negativo cuando sube.', false, `El rozamiento cambia de sentido junto con la velocidad. Mira la tabla de trabajos en la subida y en la bajada.`],
          ['Cero, porque el carrito vuelve al mismo sitio.', false, `Eso vale para el peso, no para el rozamiento: mira la tabla de trabajos.`]
        ],
        explicacion: `${s_('W', 'f')} = ${s_('F', 'f')}${v('d')} cos 180° = −${s_('F', 'f')}${v('d')}, con ${v('d')} la distancia recorrida (no el desplazamiento). Por eso el rozamiento no es una fuerza conservativa.` },
      { sit: 'rozRampa', tipo: 'opcion',
        texto: `Deja que el movimiento termine. ¿Dónde está ahora la energía potencial gravitatoria que tenía el carrito al salir?`,
        opciones: [
          ['Toda se convirtió en energía térmica.', true],
          ['Desapareció: el carrito está quieto.', false, `Mira la barra «total»: no cambió.`],
          [`Sigue siendo ${ep}, porque el carrito no cayó.`, false, `El carrito está en el tramo horizontal, donde ${ep} = 0.`]
        ],
        explicacion: `Al final ${ek} = 0 y ${ep} = 0: toda la energía inicial está como térmica. El diagrama de Sankey lo muestra con una sola flecha hacia abajo.` },
      { sit: 'rozRampa', tipo: 'valor', unidad: 'J', oculta: ['term', 'trab'],
        texto: `Sin leer la barra térmica: ¿cuánta energía térmica se produjo en total desde la salida hasta que el carrito se detuvo?`,
        respuesta: F.Wpeso,
        pista: `No hace falta sumar tramo por tramo: al final el carrito está quieto en el tramo horizontal.`,
        resolucion: (p) => `Al final ${ek} = 0 y ${ep} = 0, así que toda la energía inicial es térmica: ${v('mgh')} = ${n3(p.m)} × 9,81 × ${n3(p.h)} = <b>${n3(F.Wpeso(p))} J</b>` }
    ] },

    { nombre: 'Energía potencial elástica', corto: 'Resorte', preguntas: [
      { sit: 'resorte', tipo: 'valor', unidad: 'J', oculta: ['elas'],
        texto: `El lanzador tiene un resorte de constante ${v('k')} comprimido Δ${v('x')} (los dos están en los controles). Calcula la energía potencial elástica guardada.`,
        respuesta: F.EH,
        pista: `${eh} = ½${v('k')}Δ${v('x')}², con Δ${v('x')} en metros.`,
        errores: [{ valor: (p) => p.k * p.dx * p.dx, texto: 'Falta el ½.' },
          { valor: (p) => 0.5 * p.k * p.dx, texto: 'La compresión va al cuadrado.' },
          { valor: (p) => 0.5 * p.k * (p.dx * 100) ** 2, texto: 'Pasa la compresión a metros.' }],
        resolucion: (p) => `${eh} = ½ × ${n(p.k, 0)} × ${n3(p.dx)}² = <b>${n3(F.EH(p))} J</b>` },
      { sit: 'resorte', tipo: 'opcion',
        texto: `Pulsa «Empezar». La tercera gráfica es la fuerza del resorte ${s_('F', 'H')} frente a la posición del carrito mientras lo empuja. ¿Qué representa el área del triángulo?`,
        opciones: [
          [`El trabajo del resorte sobre el carrito, igual a la ${eh} que tenía.`, true],
          ['La fuerza media del resorte.', false, `El área tiene unidades de N × m = J: es una energía.`],
          ['La rapidez de salida del carrito.', false, 'El área es una energía, no una rapidez. Compárala con la barra elástica inicial.']
        ],
        explicacion: `La fuerza del resorte crece en línea recta con la compresión (${s_('F', 'H')} = ${v('k')}Δ${v('x')}), así que el área es un triángulo: ½ × Δ${v('x')} × ${v('k')}Δ${v('x')} = ½${v('k')}Δ${v('x')}². De ahí sale la fórmula de ${eh}.` },
      { sit: 'resorte', tipo: 'valor', unidad: 'm s⁻¹', oculta: ['cin'],
        texto: `Sin rozamiento, calcula la rapidez con la que el carrito se separa del resorte.`,
        respuesta: F.vResorte,
        pista: `Toda la ${eh} pasa a ${ek}: ½${v('k')}Δ${v('x')}² = ½${v('mv')}².`,
        errores: [{ valor: (p) => p.dx * p.k / p.m, texto: `Revisa el despeje: ${v('v')} = Δ${v('x')}√(${v('k')}/${v('m')}).` },
          { valor: (p) => p.k * p.dx * p.dx / p.m, texto: `Ese es ${v('v')}²: falta la raíz cuadrada.` }],
        resolucion: (p) => `½${v('k')}Δ${v('x')}² = ½${v('mv')}² ⇒ ${v('v')} = Δ${v('x')}√(${v('k')}/${v('m')}) = ${n3(p.dx)} × √(${n(p.k, 0)} / ${n3(p.m)}) = <b>${n3(F.vResorte(p))} m s⁻¹</b>` },
      { sit: 'resorte', tipo: 'valor', unidad: 'm', oculta: ['alt'],
        texto: `¿Hasta qué altura sube el carrito por la rampa?`,
        respuesta: F.hResorte,
        pista: `Al llegar arriba toda la energía es potencial gravitatoria: ½${v('k')}Δ${v('x')}² = ${v('mgh')}.`,
        errores: [{ valor: (p) => p.k * p.dx * p.dx / (p.m * G), texto: 'Revisa el ½ de la energía elástica.' }],
        resolucion: (p) => `${v('h')} = ${v('k')}Δ${v('x')}² / (2${v('mg')}) = ${n(p.k, 0)} × ${n3(p.dx)}² / (2 × ${n3(p.m)} × 9,81) = <b>${n3(F.hResorte(p))} m</b>` },
      { sit: 'resorteDoble', tipo: 'opcion', predecir: true,
        texto: `Ahora el resorte está comprimido el doble (0,10 m en lugar de 0,05 m). Antes de pulsar «Empezar»: ¿cuánto más alto sube el carrito?`,
        opciones: [
          ['El doble de alto.', false, `La energía no es proporcional a Δx. Pulsa «Empezar» y compara.`],
          ['Cuatro veces más alto.', true],
          ['A la misma altura: el resorte es el mismo.', false, 'Con más compresión el resorte guarda más energía. Pulsa «Empezar».'],
          ['√2 veces más alto.', false, 'Pulsa «Empezar» y compara con la altura de la pregunta anterior.']
        ],
        explicacion: `${eh} = ½${v('k')}Δ${v('x')}²: con el doble de compresión hay cuatro veces más energía, y ${v('h')} = ${eh}/(${v('mg')}) también es cuatro veces mayor.` },
      { sit: 'resorteMeta', tipo: 'valor', unidad: 'm', ajustes: true, oculta: ['elas'], tol: 0.02,
        texto: `¿Qué compresión hace falta para que el carrito llegue justo a ${n(META, 2)} m de altura (sin rozamiento)? Calcúlala y compruébala con el control de compresión.`,
        respuesta: (p) => F.dxPara(p, META),
        pista: `½${v('k')}Δ${v('x')}² = ${v('mgh')} ⇒ Δ${v('x')} = √(2${v('mgh')}/${v('k')}).`,
        errores: [{ valor: (p) => 2 * p.m * G * META / p.k, texto: 'Falta sacar la raíz cuadrada.' },
          { valor: (p) => Math.sqrt(p.m * G * META / p.k), texto: 'Revisa el ½ de la energía elástica.' }],
        resolucion: (p) => `Δ${v('x')} = √(2 × ${n3(p.m)} × 9,81 × ${n(META, 2)} / ${n(p.k, 0)}) = <b>${n3(F.dxPara(p, META))} m</b>` },
      { sit: 'resorte', tipo: 'opcion',
        texto: `Deja que el carrito suba, vuelva y llegue otra vez al resorte. Sin rozamiento, ¿cuánto lo comprime al volver?`,
        opciones: [
          ['Lo mismo que al principio.', true],
          ['Menos, porque gastó energía en subir la rampa.', false, `La energía que usó para subir la recuperó al bajar. Mira la barra «total».`],
          ['Más, porque baja de la rampa con más rapidez.', false, 'Baja con la misma rapidez con que subió. Mira cómo termina la animación.']
        ],
        explicacion: `Sin rozamiento la energía mecánica se conserva: ${eh} → ${ek} → ${ep} → ${ek} → ${eh}. Al detenerse en el resorte vuelve a tener toda la ${eh} del principio.` }
    ] },

    { nombre: 'Potencia y rendimiento', corto: 'Potencia', preguntas: [
      { sit: 'motor', tipo: 'valor', unidad: 'N', oculta: ['pot'],
        texto: `En el tramo a rapidez constante, calcula la fuerza que hace la cuerda (hay rozamiento; ${v('μ')} y ${v('θ')} están en los controles).`,
        respuesta: F.FT,
        pista: `A rapidez constante la fuerza resultante es cero: ${s_('F', 'T')} = ${v('mg')} sen ${v('θ')} + ${v('μmg')} cos ${v('θ')}.`,
        errores: [{ valor: (p) => p.m * G * sen(p.th), texto: 'Falta el rozamiento, que también frena al carrito.' },
          { valor: (p) => p.m * G, texto: `La cuerda no levanta todo el peso: solo su componente a lo largo de la rampa, más el rozamiento.` },
          { valor: (p) => p.m * G * (cos(p.th) + p.mu * sen(p.th)), texto: 'Revisa el seno y el coseno: la componente del peso a lo largo de la rampa es mg sen θ.' }],
        resolucion: (p) => `${s_('F', 'T')} = ${n3(p.m)} × 9,81 × (sen ${n(p.th, 0)}° + ${n3(p.mu)} × cos ${n(p.th, 0)}°) = <b>${n3(F.FT(p))} N</b>` },
      { sit: 'motor', tipo: 'valor', unidad: 'W', oculta: ['pot'],
        texto: `Calcula la potencia mecánica que el motor entrega a la cuerda en ese tramo.`,
        respuesta: (p) => F.FT(p) * p.v,
        pista: `${v('P')} = ${v('Fv')}, con la rapidez de subida del control.`,
        errores: [{ valor: (p) => p.m * G * p.v, texto: `Usa la fuerza de la cuerda, no el peso.` },
          { valor: (p) => F.FT(p) / p.v, texto: `${v('P')} = ${v('F')} × ${v('v')}, no ${v('F')} / ${v('v')}.` }],
        resolucion: (p) => `${v('P')} = ${s_('F', 'T')}${v('v')} = ${n3(F.FT(p))} × ${n3(p.v)} = <b>${n3(F.FT(p) * p.v)} W</b>` },
      { sit: 'motor', tipo: 'opcion',
        texto: `La tercera gráfica es la potencia frente al tiempo. ¿Por qué la potencia de la cuerda es mayor al final del arranque que en el tramo a rapidez constante?`,
        opciones: [
          [`Porque para acelerar la cuerda tira más fuerte, y ${v('P')} = ${v('Fv')}.`, true],
          ['Porque al arrancar el rozamiento es mayor.', false, `El rozamiento es el mismo durante todo el recorrido (${v('μ')}${s_('F', 'N')}).`],
          ['Porque el motor todavía está frío.', false, `La gráfica es la potencia de la cuerda, ${s_('F', 'T')}${v('v')}: piensa en la fuerza.`]
        ],
        explicacion: `En el arranque ${s_('F', 'T')} = ${v('ma')} + ${v('mg')} sen ${v('θ')} + ${v('μmg')} cos ${v('θ')}: hay que añadir la fuerza que acelera. Al final del arranque la rapidez ya es la de subida, así que ${v('P')} = ${v('Fv')} es mayor. Al frenar, la cuerda tira menos y la potencia baja.` },
      { sit: 'motor', tipo: 'valor', unidad: 'W', oculta: ['pot'],
        texto: `El motor convierte en trabajo sobre la cuerda el porcentaje de energía eléctrica que indica su control de rendimiento. ¿Qué potencia eléctrica consume en el tramo a rapidez constante?`,
        respuesta: (p) => F.FT(p) * p.v / (p.eta / 100),
        pista: `Rendimiento = potencia útil / potencia de entrada ⇒ potencia de entrada = potencia útil / rendimiento.`,
        errores: [{ valor: (p) => F.FT(p) * p.v * p.eta / 100, texto: 'Así sale menos potencia de la que entrega: invertiste el cociente.' },
          { valor: (p) => F.FT(p) * p.v, texto: 'Esa es la potencia útil. La eléctrica es mayor, porque el motor también se calienta.' }],
        resolucion: (p) => `${s_('P', 'eléctrica')} = ${s_('P', 'útil')} / ${v('η')} = ${n3(F.FT(p) * p.v)} / ${n3(p.eta / 100)} = <b>${n3(F.FT(p) * p.v / (p.eta / 100))} W</b>` },
      { sit: 'motor', tipo: 'valor', unidad: '%', oculta: ['alt', 'rend'], tol: 0.02,
        texto: `Deja que el carrito llegue a la marca. Lee la energía eléctrica recibida y calcula el rendimiento total del sistema: ${ep} ganada / energía eléctrica (en %).`,
        respuesta: F.rendimiento,
        pista: `La ${ep} ganada es ${v('mg')} × 1,20 sen ${v('θ')}. Divídela entre la energía eléctrica de la tabla.`,
        errores: [{ valor: (p) => p.eta, texto: `Ese es el rendimiento del motor solo. Parte del trabajo de la cuerda se disipa en el rozamiento.` }],
        resolucion: (p) => { const Ep = p.m * G * D_MOTOR * sen(p.th), Ee = F.Wcuerda(p) / (p.eta / 100); return `${ep} ganada = ${n3(p.m)} × 9,81 × 1,20 × sen ${n(p.th, 0)}° = ${n3(Ep)} J; energía eléctrica = ${n3(Ee)} J<br>rendimiento = ${n3(Ep)} / ${n3(Ee)} = <b>${n(F.rendimiento(p), 1)} %</b>`; } },
      { sit: 'motor', tipo: 'opcion',
        texto: `¿Por qué el rendimiento total es menor que el del motor?`,
        opciones: [
          ['Porque parte del trabajo de la cuerda se disipa en el rozamiento.', true],
          ['Porque al final el carrito tiene energía cinética.', false, 'Al llegar a la marca el carrito está quieto: Ek = 0.'],
          ['Porque la energía eléctrica se destruye en el cable.', false, 'La energía no se destruye; mira las flechas del Sankey.']
        ],
        explicacion: `El Sankey tiene dos flechas hacia abajo: la térmica en el motor (lo que no convierte en trabajo) y la del rozamiento. Solo la ${ep} ganada es útil.` },
      { sit: 'motorRapido', tipo: 'opcion', predecir: true,
        texto: `Ahora el motor sube el carrito a 0,50 m s⁻¹ (antes, 0,30 m s⁻¹), con lo demás igual. Antes de pulsar «Empezar»: ¿qué cambia?`,
        opciones: [
          ['Más potencia y la misma energía eléctrica en total.', true],
          ['Más potencia y más energía eléctrica en total.', false, `Al final la ${ep} ganada y la energía disipada son las mismas. Pulsa «Empezar» y compara la energía eléctrica.`],
          ['La misma potencia, pero tarda menos.', false, `${v('P')} = ${v('Fv')}: con más rapidez y la misma fuerza, ¿qué pasa con ${v('P')}?`]
        ],
        explicacion: `El trabajo total de la cuerda es Δ${ep} + energía disipada (al llegar, ${v('v')} = 0), y no depende de la rapidez; la energía eléctrica tampoco. Pero se hace en menos tiempo: más potencia (${v('P')} = Δ${v('W')}/Δ${v('t')}).` }
    ] },

    { nombre: 'Resistencia del aire', corto: 'Aire', preguntas: [
      { sit: 'aire', tipo: 'opcion', predecir: true,
        texto: `La pelota es liviana (0,05 kg) y ahora hay resistencia del aire. Antes de pulsar «Empezar»: ¿tarda más en subir o en bajar?`,
        opciones: [
          ['Lo mismo, como sin aire.', false, 'Sin aire la subida y la bajada son simétricas. Con aire, piensa en la rapidez de cada tramo. Pulsa «Empezar».'],
          ['Tarda más en subir.', false, 'Pulsa «Empezar» y compara los tiempos (mira la E–t o la barra de tiempo).'],
          ['Tarda más en bajar.', true]
        ],
        explicacion: `Al subir, el aire y el peso apuntan hacia abajo y frenan juntos; al bajar, el aire se opone al peso. Además, en cada altura la pelota baja más despacio de lo que subió.` },
      { sit: 'aire', tipo: 'opcion',
        texto: `¿Con qué rapidez vuelve la pelota al punto de lanzamiento?`,
        opciones: [
          ['Con la misma rapidez con la que salió.', false, `Mira la ${ek} al final: no es la de la salida.`],
          ['Con menos rapidez: parte de la energía se disipó en el aire.', true],
          ['Con más rapidez, porque al bajar el peso la acelera.', false, 'El peso ya hizo un trabajo negativo al subir; al bajar lo devuelve, pero el aire resta en los dos tramos.']
        ],
        explicacion: `El trabajo del aire es negativo en la subida y en la bajada. La energía disipada es la diferencia entre la ${ek} de salida y la de llegada.` },
      { sit: 'aire', tipo: 'valor', unidad: 'J', oculta: ['term', 'trab'],
        texto: `Deja que la pelota vuelva al punto de lanzamiento y lee su ${ek} en la tabla. Calcula la energía disipada por el aire en todo el vuelo (masa y ${v('u')} en los controles).`,
        // la respuesta depende de lo que se lee en la simulación: se mide en ella
        medir: (sol) => { const f = sol.estado(sol.tFin); return { valor: sol.E0 - f.Ek, EkFin: f.Ek }; },
        pista: `Energía disipada = ${ek} al salir − ${ek} al volver, con ${ek} al salir = ½${v('mu')}².`,
        resolucion: (p, m) => `${ek} al salir = ½ × ${n3(p.m)} × ${n3(p.u)}² = ${n3(0.5 * p.m * p.u * p.u)} J; al volver = ${n3(m.EkFin)} J<br>Energía disipada = ${n3(0.5 * p.m * p.u * p.u)} − ${n3(m.EkFin)} = <b>${n3(m.valor)} J</b>` },
      { sit: 'aire', tipo: 'valor', unidad: 'J', oculta: ['term', 'trab'], tol: 0.03,
        texto: `Detén la pelota en la cumbre y lee su ${ep}. ¿Cuánta energía se disipó durante la subida?`,
        medir: (sol) => { const c = sol.estado(sol.tCumbre); return { valor: sol.E0 - c.Ep, Ep: c.Ep }; },
        pista: `En la cumbre ${ek} = 0: energía disipada en la subida = ½${v('mu')}² − ${ep}(cumbre).`,
        errores: [{ valorMedido: (m) => m.Ep, texto: `Esa es la ${ep} en la cumbre. Réstala de la energía con la que salió.` }],
        resolucion: (p, m) => `½${v('mu')}² − ${ep}(cumbre) = ${n3(0.5 * p.m * p.u * p.u)} − ${n3(m.Ep)} = <b>${n3(m.valor)} J</b>` },
      { sit: 'aire', tipo: 'opcion',
        texto: `Compara la energía disipada en la subida (pregunta anterior) con la de todo el vuelo. ¿En qué tramo se disipa más?`,
        opciones: [
          ['En la subida.', true],
          ['En la bajada.', false, 'Resta: todo el vuelo menos la subida. ¿Cuál es mayor?'],
          ['Lo mismo en los dos tramos, porque la altura es la misma.', false, 'El arrastre depende de la rapidez, y la rapidez no es la misma en la subida y en la bajada.']
        ],
        explicacion: `El arrastre crece con ${v('v')}² y la pelota sube más rápido de lo que baja, así que la fuerza del aire es mayor en la subida y se disipa más energía en el mismo recorrido.` },
      { sit: 'airePesada', tipo: 'opcion', predecir: true,
        texto: `Ahora la pelota es del mismo tamaño pero diez veces más pesada (0,50 kg), lanzada con la misma rapidez. Antes de pulsar «Empezar»: ¿qué fracción de su energía inicial se disipa en el aire?`,
        opciones: [
          ['Una fracción mayor, porque pesa más.', false, 'El aire empuja igual a las dos pelotas a la misma rapidez. Pulsa «Empezar» y compara el Sankey.'],
          ['La misma fracción.', false, 'Pulsa «Empezar» y compara la flecha hacia abajo del Sankey con la de antes.'],
          ['Una fracción mucho menor.', true]
        ],
        explicacion: `A la misma rapidez, la fuerza del aire es la misma (depende del tamaño y de ${v('v')}), pero la pelota pesada tiene diez veces más energía: el aire la frena mucho menos. Por eso una pluma y una bola de acero no caen igual en el aire.` }
    ] }
  ];

  const api = { SIT, NIVELES, F, B, L0, D_MOTOR, META };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else raiz.NivelesEnergia = api;
})(this);
