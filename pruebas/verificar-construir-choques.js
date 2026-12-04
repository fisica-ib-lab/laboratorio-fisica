// Verificación de Construir en «Choques, impulso y cantidad de movimiento» (A.2): node pruebas/verificar-construir-choques.js
// · Reto 1: la solución sale de la simulación y cumple p, la energía del tipo de choque y no atravesarse; la solución redondeada
//   a la cuadrícula de las flechas (0,01 m s⁻¹) se acepta; en toda la cuadrícula, lo aceptado está a ≤ 0,03 m s⁻¹ de la solución
//   (no hay otra respuesta que pase); los errores típicos no pasan y se detienen en el paso esperado.
// · Retos 2 y 3: el triángulo correcto, llevado a la cuadrícula de arrastre, se acepta; signo, duración, área y pico mal no pasan.
// · Reto 4: el vector correcto (cuadrícula de 0,005) se acepta; dirección o módulo mal no pasan; la suma se conserva.

global.Choques = require('../comun/choques.js');
const C = global.Choques;
const D = require('../sims/A.2-choques/construir-datos.js');
let fallos = 0, comprobaciones = 0;
function ok(cond, msg) { comprobaciones++; if (!cond) { fallos++; if (fallos <= 40) console.log('FALLO:', msg); } }
const r2 = (x, p) => Math.round(x / p) * p;

// ---------- Reto 1 ----------
for (const it of D.R1) {
  const s = D.solucion1(it), nom = it.nombre;
  const P = it.mA * it.uA + it.mB * it.uB, P1 = it.mA * s.vA + it.mB * s.vB;
  ok(Math.abs(P1 - P) < 1e-9, `${nom}: la solución no conserva p`);
  const Ek0 = 0.5 * it.mA * it.uA ** 2 + 0.5 * it.mB * it.uB ** 2, Ek1 = 0.5 * it.mA * s.vA ** 2 + 0.5 * it.mB * s.vB ** 2;
  if (it.tipo === 'elastico') ok(Math.abs(Ek1 - Ek0) < 1e-9, `${nom}: elástico sin conservar Ek`);
  if (it.tipo === 'unidos') ok(Math.abs(s.vA - s.vB) < 1e-9, `${nom}: unidos con velocidades distintas`);
  if (it.tipo === 'inelastico') ok(Math.abs((s.vB - s.vA) - it.rebote / 100 * (it.uA - it.uB)) < 1e-9, `${nom}: restitución`);
  if (it.tipo === 'explosion') ok(Math.abs(Ek1 - it.E) < 1e-9, `${nom}: la explosión no libera E`);
  ok(s.vA <= s.vB + 1e-9, `${nom}: la solución atraviesa`);
  ok(Math.abs(s.vA) <= 1.5 && Math.abs(s.vB) <= 1.5, `${nom}: fuera del rango de las flechas`);
  ok(D.corregir1(it, s.vA, s.vB).bien, `${nom}: la solución exacta no pasa`);
  ok(D.corregir1(it, r2(s.vA, 0.01), r2(s.vB, 0.01)).bien, `${nom}: la solución redondeada a 0,01 no pasa`);
  ok(D.resolucion1(it).includes('<b>'), `${nom}: resolución sin resultado`);
  // en toda la cuadrícula, lo que pasa está cerca de la solución
  let aceptados = 0;
  for (let i = -150; i <= 150; i++) for (let j = -150; j <= 150; j++) {
    const a = i / 100, b = j / 100;
    if (D.corregir1(it, a, b).bien) { aceptados++; ok(Math.abs(a - s.vA) <= 0.03 + 1e-9 && Math.abs(b - s.vB) <= 0.03 + 1e-9, `${nom}: se acepta (${a}, ${b}) lejos de la solución (${s.vA}, ${s.vB})`); }
  }
  ok(aceptados >= 1, `${nom}: ningún punto de la cuadrícula pasa`);
  // errores típicos
  const sin = D.corregir1(it, it.uA, it.uB);
  ok(!sin.bien, `${nom}: «nada cambia» se acepta`);
  if (it.tipo !== 'explosion' && !(it.tipo === 'unidos' && it.mA === it.mB)) ok(!D.corregir1(it, (it.uA + it.uB) / 2, (it.uA + it.uB) / 2).bien, `${nom}: la media de velocidades se acepta`);
  if (it.tipo === 'elastico' && it.uB === 0 && it.mA !== it.mB) { const e = D.corregir1(it, 0, it.mA * it.uA / it.mB); ok(e.paso === 'Ek', `${nom}: «A se para y B se lleva su p» debería fallar en la energía (${e.paso})`); }
  if (it.tipo === 'explosion') { const e = D.corregir1(it, -s.vA, -s.vB); ok(!e.bien, `${nom}: explosión con sentidos invertidos se acepta`); }
}
ok(D.corregir1(D.R1[1], 0, 0.6).bien, 'masas iguales: intercambio no aceptado');

