// Verificación de «Movimiento circular» (A.2): node pruebas/verificar-circular.js [repeticiones]
// Para miles de montajes al azar con los valores de los deslizadores se comprueba, en muchos instantes, que:
//   · la suma de todas las fuerzas es m·a, y esa a es también la derivada numérica de la posición y de la velocidad;
//   · mientras gira: |pos − centro| = r, v ⟂ radio, componente de a hacia el centro = v²/r = ω²r;
//   · con rapidez constante, a apunta exactamente al centro y F_neta = 4π²mr/T²;
//   · posición y velocidad son continuas (al cortar la cuerda, deslizar, derrapar, despegar o perder el contacto);
//   · cuerda y rizo: energía mecánica constante, la cuerda y la pista nunca «empujan» al revés, umbrales √(2gr), √(5gr);
//   · plataforma y curva: F_f ≤ μs F_N sin deslizar y μd F_N al deslizar; umbral ω²r = μs g; la moneda no se vuelve a pegar;
//   · péndulo cónico: F_T cos θ = mg, F_T sen θ = mω²r; loma: F_N = mg − mv²/r en la cima, despega si v > √(gr);
//   · el integrador da lo mismo con medio paso; los valores del documento de diseño se reproducen.

const C = require('../comun/circular.js');
const { G, RAD } = C;
let fallos = 0, n = 0;
const ok = (cond, msg) => { n++; if (!cond) { fallos++; if (fallos <= 40) console.log('FALLO:', msg); } };
const cerca = (a, b, tol) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(a), Math.abs(b));
const azar = (a, b, p) => Number((Math.round((a + Math.random() * (b - a)) / p) * p).toFixed(6));
const uno = (l) => l[Math.floor(Math.random() * l.length)];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], mod = (a) => Math.hypot(...a), res = (a, b) => a.map((x, i) => x - b[i]);
const REP = Number(process.argv[2] || 600);

// comprobaciones comunes de un cuerpo en el instante t; «est» es la función de estado y «cortes» los instantes con cambio de fase
function comun(est, t, cortes, tFin, tag, m) {
  const e = est(t);
  for (const x of [...e.pos, ...e.v, ...e.a]) ok(Number.isFinite(x), 'no finito ' + tag);
  const S = [0, 0, 0]; for (const f of e.fuerzas) { S[0] += f.x; S[1] += f.y; S[2] += f.z; ok(cerca(f.mod, Math.hypot(f.x, f.y, f.z), 1e-12), 'módulo ' + tag); }
  const esc = m * G + m * e.aMod;
  for (let i = 0; i < 3; i++) ok(Math.abs(S[i] - m * e.a[i]) <= 1e-9 * esc, `ΣF ≠ ma (${i}) ${S[i]} ${m * e.a[i]} fase ${e.fase} t=${t} ${tag}`);
  ok(e.fuerzas.every(f => ['Fg', 'FN', 'FT', 'Ff', 'FV'].includes(f.tipo)), 'fuerza desconocida ' + tag);
  // derivadas numéricas lejos de los cambios de fase
  const h = 1e-4;
  if (t > 2 * h && t < tFin - 2 * h && cortes.every(c => c === null || Math.abs(t - c) > 3 * h)) {
    const p = est(t + h), q = est(t - h), vr = Math.max(1, e.rapidez), ar = Math.max(1, e.aMod), w = Math.max(1, e.w || 10);
    for (let i = 0; i < 3; i++) {
      ok(Math.abs((p.pos[i] - q.pos[i]) / (2 * h) - e.v[i]) <= 1e-6 * vr * w * w, `dx/dt ≠ v t=${t} ${tag}`);
      ok(Math.abs((p.v[i] - q.v[i]) / (2 * h) - e.a[i]) <= 1e-6 * ar * w * w, `dv/dt ≠ a ${(p.v[i] - q.v[i]) / (2 * h)} ${e.a[i]} ${e.fase} t=${t} ${tag}`);
    }
  }
  if (e.circular) {
    const ra = res(e.centro, e.pos), u = ra.map(x => x / mod(ra));
    ok(cerca(mod(ra), e.r, 1e-9), `radio ${mod(ra)} ${e.r} ${tag}`);
    ok(Math.abs(dot(e.v, u)) <= 1e-9 * Math.max(1, e.rapidez), 'v no es tangente ' + tag);
    ok(Math.abs(dot(e.a, u) - e.rapidez ** 2 / e.r) <= 1e-7 * Math.max(1, e.aMod), `a hacia el centro ≠ v²/r ${dot(e.a, u)} ${e.rapidez ** 2 / e.r} ${tag}`);
    ok(cerca(e.rapidez, e.w * e.r, 1e-9), 'v = ωr ' + tag);
  }
  return e;
}
function continua(est, tc, tag, vSalta) {
  const d = 1e-9, a = est(Math.max(0, tc - d)), b = est(tc + d);
  for (let i = 0; i < 3; i++) {
    ok(Math.abs(a.pos[i] - b.pos[i]) <= 1e-6, `posición salta en ${tc} ${tag}`);
    if (!vSalta) ok(Math.abs(a.v[i] - b.v[i]) <= 1e-5 * Math.max(1, a.rapidez), `velocidad salta en ${tc} ${a.v} ${b.v} ${tag}`);
  }
}
function uniforme(e, T, m, tag) {
  const u = res(e.centro, e.pos).map(x => x / e.r);
  ok(cerca(dot(e.a, u), e.aMod, 1e-9), 'a no apunta al centro ' + tag);
  ok(cerca(e.netaMod, 4 * Math.PI ** 2 * m * e.r / (T * T), 1e-9), 'F = 4π²mr/T² ' + tag);
}
const ts = (tFin, k) => { const r = []; for (let i = 0; i <= k; i++) r.push(tFin * i / k); for (let i = 0; i < 12; i++) r.push(Math.random() * tFin); return r; };

