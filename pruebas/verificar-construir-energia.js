// Verificación de Construir de «Trabajo, energía y potencia» (A.3): node pruebas/verificar-construir-energia.js
// · Reto 1 (Sankey): las salidas suman la entrada; los valores de la simulación coinciden con comun/energia.js; la solución
//   (exacta, redondeada a la cuadrícula y con el rendimiento a 1 decimal) pasa; cada error típico se detiene en su paso.
// · Reto 2 (barras): «después» = lo que mide la simulación en ese instante; suma = total; la solución y los valores que el
//   alumno calcula con los datos redondeados del enunciado pasan; los errores típicos se detienen en su paso.
// · Reto 3 (área): el área de la solución = el trabajo calculado aparte (y = el de la simulación en el motor); errores típicos.

global.Energia = require('../comun/energia.js');
const E = global.Energia, G = E.G, RAD = E.RAD;
const D = require('../sims/A.3-energia/construir-datos.js');
let fallos = 0, comprobaciones = 0;
function ok(c, m) { comprobaciones++; if (!c) { fallos++; if (fallos <= 40) console.log('FALLO:', m); } }
const cerca = (a, b, tol) => Math.abs(a - b) <= tol * Math.max(1e-12, Math.abs(b)) || Math.abs(a - b) < 1e-12;
const r3 = (x) => Number(x.toPrecision(3));
const copia = (o) => JSON.parse(JSON.stringify(o));

// ---------- Reto 1 ----------
for (const it of D.RETOS[0].items) {
  const tag = it.nombre, Ent = it.entrada.val;
  ok(cerca(it.salidas.reduce((a, s) => a + s.val, 0), Ent, 1e-9), `${tag}: las salidas no suman la entrada`);
  ok(it.salidas.filter(s => s.util).length === 1, `${tag}: debe haber exactamente una salida útil`);
  ok(it.salidas.every(s => s.val > 0) && Object.keys(it.distractores).length >= 2, `${tag}: valores o distractores`);
  ok(it.banco.every(id => D.ETQ[id]) && D.ETQ[it.entrada.id], `${tag}: rótulo inexistente`);
  ok(!/undefined|NaN/.test(it.texto + D.resolucion1(it)), `${tag}: texto con NaN`);
  const sol = { salidas: it.salidas.map(s => ({ id: s.id, val: s.val, util: s.util })), rend: D.rend1(it) };
  ok(D.corregir1(it, sol).bien, `${tag}: la solución exacta no pasa`);
  const p = D.paso1(it), grid = copia(sol); grid.salidas.forEach(s => { s.val = Math.round(s.val / p) * p; }); grid.rend = Math.round(D.rend1(it) * 10) / 10;
  ok(D.corregir1(it, grid).bien, `${tag}: la solución en la cuadrícula no pasa`);
  // errores típicos
  const d1 = copia(sol); d1.salidas.push({ id: Object.keys(it.distractores)[0], val: 0, util: false });
  ok(D.corregir1(it, d1).paso === 'distractor', `${tag}: el distractor no se detecta`);
  const d2 = copia(sol); d2.salidas.pop();
  ok(D.corregir1(it, d2).paso === 'falta', `${tag}: no detecta la salida que falta`);
  const d3 = copia(sol); d3.salidas.forEach(s => { s.util = !s.util; });
  ok(D.corregir1(it, d3).paso === 'clase', `${tag}: no detecta la clasificación`);
  const d4 = copia(sol); d4.salidas.sort((a, b) => b.val - a.val)[0].val *= 0.8;
  ok(D.corregir1(it, d4).paso === 'suma', `${tag}: no detecta que la suma no da la entrada`);
  if (it.salidas.length >= 2 && Math.abs(it.salidas[0].val - it.salidas[1].val) > 0.05 * Ent) {
    const d5 = copia(sol); [d5.salidas[0].val, d5.salidas[1].val] = [d5.salidas[1].val, d5.salidas[0].val];
    ok(D.corregir1(it, d5).paso === 'valor', `${tag}: no detecta valores intercambiados`);
  }
  { // la salida más pequeña con un 20 % de error (compensado en la mayor para que la suma siga bien) se detecta
    const d = copia(sol), orden = d.salidas.slice().sort((a, b) => a.val - b.val), chica = orden[0], grande = orden[orden.length - 1];
    const delta = 0.2 * chica.val; chica.val += delta; grande.val -= delta;
    ok(D.corregir1(it, d).paso === 'valor', `${tag}: no detecta un 20 % de error en la salida más pequeña`);
  }
  for (const [rend, txt] of [[100 - D.rend1(it), 'disipado'], [D.rend1(it) / 100, 'porcentaje'], [120, 'mayor que 100'], [NaN, 'vacío']]) {
    if (txt === 'disipado' && Math.abs(D.rend1(it) - 50) < 1) continue;
    const d = copia(sol); d.rend = rend;
    const r = D.corregir1(it, d); ok(!r.bien && r.paso === 'rend', `${tag}: rendimiento ${txt} no se rechaza`);
  }
}
// valores que salen de la simulación
{
  const [car, mot, res] = ['Carrito con rozamiento (simulación)', 'Motor y rampa (simulación)', 'Lanzador de resorte (simulación)'].map(nm => D.RETOS[0].items.find(i => i.nombre === nm));
  const s1 = E.simular({ montaje: 'pista', salida: 'rampa', m: 0.5, h: 0.3, thA: 30, thB: 30, mu: 0.1, k: 200, dx: 0.06 });
  const q1 = s1.piezas.find(q => q.seg.nombre === 'subida' && q.sigma === 1), c1 = s1.estado(q1.t1);
  ok(cerca(car.salidas[0].val, c1.Ep, 0.01) && cerca(car.salidas[1].val, c1.Eroz, 0.01), 'carrito: no coincide con la simulación');
  const s2 = E.simular({ montaje: 'motor', m: 0.5, th: 15, mu: 0.05, v: 0.3, eta: 0.7 }), f2 = s2.estado(s2.tFin);
  const v2 = Object.fromEntries(mot.salidas.map(s => [s.id, s.val]));
  ok(cerca(v2.gravitatoria, f2.Ep, 0.01) && cerca(v2.termMotor, f2.Emotor, 0.01) && cerca(v2.termRoz, f2.Eroz, 0.02), 'motor: no coincide con la simulación');
  const s3 = E.simular({ montaje: 'pista', salida: 'resorte', m: 0.5, h: 0.3, thA: 30, thB: 30, mu: 0.05, k: 200, dx: 0.06 });
  const q3 = s3.piezas.find(q => q.seg.nombre === 'subida' && q.sigma === 1), c3 = s3.estado(q3.t1);
  ok(cerca(res.entrada.val, 0.36, 1e-12) && cerca(res.salidas[0].val, c3.Ep, 0.01) && cerca(res.salidas[1].val, c3.Eroz, 0.01), 'resorte: no coincide con la simulación');
}

