/* Trabajo, energía y potencia (A.3): tres montajes de laboratorio. Sin pantalla: lo usan la simulación y las pruebas (node).

   1 · «pista»: carrito en una pista de aluminio con rampa de bajada, tramo horizontal y rampa de subida;
       sale desde el reposo en la rampa o lo dispara un lanzador de resorte en el extremo izquierdo.
   2 · «vertical»: pelota lanzada hacia arriba; con o sin resistencia del aire.
   3 · «motor»: un motor con polea en lo alto de una rampa sube el carrito tirando de una cuerda.

   Coordenada s: distancia a lo largo de la pista (o de la rampa del motor), medida desde su extremo izquierdo,
   en m; v = ds/dt (positiva hacia la derecha / hacia arriba de la rampa). La altura y se mide desde el tramo
   horizontal (Ep = 0 ahí) o desde el punto de lanzamiento en el tiro vertical; en el motor, Ep se mide desde el
   punto de salida del carrito (y, para dibujar, desde el pie de la rampa).
   El carrito se trata como partícula situada en su centro (s es la posición de su centro sobre la pista).

   PISTA (exacta por tramos):
     · en cada tramo recto de inclinación φ (φ > 0 sube hacia la derecha), con rozamiento μ F_N = μ m g cos φ opuesto
       a la velocidad: a = −g sen φ − σ μ g cos φ (σ = signo de v): aceleración constante;
     · las uniones entre tramos son cortas: la rapidez se conserva y en ellas no hay rozamiento;
     · lanzador: resorte sin masa de constante k contra la pared; mientras está comprimido (c = sC − s > 0)
       m s'' = k c − σ μ m g: movimiento armónico alrededor de sEq = sC − σ μ m g / k (exacto);
       el carrito se separa cuando el resorte llega a su longitud natural (s = sC);
     · al detenerse (v = 0) arranca de nuevo solo si la fuerza que lo empuja supera μ F_N (μs = μd = μ);
     · topes en los extremos: si el carrito llega con rapidez, el choque con el tope se lleva toda su Ek (térmica).
   TIRO VERTICAL: sin aire exacto; con aire F_d = C v² (C = C_AIRE, la misma pelota para cualquier masa),
       integrado con Runge–Kutta 4 junto con la energía disipada.
   MOTOR: arranque con a constante (0,5 s), rapidez constante y frenado con a constante hasta la marca de llegada,
       donde el freno lo sujeta. F_T = m (a + g sen θ + μ g cos θ); P = F_T v; potencia eléctrica = P / η.

   estado(t) devuelve: t, s, v, x, y (posición para dibujar, m), phi (ángulo de la pista, rad), fase,
   Ek, Ep, Ee, Eroz, Etope, Eaire, Emotor (térmica del motor), Eelec (eléctrica recibida), Eterm (térmica total),
   Emec = Ek + Ep + Ee, total = Emec + Eterm (pista y vertical: = E0; motor: = Eelec),
   W {peso, normal, roz, resorte, tope, aire, cuerda} (trabajo hecho sobre el cuerpo desde t = 0),
   fuerzas: Fg, FN, Ff (a lo largo de la pista, con signo), Fres (resorte, a lo largo de s), FT (cuerda), Fd (aire, con signo),
   comp (compresión del resorte), P (= F v de la cuerda o del resorte), Pe (eléctrica). */