// ---------- 1 · Disco ----------
for (let q = 0; q < REP; q++) {
  const c = { montaje: 'disco', m: azar(0.1, 0.5, 0.05), r: azar(0.15, 0.5, 0.05), v: azar(0.5, 2.5, 0.1), sentido: uno([1, -1]), corte: null };
  if (Math.random() < 0.6) c.corte = Math.random() * 4;
  const s = C.simular(c), tag = JSON.stringify(c);
  for (const t of ts(s.tFin, 40)) {
    const e = comun(s.estado, t, [c.corte], s.tFin, tag, c.m);
    if (e.circular) {
      uniforme(e, s.T, c.m, tag);
      ok(cerca(e.fuerzas.find(f => f.tipo === 'FT').mod, c.m * c.v ** 2 / c.r, 1e-12), 'F_T ' + tag);
      ok(Math.sign(e.pos[0] * e.v[1] - e.pos[1] * e.v[0]) === c.sentido, 'sentido ' + tag);
    } else {
      ok(cerca(e.rapidez, c.v, 1e-12) && e.netaMod === 0, 'libre: v constante ' + tag);
      ok(mod(e.pos) >= c.r - 1e-12, 'libre: se aleja ' + tag);
      ok(Math.abs(e.pos[0]) <= C.MESA.ancho / 2 + 1e-9 && Math.abs(e.pos[1]) <= C.MESA.alto / 2 + 1e-9, 'sale de la mesa ' + tag);
    }
  }
  if (c.corte !== null) {
    continua(s.estado, c.corte, tag);
    const f = s.estado(s.tFin).pos, X = C.MESA.ancho / 2 - C.MESA.rDisco, Y = C.MESA.alto / 2 - C.MESA.rDisco;
    ok(cerca(Math.abs(f[0]), X, 1e-9) || cerca(Math.abs(f[1]), Y, 1e-9), 'termina en el borde ' + tag);
  } else {
    // triángulo de velocidades: |Δv|/Δt = (2v/Δt) sen(giro/2) → v²/r, y Δv apunta al centro
    const g = azar(1, 90, 1) * RAD, t = Math.random() * s.tFin, D = C.variacionV(s, t, g), e = s.estado(t);
    const va = s.estado(t + s.T), w = c.v / c.r; void va;
    const t0 = t + s.T, A = C.simular(c).estado, v1 = A(t0 - g / w / 2).v, v2 = A(t0 + g / w / 2).v;
    for (let i = 0; i < 3; i++) ok(Math.abs(D.v1[i] - v1[i]) < 1e-9 && Math.abs(D.v2[i] - v2[i]) < 1e-9, 'variación de v ' + tag);
    ok(cerca(D.cociente, 2 * c.v * Math.sin(g / 2) / D.dt, 1e-12) && D.cociente < e.aMod, 'Δv/Δt ' + tag);
    ok(cerca(dot(D.dv, res(e.centro, e.pos)) / e.r, D.dvMod, 1e-9), 'Δv no apunta al centro ' + tag);
  }
}