// ---------- Reto 2 ----------
for (const it of D.RETOS[1].items) {
  const tag = it.nombre, sol = E.simular(it.cfg), e = sol.estado(it.t);
  for (const k of it.formas) ok(cerca(it.despues[k], e[k], 1e-12), `${tag}: «después» ≠ simulación en ${k}`);
  const suma = it.formas.reduce((a, k) => a + it.despues[k], 0);
  ok(cerca(suma, it.ref, 1e-9), `${tag}: las barras de después no suman el total`);
  ok(cerca(it.formas.reduce((a, k) => a + it.antes[k], 0), it.electrica !== null ? 0 : it.ref, 1e-9), `${tag}: las barras de antes no suman lo que deben`);
  ok(D.corregir2(it, it.despues).bien, `${tag}: la solución no pasa`);
  const p = D.paso2(it), grid = {}; for (const k of it.formas) grid[k] = Math.round(it.despues[k] / p) * p;
  ok(D.corregir2(it, grid).bien, `${tag}: la solución en la cuadrícula no pasa`);
  const red = {}; for (const k of it.formas) red[k] = it.despues[k] ? r3(it.despues[k]) : 0;
  ok(D.corregir2(it, red).bien, `${tag}: la solución a 3 cifras no pasa`);
  ok(!/undefined|NaN/.test(it.texto + D.resolucion2(it)), `${tag}: texto con NaN`);
  // errores típicos: olvidar la térmica (no suma), poner Ek cuando está quieto, valores repartidos al revés
  const kt = it.formas.find(k => /^E(roz|aire|motor)$/.test(k) && it.despues[k] > 0.05 * it.ref);
  if (kt) { const d = Object.assign({}, it.despues, { [kt]: 0 }); ok(D.corregir2(it, d).paso === 'suma', `${tag}: olvidar la térmica no se detecta por la suma`); }
  const kz = it.formas.find(k => it.despues[k] < 1e-9), kn = it.formas.find(k => it.despues[k] > 0.2 * it.ref);
  if (kz && kn) { const d = Object.assign({}, it.despues); d[kz] = 0.2 * it.ref; d[kn] -= 0.2 * it.ref; ok(D.corregir2(it, d).paso === 'cero', `${tag}: no detecta una barra que debe ser 0`); }
  const pos = it.formas.filter(k => it.despues[k] > 0.15 * it.ref);
  if (pos.length >= 2 && Math.abs(it.despues[pos[0]] - it.despues[pos[1]]) > 0.1 * it.ref) {
    const d = Object.assign({}, it.despues); [d[pos[0]], d[pos[1]]] = [d[pos[1]], d[pos[0]]];
    ok(D.corregir2(it, d).paso === 'valor', `${tag}: no detecta valores intercambiados`);
  }
}
// lo que el alumno calcula con los datos redondeados del enunciado
{
  const I = (nm) => D.RETOS[1].items.find(i => i.nombre === nm);
  const m = 0.5, E0 = m * G * 0.3;
  { const it = I('Después del tramo horizontal'), s = E.simular(it.cfg), q = s.piezas.find(p => p.seg.nombre === 'horizontal' && p.sigma === 1);
    const eb = r3(s.estado(q.t0).Eroz), eh = r3(s.estado(q.t1).Eroz - s.estado(q.t0).Eroz);
    ok(D.corregir2(it, { Ek: E0 - eb - eh, Ep: 0, Eroz: eb + eh }).bien, 'R2 horizontal: con los datos del enunciado no pasa'); }
  { const it = I('En lo alto de la otra rampa'), y = r3(it.despues.Ep / (m * G));
    ok(D.corregir2(it, { Ek: 0, Ep: m * G * y, Eroz: E0 - m * G * y }).bien, 'R2 cima: con los datos del enunciado no pasa'); }
  { const it = I('Al salir del resorte, con rozamiento'), er = 0.1 * m * G * 0.06;
    ok(D.corregir2(it, { Ek: 0.36 - er, Ep: 0, Ee: 0, Eroz: er }).bien, 'R2 resorte con rozamiento: no pasa'); }
  { const it = I('Pelota en la cumbre, con aire'), y = r3(it.despues.Ep / (0.05 * G));
    ok(D.corregir2(it, { Ek: 0, Ep: 0.05 * G * y, Eaire: 0.9 - 0.05 * G * y }).bien, 'R2 aire: con los datos del enunciado no pasa'); }
  { const it = I('Motor a mitad de la subida'), Ee = r3(it.electrica), th = 15 * RAD;
    const v = { Ek: 0.5 * m * 0.09, Ep: m * G * 0.6 * Math.sin(th), Eroz: 0.05 * m * G * Math.cos(th) * 0.6, Emotor: 0.3 * Ee };
    ok(D.corregir2(it, v).bien, 'R2 motor: con los datos del enunciado no pasa');
    ok(cerca(it.despues.Ep, m * G * 0.6 * Math.sin(th), 1e-6), 'R2 motor: no recorrió 0,60 m'); }
  { const it = I('A mitad de la bajada'); ok(cerca(it.despues.Ek, E0 / 2, 1e-9) && cerca(it.despues.Ep, E0 / 2, 1e-9), 'R2 mitad: Ek ≠ Ep'); }
}

