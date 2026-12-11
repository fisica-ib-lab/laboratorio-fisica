/* Simulación A.3 · Trabajo, energía y potencia — Practicar: generador de ejercicios con datos al azar.
   Sin pantalla (también lo usan las pruebas).

   Cada ejercicio: { tipo, grupo, termino, texto, figura, unidad, respuesta, tol, pista, errores, resolucion, medir }
     · termino: término de instrucción del IB.
     · figura: lo que se dibuja (solo datos del enunciado; nunca la respuesta).
     · respuesta: valor exacto con los datos del enunciado; se acepta ±tol (2 %).
     · errores: [{ valor, texto }] valores que salen de un error típico, con su pista propia.
     · medir(En): lo que mide comun/energia.js (o un cálculo independiente: cinemática, suma de trabajos, integral)
       con esos mismos datos; las pruebas lo comparan con la respuesta.
     · Los de opción («opciones», «explicacion») no llevan respuesta numérica. */

(function (raiz) {
  'use strict';
  const G = 9.81, RAD = Math.PI / 180;
  const azar = (a) => a[Math.floor(Math.random() * a.length)];
  const entre = (min, max, paso) => { const k = Math.round((max - min) / paso); return Math.round((min + paso * Math.floor(Math.random() * (k + 1))) * 1e6) / 1e6; };
  const mezclar = (a) => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
  const n = (x, d) => { const r = Math.abs(x) < 0.5 * Math.pow(10, -d) ? 0 : x; return (r < 0 ? '−' : '') + Math.abs(r).toFixed(d).replace('.', ','); };
  const c3 = (x) => { if (x === 0) return '0'; const e = Math.floor(Math.log10(Math.abs(x))); return n(x, Math.max(0, 2 - e)); };
  const v = (x) => `<span class="var">${x}</span>`;
  const s_ = (x, s) => `${v(x)}<sub>${s}</sub>`;
  const paso = (lineas) => '<ol class="pasos">' + lineas.map(l => `<li>${l}</li>`).join('') + '</ol>';
  const ek = s_('E', 'k'), ep = s_('E', 'p'), eh = s_('E', 'H');
  const sen = (g) => Math.sin(g * RAD), cos = (g) => Math.cos(g * RAD);
  // integral numérica de F(s) ds (trapecios finos) — comprobación independiente del área
  const integrar = (f, a, b) => { const k = 4000; let s = 0; for (let i = 0; i < k; i++) { const x0 = a + (b - a) * i / k, x1 = a + (b - a) * (i + 1) / k; s += (f(x0) + f(x1)) / 2 * (x1 - x0); } return s; };
  // movimiento con aceleración constante a lo largo de s (cinemática): v² = u² + 2as
  const vFinal = (u, a, s) => Math.sqrt(Math.max(0, u * u + 2 * a * s));

  const TIPOS = {
    /* ================= Trabajo ================= */
    wOblicua() {
      const F = entre(10, 80, 2), th = entre(15, 60, 5), s = entre(2, 12, 0.5), W = F * s * cos(th);
      return { grupo: 'trabajo', termino: 'Calcula',
        texto: `Se arrastra una caja por el suelo tirando de una cuerda con una fuerza de ${n(F, 0)} N que forma ${n(th, 0)}° con la horizontal. La caja avanza ${n(s, 1)} m. Calcula el trabajo que hace la cuerda sobre la caja.`,
        figura: { tipo: 'oblicua', F, th, s }, unidad: 'J', respuesta: W,
        pista: `Solo trabaja la componente de la fuerza a lo largo del desplazamiento: ${v('W')} = ${v('Fs')} cos ${v('θ')}.`,
        errores: [{ valor: F * s, texto: 'Falta el coseno: la fuerza no apunta a lo largo del desplazamiento.' },
          { valor: F * s * sen(th), texto: 'La componente a lo largo del desplazamiento (horizontal) es F cos θ, no F sen θ.' }],
        resolucion: paso([`${v('W')} = ${v('Fs')} cos ${v('θ')} = ${n(F, 0)} × ${n(s, 1)} × cos ${n(th, 0)}°`, `${v('W')} = <b>${c3(W)} J</b>`]),
        medir: () => { const Fx = F * Math.cos(th * RAD), Fy = F * Math.sin(th * RAD); return Fx * s + Fy * 0; } };
    },
    wArea() {
      // gráfica F–s: sube en línea recta hasta F1 en s1 y después es constante hasta s2 (o baja hasta 0)
      const forma = azar(['trapecio', 'triangulo']);
      const F1 = entre(10, 60, 5), s1 = entre(1, 4, 0.5), s2 = s1 + entre(1, 5, 0.5);
      const pts = forma === 'trapecio' ? [[0, 0], [s1, F1], [s2, F1]] : [[0, 0], [s1, F1], [s2, 0]];
      const W = forma === 'trapecio' ? 0.5 * s1 * F1 + (s2 - s1) * F1 : 0.5 * s2 * F1;
      return { grupo: 'trabajo', termino: 'Determina',
        texto: `La gráfica muestra la fuerza que actúa sobre un cuerpo, en la dirección de su movimiento, frente a la posición. Determina el trabajo que hace esa fuerza entre ${v('s')} = 0 y ${v('s')} = ${n(s2, 1)} m.`,
        figura: { tipo: 'fs', pts }, unidad: 'J', respuesta: W,
        pista: 'El trabajo es el área entre la gráfica y el eje: divídela en triángulos y rectángulos.',
        errores: [{ valor: F1 * s2, texto: `Eso sería si la fuerza valiera ${n(F1, 0)} N todo el tiempo. Al principio la gráfica es un triángulo.` },
          { valor: forma === 'trapecio' ? (s2 - s1) * F1 : F1 * s2 / 4, texto: forma === 'trapecio' ? 'Falta el área del triángulo del principio.' : 'Revisa el área del triángulo: ½ × base × altura.' }],
        resolucion: paso(forma === 'trapecio'
          ? [`Triángulo: ½ × ${n(s1, 1)} × ${n(F1, 0)} = ${c3(0.5 * s1 * F1)} J`, `Rectángulo: ${n(s2 - s1, 1)} × ${n(F1, 0)} = ${c3((s2 - s1) * F1)} J`, `${v('W')} = <b>${c3(W)} J</b>`]
          : [`Triángulo de base ${n(s2, 1)} m y altura ${n(F1, 0)} N`, `${v('W')} = ½ × ${n(s2, 1)} × ${n(F1, 0)} = <b>${c3(W)} J</b>`]),
        medir: () => integrar((x) => { for (let i = 1; i < pts.length; i++) if (x <= pts[i][0] + 1e-12) { const [a, fa] = pts[i - 1], [b, fb] = pts[i]; return fa + (fb - fa) * (x - a) / (b - a); } return pts[pts.length - 1][1]; }, 0, s2) };
    },
    wPeso() {
      const m = entre(0.5, 20, 0.5), L = entre(1, 10, 0.5), th = entre(10, 40, 5), sube = Math.random() < 0.5;
      const W = (sube ? -1 : 1) * m * G * L * sen(th);
      return { grupo: 'trabajo', termino: 'Calcula',
        texto: `Un bloque de ${n(m, 1)} kg ${sube ? 'sube' : 'baja'} ${n(L, 1)} m por una rampa inclinada ${n(th, 0)}°. Calcula el trabajo que hace el peso sobre el bloque (con su signo).`,
        figura: { tipo: 'rampa', th, L, sube, m }, unidad: 'J', respuesta: W,
        pista: `El trabajo del peso solo depende de la altura: ${s_('W', 'g')} = −${v('mg')}Δ${v('h')}, con Δ${v('h')} = ${v('L')} sen ${v('θ')} (${sube ? 'sube: Δh > 0' : 'baja: Δh < 0'}).`,
        errores: [{ valor: -W, texto: sube ? 'Al subir, el peso (hacia abajo) se opone al desplazamiento: su trabajo es negativo.' : 'Al bajar, el peso va a favor del movimiento: su trabajo es positivo.' },
          { valor: (sube ? -1 : 1) * m * G * L, texto: 'Falta el seno: el peso es vertical y el bloque solo sube (o baja) L sen θ.' },
          { valor: (sube ? -1 : 1) * m * G * L * cos(th), texto: 'La altura es L sen θ, no L cos θ.' }],
        resolucion: paso([`Δ${v('h')} = ${sube ? '+' : '−'}${n(L, 1)} × sen ${n(th, 0)}° = ${c3((sube ? 1 : -1) * L * sen(th))} m`, `${s_('W', 'g')} = −${v('mg')}Δ${v('h')} = <b>${c3(W)} J</b>`]),
        medir: () => { // producto escalar del peso (0, −mg) por el desplazamiento a lo largo de la rampa
          const d = [L * cos(th) * (sube ? 1 : -1), L * sen(th) * (sube ? 1 : -1)]; return 0 * d[0] + (-m * G) * d[1]; } };
    },

    /* ================= Energía ================= */
    ekDeP() {
      const m = entre(0.2, 5, 0.1), p = entre(1, 30, 0.5), E = p * p / (2 * m);
      return { grupo: 'energia', termino: 'Calcula',
        texto: `Un cuerpo de ${n(m, 1)} kg tiene una cantidad de movimiento de ${n(p, 1)} kg m s⁻¹. Calcula su energía cinética.`, figura: null, unidad: 'J', respuesta: E,
        pista: `${ek} = ${v('p')}² / (2${v('m')}) (o calcula primero ${v('v')} = ${v('p')}/${v('m')}).`,
        errores: [{ valor: p * p / m, texto: `Falta el 2 del denominador: ${ek} = p²/(2m).` }, { valor: p / (2 * m), texto: 'La cantidad de movimiento va al cuadrado.' }],
        resolucion: paso([`${ek} = ${v('p')}²/(2${v('m')}) = ${n(p, 1)}² / (2 × ${n(m, 1)})`, `${ek} = <b>${c3(E)} J</b>`]),
        medir: () => { const vv = p / m; return 0.5 * m * vv * vv; } };
    },
    elastica() {
      const k = entre(50, 800, 10), xcm = entre(2, 15, 0.5), x = xcm / 100, E = 0.5 * k * x * x;
      return { grupo: 'energia', termino: 'Calcula',
        texto: `Un resorte de constante ${n(k, 0)} N m⁻¹ se comprime ${n(xcm, 1)} cm. Calcula la energía potencial elástica que guarda.`, figura: { tipo: 'resorte', k, xcm }, unidad: 'J', respuesta: E,
        pista: `${eh} = ½${v('k')}Δ${v('x')}², con Δ${v('x')} en metros.`,
        errores: [{ valor: k * x * x, texto: 'Falta el ½.' }, { valor: 0.5 * k * x, texto: 'La compresión va al cuadrado.' }, { valor: 0.5 * k * xcm * xcm, texto: 'Pasa la compresión a metros (÷ 100).' }],
        resolucion: paso([`Δ${v('x')} = ${n(xcm, 1)} cm = ${c3(x)} m`, `${eh} = ½ × ${n(k, 0)} × ${c3(x)}² = <b>${c3(E)} J</b>`]),
        medir: () => integrar((s) => k * s, 0, x) };
    },
    resorteRapidez() {
      const k = entre(50, 400, 10), dx = entre(0.02, 0.1, 0.01), m = entre(0.25, 1, 0.25), vv = dx * Math.sqrt(k / m);
      return { grupo: 'energia', termino: 'Calcula',
        texto: `Un lanzador de resorte (${v('k')} = ${n(k, 0)} N m⁻¹), comprimido ${n(dx * 100, 0)} cm, empuja un carrito de ${n(m, 2)} kg sobre una pista horizontal sin rozamiento. Calcula la rapidez del carrito al separarse del resorte.`,
        figura: { tipo: 'resorte', k, xcm: dx * 100, m, carrito: true }, unidad: 'm s⁻¹', respuesta: vv,
        pista: `Toda la ${eh} pasa a ${ek}: ½${v('k')}Δ${v('x')}² = ½${v('mv')}².`,
        errores: [{ valor: dx * k / m, texto: `Revisa el despeje: ${v('v')} = Δ${v('x')}√(${v('k')}/${v('m')}).` }, { valor: k * dx * dx / m, texto: 'Falta sacar la raíz cuadrada.' }, { valor: dx * 100 * Math.sqrt(k / m), texto: 'Pasa la compresión a metros.' }],
        resolucion: paso([`½${v('k')}Δ${v('x')}² = ½${v('mv')}² ⇒ ${v('v')} = Δ${v('x')}√(${v('k')}/${v('m')})`, `${v('v')} = ${n(dx, 2)} × √(${n(k, 0)} / ${n(m, 2)}) = <b>${c3(vv)} m s⁻¹</b>`]),
        medir: (En) => { const s = En.simular({ montaje: 'pista', salida: 'resorte', m, h: 0.3, thA: 30, thB: 30, mu: 0, k, dx }); return s.piezas.find(q => Math.abs(q.s0 - s.geo.sC) < 1e-12 && q.sigma > 0).v0; } };
    },
    compresion() {
      let k, m, h, x;
      do { k = entre(100, 400, 10); m = entre(0.25, 1, 0.25); h = entre(0.05, 0.3, 0.01); x = Math.sqrt(2 * m * G * h / k); } while (x > 0.1);
      return { grupo: 'energia', termino: 'Determina',
        texto: `Un lanzador de resorte (${v('k')} = ${n(k, 0)} N m⁻¹) dispara un carrito de ${n(m, 2)} kg por una pista sin rozamiento que termina en una rampa. Determina cuánto hay que comprimir el resorte para que el carrito suba justo hasta ${n(h, 2)} m de altura.`,
        figura: { tipo: 'resorte', k, m, carrito: true, h }, unidad: 'm', respuesta: x, tolAbs: 0.0005,
        pista: `½${v('k')}Δ${v('x')}² = ${v('mgh')} ⇒ Δ${v('x')} = √(2${v('mgh')}/${v('k')}).`,
        errores: [{ valor: 2 * m * G * h / k, texto: 'Falta la raíz cuadrada.' }, { valor: Math.sqrt(m * G * h / k), texto: 'Revisa el ½ de la energía elástica.' }, { valor: 100 * x, texto: 'La respuesta va en metros.' }],
        resolucion: paso([`½${v('k')}Δ${v('x')}² = ${v('mgh')}`, `Δ${v('x')} = √(2 × ${n(m, 2)} × 9,81 × ${n(h, 2)} / ${n(k, 0)}) = <b>${c3(x)} m</b>`]),
        // con la simulación: la altura que alcanza es proporcional a Δx²; se mide con 0,05 m y se escala
        medir: (En) => { const s = En.simular({ montaje: 'pista', salida: 'resorte', m, h: 0.3, thA: 30, thB: 30, mu: 0, k, dx: 0.05 }); const q = s.piezas.find(p => p.seg.nombre === 'subida' && p.sigma > 0); return 0.05 * Math.sqrt(h / s.estado(q.t1).y); } };
    },

    /* ================= Conservación de la energía mecánica ================= */
    rapidezAbajo() {
      const desdeSim = Math.random() < 0.5;
      const h = desdeSim ? entre(0.1, 0.6, 0.05) : entre(2, 40, 1), u = desdeSim ? 0 : azar([0, entre(1, 8, 0.5)]), th = entre(15, 45, 5);
      const vv = Math.sqrt(u * u + 2 * G * h);
      const quien = desdeSim ? `Un carrito sale del reposo en una rampa sin rozamiento a ${n(h, 2)} m de altura (rampa de ${n(th, 0)}°).` : `Un vagón de montaña rusa pasa por un punto a ${n(h, 0)} m sobre el suelo con una rapidez de ${n(u, 1)} m s⁻¹ y baja por la vía (sin rozamiento ni aire).`;
      return { grupo: 'conservacion', termino: 'Calcula',
        texto: `${quien} Calcula su rapidez al llegar al punto más bajo (altura 0).`, figura: { tipo: 'rampa', th, h, u, baja: true }, unidad: 'm s⁻¹', respuesta: vv,
        pista: `${ek} inicial + ${v('mgh')} = ${ek} final: ½${v('u')}² + ${v('gh')} = ½${v('v')}². La masa se cancela.`,
        errores: [{ valor: Math.sqrt(2 * G * h), texto: u ? 'Falta la energía cinética que ya tenía arriba.' : '' }, { valor: Math.sqrt(G * h + u * u), texto: 'Revisa el despeje: v² = u² + 2gh.' }, { valor: u + Math.sqrt(2 * G * h), texto: 'Las rapideces no se suman: se suman las energías (v² = u² + 2gh).' }].filter(e => e.texto && Math.abs(e.valor - vv) > 0.05 * vv),
        resolucion: paso([`½${v('mu')}² + ${v('mgh')} = ½${v('mv')}² ⇒ ${v('v')} = √(${v('u')}² + 2${v('gh')})`, `${v('v')} = √(${n(u, 1)}² + 2 × 9,81 × ${n(h, desdeSim ? 2 : 0)}) = <b>${c3(vv)} m s⁻¹</b>`]),
        medir: (En) => {
          if (desdeSim) { const s = En.simular({ montaje: 'pista', salida: 'rampa', m: 0.5, h, thA: th, thB: 30, mu: 0, k: 200, dx: 0.06 }); return s.piezas.find(q => q.seg.nombre === 'horizontal' && q.sigma > 0).v0; }
          return vFinal(u, G * sen(th), h / sen(th));        // cinemática en un plano equivalente
        } };
    },
    alturaMax() {
      const desdeSim = Math.random() < 0.5, u = desdeSim ? entre(2, 6, 0.5) : entre(5, 30, 1), H = u * u / (2 * G);
      return { grupo: 'conservacion', termino: 'Determina',
        texto: `Se lanza una pelota verticalmente hacia arriba con una rapidez de ${n(u, 1)} m s⁻¹. Despreciando la resistencia del aire, determina la altura máxima que alcanza sobre el punto de lanzamiento.`,
        figura: { tipo: 'vertical', u }, unidad: 'm', respuesta: H,
        pista: `En la altura máxima ${v('v')} = 0: ½${v('mu')}² = ${v('mgh')}.`,
        errores: [{ valor: u * u / G, texto: `Revisa el despeje: ${v('h')} = ${v('u')}²/(2${v('g')}).` }, { valor: u / G, texto: `Eso es el tiempo de subida (${v('u')}/${v('g')}).` }],
        resolucion: paso([`½${v('mu')}² = ${v('mgh')} ⇒ ${v('h')} = ${v('u')}²/(2${v('g')})`, `${v('h')} = ${n(u, 1)}² / (2 × 9,81) = <b>${c3(H)} m</b>`]),
        medir: (En) => desdeSim ? En.simular({ montaje: 'vertical', m: 0.1, u, aire: false }).hMax : (u / G) * u - 0.5 * G * (u / G) ** 2 };
    },
    rapidezAltura() {
      let u, y; do { u = entre(6, 25, 1); y = entre(1, 25, 0.5); } while (u * u - 2 * G * y < 4);
      const vv = Math.sqrt(u * u - 2 * G * y);
      return { grupo: 'conservacion', termino: 'Calcula',
        texto: `Una piedra se lanza hacia arriba a ${n(u, 0)} m s⁻¹. Sin resistencia del aire, calcula su rapidez cuando está a ${n(y, 1)} m sobre el punto de lanzamiento.`,
        figura: { tipo: 'vertical', u, y }, unidad: 'm s⁻¹', respuesta: vv,
        pista: `½${v('mu')}² = ½${v('mv')}² + ${v('mgh')} ⇒ ${v('v')} = √(${v('u')}² − 2${v('gh')}).`,
        errores: [{ valor: Math.sqrt(u * u + 2 * G * y), texto: 'Al subir pierde energía cinética: v² = u² − 2gh.' }, { valor: u * u - 2 * G * y, texto: 'Falta la raíz cuadrada.' }],
        resolucion: paso([`${v('v')} = √(${v('u')}² − 2${v('gh')}) = √(${n(u, 0)}² − 2 × 9,81 × ${n(y, 1)})`, `${v('v')} = <b>${c3(vv)} m s⁻¹</b>`]),
        medir: () => { const t = (u - Math.sqrt(u * u - 2 * G * y)) / G; return Math.abs(u - G * t); } };
    },
    trabajoNeto() {
      const m = entre(800, 2000, 50), kmh0 = entre(0, 90, 10), kmh1 = entre(10, 120, 10);
      if (kmh0 === kmh1) return TIPOS.trabajoNeto();
      const u = kmh0 / 3.6, vv = kmh1 / 3.6, W = 0.5 * m * (vv * vv - u * u);
      return { grupo: 'conservacion', termino: 'Determina',
        texto: `Un auto de ${n(m, 0)} kg pasa de ${n(kmh0, 0)} km h⁻¹ a ${n(kmh1, 0)} km h⁻¹. Determina el trabajo total (de la fuerza resultante) que se hizo sobre el auto, con su signo.`,
        figura: null, unidad: 'J', respuesta: W,
        pista: `Teorema del trabajo y la energía: ${s_('W', 'neto')} = Δ${ek} = ½${v('m')}(${v('v')}² − ${v('u')}²), con las rapideces en m s⁻¹.`,
        errores: [{ valor: 0.5 * m * (vv - u) ** 2 * Math.sign(vv - u), texto: 'Se restan las energías cinéticas, no las rapideces: ½m(v² − u²).' }, { valor: 0.5 * m * (kmh1 * kmh1 - kmh0 * kmh0), texto: 'Pasa las rapideces a m s⁻¹ (÷ 3,6).' }],
        resolucion: paso([`${v('u')} = ${n(kmh0, 0)}/3,6 = ${c3(u)} m s⁻¹; ${v('v')} = ${n(kmh1, 0)}/3,6 = ${c3(vv)} m s⁻¹`, `${s_('W', 'neto')} = ½ × ${n(m, 0)} × (${c3(vv)}² − ${c3(u)}²) = <b>${c3(W)} J</b>`]),
        medir: () => { const s = 100, a = (vv * vv - u * u) / (2 * s); return m * a * s; } };
    },

    /* ================= Fuerzas resistivas ================= */
    disipada() {
      const m = entre(0.5, 10, 0.5), mu = entre(0.1, 0.6, 0.05), d = entre(1, 10, 0.5), E = mu * m * G * d;
      return { grupo: 'disipacion', termino: 'Calcula',
        texto: `Un bloque de ${n(m, 1)} kg se desliza ${n(d, 1)} m por un suelo horizontal con coeficiente de rozamiento ${n(mu, 2)}. Calcula la energía que se disipa.`,
        figura: { tipo: 'horizontal', m, mu, d }, unidad: 'J', respuesta: E,
        pista: `En suelo horizontal ${s_('F', 'N')} = ${v('mg')} y ${s_('F', 'f')} = ${v('μmg')}; energía disipada = ${s_('F', 'f')}${v('d')}.`,
        errores: [{ valor: mu * m * G, texto: 'Esa es la fuerza de rozamiento. Multiplícala por la distancia.' }, { valor: m * G * d, texto: 'Falta el coeficiente de rozamiento.' }, { valor: -E, texto: 'La energía disipada es positiva (el trabajo del rozamiento es −E).' }],
        resolucion: paso([`${s_('F', 'f')} = ${v('μmg')} = ${n(mu, 2)} × ${n(m, 1)} × 9,81 = ${c3(mu * m * G)} N`, `${s_('E', 'disipada')} = ${s_('F', 'f')}${v('d')} = ${c3(mu * m * G)} × ${n(d, 1)} = <b>${c3(E)} J</b>`]),
        medir: () => -integrar(() => -mu * m * G, 0, d) };
    },
    rapidezRoz() {
      let h, th, mu; do { h = entre(0.1, 0.6, 0.05); th = entre(20, 45, 5); mu = entre(0.02, 0.2, 0.01); } while (Math.tan(th * RAD) <= mu + 0.05);
      const m = entre(0.25, 1, 0.25), d = h / sen(th), Ed = mu * m * G * cos(th) * d, vv = Math.sqrt(2 * (m * G * h - Ed) / m);
      return { grupo: 'disipacion', termino: 'Calcula',
        texto: `Un carrito de ${n(m, 2)} kg sale del reposo a ${n(h, 2)} m de altura en una rampa de ${n(th, 0)}° con coeficiente de rozamiento ${n(mu, 2)}. Calcula su rapidez al pie de la rampa.`,
        figura: { tipo: 'rampa', th, h, mu, baja: true }, unidad: 'm s⁻¹', respuesta: vv,
        pista: `${v('mgh')} = ½${v('mv')}² + energía disipada, con energía disipada = ${v('μmg')} cos ${v('θ')} × ${v('d')} y ${v('d')} = ${v('h')} / sen ${v('θ')}.`,
        errores: [{ valor: Math.sqrt(2 * G * h), texto: 'Esa es la rapidez sin rozamiento: resta la energía disipada.' }, { valor: Math.sqrt(Math.max(0, 2 * (m * G * h - mu * m * G * d) / m)), texto: 'En la rampa la normal es mg cos θ, no mg.' }],
        resolucion: paso([`${v('d')} = ${n(h, 2)} / sen ${n(th, 0)}° = ${c3(d)} m; ${s_('E', 'disipada')} = ${n(mu, 2)} × ${n(m, 2)} × 9,81 × cos ${n(th, 0)}° × ${c3(d)} = ${c3(Ed)} J`,
          `½${v('mv')}² = ${c3(m * G * h)} − ${c3(Ed)} ⇒ ${v('v')} = <b>${c3(vv)} m s⁻¹</b>`]),
        medir: (En) => { const s = En.simular({ montaje: 'pista', salida: 'rampa', m, h, thA: th, thB: 30, mu, k: 200, dx: 0.06 }); return s.piezas.find(q => q.seg.nombre === 'horizontal' && q.sigma > 0).v0; } };
    },
    frenado() {
      const kmh = entre(30, 110, 5), mu = entre(0.3, 0.8, 0.05), vv = kmh / 3.6, d = vv * vv / (2 * mu * G);
      return { grupo: 'disipacion', termino: 'Determina',
        texto: `Un auto que va a ${n(kmh, 0)} km h⁻¹ frena con las ruedas bloqueadas sobre un asfalto horizontal (coeficiente de rozamiento ${n(mu, 2)}). Determina la distancia de frenado.`,
        figura: { tipo: 'horizontal', auto: true, mu, kmh }, unidad: 'm', respuesta: d,
        pista: `Toda la ${ek} se disipa: ½${v('mv')}² = ${v('μmg')}${v('d')}. La masa se cancela.`,
        errores: [{ valor: (kmh * kmh) / (2 * mu * G), texto: 'Pasa la rapidez a m s⁻¹ (÷ 3,6).' }, { valor: vv * vv / (mu * G), texto: 'Revisa el ½ de la energía cinética.' }],
        resolucion: paso([`${v('v')} = ${n(kmh, 0)}/3,6 = ${c3(vv)} m s⁻¹`, `${v('d')} = ${v('v')}²/(2${v('μg')}) = ${c3(vv)}² / (2 × ${n(mu, 2)} × 9,81) = <b>${c3(d)} m</b>`]),
        medir: () => { const a = -mu * G, t = vv / (-a); return vv * t + 0.5 * a * t * t; } };
    },
    fuerzaRoz() {
      const m = entre(0.2, 5, 0.1), vv = entre(1, 8, 0.5), d = entre(0.5, 6, 0.5), F = 0.5 * m * vv * vv / d;
      return { grupo: 'disipacion', termino: 'Determina',
        texto: `Un disco de ${n(m, 1)} kg se lanza a ${n(vv, 1)} m s⁻¹ sobre una superficie horizontal y se detiene después de recorrer ${n(d, 1)} m. Determina la fuerza media de rozamiento.`,
        figura: { tipo: 'horizontal', m, v: vv, d }, unidad: 'N', respuesta: F,
        pista: `El trabajo del rozamiento quita toda la ${ek}: ${s_('F', 'f')}${v('d')} = ½${v('mv')}².`,
        errores: [{ valor: m * vv * vv / d, texto: 'Revisa el ½ de la energía cinética.' }, { valor: 0.5 * m * vv * vv, texto: 'Esa es la energía disipada. Divídela entre la distancia.' }, { valor: m * vv / d, texto: 'Usa la energía cinética (½mv²), no la cantidad de movimiento.' }],
        resolucion: paso([`${ek} = ½ × ${n(m, 1)} × ${n(vv, 1)}² = ${c3(0.5 * m * vv * vv)} J`, `${s_('F', 'f')} = ${ek}/${v('d')} = ${c3(0.5 * m * vv * vv)} / ${n(d, 1)} = <b>${c3(F)} N</b>`]),
        medir: () => { const a = vv * vv / (2 * d); return m * a; } };
    },

    /* ================= Potencia ================= */
    potMedia() {
      const m = entre(50, 800, 10), h = entre(3, 30, 1), t = entre(5, 60, 1), P = m * G * h / t;
      return { grupo: 'potencia', termino: 'Calcula',
        texto: `Una grúa sube una carga de ${n(m, 0)} kg a velocidad constante hasta ${n(h, 0)} m de altura en ${n(t, 0)} s. Calcula la potencia útil de la grúa.`,
        figura: { tipo: 'grua', m, h }, unidad: 'W', respuesta: P,
        pista: `${v('P')} = Δ${v('W')}/Δ${v('t')}, con Δ${v('W')} = ${v('mgh')} (lo que gana la carga).`,
        errores: [{ valor: m * G * h, texto: 'Ese es el trabajo. La potencia es el trabajo por unidad de tiempo.' }, { valor: m * h / t, texto: 'Falta g: el peso es mg.' }, { valor: m * G * t / h, texto: 'Revisa el cociente: P = mgh / t.' }],
        resolucion: paso([`${v('W')} = ${v('mgh')} = ${n(m, 0)} × 9,81 × ${n(h, 0)} = ${c3(m * G * h)} J`, `${v('P')} = ${v('W')}/${v('t')} = ${c3(m * G * h)} / ${n(t, 0)} = <b>${c3(P)} W</b>`]),
        medir: () => { const vv = h / t; return m * G * vv; } };
    },
    pFv() {
      const kmh = entre(36, 126, 9), F = entre(200, 1500, 50), vv = kmh / 3.6, P = F * vv;
      return { grupo: 'potencia', termino: 'Calcula',
        texto: `Un auto va por una carretera horizontal a ${n(kmh, 0)} km h⁻¹ constantes. La resistencia del aire y la rodadura suman ${n(F, 0)} N. Calcula la potencia que entrega el motor a las ruedas.`,
        figura: null, unidad: 'W', respuesta: P,
        pista: `A rapidez constante el motor compensa la resistencia: ${v('P')} = ${v('Fv')}, con ${v('v')} en m s⁻¹.`,
        errores: [{ valor: F * kmh, texto: 'Pasa la rapidez a m s⁻¹ (÷ 3,6).' }, { valor: F / vv, texto: 'P = F × v, no F / v.' }],
        resolucion: paso([`${v('v')} = ${n(kmh, 0)}/3,6 = ${c3(vv)} m s⁻¹`, `${v('P')} = ${v('Fv')} = ${n(F, 0)} × ${c3(vv)} = <b>${c3(P)} W</b>`]),
        medir: () => { const t = 10; return F * vv * t / t; } };
    },
    pCuesta() {
      const m = entre(0.25, 1, 0.25), th = entre(5, 30, 1), mu = entre(0, 0.2, 0.01), vv = entre(0.1, 0.5, 0.05);
      const F = m * G * (sen(th) + mu * cos(th)), P = F * vv;
      return { grupo: 'potencia', termino: 'Calcula',
        texto: `Un motor sube un carrito de ${n(m, 2)} kg por una rampa de ${n(th, 0)}° a ${n(vv, 2)} m s⁻¹ constantes. El coeficiente de rozamiento es ${n(mu, 2)}. Calcula la potencia que el motor entrega a la cuerda.`,
        figura: { tipo: 'motor', th, v: vv, mu }, unidad: 'W', respuesta: P,
        pista: `A rapidez constante ${s_('F', 'T')} = ${v('mg')} sen ${v('θ')} + ${v('μmg')} cos ${v('θ')}; después ${v('P')} = ${s_('F', 'T')}${v('v')}.`,
        errores: [{ valor: m * G * sen(th) * vv, texto: 'Falta el rozamiento: la cuerda también lo compensa.' }, { valor: m * G * vv, texto: 'La cuerda no levanta todo el peso: solo mg sen θ, más el rozamiento.' }].filter(e => Math.abs(e.valor - P) > 0.05 * P),
        resolucion: paso([`${s_('F', 'T')} = ${n(m, 2)} × 9,81 × (sen ${n(th, 0)}° + ${n(mu, 2)} × cos ${n(th, 0)}°) = ${c3(F)} N`, `${v('P')} = ${s_('F', 'T')}${v('v')} = ${c3(F)} × ${n(vv, 2)} = <b>${c3(P)} W</b>`]),
        medir: (En) => { const s = En.simular({ montaje: 'motor', m, th, mu, v: vv, eta: 0.7 }), f = s.fases; return s.estado((f.T1 + f.T2) / 2).P; } };
    },

    /* ================= Rendimiento, Sankey y combustibles ================= */
    rendimiento() {
      const m = entre(5, 200, 5), h = entre(2, 20, 1), eta = entre(0.3, 0.9, 0.05), Eu = m * G * h, Ein = Math.round(Eu / eta / 10) * 10;
      const R = 100 * Eu / Ein;
      return { grupo: 'rendimiento', termino: 'Calcula',
        texto: `Un motor eléctrico consume ${n(Ein, 0)} J para subir ${n(m, 0)} kg a ${n(h, 0)} m de altura. Calcula su rendimiento (en %).`,
        figura: { tipo: 'grua', m, h }, unidad: '%', respuesta: R,
        pista: `Rendimiento = energía útil / energía de entrada × 100 %, con energía útil = ${v('mgh')}.`,
        errores: [{ valor: 100 * Ein / Eu, texto: 'Invertiste el cociente: el rendimiento nunca pasa del 100 %.' }, { valor: Eu / Ein, texto: 'Exprésalo en porcentaje (× 100).' }, { valor: 100 - R, texto: 'Ese es el porcentaje que se disipa.' }],
        resolucion: paso([`Energía útil = ${v('mgh')} = ${n(m, 0)} × 9,81 × ${n(h, 0)} = ${c3(Eu)} J`, `Rendimiento = ${c3(Eu)} / ${n(Ein, 0)} × 100 % = <b>${n(R, 1)} %</b>`]),
        medir: () => 100 * (m * G * h) / Ein };
    },
    entrada() {
      const P = entre(100, 3000, 50), eta = entre(0.2, 0.95, 0.05), t = entre(10, 120, 10), Ein = P * t / eta;
      return { grupo: 'rendimiento', termino: 'Calcula',
        texto: `Un motor con un rendimiento del ${n(eta * 100, 0)} % entrega una potencia útil de ${n(P, 0)} W durante ${n(t, 0)} s. Calcula la energía eléctrica que consume en ese tiempo.`,
        figura: null, unidad: 'J', respuesta: Ein,
        pista: `Energía útil = ${v('P')}${v('t')}; energía de entrada = energía útil / rendimiento.`,
        errores: [{ valor: P * t * eta, texto: 'Así la entrada te queda menor que la salida útil: divide entre el rendimiento.' }, { valor: P * t, texto: 'Esa es la energía útil. El motor consume más, porque parte se disipa.' }, { valor: P / eta, texto: 'Esa es la potencia de entrada. Multiplícala por el tiempo.' }],
        resolucion: paso([`Energía útil = ${n(P, 0)} × ${n(t, 0)} = ${c3(P * t)} J`, `Energía de entrada = ${c3(P * t)} / ${n(eta, 2)} = <b>${c3(Ein)} J</b>`]),
        medir: () => (P / eta) * t };
    },
    leerSankey() {
      const c = azar([
        { ent: ['electrica', 'eléctrica'], sal: [['luz', 'luz', true], ['termAmb', 'térmica', false]], tot: entre(40, 200, 10) },
        { ent: ['quimica', 'química'], sal: [['cinetica', 'cinética', true], ['termEscape', 'térmica (gases)', false], ['sonido', 'sonido', false]], tot: entre(100, 400, 20) },
        { ent: ['electrica', 'eléctrica'], sal: [['gravitatoria', 'potencial gravitatoria', true], ['termMotor', 'térmica en el motor', false], ['sonido', 'sonido', false]], tot: entre(200, 1000, 50) }]);
      // reparto con valores enteros que suman la entrada
      const k = c.sal.length; let partes; do { partes = c.sal.map(() => Math.random() + 0.15); } while (false);
      const suma = partes.reduce((a, b) => a + b, 0); let vals = partes.map(p => Math.max(1, Math.round(c.tot * p / suma)));
      vals[k - 1] = c.tot - vals.slice(0, k - 1).reduce((a, b) => a + b, 0);
      if (vals[k - 1] <= 0) return TIPOS.leerSankey();
      const pideRend = Math.random() < 0.5, oculta = pideRend ? -1 : 1 + Math.floor(Math.random() * (k - 1));
      const util = vals[0], R = 100 * util / c.tot;
      const sal = c.sal.map(([id, nombre, u], i) => ({ id, nombre, util: u, val: vals[i], oculta: i === oculta }));
      if (pideRend) return { grupo: 'rendimiento', termino: 'Determina',
        texto: `El diagrama de Sankey (en J) muestra las transferencias de energía de un aparato. Determina su rendimiento (en %).`,
        figura: { tipo: 'sankey', ent: c.ent, tot: c.tot, sal }, unidad: '%', respuesta: R,
        pista: 'Rendimiento = energía útil (la flecha que sigue hacia la derecha) / energía de entrada × 100 %.',
        errores: [{ valor: 100 - R, texto: 'Ese es el porcentaje disipado (las flechas hacia abajo).' }, { valor: util / c.tot, texto: 'Exprésalo en porcentaje (× 100).' }],
        resolucion: paso([`Útil: ${util} J; entrada: ${c.tot} J`, `Rendimiento = ${util} / ${c.tot} × 100 % = <b>${n(R, 1)} %</b>`]),
        medir: () => 100 * (c.tot - vals.slice(1).reduce((a, b) => a + b, 0)) / c.tot };
      const falta = vals[oculta];
      return { grupo: 'rendimiento', termino: 'Determina',
        texto: `El diagrama de Sankey (en J) muestra las transferencias de energía de un aparato. Falta el valor de la flecha «${sal[oculta].nombre}». Determínalo.`,
        figura: { tipo: 'sankey', ent: c.ent, tot: c.tot, sal }, unidad: 'J', respuesta: falta,
        pista: 'La energía se conserva: la entrada es igual a la suma de todas las salidas.',
        errores: [{ valor: c.tot - util, texto: 'Resta todas las demás salidas, no solo la útil.' }],
        resolucion: paso([`${c.tot} = ${vals.map((x, i) => i === oculta ? '?' : x).join(' + ')}`, `? = <b>${falta} J</b>`]),
        medir: () => c.tot - vals.reduce((a, b, i) => a + (i === oculta ? 0 : b), 0) };
    },
    combustible() {
      const c = azar([{ nom: 'gas natural', ED: 55 }, { nom: 'carbón', ED: 30 }, { nom: 'petróleo', ED: 45 }, { nom: 'madera', ED: 16 }]);
      const E = entre(100, 900, 50), eta = entre(0.3, 0.5, 0.05), mF = E / (eta * c.ED);
      return { grupo: 'rendimiento', termino: 'Calcula',
        texto: `Una central térmica de ${c.nom} (densidad de energía ${n(c.ED, 0)} MJ kg⁻¹) tiene un rendimiento del ${n(eta * 100, 0)} %. Calcula la masa de combustible que debe quemar para producir ${n(E, 0)} MJ de energía eléctrica.`,
        figura: null, unidad: 'kg', respuesta: mF,
        pista: 'Energía del combustible = energía eléctrica / rendimiento; masa = energía del combustible / densidad de energía.',
        errores: [{ valor: E / c.ED, texto: 'Falta el rendimiento: hay que quemar más combustible, porque solo una parte se convierte en eléctrica.' }, { valor: E * eta / c.ED, texto: 'Divide entre el rendimiento, no multipliques: la energía del combustible es mayor que la eléctrica.' }, { valor: E * 1e6 / (eta * c.ED), texto: 'Los MJ se cancelan: no hace falta pasar a J.' }],
        resolucion: paso([`Energía del combustible = ${n(E, 0)} / ${n(eta, 2)} = ${c3(E / eta)} MJ`, `Masa = ${c3(E / eta)} / ${n(c.ED, 0)} = <b>${c3(mF)} kg</b>`]),
        medir: () => (E * 1e6) / eta / (c.ED * 1e6) };
    },

    /* ================= Explica ================= */
    explica() {
      const q = azar(EXPLICA);
      const orden = mezclar(q.opciones.map((o, i) => i));
      return { grupo: 'explica', termino: 'Explica', texto: q.texto, figura: null, opciones: orden.map(i => q.opciones[i]), explicacion: q.explicacion };
    }
  };

  const EXPLICA = [
    { texto: 'Un bloque se desliza por una mesa horizontal. Explica cuánto trabajo hace la fuerza normal.',
      opciones: [['Ninguno: es perpendicular al desplazamiento (cos 90° = 0).', true],
        ['Un trabajo igual al del peso, porque son iguales y opuestas.', false, 'El peso tampoco trabaja en una mesa horizontal: también es perpendicular al desplazamiento.'],
        ['Un trabajo positivo, porque sostiene al bloque.', false, 'Sostener no es desplazar en la dirección de la fuerza.']],
      explicacion: 'W = Fs cos θ con θ = 90°. Una fuerza perpendicular al movimiento no cambia la energía cinética.' },
    { texto: 'Una pelota rueda y se detiene. Explica qué pasó con su energía cinética.',
      opciones: [['Se transfirió al entorno, sobre todo como energía térmica (y algo de sonido): la energía total se conserva.', true],
        ['Se destruyó por el rozamiento.', false, 'La energía no se destruye: se transforma o se transfiere.'],
        ['Se convirtió en energía potencial gravitatoria.', false, 'La pelota no subió: su energía potencial no cambió.']],
      explicacion: 'La energía mecánica se disipa: pasa a energía interna de la pelota, el suelo y el aire, que ya no se puede recuperar fácilmente como movimiento.' },
    { texto: 'Explica por qué ninguna máquina real tiene un rendimiento del 100 %.',
      opciones: [['Siempre hay fuerzas resistivas (rozamiento, aire, resistencia eléctrica) que disipan parte de la energía.', true],
        ['Porque las máquinas destruyen parte de la energía.', false, 'La energía no se destruye: se disipa en formas no útiles.'],
        ['Porque la energía de entrada siempre es menor que la de salida.', false, 'Al revés: la salida útil es menor que la entrada.']],
      explicacion: 'Toda la energía de entrada sale, pero una parte sale como energía térmica no deseada: por eso la útil es menor.' },
    { texto: 'Dos esferas de masas distintas se sueltan desde la misma altura por una rampa sin rozamiento. Explica cuál llega abajo con mayor rapidez.',
      opciones: [['Las dos llegan con la misma rapidez: en mgh = ½mv² la masa se cancela.', true],
        ['La más pesada, porque tiene más energía potencial.', false, 'Tiene más energía, pero también necesita más para la misma rapidez.'],
        ['La más liviana, porque es más fácil de mover.', false, 'Sin rozamiento, v = √(2gh) no depende de la masa.']],
      explicacion: 'v = √(2gh). Las energías sí son distintas (proporcionales a m), pero la rapidez es la misma.' },
    { texto: 'Un auto necesita más potencia para subir una cuesta a 60 km/h que para ir por un llano a 60 km/h. Explica por qué.',
      opciones: [['En la cuesta el motor también tiene que vencer la componente del peso a lo largo de la cuesta: mayor fuerza a la misma rapidez, y P = Fv.', true],
        ['Porque en la cuesta el auto pesa más.', false, 'El peso es el mismo; lo que cambia es la fuerza que hace falta para compensarlo a lo largo de la cuesta.'],
        ['Porque en la cuesta la rapidez es mayor.', false, 'La rapidez es la misma (60 km/h).']],
      explicacion: 'P = Fv: misma v, más fuerza (resistencias + mg sen θ) ⇒ más potencia. Esa potencia extra va a energía potencial gravitatoria.' },
    { texto: 'Explica qué representa el área bajo una gráfica fuerza–desplazamiento.',
      opciones: [['El trabajo que hace esa fuerza.', true],
        ['La potencia de la fuerza.', false, 'El área tiene unidades de N × m = J: es una energía, no una potencia.'],
        ['El impulso de la fuerza.', false, 'El impulso es el área bajo la gráfica fuerza–tiempo.']],
      explicacion: 'W = Σ F Δs: el área bajo la F–s, también cuando la fuerza no es constante (como en un resorte).' },
    { texto: 'Una persona sostiene una maleta quieta durante un minuto y se cansa. Explica cuánto trabajo hace sobre la maleta.',
      opciones: [['Ninguno: la maleta no se desplaza. El cansancio se debe a la energía que usan sus músculos internamente.', true],
        ['Mucho, porque está haciendo fuerza durante mucho tiempo.', false, 'El trabajo es fuerza por desplazamiento, no fuerza por tiempo.'],
        ['El trabajo es mgh, con h la altura a la que la sostiene.', false, 'mgh sería el trabajo para subirla; mientras está quieta, Δh = 0.']],
      explicacion: 'W = Fs cos θ con s = 0. Los músculos sí convierten energía química en térmica, pero no hacen trabajo sobre la maleta.' },
    { texto: 'Un péndulo oscila y cada vez llega un poco menos alto. Explica qué afirmación es correcta.',
      opciones: [['La energía total se conserva, pero la mecánica disminuye: la resistencia del aire la convierte en energía térmica.', true],
        ['La energía mecánica se conserva, pero la total disminuye.', false, 'Es al revés: la total siempre se conserva.'],
        ['La energía potencial se convierte en altura perdida.', false, 'La altura no es una forma de energía; la Ep depende de la altura.']],
      explicacion: 'Sin fuerzas resistivas, la energía mecánica se conservaría y el péndulo llegaría siempre a la misma altura.' }
  ];

  const GRUPOS = [['todos', 'Todos'], ['trabajo', 'Trabajo'], ['energia', 'Energía'], ['conservacion', 'Conservación'], ['disipacion', 'Rozamiento'], ['potencia', 'Potencia'], ['rendimiento', 'Rendimiento y Sankey'], ['explica', 'Explica']];
  const LISTA = Object.keys(TIPOS);
  const GRUPO_DE = { wOblicua: 'trabajo', wArea: 'trabajo', wPeso: 'trabajo', ekDeP: 'energia', elastica: 'energia', resorteRapidez: 'energia', compresion: 'energia',
    rapidezAbajo: 'conservacion', alturaMax: 'conservacion', rapidezAltura: 'conservacion', trabajoNeto: 'conservacion', disipada: 'disipacion', rapidezRoz: 'disipacion',
    frenado: 'disipacion', fuerzaRoz: 'disipacion', potMedia: 'potencia', pFv: 'potencia', pCuesta: 'potencia', rendimiento: 'rendimiento', entrada: 'rendimiento',
    leerSankey: 'rendimiento', combustible: 'rendimiento', explica: 'explica' };
  // si con los datos sorteados un error típico da casi lo mismo que la respuesta (p. ej. cos 15° ≈ 1), se sortea de nuevo
  const ambiguo = (e) => !e.opciones && (e.errores || []).some(q => Math.abs(q.valor - e.respuesta) <= 0.05 * Math.abs(e.respuesta) + (e.tolAbs || 0) * 2);
  function generar(tipo) {
    let e, k = 0;
    do { e = TIPOS[tipo](); } while (ambiguo(e) && ++k < 30);
    // si aun así un error típico queda muy cerca de la respuesta, ese error no se usa como pista
    if (ambiguo(e)) e.errores = e.errores.filter(q => Math.abs(q.valor - e.respuesta) > 0.05 * Math.abs(e.respuesta) + (e.tolAbs || 0) * 2);
    e.tipo = tipo; e.tol = e.tol || 0.02; return e;
  }
  function generarDeGrupo(grupo, anterior) {
    const tipos = LISTA.filter(t => grupo === 'todos' || GRUPO_DE[t] === grupo);
    const otros = tipos.filter(t => t !== anterior || tipos.length === 1 || t === 'explica');
    return generar(azar(otros.length ? otros : tipos));
  }
  // corrección de un valor (la usan la pantalla y las pruebas)
  function corregir(e, x) {
    const cerca = (a, b) => Math.abs(a - b) <= (e.tolAbs || 0) + e.tol * Math.abs(b) + 1e-12;
    if (cerca(x, e.respuesta)) return { bien: true };
    const er = (e.errores || []).find(q => cerca(x, q.valor));
    if (er) return { bien: false, texto: er.texto };
    if (Math.abs(e.respuesta) > 1e-9 && cerca(-x, e.respuesta)) return { bien: false, texto: 'El valor está bien; revisa el signo.' };
    if ([100, 1000, 0.01, 0.001, 3.6, 1 / 3.6].some(f => Math.abs(e.respuesta) > 1e-9 && Math.abs(x * f - e.respuesta) <= e.tol * Math.abs(e.respuesta))) return { bien: false, texto: 'El número se parece, pero revisa las unidades (cm → m, g → kg, km h⁻¹ → m s⁻¹, %).' };
    return { bien: false, texto: e.pista };
  }

  const api = { TIPOS, LISTA, GRUPOS, GRUPO_DE, EXPLICA, generar, generarDeGrupo, corregir, c3 };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else raiz.PracticarEnergia = api;
})(this);