// ---------- 2 · Plataforma ----------
for (let q = 0; q < REP; q++) {
  const mus = azar(0.1, 0.8, 0.05), c = { montaje: 'plataforma', m: uno([0.005, 0.0075, 0.01]), r: azar(0.05, 0.3, 0.01), w: azar(0, 8, 0.1), mus, mud: azar(0.05, mus - 0.05, 0.05), crece: Math.random() < 0.5, rQ: null };
  if (Math.random() < 0.5) { c.rQ = azar(0.05, 0.3, 0.01); if (c.rQ === c.r) c.rQ = null; }
  const s = C.simular(c), tag = JSON.stringify(c);
  const cortes = []; s.cuerpos.forEach(b => cortes.push(b.tD, b.tSale, b.tCae)); if (c.crece && !s.cuerpos.some(b => b.tD !== null)) cortes.push(s.tFin);
  if (c.crece) { const td = s.cuerpos.map(b => b.tD).filter(x => x !== null); ok(td.length <= 1 || td.every(x => x === 0), 'solo desliza la primera ' + tag); }
  s.cuerpos.forEach((b, i) => {
    const est = b.estado;
    for (const t of ts(s.tFin, 40)) {
      if (b.tCae !== null && t > b.tCae) continue;
      const e = comun(est, t, cortes, s.tFin, tag, c.m), Ff = e.fuerzas.find(f => f.tipo === 'Ff');
      if (e.fase === 'gira') {
        ok(Ff.mod <= mus * c.m * G * (1 + 1e-9), `F_f > μs F_N ${tag}`);
        ok(cerca(e.uso, Ff.mod / (mus * c.m * G), 1e-9), 'uso ' + tag);
        if (!c.crece && c.w > 0) uniforme(e, s.T, c.m, tag);
      } else if (e.fase === 'desliza') {
        ok(cerca(Ff.mod, c.mud * c.m * G, 1e-9), 'F_f din ' + tag);
        if (t - b.tD > 1e-3) ok(e.relativa > 1e-4, `se vuelve a pegar v_rel=${e.relativa} ${tag}`);
        ok(mod(e.pos) <= C.PLAT.R + 1e-9 && mod(e.pos) >= b.r - 1e-9, 'sobre la plataforma ' + tag);
      }
    }
    if (b.tD !== null) {
      if (b.tD > 0) {
        continua(est, b.tD, tag);
        const w = s.wEn(b.tD);
        ok(cerca((w * w * b.r) ** 2 + (C.PLAT.alfa * b.r) ** 2, (mus * G) ** 2, 1e-9), 'umbral ' + tag);
        ok(Math.abs(w - Math.sqrt(mus * G / b.r)) <= 1.2e-3 * w, `umbral ≈ √(μs g/r) ${w} ${Math.sqrt(mus * G / b.r)} ${tag}`);
      } else ok(s.wFin ** 2 * b.r >= mus * G * (1 - 2e-3), 'desliza sin motivo ' + tag);
      continua(est, b.tSale, tag);
      ok(cerca(mod(est(b.tSale - 1e-12).pos), C.PLAT.R, 1e-9), 'sale en el borde ' + tag);
      ok(cerca(est(b.tCae).pos[2], -C.PLAT.alto, 1e-9), 'cae a la mesa ' + tag);
      if (q % 6 === 0) {                  // medio paso: mismo resultado
        const s2 = C.simular(Object.assign({ h: 1e-4 }, c)).cuerpos[i];
        ok(Math.abs(s2.tSale - b.tSale) < 1e-3 * Math.max(1, b.tSale), `medio paso t ${s2.tSale} ${b.tSale} ${tag}`);
        ok(Math.abs(mod(s2.estado(s2.tSale).v) - mod(b.estado(b.tSale).v)) < 1e-4, 'medio paso v ' + tag);
      }
    } else if (!c.crece) ok(c.w ** 2 * b.r <= mus * G * (1 + 1e-9), 'debía deslizar ' + tag);
  });
}

