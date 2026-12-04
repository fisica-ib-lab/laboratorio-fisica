// Verificación de «Choques e impulso» (A.2): node pruebas/verificar-choques.js
// Para miles de choques al azar con los valores de los deslizadores se comprueba que:
//   · sin rozamiento, la cantidad de movimiento total es la misma en todo instante (antes, durante y después);
//   · la fuerza sobre cada carrito es m·dv/dt (segunda ley) y las dos son iguales y opuestas (tercera ley);
//   · el área bajo la F–t de cada carrito es su Δp;
//   · las velocidades finales, la duración del contacto y la fuerza máxima coinciden con las fórmulas;
//   · Ek total: igual en el elástico, Ek relativa final = e² × inicial en el inelástico, pérdida máxima si quedan unidos,
//     aumento = E en la explosión; posiciones y velocidades continuas; los parachoques nunca se comprimen más de lo que miden;
//   · el integrador paso a paso coincide con la solución exacta cuando no hay rozamiento;
//   · con rozamiento, Δp total = impulso del rozamiento (y casi no cambia durante el contacto).

const C = require('../comun/choques.js');
let fallos = 0, comprobaciones = 0;
function ok(cond, msg) { comprobaciones++; if (!cond) { fallos++; if (fallos <= 40) console.log('FALLO:', msg); } }
const cerca = (a, b, tol) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(a), Math.abs(b));
const azar = (a, b, p) => Math.round((a + Math.random() * (b - a)) / p) * p;
const TIPOS = ['elastico', 'inelastico', 'unidos', 'explosion'];
const RIG = ['blando', 'medio', 'rigido'];

function sorteo(montaje) {
  const o = {
    montaje, tipo: TIPOS[Math.floor(Math.random() * 4)], rigidez: RIG[Math.floor(Math.random() * 3)],
    mA: azar(0.25, 2, 0.25), mB: azar(0.25, 2, 0.25), uA: azar(-1, 1, 0.05), uB: azar(-1, 1, 0.05),
    e: azar(0.1, 0.9, 0.1), E: azar(0.05, 0.5, 0.05)
  };
  if (montaje === 'tope') { o.tipo = Math.random() < 0.5 ? 'elastico' : 'inelastico'; o.uA = azar(0.05, 1, 0.05); }
  return o;
}
function simpson(f, a, b, n) {
  const h = (b - a) / n; let s = f(a) + f(b);
  for (let i = 1; i < n; i++) s += f(a + i * h) * (i % 2 ? 4 : 2);
  return s * h / 3;
}

