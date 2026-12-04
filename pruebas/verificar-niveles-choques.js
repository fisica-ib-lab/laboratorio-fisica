// Verificación de los niveles de «Choques, impulso y cantidad de movimiento» (A.2): node pruebas/verificar-niveles-choques.js
// Comprueba que cada situación hace lo que dicen las preguntas y que cada respuesta numérica coincide con lo que mide
// la propia simulación (no solo con la fórmula de niveles.js), también con otros valores de los deslizadores.

global.Choques = require('../comun/choques.js');
const C = global.Choques;
const { SIT, NIVELES, e_ } = require('../sims/A.2-choques/niveles.js');
let fallos = 0, comprobaciones = 0;
function ok(cond, msg) { comprobaciones++; if (!cond) { fallos++; if (fallos <= 40) console.log('FALLO:', msg); } }
const cerca = (a, b, tol) => Math.abs(a - b) <= tol * Math.max(1e-9, Math.abs(b)) || Math.abs(a - b) < 1e-9;
const azar = (a, b, p) => Math.round((a + Math.random() * (b - a)) / p) * p;

// Igual que cfgFisica() de sim.js
const fisica = (montaje, p, roz) => ({ montaje, tipo: p.tipo, mA: p.mA, mB: p.mB, uA: p.uA, uB: p.uB, e: p.tipo === 'elastico' ? 1 : p.rebote / 100,
  rigidez: p.rigidez, E: p.E, rozamiento: !!roz && (montaje === 'dos' || montaje === 'tope'), R: p.R, mantener: p.mantener === 'mano', b: p.b / 100 });
const simSit = (id, cambios) => { const s = SIT[id], p = Object.assign({}, s.par, cambios || {}); return { p, sol: C.simular(fisica(s.montaje, p, s.roz)) }; };
const despues = (sol) => sol.estado(sol.montaje === 'arena' ? sol.tFin : Math.min(sol.tFin, (sol.t2 === null ? sol.t1 : sol.t2) + 1e-6));
const fin = (sol) => sol.estado(sol.t2 + 1e-9);

// ---------- Estructura ----------
let nPreg = 0;
for (const [i, niv] of NIVELES.entries()) for (const [j, q] of niv.preguntas.entries()) {
  nPreg++;
  const id = `nivel ${i + 1} pregunta ${j + 1}`;
  ok(SIT[q.sit], `${id}: situación «${q.sit}» inexistente`);
  ok(q.texto && q.texto.length > 20, `${id}: falta el texto`);
  if (q.tipo === 'opcion') {
    ok(q.opciones.filter(o => o[1]).length === 1, `${id}: debe haber exactamente una opción correcta`);
    ok(q.opciones.every(o => o[1] || (o[2] && o[2].length > 10)), `${id}: falta el comentario de una opción incorrecta`);
    ok(!!q.explicacion, `${id}: falta la explicación`);
    ok(!q.oculta, `${id}: una pregunta de opción no oculta datos (usa «predecir»)`);
  } else {
    ok(typeof q.respuesta === 'function' && typeof q.resolucion === 'function' && q.pista, `${id}: faltan respuesta, resolución o pista`);
    const par = SIT[q.sit].par, v = q.respuesta(par);
    ok(isFinite(v), `${id}: respuesta no finita`);
    ok(q.resolucion(par).includes('<b>'), `${id}: la resolución no destaca el resultado`);
    // un error típico nunca puede coincidir con la respuesta correcta
    for (const er of (q.errores || [])) ok(Math.abs(er.valor(par) - v) > 0.05 * Math.abs(v) + (q.tolAbs || 0), `${id}: el error típico «${er.texto.slice(0, 30)}…» coincide con la respuesta`);
  }
  const { sol } = simSit(q.sit);
  if (q.predecir || (q.oculta && !q.oculta.includes('fuerza'))) ok(sol.t1 !== null && sol.t1 < sol.tFin, `${id}: la situación no tiene choque y oculta o predice el después`);
  ok(sol.t1 !== null || SIT[q.sit].montaje === 'arena', `${id}: la situación «${q.sit}» no tiene choque`);
  if (SIT[q.sit].montaje !== 'mesa' && SIT[q.sit].montaje !== 'arena' && sol.t1 !== null) ok(sol.t2 !== null && sol.t2 < sol.tFin, `${id}: el choque no termina antes del final`);
}
ok(nPreg >= 35, `solo ${nPreg} preguntas`);
const Q = (niv, j) => NIVELES[niv - 1].preguntas[j - 1];

