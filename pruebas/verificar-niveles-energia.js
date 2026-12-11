// Verificación de los niveles de «Trabajo, energía y potencia» (A.3): node pruebas/verificar-niveles-energia.js
// Comprueba la estructura de las preguntas, que cada situación hace lo que dicen las preguntas de opción y que cada
// respuesta numérica coincide con lo que mide la propia simulación (no solo con la fórmula de niveles.js),
// con los valores de la situación y con unas 120 variaciones de los deslizadores.

const E = require('../comun/energia.js');
const { SIT, NIVELES, B, L0, D_MOTOR, META } = require('../sims/A.3-energia/niveles.js');
const G = E.G, RAD = E.RAD;
let fallos = 0, comprobaciones = 0;
function ok(cond, msg) { comprobaciones++; if (!cond) { fallos++; if (fallos <= 40) console.log('FALLO:', msg); } }
const cerca = (a, b, tol) => Math.abs(a - b) <= tol * Math.max(1e-9, Math.abs(b)) || Math.abs(a - b) < 1e-9;
const azar = (a, b, p) => Math.round((a + Math.random() * (b - a)) / p) * p;

// Igual que cfgFisica() de sim.js
function fisica(montaje, p) {
  if (montaje === 'pista') return { montaje, salida: p.salida, m: p.m, h: p.h, thA: p.thA, thB: p.thB, mu: p.mu, k: p.k, dx: p.dx };
  if (montaje === 'vertical') return { montaje, m: p.m, u: p.u, aire: p.aire === 'si' };
  return { montaje, m: p.m, th: p.th, mu: p.mu, v: p.v, eta: p.eta / 100 };
}
const simSit = (id, cambios) => { const s = SIT[id], p = Object.assign({}, s.par, cambios || {}); return { p, sol: E.simular(fisica(s.montaje, p)) }; };
// medidas en la pista
const llegadaHorizontal = (sol) => sol.piezas.find(q => q.seg.nombre === 'horizontal' && q.sigma > 0);
const primeraSubida = (sol) => sol.piezas.find(q => q.seg.nombre === 'subida' && q.sigma > 0);
const salidaResorte = (sol) => sol.piezas.find(q => Math.abs(q.s0 - sol.geo.sC) < 1e-12 && q.sigma > 0);
function tiempoAltura(sol, y) {      // primer paso por la altura y en la rampa de subida (subiendo)
  const q = primeraSubida(sol); if (!q || sol.estado(q.t1).y < y) return null;
  let a = q.t0, b = q.t1; for (let i = 0; i < 100; i++) { const m = (a + b) / 2; if (sol.estado(m).y < y) a = m; else b = m; } return (a + b) / 2;
}
const alturaMax = (sol) => { const q = primeraSubida(sol); return q && !q.choqueTope ? sol.estado(q.t1).y : null; };
const medioConstante = (sol) => sol.estado((sol.fases.T1 + sol.fases.T2) / 2);
const fin = (sol) => sol.estado(sol.tFin);

// ---------- Datos del montaje que niveles.js repite ----------
ok(L0 === E.PISTA.L0, 'L0 distinto del de comun/energia.js');
ok(Math.abs(D_MOTOR - (E.MOTOR.s1 - E.MOTOR.s0)) < 1e-12, 'D_MOTOR distinto del recorrido del motor');

