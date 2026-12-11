// Verificación de «Trabajo, energía y potencia» (A.3): node pruebas/verificar-energia.js
// Para miles de montajes al azar con los valores de los deslizadores se comprueba que:
//   · la energía total (mecánica + térmica) es la inicial en todo instante (y la eléctrica recibida en el motor);
//   · la suma de los trabajos de todas las fuerzas es ΔEk; el del peso es −mgΔh y el de la normal, 0;
//   · m dv/dt es la fuerza resultante en cada instante (segunda ley);
//   · s y v son continuas (v solo salta a 0 al chocar con un tope) y el carrito no sale de la pista;
//   · la energía térmica nunca baja; si queda en reposo, el rozamiento estático alcanza (|F_f| ≤ μ F_N);
//   · rapideces y alturas coinciden con las fórmulas de energía (rampa, resorte, tiro vertical);
//   · motor: P = F v, ∫P dt = trabajo de la cuerda = área bajo F–s, eléctrica = P/η, la cuerda siempre tira.

const E = require('../comun/energia.js');
const G = E.G, RAD = E.RAD;
let fallos = 0, comprobaciones = 0;
function ok(cond, msg) { comprobaciones++; if (!cond) { fallos++; if (fallos <= 40) console.log('FALLO:', msg); } }
const cerca = (a, b, tol) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(a), Math.abs(b));
const azar = (a, b, p) => Math.round((a + Math.random() * (b - a)) / p) * p;
const sumaW = (W) => W.peso + W.normal + W.roz + W.resorte + W.tope + W.aire + W.cuerda;

function sorteoPista() {
  const c = {
    montaje: 'pista', salida: Math.random() < 0.5 ? 'rampa' : 'resorte', m: azar(0.25, 1, 0.25), h: azar(0.1, 0.6, 0.05),
    thA: azar(15, 45, 1), thB: azar(15, 45, 1), mu: Math.random() < 0.25 ? 0 : azar(0, 0.2, 0.01), k: azar(50, 400, 10), dx: azar(0.02, 0.1, 0.01)
  };
  // los controles impiden salidas en las que no arrancaría
  if (c.salida === 'rampa' && Math.tan(c.thA * RAD) <= c.mu) c.mu = 0;
  if (c.salida === 'resorte' && c.k * c.dx <= c.mu * c.m * G) c.mu = 0;
  return c;
}