// ---------- 3 · Auto en una curva ----------
for (let q = 0; q < REP; q++) {
  const mus = azar(0.2, 0.9, 0.05), c = { montaje: 'curva', m: azar(800, 1600, 100), r: azar(20, 100, 5), v: azar(5, 30, 0.5), mus, mud: azar(0.1, mus - 0.05, 0.05) };
  const s = C.simular(c), tag = JSON.stringify(c);
  ok(s.derrapa === (c.v > Math.sqrt(mus * G * c.r) * (1 + 1e-12)), 'derrapa ' + tag);
  const cortes = s.derrapa ? [s.t1, s.tFin] : [s.t1, s.t2];
  for (const t of ts(s.tFin, 60)) {
    const e = comun(s.estado, t, cortes, s.tFin, tag, c.m), Ff = e.fuerzas.find(f => f.tipo === 'Ff');
    if (e.circular) { uniforme(e, s.T, c.m, tag); ok(Ff.mod <= mus * c.m * G * (1 + 1e-9), 'F_f > μs F_N ' + tag); ok(cerca(Ff.mod, c.m * c.v ** 2 / c.r, 1e-12), 'F_f = mv²/r ' + tag); }
    if (e.fase === 'derrapa') ok(cerca(Ff.mod, c.mud * c.m * G, 1e-12) && e.pos[1] === -c.r, 'derrape recto ' + tag);
    if (e.fase === 'recta') ok(!Ff && e.netaMod === 0, 'recta ' + tag);
  }
  continua(s.estado, s.t1, tag); if (!s.derrapa) continua(s.estado, s.t2, tag);
  if (s.derrapa) { const f = s.estado(s.tFin); ok(f.rapidez < 1e-6 || cerca(f.pos[0], 2 * c.r, 1e-9), 'final del derrape ' + tag); }
}

// ---------- 4 · Péndulo cónico ----------
for (let q = 0; q < REP; q++) {
  const L = azar(0.3, 1, 0.05), tope = Math.floor(C.wConico(C.CONICO.thMax, L) * 10 + 1e-9) / 10;
  const c = { montaje: 'conico', m: azar(0.05, 0.5, 0.05), L, w: azar(1, tope, 0.1), corte: Math.random() < 0.5 ? Math.random() * 4 : null };
  const s = C.simular(c), tag = JSON.stringify(c);
  ok(s.th <= C.CONICO.thMax + 1e-9 && s.zB > C.CONICO.rBola, 'ángulo o altura ' + tag);
  ok((s.th > 0) === (c.w * c.w * L > G), 'ω mínima ' + tag);
  for (const t of ts(s.tFin, 40)) {
    const e = comun(s.estado, t, [c.corte], s.tFin, tag, c.m), FT = e.fuerzas.find(f => f.tipo === 'FT');
    if (FT) {
      ok(cerca(FT.mod * Math.cos(s.th), c.m * G, 1e-9), 'vertical ' + tag);
      ok(cerca(FT.mod * Math.sin(s.th), c.m * c.w ** 2 * s.rCirc, 1e-9), 'horizontal ' + tag);
      ok(cerca(Math.hypot(e.pos[0], e.pos[1], C.CONICO.H - e.pos[2]), L, 1e-9), 'largo del hilo ' + tag);
      const haciaP = [-e.pos[0], -e.pos[1], C.CONICO.H - e.pos[2]];     // la tensión va a lo largo del hilo
      ok(cerca((FT.x * haciaP[0] + FT.y * haciaP[1] + FT.z * haciaP[2]) / L, FT.mod, 1e-9), 'tensión a lo largo del hilo ' + tag);
    }
    if (e.circular) uniforme(e, s.T, c.m, tag);
  }
  if (c.corte !== null) { continua(s.estado, c.corte, tag); ok(cerca(s.estado(s.tFin).pos[2], C.CONICO.rBola, 1e-9), 'llega a la mesa ' + tag); }
}