// ---------- 1. Solución exacta, dos carritos ----------
let conChoque = 0;
for (let n = 0; n < 10000; n++) {
  const o = sorteo('dos'), s = C.simular(o), c = s.cfg, th = C.teorico(o);
  const nom = JSON.stringify(o);
  ok(isFinite(s.tFin) && s.tFin > 0, `${nom}: tFin`);
  const P0 = c.mA * c.uA + c.mB * c.uB, M = c.mA + c.mB, mu = c.mA * c.mB / M;
  // p total constante en todo instante
  for (let k = 0; k <= 50; k++) {
    const t = s.tFin * k / 50, e = s.estado(t);
    ok(cerca(e.p, P0, 1e-9), `${nom}: p(${t}) = ${e.p} ≠ ${P0}`);
    ok(e.d <= 2 * C.B_PAR + 1e-12, `${nom}: los parachoques se comprimen ${e.d} m (más de ${2 * C.B_PAR})`);
    ok(e.xB - e.xA >= C.L_CARRO - 1e-9, `${nom}: los carritos se atraviesan`);
    ok(e.xA >= C.X_MIN - 0.02 && e.xB <= C.X_MAX + 0.02, `${nom}: fuera del riel`);
  }
  if (s.t1 === null) {
    // sin choque: o se alejan o un carrito llega al extremo antes
    const v = s.estado(s.tFin);
    ok(cerca(v.vA, c.uA, 1e-12) && cerca(v.vB, c.uB, 1e-12), `${nom}: sin choque y cambian las velocidades`);
    continue;
  }
  conChoque++;
  const t1 = s.t1, t2 = s.t2, dur = t2 - t1;
  ok(cerca(dur, th.duracion, 1e-9), `${nom}: duración ${dur} ≠ ${th.duracion}`);
  ok(cerca(s.Fmax, th.Fmax, 1e-9), `${nom}: Fmáx ${s.Fmax} ≠ ${th.Fmax}`);
  if (c.tipo !== 'explosion') ok(cerca(th.duracion, Math.PI / 2 * Math.sqrt(mu / c.k) * (1 + c.e), 1e-12) && cerca(th.Fmax, (c.uA - c.uB) * Math.sqrt(mu * c.k), 1e-12), `${nom}: fórmulas`);
  // segunda ley con derivada numérica y tercera ley en el contacto
  for (let k = 1; k < 20; k++) {
    const t = t1 + dur * k / 20, h = dur * 1e-5;
    const e = s.estado(t), ea = s.estado(t - h), eb = s.estado(t + h);
    const aA = (eb.vA - ea.vA) / (2 * h), aB = (eb.vB - ea.vB) / (2 * h);
    ok(cerca(c.mB * aB, e.F, 1e-5), `${nom}: mB aB = ${c.mB * aB} ≠ F = ${e.F}`);
    ok(cerca(c.mA * aA, -e.F, 1e-5), `${nom}: mA aA = ${c.mA * aA} ≠ −F = ${-e.F}`);
    ok(e.F >= -1e-12, `${nom}: fuerza de contacto negativa (los parachoques no tiran)`);
    const vA = (eb.xA - ea.xA) / (2 * h);
    ok(cerca(vA, e.vA, 1e-5), `${nom}: v no es la derivada de x`);
  }
  // continuidad en el comienzo y el final del contacto
  for (const tb of [t1, t2]) {
    const a = s.estado(tb - 1e-9), b = s.estado(tb + 1e-9);
    ok(Math.abs(a.xA - b.xA) < 1e-6 && Math.abs(a.xB - b.xB) < 1e-6, `${nom}: x discontinua en ${tb}`);
    if (c.tipo !== 'explosion') ok(Math.abs(a.vA - b.vA) < 1e-4 && Math.abs(a.vB - b.vB) < 1e-4, `${nom}: v discontinua en ${tb}`);
  }
  // área bajo F–t = Δp de cada carrito
  const area = simpson(t => s.estado(t).F, t1 + 1e-12, t2 - 1e-12, 2000);
  const fin = s.estado(t2 + 1e-9), ini = s.estado(Math.max(0, t1 - 1e-9));
  ok(cerca(area, c.mB * (fin.vB - ini.vB), 1e-6), `${nom}: área F–t ${area} ≠ ΔpB ${c.mB * (fin.vB - ini.vB)}`);
  ok(cerca(-area, c.mA * (fin.vA - ini.vA), 1e-6), `${nom}: −área ≠ ΔpA`);
  ok(cerca(fin.vA, th.vA, 1e-9) && cerca(fin.vB, th.vB, 1e-9), `${nom}: velocidades finales (${fin.vA}, ${fin.vB}) ≠ (${th.vA}, ${th.vB})`);
  if (th.J !== undefined) ok(cerca(area, th.J, 1e-6), `${nom}: impulso ≠ μ(1+e)Δu`);
  // energía
  const Ek0 = ini.Ek, Ek1 = fin.Ek, vcm = P0 / M, EkCM = 0.5 * M * vcm * vcm;
  if (c.tipo === 'elastico') ok(cerca(Ek1, Ek0, 1e-9), `${nom}: el elástico pierde Ek`);
  if (c.tipo === 'inelastico') ok(cerca(Ek1 - EkCM, c.e * c.e * (Ek0 - EkCM), 1e-9) && Ek1 < Ek0, `${nom}: Ek relativa ≠ e² × inicial`);
  if (c.tipo === 'unidos') { ok(cerca(Ek1, EkCM, 1e-9), `${nom}: unidos no pierde lo máximo`); ok(cerca(fin.vA, fin.vB, 1e-9), `${nom}: unidos con velocidades distintas`); }
  if (c.tipo === 'explosion') { ok(cerca(Ek1 - Ek0, c.E, 1e-9), `${nom}: la explosión no libera E`); ok(Math.abs(fin.p) < 1e-12, `${nom}: explosión con p ≠ 0`); }
  // durante el contacto, Ek total + energía del parachoques no supera la inicial (salvo explosión)
  if (c.tipo !== 'explosion') for (let k = 0; k <= 20; k++) { const e = s.estado(t1 + dur * k / 20); ok(e.Ek <= Ek0 + 1e-9, `${nom}: Ek sube durante el contacto`); }
}
ok(conChoque > 3000, `pocos choques en el sorteo (${conChoque})`);