// ---------- Pista ----------
const N_PISTA = Number(process.argv[2] || 3000);
for (let n = 0; n < N_PISTA; n++) {
  const c = sorteoPista();
  const sol = E.simular(c), geo = sol.geo, tag = JSON.stringify(c);
  const e0 = sol.estado(0);
  ok(cerca(e0.total, sol.E0, 1e-12), 'E0 ' + tag);
  let prev = null, maxTerm = 0;
  const ts = [];
  for (let i = 0; i <= 400; i++) ts.push(sol.tFin * i / 400);
  for (const p of sol.piezas) { ts.push(p.t0 + 1e-9, p.t1 - 1e-9, (p.t0 + p.t1) / 2); }
  ts.sort((a, b) => a - b);
  for (const t of ts) {
    if (t < 0 || t > sol.tFin) continue;
    const e = sol.estado(t);
    ok(Math.abs(e.total - sol.E0) <= 1e-9 * Math.max(1, sol.E0), `total ${e.total} ≠ ${sol.E0} t=${t} ${tag}`);
    ok(Math.abs(sumaW(e.W) - (e.Ek - e0.Ek)) <= 1e-9 * Math.max(1, sol.E0), `ΣW ≠ ΔEk t=${t} ${tag}`);
    ok(Math.abs(e.W.peso + c.m * G * (e.y - e0.y)) <= 1e-12 * Math.max(1, sol.E0), 'W peso ' + tag);
    ok(e.s >= geo.sMin - 1e-9 && e.s <= geo.sMax + 1e-9, `sale de la pista s=${e.s} ${tag}`);
    ok(e.Eterm >= maxTerm - 1e-12, `térmica baja t=${t} ${tag}`);
    maxTerm = Math.max(maxTerm, e.Eterm);
    ok(e.Ek >= 0 && e.Ee >= 0, 'energías negativas ' + tag);
    ok(Math.abs(e.y - geo.y(e.s)) < 1e-12, 'altura ' + tag);
    prev = e;
  }
  // segunda ley dentro de cada pieza
  for (const p of sol.piezas) {
    if (p.t1 - p.t0 < 1e-4) continue;
    const t = p.t0 + (p.t1 - p.t0) * (0.2 + 0.6 * Math.random()), h = Math.min(1e-5, (p.t1 - p.t0) / 10);
    const a = (sol.estado(t + h).v - sol.estado(t - h).v) / (2 * h);
    const e = sol.estado(t);
    const Fnet = -c.m * G * Math.sin(e.phi) + e.Ff + e.Fres;
    ok(Math.abs(c.m * a - Fnet) <= 1e-4 * Math.max(1, Math.abs(Fnet)), `segunda ley ma=${c.m * a} F=${Fnet} ${tag}`);
    ok(Math.abs(e.Ff) <= c.mu * e.FN + 1e-9, 'rozamiento > μN ' + tag);
    // velocidad = ds/dt
    const vNum = (sol.estado(t + h).s - sol.estado(t - h).s) / (2 * h);
    ok(Math.abs(vNum - e.v) <= 1e-5 * Math.max(1, Math.abs(e.v)), 'v ≠ ds/dt ' + tag);
  }
  // continuidad entre piezas
  for (let i = 1; i < sol.piezas.length; i++) {
    const a = sol.piezas[i - 1], b = sol.piezas[i];
    ok(Math.abs(a.t1 - b.t0) < 1e-12, 'huecos en el tiempo ' + tag);
    const tau = a.t1 - a.t0;
    const sA = a.tipo === 'ua' ? a.s0 + a.v0 * tau + 0.5 * a.a * tau * tau : a.sEq + a.A * Math.cos(a.w * tau) + a.B * Math.sin(a.w * tau);
    const vA = a.tipo === 'ua' ? a.v0 + a.a * tau : a.w * (a.B * Math.cos(a.w * tau) - a.A * Math.sin(a.w * tau));
    ok(Math.abs(sA - b.s0) < 1e-9, `s discontinua ${sA} ${b.s0} ${tag}`);
    if (a.choqueTope) ok(b.v0 === 0, 'tras el tope v ≠ 0 ' + tag);
    else ok(Math.abs(vA - b.v0) < 1e-7, `v discontinua ${vA} ${b.v0} ${tag}`);
  }
  // reposo final: el rozamiento estático alcanza
  if (sol.tReposo !== null) {
    const e = sol.estado(sol.tFin);
    ok(e.v === 0, 'reposo con v ≠ 0 ' + tag);
    ok(Math.abs(e.Ff) <= c.mu * e.FN + 1e-9, `no puede quedar quieto Ff=${e.Ff} μN=${c.mu * e.FN} ${tag}`);
  } else if (c.mu === 0) {
    // sin rozamiento termina al volver al lado de la salida: v = 0 y la misma energía potencial (o elástica) que al salir
    const e = sol.estado(sol.tFin);
    ok(sol.tVuelta !== null && Math.abs(e.v) < 1e-9, 'sin rozamiento: termina en un regreso ' + tag);
    if (sol.tVuelta !== null && !sol.piezas.some(p => p.choqueTope)) ok(cerca(e.Ep + e.Ee, sol.E0, 1e-9), 'vuelve a la energía inicial ' + tag);
  } else ok(sol.tFin === E.T_MAX, 'sin reposo pero termina antes ' + tag);

  // fórmulas: primera llegada al tramo horizontal (rampa) o salida del resorte
  if (c.salida === 'rampa') {
    const seg = geo.segs[0], p = sol.piezas.find(q => Math.abs(q.s0 - geo.segs[1].s0) < 1e-12 && q.sigma > 0);
    if (p) {
      const d = seg.s1 - geo.sIni;
      const v2 = 2 * G * c.h - 2 * c.mu * G * Math.cos(c.thA * RAD) * d;
      ok(cerca(p.v0 * p.v0, v2, 1e-9), `rapidez al pie de la rampa ${p.v0 ** 2} vs ${v2} ${tag}`);
    }
    // sin rozamiento y sin tope: sube a la misma altura en la otra rampa
    if (c.mu === 0 && Math.sin(c.thB * RAD) * E.PISTA.LB - (E.L_CARRO / 2) * Math.sin(c.thB * RAD) > c.h + 1e-6) {
      const yMax = Math.max(...sol.piezas.filter(q => q.seg.nombre === 'subida').map(q => sol.estado(q.t1).y));
      ok(cerca(yMax, c.h, 1e-9), `altura en la subida ${yMax} vs ${c.h} ${tag}`);
    }
  } else {
    const p = sol.piezas.find(q => Math.abs(q.s0 - geo.sC) < 1e-12 && q.sigma > 0);
    const v2 = (c.k * c.dx * c.dx - 2 * c.mu * c.m * G * c.dx) / c.m;
    if (p) ok(cerca(p.v0 * p.v0, v2, 1e-9), `rapidez al salir del resorte ${p.v0 ** 2} vs ${v2} ${tag}`);
    else ok(v2 <= 1e-9, `no sale del resorte y debería v²=${v2} ${tag}`);
  }
}