// ---------- 5 · Círculo vertical ----------
for (let q = 0; q < REP; q++) {
  const c = { montaje: 'vertical', tipo: uno(['cuerda', 'rizo', 'varilla']), m: azar(0.05, 0.5, 0.05), r: azar(0.15, 0.5, 0.05), u: azar(0.5, 6, 0.1) };
  const s = C.simular(c), tag = JSON.stringify(c), gr = G * c.r, u2 = c.u ** 2;
  const dest = c.tipo === 'varilla' || u2 >= 5 * gr ? 'completa' : u2 <= 2 * gr ? 'oscila' : 'suelta';
  ok(s.destino === dest, 'destino ' + tag);
  const cortes = [s.tEnt, s.tEnt + (s.tArco || 0), s.tSuelta];
  const E0 = 0.5 * u2;
  let mayor = 0;
  for (const t of ts(s.tFin, 80)) {
    const e = comun(s.estado, t, cortes, s.tFin, tag, c.m);
    if (s.libre) ok(Math.abs(0.5 * e.rapidez ** 2 + G * (e.pos[2] + c.r) - E0) <= 1e-8 * Math.max(1, E0), `energía ${0.5 * e.rapidez ** 2 + G * (e.pos[2] + c.r)} ${E0} ${e.fase} ${tag}`);
    else { ok(cerca(e.rapidez, c.u, 1e-12), 'varilla: rapidez constante ' + tag); uniforme(e, s.T, c.m, tag); }
    if (e.circular) {
      const F = e.fuerzas.find(f => f.tipo === s.tipoF), ra = res(e.centro, e.pos).map(x => x / c.r);
      const Fr = F ? dot([F.x, F.y, F.z], ra) : 0;
      ok(Math.abs(Fr - (c.m * e.rapidez ** 2 / c.r + c.m * G * Math.cos(e.fi))) <= 1e-7 * Math.max(1, Math.abs(Fr)), 'fuerza radial ' + tag);
      if (s.libre) { ok(Fr >= -1e-9, 'la cuerda empuja ' + tag); if (F) ok(cerca(F.mod, Fr, 1e-9), 'cuerda o normal solo radial ' + tag); }
      mayor = Math.max(mayor, Math.abs(e.fi));
    }
    if (e.fase === 'suelta') ok(mod(e.pos) <= c.r + 1e-9, 'fuera del círculo ' + tag);
    if (e.fase === 'pista') ok(e.fuerzas.length === 2 && e.netaMod === 0, 'pista ' + tag);
  }
  if (dest === 'oscila') ok(mayor <= s.fiMax + 1e-6 && s.fiMax <= Math.PI / 2 + 1e-6, 'amplitud ' + tag);
  if (s.tSuelta !== null) {
    continua(s.estado, s.tSuelta, tag);
    const a = s.estado(s.tSuelta - 1e-9);
    ok(a.sujecion < 1e-5 * c.m * G, `al soltarse F ≠ 0 ${a.sujecion} ${tag}`);
    ok(cerca(Math.cos(s.fiSuelta), (2 * gr - u2) / (3 * gr), 1e-9), 'ángulo al soltarse ' + tag);
    ok(cerca(mod(s.estado(s.tFin).pos), c.r, 1e-9), 'reencuentra la circunferencia ' + tag);
  }
  if (c.tipo === 'rizo') { continua(s.estado, s.tEnt, tag); if (dest !== 'suelta') { continua(s.estado, s.tEnt + s.tArco, tag); ok(cerca(s.estado(s.tFin).pos[0], (dest === 'completa' ? 1 : -1) * C.RIZO.recta * c.r, 1e-6), 'salida del rizo ' + tag); } }
  if (s.arriba) {
    // el estado que pasa por el punto más alto mide lo mismo que las fórmulas
    let a = s.tEnt, b = s.tEnt + (s.T || s.tArco) * 0.75;
    for (let i = 0; i < 80; i++) { const m = (a + b) / 2; if (s.estado(m).fi < Math.PI) a = m; else b = m; }
    const e = s.estado(b);
    ok(Math.abs(e.sujecion - s.arriba.F) < 1e-6 && Math.abs(e.rapidez - s.arriba.v) < 1e-6, 'arriba ' + tag);
    ok(cerca(s.abajo.F - s.arriba.F, (s.libre ? 6 : 2) * c.m * G, 1e-9), 'diferencia abajo − arriba ' + tag);
  }
  if (s.libre && q % 6 === 0) { const s2 = C.simular(Object.assign({ h: 1e-4 }, c)); ok(Math.abs(s2.tFin - s.tFin) < 1e-7, `medio paso ${s2.tFin} ${s.tFin} ${tag}`); }
}

