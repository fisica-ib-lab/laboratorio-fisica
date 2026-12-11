// Verificación de Practicar de «Trabajo, energía y potencia» (A.3): node pruebas/verificar-practicar-energia.js
// 1000 ejercicios por tipo: la respuesta coincide con lo que mide comun/energia.js o con un cálculo independiente
// (cinemática, suma de trabajos, integral numérica) con los mismos datos; la respuesta exacta y a 3 cifras pasan; cada
// error típico da su pista (y nunca coincide con la respuesta); los de opción tienen una sola correcta; sin NaN.

const En = require('../comun/energia.js');
const P = require('../sims/A.3-energia/practicar-ejercicios.js');
let fallos = 0, comprobaciones = 0;
function ok(c, m) { comprobaciones++; if (!c) { fallos++; if (fallos <= 40) console.log('FALLO:', m); } }
const N = Number(process.argv[2] || 1000);
for (const tipo of P.LISTA) {
  for (let i = 0; i < N; i++) {
    const e = P.generar(tipo), tag = `${tipo} #${i}`;
    ok(e.grupo === P.GRUPO_DE[tipo] && P.GRUPOS.some(g => g[0] === e.grupo), `${tag}: grupo`);
    ok(/^(Calcula|Determina|Explica|Muestra que|Estima)$/.test(e.termino), `${tag}: término de instrucción`);
    ok(e.texto && !/NaN|undefined|Infinity/.test(e.texto), `${tag}: texto con NaN`);
    if (e.opciones) {
      ok(e.opciones.filter(o => o[1]).length === 1, `${tag}: debe haber una sola opción correcta`);
      ok(e.opciones.every(o => o[1] || (o[2] && o[2].length > 10)) && e.explicacion, `${tag}: comentarios o explicación`);
      continue;
    }
    ok(isFinite(e.respuesta) && Math.abs(e.respuesta) > 1e-9, `${tag}: respuesta no finita`);
    ok(e.resolucion.includes('<b>') && !/NaN|undefined/.test(e.resolucion), `${tag}: resolución`);
    // la figura solo lleva datos del enunciado: ninguna de sus claves es la respuesta
    ok(!e.figura || !Object.keys(e.figura).some(k => /^(W|E|P|respuesta|vFinal|rend)$/.test(k)), `${tag}: la figura lleva la respuesta`);
    const m = e.medir(En);
    ok(Math.abs(m - e.respuesta) <= 1e-6 * Math.max(1, Math.abs(e.respuesta)), `${tag}: respuesta ${e.respuesta} ≠ medida ${m} ${e.texto.slice(0, 80)}`);
    ok(P.corregir(e, e.respuesta).bien, `${tag}: la respuesta exacta no pasa`);
    ok(P.corregir(e, Number(e.respuesta.toPrecision(3))).bien, `${tag}: la respuesta a 3 cifras no pasa`);
    ok(!P.corregir(e, e.respuesta * 1.06 + (e.tolAbs || 0) * 2).bien, `${tag}: pasa un valor un 6 % lejos`);
    for (const er of e.errores || []) {
      ok(isFinite(er.valor), `${tag}: error típico no finito`);
      if (Math.abs(er.valor - e.respuesta) <= 0.04 * Math.abs(e.respuesta) + (e.tolAbs || 0)) { ok(false, `${tag}: el error típico «${er.texto.slice(0, 40)}» coincide con la respuesta`); continue; }
      const otro = (e.errores || []).find(q => q !== er && Math.abs(q.valor - er.valor) <= 0.04 * Math.abs(er.valor));
      if (otro) continue;   // dos errores con el mismo valor: vale cualquiera de las dos pistas
      const r = P.corregir(e, er.valor);
      ok(!r.bien && r.texto === er.texto, `${tag}: el error típico no da su pista («${er.texto.slice(0, 40)}» → «${(r.texto || '').slice(0, 40)}»)`);
    }
  }
}
// cada grupo genera solo tipos de ese grupo
for (const [g] of P.GRUPOS) for (let i = 0; i < 50; i++) { const e = P.generarDeGrupo(g); ok(g === 'todos' || e.grupo === g, `grupo ${g}`); }
console.log(`${comprobaciones} comprobaciones, ${fallos} fallos (${P.LISTA.length} tipos)`);
process.exit(fallos ? 1 : 0);