// ---------- Tiro vertical ----------
for (let n = 0; n < 600; n++) {
  const c = { montaje: 'vertical', m: azar(0.05, 0.5, 0.05), u: azar(2, 6, 0.5), aire: Math.random() < 0.5 };
  const sol = E.simular(c), tag = JSON.stringify(c);
  if (!c.aire) {
    ok(cerca(sol.hMax, c.u * c.u / (2 * G), 1e-12), 'hMax ' + tag);
    ok(cerca(sol.tFin, 2 * c.u / G, 1e-12), 'tFin ' + tag);
  } else {
    ok(sol.hMax < c.u * c.u / (2 * G), 'con aire sube menos ' + tag);
    ok(sol.tFin - sol.tCumbre > sol.tCumbre, 'con aire tarda más en bajar ' + tag);
    const ef = sol.estado(sol.tFin);
    ok(Math.abs(ef.y) < 1e-9, 'llega a y = 0 ' + tag);
    ok(Math.abs(ef.v) < c.u, 'vuelve con menos rapidez ' + tag);
    ok(Math.abs(sol.estado(sol.tCumbre).v) < 1e-9, 'v = 0 en la cumbre ' + tag);
  }
  let term = 0;
  for (let i = 0; i <= 400; i++) {
    const t = sol.tFin * i / 400, e = sol.estado(t);
    ok(Math.abs(e.total - sol.E0) <= 1e-8 * sol.E0, `total vertical ${e.total} ${sol.E0} ${tag}`);
    ok(Math.abs(sumaW(e.W) - (e.Ek - sol.E0)) <= 1e-8 * sol.E0, 'ΣW vertical ' + tag);
    ok(e.Eterm >= term - 1e-12, 'térmica baja (aire) ' + tag); term = e.Eterm;
    if (i > 0 && i < 400) {
      const h = 1e-5, a = (sol.estado(t + h).v - sol.estado(t - h).v) / (2 * h);
      ok(Math.abs(c.m * a - (-c.m * G + e.Fd)) <= 1e-5 * c.m * G, 'segunda ley vertical ' + tag);
    }
  }
}