// ---------- 6 · Loma ----------
for (let q = 0; q < REP; q++) {
  const c = { montaje: 'loma', m: azar(800, 1600, 100), r: azar(20, 80, 5), v: azar(5, 30, 0.5) }, tag = JSON.stringify(c);
  if (C.enFranja(c.v, c.r)) continue;
  const s = C.simular(c);
  ok(s.despega === (c.v > C.vDespega(c.r)), 'despega ' + tag);
  for (const t of ts(s.tFin, 60)) {
    const e = comun(s.estado, t, s.despega ? [s.t1] : [s.t1, s.t2], s.tFin, tag, c.m), N = e.fuerzas.find(f => f.tipo === 'FN');
    if (e.circular) { ok(N && e.normal > 0 && cerca(N.mod, e.normal, 1e-9), 'normal ' + tag); uniforme(e, 2 * Math.PI * c.r / c.v, c.m, tag); }
    ok(e.pos[2] >= s.suelo(e.pos[0]) - 1e-6 * c.r, `bajo el suelo ${e.fase} ${e.pos[2]} ${s.suelo(e.pos[0])} ${tag}`);
    if (e.fase !== 'aire') ok(Math.abs(e.pos[2] - s.suelo(e.pos[0])) < 1e-9 * c.r, 'sobre la carretera ' + tag);
  }
  continua(s.estado, s.t1, tag); if (!s.despega) { continua(s.estado, s.t2, tag); const e = s.estado(s.tCima); ok(cerca(e.normal, c.m * G - c.m * c.v ** 2 / c.r, 1e-9) && cerca(e.normal, s.cima.F, 1e-9), 'cima ' + tag); }
}

// ---------- Valores del documento de diseño ----------
const val = (x, y, d, msg) => ok(Math.abs(x - y) <= 0.5 * 10 ** -d + 1e-12, `${msg}: ${x} ≠ ${y}`);
{
  let s = C.simular({ montaje: 'disco', m: 0.2, r: 0.4, v: 2, corte: null }), e = s.estado(0);
  val(e.w, 5, 2, 'disco ω'); val(s.T, 1.26, 2, 'disco T'); val(e.aMod, 10, 2, 'disco a'); val(e.tension, 2, 2, 'disco F_T');
  val(C.variacionV(s, 0, 60 * RAD).cociente, 9.55, 2, 'Δv 60°'); val(C.variacionV(s, 0, 30 * RAD).cociente, 9.89, 2, 'Δv 30°'); val(C.variacionV(s, 0, 10 * RAD).cociente, 9.99, 2, 'Δv 10°');
  val(C.wDesliza(0.4, 0.2), 4.43, 2, 'ω desliza');
  s = C.simular({ montaje: 'plataforma', m: 0.01, r: 0.2, w: C.wDesliza(0.4, 0.2) * 1.0005, mus: 0.4, mud: 0.3 });
  const b = s.cuerpos[0], p = b.estado(b.tSale - 1e-9).pos;
  val(b.tSale, 0.56, 1, 'llega al borde'); ok(Math.abs(Math.atan2(p[1], p[0]) / RAD - 122) < 2 && Math.abs(s.giro(b.tSale) / RAD - 142) < 3, 'giro de la moneda y de la plataforma');
  val(C.vMaxCurva(0.8, 50), 19.8, 1, 'v curva'); val(C.vMaxCurva(0.4, 50), 14.0, 1, 'v curva mojada');
  s = C.simular({ montaje: 'conico', m: 0.2, L: 0.8, w: C.wConico(30 * RAD, 0.8), corte: null }); e = s.estado(0);
  val(e.tension, 2.27, 2, 'cónico F_T'); val(s.rCirc, 0.4, 2, 'cónico r'); val(e.rapidez, 1.51, 2, 'cónico v'); val(s.T, 1.67, 2, 'cónico T');
  s = C.simular({ montaje: 'vertical', tipo: 'varilla', m: 0.2, r: 0.3, u: 1 }); val(s.abajo.F, 2.63, 2, 'varilla abajo'); val(s.arriba.F, -1.30, 2, 'varilla arriba');
  s = C.simular({ montaje: 'vertical', tipo: 'rizo', m: 0.1, r: 0.2, u: 3.5 }); val(s.arriba.v, 2.10, 2, 'rizo v arriba'); val(s.arriba.F, 1.22, 2, 'rizo F_N arriba'); val(s.abajo.F, 7.11, 2, 'rizo F_N abajo');
  s = C.simular({ montaje: 'vertical', tipo: 'rizo', m: 0.1, r: 0.2, u: 2.8 }); val(s.fiSuelta / RAD, 132, 0, 'pierde el contacto');
  s = C.simular({ montaje: 'loma', m: 900, r: 40, v: 12 }); val(s.cima.F / 1000, 5.59, 2, 'loma'); val(C.vDespega(40), 19.8, 1, 'despega');
}
console.log(`${n.toLocaleString('es')} comprobaciones, ${fallos} fallos`);
process.exit(fallos ? 1 : 0);