// ---------- 2. Tope ----------
for (let n = 0; n < 3000; n++) {
  const o = sorteo('tope'), s = C.simular(o), c = s.cfg, th = C.teorico(o), nom = JSON.stringify(o);
  ok(s.t1 !== null, `${nom}: no llega al tope`);
  if (s.t1 === null) continue;
  const fin = s.estado(s.t2 + 1e-9);
  ok(cerca(fin.vA, -c.e * c.uA, 1e-9), `${nom}: v tras el rebote ${fin.vA} ≠ −e u`);
  const area = simpson(t => s.estado(t).F, s.t1 + 1e-12, s.t2 - 1e-12, 2000);
  ok(cerca(-area, c.mA * (fin.vA - c.uA), 1e-6) && cerca(-area, th.dp, 1e-6), `${nom}: Δp ≠ área (rebote) ${area} ${th.dp}`);
  ok(cerca(c.mA * (1 + c.e) * c.uA, area, 1e-6), `${nom}: |Δp| ≠ m(1+e)u`);
  ok(cerca(s.duracion, th.duracion, 1e-9) && cerca(s.Fmax, th.Fmax, 1e-9), `${nom}: duración o Fmáx del rebote`);
  ok(s.dmax <= 2 * C.B_PAR, `${nom}: compresión excesiva en el tope`);
}

// ---------- 3. Integrador sin rozamiento = exacta ----------
for (let n = 0; n < 150; n++) {
  const o = sorteo(Math.random() < 0.8 ? 'dos' : 'tope'), c = C.config(o), ex = C.exacta(c), nu = C.integrar(c, false), nom = JSON.stringify(o);
  const tf = Math.min(nu.tFin, C.simular(o).tFin) - 0.01;
  for (let k = 0; k <= 40; k++) {
    const t = tf * k / 40, a = ex.estado(t), b = nu.estado(t);
    ok(Math.abs(a.xA - b.xA) < 2e-4 && Math.abs(a.vA - b.vA) < 3e-3, `${nom}: integrador A en t=${t.toFixed(4)}: ${b.xA}, ${b.vA} vs ${a.xA}, ${a.vA}`);
    if (c.montaje !== 'tope') ok(Math.abs(a.xB - b.xB) < 2e-4 && Math.abs(a.vB - b.vB) < 3e-3, `${nom}: integrador B en t=${t.toFixed(4)}`);
  }
  if (ex.t1 !== null && ex.t2 < tf) ok(Math.abs(nu.Fmax - ex.Fmax) <= 0.01 * ex.Fmax + 1e-6, `${nom}: Fmáx integrador ${nu.Fmax} vs ${ex.Fmax}`);
}