// ---------- Motor ----------
function simpson(f, a, b, n) { const h = (b - a) / n; let s = f(a) + f(b); for (let i = 1; i < n; i++) s += (i % 2 ? 4 : 2) * f(a + i * h); return s * h / 3; }
for (let n = 0; n < 2000; n++) {
  const c = { montaje: 'motor', m: azar(0.25, 1, 0.25), th: azar(5, 30, 1), mu: azar(0, 0.2, 0.01), v: azar(0.1, 0.5, 0.05), eta: azar(0.4, 0.9, 0.05) };
  const sol = E.simular(c), f = sol.fases, tag = JSON.stringify(c);
  ok(f.F.every(x => x > 0), 'la cuerda empuja ' + tag);
  ok(f.d2 > 0, 'sin tramo a rapidez constante ' + tag);
  const e0 = sol.estado(0), eF = sol.estado(sol.tFin);
  ok(Math.abs(eF.s - E.MOTOR.s1) < 1e-12 && eF.v === 0, 'no llega a la marca ' + tag);
  for (let i = 0; i <= 300; i++) {
    const t = sol.tFin * i / 300, e = sol.estado(t);
    ok(Math.abs(e.total - (sol.E0 + e.Eelec)) <= 1e-9, `total motor ${tag}`);
    ok(Math.abs(sumaW(e.W) - (e.Ek - e0.Ek)) <= 1e-9, `ΣW motor t=${t} ${tag}`);
    ok(Math.abs(e.P - e.FT * e.v) < 1e-12, 'P = Fv ' + tag);
    ok(e.Pe === 0 || cerca(e.Pe, e.P / c.eta, 1e-12), 'Pe ' + tag);
    ok(cerca(e.Eelec, e.W.cuerda / c.eta, 1e-12), 'Eelec ' + tag);
    if (t > 0 && t < f.T3 && [f.T1, f.T2].every(T => Math.abs(t - T) > 1e-4)) {
      const h = 1e-6, a = (sol.estado(t + h).v - sol.estado(t - h).v) / (2 * h);
      const Fnet = e.FT - c.m * G * Math.sin(c.th * RAD) - c.mu * c.m * G * Math.cos(c.th * RAD);
      ok(Math.abs(c.m * a - Fnet) <= 1e-5, 'segunda ley motor ' + tag);
    }
  }
  // ∫P dt = trabajo de la cuerda = área bajo F–s; ∫Pe dt = eléctrica
  const P = (t) => sol.estado(t).P, Pe = (t) => sol.estado(t).Pe;
  // los extremos se corren 1e-12 hacia dentro: F salta en el cambio de fase
  const tramos = (fn) => simpson(fn, 1e-12, f.T1 - 1e-12, 200) + simpson(fn, f.T1 + 1e-12, f.T2 - 1e-12, 200) + simpson(fn, f.T2 + 1e-12, f.T3 - 1e-12, 200);
  const intP = tramos(P);
  const area = f.F[0] * f.d1 + f.F[1] * f.d2 + f.F[2] * f.d3;
  ok(cerca(intP, eF.W.cuerda, 1e-9), `∫P dt ${intP} vs W ${eF.W.cuerda} ${tag}`);
  ok(cerca(area, eF.W.cuerda, 1e-12), 'área F–s ' + tag);
  const intPe = tramos(Pe);
  ok(cerca(intPe, eF.Eelec, 1e-8), `∫Pe dt ${intPe} vs ${eF.Eelec} ${tag}`);
  // al final: Ek = 0, todo el trabajo de la cuerda = ΔEp + térmica del rozamiento
  ok(cerca(eF.W.cuerda, (eF.Ep - e0.Ep) + eF.Eroz, 1e-12), 'balance final motor ' + tag);
  const ren = (eF.Ep - e0.Ep) / eF.Eelec;
  ok(ren > 0 && ren <= c.eta + 1e-12, 'rendimiento total ≤ η del motor ' + tag);
  // continuidad en los cambios de fase
  for (const T of [f.T1, f.T2, f.T3]) {
    const a = sol.estado(T - 1e-12), b = sol.estado(T + 1e-12);
    ok(Math.abs(a.s - b.s) < 1e-9 && Math.abs(a.v - b.v) < 1e-9, 'continuidad motor ' + tag);
  }
}

console.log(`${comprobaciones} comprobaciones, ${fallos} fallos`);
process.exit(fallos ? 1 : 0);