(function (raiz) {
  'use strict';
  const G = 9.81;
  const RAD = Math.PI / 180;
  const L_CARRO = 0.16;                 // largo del carrito (m)
  const PISTA = {
    L0: 0.80,                           // tramo horizontal con salida en la rampa (m)
    LH: 1.10,                           // tramo horizontal con el lanzador (m)
    LB: 1.20,                           // rampa de subida (m)
    S_SALIDA: 0.10,                     // el carrito sale 10 cm (medidos sobre la rampa) por debajo de su extremo
    L_RES: 0.12                         // largo natural del resorte del lanzador (m)
  };
  const MOTOR = { L: 1.50, s0: 0.15, s1: 1.35, tArranque: 0.5, tFrenoMin: 0.5, espera: 1 };
  const C_AIRE = 0.015;                 // kg m⁻¹: F_d = C v² (pelota de unos 7 cm de diámetro)
  const T_MAX = 20;                     // s
  const T_REPOSO = 1;                   // s que se sigue mostrando después de detenerse del todo
  const DT_AIRE = 0.0005;               // paso de Runge–Kutta (s)

  /* ================= PISTA ================= */
  function geometriaPista(c) {
    const segs = [];
    let s = 0, x = 0, y;
    if (c.salida === 'resorte') {
      y = 0;
      segs.push({ s0: 0, s1: PISTA.LH, phi: 0, x0: 0, y0: 0, nombre: 'horizontal' });
      s = PISTA.LH; x = PISTA.LH;
    } else {
      const thA = c.thA * RAD, yTop = c.h + PISTA.S_SALIDA * Math.sin(thA), LA = yTop / Math.sin(thA);
      segs.push({ s0: 0, s1: LA, phi: -thA, x0: 0, y0: yTop, nombre: 'bajada' });
      s = LA; x = LA * Math.cos(thA);
      segs.push({ s0: s, s1: s + PISTA.L0, phi: 0, x0: x, y0: 0, nombre: 'horizontal' });
      s += PISTA.L0; x += PISTA.L0;
    }
    const thB = c.thB * RAD;
    segs.push({ s0: s, s1: s + PISTA.LB, phi: thB, x0: x, y0: 0, nombre: 'subida' });
    const sFin = s + PISTA.LB;
    const g = {
      segs, sFin,
      sMin: L_CARRO / 2, sMax: sFin - L_CARRO / 2,      // topes: el carrito los toca con su extremo
      sC: c.salida === 'resorte' ? PISTA.L_RES + L_CARRO / 2 : null,
      sIni: c.salida === 'resorte' ? PISTA.L_RES + L_CARRO / 2 - c.dx : PISTA.S_SALIDA
    };
    // tramo en el que está s; con dir se elige el tramo hacia el que se mueve si s está justo en una unión
    g.seg = (sv, dir) => {
      for (let i = 0; i < segs.length; i++) {
        const q = segs[i];
        if (sv > q.s0 + 1e-12 && sv < q.s1 - 1e-12) return q;
        if (Math.abs(sv - q.s0) <= 1e-12 && dir > 0) return q;
        if (Math.abs(sv - q.s1) <= 1e-12 && dir < 0) return q;
      }
      return sv <= segs[0].s0 + 1e-12 ? segs[0] : segs[segs.length - 1];
    };
    g.punto = (sv) => { const q = g.seg(sv, 1); const d = sv - q.s0; return { x: q.x0 + d * Math.cos(q.phi), y: q.y0 + d * Math.sin(q.phi), phi: q.phi }; };
    g.y = (sv) => g.punto(sv).y;
    return g;
  }

  function simularPista(cin) {
    const c = Object.assign({ salida: 'rampa', m: 0.5, h: 0.3, thA: 30, thB: 30, mu: 0, k: 200, dx: 0.06 }, cin);
    const geo = geometriaPista(c);
    const m = c.m, mu = c.mu, k = c.k, resorte = c.salida === 'resorte';
    const sC = geo.sC;
    const piezas = [];
    let t = 0, s = geo.sIni, v = 0, eRoz = 0, eTope = 0, tReposo = null;
    const E0 = m * G * geo.y(s) + (resorte ? 0.5 * k * c.dx * c.dx : 0);
    const enResorte = (sv, dir) => resorte && (sv < sC - 1e-12 || (Math.abs(sv - sC) <= 1e-12 && dir < 0));

    // fuerza «motriz» a lo largo de s (sin rozamiento) si el cuerpo está en reposo en s y empezara a moverse hacia dir
    function arranque(sv) {
      for (const dir of [1, -1]) {
        if ((dir < 0 && sv <= geo.sMin + 1e-12) || (dir > 0 && sv >= geo.sMax - 1e-12)) continue;
        const q = geo.seg(sv, dir);
        const F = -m * G * Math.sin(q.phi) + (enResorte(sv, dir) ? k * Math.max(0, sC - sv) : 0);
        if (F * dir > mu * m * G * Math.cos(q.phi) + 1e-12) return dir;
      }
      return 0;
    }

    // sin rozamiento el movimiento se repite para siempre: se termina al volver al lado de la salida (segundo regreso)
    let vueltas = 0, tVuelta = null;
    let guard = 0;
    while (t < T_MAX - 1e-12 && guard++ < 20000) {
      let sigma = Math.sign(v);
      if (sigma === 0) {
        sigma = arranque(s);
        if (sigma === 0) { tReposo = t; break; }
      }
      const q = geo.seg(s, sigma);
      const p = { t0: t, s0: s, v0: v, sigma, seg: q, eRoz0: eRoz, eTope0: eTope };
      if (enResorte(s, sigma)) {
        // movimiento armónico (solo en el tramo horizontal)
        const w = Math.sqrt(k / m), sEq = sC - sigma * mu * m * G / k;
        Object.assign(p, { tipo: 'mas', w, sEq, A: s - sEq, B: v / w, f: mu * m * G });
        p.sb = sigma > 0 ? sC : -Infinity;      // se separa del resorte al llegar a sC
      } else {
        const a = -G * Math.sin(q.phi) - sigma * mu * G * Math.cos(q.phi);
        Object.assign(p, { tipo: 'ua', a, f: mu * m * G * Math.cos(q.phi) });
        if (sigma > 0) p.sb = Math.min(q.s1, geo.sMax);
        else p.sb = Math.max(q.s0, geo.sMin, resorte && q === geo.segs[0] ? sC : -Infinity);
      }
      const sAt = (tau) => posPieza(p, tau), vAt = (tau) => velPieza(p, tau);
      // instante en que v = 0
      let tauV = Infinity;
      if (p.tipo === 'ua') { if (p.a * sigma < 0 && v !== 0) tauV = -v / p.a; }
      else {
        const psi = Math.atan2(p.A, p.B);
        let x = ((Math.PI / 2 - psi) % Math.PI + Math.PI) % Math.PI;
        if (x <= 1e-12) x += Math.PI;
        tauV = x / p.w;
      }
      // instante en que llega al borde del tramo (s es monótona hasta tauV)
      let tauB = Infinity;
      if (isFinite(p.sb)) {
        if (p.tipo === 'ua' && !isFinite(tauV)) {
          const d = p.sb - s;
          if (Math.abs(p.a) < 1e-14) tauB = d / v;
          else { const disc = v * v + 2 * p.a * d; tauB = (-v + sigma * Math.sqrt(Math.max(0, disc))) / p.a; }
          if (!(tauB >= 0)) tauB = Infinity;
        } else {
          const tEnd = tauV;
          if (sigma * (sAt(tEnd) - p.sb) >= -1e-15) {
            let lo = 0, hi = tEnd;
            for (let i = 0; i < 200; i++) { const mid = (lo + hi) / 2; if (sigma * (sAt(mid) - p.sb) >= 0) hi = mid; else lo = mid; if (hi - lo < 1e-15) break; }
            tauB = hi;
          }
        }
      }
      const tau = Math.min(tauB, tauV, T_MAX - t);
      p.t1 = t + tau;
      piezas.push(p);
      let sN = sAt(tau), vN = vAt(tau);
      if (tau === tauB) sN = p.sb;
      if (tau === tauV && tau !== tauB) vN = 0;
      eRoz += p.f * Math.abs(sN - s);
      t += tau; s = sN; v = vN;
      if (tau === tauB) {
        const enTope = (sigma > 0 && Math.abs(p.sb - geo.sMax) < 1e-12) || (sigma < 0 && Math.abs(p.sb - geo.sMin) < 1e-12);
        if (enTope) { eTope += 0.5 * m * v * v; v = 0; p.choqueTope = true; }
      }
      if (tau === tauV) v = 0;
      if (v === 0 && mu === 0 && ++vueltas === 2) { tVuelta = t; break; }
    }
    const tFin = tReposo !== null ? Math.min(T_MAX, tReposo + T_REPOSO) : tVuelta !== null ? tVuelta : T_MAX;
    const fin = { t, s, eRoz, eTope };

    function estado(tq) {
      tq = Math.max(0, Math.min(tFin, tq));
      let p = null;
      // búsqueda binaria de la pieza
      let lo = 0, hi = piezas.length - 1;
      while (lo <= hi) { const mid = (lo + hi) >> 1; if (piezas[mid].t1 < tq) lo = mid + 1; else { p = piezas[mid]; hi = mid - 1; } }
      let sv, vv, er, et, sig, q, fase;
      if (p && tq >= p.t0) {
        const tau = tq - p.t0;
        sv = posPieza(p, tau); vv = velPieza(p, tau);
        er = p.eRoz0 + p.f * Math.abs(sv - p.s0); et = p.eTope0; sig = p.sigma; q = p.seg;
        fase = p.tipo === 'mas' ? 'resorte' : q.nombre;
      } else {
        sv = fin.s; vv = 0; er = fin.eRoz; et = fin.eTope; sig = 0; q = geo.seg(sv, 1); fase = 'reposo';
      }
      const pt = geo.punto(sv);
      const comp = resorte && sv < sC ? sC - sv : 0;
      const Ek = 0.5 * m * vv * vv, Ep = m * G * pt.y, Ee = 0.5 * k * comp * comp;
      const FN = m * G * Math.cos(q.phi);
      let Ff = -sig * mu * FN;
      if (sig === 0) {
        // en reposo: rozamiento estático = lo necesario para el equilibrio
        Ff = m * G * Math.sin(q.phi) - k * comp;
      }
      const W = {
        peso: -(Ep - E0p), normal: 0, roz: -er, resorte: resorte ? 0.5 * k * c.dx * c.dx - Ee : 0, tope: -et, aire: 0, cuerda: 0
      };
      return {
        t: tq, s: sv, v: vv, x: pt.x, y: pt.y, phi: q.phi, fase, sigma: sig,
        Ek, Ep, Ee, Eroz: er, Etope: et, Eaire: 0, Emotor: 0, Eelec: 0, Eterm: er + et,
        Emec: Ek + Ep + Ee, total: Ek + Ep + Ee + er + et, W,
        Fg: m * G, FN, Ff, Fres: k * comp, FT: 0, Fd: 0, comp, P: k * comp * vv, Pe: 0
      };
    }
    const E0p = m * G * geo.y(geo.sIni);
    return { cfg: c, montaje: 'pista', geo, piezas, tFin, tReposo, tVuelta, E0, estado, m };
  }
  function posPieza(p, tau) {
    if (p.tipo === 'ua') return p.s0 + p.v0 * tau + 0.5 * p.a * tau * tau;
    return p.sEq + p.A * Math.cos(p.w * tau) + p.B * Math.sin(p.w * tau);
  }
  function velPieza(p, tau) {
    if (p.tipo === 'ua') return p.v0 + p.a * tau;
    return p.w * (p.B * Math.cos(p.w * tau) - p.A * Math.sin(p.w * tau));
  }

  /* ================= TIRO VERTICAL ================= */
  function simularVertical(cin) {
    const c = Object.assign({ m: 0.1, u: 4, aire: false }, cin);
    const m = c.m, u = c.u, kk = c.aire ? C_AIRE / m : 0;
    const E0 = 0.5 * m * u * u;
    let tFin, tCumbre, muestras = null, enAire = null;
    // derivada del estado [y, v, Q] (Q = energía disipada por el aire)
    const der = (z) => [z[1], -G - kk * z[1] * Math.abs(z[1]), C_AIRE * Math.abs(z[1]) ** 3 * (c.aire ? 1 : 0)];
    const rk = (z, h) => {
      const s = (a, b, f) => a.map((x, i) => x + f * b[i]);
      const k1 = der(z), k2 = der(s(z, k1, h / 2)), k3 = der(s(z, k2, h / 2)), k4 = der(s(z, k3, h));
      return z.map((x, i) => x + h / 6 * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]));
    };
    if (!c.aire) { tFin = 2 * u / G; tCumbre = u / G; }
    else {
      muestras = [[0, u, 0]];
      let z = muestras[0], n = 0;
      while (n < 100000) { const zn = rk(z, DT_AIRE); muestras.push(zn); n++; if (zn[0] <= 0 && zn[1] < 0) break; z = zn; }
      const en = (tq) => { const i = Math.min(muestras.length - 1, Math.floor(tq / DT_AIRE)); return rk(muestras[i], tq - i * DT_AIRE); };
      let a = (n - 1) * DT_AIRE, b = n * DT_AIRE;
      for (let i = 0; i < 80; i++) { const mm = (a + b) / 2; if (en(mm)[0] > 0) a = mm; else b = mm; }
      tFin = (a + b) / 2;
      let i = 0; while (i + 1 < muestras.length && muestras[i + 1][1] > 0) i++;
      let p = i * DT_AIRE, q = (i + 1) * DT_AIRE;
      for (let j = 0; j < 80; j++) { const mm = (p + q) / 2; if (en(mm)[1] > 0) p = mm; else q = mm; }
      tCumbre = (p + q) / 2;
      enAire = en;
    }
    function estado(tq) {
      tq = Math.max(0, Math.min(tFin, tq));
      let y, v, Q;
      if (!c.aire) { y = u * tq - 0.5 * G * tq * tq; v = u - G * tq; Q = 0; }
      else { const z = enAire(tq); y = z[0]; v = z[1]; Q = z[2]; }
      const Ek = 0.5 * m * v * v, Ep = m * G * y;
      return {
        t: tq, s: y, v, x: 0, y, phi: Math.PI / 2, fase: tq < tCumbre ? 'sube' : 'baja', sigma: Math.sign(v),
        Ek, Ep, Ee: 0, Eroz: 0, Etope: 0, Eaire: Q, Emotor: 0, Eelec: 0, Eterm: Q,
        Emec: Ek + Ep, total: Ek + Ep + Q,
        W: { peso: -Ep, normal: 0, roz: 0, resorte: 0, tope: 0, aire: -Q, cuerda: 0 },
        Fg: m * G, FN: 0, Ff: 0, Fres: 0, FT: 0, Fd: -C_AIRE * v * Math.abs(v) * (c.aire ? 1 : 0), comp: 0, P: 0, Pe: 0
      };
    }
    return { cfg: c, montaje: 'vertical', tFin, tCumbre, hMax: estado(tCumbre).y, E0, estado, m };
  }

  /* ================= MOTOR Y RAMPA ================= */
  function simularMotor(cin) {
    const c = Object.assign({ m: 0.5, th: 15, mu: 0, v: 0.3, eta: 0.6 }, cin);
    const m = c.m, th = c.th * RAD, mu = c.mu, vS = c.v, eta = c.eta;
    const gEf = G * (Math.sin(th) + mu * Math.cos(th));    // aceleración que frena el carrito al subir
    const a1 = vS / MOTOR.tArranque;
    // frenado con a constante; se limita para que la cuerda siempre tire (F_T > 0)
    const a3 = Math.min(vS / MOTOR.tFrenoMin, 0.8 * gEf);
    const t1 = vS / a1, t3 = vS / a3;
    const d1 = 0.5 * vS * t1, d3 = 0.5 * vS * t3, D = MOTOR.s1 - MOTOR.s0, d2 = D - d1 - d3, t2 = d2 / vS;
    const T1 = t1, T2 = t1 + t2, T3 = t1 + t2 + t3, tFin = T3 + MOTOR.espera;
    const F = [m * (a1 + gEf), m * gEf, m * (gEf - a3)];
    const W1 = F[0] * d1, W2 = F[1] * d2;
    function cin_(tq) {
      if (tq <= T1) return { s: MOTOR.s0 + 0.5 * a1 * tq * tq, v: a1 * tq, F: F[0], W: F[0] * 0.5 * a1 * tq * tq, fase: 'arranque', a: a1 };
      if (tq <= T2) { const tau = tq - T1; return { s: MOTOR.s0 + d1 + vS * tau, v: vS, F: F[1], W: W1 + F[1] * vS * tau, fase: 'constante', a: 0 }; }
      if (tq <= T3) { const tau = tq - T2, ds = vS * tau - 0.5 * a3 * tau * tau; return { s: MOTOR.s0 + d1 + d2 + ds, v: vS - a3 * tau, F: F[2], W: W1 + W2 + F[2] * ds, fase: 'frenado', a: -a3 }; }
      return { s: MOTOR.s1, v: 0, F: m * G * Math.sin(th), W: W1 + W2 + F[2] * d3, fase: 'llegada', a: 0, quieto: true };
    }
    // Ep se mide desde el punto de salida del carrito (así la energía inicial es 0 y todo sale de la eléctrica)
    function estado(tq) {
      tq = Math.max(0, Math.min(tFin, tq));
      const k = cin_(tq);
      const y = k.s * Math.sin(th);
      const Ek = 0.5 * m * k.v * k.v, Ep = m * G * (k.s - MOTOR.s0) * Math.sin(th);
      const Eroz = mu * m * G * Math.cos(th) * (k.s - MOTOR.s0);
      const Eelec = k.W / eta, Emotor = Eelec - k.W;
      const FN = m * G * Math.cos(th);
      const mov = !k.quieto && tq > 0;
      return {
        t: tq, s: k.s, v: k.v, x: k.s * Math.cos(th), y, phi: th, fase: k.fase, sigma: Math.sign(k.v), a: k.a,
        Ek, Ep, Ee: 0, Eroz, Etope: 0, Eaire: 0, Emotor, Eelec, Eterm: Eroz + Emotor,
        Emec: Ek + Ep, total: Ek + Ep + Eroz + Emotor,
        W: { peso: -Ep, normal: 0, roz: -Eroz, resorte: 0, tope: 0, aire: 0, cuerda: k.W },
        Fg: m * G, FN, Ff: mov || tq === 0 ? (tq === 0 ? 0 : -mu * FN) : 0, Fres: 0, FT: k.F, Fd: 0, comp: 0,
        P: k.F * k.v, Pe: mov ? k.F * k.v / eta : 0
      };
    }
    // energía «inicial»: Ep en el punto de partida (la de referencia del total es la eléctrica)
    return {
      cfg: c, montaje: 'motor', tFin, fases: { T1, T2, T3, d1, d2, d3, a1, a3, F }, E0: 0,
      estado, m, Pmax: Math.max(F[0], F[1]) * vS
    };
  }

  function simular(c) {
    if (c.montaje === 'vertical') return simularVertical(c);
    if (c.montaje === 'motor') return simularMotor(c);
    return simularPista(c);
  }

  // Altura máxima alcanzable en la rampa de subida sin rozamiento (para avisos de los controles)
  function alturaSinRoz(c) {
    if (c.salida === 'resorte') return 0.5 * c.k * c.dx * c.dx / (c.m * G);
    return c.h;
  }

  const api = { G, RAD, L_CARRO, PISTA, MOTOR, C_AIRE, T_MAX, simular, simularPista, simularVertical, simularMotor, geometriaPista, alturaSinRoz };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else raiz.Energia = api;
})(this);