// ---------- Respuestas numéricas = lo que mide la simulación (con los valores de la situación y con otros) ----------
const MEDIDAS = {
  '1-2': (sol) => fin(sol).pA - sol.estado(0).pA,
  '1-6': (sol) => Math.abs(fin(sol).pA - sol.estado(0).pA) / (sol.t2 - sol.t1),
  '2-3': (sol) => Math.abs(fin(sol).pA - sol.estado(0).pA) / (sol.t2 - sol.t1),
  '3-1': (sol) => fin(sol).vA,
  '3-5': (sol) => fin(sol).vA,
  '3-6': (sol) => sol.estado(0).Ek - fin(sol).Ek,
  '4-4': (sol) => fin(sol).Ek,
  '4-5': (sol) => sol.estado(0).Ek - fin(sol).Ek,
  '5-2': (sol) => fin(sol).vA,
  '5-3': (sol) => fin(sol).EkB / fin(sol).EkA,
  '6-5': (sol, p) => sol.estado(C.ARENA.t0 + 0.5 / p.R).vA,
  '6-6': (sol) => sol.estado((C.ARENA.t0 + sol.tFin) / 2).F,
  '7-3': (sol) => sol.estado(sol.tFin).P1[1]
};
const VARIAR = {
  tope: () => ({ mA: azar(0.25, 2, 0.25), uA: azar(0.1, 1, 0.05) }),
  dos: (p) => p.tipo === 'explosion' ? { mA: azar(0.25, 2, 0.25), mB: azar(0.25, 2, 0.25), E: azar(0.05, 0.5, 0.05) } : { mA: azar(0.25, 2, 0.25), mB: azar(0.25, 2, 0.25), uA: azar(0.2, 1, 0.05), uB: azar(-0.5, 0.1, 0.05) },
  arena: () => ({ mA: azar(0.25, 2, 0.25), uA: azar(0.2, 1, 0.05), R: azar(0.1, 0.5, 0.05) }),
  mesa: () => ({ mA: azar(0.25, 2, 0.25), mB: azar(0.25, 2, 0.25), uA: azar(0.2, 1, 0.05), b: azar(-9, 9, 0.5) })
};
for (const [i, niv] of NIVELES.entries()) for (const [j, q] of niv.preguntas.entries()) {
  if (q.tipo !== 'valor') continue;
  const k = `${i + 1}-${j + 1}`, medir = MEDIDAS[k];
  ok(!!medir, `${k}: falta cómo medir la respuesta en la simulación`);
  if (!medir) continue;
  const sit = SIT[q.sit];
  let usados = 0;
  for (let n = 0; n < 300 && usados < 120; n++) {
    const cambios = n === 0 ? {} : VARIAR[sit.montaje](sit.par);
    const { p, sol } = simSit(q.sit, cambios);
    if (sol.t1 === null || sol.t1 >= sol.tFin) continue;
    if (sit.montaje !== 'mesa' && sit.montaje !== 'arena' && (sol.t2 === null || sol.t2 >= sol.tFin)) continue;
    if (k === '6-5' && C.ARENA.t0 + 0.5 / p.R > Math.min(sol.tFin, sol.tLleno)) continue;
    if (k === '6-6' && p.mantener !== 'mano') continue;
    usados++;
    const r = q.respuesta(p), m = medir(sol, p);
    ok(cerca(r, m, 1e-6), `${k} (${q.sit} ${JSON.stringify(cambios)}): respuesta ${r} ≠ medida ${m}`);
    ok(q.resolucion(p).includes('<b>'), `${k}: resolución sin resultado`);
  }
  ok(usados >= 30, `${k}: pocas variaciones con choque (${usados})`);
}