// ---------- Estructura ----------
let nPreg = 0;
for (const [i, niv] of NIVELES.entries()) for (const [j, q] of niv.preguntas.entries()) {
  nPreg++;
  const id = `nivel ${i + 1} pregunta ${j + 1}`;
  ok(SIT[q.sit], `${id}: situación «${q.sit}» inexistente`);
  ok(q.texto && q.texto.length > 20 && !/undefined|NaN|=>/.test(q.texto), `${id}: texto vacío o con restos de código`);
  if (q.tipo === 'opcion') {
    ok(q.opciones.filter(o => o[1]).length === 1, `${id}: debe haber exactamente una opción correcta`);
    ok(q.opciones.every(o => o[1] || (o[2] && o[2].length > 10)), `${id}: falta el comentario de una opción incorrecta`);
    ok(!!q.explicacion && !/undefined|NaN/.test(q.explicacion), `${id}: falta la explicación o tiene NaN`);
    ok(!q.oculta, `${id}: una pregunta de opción no oculta datos (usa «predecir»)`);
  } else {
    ok((typeof q.respuesta === 'function' || typeof q.medir === 'function') && typeof q.resolucion === 'function' && q.pista && !/=>/.test(q.pista), `${id}: faltan respuesta, resolución o pista`);
    // (salvo el ángulo entre el peso y la rampa, que ninguna lectura da)
    if (q.unidad !== '°') ok(Array.isArray(q.oculta) && q.oculta.length > 0, `${id}: una pregunta de valor debe ocultar lo que daría la respuesta`);
    const { p, sol } = simSit(q.sit);
    const med = q.medir ? q.medir(sol) : undefined, v = med ? med.valor : q.respuesta(p);
    ok(isFinite(v) && v !== 0, `${id}: respuesta no finita o nula`);
    const r = q.resolucion(p, med);
    ok(r.includes('<b>') && !/undefined|NaN/.test(r), `${id}: la resolución no destaca el resultado o tiene NaN`);
    for (const er of (q.errores || [])) {
      const ve = er.valorMedido ? er.valorMedido(med) : er.valor(p);
      ok(Math.abs(ve - v) > 0.05 * Math.abs(v) + (q.tolAbs || 0), `${id}: el error típico «${er.texto.slice(0, 30)}…» coincide con la respuesta`);
    }
  }
}
ok(nPreg >= 36, `solo ${nPreg} preguntas`);

// ---------- Respuestas numéricas = lo que mide la simulación ----------
const MEDIDAS = {
  '1-2': (sol) => llegadaHorizontal(sol).v0,
  '1-5': (sol) => { const t = tiempoAltura(sol, 0.1); return t === null ? null : sol.estado(t).v; },
  '1-6': (sol) => sol.hMax,
  '2-2': (sol) => sol.estado(llegadaHorizontal(sol).t0).W.peso,
  '2-3': null,      // se comprueba aparte: F s cos θ con ese ángulo = trabajo del peso medido
  '2-6': (sol) => fin(sol).W.cuerda,
  '3-3': (sol) => { const q = llegadaHorizontal(sol); if (Math.abs(sol.estado(q.t1).s - q.seg.s1) > 1e-9) return null; return sol.estado(q.t1).Eroz - sol.estado(q.t0).Eroz; },
  '3-4': (sol) => sol.estado(llegadaHorizontal(sol).t0).Eroz,
  '3-5': (sol) => llegadaHorizontal(sol).v0,
  '3-8': (sol) => sol.tReposo === null ? null : fin(sol).Eterm,
  '4-1': (sol) => sol.estado(0).Ee,
  '4-3': (sol) => { const q = salidaResorte(sol); return q ? q.v0 : null; },
  '4-4': (sol) => alturaMax(sol),
  '4-6': null,      // se comprueba aparte: con esa compresión llega justo a META
  '5-1': (sol) => medioConstante(sol).FT,
  '5-2': (sol) => medioConstante(sol).P,
  '5-4': (sol) => medioConstante(sol).Pe,
  '5-5': (sol) => 100 * fin(sol).Ep / fin(sol).Eelec,
  '6-3': (sol) => fin(sol).Eaire,
  '6-4': (sol) => sol.estado(sol.tCumbre).Eaire
};
function variar(sit) {
  const p = sit.par;
  if (sit.montaje === 'pista' && p.salida === 'resorte') return { m: azar(0.25, 1, 0.25), k: azar(50, 400, 10), dx: azar(0.02, 0.1, 0.01), thB: azar(15, 45, 1) };
  if (sit.montaje === 'pista') {
    const c = { m: azar(0.25, 1, 0.25), h: azar(0.1, 0.6, 0.05), thA: azar(15, 45, 1), thB: azar(15, 45, 1) };
    if (p.mu > 0) c.mu = azar(0.02, 0.2, 0.01);
    return c;
  }
  if (sit.montaje === 'motor') return { m: azar(0.25, 1, 0.25), th: azar(5, 30, 1), mu: p.mu > 0 ? azar(0.01, 0.2, 0.01) : 0, v: azar(0.1, 0.5, 0.05), eta: azar(40, 90, 5) };
  return { m: azar(0.05, 0.5, 0.05), u: azar(2, 6, 0.5) };
}
for (const [i, niv] of NIVELES.entries()) for (const [j, q] of niv.preguntas.entries()) {
  if (q.tipo !== 'valor') continue;
  const k = `${i + 1}-${j + 1}`;
  ok(k in MEDIDAS, `${k}: falta cómo medir la respuesta en la simulación`);
  const sit = SIT[q.sit];
  let usados = 0;
  for (let n = 0; n < 400 && usados < 120; n++) {
    const cambios = n === 0 ? {} : variar(sit);
    const { p, sol } = simSit(q.sit, cambios);
    const med = q.medir ? q.medir(sol) : undefined;
    const r = med ? med.valor : q.respuesta(p);
    if (!isFinite(r) || Math.abs(r) < 0.05) continue;     // (p. ej. salir a 0,10 m y preguntar por 0,10 m)
    let m;
    if (k === '2-3') m = null;
    else if (k === '4-6') m = null;
    else m = MEDIDAS[k](sol);
    if (k === '2-3') {
      const Wm = sol.estado(llegadaHorizontal(sol).t0).W.peso;
      ok(cerca(p.m * G * (p.h / Math.sin(p.thA * RAD)) * Math.cos(r * RAD), Wm, 1e-9), `${k}: F s cos θ con θ = ${r}° no da el trabajo medido`);
      usados++; continue;
    }
    if (k === '4-6') {
      const s2 = E.simular(fisica('pista', Object.assign({}, p, { dx: r })));
      const h = alturaMax(s2);
      if (h === null) continue;
      ok(cerca(h, META, 1e-9), `${k}: con Δx = ${r} llega a ${h} m, no a ${META} m`);
      usados++; continue;
    }
    if (m === null || m === undefined) continue;
    usados++;
    ok(cerca(r, m, 1e-6), `${k} (${q.sit} ${JSON.stringify(cambios)}): respuesta ${r} ≠ medida ${m}`);
    const res = q.resolucion(p, med);
    ok(res.includes('<b>') && !/undefined|NaN/.test(res), `${k}: resolución sin resultado o con NaN`);
    // la corrección de sim.js acepta la respuesta exacta y a 3 cifras, y rechaza un valor un 5 % lejos
    const tol = q.tol || 0.02, acepta = (x) => Math.abs(x - r) <= (q.tolAbs || 0) + tol * Math.abs(r) + 1e-9;
    ok(acepta(Number(r.toPrecision(3))) && !acepta(r * 1.05 + (q.tolAbs || 0) * 2), `${k}: tolerancia mal ajustada`);
  }
  ok(usados >= 30, `${k}: pocas variaciones útiles (${usados})`);
}

