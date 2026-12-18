/* Laboratorio de Física IB — Movimiento circular (A.2): física, sin pantalla.
   Seis montajes. Cuadernillo de datos: v = 2πr/T = ωr · a = v²/r = ω²r = 4π²r/T² · F = ma · F_f ≤ μs F_N · F_f = μd F_N · g = 9,81 m s⁻²

   Ejes (siempre en tres dimensiones): x a la derecha, z hacia arriba; en los montajes horizontales, y «hacia el fondo»
   (en la vista desde arriba, y sube por la pantalla). Vectores [x, y, z] en unidades del SI.

   simular(cfg) devuelve { cfg, tFin, estado(t), T, … }. cfg según el montaje:
   · disco       { montaje:'disco', m, r, v, sentido: 1 | −1, corte: t | null }       disco en una mesa de aire, con cuerda
   · plataforma  { montaje:'plataforma', m, r, w, mus, mud, crece: bool, rQ: r | null } monedas en una plataforma giratoria
   · curva       { montaje:'curva', m, r, v, mus, mud }                                auto: recta, media vuelta y recta
   · conico      { montaje:'conico', m, L, w, corte: t | null }                        péndulo cónico
   · vertical    { montaje:'vertical', tipo:'cuerda' | 'rizo' | 'varilla', m, r, u }   círculo vertical (u: rapidez abajo)
   · loma        { montaje:'loma', m, r, v }                                           auto que pasa por una loma

   estado(t) → { t, fase, pos, v, a, rapidez, aMod, centro, r, w, circular, fuerzas:[{tipo, x, y, z, mod}], neta, netaMod, … }
   «circular»: el cuerpo describe una circunferencia en ese instante; si no, r y w son null.
   Aquí no hay «fuerza centrípeta»: la lista solo trae fuerzas con un cuerpo que las ejerce. */