// ---------- Reto 3 ----------
const W_INDEP = {
  'Comprimir un resorte': 0.5 * 200 * 0.08 ** 2,
  'Estirar un resorte ya estirado': 0.5 * 250 * (0.06 ** 2 - 0.02 ** 2),
  'Fuerza que crece y luego es constante': 0.5 * 2 * 20 + 3 * 20,
  'El rozamiento en el tramo horizontal': -0.1 * 0.5 * G * 0.8,
  'Fuerza oblicua': 30 * Math.cos(40 * RAD) * 3
};
for (const it of D.RETOS[2].items) {
  const tag = it.nombre, W = D.W3(it);
  ok(D.nPuntos3(it) === it.Fc.length, `${tag}: número de puntos`);
  if (W_INDEP[tag] !== undefined) ok(cerca(W, W_INDEP[tag], 0.005), `${tag}: el área ${W} ≠ ${W_INDEP[tag]}`);
  else { const s = E.simular({ montaje: 'motor', m: 0.5, th: 15, mu: 0.05, v: 0.3, eta: 0.7 }); ok(cerca(W, s.estado(s.tFin).W.cuerda, 0.01), `${tag}: el área no es el trabajo de la cuerda de la simulación`); }
  ok(it.Fc.every(f => Math.abs(f) <= it.Fmax), `${tag}: la solución se sale del eje`);
  ok(it.Fc.every(f => Math.abs(Math.round(f / it.pasoF) * it.pasoF - f) <= 0.05 * it.Fmax), `${tag}: la solución no está cerca de la cuadrícula`);
  ok(D.corregir3(it, { F: it.Fc.slice(), W }).bien, `${tag}: la solución no pasa`);
  ok(D.corregir3(it, { F: it.Fc.map(f => Math.round(f / it.pasoF) * it.pasoF), W: r3(W) }).bien, `${tag}: la solución redondeada no pasa`);
  ok(D.corregir3(it, { F: it.Fc.map(f => -f), W }).paso === 'signo', `${tag}: no detecta el signo de la gráfica`);
  const malF = it.Fc.slice(); malF[malF.length - 1] += 0.3 * it.Fmax * (it.negativo ? -1 : 1);
  if (Math.abs(malF[malF.length - 1]) <= it.Fmax * 1.3) ok(D.corregir3(it, { F: malF, W }).paso === 'forma', `${tag}: no detecta la forma`);
  for (const er of it.errores) { ok(Math.abs(er.W - W) > 0.03 * Math.abs(W), `${tag}: un error típico coincide con la respuesta`); const r = D.corregir3(it, { F: it.Fc.slice(), W: er.W }); ok(!r.bien && r.texto === er.texto, `${tag}: el error típico no da su pista`); }
  ok(!/undefined|NaN/.test(it.texto + D.resolucion3(it)), `${tag}: texto con NaN`);
}

console.log(`${comprobaciones} comprobaciones, ${fallos} fallos`);
process.exit(fallos ? 1 : 0);
