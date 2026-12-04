/* Choques e impulso (A.2): dos carritos en un riel horizontal, o un carrito contra un tope fijo.
   Sin pantalla: lo usan la simulación y las pruebas (node).

   Ejes: x a lo largo del riel, derecha +. Posiciones en m (centro de cada carrito), velocidades en m s⁻¹,
   fuerzas en N. «F» es siempre la fuerza de contacto SOBRE B (sobre A actúa −F, tercera ley).
   En el montaje del tope, F es la fuerza del tope sobre A.

   Modelo del contacto (el choque no es instantáneo): cada carrito lleva un parachoques de longitud B_PAR.
   Con δ = cuánto se han acercado los centros desde el primer contacto (compresión total de los dos parachoques):
     · compresión: F = k δ;
     · recuperación: F = (k/e²)(δ − δres), con δres = δmáx (1 − e²), hasta F = 0.
   Así la fuerza es continua y la rapidez relativa de alejamiento es exactamente e veces la de acercamiento.
   e = 1: elástico; 0 < e < 1: inelástico; «unidos» (velcro): al llegar a δmáx se enganchan y siguen juntos.
   Explosión: el émbolo, comprimido δ0 = √(2E/k), empuja con F = k δ desde que se quita el pasador hasta que se
   estira del todo; libera exactamente la energía E.

   Sin rozamiento todo es exacto (arcos de seno; μ = mA mB / (mA + mB)):
     duración = (π/2)√(μ/k)(1 + e)   ·   F máx = (uA − uB)√(μk)
     vA = (mA uA + mB uB − mB e (uA − uB)) / M   ·   vB = (mA uA + mB uB + mA e (uA − uB)) / M
   Con rozamiento (μd = μs = MU_ROZ en el riel) se integra paso a paso (H = 2 × 10⁻⁵ s); las pruebas comparan
   ese integrador con la solución exacta cuando no hay rozamiento. */