// ---------- 4. Con rozamiento ----------
for (let n = 0; n < 150; n++) {
  const o = Object.assign(sorteo(Math.random() < 0.8 ? 'dos' : 'tope'), { rozamiento: true }), s = C.simular(o), c = s.cfg, nom = JSON.stringify(o);
  const P0 = c.mA * c.uA + (c.montaje === 'tope' ? 0 : c.mB * c.uB);
  for (let k = 0; k <= 30; k++) {
    const t = s.tFin * k / 30, e = s.estado(t);
    if (c.montaje !== 'tope') ok(Math.abs(e.p - (P0 + e.JfA + e.JfB)) < 2e-3, `${nom}: Δp total ≠ impulso del rozamiento en t=${t.toFixed(3)} (${e.p} vs ${P0 + e.JfA + e.JfB})`);
    ok(e.d <= 2 * C.B_PAR + 1e-6, `${nom}: compresión excesiva con rozamiento`);
    if (c.montaje !== 'tope') ok(e.xB - e.xA >= C.L_CARRO - 1e-6, `${nom}: se atraviesan con rozamiento`);
  }
  if (s.t1 !== null && s.t2 !== null && c.montaje !== 'tope') {
    const a = s.estado(s.t1), b = s.estado(s.t2), Jc = Math.abs(b.JB - a.JB), dpTot = Math.abs(b.p - a.p);
    const cota = C.MU_ROZ * (c.mA + c.mB) * C.G * (s.t2 - s.t1);
    ok(dpTot <= cota + 2e-4, `${nom}: durante el contacto p total cambia ${dpTot}, más que μ M g Δt = ${cota}`);
    ok(Jc > 0, `${nom}: choque sin impulso`);
  }
}

// ---------- 5. Casos de la ficha ----------
{ // masas iguales, B en reposo, elástico: intercambian velocidades
  const s = C.simular({ tipo: 'elastico', mA: 0.5, mB: 0.5, uA: 0.6, uB: 0 }), f = s.estado(s.t2 + 1e-9);
  ok(Math.abs(f.vA) < 1e-12 && cerca(f.vB, 0.6, 1e-12), 'masas iguales: no intercambian velocidades');
}
{ // unidos: 1,0 kg a 0,60 contra 0,50 kg en reposo → 0,40 m s⁻¹
  const s = C.simular({ tipo: 'unidos', mA: 1, mB: 0.5, uA: 0.6, uB: 0 }), f = s.estado(s.tFin);
  ok(cerca(f.vA, 0.4, 1e-12) && cerca(f.vB, 0.4, 1e-12), 'unidos: velocidad común ≠ 0,40');
}
{ // explosión 2,0 kg y 1,0 kg (el ejemplo de la ficha usa 2,0 y 3,0 kg; aquí: masas del riel), E = 0,3 J
  const s = C.simular({ tipo: 'explosion', mA: 2, mB: 1, E: 0.3 }), f = s.estado(s.tFin);
  ok(cerca(f.EkB / f.EkA, 2, 1e-9), 'explosión: cociente de Ek ≠ mA/mB');
  ok(cerca(f.vA / f.vB, -0.5, 1e-9), 'explosión: cociente de velocidades');
}


// ---------- 6. Arena que cae en el carrito (masa variable) ----------
for (let n = 0; n < 2000; n++) {
  const o = { montaje: 'arena', mA: azar(0.25, 2, 0.25), uA: azar(0.1, 1, 0.05), R: azar(0.1, 0.5, 0.05), mantener: Math.random() < 0.5 }, s = C.simular(o), nom = JSON.stringify(o);
  const p0 = o.mA * o.uA;
  for (let k = 0; k <= 40; k++) {
    const t = s.tFin * k / 40, e = s.estado(t);
    ok(e.xA <= C.X_MAX + 1e-9, `${nom}: sale del riel`);
    ok(e.arena >= -1e-12 && e.arena <= C.ARENA.mMax + 1e-9, `${nom}: arena fuera de rango`);
    if (!o.mantener) ok(cerca(e.p, p0, 1e-12), `${nom}: sin fuerza horizontal la p de carrito + arena cambia (${e.p} ≠ ${p0})`);
    else {
      ok(cerca(e.vA, o.uA, 1e-12), `${nom}: con la mano, v no es constante`);
      // F = dp/dt (derivada numérica) mientras cae arena
      if (t > C.ARENA.t0 + 1e-3 && t < s.tLleno - 1e-3) {
        const h = 1e-5, dp = (s.estado(t + h).p - s.estado(t - h).p) / (2 * h);
        ok(cerca(dp, e.F, 1e-6) && cerca(e.F, o.R * o.uA, 1e-12), `${nom}: F ≠ dp/dt = Ru`);
      }
    }
    // v = dx/dt
    if (t > 1e-3 && t < s.tFin - 1e-3) { const h = 1e-6, vx = (s.estado(t + h).xA - s.estado(t - h).xA) / (2 * h); ok(cerca(vx, e.vA, 1e-5), `${nom}: v ≠ dx/dt`); }
  }
  const t = C.ARENA.t0 + 1, e = s.estado(t);
  if (t < s.tLleno && t < s.tFin && !o.mantener) ok(cerca(e.vA, o.mA * o.uA / (o.mA + o.R), 1e-12), `${nom}: v tras 1 s de arena`);
}