// ---------- Reto 2 ----------
for (const it of D.R2) {
  const g = D.rejilla2(it), F = D.Fpico2(it), nom = it.nombre;
  ok(Math.abs(0.5 * it.dt * F - D.dp2(it)) < 1e-9, `${nom}: Fpico no da el área`);
  ok(it.dt < g.tMax && Math.abs(F) < g.Fmax, `${nom}: la solución no cabe en los ejes`);
  ok(D.corregir2(it, r2(it.dt, g.pasoT), r2(F, g.pasoF)).bien, `${nom}: la solución en la cuadrícula no pasa (${r2(it.dt, g.pasoT)}, ${r2(F, g.pasoF)})`);
  ok(Math.abs(r2(it.dt, g.pasoT) - it.dt) < 1e-12, `${nom}: Δt no cae en la cuadrícula`);
  ok(D.corregir2(it, it.dt, -F).paso === 'signo', `${nom}: signo invertido no detectado`);
  ok(D.corregir2(it, it.dt, F / 2).paso === 'area', `${nom}: pico a la mitad (área = F·Δt/2 confundida) no detectado`);
  ok(D.corregir2(it, it.dt, 2 * F).paso === 'area', `${nom}: pico doble no detectado`);
  ok(D.corregir2(it, it.dt * 2, F / 2).paso === 'dt', `${nom}: duración mal no detectada`);
  ok(D.resolucion2(it).includes('<b>'), `${nom}: resolución sin resultado`);
  // con el mismo impulso y una duración física: comparación rígido / blando
}
ok(Math.abs(D.Fpico2(D.R2[4])) > Math.abs(D.Fpico2(D.R2[5])) && Math.abs(D.dp2(D.R2[4]) - D.dp2(D.R2[5])) < 1e-12, 'rígido/blando: mismo Δp y pico mayor en el rígido');
// el rebote del tope coincide con la simulación (Δp)
{ const it = D.R2[0], s = C.simular({ montaje: 'tope', tipo: 'elastico', mA: it.m, uA: it.u }), f = s.estado(s.t2 + 1e-9);
  ok(Math.abs(it.m * (f.vA - it.u) - D.dp2(it)) < 1e-9, 'reto 2: Δp del rebote ≠ simulación'); }

// ---------- Reto 3 ----------
for (const it of D.R3) {
  if (it.tipo !== 'dibujo') { ok(it.opciones.filter(o => o[1]).length === 1 && it.opciones.every(o => o[1] || o[2]), `${it.nombre}: opciones mal formadas`); continue; }
  const g = D.rejilla3(it), nom = it.nombre, a = { t0: it.t0, tp: it.tp, te: it.te, Fp: -it.Fp };
  for (const k of ['t0', 'tp', 'te']) ok(Math.abs(r2(it[k], g.pasoT) - it[k]) < 1e-12, `${nom}: ${k} no cae en la cuadrícula`);
  ok(Math.abs(it.Fp) < g.Fmax && it.te < g.tMax, `${nom}: no cabe en los ejes`);
  ok(D.corregir3(it, { t0: r2(a.t0, g.pasoT), tp: r2(a.tp, g.pasoT), te: r2(a.te, g.pasoT), Fp: r2(a.Fp, g.pasoF) }).bien, `${nom}: la solución en la cuadrícula no pasa`);
  ok(D.corregir3(it, Object.assign({}, a, { Fp: it.Fp })).paso === 'signo', `${nom}: mismo sentido no detectado`);
  ok(D.corregir3(it, Object.assign({}, a, { Fp: -it.Fp / 4 })).paso === 'modulo', `${nom}: módulo distinto (masa) no detectado`);
  ok(D.corregir3(it, Object.assign({}, a, { te: it.te + 0.3 * (it.te - it.t0) })).paso === 'tiempo', `${nom}: duración distinta no detectada`);
  ok(D.corregir3(it, Object.assign({}, a, { tp: it.tp + 0.2 * (it.te - it.tp) })).paso === 'pico', `${nom}: pico desplazado no detectado`);
}

// ---------- Reto 4 ----------
for (const it of D.R4) {
  const c = D.correcto4(it), d = D.datos4(it), nom = it.nombre;
  const sx = d.dados.reduce((a, q) => a + q[0], 0) + c[0], sy = d.dados.reduce((a, q) => a + q[1], 0) + c[1];
  ok(Math.abs(sx - d.objetivo[0]) < 1e-12 && Math.abs(sy - d.objetivo[1]) < 1e-12, `${nom}: la suma no cierra`);
  if (!it.explosion) {
    const s = C.simular(Object.assign({ montaje: 'mesa' }, it.cfg)), f = s.estado(s.tFin);
    ok(s.t1 !== null && Math.abs(f.P2[0] - c[0]) < 1e-12 && Math.abs(f.P2[1] - c[1]) < 1e-12, `${nom}: pB′ ≠ simulación`);
  }
  ok(D.corregir4(it, [r2(c[0], D.PASO4), r2(c[1], D.PASO4)]).bien, `${nom}: la solución en la cuadrícula no pasa`);
  ok(D.corregir4(it, [-c[0], -c[1]]).paso === 'direccion', `${nom}: sentido opuesto no detectado`);
  ok(D.corregir4(it, [c[0] * 0.8, c[1] * 0.8]).paso === 'modulo', `${nom}: módulo corto no detectado`);
  const rot = 6 * Math.PI / 180, q = [c[0] * Math.cos(rot) - c[1] * Math.sin(rot), c[0] * Math.sin(rot) + c[1] * Math.cos(rot)];
  ok(D.corregir4(it, q).paso === 'direccion', `${nom}: 6° de error no detectado`);
  ok(Math.hypot(...c) > 0.05, `${nom}: vector demasiado corto para dibujarlo`);
}

console.log(`${comprobaciones} comprobaciones, ${fallos} fallos`);
process.exit(fallos ? 1 : 0);