(function (raiz) {
  'use strict';
  const G = 9.81;
  const L_CARRO = 0.16;          // largo del cuerpo del carrito (m)
  const B_PAR = 0.05;            // largo de cada parachoques sin comprimir (m)
  const D_CONTACTO = L_CARRO + 2 * B_PAR;   // distancia entre centros al tocarse
  const PISTA = { min: 0, max: 2.0 };       // riel; los topes de los extremos están en sus bordes
  const X_TOPE = 1.92;           // cara del sensor de fuerza del tope (montaje «tope»); su parachoques sobresale B_PAR
  const RIGIDEZ = { blando: 500, medio: 2000, rigido: 10000 };   // N m⁻¹ (los dos parachoques en serie)
  const K_EMBOLO = 1500;         // N m⁻¹
  const MU_ROZ = 0.02;           // riel de laboratorio con ruedas
  const T_PASADOR = 0.40;        // s: se quita el pasador del émbolo
  const T_MAX = 12;              // s: duración máxima de la medición
  const T_DESPUES = 3;           // s: después del choque se sigue midiendo a lo sumo este tiempo
  const H = 2e-5;                // paso del integrador (s)

  function config(o) {
    const c = Object.assign({
      montaje: 'dos', tipo: 'elastico', mA: 0.5, mB: 0.5, uA: 0.5, uB: 0, e: 0.5, rigidez: 'medio',
      E: 0.2, rozamiento: false, xA0: 0.45, xB0: 1.15
    }, o || {});
    if (c.tipo === 'elastico') c.e = 1;
    if (c.tipo === 'unidos') c.e = 0;
    c.k = c.tipo === 'explosion' ? K_EMBOLO : RIGIDEZ[c.rigidez] || RIGIDEZ.medio;
    if (c.montaje === 'tope' && !(o && o.xA0 !== undefined)) c.xA0 = 1.2;
    if (c.montaje === 'tope') { c.tipo = c.tipo === 'explosion' || c.tipo === 'unidos' ? 'elastico' : c.tipo; if (c.tipo === 'elastico') c.e = 1; c.uB = 0; }
    if (c.tipo === 'explosion') {
      c.uA = 0; c.uB = 0;
      c.delta0 = Math.sqrt(2 * c.E / c.k);
      const cm = (c.mA * c.xA0 + c.mB * c.xB0) / (c.mA + c.mB);
      // los carritos empiezan juntos, con el émbolo comprimido, alrededor de su centro de masa (en el centro del riel)
      const r0 = D_CONTACTO - c.delta0, xcm = 1.0;
      c.xA0 = xcm - c.mB / (c.mA + c.mB) * r0; c.xB0 = xcm + c.mA / (c.mA + c.mB) * r0;
      void cm;
    }
    return c;
  }

  // Límites del centro de cada carrito (llega al tope del extremo del riel)
  const X_MIN = PISTA.min + L_CARRO / 2 + B_PAR + 0.01, X_MAX = PISTA.max - L_CARRO / 2 - B_PAR - 0.01;

  /* ---------- Solución exacta (sin rozamiento) ---------- */
  function exacta(c) {
    const tope = c.montaje === 'tope';
    const mA = c.mA, mB = tope ? Infinity : c.mB;
    const M = mA + mB, mu = tope ? mA : mA * mB / M;
    const vcm = tope ? 0 : (mA * c.uA + mB * c.uB) / M;
    const xcm0 = tope ? 0 : (mA * c.xA0 + mB * c.xB0) / M;
    const fA = tope ? 1 : mB / M, fB = tope ? 0 : mA / M;   // reparto del movimiento relativo
    const k = c.k, e = c.e;
    let t1 = null, du = 0, w1, w2, tau1 = 0, tau2 = 0, dmax = 0, dres = 0, d0 = 0;
    const explosion = c.tipo === 'explosion';
    // δ inicial (antes del contacto δ = D − r < 0; en el tope, δ = xA + L/2 + 2B − X_TOPE)
    const delta0 = tope ? c.xA0 + L_CARRO / 2 + 2 * B_PAR - X_TOPE : D_CONTACTO - (c.xB0 - c.xA0);
    const du0 = tope ? c.uA : c.uA - c.uB;     // dδ/dt antes del contacto
    if (explosion) {
      d0 = c.delta0; w1 = Math.sqrt(k / mu); t1 = T_PASADOR; tau1 = Math.PI / 2 / w1;
    } else if (du0 > 1e-12) {
      t1 = -delta0 / du0; du = du0;
      w1 = Math.sqrt(k / mu); tau1 = Math.PI / 2 / w1; dmax = du / w1;
      if (c.tipo !== 'unidos' && e > 0) { w2 = w1 / e; tau2 = Math.PI / 2 / w2; dres = dmax * (1 - e * e); }
    }
    const t2 = t1 === null ? null : t1 + tau1 + tau2;

    // δ, dδ/dt y F en el instante t
    function rel(t) {
      if (explosion) {
        if (t <= t1) return { d: d0, dd: 0, F: 0, contacto: true, fase: 'antes' };
        const tau = t - t1;
        if (tau <= tau1) return { d: d0 * Math.cos(w1 * tau), dd: -d0 * w1 * Math.sin(w1 * tau), F: k * d0 * Math.cos(w1 * tau), contacto: true, fase: 'empuje' };
        const vs = -d0 * w1;
        return { d: vs * (tau - tau1), dd: vs, F: 0, contacto: false, fase: 'despues' };
      }
      if (t1 === null || t <= t1) return { d: delta0 + du0 * t, dd: du0, F: 0, contacto: false, fase: 'antes' };
      const tau = t - t1;
      if (tau <= tau1) return { d: dmax * Math.sin(w1 * tau), dd: du * Math.cos(w1 * tau), F: k * dmax * Math.sin(w1 * tau), contacto: true, fase: 'compresion' };
      if (c.tipo === 'unidos' || e === 0) return { d: dmax, dd: 0, F: 0, contacto: true, fase: 'unidos' };
      const t3 = tau - tau1;
      if (t3 <= tau2) return { d: dres + (dmax - dres) * Math.cos(w2 * t3), dd: -(dmax - dres) * w2 * Math.sin(w2 * t3), F: k * dmax * Math.cos(w2 * t3), contacto: true, fase: 'recuperacion' };
      return { d: dres - e * du * (t3 - tau2), dd: -e * du, F: 0, contacto: false, fase: 'despues' };
    }
    function estado(t) {
      const r = rel(t);
      let xA, vA, xB, vB;
      if (tope) { xA = X_TOPE - L_CARRO / 2 - 2 * B_PAR + r.d; vA = r.dd; xB = null; vB = 0; }
      else {
        const sep = D_CONTACTO - r.d, xcm = xcm0 + vcm * t;
        xA = xcm - fA * sep; xB = xcm + fB * sep; vA = vcm + fA * r.dd; vB = vcm - fB * r.dd;
      }
      return estadoCompleto(c, t, xA, vA, xB, vB, r.F, r.contacto ? Math.max(0, r.d) : 0, r.fase);
    }
    return {
      estado, t1, t2, duracion: t2 === null ? 0 : t2 - t1,
      Fmax: explosion ? k * d0 : k * dmax, dmax: explosion ? d0 : dmax, dres
    };
  }

  /* ---------- Integrador (con o sin rozamiento) ----------
     Guarda muestras cada 1 ms (cada 0,1 ms cerca del contacto) y luego interpola. */
  function integrar(c, conRoz) {
    const tope = c.montaje === 'tope', explosion = c.tipo === 'explosion';
    const mA = c.mA, mB = c.mB, k = c.k, e = c.e, unidosTipo = c.tipo === 'unidos';
    const mu = conRoz ? MU_ROZ : 0;
    let xA = c.xA0, vA = c.uA, xB = tope ? null : c.xB0, vB = tope ? 0 : c.uB, t = 0;
    let fase = explosion ? 'antes' : 'libre', dmax = 0, dres = 0, enganchados = false;
    const delta = () => tope ? xA + L_CARRO / 2 + 2 * B_PAR - X_TOPE : D_CONTACTO - (xB - xA);
    const ddelta = () => tope ? vA : vA - vB;
    function fuerzaContacto() {
      const d = delta();
      if (explosion) {
        if (fase === 'antes') return 0;
        if (fase === 'empuje') return d > 0 ? k * d : 0;
        return 0;
      }
      if (fase === 'compresion') return d > 0 ? k * d : 0;
      if (fase === 'recuperacion') return d > dres ? (k / (e * e)) * (d - dres) : 0;
      return 0;
    }
    // rozamiento seco sobre un carrito: Fa = resto de fuerzas sobre él
    function roz(m, v, Fa) {
      if (mu === 0) return 0;
      const Fmax = mu * m * G;
      if (Math.abs(v) > 1e-9) return -Math.sign(v) * Fmax;
      if (Math.abs(Fa) <= Fmax) return -Fa;
      return -Math.sign(Fa) * Fmax;
    }
    const muestras = { t: [], xA: [], vA: [], xB: [], vB: [], F: [], d: [], fase: [], JA: [], JB: [], JfA: [], JfB: [] };
    let JA = 0, JB = 0, JfA = 0, JfB = 0, t1 = null, t2 = null, Fmax = 0, dmaxVisto = 0;
    const guardar = (F) => {
      muestras.t.push(t); muestras.xA.push(xA); muestras.vA.push(vA); muestras.xB.push(xB); muestras.vB.push(vB);
      muestras.F.push(F); muestras.d.push(Math.max(0, delta())); muestras.fase.push(fase);
      muestras.JA.push(JA); muestras.JB.push(JB); muestras.JfA.push(JfA); muestras.JfB.push(JfB);
    };
    guardar(0);
    let ultimo = 0;
    const nMax = Math.round(T_MAX / H);
    for (let i = 1; i <= nMax; i++) {
      // cambios de fase al comienzo del paso
      const d = delta(), dd = ddelta();
      if (explosion && fase === 'antes' && t >= T_PASADOR - 1e-12) { fase = 'empuje'; t1 = t; }
      if (!explosion && (fase === 'libre') && d > 0 && dd > 0) { fase = 'compresion'; if (t1 === null) t1 = t; }
      if (fase === 'compresion' && dd <= 0) {
        dmax = d;
        if (unidosTipo || e === 0) {
          // el velcro los engancha: desde aquí se mueven juntos con la cantidad de movimiento que tienen
          fase = 'unidos'; enganchados = true; if (t2 === null) t2 = t;
          if (!tope) { const v = (mA * vA + mB * vB) / (mA + mB); vA = vB = v; } else vA = 0;
        }
        else { fase = 'recuperacion'; dres = dmax * (1 - e * e); }
      }
      if (fase === 'recuperacion' && d <= dres) { fase = 'libre'; if (t2 === null) t2 = t; }
      if (fase === 'empuje' && d <= 0) { fase = 'libre'; t2 = t; }
      const F = fuerzaContacto();
      Fmax = Math.max(Fmax, F); dmaxVisto = Math.max(dmaxVisto, d);
      let aA, aB, fA = 0, fB = 0;
      if (enganchados && !tope) {
        const Mt = mA + mB, v = vA;
        const f = roz(Mt, v, 0);
        fA = f * mA / Mt; fB = f * mB / Mt;
        aA = aB = f / Mt;
        // con rozamiento puede llegar a v = 0: se detiene
        if (mu > 0 && Math.abs(v) > 1e-9 && Math.sign(v + aA * H) !== Math.sign(v)) { vA = vB = 0; aA = aB = 0; }
      } else {
        fA = roz(mA, vA, -F); aA = (-F + fA) / mA;
        if (!tope) { fB = roz(mB, vB, F); aB = (F + fB) / mB; }
      }
      // paso (velocidad de Verlet con fuerza del comienzo y corrección con la del final para el contacto)
      const vA0 = vA, vB0 = vB;
      xA += vA * H + 0.5 * aA * H * H; vA += aA * H;
      if (!tope) { xB += vB * H + 0.5 * aB * H * H; vB += aB * H; }
      // el rozamiento no invierte el sentido: si cruza v = 0 dentro del paso, se queda en 0 (salvo que lo empujen)
      if (mu > 0) {
        if (Math.abs(vA0) > 1e-9 && Math.sign(vA) !== Math.sign(vA0) && Math.abs(F) <= mu * mA * G) vA = 0;
        if (!tope && Math.abs(vB0) > 1e-9 && Math.sign(vB) !== Math.sign(vB0) && Math.abs(F) <= mu * mB * G) vB = 0;
        if (enganchados) vB = vA;
      }
      // corrección de la fuerza de contacto (trapecio) para que la precisión sea de 2.º orden
      const F2 = fuerzaContacto();
      const corrA = 0.5 * (F2 - F) * H / mA;
      if (F > 0 || F2 > 0) { vA -= corrA; if (!tope) vB += 0.5 * (F2 - F) * H / mB; }
      JA += -0.5 * (F + F2) * H; JB += 0.5 * (F + F2) * H;
      JfA += fA * H; JfB += fB * H;
      t = i * H;
      const cerca = fase !== 'libre' && fase !== 'antes' || (t1 !== null && t - t1 < 0.3 && t2 === null) || (explosion && Math.abs(t - T_PASADOR) < 0.01);
      if (t - ultimo >= (cerca ? 1e-4 : 1e-3) - 1e-12) { guardar(F2); ultimo = t; }
      // fin: un carrito llega al extremo del riel
      if (xA < X_MIN || xA > X_MAX || (!tope && (xB < X_MIN || xB > X_MAX))) break;
      if (t2 !== null && t > t2 + T_DESPUES) break;
      // fin: los dos quietos (con rozamiento) y sin contacto
      if (mu > 0 && Math.abs(vA) < 1e-9 && (tope || Math.abs(vB) < 1e-9) && F2 === 0 && t > T_PASADOR + 0.01) break;
    }
    if (muestras.t[muestras.t.length - 1] < t) guardar(fuerzaContacto());
    const n = muestras.t.length;
    function buscar(tt) {
      let lo = 0, hi = n - 1;
      if (tt <= muestras.t[0]) return [0, 0];
      if (tt >= muestras.t[hi]) return [hi, 0];
      while (hi - lo > 1) { const m = (lo + hi) >> 1; if (muestras.t[m] <= tt) lo = m; else hi = m; }
      return [lo, (tt - muestras.t[lo]) / (muestras.t[lo + 1] - muestras.t[lo])];
    }
    const lerp = (arr, i, f) => f === 0 ? arr[i] : arr[i] + (arr[i + 1] - arr[i]) * f;
    function estado(tt) {
      const [i, f] = buscar(tt);
      const xBt = tope ? null : lerp(muestras.xB, i, f), vBt = tope ? 0 : lerp(muestras.vB, i, f);
      const es = estadoCompleto(c, tt, lerp(muestras.xA, i, f), lerp(muestras.vA, i, f), xBt, vBt, lerp(muestras.F, i, f), lerp(muestras.d, i, f), muestras.fase[i]);
      es.JfA = lerp(muestras.JfA, i, f); es.JfB = lerp(muestras.JfB, i, f);
      es.JA = lerp(muestras.JA, i, f); es.JB = lerp(muestras.JB, i, f);
      return es;
    }
    return { estado, t1, t2, duracion: t1 === null || t2 === null ? 0 : t2 - t1, Fmax, dmax: dmaxVisto, tFin: muestras.t[n - 1], muestras };
  }

  function estadoCompleto(c, t, xA, vA, xB, vB, F, d, fase) {
    const tope = c.montaje === 'tope';
    const pA = c.mA * vA, pB = tope ? 0 : c.mB * vB;
    const EkA = 0.5 * c.mA * vA * vA, EkB = tope ? 0 : 0.5 * c.mB * vB * vB;
    return { t, xA, vA, xB, vB, F, d, fase, pA, pB, p: pA + pB, EkA, EkB, Ek: EkA + EkB,
      JA: c.mA * (vA - c.uA), JB: tope ? 0 : c.mB * (vB - c.uB) };
  }

  /* ---------- Interfaz principal ---------- */
  function simular(o) {
    if (o && o.montaje === 'arena') return arena(o);
    if (o && o.montaje === 'mesa') return mesa(o);
    const c = config(o);
    let sol;
    if (c.rozamiento) sol = integrar(c, true);
    else {
      sol = exacta(c);
      // fin de la medición: cuando un carrito llega al extremo del riel (o T_MAX)
      sol.tFin = finExacto(c, sol);
    }
    // si no hubo contacto antes del final, no hay choque
    if (sol.t1 !== null && sol.t1 >= sol.tFin) { sol.t1 = null; sol.t2 = null; sol.duracion = 0; sol.Fmax = 0; }
    sol.cfg = c;
    sol.antes = sol.estado(0);
    sol.despues = sol.t2 !== null && sol.t2 < sol.tFin ? sol.estado(c.rozamiento ? sol.t2 : sol.tFin) : null;
    sol.tipoResultado = clasificar(c, sol);
    return sol;
  }
  function finExacto(c, sol) {
    const tope = c.montaje === 'tope';
    // muestreo grueso + bisección del primer instante en que un carrito sale de [X_MIN, X_MAX]
    const tLim = sol.t2 === null ? T_MAX : Math.min(T_MAX, sol.t2 + T_DESPUES);
    const fuera = (t) => { const s = sol.estado(t); return s.xA < X_MIN || s.xA > X_MAX || (!tope && (s.xB < X_MIN || s.xB > X_MAX)); };
    let a = 0, paso = 0.01;
    for (let t = paso; t <= tLim + 1e-9; t += paso) {
      if (fuera(t)) {
        let lo = t - paso, hi = t;
        for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (fuera(m)) hi = m; else lo = m; }
        return lo;
      }
      a = t;
    }
    return Math.min(tLim, a);
  }
  function clasificar(c, sol) {
    if (sol.t1 === null) return 'sin choque';
    if (c.tipo === 'explosion') return 'explosión';
    if (c.tipo === 'unidos') return 'quedan unidos';
    return c.e >= 1 ? 'elástico' : 'inelástico';
  }

  // Resultados teóricos (para las pruebas y las preguntas)
  function teorico(o) {
    const c = config(o);
    if (c.montaje === 'tope') return { vA: -c.e * c.uA, dp: -c.mA * (1 + c.e) * c.uA, duracion: Math.PI / 2 * Math.sqrt(c.mA / c.k) * (1 + c.e), Fmax: c.uA * Math.sqrt(c.mA * c.k) };
    const M = c.mA + c.mB, mu = c.mA * c.mB / M;
    if (c.tipo === 'explosion') {
      const vrel = Math.sqrt(2 * c.E / mu);
      return { vA: -c.mB / M * vrel, vB: c.mA / M * vrel, duracion: Math.PI / 2 * Math.sqrt(mu / c.k), Fmax: c.k * c.delta0 };
    }
    const du = c.uA - c.uB, P = c.mA * c.uA + c.mB * c.uB;
    return {
      vA: (P - c.mB * c.e * du) / M, vB: (P + c.mA * c.e * du) / M,
      duracion: Math.PI / 2 * Math.sqrt(mu / c.k) * (1 + c.e), Fmax: du * Math.sqrt(mu * c.k), J: mu * (1 + c.e) * du
    };
  }


  /* ---------- Masa variable: arena que cae verticalmente en el carrito (1.3.11) ----------
     La arena llega sin velocidad horizontal: la cantidad de movimiento horizontal de carrito + arena no cambia.
     m(t) = m0 + R (t − t0)  ·  libre: v = m0 u / m, x = x0' + (m0 u / R) ln(m / m0)
     «mantener»: una mano tira con un dinamómetro para que v = u; hace falta F = R u (= Δp/Δt de la arena). */
  const ARENA = { x0: 0.30, t0: 0.30, mMax: 1.5 };     // posición inicial, comienzo de la lluvia, arena máxima (kg)
  function arena(o) {
    const c = Object.assign({ mA: 0.5, uA: 0.6, R: 0.25, mantener: false }, o || {});
    c.montaje = 'arena';
    const m0 = c.mA, u = c.uA, R = c.R, t0 = ARENA.t0, tLleno = t0 + ARENA.mMax / R;
    const xIni = ARENA.x0 + u * t0;
    function base(t) {
      if (t <= t0) return { x: ARENA.x0 + u * t, v: u, m: m0, F: 0 };
      const ta = Math.min(t, tLleno), m = m0 + R * (ta - t0);
      let x, v;
      if (c.mantener) { v = u; x = xIni + u * (ta - t0); }
      else { v = m0 * u / m; x = xIni + (m0 * u / R) * Math.log(m / m0); }
      const F = c.mantener && t < tLleno ? R * u : 0;
      if (t > tLleno) x += v * (t - tLleno);
      return { x, v, m, F };
    }
    // fin: llega al extremo del riel, se llena la caja (y 1 s más) o T_MAX
    let tFin = Math.min(T_MAX, tLleno + 1);
    const fuera = (t) => base(t).x > X_MAX;
    if (fuera(tFin)) { let lo = 0, hi = tFin; for (let i = 0; i < 60; i++) { const mm = (lo + hi) / 2; if (fuera(mm)) hi = mm; else lo = mm; } tFin = lo; }
    function estado(t) {
      const b = base(t), pA = b.m * b.v, EkA = 0.5 * b.m * b.v * b.v;
      return { t, xA: b.x, vA: b.v, xB: null, vB: 0, F: b.F, d: 0, fase: t <= t0 ? 'antes' : t < tLleno ? 'arena' : 'llena', pA, pB: 0, p: pA,
        EkA, EkB: 0, Ek: EkA, m: b.m, arena: b.m - m0, JA: pA - m0 * u, JB: 0 };
    }
    const sol = { cfg: c, estado, t1: t0, t2: Math.min(tLleno, tFin), tFin, Fmax: c.mantener ? R * u : 0, duracion: 0, tLleno };
    sol.antes = estado(0); sol.despues = estado(tFin); sol.tipoResultado = 'masa variable';
    return sol;
  }

  /* ---------- NS · Mesa de aire: dos discos lisos en dos dimensiones ----------
     Disco 1 llega con velocidad (u1, 0) por la recta y = b (b = parámetro de impacto); el disco 2 está quieto en (X2, 0).
     Discos lisos: el impulso va por la línea que une los centros en el contacto (n). La componente de la velocidad
     perpendicular a n no cambia; la componente según n sigue las fórmulas del choque frontal con restitución e.
     El contacto dura muy poco frente al recorrido (como en el riel con parachoques rígido) y se trata como instantáneo. */
  const MESA = { ancho: 1.2, alto: 0.6, r: 0.05, x1: 0.15, x2: 0.6 };
  function mesa(o) {
    const c = Object.assign({ mA: 0.5, mB: 0.5, uA: 0.6, b: 0.05, e: 1 }, o || {});
    c.montaje = 'mesa';
    const m1 = c.mA, m2 = c.mB, M = m1 + m2, r = MESA.r, u1 = c.uA, b = c.b;
    const choca = u1 > 0 && Math.abs(b) < 2 * r;
    let t1 = null, n = null, v1 = [u1, 0], v2 = [0, 0], c1 = null;
    if (choca) {
      const x1c = MESA.x2 - Math.sqrt(4 * r * r - b * b);
      t1 = (x1c - MESA.x1) / u1;
      n = [(MESA.x2 - x1c) / (2 * r), (0 - b) / (2 * r)];
      const u1n = u1 * n[0];
      const v1n = (m1 - c.e * m2) / M * u1n, v2n = m1 * (1 + c.e) / M * u1n;
      v1 = [u1 - u1n * n[0] + v1n * n[0], 0 - u1n * n[1] + v1n * n[1]];
      v2 = [v2n * n[0], v2n * n[1]];
      c1 = [x1c, b];
    }
    function estado(t) {
      let p1, p2, w1, w2;
      if (!choca || t <= t1) { p1 = [MESA.x1 + u1 * t, b]; w1 = [u1, 0]; p2 = [MESA.x2, 0]; w2 = [0, 0]; }
      else { const d = t - t1; p1 = [c1[0] + v1[0] * d, c1[1] + v1[1] * d]; w1 = v1; p2 = [MESA.x2 + v2[0] * d, v2[1] * d]; w2 = v2; }
      const P1 = [m1 * w1[0], m1 * w1[1]], P2 = [m2 * w2[0], m2 * w2[1]];
      const Ek1 = 0.5 * m1 * (w1[0] ** 2 + w1[1] ** 2), Ek2 = 0.5 * m2 * (w2[0] ** 2 + w2[1] ** 2);
      return { t, x1: p1, x2: p2, v1: w1, v2: w2, P1, P2, P: [P1[0] + P2[0], P1[1] + P2[1]], Ek1, Ek2, Ek: Ek1 + Ek2,
        fase: !choca || t <= t1 ? 'antes' : 'despues', F: 0, d: 0,
        // equivalentes 1D (para tablas comunes): componente x
        xA: p1[0], vA: w1[0], xB: p2[0], vB: w2[0], pA: P1[0], pB: P2[0], p: P1[0] + P2[0], EkA: Ek1, EkB: Ek2 };
    }
    // fin: un disco sale de la mesa (más 0) o 1,5 s después del choque o 6 s
    const fuera = (t) => { const e = estado(t); return [e.x1, e.x2].some(q => q[0] < r || q[0] > MESA.ancho - r || Math.abs(q[1]) > MESA.alto / 2 - r); };
    let tFin = choca ? Math.min(6, t1 + 1.5) : Math.min(6, (MESA.ancho - r - MESA.x1) / Math.max(u1, 1e-9));
    for (let t = 0.005; t <= tFin; t += 0.005) if (fuera(t)) { let lo = t - 0.005, hi = t; for (let i = 0; i < 50; i++) { const mm = (lo + hi) / 2; if (fuera(mm)) hi = mm; else lo = mm; } tFin = lo; break; }
    const sol = { cfg: c, estado, t1, t2: t1, tFin, n, duracion: 0, Fmax: 0 };
    sol.antes = estado(0); sol.despues = choca && t1 < tFin ? estado(tFin) : null;
    sol.tipoResultado = !choca ? 'sin choque' : c.e >= 1 ? 'elástico' : 'inelástico';
    if (choca && t1 >= tFin) { sol.t1 = sol.t2 = null; sol.tipoResultado = 'sin choque'; }
    return sol;
  }

  const api = { G, L_CARRO, ARENA, MESA, arena, mesa, B_PAR, D_CONTACTO, PISTA, X_TOPE, X_MIN, X_MAX, RIGIDEZ, K_EMBOLO, MU_ROZ, T_PASADOR, T_MAX, H,
    config, exacta, integrar, simular, teorico };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else raiz.Choques = api;
})(this);
