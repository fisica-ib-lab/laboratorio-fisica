/* Simulación A.2 · Choques — Practicar: generador de ejercicios con datos al azar. Sin pantalla (también lo usan las pruebas).

   Cada ejercicio: { tipo, grupo, termino, texto, figura, unidad, respuesta, tol, pista, errores, resolucion, medir }
     · termino: término de instrucción del IB.
     · figura: lo que se dibuja (solo datos del enunciado; nunca la respuesta).
     · respuesta: valor exacto con los datos del enunciado; se acepta ±tol (2 %).
     · errores: [{ valor, texto }] valores que salen de un error típico, con su pista propia.
     · medir(Ch): lo que mide comun/choques.js (o un cálculo independiente) con esos mismos datos; las pruebas lo comparan.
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
  const ek = s_('E', 'k');
  const signo = (x) => (x >= 0 ? '+' : '−') + Math.abs(x).toFixed(2).replace('.', ',');
  // integral numérica (trapecios finos) de una F(t) a tramos lineales: comprobación independiente del área
  const integrar = (pts) => { let s = 0; for (let i = 1; i < pts.length; i++) { const [t0, f0] = pts[i - 1], [t1, f1] = pts[i]; const k = 200; for (let j = 0; j < k; j++) { const a = t0 + (t1 - t0) * j / k, b = t0 + (t1 - t0) * (j + 1) / k; const fa = f0 + (f1 - f0) * (a - t0) / (t1 - t0), fb = f0 + (f1 - f0) * (b - t0) / (t1 - t0); s += (fa + fb) / 2 * (b - a); } } return s; };

  const TIPOS = {
    /* ---------- Cantidad de movimiento y F = Δp/Δt ---------- */
    pUnidades() {
      const c = azar([
        { obj: 'una pelota de béisbol', g: entre(140, 150, 1), kmh: entre(120, 160, 2) },
        { obj: 'una pelota de tenis', g: entre(56, 60, 1), kmh: entre(150, 220, 5) },
        { obj: 'una bala', g: entre(8, 12, 1), kmh: entre(1800, 3000, 100) },
        { obj: 'un balón de fútbol', g: entre(410, 450, 5), kmh: entre(60, 110, 5) }]);
      const m = c.g / 1000, u = c.kmh / 3.6, p = m * u;
      return { grupo: 'p', termino: 'Calcula',
        texto: `Calcula la cantidad de movimiento de ${c.obj} de ${c.g} g que se mueve a ${c.kmh} km h⁻¹.`, figura: null, unidad: 'kg m s⁻¹', respuesta: p,
        pista: `${v('p')} = ${v('mv')} en unidades del SI: masa en kg y velocidad en m s⁻¹ (÷ 3,6).`,
        errores: [{ valor: c.g * u, texto: 'La masa va en kg: divide los gramos entre 1000.' }, { valor: m * c.kmh, texto: 'La velocidad va en m s⁻¹: divide los km h⁻¹ entre 3,6.' }, { valor: c.g * c.kmh, texto: 'Pasa la masa a kg y la velocidad a m s⁻¹ antes de multiplicar.' }],
        resolucion: paso([`${v('m')} = ${c.g} g = ${c3(m)} kg; ${v('v')} = ${c.kmh} / 3,6 = ${c3(u)} m s⁻¹`, `${v('p')} = ${v('mv')} = ${c3(m)} × ${c3(u)} = <b>${c3(p)} kg m s⁻¹</b>`]),
        medir: () => m * u };
    },
    dpRebote() {
      const vertical = Math.random() < 0.5, m = vertical ? entre(0.05, 0.6, 0.05) : entre(0.05, 0.5, 0.05), u = entre(3, 15, 0.5), vv = entre(1, u, 0.5);
      const dp = m * (u + vv);
      const que = vertical ? `Una pelota de ${n(m, 2)} kg cae y llega al suelo a ${n(u, 1)} m s⁻¹; rebota hacia arriba a ${n(vv, 1)} m s⁻¹.` : `Una pelota de ${n(m, 2)} kg llega horizontalmente a una pared a ${n(u, 1)} m s⁻¹ y rebota a ${n(vv, 1)} m s⁻¹.`;
      return { grupo: 'p', termino: 'Determina',
        texto: `${que} Determina el módulo de la variación de su cantidad de movimiento.`, figura: { tipo: 'pared', vertical, u, v: vv }, unidad: 'kg m s⁻¹', respuesta: dp,
        pista: `Antes y después la velocidad tiene sentidos opuestos: toma uno como positivo y escribe ${v('u')} y ${v('v')} con su signo.`,
        errores: [{ valor: m * (u - vv), texto: 'Restaste las rapideces. La velocidad cambió de sentido: |Δp| = m(u + v).' }],
        resolucion: paso([`${vertical ? 'Arriba' : 'Hacia la pared'} positivo: ${v('u')} = ${vertical ? '−' : '+'}${n(u, 1)} m s⁻¹, ${v('v')} = ${vertical ? '+' : '−'}${n(vv, 1)} m s⁻¹`,
          `Δ${v('p')} = ${v('m')}(${v('v')} − ${v('u')}) ⇒ |Δ${v('p')}| = ${n(m, 2)} × (${n(vv, 1)} + ${n(u, 1)}) = <b>${c3(dp)} kg m s⁻¹</b>`]),
        medir: (Ch) => { if (vertical) return Math.abs(m * vv - m * (-u)); const s = Ch.simular({ montaje: 'tope', tipo: 'inelastico', mA: m, uA: u, e: vv / u, rigidez: 'rigido' }); return Math.abs(m * (s.estado(s.t2 + 1e-9).vA - u)); } };
    },
    fuerzaMedia() {
      // rebote vertical: el suelo ejerce Δp/Δt + mg (el peso no es despreciable si el contacto es largo)
      let m, u, vv, dt, Fs;
      do { m = entre(0.4, 0.7, 0.05); u = entre(3, 7, 0.5); vv = entre(2, u, 0.5); dt = entre(0.04, 0.12, 0.01); Fs = m * (u + vv) / dt + m * G; } while (m * G < 0.05 * Fs);
      return { grupo: 'p', termino: 'Calcula',
        texto: `Un balón de ${n(m, 2)} kg llega al suelo a ${n(u, 1)} m s⁻¹ y rebota hacia arriba a ${n(vv, 1)} m s⁻¹. El contacto con el suelo dura ${n(dt, 2)} s. Calcula la fuerza media que el suelo ejerce sobre el balón.`,
        figura: { tipo: 'pared', vertical: true, u, v: vv }, unidad: 'N', respuesta: Fs,
        pista: `Durante el contacto actúan el suelo y el peso: ${s_('F', 'suelo')} − ${v('mg')} = Δ${v('p')}/Δ${v('t')}.`,
        errores: [{ valor: m * (u + vv) / dt, texto: 'Eso es la fuerza neta. Sobre el balón actúa también el peso: el suelo debe ejercer Δp/Δt + mg.' }, { valor: m * (u - vv) / dt + m * G, texto: 'La velocidad cambia de sentido: |Δp| = m(u + v).' }],
        resolucion: paso([`|Δ${v('p')}| = ${n(m, 2)} × (${n(u, 1)} + ${n(vv, 1)}) = ${c3(m * (u + vv))} kg m s⁻¹ ⇒ ${s_('F', 'neta')} = ${c3(m * (u + vv))} / ${n(dt, 2)} = ${c3(m * (u + vv) / dt)} N`,
          `${s_('F', 'suelo')} = ${s_('F', 'neta')} + ${v('mg')} = ${c3(m * (u + vv) / dt)} + ${c3(m * G)} = <b>${c3(Fs)} N</b>`]),
        medir: () => (m * vv - m * (-u)) / dt + m * G };
    },
    chorro() {
      if (Math.random() < 0.5) {
        const R = entre(0.2, 1.5, 0.1), vv = entre(5, 20, 1), F = R * vv;
        return { grupo: 'p', termino: 'Calcula',
          texto: `Una manguera lanza ${n(R, 1)} kg de agua por segundo horizontalmente contra una pared, a ${n(vv, 0)} m s⁻¹. El agua se detiene al chocar y cae. Calcula la fuerza que el agua ejerce sobre la pared.`,
          figura: { tipo: 'manguera', v: vv }, unidad: 'N', respuesta: F,
          pista: `${v('F')} = Δ${v('p')}/Δ${v('t')}: cada segundo, ${n(R, 1)} kg de agua pasan de ${n(vv, 0)} m s⁻¹ a 0.`,
          errores: [{ valor: R * G, texto: 'El peso del agua es vertical; aquí interesa la fuerza horizontal: F = (Δm/Δt)·v.' }, { valor: 0.5 * R * vv * vv, texto: 'Eso es energía por segundo (potencia), no fuerza. Usa F = Δp/Δt.' }],
          resolucion: paso([`En 1 s, Δ${v('p')} = ${n(R, 1)} × ${n(vv, 0)} = ${c3(F)} kg m s⁻¹`, `${v('F')} = Δ${v('p')}/Δ${v('t')} = <b>${c3(F)} N</b> (la pared empuja al agua con ${c3(F)} N; por la tercera ley, el agua a la pared igual)`]),
          medir: () => { const dt = 0.01, dm = R * dt; return dm * vv / dt; } };
      }
      const m0 = entre(0.5, 2, 0.25), u = entre(0.3, 1, 0.05), R = entre(0.1, 0.5, 0.05), F = R * u;
      return { grupo: 'p', termino: 'Calcula',
        texto: `Cae arena verticalmente en un carrito de ${n(m0, 2)} kg, a razón de ${n(R, 2)} kg s⁻¹, mientras una persona tira de él para que siga a ${n(u, 2)} m s⁻¹. Calcula la fuerza horizontal que hace la persona (sin rozamiento).`,
        figura: { tipo: 'arena', u }, unidad: 'N', respuesta: F,
        pista: `Aunque el carrito no acelera, su cantidad de movimiento aumenta porque aumenta su masa: ${v('F')} = Δ${v('p')}/Δ${v('t')} = (Δ${v('m')}/Δ${v('t')})${v('v')}.`,
        errores: [{ valor: 0, texto: 'Si F fuera cero, la velocidad disminuiría: la arena hay que acelerarla hasta v.' }, { valor: R * G, texto: 'La arena cae en vertical; la fuerza de la persona es horizontal: F = (Δm/Δt)·v.' }],
        resolucion: paso([`Cada segundo, ${n(R, 2)} kg de arena pasan de 0 a ${n(u, 2)} m s⁻¹ en horizontal`, `${v('F')} = (Δ${v('m')}/Δ${v('t')})${v('v')} = ${n(R, 2)} × ${n(u, 2)} = <b>${c3(F)} N</b>, aunque ${v('a')} = 0 (por eso ${v('F')} = Δ${v('p')}/Δ${v('t')} es más general que ${v('F')} = ${v('ma')})`]),
        medir: (Ch) => { const s = Ch.simular({ montaje: 'arena', mA: m0, uA: u, R, mantener: true }); return s.estado(Ch.ARENA.t0 + 0.5).F; } };
    },
    reboteOblicuo() {
      const m = entre(0.05, 0.6, 0.05), vv = entre(4, 20, 1), th = azar([20, 25, 30, 35, 40, 45, 50, 55, 60]);
      const dp = 2 * m * vv * Math.cos(th * RAD);
      return { grupo: 'p', termino: 'Determina',
        texto: `Una pelota de ${n(m, 2)} kg choca con una pared lisa a ${n(vv, 0)} m s⁻¹, formando ${th}° con la perpendicular a la pared, y rebota con la misma rapidez y el mismo ángulo. Determina el módulo de la variación de su cantidad de movimiento.`,
        figura: { tipo: 'oblicuo', th, v: vv }, unidad: 'kg m s⁻¹', respuesta: dp,
        pista: `Solo cambia la componente perpendicular a la pared (${v('v')} cos θ), que se invierte; la paralela no cambia.`,
        errores: [{ valor: 2 * m * vv, texto: 'Solo se invierte la componente perpendicular a la pared, no toda la velocidad.' }, { valor: 2 * m * vv * Math.sin(th * RAD), texto: 'El ángulo se mide desde la perpendicular: la componente perpendicular es v cos θ.' }, { valor: 0, texto: 'La rapidez es la misma, pero la velocidad cambió de dirección.' }],
        resolucion: paso([`Componente perpendicular: ${v('v')} cos ${th}° = ${c3(vv * Math.cos(th * RAD))} m s⁻¹, que cambia de signo; la paralela no cambia`,
          `|Δ${v('p')}| = 2${v('mv')} cos θ = 2 × ${n(m, 2)} × ${n(vv, 0)} × cos ${th}° = <b>${c3(dp)} kg m s⁻¹</b>, perpendicular a la pared`]),
        medir: () => { const ui = [vv * Math.cos(th * RAD), vv * Math.sin(th * RAD)], uf = [-ui[0], ui[1]]; return Math.hypot(m * (uf[0] - ui[0]), m * (uf[1] - ui[1])); } };
    },

    /* ---------- Impulso ---------- */
    impulsoV() {
      let m, u, F, ms, vv;
      do { m = entre(0.5, 3, 0.25); u = entre(-1, 1, 0.1); F = entre(2, 20, 0.5) * azar([1, -1]); ms = entre(20, 300, 10); vv = u + F * ms / 1000 / m; } while (Math.abs(vv) > 3 || Math.abs(vv) < 0.05);
      return { grupo: 'impulso', termino: 'Calcula',
        texto: `Un carrito de ${n(m, 2)} kg se mueve a ${signo(u)} m s⁻¹. Recibe una fuerza constante de ${F < 0 ? '−' : '+'}${n(Math.abs(F), 1)} N durante ${ms} ms (derecha +). Calcula su velocidad final, con signo.`,
        figura: { tipo: 'carritos', uno: true, mA: m, uA: u, Fext: F }, unidad: 'm s⁻¹', respuesta: vv, tolAbs: 0.005,
        pista: `${v('J')} = ${v('F')}Δ${v('t')} = Δ${v('p')} = ${v('m')}(${v('v')} − ${v('u')}), con Δ${v('t')} en segundos.`,
        errores: [{ valor: u + F * ms / m, texto: 'Pasa los milisegundos a segundos (÷ 1000).' }, { valor: F * ms / 1000 / m, texto: 'El impulso da Δp: súmale la cantidad de movimiento inicial.' }],
        resolucion: paso([`${v('J')} = ${v('F')}Δ${v('t')} = ${signo(F)} × ${n(ms / 1000, 3)} = ${c3(F * ms / 1000)} N s`, `${v('v')} = ${v('u')} + ${v('J')}/${v('m')} = ${signo(u)} + ${c3(F * ms / 1000)} / ${n(m, 2)} = <b>${c3(vv)} m s⁻¹</b>`]),
        medir: () => { let p = m * u; const k = 1000; for (let i = 0; i < k; i++) p += F * (ms / 1000) / k; return p / m; } };
    },
    areaFt() {
      const forma = azar(['triangulo', 'trapecio']), m = entre(0.2, 2, 0.1), u = entre(0, 2, 0.5);
      const Fp = entre(4, 40, 2), t1 = entre(0.01, 0.04, 0.005), t2 = forma === 'trapecio' ? t1 + entre(0.01, 0.04, 0.005) : t1, t3 = t2 + t1;
      const pts = forma === 'trapecio' ? [[0, 0], [t1, Fp], [t2, Fp], [t3, 0]] : [[0, 0], [t1, Fp], [t3, 0]];
      const J = forma === 'trapecio' ? Fp * (t3 + (t2 - t1)) / 2 : Fp * t3 / 2, vv = u + J / m;
      return { grupo: 'impulso', termino: 'Determina',
        texto: `La gráfica muestra la fuerza horizontal neta sobre un cuerpo de ${n(m, 1)} kg que se movía a ${n(u, 1)} m s⁻¹ en el sentido de la fuerza. Determina su velocidad al final.`,
        figura: { tipo: 'ft', pts }, unidad: 'm s⁻¹', respuesta: vv,
        pista: `El área bajo la gráfica ${v('F')}–${v('t')} es el impulso = Δ${v('p')}.`,
        errores: [{ valor: u + Fp * t3 / m, texto: 'El área no es pico × duración: la fuerza no es constante. Calcula el área del ' + (forma === 'trapecio' ? 'trapecio.' : 'triángulo.') }, { valor: J / m, texto: 'El área da Δp: súmale la cantidad de movimiento inicial.' }],
        resolucion: paso([`Área = ${forma === 'trapecio' ? `½ × (${n(t3, 3)} + ${n(t2 - t1, 3)}) × ${n(Fp, 0)}` : `½ × ${n(t3, 3)} × ${n(Fp, 0)}`} = ${c3(J)} N s = Δ${v('p')}`, `${v('v')} = ${v('u')} + Δ${v('p')}/${v('m')} = ${n(u, 1)} + ${c3(J)} / ${n(m, 1)} = <b>${c3(vv)} m s⁻¹</b>`]),
        medir: () => u + integrar(pts) / m };
    },
    fuerzaMax() {
      const m = entre(0.1, 2, 0.1), u = entre(0.5, 10, 0.5), vv = entre(0, u, 0.5), dt = entre(0.01, 0.2, 0.01);
      const dp = m * (u + vv), Fm = 2 * dp / dt;
      return { grupo: 'impulso', termino: 'Determina',
        texto: `Un cuerpo de ${n(m, 1)} kg choca con una pared a ${n(u, 1)} m s⁻¹ y rebota a ${n(vv, 1)} m s⁻¹. El contacto dura ${n(dt, 2)} s y la fuerza de la pared crece y decrece de forma lineal (gráfica triangular). Determina la fuerza máxima.`,
        figura: { tipo: 'ft', pts: [[0, 0], [dt / 2, 1], [dt, 0]], sinValorF: true }, unidad: 'N', respuesta: Fm,
        pista: `Área del triángulo = ½ ${s_('F', 'máx')} Δ${v('t')} = |Δ${v('p')}|.`,
        errores: [{ valor: dp / dt, texto: 'Esa es la fuerza media. En un pulso triangular, la máxima es el doble de la media.' }, { valor: 2 * m * (u - vv) / dt, texto: 'La velocidad cambia de sentido: |Δp| = m(u + v).' }],
        resolucion: paso([`|Δ${v('p')}| = ${n(m, 1)} × (${n(u, 1)} + ${n(vv, 1)}) = ${c3(dp)} kg m s⁻¹`, `½ × ${s_('F', 'máx')} × ${n(dt, 2)} = ${c3(dp)} ⇒ <b>${s_('F', 'máx')} = ${c3(Fm)} N</b> (el doble de la media, ${c3(dp / dt)} N)`]),
        medir: () => { const a = integrar([[0, 0], [dt / 2, 1], [dt, 0]]); return dp / a; } };
    },
    ftApt() {
      const caso = azar(['constante', 'triangulo', 'negativa']);
      const C = {
        constante: { pts: [[0, 0], [0, 4], [0.3, 4], [0.3, 0], [0.5, 0]], bien: 'Aumenta con pendiente constante hasta t = 0,3 s y después queda constante.' },
        triangulo: { pts: [[0, 0], [0.2, 4], [0.4, 0], [0.5, 0]], bien: 'Aumenta cada vez más rápido hasta t = 0,2 s, luego cada vez más despacio, y queda constante desde t = 0,4 s.' },
        negativa: { pts: [[0, 0], [0, -4], [0.3, -4], [0.3, 0], [0.5, 0]], bien: 'Disminuye con pendiente constante hasta t = 0,3 s y después queda constante.' }
      }[caso];
      const malas = [
        ['Tiene la misma forma que la gráfica F–t: sube y vuelve a cero.', 'p no vuelve a su valor inicial: el impulso recibido no se pierde. La pendiente de la p–t es F, no su valor.'],
        ['Es constante todo el tiempo, porque la masa no cambia.', 'Si actúa una fuerza neta, la cantidad de movimiento cambia: dp/dt = F.'],
        [caso === 'negativa' ? 'Aumenta con pendiente constante hasta t = 0,3 s y después queda constante.' : 'Disminuye con pendiente constante hasta t = 0,3 s y después queda constante.', 'Revisa el signo de la fuerza: la p–t sube si F es positiva y baja si es negativa.'],
        ['Aumenta con pendiente constante durante todo el tiempo.', 'Cuando la fuerza se anula, la pendiente de la p–t es cero: p queda constante.']
      ];
      return { grupo: 'impulso', termino: 'Identifica',
        texto: `La gráfica muestra la fuerza neta sobre un carrito en reposo al comienzo. Identifica cómo es su gráfica cantidad de movimiento–tiempo.`,
        figura: { tipo: 'ft', pts: C.pts }, opciones: mezclar([[C.bien, true]].concat(mezclar(malas).slice(0, 3).map(m => [m[0], false, m[1]]))),
        explicacion: `La pendiente de la ${v('p')}–${v('t')} es la fuerza (${v('F')} = Δ${v('p')}/Δ${v('t')}) y el área bajo la ${v('F')}–${v('t')} es Δ${v('p')}. ${C.bien}` };
    },

    /* ---------- Conservación ---------- */
    unidos() {
      const mA = entre(0.25, 3, 0.25), mB = entre(0.25, 3, 0.25), uA = entre(0.2, 1.5, 0.1), uB = Math.random() < 0.5 ? 0 : -entre(0.1, 1, 0.1);
      const vv = (mA * uA + mB * uB) / (mA + mB);
      return { grupo: 'conservacion', termino: 'Calcula',
        texto: `Un carrito A de ${n(mA, 2)} kg que va a ${n(uA, 1)} m s⁻¹ choca con un carrito B de ${n(mB, 2)} kg ${uB === 0 ? 'en reposo' : `que va a ${n(-uB, 1)} m s⁻¹ en sentido contrario`}. Quedan unidos. Calcula su velocidad después del choque (derecha +, con signo).`,
        figura: { tipo: 'carritos', mA, mB, uA, uB }, unidad: 'm s⁻¹', respuesta: vv, tolAbs: 0.005,
        pista: `${s_('m', 'A')}${s_('u', 'A')} + ${s_('m', 'B')}${s_('u', 'B')} = (${s_('m', 'A')} + ${s_('m', 'B')})${v('v')}, con cada velocidad con su signo.`,
        errores: [{ valor: (uA + uB) / 2, texto: 'No se promedian las velocidades: se conserva la cantidad de movimiento total.' }, { valor: (mA * uA - mB * uB) / (mA + mB), texto: 'B va hacia la izquierda: su cantidad de movimiento es negativa.' }],
        resolucion: paso([`${v('p')} antes = ${n(mA, 2)} × ${n(uA, 1)} + ${n(mB, 2)} × (${n(uB, 1)}) = ${c3(mA * uA + mB * uB)} kg m s⁻¹`, `${v('v')} = ${c3(mA * uA + mB * uB)} / ${n(mA + mB, 2)} = <b>${c3(vv)} m s⁻¹</b>`]),
        medir: (Ch) => { const s = Ch.simular({ tipo: 'unidos', mA, mB, uA, uB }); return s.estado(s.t2 + 1e-9).vA; } };
    },
    frente() {
      // choque real del simulador (restitución al azar); se da vA' y se pide vB'
      let mA, mB, uA, uB, e, s, f;
      do { mA = entre(0.25, 2, 0.25); mB = entre(0.25, 2, 0.25); uA = entre(0.3, 1, 0.05); uB = -entre(0.1, 0.8, 0.05); e = entre(0.2, 1, 0.1); s = (typeof raiz.Choques !== 'undefined' ? raiz.Choques : require('../../comun/choques.js')).simular({ tipo: e === 1 ? 'elastico' : 'inelastico', mA, mB, uA, uB, e }); }
      while (s.t2 === null || s.t2 >= s.tFin || Math.abs((f = s.estado(s.t2 + 1e-9)).vB) < 0.03 || Math.abs(f.vA) < 0.01);
      const vA = Math.round(f.vA * 1000) / 1000, vB = (mA * uA + mB * uB - mA * vA) / mB;
      return { grupo: 'conservacion', termino: 'Calcula',
        texto: `Choque de frente en un riel sin rozamiento (derecha +): A (${n(mA, 2)} kg) va a ${signo(uA)} m s⁻¹ y B (${n(mB, 2)} kg) a ${signo(uB)} m s⁻¹. Después del choque, A se mueve a ${n(vA, 3).replace(/^(?!−)/, '+')} m s⁻¹. Calcula la velocidad de B después del choque, con signo.`,
        figura: { tipo: 'carritos', mA, mB, uA, uB }, unidad: 'm s⁻¹', respuesta: vB, tolAbs: 0.005,
        pista: `${s_('m', 'A')}${s_('u', 'A')} + ${s_('m', 'B')}${s_('u', 'B')} = ${s_('m', 'A')}${s_('v', 'A')} + ${s_('m', 'B')}${s_('v', 'B')}, con todos los signos.`,
        errores: [{ valor: (mA * uA - mB * uB - mA * vA) / mB, texto: 'B iba hacia la izquierda: su velocidad inicial es negativa.' }],
        resolucion: paso([`${v('p')} antes = ${n(mA, 2)} × ${signo(uA)} + ${n(mB, 2)} × (${signo(uB)}) = ${c3(mA * uA + mB * uB)} kg m s⁻¹`,
          `${s_('v', 'B')} = (${c3(mA * uA + mB * uB)} − ${n(mA, 2)} × ${n(vA, 3)}) / ${n(mB, 2)} = <b>${c3(vB)} m s⁻¹</b>`]),
        medir: (Ch) => { const s2 = Ch.simular({ tipo: e === 1 ? 'elastico' : 'inelastico', mA, mB, uA, uB, e }), g = s2.estado(s2.t2 + 1e-9); return g.vB + mA * (g.vA - vA) / mB; } };
    },
    retroceso() {
      const c = azar([
        { txt: (a, b, vb) => `Una astronauta de ${n(a, 0)} kg, en reposo en el espacio, lanza una herramienta de ${n(b, 1)} kg a ${n(vb, 1)} m s⁻¹ hacia la derecha. Calcula la velocidad de la astronauta (derecha +, con signo).`, mA: [50, 90, 5], mB: [0.5, 5, 0.5], vB: [1, 8, 0.5] },
        { txt: (a, b, vb) => `Un cañón de ${n(a, 0)} kg, libre de moverse, dispara horizontalmente hacia la derecha una bala de ${n(b, 1)} kg a ${n(vb, 0)} m s⁻¹. Calcula la velocidad de retroceso del cañón (derecha +, con signo).`, mA: [500, 2000, 100], mB: [2, 10, 0.5], vB: [100, 300, 10] },
        { txt: (a, b, vb) => `Dos patinadores en reposo se empujan. El de ${n(b, 0)} kg sale hacia la derecha a ${n(vb, 2)} m s⁻¹. Calcula la velocidad del otro, de ${n(a, 0)} kg (derecha +, con signo).`, mA: [40, 90, 5], mB: [40, 90, 5], vB: [0.5, 3, 0.25] }]);
      const mA = entre(...c.mA), mB = entre(...c.mB), vB = entre(...c.vB), vA = -mB * vB / mA;
      return { grupo: 'conservacion', termino: 'Calcula',
        texto: c.txt(mA, mB, vB), figura: null, unidad: 'm s⁻¹', respuesta: vA,
        pista: `Antes la cantidad de movimiento total era cero, y sigue siendo cero: ${s_('m', '1')}${s_('v', '1')} + ${s_('m', '2')}${s_('v', '2')} = 0.`,
        errores: [{ valor: -vA, texto: 'Revisa el signo: sale en sentido contrario, hacia la izquierda.' }, { valor: -vB, texto: 'Las velocidades no son iguales: lo que es igual (y opuesto) es la cantidad de movimiento.' }],
        resolucion: paso([`0 = ${n(mB, 1)} × ${n(vB, 2)} + ${n(mA, 0)} × ${v('v')}`, `${v('v')} = −${c3(mB * vB)} / ${n(mA, 0)} = <b>${c3(vA)} m s⁻¹</b> (hacia la izquierda)`]),
        medir: () => { const p = [0, 0]; p[1] = mB * vB; p[0] = -p[1]; return p[0] / mA; } };
    },
    impulsoChoque() {
      let mA, mB, uA, e, s, f;
      const Ch = typeof raiz.Choques !== 'undefined' ? raiz.Choques : require('../../comun/choques.js');
      do { mA = entre(0.25, 2, 0.25); mB = entre(0.25, 2, 0.25); uA = entre(0.3, 1, 0.05); e = entre(0.1, 0.9, 0.1); s = Ch.simular({ tipo: 'inelastico', mA, mB, uA, uB: 0, e }); } while (s.t2 === null || s.t2 >= s.tFin);
      f = s.estado(s.t2 + 1e-9);
      const vA = Math.round(f.vA * 1000) / 1000, JB = -mA * (vA - uA);
      return { grupo: 'conservacion', termino: 'Determina',
        texto: `A (${n(mA, 2)} kg) va a ${n(uA, 2)} m s⁻¹ y choca con B (${n(mB, 2)} kg) en reposo. Después del choque, A se mueve a ${n(vA, 3)} m s⁻¹ (derecha +). Determina el impulso que recibe B, con signo.`,
        figura: { tipo: 'carritos', mA, mB, uA, uB: 0 }, unidad: 'N s', respuesta: JB,
        pista: `El impulso sobre B es igual y opuesto al impulso sobre A, que es Δ${s_('p', 'A')}.`,
        errores: [{ valor: -JB, texto: 'Ese es el impulso sobre A. Sobre B es igual y de sentido opuesto.' }],
        resolucion: paso([`${s_('J', 'A')} = Δ${s_('p', 'A')} = ${n(mA, 2)} × (${n(vA, 3)} − ${n(uA, 2)}) = ${c3(-JB)} N s`, `Tercera ley: <b>${s_('J', 'B')} = −${s_('J', 'A')} = ${c3(JB)} N s</b>`]),
        medir: (Ch2) => { const s2 = Ch2.simular({ tipo: 'inelastico', mA, mB, uA, uB: 0, e }), g = s2.estado(s2.t2 + 1e-9); return mB * g.vB - mA * (vA - g.vA); } };
    },

    /* ---------- Energía ---------- */
    ekDeP() {
      const m = entre(0.1, 5, 0.1), p = entre(0.5, 20, 0.5), Ek = p * p / (2 * m);
      return { grupo: 'energia', termino: 'Calcula',
        texto: `Un cuerpo de ${n(m, 1)} kg tiene una cantidad de movimiento de ${n(p, 1)} kg m s⁻¹. Calcula su energía cinética sin calcular antes su velocidad.`,
        figura: null, unidad: 'J', respuesta: Ek,
        pista: `${ek} = ${v('p')}² / 2${v('m')} (del Cuadernillo de datos).`,
        errores: [{ valor: p * p / m, texto: 'Falta el 2: Ek = p²/2m.' }, { valor: p / (2 * m), texto: 'La cantidad de movimiento va al cuadrado: Ek = p²/2m.' }],
        resolucion: paso([`${ek} = ${v('p')}²/2${v('m')} = ${n(p, 1)}² / (2 × ${n(m, 1)}) = <b>${c3(Ek)} J</b>`]),
        medir: () => { const vv = p / m; return 0.5 * m * vv * vv; } };
    },
    ekPerdida() {
      const mA = entre(0.25, 3, 0.25), mB = entre(0.25, 3, 0.25), uA = entre(0.3, 2, 0.1);
      const vv = mA * uA / (mA + mB), dE = 0.5 * mA * uA * uA - 0.5 * (mA + mB) * vv * vv;
      return { grupo: 'energia', termino: 'Determina',
        texto: `A (${n(mA, 2)} kg) va a ${n(uA, 1)} m s⁻¹ y choca con B (${n(mB, 2)} kg) en reposo. Quedan unidos. Determina la energía cinética que se pierde en el choque.`,
        figura: { tipo: 'carritos', mA, mB, uA, uB: 0 }, unidad: 'J', respuesta: dE,
        pista: `Primero la velocidad común (conservación de ${v('p')}); después ${ek} antes − ${ek} después.`,
        errores: [{ valor: 0, texto: 'La cantidad de movimiento se conserva, pero la energía cinética no: el choque es inelástico.' }, { valor: 0.5 * mA * uA * uA - 0.5 * mA * vv * vv, texto: 'Después se mueven los dos carritos: usa la masa total.' }],
        resolucion: paso([`${v('v')} = ${n(mA, 2)} × ${n(uA, 1)} / ${n(mA + mB, 2)} = ${c3(vv)} m s⁻¹`, `${ek} antes = ½ × ${n(mA, 2)} × ${n(uA, 1)}² = ${c3(0.5 * mA * uA * uA)} J; después = ½ × ${n(mA + mB, 2)} × ${c3(vv)}² = ${c3(0.5 * (mA + mB) * vv * vv)} J`, `Se pierden <b>${c3(dE)} J</b>`]),
        medir: (Ch) => { const s = Ch.simular({ tipo: 'unidos', mA, mB, uA, uB: 0 }); return s.estado(0).Ek - s.estado(s.t2 + 1e-9).Ek; } };
    },
    esElastico() {
      const elas = Math.random() < 0.5, mA = entre(0.5, 2, 0.5), mB = entre(0.5, 2, 0.5), uA = entre(2, 6, 1), e = elas ? 1 : entre(0.3, 0.7, 0.1);
      const M = mA + mB, vA = (mA * uA - mB * e * uA) / M, vB = (mA * uA + mA * e * uA) / M;
      const Ek0 = 0.5 * mA * uA * uA, Ek1 = 0.5 * mA * vA * vA + 0.5 * mB * vB * vB;
      return { grupo: 'energia', termino: 'Muestra que',
        texto: `A (${n(mA, 1)} kg) a ${n(uA, 1)} m s⁻¹ choca con B (${n(mB, 1)} kg) en reposo. Después, A se mueve a ${n(vA, 2)} m s⁻¹ y B a ${n(vB, 2)} m s⁻¹. ¿Qué tipo de choque es? Elige la opción que lo muestra.`,
        figura: { tipo: 'carritos', mA, mB, uA, uB: 0 },
        opciones: mezclar([
          [`Elástico: la ${ek} total después es igual a la de antes.`, elas, `Calcula la ${ek} total después: ½${s_('m', 'A')}${s_('v', 'A')}² + ½${s_('m', 'B')}${s_('v', 'B')}² = ${c3(Ek1)} J, menor que ${c3(Ek0)} J.`],
          [`Inelástico: la ${ek} total después es menor que la de antes.`, !elas, `Calcula la ${ek} total después: ${c3(Ek1)} J, igual a la de antes (${c3(Ek0)} J).`],
          ['No se puede saber: hace falta conocer la fuerza del choque.', false, `Basta comparar la ${ek} total antes y después.`],
          ['Elástico, porque la cantidad de movimiento total se conserva.', false, `La cantidad de movimiento se conserva en todo choque sin fuerzas externas; el tipo lo decide la ${ek}.`]
        ]),
        explicacion: `${ek} antes = ½ × ${n(mA, 1)} × ${n(uA, 1)}² = ${c3(Ek0)} J; después = ½ × ${n(mA, 1)} × ${n(vA, 2)}² + ½ × ${n(mB, 1)} × ${n(vB, 2)}² = ${c3(Ek1)} J ⇒ <b>${elas ? 'elástico' : 'inelástico'}</b>. Así se responde un «Muestre que la colisión es elástica»: los dos valores, escritos.`,
        medir: (Ch) => { const s = Ch.simular({ tipo: elas ? 'elastico' : 'inelastico', mA, mB, uA, uB: 0, e }); const f = s.estado(s.t2 + 1e-9); return { elastico: Math.abs(f.Ek - Ek0) < 1e-9, vA: f.vA, vB: f.vB, esperado: { elastico: elas, vA, vB } }; } };
    },
    explosionE() {
      const mA = entre(0.5, 3, 0.25), mB = entre(0.25, 1.5, 0.25), E = entre(0.5, 10, 0.5);
      const M = mA + mB, vB = Math.sqrt(2 * E * mA / (mB * M));
      return { grupo: 'energia', termino: 'Determina',
        texto: `Dos carritos en reposo, A (${n(mA, 2)} kg) y B (${n(mB, 2)} kg), están unidos por un resorte comprimido que guarda ${n(E, 1)} J. Al soltarlo, toda esa energía pasa a energía cinética de los carritos. Determina la rapidez de B.`,
        figura: { tipo: 'carritos', mA, mB, uA: 0, uB: 0, embolo: true }, unidad: 'm s⁻¹', respuesta: vB,
        pista: `Dos ecuaciones: ${s_('m', 'A')}${s_('v', 'A')} = ${s_('m', 'B')}${s_('v', 'B')} (en módulo) y ½${s_('m', 'A')}${s_('v', 'A')}² + ½${s_('m', 'B')}${s_('v', 'B')}² = ${v('E')}.`,
        errores: [{ valor: Math.sqrt(E / mB), texto: 'La energía no se reparte por igual: el de menor masa se lleva más. Usa también la conservación de p.' }, { valor: Math.sqrt(2 * E / mB), texto: 'B no se lleva toda la energía: A también se mueve.' }],
        resolucion: paso([`${s_('v', 'A')} = ${s_('m', 'B')}${s_('v', 'B')}/${s_('m', 'A')} ⇒ ½${s_('m', 'B')}${s_('v', 'B')}²(1 + ${s_('m', 'B')}/${s_('m', 'A')}) = ${v('E')}`, `${s_('v', 'B')} = √(2 × ${n(E, 1)} × ${n(mA, 2)} / (${n(mB, 2)} × ${n(M, 2)})) = <b>${c3(vB)} m s⁻¹</b>`]),
        medir: (Ch) => { const s = Ch.simular({ tipo: 'explosion', mA, mB, E }); return s.estado(s.t2 + 1e-9).vB; } };
    },
    posible() {
      // ¿Es posible este resultado? (vagones, Practica 1.3.13 (d))
      const caso = azar(['posible', 'p', 'Ek']);
      const mA = entre(1, 4, 1) * 1000, mB = entre(1, 4, 1) * 1000, uA = entre(2, 6, 1);
      const P = mA * uA, Ek0 = 0.5 * mA * uA * uA;
      let vA, vB;
      if (caso === 'posible') { const e = entre(0.2, 0.8, 0.2); vA = (P - mB * e * uA) / (mA + mB); vB = (P + mA * e * uA) / (mA + mB); }
      else if (caso === 'p') { vA = 0.2 * uA; vB = 0.3 * uA * mA / mB; }   // p después = la mitad; Ek no aumenta
      else { const e = 1.4; vA = (P - mB * e * uA) / (mA + mB); vB = (P + mA * e * uA) / (mA + mB); }
      vA = Math.round(vA * 100) / 100; vB = Math.round(vB * 100) / 100;
      const P1 = mA * vA + mB * vB, Ek1 = 0.5 * mA * vA * vA + 0.5 * mB * vB * vB;
      const pOk = Math.abs(P1 - P) <= 0.01 * P, EkOk = Ek1 <= Ek0 * 1.001;
      const real = !pOk ? 'p' : !EkOk ? 'Ek' : 'posible';
      return { grupo: 'energia', termino: 'Determina',
        texto: `Un vagón A de ${n(mA / 1000, 0)} × 10³ kg a ${n(uA, 1)} m s⁻¹ choca con un vagón B de ${n(mB / 1000, 0)} × 10³ kg en reposo. Alguien afirma que después A va a ${n(vA, 2)} m s⁻¹ y B a ${n(vB, 2)} m s⁻¹. Determina si es posible.`,
        figura: { tipo: 'carritos', mA: mA / 1000, mB: mB / 1000, uA, uB: 0, vagones: true },
        opciones: mezclar([
          ['Es posible: se conserva la cantidad de movimiento y la energía cinética no aumenta.', real === 'posible', real === 'p' ? `Calcula la ${v('p')} total después: ${c3(P1)} kg m s⁻¹, distinta de ${c3(P)} kg m s⁻¹.` : `La ${ek} total pasaría de ${c3(Ek0)} J a ${c3(Ek1)} J: aumentaría sin ninguna fuente de energía.`],
          ['No es posible: no se conserva la cantidad de movimiento.', real === 'p', `La ${v('p')} total después es ${c3(P1)} kg m s⁻¹, igual a la de antes (${c3(P)} kg m s⁻¹).`],
          ['No es posible: la energía cinética total aumentaría.', real === 'Ek', `La ${ek} total después (${c3(Ek1)} J) no supera la de antes (${c3(Ek0)} J).`]
        ]),
        explicacion: `${v('p')} antes = ${c3(P)}, después = ${c3(P1)} kg m s⁻¹; ${ek} antes = ${c3(Ek0)}, después = ${c3(Ek1)} J. Un choque es posible si conserva ${v('p')} y no aumenta la ${ek} (sin explosivos ni resortes).`,
        medir: () => ({ caso, real }) };
    },

    /* ---------- Explica ---------- */
    explica() { const e = azar(EXPLICA); return Object.assign({ grupo: 'explica', termino: 'Explica', figura: null }, e, { opciones: mezclar(e.opciones) }); },

    /* ---------- NS · Dos dimensiones ---------- */
    dosD() {
      if (Math.random() < 0.5) {
        // tercer fragmento de una explosión
        const m1 = entre(0.1, 0.5, 0.05), v1 = entre(2, 8, 0.5), m2 = entre(0.1, 0.5, 0.05), v2 = entre(2, 8, 0.5), m3 = entre(0.1, 0.5, 0.05);
        const p3 = Math.hypot(m1 * v1, m2 * v2), v3 = p3 / m3;
        return { grupo: 'ns', termino: 'Calcula',
          texto: `Un objeto en reposo sobre una superficie horizontal sin rozamiento explota en tres fragmentos. El 1 (${n(m1, 2)} kg) sale a ${n(v1, 1)} m s⁻¹ hacia +x y el 2 (${n(m2, 2)} kg) a ${n(v2, 1)} m s⁻¹ hacia +y. Calcula la rapidez del fragmento 3 (${n(m3, 2)} kg).`,
          figura: { tipo: 'vectores', flechas: [[m1 * v1, 0, 'p₁'], [0, m2 * v2, 'p₂']] }, unidad: 'm s⁻¹', respuesta: v3,
          pista: `La suma vectorial de las tres cantidades de movimiento es cero: ${s_('p', '3')} = −(${s_('p', '1')} + ${s_('p', '2')}), y sus componentes son perpendiculares.`,
          errores: [{ valor: (m1 * v1 + m2 * v2) / m3, texto: 'Las cantidades de movimiento se suman como vectores: son perpendiculares, usa Pitágoras.' }],
          resolucion: paso([`${s_('p', '1')} = ${c3(m1 * v1)} kg m s⁻¹ (+x); ${s_('p', '2')} = ${c3(m2 * v2)} kg m s⁻¹ (+y)`, `|${s_('p', '3')}| = √(${c3(m1 * v1)}² + ${c3(m2 * v2)}²) = ${c3(p3)} kg m s⁻¹`, `${s_('v', '3')} = ${c3(p3)} / ${n(m3, 2)} = <b>${c3(v3)} m s⁻¹</b>`]),
          medir: () => { const P = [-(m1 * v1), -(m2 * v2)]; return Math.hypot(P[0], P[1]) / m3; } };
      }
      // choque oblicuo en la mesa de aire: dados vA′ (componentes), calcular la rapidez de B
      const Ch = typeof raiz.Choques !== 'undefined' ? raiz.Choques : require('../../comun/choques.js');
      let mA, mB, uA, b, e, s, f;
      do { mA = entre(0.25, 1.5, 0.25); mB = entre(0.25, 1.5, 0.25); uA = entre(0.4, 1, 0.1); b = entre(-0.08, 0.08, 0.01); e = azar([1, 0.5, 0.8]); s = Ch.simular({ montaje: 'mesa', mA, mB, uA, b, e }); }
      while (s.t1 === null || Math.abs(b) < 0.02);
      f = s.estado(s.tFin);
      const vAx = Math.round(f.v1[0] * 1000) / 1000, vAy = Math.round(f.v1[1] * 1000) / 1000;
      const pB = [mA * uA - mA * vAx, -mA * vAy], vB = Math.hypot(...pB) / mB;
      return { grupo: 'ns', termino: 'Calcula',
        texto: `En una mesa de aire, el disco A (${n(mA, 2)} kg) va a ${n(uA, 1)} m s⁻¹ en la dirección +x y golpea de forma oblicua al disco B (${n(mB, 2)} kg), en reposo. Después del choque, la velocidad de A tiene componentes ${s_('v', 'x')} = ${n(vAx, 3)} m s⁻¹ y ${s_('v', 'y')} = ${n(vAy, 3)} m s⁻¹. Calcula la rapidez de B después del choque.`,
        figura: { tipo: 'vectores', flechas: [[mA * uA, 0, 'pA antes', true], [mA * vAx, mA * vAy, 'pA′']] }, unidad: 'm s⁻¹', respuesta: vB,
        pista: `Conservación por componentes: ${s_('p', 'Bx')} = ${s_('m', 'A')}${s_('u', 'A')} − ${s_('m', 'A')}${s_('v', 'Ax')} y ${s_('p', 'By')} = −${s_('m', 'A')}${s_('v', 'Ay')}; luego el módulo.`,
        errores: [{ valor: mA * (uA - Math.hypot(vAx, vAy)) / mB, texto: 'No se restan los módulos: la conservación es por componentes.' }],
        resolucion: paso([`${s_('p', 'Bx')} = ${n(mA, 2)} × (${n(uA, 1)} − ${n(vAx, 3)}) = ${c3(pB[0])} kg m s⁻¹; ${s_('p', 'By')} = −${n(mA, 2)} × (${n(vAy, 3)}) = ${c3(pB[1])} kg m s⁻¹`,
          `${s_('v', 'B')} = √(${c3(pB[0])}² + ${c3(pB[1])}²) / ${n(mB, 2)} = <b>${c3(vB)} m s⁻¹</b>`]),
        medir: (Ch2) => { const s2 = Ch2.simular({ montaje: 'mesa', mA, mB, uA, b, e }), g = s2.estado(s2.tFin); const dx = mA * (g.v1[0] - vAx) / mB, dy = mA * (g.v1[1] - vAy) / mB; return Math.hypot(g.v2[0] + dx, g.v2[1] + dy); } };
    }
  };

  const EXPLICA = [
    { texto: 'Explica por qué un airbag reduce las lesiones en un choque.',
      opciones: [['Alarga el tiempo en que la persona se detiene; con la misma Δp, la fuerza media es menor.', true],
        ['Reduce la variación de la cantidad de movimiento de la persona.', false, 'La persona pasa de la misma velocidad a cero, con o sin airbag: Δp es igual.'],
        ['Absorbe el impulso, que deja de actuar sobre la persona.', false, 'El impulso sobre la persona es Δp, el mismo. Cambia cómo se reparte en el tiempo.']],
      explicacion: 'F media = Δp/Δt: mismo Δp, mayor Δt ⇒ menor fuerza.' },
    { texto: 'Un mosquito choca con el parabrisas de un auto. Explica cómo son las fuerzas entre los dos.',
      opciones: [['Iguales y opuestas; el mosquito sufre más porque su cambio de velocidad es enorme.', true],
        ['La del auto sobre el mosquito es mucho mayor.', false, 'Tercera ley: las dos fuerzas son iguales en módulo.'],
        ['La del mosquito sobre el auto es cero, porque el auto no se frena.', false, 'Sí actúa, pero sobre una masa enorme: el cambio de velocidad del auto es despreciable.']],
      explicacion: 'Fuerzas iguales y opuestas durante el mismo tiempo ⇒ impulsos iguales; Δv = J/m es enorme para el mosquito.' },
    { texto: 'Una pelota cae libremente. Explica si se conserva su cantidad de movimiento.',
      opciones: [['No: el peso es una fuerza externa sobre la pelota. En el sistema pelota + Tierra sí se conserva.', true],
        ['Sí: la cantidad de movimiento siempre se conserva.', false, 'Solo se conserva si no hay fuerza externa neta sobre el sistema elegido.'],
        ['Sí, porque la masa de la pelota no cambia.', false, 'La velocidad aumenta: p = mv aumenta.']],
      explicacion: 'Que p se conserve depende del sistema: para la pelota sola, la Tierra ejerce una fuerza externa.' },
    { texto: 'Explica cómo puede acelerar un cohete en el espacio, donde no hay aire contra el que empujar.',
      opciones: [['Expulsa gases hacia atrás; por conservación de p (o tercera ley), el cohete gana cantidad de movimiento hacia adelante.', true],
        ['No puede: sin aire no hay nada que lo empuje.', false, 'El cohete empuja a sus propios gases, y los gases empujan al cohete.'],
        ['Porque en el espacio no hay gravedad y sigue por inercia.', false, 'Eso explicaría velocidad constante, no aceleración.']],
      explicacion: 'Sistema cohete + gases: p total constante. Si los gases ganan p hacia atrás, el cohete gana la misma hacia adelante.' },
    { texto: 'Explica por qué los autos tienen una zona de deformación (que se arruga) en el frente.',
      opciones: [['Al deformarse, aumenta el tiempo del choque y disminuye la fuerza sobre los ocupantes.', true],
        ['Para que el auto pierda menos cantidad de movimiento.', false, 'El auto pasa de v a 0 igual: Δp no cambia.'],
        ['Para que el choque sea elástico.', false, 'Al contrario: la deformación convierte energía cinética en energía interna.']],
      explicacion: 'Mismo Δp en más tiempo ⇒ menos fuerza media; además, la deformación absorbe energía.' },
    { texto: 'Explica por qué es mejor flexionar las rodillas al caer de un salto.',
      opciones: [['Se alarga el tiempo de frenado y la fuerza del suelo sobre las piernas es menor.', true],
        ['Disminuye el impulso que da el suelo.', false, 'El impulso (Δp) es el mismo: la velocidad pasa del mismo valor a cero.'],
        ['Disminuye la velocidad con que se llega al suelo.', false, 'La velocidad al llegar depende de la altura, no de flexionar las rodillas.']],
      explicacion: 'F = Δp/Δt con Δp fijo: más Δt, menos F.' },
    { texto: 'En una explosión desde el reposo, explica por qué la energía cinética aumenta pero la cantidad de movimiento total no.',
      opciones: [['Las fuerzas son internas (p total sigue siendo cero), y la energía sale de una energía química o elástica almacenada.', true],
        ['La cantidad de movimiento se transforma en energía cinética.', false, 'p total era cero y sigue siendo cero; no se transforma en nada.'],
        ['No es posible: si la energía aumenta, la cantidad de movimiento también aumenta.', false, 'Las cantidades de movimiento de los fragmentos tienen sentidos opuestos y suman cero.']],
      explicacion: 'p es un vector y se cancela; Ek es escalar y siempre positiva: puede aumentar si hay energía almacenada.' },
    { texto: 'Una pelota de goma y una de plastilina, de igual masa, golpean una pared a la misma velocidad. La de goma rebota y la de plastilina se queda pegada. Explica cuál ejerce mayor impulso sobre la pared.',
      opciones: [['La de goma: su Δp es mayor, porque además de detenerse vuelve hacia atrás.', true],
        ['La de plastilina: se queda pegada y le entrega todo su movimiento.', false, 'Compara Δp: m(0 − u) para la plastilina y m(−v − u) para la goma.'],
        ['Las dos igual: llegan a la misma velocidad.', false, 'El impulso depende también de cómo salen.']],
      explicacion: 'Impulso = |Δp|: plastilina mu, goma m(u + v) > mu.' }
  ];

  const GRUPOS = [['todos', 'Todos'], ['p', 'Cantidad de movimiento'], ['impulso', 'Impulso'], ['conservacion', 'Conservación'], ['energia', 'Energía'], ['explica', 'Explica'], ['ns', 'NS · 2D']];
  const LISTA = Object.keys(TIPOS);
  const GRUPO_DE = { pUnidades: 'p', dpRebote: 'p', fuerzaMedia: 'p', chorro: 'p', reboteOblicuo: 'p', impulsoV: 'impulso', areaFt: 'impulso', fuerzaMax: 'impulso', ftApt: 'impulso',
    unidos: 'conservacion', frente: 'conservacion', retroceso: 'conservacion', impulsoChoque: 'conservacion', ekDeP: 'energia', ekPerdida: 'energia', esElastico: 'energia',
    explosionE: 'energia', posible: 'energia', explica: 'explica', dosD: 'ns' };
  function generar(tipo) { const e = TIPOS[tipo](); e.tipo = tipo; e.tol = e.tol || 0.02; return e; }
  function generarDeGrupo(grupo, anterior) {
    const tipos = LISTA.filter(t => grupo === 'todos' ? t !== 'dosD' : GRUPO_DE[t] === grupo);
    const otros = tipos.filter(t => t !== anterior || tipos.length === 1 || t === 'explica');
    return generar(azar(otros.length ? otros : tipos));
  }
  // corrección de un valor (la usan la pantalla y las pruebas)
  function corregir(e, x) {
    const cerca = (a, b) => Math.abs(a - b) <= (e.tolAbs || 0) + e.tol * Math.abs(b) + 1e-12;
    if (cerca(x, e.respuesta)) return { bien: true };
    const er = (e.errores || []).find(q => cerca(x, q.valor));
    if (er) return { bien: false, texto: er.texto };
    if (Math.abs(e.respuesta) > 1e-9 && cerca(-x, e.respuesta)) return { bien: false, texto: 'El módulo está bien; revisa el signo (derecha +).' };
    if ([100, 1000, 0.01, 0.001, 3.6, 1 / 3.6].some(f => Math.abs(e.respuesta) > 1e-9 && Math.abs(x * f - e.respuesta) <= e.tol * Math.abs(e.respuesta))) return { bien: false, texto: 'El número se parece, pero revisa las unidades (g → kg, ms → s, km h⁻¹ → m s⁻¹).' };
    return { bien: false, texto: e.pista };
  }

  const api = { TIPOS, LISTA, GRUPOS, GRUPO_DE, EXPLICA, generar, generarDeGrupo, corregir, c3 };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else raiz.PracticarChoques = api;
})(this);
