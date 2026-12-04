/* Simulación A.2 · Choques — Construir: situaciones de los cuatro retos y su corrección. Sin pantalla (también para node).

   Reto 1 «Predice el después»: el alumno fija las velocidades finales de A y B; se corrige en orden:
     1) p total después = antes (±5 %), 2) energía coherente con el tipo de choque (elástico: igual; inelástico: rapidez de
     separación = % de la de acercamiento; quedan unidos: misma velocidad; explosión: Ek ganada = E), 3) no se atraviesan,
     4) velocidades (±0,03 m s⁻¹). Las soluciones salen de comun/choques.js (lo que de verdad ocurre en el laboratorio).
   Reto 2 «Dibuja la F–t»: pulso triangular desde t = 0; se corrige la duración (±3 %), el signo y el área = Δp (±5 %).
   Reto 3 «Parejas de impulsos»: dada la F–t sobre B (triángulo), el alumno dibuja la de B sobre A: mismo comienzo y final,
     pico en el mismo instante y con fuerza opuesta; y preguntas de opción.
   Reto 4 [NS] «Cierra el triángulo»: el alumno dibuja el vector que falta para que la suma de cantidades de movimiento
     después sea la de antes (módulo ±5 %, dirección ±3°). */

(function (raiz) {
  'use strict';
  const Ch = raiz.Choques || (typeof require !== 'undefined' ? require('../../comun/choques.js') : null);
  const v = (x) => `<span class="var">${x}</span>`;
  const s_ = (x, s) => `${v(x)}<sub>${s}</sub>`;
  const n = (x, d) => { const r = Math.abs(x) < 0.5 * Math.pow(10, -d) ? 0 : x; return (r < 0 ? '−' : '') + Math.abs(r).toFixed(d).replace('.', ','); };
  const n2 = (x) => n(x, 2), n3 = (x) => n(x, 3);

  /* ---------- Reto 1 ---------- */
  const R1 = [
    { nombre: 'Quedan unidos', tipo: 'unidos', mA: 0.5, mB: 0.5, uA: 0.6, uB: 0 },
    { nombre: 'Elástico, masas iguales', tipo: 'elastico', mA: 0.5, mB: 0.5, uA: 0.6, uB: 0 },
    { nombre: 'Elástico: ligero contra pesado', tipo: 'elastico', mA: 0.25, mB: 1, uA: 0.6, uB: 0 },
    { nombre: 'Elástico: pesado contra ligero', tipo: 'elastico', mA: 1, mB: 0.25, uA: 0.6, uB: 0 },
    { nombre: 'De frente y quedan unidos', tipo: 'unidos', mA: 0.5, mB: 1, uA: 0.6, uB: -0.2 },
    { nombre: 'Inelástico: rebotan al 50 %', tipo: 'inelastico', rebote: 50, mA: 0.5, mB: 0.5, uA: 0.6, uB: 0 },
    { nombre: 'Explosión', tipo: 'explosion', mA: 1.5, mB: 0.5, E: 0.2, uA: 0, uB: 0 },
    { nombre: 'Elástico de frente', tipo: 'elastico', mA: 0.5, mB: 0.5, uA: 0.4, uB: -0.4 }
  ];
  const cfg1 = (it) => ({ montaje: 'dos', tipo: it.tipo, mA: it.mA, mB: it.mB, uA: it.uA, uB: it.uB, e: it.tipo === 'elastico' ? 1 : it.tipo === 'unidos' ? 0 : (it.rebote || 0) / 100, rigidez: 'medio', E: it.E || 0.2 });
  function solucion1(it) {
    const sol = Ch.simular(cfg1(it)), f = sol.estado(sol.t2 + 1e-9);
    return { vA: f.vA, vB: f.vB };
  }
  const tipoTexto = (it) => it.tipo === 'elastico' ? 'El choque es <b>elástico</b> (parachoques de resorte).' : it.tipo === 'unidos' ? 'Los parachoques tienen <b>velcro</b>: quedan unidos.'
    : it.tipo === 'inelastico' ? `Parachoques de goma: se separan con el <b>${it.rebote} %</b> de la rapidez con que se acercaban.` : `Los carritos están en reposo con un <b>émbolo</b> comprimido entre ellos que libera ${n2(it.E)} J.`;
  function texto1(it) {
    const ant = it.tipo === 'explosion' ? `A (${n2(it.mA)} kg) y B (${n2(it.mB)} kg) están en reposo.`
      : `A (${n2(it.mA)} kg) va a ${n2(it.uA)} m s⁻¹ y B (${n2(it.mB)} kg) ${it.uB === 0 ? 'está en reposo' : `va a ${n2(it.uB)} m s⁻¹`}.`;
    return `${ant} ${tipoTexto(it)} Arrastra la punta de cada flecha verde de «después» (o usa los controles) para poner la velocidad de cada carrito después del choque, con su signo.`;
  }
  const p0 = (it) => it.mA * it.uA + it.mB * it.uB, Ek0 = (it) => 0.5 * it.mA * it.uA ** 2 + 0.5 * it.mB * it.uB ** 2;
  function corregir1(it, vA, vB) {
    const P = p0(it), P1 = it.mA * vA + it.mB * vB, escala = Math.max(Math.abs(P), 0.1 * (Math.abs(it.mA * it.uA) + Math.abs(it.mB * it.uB)), 0.02);
    const Ek1 = 0.5 * it.mA * vA * vA + 0.5 * it.mB * vB * vB;
    // tolerancia: 5 % o lo que permite la cuadrícula de 0,01 m s⁻¹ de las flechas
    if (Math.abs(P1 - P) > Math.max(0.05 * escala, 0.006 * (it.mA + it.mB)))
      return { bien: false, paso: 'p', texto: `La cantidad de movimiento total después es ${n3(P1)} kg m s⁻¹, pero antes era ${n3(P)} kg m s⁻¹. Sobre el sistema no hay fuerza externa: tiene que ser la misma.` };
    if (it.tipo === 'unidos' && Math.abs(vA - vB) > 0.02)
      return { bien: false, paso: 'Ek', texto: 'Si quedan unidos, después del choque los dos carritos tienen la misma velocidad.' };
    if (it.tipo === 'elastico' && Math.abs(Ek1 - Ek0(it)) > 0.05 * Ek0(it))
      return { bien: false, paso: 'Ek', texto: `Conservas ${v('p')}, pero la ${s_('E', 'k')} total después es ${n3(Ek1)} J y antes era ${n3(Ek0(it))} J. En un choque elástico también se conserva.` };
    if (it.tipo === 'inelastico') {
      const sep = vB - vA, obj = it.rebote / 100 * (it.uA - it.uB);
      if (Math.abs(sep - obj) > 0.05 * Math.abs(it.uA - it.uB))
        return { bien: false, paso: 'Ek', texto: `Se acercaban a ${n2(it.uA - it.uB)} m s⁻¹; después deben separarse al ${it.rebote} %, es decir, ${s_('v', 'B')} − ${s_('v', 'A')} = ${n2(obj)} m s⁻¹ (ahora es ${n2(sep)} m s⁻¹).` };
    }
    if (it.tipo === 'explosion' && Math.abs(Ek1 - it.E) > 0.05 * it.E)
      return { bien: false, paso: 'Ek', texto: `Conservas ${v('p')}, pero la ${s_('E', 'k')} que ganan (${n3(Ek1)} J) debe ser la energía que libera el émbolo, ${n2(it.E)} J.` };
    if (it.tipo !== 'unidos' && vA > vB + 0.005)
      return { bien: false, paso: 'cruce', texto: 'Con esas velocidades A seguiría más rápido que B, que está delante: lo atravesaría. Esa es la solución «sin choque»; busca la otra.' };
    const s = solucion1(it);
    if (Math.abs(vA - s.vA) > 0.03 || Math.abs(vB - s.vB) > 0.03)
      return { bien: false, paso: 'v', texto: 'Casi: revisa los valores de las dos velocidades.' };
    return { bien: true, texto: resolucion1(it) };
  }
  function resolucion1(it) {
    const s = solucion1(it), M = it.mA + it.mB;
    const pTxt = `Cantidad de movimiento: ${n2(it.mA)} × ${n2(it.uA)} + ${n2(it.mB)} × ${n2(it.uB)} = ${n2(it.mA)}${s_('v', 'A')} + ${n2(it.mB)}${s_('v', 'B')} = ${n3(p0(it))} kg m s⁻¹.`;
    let seg;
    if (it.tipo === 'unidos') seg = `Quedan unidos: ${v('v')} = ${n3(p0(it))} / ${n2(M)} = ${n3(s.vA)} m s⁻¹.`;
    else if (it.tipo === 'elastico') seg = `Elástico: además ${s_('v', 'B')} − ${s_('v', 'A')} = ${s_('u', 'A')} − ${s_('u', 'B')} = ${n2(it.uA - it.uB)} m s⁻¹ (se separan tan rápido como se acercaban).`;
    else if (it.tipo === 'inelastico') seg = `Además ${s_('v', 'B')} − ${s_('v', 'A')} = ${n2(it.rebote / 100)} × ${n2(it.uA - it.uB)} = ${n2(it.rebote / 100 * (it.uA - it.uB))} m s⁻¹.`;
    else seg = `Desde el reposo: ${n2(it.mA)}${s_('v', 'A')} + ${n2(it.mB)}${s_('v', 'B')} = 0 y ½${s_('m', 'A')}${s_('v', 'A')}² + ½${s_('m', 'B')}${s_('v', 'B')}² = ${n2(it.E)} J.`;
    return `${pTxt}<br>${seg}<br>⇒ <b>${s_('v', 'A')} = ${n2(s.vA)} m s⁻¹ y ${s_('v', 'B')} = ${n2(s.vB)} m s⁻¹</b>.`;
  }

  /* ---------- Reto 2 ---------- */
  const R2 = [
    { nombre: 'Rebote en el tope', cuerpo: 'carrito', m: 0.5, u: 0.6, v: -0.6, dt: 0.05, texto: 'Un carrito de 0,50 kg llega a 0,60 m s⁻¹ al tope y rebota con la misma rapidez. El contacto dura 0,050 s.' },
    { nombre: 'Rebote con goma', cuerpo: 'carrito', m: 1, u: 0.4, v: -0.2, dt: 0.08, texto: 'Un carrito de 1,0 kg llega a 0,40 m s⁻¹ al tope y vuelve a 0,20 m s⁻¹. El contacto dura 0,080 s.' },
    { nombre: 'Carrito golpeado', cuerpo: 'carrito', m: 0.5, u: 0, v: 0.4, dt: 0.02, texto: 'Un carrito de 0,50 kg en reposo recibe un golpe y sale a 0,40 m s⁻¹ hacia la derecha. El golpe dura 0,020 s. Dibuja la fuerza sobre el carrito.' },
    { nombre: 'Pelota contra una pared', cuerpo: 'pelota', m: 0.06, u: 20, v: -15, dt: 0.01, texto: 'Una pelota de tenis de 60 g llega horizontalmente a una pared a 20 m s⁻¹ y vuelve a 15 m s⁻¹. El contacto dura 0,010 s. Dibuja la fuerza de la pared sobre la pelota.' },
    { nombre: 'Parachoques rígido', cuerpo: 'carrito', m: 0.5, u: 0.5, v: -0.5, dt: 0.02, texto: 'Un carrito de 0,50 kg llega a 0,50 m s⁻¹ y rebota con la misma rapidez contra un parachoques rígido: el contacto dura 0,020 s.' },
    { nombre: 'Parachoques blando', cuerpo: 'carrito', m: 0.5, u: 0.5, v: -0.5, dt: 0.08, texto: 'El mismo carrito y el mismo rebote, pero con un parachoques blando: el contacto dura 0,080 s. Compara con el reto anterior.' }
  ];
  const dp2 = (it) => it.m * (it.v - it.u);
  const Fpico2 = (it) => 2 * dp2(it) / it.dt;
  function corregir2(it, te, Fk) {
    if (Math.abs(te - it.dt) > 0.03 * it.dt) return { bien: false, paso: 'dt', texto: `El pulso debe durar lo mismo que el contacto: ${n3(it.dt)} s (el tuyo dura ${n3(te)} s).` };
    if (Math.sign(Fk) !== Math.sign(dp2(it)) || Fk === 0) return { bien: false, paso: 'signo', texto: `Revisa el sentido de la fuerza: tiene el sentido de Δ${v('p')} (${dp2(it) < 0 ? 'hacia la izquierda, negativo' : 'hacia la derecha, positivo'}).` };
    const area = 0.5 * te * Fk;
    if (Math.abs(area - dp2(it)) > 0.05 * Math.abs(dp2(it)))
      return { bien: false, paso: 'area', texto: `El área bajo tu gráfica (½ × ${v('F')}<sub>máx</sub> × Δ${v('t')}) tiene que ser igual a Δ${v('p')} = ${v('m')}(${v('v')} − ${v('u')}). ${area * dp2(it) > 0 && Math.abs(area) > Math.abs(dp2(it)) ? 'Tu pico es demasiado alto.' : 'Tu pico es demasiado bajo.'}` };
    return { bien: true, texto: resolucion2(it) };
  }
  function resolucion2(it) {
    return `Δ${v('p')} = ${n3(it.m)} × (${n2(it.v)} − ${n2(it.u)}) = ${n3(dp2(it))} kg m s⁻¹ = área del triángulo.<br>½ × ${v('F')}<sub>máx</sub> × ${n3(it.dt)} = ${n3(dp2(it))} ⇒ <b>${v('F')}<sub>máx</sub> = ${n(Fpico2(it), Math.abs(Fpico2(it)) >= 100 ? 0 : 1)} N</b> (fuerza media ${n(Fpico2(it) / 2, Math.abs(Fpico2(it)) >= 100 ? 0 : 1)} N).`;
  }

  /* ---------- Reto 3 ---------- */
  // Pulso dado: F sobre B (triángulo: comienzo t0, pico tp, final te; fuerza Fp)
  const R3 = [
    { tipo: 'dibujo', nombre: 'Ligero contra pesado', texto: 'A (0,25 kg) choca con B (2,0 kg). La gráfica muestra la fuerza de A sobre B. Dibuja la fuerza de B sobre A en los mismos ejes.', t0: 0.020, tp: 0.035, te: 0.060, Fp: 12 },
    { tipo: 'dibujo', nombre: 'Pesado contra ligero', texto: 'Ahora A (2,0 kg) choca con B (0,25 kg). La gráfica es la fuerza de A sobre B. Dibuja la de B sobre A.', t0: 0.010, tp: 0.030, te: 0.045, Fp: 18 },
    { tipo: 'dibujo', nombre: 'Explosión', texto: 'Un émbolo separa a A (hacia la izquierda) y B (hacia la derecha). La gráfica es la fuerza sobre B. Dibuja la fuerza sobre A.', t0: 0.000, tp: 0.005, te: 0.040, Fp: 10 },
    { tipo: 'opcion', nombre: 'Patinadores', texto: 'Un patinador de 80 kg y uno de 40 kg, en reposo sobre el hielo, se empujan. ¿Quién recibe el mayor impulso?',
      opciones: [['El de 40 kg, porque sale más rápido.', false, 'Sale más rápido porque tiene menos masa, no porque reciba más impulso. Las fuerzas son iguales y duran lo mismo.'],
        ['Los dos reciben impulsos iguales y opuestos.', true],
        ['El de 80 kg, porque empuja con más fuerza.', false, 'Por la tercera ley, cada uno empuja al otro con la misma fuerza.']],
      explicacion: `Fuerzas iguales y opuestas durante el mismo tiempo ⇒ impulsos iguales y opuestos: ${v('m')}₁${v('v')}₁ = −${v('m')}₂${v('v')}₂. El de 40 kg sale con el doble de rapidez.` },
    { tipo: 'opcion', nombre: 'Pelota y Tierra', texto: 'Una pelota rebota en el suelo. ¿Qué le pasa a la Tierra?',
      opciones: [['Nada: la Tierra no recibe ninguna fuerza.', false, 'La pelota empuja al suelo con una fuerza igual y opuesta a la que recibe (tercera ley).'],
        ['Recibe un impulso igual y opuesto, pero su velocidad casi no cambia por su enorme masa.', true],
        ['Recibe un impulso mucho menor, porque es mucho más pesada.', false, 'El impulso es el mismo; lo que es mucho menor es su cambio de velocidad.']],
      explicacion: `Δ${v('p')} de la Tierra = −Δ${v('p')} de la pelota. Con una masa de unos 6 × 10²⁴ kg, su Δ${v('v')} es despreciable (Practica 1.3.13 (e)).` },
    { tipo: 'opcion', nombre: 'Auto y camión', texto: 'En un choque entre un auto y un camión, ¿por qué los ocupantes del auto sufren más daño?',
      opciones: [['Porque el camión ejerce más fuerza sobre el auto que el auto sobre el camión.', false, 'Las dos fuerzas son iguales (tercera ley).'],
        ['Porque el auto cambia mucho más su velocidad: su aceleración es mucho mayor.', true],
        ['Porque el auto recibe más impulso.', false, 'Los impulsos son iguales y opuestos.']],
      explicacion: `Mismo impulso, pero Δ${v('v')} = ${v('J')}/${v('m')}: el auto, con menos masa, sufre un cambio de velocidad (y una aceleración) mucho mayor.` }
  ];
  function corregir3(it, a) {   // a = { t0, tp, te, Fp } de la curva del alumno (fuerza sobre A)
    const dur = it.te - it.t0;
    if (Math.abs(a.t0 - it.t0) > 0.04 * dur || Math.abs(a.te - it.te) > 0.04 * dur)
      return { bien: false, paso: 'tiempo', texto: 'Las dos fuerzas empiezan y terminan a la vez: actúan solo mientras los cuerpos se tocan.' };
    if (Math.sign(a.Fp) === Math.sign(it.Fp) || a.Fp === 0)
      return { bien: false, paso: 'signo', texto: 'La fuerza sobre A tiene sentido opuesto a la fuerza sobre B.' };
    if (Math.abs(Math.abs(a.Fp) - Math.abs(it.Fp)) > 0.05 * Math.abs(it.Fp))
      return { bien: false, paso: 'modulo', texto: `Por la tercera ley, en cada instante las dos fuerzas tienen el mismo módulo, aunque las masas sean distintas.` };
    if (Math.abs(a.tp - it.tp) > 0.05 * dur)
      return { bien: false, paso: 'pico', texto: 'Iguales en cada instante: el pico de las dos fuerzas está en el mismo momento.' };
    return { bien: true, texto: `<b>Las dos gráficas son simétricas respecto al eje</b>: mismo módulo en cada instante y misma duración. Por eso los impulsos (áreas) son iguales y opuestos: ${v('J')} = ${n3(0.5 * (it.te - it.t0) * it.Fp)} N s sobre B y ${n3(-0.5 * (it.te - it.t0) * it.Fp)} N s sobre A.` };
  }

  /* ---------- Reto 4 (NS) ---------- */
  // dados: vectores encadenados desde el origen; objetivo: punta a la que debe llegar el vector del alumno
  function mesa2D(o) {
    const sol = Ch.simular(Object.assign({ montaje: 'mesa' }, o)), f = sol.estado(sol.tFin);
    return { antes: [o.mA * o.uA, 0], PA: f.P1, PB: f.P2 };
  }
  const R4 = [
    { nombre: 'Discos iguales, elástico', cfg: { mA: 0.5, mB: 0.5, uA: 0.6, b: 0.05, e: 1 } },
    { nombre: 'Disco B más pesado', cfg: { mA: 0.5, mB: 1, uA: 0.8, b: -0.03, e: 1 } },
    { nombre: 'Inelástico', cfg: { mA: 0.5, mB: 0.5, uA: 0.6, b: 0.06, e: 0.5 } },
    { nombre: 'Explosión en tres fragmentos', explosion: true, frag: [[0.6, 0], [0, 0.6]],
      texto: 'Una granada en reposo explota en tres fragmentos sobre una superficie horizontal. El 1 (0,20 kg) sale a 3,0 m s⁻¹ hacia +x y el 2 (0,30 kg) a 2,0 m s⁻¹ hacia +y. Dibuja la cantidad de movimiento del fragmento 3.' }
  ];
  function datos4(it) {
    if (it.explosion) return { dados: it.frag, objetivo: [0, 0], antes: null, nombres: ['p₁', 'p₂'], falta: 'p₃' };
    const m = mesa2D(it.cfg);
    return { dados: [m.PA], objetivo: m.antes, antes: m.antes, nombres: ['pA′'], falta: 'pB′' };
  }
  function texto4(it) {
    if (it.explosion) return it.texto + ' Arrastra la punta de la flecha que sale de la punta de p₂ hasta que la suma de los tres sea cero.';
    const c = it.cfg, d = datos4(it), q = d.dados[0];
    return `Mesa de aire: A (${n2(c.mA)} kg) va a ${n2(c.uA)} m s⁻¹ hacia +x y golpea de forma oblicua a B (${n2(c.mB)} kg), en reposo${c.e < 1 ? '; el choque es inelástico' : ''}. Después del choque, ${s_('p', 'A')}′ = (${n3(q[0])}; ${n3(q[1])}) kg m s⁻¹. Arrastra la punta de la flecha que sale de la punta de ${s_('p', 'A')}′ para dibujar ${s_('p', 'B')}′.`;
  }
  const correcto4 = (it) => { const d = datos4(it); const sx = d.dados.reduce((a, q) => a + q[0], 0), sy = d.dados.reduce((a, q) => a + q[1], 0); return [d.objetivo[0] - sx, d.objetivo[1] - sy]; };
  const ang = (q) => Math.atan2(q[1], q[0]) * 180 / Math.PI;
  function corregir4(it, q) {
    const c = correcto4(it), L = Math.hypot(...c), Lq = Math.hypot(...q);
    let dA = Math.abs(ang(q) - ang(c)) % 360; if (dA > 180) dA = 360 - dA;
    if (Lq < 1e-9 || dA > 3) return { bien: false, paso: 'direccion', texto: it.explosion ? 'La suma de los tres vectores, puestos uno tras otro, tiene que volver al origen: antes la cantidad de movimiento era cero.' : `La suma ${s_('p', 'A')}′ + ${s_('p', 'B')}′ tiene que llegar a la punta de ${s_('p', 'A')} (antes). Revisa la dirección.` };
    if (Math.abs(Lq - L) > 0.05 * L) return { bien: false, paso: 'modulo', texto: 'La dirección es buena; revisa el largo: la flecha debe terminar justo en ' + (it.explosion ? 'el origen.' : `la punta de ${s_('p', 'A')} (antes).`) };
    return { bien: true, texto: `<b>${it.explosion ? 'p₃' : s_('p', 'B') + '′'} = (${n3(c[0])}; ${n3(c[1])}) kg m s⁻¹</b>, de módulo ${n3(L)} kg m s⁻¹ y dirección ${n(((ang(c) % 360) + 360) % 360, 0)}° desde +x. La cantidad de movimiento se conserva por componentes: Σ${s_('p', 'x')} y Σ${s_('p', 'y')} son iguales antes y después.` };
  }

  /* ---------- Ejes y cuadrículas de arrastre (las comparten la pantalla y las pruebas) ---------- */
  function lindo(x) {   // 1, 2 o 5 × 10ⁿ ≥ x
    const p = Math.pow(10, Math.floor(Math.log10(x))), f = x / p;
    return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p;
  }
  // Reto 2: eje t de 0 a ≈ 1,6 Δt; eje F simétrico hasta ≈ 1,6 |F pico|. Se arrastra en pasos «redondos».
  function rejilla2(it) {
    const tMax = lindo(it.dt * 1.6), Fm = lindo(Math.abs(Fpico2(it)) * 1.6);
    return { tMax, Fmax: Fm, pasoT: lindo(tMax / 200), pasoF: lindo(Fm / 100) };
  }
  // Reto 3: eje t de 0 a ≈ 1,3 × final; eje F simétrico.
  function rejilla3(it) {
    const tMax = lindo(it.te * 1.3), Fm = lindo(Math.abs(it.Fp) * 1.4);
    return { tMax, Fmax: Fm, pasoT: lindo(tMax / 200), pasoF: lindo(Fm / 100) };
  }
  const PASO4 = 0.005;   // kg m s⁻¹

  const RETOS = [
    { nombre: 'Predice el después', items: R1 },
    { nombre: 'Dibuja la F–t', items: R2 },
    { nombre: 'Parejas de impulsos', items: R3 },
    { nombre: 'Cierra el triángulo', ns: true, items: R4 }
  ];
  const api = { lindo, rejilla2, rejilla3, PASO4, RETOS, R1, R2, R3, R4, solucion1, texto1, corregir1, resolucion1, dp2, Fpico2, corregir2, resolucion2, corregir3, datos4, texto4, correcto4, corregir4, ang };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else raiz.ConstruirChoques = api;
})(this);
