// Verificación de Practicar en «Choques, impulso y cantidad de movimiento» (A.2): node pruebas/verificar-practicar-choques.js
// 1000 ejercicios por tipo: la respuesta coincide con lo que mide comun/choques.js (o un cálculo independiente) con los mismos
// datos; la respuesta exacta y la redondeada a 3 cifras pasan; cada error típico es distinto de la respuesta y recibe su
// propia pista; las opciones tienen una sola correcta, que es la que da la simulación; textos sin «undefined» ni «NaN».
global.Choques = require('../comun/choques.js');
const C = global.Choques, P = require('../sims/A.2-choques/practicar-ejercicios.js');
let fallos = 0, comprobaciones = 0;
function ok(c, m) { comprobaciones++; if (!c) { fallos++; if (fallos <= 40) console.log('FALLO:', m); } }
const c3 = (x) => { if (x === 0) return 0; const e = Math.floor(Math.log10(Math.abs(x))); const f = Math.pow(10, 2 - e); return Math.round(x * f) / f; };
ok(P.LISTA.length === 20, `hay ${P.LISTA.length} tipos, no 20`);
for (const t of P.LISTA) {
  for (let i = 0; i < 1000; i++) {
    const e = P.generar(t), nom = `${t} #${i}`;
    const textos = [e.texto, e.pista || '', e.resolucion || '', e.explicacion || ''].concat((e.opciones || []).map(o => o[0] + (o[2] || ''))).join(' ');
    ok(!/undefined|NaN|Infinity/.test(textos), `${nom}: texto con undefined/NaN: ${textos.slice(0, 200)}`);
    ok(e.termino && e.grupo === P.GRUPO_DE[t], `${nom}: falta término o grupo`);
    if (e.opciones) {
      ok(e.opciones.filter(o => o[1]).length === 1, `${nom}: debe haber exactamente una opción correcta`);
      ok(e.opciones.every(o => o[1] || (o[2] && o[2].length > 8)), `${nom}: falta comentario en una opción incorrecta`);
      ok(!!e.explicacion, `${nom}: falta la explicación`);
      if (t === 'esElastico') { const m = e.medir(C); ok(m.elastico === m.esperado.elastico && Math.abs(m.vA - m.esperado.vA) < 1e-9 && Math.abs(m.vB - m.esperado.vB) < 1e-9, `${nom}: los datos no son los de la simulación`);
        ok(e.opciones.find(o => o[1])[0].startsWith(m.elastico ? 'Elástico: la' : 'Inelástico'), `${nom}: la opción correcta no corresponde`); }
      if (t === 'posible') { const m = e.medir(C); const txt = e.opciones.find(o => o[1])[0]; ok(m.real === 'posible' ? txt.startsWith('Es posible') : m.real === 'p' ? txt.includes('cantidad de movimiento') : txt.includes('energía'), `${nom}: opción correcta mal`); }
      continue;
    }
    const r = e.respuesta, m = e.medir(C);
    ok(isFinite(r) && Math.abs(r - m) <= 1e-6 * Math.max(1, Math.abs(r)), `${nom}: respuesta ${r} ≠ medida ${m} — ${e.texto.slice(0, 120)}`);
    ok(P.corregir(e, r).bien && P.corregir(e, c3(r)).bien, `${nom}: la respuesta (o redondeada a 3 cifras) no pasa`);
    ok(e.resolucion.includes('<b>'), `${nom}: resolución sin resultado`);
    for (const er of e.errores || []) {
      if (Math.abs(er.valor - r) <= (e.tolAbs || 0) + 0.025 * Math.abs(r)) continue;   // coincide por casualidad con estos datos
      if ((e.errores || []).some(o => o !== er && Math.abs(o.valor - er.valor) <= (e.tolAbs || 0) + 0.025 * Math.max(Math.abs(o.valor), Math.abs(er.valor)))) continue;   // dos errores dan el mismo número
      const res = P.corregir(e, er.valor);
      ok(!res.bien && res.texto === er.texto, `${nom}: el error típico «${er.texto.slice(0, 40)}» no da su pista (${res.texto && res.texto.slice(0, 40)})`);
    }
    if (0.05 * Math.abs(r) > 2 * (e.tolAbs || 0) + 1e-6) ok(!P.corregir(e, r * 1.05).bien, `${nom}: acepta un 5 % de error`);
  }
}
// cada grupo genera solo sus tipos y «todos» no incluye NS
for (const [g] of P.GRUPOS) for (let i = 0; i < 200; i++) { const e = P.generarDeGrupo(g); ok(g === 'todos' ? e.tipo !== 'dosD' : P.GRUPO_DE[e.tipo] === g, `grupo ${g}: salió ${e.tipo}`); }
console.log(`${comprobaciones} comprobaciones, ${fallos} fallos`);
process.exit(fallos ? 1 : 0);