// ---------- Lo que afirman las preguntas de opción ----------
{ const { sol } = simSit('topeResorte'); ok(sol.estado(0).pA > 0 && fin(sol).pA < 0, 'N1 P1: signos de p antes y después'); }
{ const a = simSit('topeResorte').sol, b = simSit('topeGoma').sol;
  ok(Math.abs(fin(b).pA - b.estado(0).pA) < Math.abs(fin(a).pA - a.estado(0).pA), 'N1 P4: con goma |Δp| no es menor'); }
{ // N2: rigideces: mismo impulso, mayor Fmáx el rígido; Fmáx/Fmedia = π/2 (elástico)
  const r = {}; for (const rig of ['blando', 'medio', 'rigido']) r[rig] = simSit('rigideces', { rigidez: rig }).sol;
  ok(r.rigido.Fmax > r.medio.Fmax && r.medio.Fmax > r.blando.Fmax, 'N2 P1: el rígido no da la mayor fuerza');
  const J = (s) => fin(s).pA - s.estado(0).pA;
  ok(cerca(J(r.blando), J(r.rigido), 1e-9) && cerca(J(r.medio), J(r.rigido), 1e-9), 'N2 P2: los impulsos no son iguales');
  const s = simSit('blando').sol, Fm = Math.abs(J(s)) / (s.t2 - s.t1);
  ok(cerca(s.Fmax / Fm, Math.PI / 2, 1e-9), 'N2 P5: Fmáx / Fmedia ≠ π/2');
}
{ const { sol } = simSit('velcroPesado'), f = fin(sol), a = sol.estado(0);
  ok(cerca(SIT.velcroPesado.par.mA * (f.vA - a.vA), -SIT.velcroPesado.par.mB * (f.vB - a.vB), 1e-9), 'N3 P3: los impulsos no son iguales y opuestos');
  ok(Math.abs(f.vB - a.vB) > Math.abs(f.vA - a.vA), 'N3 P4: B no cambia más su velocidad'); }
{ const f = fin(simSit('elasIguales').sol); ok(Math.abs(f.vA) < 1e-12 && cerca(f.vB, 0.6, 1e-12), 'N4 P1: no intercambian velocidades'); }
{ const f = fin(simSit('elasLigero').sol); ok(f.vA < 0, 'N4 P2: A no rebota'); }
{ const f = fin(simSit('elasPesado').sol); ok(f.vA > 0 && f.vA < 0.6 && f.vB > 0.6, 'N4 P3: A no sigue más despacio o B no sale más rápido'); }
{ const { sol } = simSit('elasEnergia'), a = sol.estado(0).Ek;
  ok(sol.estado((sol.t1 + sol.t2) / 2).Ek < 0.9 * a && cerca(fin(sol).Ek, a, 1e-9), 'N4 P6: la Ek no baja en el contacto o no vuelve'); }
{ const { sol } = simSit('explIgual'); ok(Math.abs(sol.estado(sol.tFin).p) < 1e-12, 'N5 P1: p total ≠ 0'); }
{ const { sol, p } = simSit('explCM'), cm = (e) => (p.mA * e.xA + p.mB * e.xB) / (p.mA + p.mB);
  for (let k = 0; k <= 20; k++) ok(Math.abs(cm(sol.estado(sol.tFin * k / 20)) - cm(sol.estado(0))) < 1e-9, 'N5 P5: el centro de masa se mueve'); }
{ // N6: con rozamiento, p total baja en el recorrido y casi no cambia en el contacto
  const { sol } = simSit('rozChoque');
  ok(sol.t1 !== null && sol.t2 !== null, 'N6 P1: no hay choque con rozamiento');
  const p0 = sol.estado(0).p, a = sol.estado(sol.t1), b = sol.estado(sol.t2), pf = sol.estado(sol.tFin).p;
  ok(a.p < p0 - 0.01 && pf < b.p - 0.01, 'N6 P1: la p total no baja fuera del choque');
  ok(Math.abs(b.p - a.p) < 0.05 * Math.abs(b.JB - a.JB), 'N6 P2: la p total cambia mucho durante el contacto');
}
{ const { sol } = simSit('arena'); ok(sol.estado(sol.tFin).vA < 0.6 - 0.05, 'N6 P4: con arena la velocidad no disminuye'); }
{ const { sol } = simSit('mesa'), a = sol.estado(0), f = sol.estado(sol.tFin);
  ok(Math.abs(a.P[1]) < 1e-15, 'N7 P1: p_y total antes ≠ 0');
  const ang = Math.acos((f.v1[0] * f.v2[0] + f.v1[1] * f.v2[1]) / (Math.hypot(...f.v1) * Math.hypot(...f.v2))) * 180 / Math.PI;
  ok(Math.abs(ang - 90) < 1e-9, `N7 P2: el ángulo es ${ang}°, no 90°`); }
{ const { sol } = simSit('mesaInel'), f = sol.estado(sol.tFin);
  const ang = Math.acos((f.v1[0] * f.v2[0] + f.v1[1] * f.v2[1]) / (Math.hypot(...f.v1) * Math.hypot(...f.v2))) * 180 / Math.PI;
  ok(ang < 90 - 1, `N7 P5: inelástico y el ángulo es ${ang}°`); }

console.log(`${comprobaciones} comprobaciones, ${fallos} fallos (${nPreg} preguntas en ${NIVELES.length} niveles)`);
process.exit(fallos ? 1 : 0);