// ---------- Lo que afirman las preguntas de opción ----------
{ const { sol } = simSit('rampa'); for (let i = 0; i <= 50; i++) ok(cerca(sol.estado(sol.tFin * i / 50).total, sol.E0, 1e-9), 'N1 P1: el total cambia'); }
ok(cerca(llegadaHorizontal(simSit('rampaPesada').sol).v0, llegadaHorizontal(simSit('rampa').sol).v0, 1e-12), 'N1 P3: con el doble de masa cambia la rapidez');
ok(cerca(alturaMax(simSit('rampaEmpinada').sol), SIT.rampaEmpinada.par.h, 1e-9), 'N1 P4: no sube a la misma altura');
{ const { sol } = simSit('vertical'), c = sol.estado(sol.tCumbre); ok(Math.abs(c.v) < 1e-12 && cerca(c.Ep, sol.E0, 1e-12), 'N1 P7: en la cumbre no es todo Ep'); }
{ const { sol } = simSit('rampaFuerzas'); for (let i = 0; i <= 50; i++) ok(sol.estado(sol.tFin * i / 50).W.normal === 0, 'N2 P1: la normal trabaja'); }
{ const a = simSit('rampa45').sol, b = simSit('rampaFuerzas').sol;
  ok(cerca(a.estado(llegadaHorizontal(a).t0).W.peso, b.estado(llegadaHorizontal(b).t0).W.peso, 1e-12), 'N2 P4: el trabajo del peso depende del ángulo'); }
{ const { sol } = simSit('motorFs'), f = sol.fases, e = fin(sol);
  ok(cerca(f.F[0] * f.d1 + f.F[1] * f.d2 + f.F[2] * f.d3, e.W.cuerda, 1e-12), 'N2 P5: el área F–s no es el trabajo de la cuerda'); }
{ const { sol } = simSit('motorSinRoz'), f = sol.fases;
  const a = sol.estado(f.T1 + 0.1 * (f.T2 - f.T1)), b = sol.estado(f.T1 + 0.9 * (f.T2 - f.T1));
  const dW = (b.W.cuerda + b.W.peso + b.W.roz) - (a.W.cuerda + a.W.peso + a.W.roz);
  ok(Math.abs(dW) < 1e-12 && Math.abs(b.Ek - a.Ek) < 1e-12, 'N2 P7: el trabajo neto a rapidez constante no es 0'); }
{ const { sol } = simSit('rozRampa');
  ok(alturaMax(sol) < SIT.rozRampa.par.h - 0.01, 'N3 P1: con rozamiento sube igual');
  let Wr = 0, T = 0;
  for (let i = 0; i <= 200; i++) { const e = sol.estado(sol.tFin * i / 200);
    ok(cerca(e.total, sol.E0, 1e-9), 'N3 P2: el total cambia'); ok(e.Eterm >= T - 1e-12, 'N3 P2: la térmica baja'); T = e.Eterm;
    ok(e.W.roz <= Wr + 1e-12, 'N3 P6: el trabajo del rozamiento no es siempre negativo'); Wr = e.W.roz; }
  ok(sol.tReposo !== null, 'N3 P7: no se detiene');
  const f = fin(sol); ok(Math.abs(f.y) < 1e-12 && f.Ek === 0 && cerca(f.Eterm, sol.E0, 1e-9), 'N3 P7: al final no es toda térmica'); }
{ const { sol } = simSit('resorte'), q = salidaResorte(sol); ok(cerca(sol.estado(q.t0).W.resorte, 0.5 * SIT.resorte.par.k * SIT.resorte.par.dx ** 2, 1e-12), 'N4 P2: el trabajo del resorte no es la E_H'); }
ok(cerca(alturaMax(simSit('resorteDoble').sol), 4 * alturaMax(simSit('resorte').sol), 1e-9), 'N4 P5: con el doble de compresión no sube cuatro veces más');
{ const { sol } = simSit('resorte'), f = fin(sol); ok(sol.tVuelta !== null && cerca(f.comp, SIT.resorte.par.dx, 1e-9), 'N4 P7: al volver no comprime lo mismo'); }
{ const { sol } = simSit('motor'), f = sol.fases;
  ok(sol.estado(f.T1 - 1e-9).P > medioConstante(sol).P, 'N5 P3: al final del arranque la potencia no es mayor');
  const e = fin(sol); ok(100 * e.Ep / e.Eelec < SIT.motor.par.eta, 'N5 P6: el rendimiento total no es menor que el del motor'); }
{ const a = simSit('motor').sol, b = simSit('motorRapido').sol;
  ok(cerca(fin(a).Eelec, fin(b).Eelec, 1e-12), 'N5 P7: la energía eléctrica cambia con la rapidez');
  ok(medioConstante(b).P > medioConstante(a).P, 'N5 P7: la potencia no aumenta'); }
{ const { sol } = simSit('aire');
  ok(sol.tFin - sol.tCumbre > sol.tCumbre, 'N6 P1: no tarda más en bajar');
  ok(Math.abs(fin(sol).v) < SIT.aire.par.u - 0.1, 'N6 P2: vuelve con la misma rapidez');
  const sube = sol.estado(sol.tCumbre).Eaire, total = fin(sol).Eaire;
  ok(sube > total - sube, 'N6 P5: se disipa más en la bajada');
  const pes = simSit('airePesada').sol;
  ok(fin(pes).Eaire / pes.E0 < 0.3 * total / sol.E0, 'N6 P6: la fracción disipada con la pelota pesada no es mucho menor'); }
// las preguntas «predecir» tienen algo que comprobar al reproducir
for (const niv of NIVELES) for (const q of niv.preguntas) if (q.predecir) ok(simSit(q.sit).sol.tFin > 0.5, 'situación «' + q.sit + '» demasiado corta');

console.log(`${comprobaciones} comprobaciones, ${fallos} fallos (${nPreg} preguntas en ${NIVELES.length} niveles)`);
process.exit(fallos ? 1 : 0);