(function (raiz) {
  'use strict';
  const G = 9.81, RAD = Math.PI / 180, PI2 = 2 * Math.PI;
  const { sin, cos, sqrt, hypot, abs, min, max, acos, floor, ceil } = Math;

  const MESA = { ancho: 2.2, alto: 1.2, rDisco: 0.04 };            // mesa de aire (centro en el origen)
  const PLAT = { R: 0.35, alto: 0.08, alfa: 0.2, wMax: 8 };        // plataforma: radio, altura sobre la mesa, dω/dt al crecer
  const CURVA = { recta: 0.7 };                                    // rectas de entrada y salida: 0,7 r
  const CONICO = { H: 1.2, rBola: 0.025, thMax: 70 * RAD };        // altura del punto de enganche sobre la mesa
  const RIZO = { recta: 1.6 };                                     // pista horizontal a cada lado: 1,6 r
  const LOMA = { b: 10 * RAD, ladera: 0.3 };                       // arco de ±10° y laderas rectas de 0,3 r, tangentes al arco
  const H_PASO = 2e-4;

  /* ---------- Utilidades ---------- */
  const mod3 = (a) => hypot(a[0], a[1], a[2]);
  const fza = (tipo, x, y, z) => ({ tipo, x, y, z, mod: hypot(x, y, z) });
  function completar(e, m) {
    e.m = m;
    e.rapidez = mod3(e.v); e.aMod = mod3(e.a);
    e.neta = [m * e.a[0], m * e.a[1], m * e.a[2]]; e.netaMod = m * e.aMod;
    if (!e.circular) { e.r = null; e.w = null; }
    return e;
  }
  // Runge–Kutta 4 de paso fijo; guarda todos los puntos hasta que «fin(y)» sea cierto (incluye ese punto)
  function integrar(f, y0, h, tMax, fin) {
    const Y = [y0], D = [f(y0)], n = y0.length;
    let y = y0;
    const N = ceil(tMax / h);
    const mas = (k, c) => { const r = new Array(n); for (let i = 0; i < n; i++) r[i] = y[i] + c * k[i]; return r; };
    for (let j = 0; j < N; j++) {
      const k1 = D[j], k2 = f(mas(k1, h / 2)), k3 = f(mas(k2, h / 2)), k4 = f(mas(k3, h));
      const z = new Array(n);
      for (let i = 0; i < n; i++) z[i] = y[i] + h / 6 * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]);
      y = z; Y.push(y); D.push(f(y));
      if (fin && fin(y)) break;
    }
    // interpolación cúbica de Hermite entre puntos (error ∝ h⁴)
    const en = (t) => {
      const q = max(0, min(Y.length - 1, t / h)), j = min(Y.length - 2, floor(q)), s = q - j;
      const a = Y[j], b = Y[j + 1], da = D[j], db = D[j + 1], s2 = s * s, s3 = s2 * s;
      const c0 = 2 * s3 - 3 * s2 + 1, c1 = (s3 - 2 * s2 + s) * h, c2 = -2 * s3 + 3 * s2, c3 = (s3 - s2) * h;
      const r = new Array(n);
      for (let i = 0; i < n; i++) r[i] = c0 * a[i] + c1 * da[i] + c2 * b[i] + c3 * db[i];
      return r;
    };
    return { en, tMax: (Y.length - 1) * h };
  }
  // primer cero de g (creciente, g(a) < 0 ≤ g(b)) por bisección
  function biseccion(g, a, b) {
    for (let i = 0; i < 80; i++) { const c = (a + b) / 2; if (g(c) < 0) a = c; else b = c; }
    return b;
  }
  // tiempo de exhibición de un movimiento que se repite: vueltas completas, al menos 3 y al menos 4 s
  const vueltas = (T) => ceil(max(3 * T, 4) / T - 1e-9) * T;

  /* ---------- 1 · Disco en una mesa de aire, sujeto por una cuerda a un sensor central ---------- */
  function disco(c) {
    const { m, r, v } = c, sg = c.sentido === -1 ? -1 : 1, w = v / r, T = PI2 / w, mg = m * G;
    const giro = (t) => {
      const f = sg * w * t, C = cos(f), S = sin(f);
      return { pos: [r * C, r * S, 0], v: [-sg * v * S, sg * v * C, 0], a: [-v * w * C, -v * w * S, 0], fi: f };
    };
    const corte = c.corte === undefined || c.corte === null ? null : c.corte;
    let tFin = vueltas(T), k = null;
    if (corte !== null) {
      k = giro(corte);
      // sale en línea recta por la tangente hasta tocar el borde de la mesa
      const X = MESA.ancho / 2 - MESA.rDisco, Y = MESA.alto / 2 - MESA.rDisco;
      const hasta = (p, u, L) => abs(u) < 1e-12 ? Infinity : ((u > 0 ? L : -L) - p) / u;
      tFin = corte + min(hasta(k.pos[0], k.v[0], X), hasta(k.pos[1], k.v[1], Y));
    }
    const base = [fza('Fg', 0, 0, -mg), fza('FN', 0, 0, mg)];
    function estado(t) {
      if (corte !== null && t >= corte) {
        const d = t - corte;
        return completar({ t, fase: 'libre', pos: [k.pos[0] + k.v[0] * d, k.pos[1] + k.v[1] * d, 0], v: k.v.slice(), a: [0, 0, 0], centro: [0, 0, 0], circular: false, fuerzas: base, fi: k.fi }, m);
      }
      const e = giro(t), FT = m * v * w;
      return completar({ t, fase: 'gira', pos: e.pos, v: e.v, a: e.a, centro: [0, 0, 0], circular: true, r, w, fi: e.fi,
        fuerzas: base.concat([fza('FT', m * e.a[0], m * e.a[1], 0)]), tension: FT }, m);
    }
    return { cfg: c, T, tFin, estado, sentido: sg };
  }

  /* ---------- 2 · Monedas en una plataforma giratoria ---------- */
  // ω a la que empieza a deslizar una moneda a una distancia r si ω crece con aceleración angular alfa
  function wDesliza(mus, r, alfa) {
    const t = (alfa || 0) * r, fm = mus * G;
    return t >= fm ? 0 : sqrt(sqrt(fm * fm - t * t) / r);
  }
  function plataforma(c) {
    const { m, mus, mud } = c, mg = m * G, al = c.crece ? PLAT.alfa : 0, w0 = c.w;
    const radios = [c.r].concat(c.rQ ? [c.rQ] : []);
    // instante en que desliza la primera moneda; desde ahí el motor mantiene ω fija
    const umbral = radios.map(r => wDesliza(mus, r, al));
    let tTope = Infinity;                                   // ω deja de crecer
    if (al) tTope = min((PLAT.wMax - w0) / al, ...umbral.map(u => max(0, (u - w0) / al)));
    const wEn = (t) => al && t < tTope ? w0 + al * t : w0 + al * (al ? tTope : 0);
    const fiEn = (t) => { if (!al) return w0 * t; const q = min(t, tTope); return w0 * q + al * q * q / 2 + (w0 + al * tTope) * max(0, t - tTope); };
    const wFin = al ? w0 + al * tTope : w0;

    const cuerpos = radios.map((r, i) => {
      // ¿desliza? con ω creciente, la que llega antes a su umbral; con ω fija, si ω²r > μs g desde el principio
      let tD = null;
      if (al) { const u = (umbral[i] - w0) / al; if (u <= tTope + 1e-12) tD = max(0, u); }
      else if (w0 * w0 * r > mus * G * (1 + 1e-12)) tD = 0;
      const pegada = (t) => {
        const f = fiEn(t), w = wEn(t), C = cos(f), S = sin(f), ar = w * w * r, at = (al && t < tTope ? al : 0) * r;
        return { pos: [r * C, r * S, 0], v: [-w * r * S, w * r * C, 0], a: [-ar * C - at * S, -ar * S + at * C, 0], w, ar, at };
      };
      let des = null, tSale = null, sal = null, tCae = null;
      if (tD !== null) {
        const p = pegada(tD), W = wFin;
        // la velocidad relativa nace en sentido contrario al rozamiento que hacía falta
        const need = tD > 0 ? pegada(tD - 1e-12).a : p.a, nn = mod3(need), eps = 1e-9;
        const f = (y) => {
          const ux = y[2] + W * y[1], uy = y[3] - W * y[0], n = hypot(ux, uy);
          const q = n > 0 ? mud * G / n : 0;
          return [y[2], y[3], -q * ux, -q * uy];
        };
        const y0 = [p.pos[0], p.pos[1], p.v[0] - eps * need[0] / nn, p.v[1] - eps * need[1] / nn];
        const sale = (y) => hypot(y[0], y[1]) >= PLAT.R;
        const I = integrar(f, y0, c.h || H_PASO, 20, sale);
        const dSale = biseccion((d) => hypot(I.en(d)[0], I.en(d)[1]) - PLAT.R, I.tMax - (c.h || H_PASO), I.tMax);
        des = { en: I.en, f }; tSale = tD + dSale; sal = I.en(dSale); tCae = tSale + sqrt(2 * PLAT.alto / G);
      }
      return { r, tD, tSale, tCae, estado(t) {
        if (tD === null || t < tD) {
          const p = pegada(t);
          const F = hypot(p.ar, p.at) * m;
          return completar({ t, fase: 'gira', pos: p.pos, v: p.v, a: p.a, centro: [0, 0, 0], circular: true, r, w: p.w,
            fuerzas: [fza('Fg', 0, 0, -mg), fza('FN', 0, 0, mg), fza('Ff', m * p.a[0], m * p.a[1], 0)],
            uso: F / (mus * mg), Ftan: m * p.at }, m);
        }
        if (t < tSale) {
          const y = des.en(t - tD), d = des.f(y);
          return completar({ t, fase: 'desliza', pos: [y[0], y[1], 0], v: [y[2], y[3], 0], a: [d[2], d[3], 0], centro: [0, 0, 0], circular: false,
            fuerzas: [fza('Fg', 0, 0, -mg), fza('FN', 0, 0, mg), fza('Ff', m * d[2], m * d[3], 0)], relativa: hypot(y[2] + wFin * y[1], y[3] - wFin * y[0]) }, m);
        }
        const d = min(t, tCae) - tSale;
        return completar({ t, fase: 'cae', pos: [sal[0] + sal[2] * d, sal[1] + sal[3] * d, -G * d * d / 2], v: [sal[2], sal[3], -G * d], a: [0, 0, -G], centro: [0, 0, 0], circular: false,
          fuerzas: [fza('Fg', 0, 0, -mg)] }, m);
      } };
    });
    const T = w0 > 0 ? PI2 / w0 : Infinity;
    const caen = cuerpos.filter(q => q.tCae !== null);
    const tFin = caen.length ? max(...caen.map(q => q.tCae)) : al ? tTope : (w0 > 0 ? vueltas(T) : 4);
    return { cfg: c, T, tFin, wFin, wEn, giro: fiEn, cuerpos, tDesliza: cuerpos[0].tD,
      estado(t) {
        const e = cuerpos[0].estado(t);
        e.giro = fiEn(t); e.wPlat = wEn(t); e.alfa = al && t < tTope ? al : 0;
        if (cuerpos[1]) e.Q = cuerpos[1].estado(t);
        return e;
      } };
  }

  /* ---------- 3 · Auto en una curva plana: recta, media circunferencia (hacia la izquierda) y recta ---------- */
  // Centro de la curva en el origen. Entra por abajo (y = −r) hacia +x, gira y sale por arriba (y = +r) hacia −x.
  const vMaxCurva = (mus, r) => sqrt(mus * G * r);
  function curva(c) {
    const { m, r, v, mus, mud } = c, mg = m * G, L = CURVA.recta * r, w = v / r;
    const t1 = L / v, t2 = t1 + Math.PI * r / v, derrapa = v * v > mus * G * r * (1 + 1e-12);
    const base = [fza('Fg', 0, 0, -mg), fza('FN', 0, 0, mg)];
    let tFin = t2 + L / v, tPara = null;
    if (derrapa) {
      // ruedas bloqueadas: línea recta, a = μd g contraria a la velocidad; termina al parar o al salir de la vista (2 r)
      const ad = mud * G, D = 2 * r;
      tPara = t1 + v / ad;
      tFin = v * v / (2 * ad) <= D ? tPara : t1 + (v - sqrt(v * v - 2 * ad * D)) / ad;
    }
    function estado(t) {
      const ctr = [0, 0, 0];
      if (t < t1) return completar({ t, fase: 'recta', pos: [-L + v * t, -r, 0], v: [v, 0, 0], a: [0, 0, 0], centro: ctr, circular: false, fuerzas: base }, m);
      if (derrapa) {
        const ad = mud * G, d = min(t - t1, v / ad), vx = v - ad * d, quieto = t >= tPara;
        return completar({ t, fase: quieto ? 'parado' : 'derrapa', pos: [v * d - ad * d * d / 2, -r, 0], v: [quieto ? 0 : vx, 0, 0], a: [quieto ? 0 : -ad, 0, 0], centro: ctr, circular: false,
          fuerzas: quieto ? base : base.concat([fza('Ff', -m * ad, 0, 0)]) }, m);
      }
      if (t < t2) {
        const f = w * (t - t1), C = cos(f), S = sin(f), a = [-v * w * S, v * w * C, 0];
        return completar({ t, fase: 'gira', pos: [r * S, -r * C, 0], v: [v * C, v * S, 0], a, centro: ctr, circular: true, r, w,
          fuerzas: base.concat([fza('Ff', m * a[0], m * a[1], 0)]), uso: v * v / (mus * G * r) }, m);
      }
      return completar({ t, fase: 'recta', pos: [-v * (t - t2), r, 0], v: [-v, 0, 0], a: [0, 0, 0], centro: ctr, circular: false, fuerzas: base }, m);
    }
    return { cfg: c, T: PI2 / w, tFin, t1, t2, derrapa, estado };
  }

  /* ---------- 4 · Péndulo cónico ---------- */
  const thConico = (w, L) => w * w * L <= G ? 0 : acos(G / (w * w * L));       // ángulo con la vertical
  const wConico = (th, L) => sqrt(G / (L * cos(th)));
  function conico(c) {
    const { m, L, w } = c, mg = m * G, th = thConico(w, L), r = L * sin(th), v = w * r, zB = CONICO.H - L * cos(th);
    const T = PI2 / w, FT = th > 0 ? mg / cos(th) : mg;
    const corte = c.corte === undefined || c.corte === null ? null : c.corte;
    const giro = (t) => { const f = w * t, C = cos(f), S = sin(f); return { pos: [r * C, r * S, zB], v: [-v * S, v * C, 0], a: [-v * w * C, -v * w * S, 0], C, S }; };
    const k = corte === null ? null : giro(corte);
    const tFin = corte === null ? vueltas(T) : corte + sqrt(2 * (zB - CONICO.rBola) / G);
    function estado(t) {
      const ctr = [0, 0, zB];
      if (corte !== null && t >= corte) {
        const d = t - corte;
        return completar({ t, fase: 'cae', pos: [k.pos[0] + k.v[0] * d, k.pos[1] + k.v[1] * d, zB - G * d * d / 2], v: [k.v[0], k.v[1], -G * d], a: [0, 0, -G], centro: ctr, circular: false, th, fuerzas: [fza('Fg', 0, 0, -mg)] }, m);
      }
      const e = giro(t);
      return completar({ t, fase: r > 0 ? 'gira' : 'cuelga', pos: e.pos, v: e.v, a: e.a, centro: ctr, circular: r > 0, r, w, th,
        fuerzas: [fza('Fg', 0, 0, -mg), fza('FT', m * e.a[0], m * e.a[1], mg)], tension: FT }, m);
    }
    return { cfg: c, T, tFin, th, rCirc: r, zB, estado };
  }

  /* ---------- 5 · Círculo vertical (cuerda, rizo o varilla con motor) ----------
     φ se mide desde el punto más bajo, en sentido antihorario. Centro en el origen. */
  // fuerza radial (hacia el centro) de la cuerda, la pista o la varilla en φ, con rapidez v en ese punto
  const radial = (m, r, v2, fi) => m * v2 / r + m * G * cos(fi);
  function vertical(c) {
    const { m, r, u, tipo } = c, mg = m * G, libre = tipo !== 'varilla', tf = tipo === 'cuerda' ? 'FT' : tipo === 'rizo' ? 'FN' : 'FV';
    const u2 = u * u, gr = G * r;
    // ¿qué pasa? «completa», «oscila» (no pasa de la altura del centro) o «suelta» (cuerda floja o sin contacto)
    const destino = !libre || u2 >= 5 * gr * (1 - 1e-12) ? 'completa' : u2 <= 2 * gr * (1 + 1e-12) ? 'oscila' : 'suelta';
    const h = c.h || H_PASO;
    const punto = (fi, w, al) => {          // posición, velocidad y aceleración en la circunferencia
      const S = sin(fi), C = cos(fi), vt = w * r, an = w * w * r, at = al * r;
      return { pos: [r * S, 0, -r * C], v: [vt * C, 0, vt * S], a: [-an * S + at * C, 0, an * C + at * S] };
    };
    const L = RIZO.recta * r, tEnt = tipo === 'rizo' ? L / u : 0;          // el rizo empieza con un tramo horizontal
    let I = null, tArco = null, tS = null, vuelo = null, tFin, T;
    if (!libre) { T = PI2 * r / u; tFin = vueltas(T); }
    else {
      const f = (y) => [y[1], -G / r * sin(y[0])];
      let paro;
      if (destino === 'completa') paro = (y) => y[0] >= (tipo === 'rizo' ? PI2 : 3 * PI2);
      else if (destino === 'suelta') { const fS = acos((2 * gr - u2) / (3 * gr)); paro = (y) => y[0] >= fS; }
      else { let subio = false, pasos = 0; paro = (y) => { if (y[1] < 0) subio = true; if (subio && y[0] <= 0) pasos = 1; return tipo === 'rizo' ? pasos > 0 : (pasos > 0 && y[0] >= 0 && y[1] > 0); }; }
      I = integrar(f, [0, u / r], h, 60, paro);
      const fin = I.tMax;
      if (destino === 'completa') { const obj = tipo === 'rizo' ? PI2 : 3 * PI2; tArco = biseccion((d) => I.en(d)[0] - obj, fin - h, fin); T = tipo === 'rizo' ? tArco : tArco / 3; }
      else if (destino === 'suelta') { const fS = acos((2 * gr - u2) / (3 * gr)); tArco = biseccion((d) => I.en(d)[0] - fS, fin - h, fin); }
      else { tArco = tipo === 'rizo' ? biseccion((d) => -I.en(d)[0], fin - h, fin) : biseccion((d) => I.en(d)[0], fin - h, fin); }
      tFin = tEnt + tArco;
      if (destino === 'suelta') {
        tS = tFin;
        const y = I.en(tArco), p = punto(y[0], y[1], 0);
        const en = (d) => [p.pos[0] + p.v[0] * d, 0, p.pos[2] + p.v[2] * d - G * d * d / 2];
        // vuelve a estar a una distancia r del centro: raíz positiva de |pos(d)|² = r² (d = 0 es raíz triple, porque
        // en ese punto coinciden velocidad y aceleración centrípeta): queda d = 4 v_z / g
        const d = 4 * p.v[2] / G;
        vuelo = { p, en, d, fi: y[0] }; tFin = tS + d;
      } else if (tipo === 'rizo') tFin += L / u;                            // sale por la pista horizontal
    }
    const ctr = [0, 0, 0];
    const peso = fza('Fg', 0, 0, -mg);
    const plano = (t, x, vx) => completar({ t, fase: 'pista', pos: [x, 0, -r], v: [vx, 0, 0], a: [0, 0, 0], centro: ctr, circular: false, fi: 0, fuerzas: [peso, fza('FN', 0, 0, mg)], sujecion: mg }, m);
    function estado(t) {
      if (!libre) {
        const w = u / r, fi = w * t, p = punto(fi, w, 0);
        const F = [m * p.a[0], 0, m * p.a[2] + mg];
        return completar({ t, fase: 'gira', pos: p.pos, v: p.v, a: p.a, centro: ctr, circular: true, r, w, fi, fuerzas: [peso, fza('FV', F[0], 0, F[2])], sujecion: radial(m, r, u2, fi) }, m);
      }
      if (t < tEnt) return plano(t, -L + u * t, u);
      const d = t - tEnt;
      if (vuelo && d >= tArco) {
        const q = min(d - tArco, vuelo.d), z = vuelo.en(q);
        return completar({ t, fase: 'suelta', pos: z, v: [vuelo.p.v[0], 0, vuelo.p.v[2] - G * q], a: [0, 0, -G], centro: ctr, circular: false, fi: vuelo.fi, fuerzas: [peso], sujecion: 0 }, m);
      }
      if (tipo === 'rizo' && d >= tArco) return destino === 'completa' ? plano(t, u * (d - tArco), u) : plano(t, -u * (d - tArco), -u);
      const y = I.en(d), p = punto(y[0], y[1], -G / r * sin(y[0]));
      const N = max(0, radial(m, r, y[1] * y[1] * r * r, y[0]));
      return completar({ t, fase: 'gira', pos: p.pos, v: p.v, a: p.a, centro: ctr, circular: true, r, w: abs(y[1]), fi: y[0],
        fuerzas: N > 1e-9 * mg ? [peso, fza(tf, -N * sin(y[0]), 0, N * cos(y[0]))] : [peso], sujecion: N }, m);
    }
    const v2Arriba = libre ? u2 - 4 * gr : u2;
    return { cfg: c, T: T || null, tFin, estado, destino, libre, tipoF: tf, tEnt, tArco, tSuelta: tS, fiSuelta: vuelo ? vuelo.fi : null,
      fiMax: destino === 'oscila' ? acos(1 - u2 / (2 * gr)) : null,
      abajo: { v: u, F: radial(m, r, u2, 0), neta: m * u2 / r },
      arriba: destino === 'completa' ? { v: sqrt(max(0, v2Arriba)), F: radial(m, r, max(0, v2Arriba), Math.PI), neta: m * v2Arriba / r } : null };
  }

  /* ---------- 6 · Auto que pasa por una loma a rapidez constante ----------
     Cima en el origen; centro del arco en (0, −r). Laderas rectas de 10°, tangentes al arco. */
  const vDespega = (r) => sqrt(G * r);
  // rapideces que despegan en el borde del arco pero no superan √(gr): los controles no las ofrecen
  const enFranja = (v, r) => v * v > G * r * cos(LOMA.b) && v * v <= G * r * (1 + 1e-12);
  function loma(c) {
    const { m, r, v } = c, mg = m * G, b = LOMA.b, L = LOMA.ladera * r, ctr = [0, 0, -r], peso = fza('Fg', 0, 0, -mg);
    const x1 = -r * sin(b), z1 = r * (cos(b) - 1), t1 = L / v, t2 = t1 + 2 * b * r / v, w = v / r;
    const despega = v * v > G * r * cos(b) * (1 + 1e-12), xMax = r * sin(b) + L * cos(b);
    const suelo = (x) => abs(x) <= -x1 ? sqrt(r * r - x * x) - r : z1 - (abs(x) + x1) * Math.tan(b);
    let tFin = t2 + L / v, tAire = null, aterriza = false;
    const vx = v * cos(b), vz = v * sin(b);
    if (despega) {
      const dX = (xMax - x1) / vx, z = (d) => z1 + vz * d - G * d * d / 2, sobre = (d) => suelo(x1 + vx * d) - z(d);
      // ¿toca la ladera de bajada antes de salir de la vista?
      tAire = dX; const N = 4000;
      for (let i = 1; i <= N; i++) { const d = dX * i / N; if (x1 + vx * d > 0 && sobre(d) >= 0) { tAire = biseccion(sobre, dX * (i - 1) / N, d); aterriza = true; break; } }
      tFin = t1 + tAire;
    }
    const ladera = (t, sg, s) => completar({ t, fase: 'ladera', pos: sg > 0 ? [x1 - s * cos(b), 0, z1 - s * sin(b)] : [-x1 + s * cos(b), 0, z1 - s * sin(b)], v: [vx, 0, sg * vz], a: [0, 0, 0], centro: ctr, circular: false, incl: sg * b,
      // a rapidez constante en la ladera, la carretera también empuja a lo largo de ella (rozamiento) para equilibrar el peso
      fuerzas: [peso, fza('FN', -sg * mg * cos(b) * sin(b), 0, mg * cos(b) * cos(b)), fza('Ff', sg * mg * sin(b) * cos(b), 0, mg * sin(b) * sin(b))] }, m);
    function estado(t) {
      if (t < t1) return ladera(t, 1, L - v * t);
      if (despega) {
        const d = min(t - t1, tAire);
        return completar({ t, fase: 'aire', pos: [x1 + vx * d, 0, z1 + vz * d - G * d * d / 2], v: [vx, 0, vz - G * d], a: [0, 0, -G], centro: ctr, circular: false, incl: Math.atan2(vz - G * d, vx), fuerzas: [peso] }, m);
      }
      if (t < t2) {
        const q = -b + w * (t - t1), S = sin(q), C = cos(q), an = v * w;    // q: ángulo desde la vertical (+ hacia la derecha)
        const FN = m * (G * C - an), Ft = -mg * S;                           // Ft: a lo largo de la carretera, en el sentido del avance
        const lista = [peso, fza('FN', FN * S, 0, FN * C)];
        if (abs(Ft) > 1e-9 * mg) lista.push(fza('Ff', Ft * C, 0, -Ft * S));
        return completar({ t, fase: 'gira', pos: [r * S, 0, r * C - r], v: [v * C, 0, -v * S], a: [-an * S, 0, -an * C], centro: ctr, circular: true, r, w, incl: -q, q, fuerzas: lista, normal: FN }, m);
      }
      return ladera(t, -1, v * (t - t2));
    }
    return { cfg: c, T: null, tFin, t1, t2, tCima: despega ? null : (t1 + t2) / 2, despega, aterriza, xMax, suelo, estado,
      cima: despega ? null : { F: mg - m * v * v / r, neta: m * v * v / r } };
  }

  /* ---------- Comunes ---------- */
  const MONTAJES = { disco, plataforma, curva, conico, vertical, loma };
  const simular = (cfg) => MONTAJES[cfg.montaje](cfg);

  // Variación de velocidad en un intervalo centrado en t en el que el cuerpo gira «giro» radianes (movimiento uniforme)
  function variacionV(sol, t, giro) {
    const e = sol.estado(t);
    if (!e.circular || !(e.w > 0)) return null;
    const f = giro / 2, ux = e.v, n = e.rapidez, at = e.a, an = e.aMod, dt = giro / e.w;
    // v(±) = v (cos f t̂ ± sin f n̂), con t̂ la tangente y n̂ la dirección del centro
    const v1 = [0, 1, 2].map(i => ux[i] * cos(f) - at[i] / an * n * sin(f)), v2 = [0, 1, 2].map(i => ux[i] * cos(f) + at[i] / an * n * sin(f));
    const dv = [0, 1, 2].map(i => v2[i] - v1[i]), mdv = mod3(dv);
    return { v1, v2, dv, dvMod: mdv, dt, cociente: mdv / dt, a: an };
  }

  const api = { G, RAD, MESA, PLAT, CURVA, CONICO, RIZO, LOMA, simular, wDesliza, vMaxCurva, thConico, wConico, vDespega, enFranja, radial, variacionV };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else raiz.Circular = api;
})(typeof window !== 'undefined' ? window : globalThis);