// ---------- 7. NS · Mesa de aire en 2D ----------
let con2D = 0;
for (let n = 0; n < 5000; n++) {
  const o = { montaje: 'mesa', mA: azar(0.25, 2, 0.25), mB: azar(0.25, 2, 0.25), uA: azar(0.1, 1, 0.05), b: azar(-0.095, 0.095, 0.005), e: Math.random() < 0.5 ? 1 : azar(0.1, 0.9, 0.1) };
  const s = C.simular(o), nom = JSON.stringify(o);
  const a = s.estado(0);
  for (let k = 0; k <= 30; k++) {
    const e = s.estado(s.tFin * k / 30);
    ok(cerca(e.P[0], a.P[0], 1e-12) && Math.abs(e.P[1] - a.P[1]) < 1e-12, `${nom}: p no se conserva por componentes`);
    const dx = e.x2[0] - e.x1[0], dy = e.x2[1] - e.x1[1];
    ok(Math.hypot(dx, dy) >= 2 * C.MESA.r - 1e-9, `${nom}: los discos se atraviesan`);
  }
  if (s.t1 === null) continue;
  con2D++;
  const f = s.estado(s.tFin), nrm = s.n;
  // componente tangencial sin cambios; normal con restitución e; disco 2 sale según n
  const t1 = [-nrm[1], nrm[0]], dot = (u, v) => u[0] * v[0] + u[1] * v[1];
  ok(Math.abs(dot(f.v1, t1) - dot([o.uA, 0], t1)) < 1e-12, `${nom}: cambia la componente tangencial de 1`);
  ok(Math.abs(dot(f.v2, t1)) < 1e-12, `${nom}: el disco 2 no sale por la línea de los centros`);
  ok(cerca(dot(f.v2, nrm) - dot(f.v1, nrm), o.e * dot([o.uA, 0], nrm), 1e-12), `${nom}: restitución normal ≠ e`);
  if (o.e === 1) ok(cerca(f.Ek, a.Ek, 1e-12), `${nom}: elástico en 2D pierde Ek`); else ok(f.Ek < a.Ek, `${nom}: inelástico gana Ek`);
  if (o.e === 1 && o.mA === o.mB && Math.abs(o.b) > 1e-6) ok(Math.abs(dot(f.v1, f.v2)) < 1e-12, `${nom}: masas iguales y elástico no salen a 90°`);
  if (o.e < 1 && o.mA === o.mB && Math.abs(o.b) > 1e-6 && dot(f.v1, f.v1) > 1e-12) ok(dot(f.v1, f.v2) > 0, `${nom}: inelástico con masas iguales debería formar menos de 90°`);
}
ok(con2D > 2000, `pocos choques en 2D (${con2D})`);

console.log(`${comprobaciones} comprobaciones, ${fallos} fallos (${conChoque} choques de dos carritos)`);
process.exit(fallos ? 1 : 0);
