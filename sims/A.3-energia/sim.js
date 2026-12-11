/* Simulación A.3 · Trabajo, energía y potencia — Explorar (niveles con preguntas guiadas y laboratorio libre).
   La física sale de comun/energia.js; el dibujo, de escena.js; los niveles y sus preguntas, de niveles.js. */

(function () {
  'use strict';
  const { numero } = window.Cinematica;
  const En = window.Energia;
  const Gr = window.Graficas, Es = window.EnergiaEscena, NV = window.NivelesEnergia;
  const { COL } = Gr;
  const F = Es.FORMAS;
  const $ = (id) => document.getElementById(id);
  const v_ = (x) => `<span class="var">${x}</span>`;
  const sub = (x, s) => `${v_(x)}<sub>${s}</sub>`;
  const n2 = (x) => numero(x, 2);
  const nJ = Es.nJ;
  const TERM = '#A8461F';

  /* ---------- Controles ---------- */
  const es = (...m) => (p, mont) => m.includes(mont);
  const CONTROLES = [
    { id: 'salida', tipo: 'opciones', rotulo: 'Salida', opciones: () => [['rampa', 'se suelta en la rampa'], ['resorte', 'lanzador de resorte']], vis: es('pista') },
    { id: 'm', tipo: 'rango', rotulo: (m) => m === 'vertical' ? `Masa de la pelota ${v_('m')}` : `Masa del carrito ${v_('m')}`, min: (m) => m === 'vertical' ? 0.05 : 0.25, max: (m) => m === 'vertical' ? 0.5 : 1, paso: (m) => m === 'vertical' ? 0.05 : 0.25, unidad: 'kg', dec: 2 },
    { id: 'h', tipo: 'rango', rotulo: () => `Altura de salida ${v_('h')}`, min: 0.1, max: 0.6, paso: 0.05, unidad: 'm', dec: 2, cls: 'c-pos', vis: (p, m) => m === 'pista' && p.salida === 'rampa' },
    { id: 'thA', tipo: 'rango', rotulo: 'Ángulo de la rampa de bajada', min: 15, max: 45, paso: 1, unidad: '°', dec: 0, vis: (p, m) => m === 'pista' && p.salida === 'rampa' },
    { id: 'k', tipo: 'rango', rotulo: () => `Constante del resorte ${v_('k')}`, min: 50, max: 400, paso: 10, unidad: 'N m⁻¹', dec: 0, vis: (p, m) => m === 'pista' && p.salida === 'resorte' },
    { id: 'dx', tipo: 'rango', rotulo: () => `Compresión Δ${v_('x')}`, min: 0.02, max: 0.1, paso: 0.01, unidad: 'm', dec: 2, vis: (p, m) => m === 'pista' && p.salida === 'resorte' },
    { id: 'thB', tipo: 'rango', rotulo: 'Ángulo de la rampa de subida', min: 15, max: 45, paso: 1, unidad: '°', dec: 0, vis: es('pista') },
    { id: 'th', tipo: 'rango', rotulo: () => `Ángulo de la rampa ${v_('θ')}`, min: 5, max: 30, paso: 1, unidad: '°', dec: 0, vis: es('motor') },
    { id: 'mu', tipo: 'rango', rotulo: () => `Coeficiente de rozamiento ${v_('μ')}`, min: 0, max: 0.2, paso: 0.01, unidad: '', dec: 2, vis: es('pista', 'motor') },
    { id: 'u', tipo: 'rango', rotulo: () => `Rapidez de lanzamiento ${v_('u')}`, min: 2, max: 6, paso: 0.5, unidad: 'm s⁻¹', dec: 1, cls: 'c-vel', vis: es('vertical') },
    { id: 'aire', tipo: 'opciones', rotulo: 'Resistencia del aire', opciones: () => [['no', 'despreciable'], ['si', 'con resistencia del aire']], vis: es('vertical') },
    { id: 'v', tipo: 'rango', rotulo: () => `Rapidez de subida ${v_('v')}`, min: 0.1, max: 0.5, paso: 0.05, unidad: 'm s⁻¹', dec: 2, cls: 'c-vel', vis: es('motor') },
    { id: 'eta', tipo: 'rango', rotulo: 'Rendimiento del motor', min: 40, max: 90, paso: 5, unidad: '%', dec: 0, vis: es('motor'),
      ayuda: 'Parte de la energía eléctrica que el motor convierte en trabajo sobre la cuerda' }
  ];
  const lbl = (c, m) => typeof c.rotulo === 'function' ? c.rotulo(m) : c.rotulo;
  const val = (x, m) => typeof x === 'function' ? x(m) : x;
  const INICIAL = {
    pista: { salida: 'rampa', m: 0.5, h: 0.3, thA: 30, thB: 30, mu: 0, k: 200, dx: 0.06 },
    vertical: { m: 0.1, u: 4, aire: 'no' },
    motor: { m: 0.5, th: 15, mu: 0.05, v: 0.3, eta: 70 }
  };
  const GRAFS = {
    pista: (p) => [['Et', 'E–t'], ['Es', 'E–s']].concat(p.salida === 'resorte' ? [['Fs', 'F–s']] : []),
    vertical: () => [['Et', 'E–t'], ['Ey', 'E–y']],
    motor: () => [['Et', 'E–t'], ['Es', 'E–s'], ['Fs', 'F–s'], ['Pt', 'P–t']]
  };

  const estado = {
    montaje: 'pista', par: {}, sol: null, t: 0, jugando: false, rapidez: 1,
    ver: { valores: true, fuerzas: false, huellas: false, area: true }, graf: { pista: 'Et', vertical: 'Et', motor: 'Et' }, aviso: '',
    modo: 1, sit: null, preg: {}, resp: {}
  };
  for (const m in INICIAL) estado.par[m] = Object.assign({}, INICIAL[m]);
  const P = () => estado.par[estado.montaje];
  function cfgFisica() {
    const p = P(), m = estado.montaje;
    if (m === 'pista') return { montaje: m, salida: p.salida, m: p.m, h: p.h, thA: p.thA, thB: p.thB, mu: p.mu, k: p.k, dx: p.dx };
    if (m === 'vertical') return { montaje: m, m: p.m, u: p.u, aire: p.aire === 'si' };
    return { montaje: m, m: p.m, th: p.th, mu: p.mu, v: p.v, eta: p.eta / 100 };
  }
  // qué formas de energía aparecen en cada montaje
  function formas() {
    const m = estado.montaje, c = estado.sol.cfg;
    if (m === 'pista') return { formas: c.salida === 'resorte' ? ['Ek', 'Ep', 'Ee'] : ['Ek', 'Ep'], termicas: ['Eroz', 'Etope'], electrica: false };
    if (m === 'vertical') return { formas: ['Ek', 'Ep'], termicas: c.aire ? ['Eaire'] : [], electrica: false };
    return { formas: ['Ek', 'Ep'], termicas: ['Eroz', 'Emotor'], electrica: true };
  }

  /* ---------- Pregunta activa: qué se oculta y si se puede reproducir ---------- */
  const pregActual = () => estado.modo ? NV.NIVELES[estado.modo - 1].preguntas[estado.preg[estado.modo] || 0] : null;
  const clave = () => `${estado.modo}-${estado.preg[estado.modo] || 0}`;
  const resuelta = () => { const r = estado.resp[clave()]; return !!(r && (r.bien || r.vista)); };
  // oc('cin' | 'alt' | 'elas' | 'term' | 'trab' | 'pot' | 'rend' | 'alguna')
  function oc(k) {
    const q = pregActual();
    if (!q || !q.oculta || q.sit !== estado.sit || resuelta()) return false;
    return k === 'alguna' ? q.oculta.length > 0 : q.oculta.includes(k);
  }
  const bloqueado = () => { const q = pregActual(); return !!(q && q.predecir && q.sit === estado.sit && !resuelta()); };
  // en barras y Sankey: qué forma de energía no muestra su valor
  const ocForma = (k) => ({ Ek: oc('cin'), Ep: oc('alt'), Ee: oc('elas'), term: oc('term'), total: oc('elas'), Eelec: oc('pot'), rend: oc('rend') || oc('alt') || oc('pot') })[k] || false;

  /* ---------- Cálculo ---------- */
  function ejeLindo(min, max) {
    for (const paso of [0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50]) {
      const lo = Math.floor(min / paso + 1e-9) * paso, hi0 = Math.ceil(max / paso - 1e-9) * paso, hi = hi0 > lo ? hi0 : lo + paso;
      if ((hi - lo) / paso <= 5.001) return { min: lo, max: hi, mayor: paso, menor: paso / 2 };
    }
    return { min, max, mayor: (max - min) / 4, menor: (max - min) / 8 };
  }
  function ejeH(max) {
    for (const [mayor, menor] of [[0.1, 0.05], [0.2, 0.1], [0.5, 0.1], [1, 0.5], [2, 1], [5, 1]])
      if (max / mayor <= 8) return { max: Math.max(mayor, Math.ceil(max / mayor - 1e-9) * mayor), pasoH: { mayor, menor } };
    return { max, pasoH: { mayor: max / 4, menor: max / 8 } };
  }
  function recalcular() {
    const sol = En.simular(cfgFisica());
    estado.sol = sol; estado.t = 0;
    const ts = [];
    for (let i = 0; i <= 600; i++) ts.push(sol.tFin * i / 600);
    if (sol.piezas) for (const p of sol.piezas) { ts.push(p.t0, Math.min(p.t1, sol.tFin)); for (let j = 1; j < 8; j++) ts.push(p.t0 + (Math.min(p.t1, sol.tFin) - p.t0) * j / 8); }
    if (sol.fases) { const f = sol.fases; for (const T of [f.T1, f.T2, f.T3]) ts.push(T - 1e-9, T + 1e-9); }
    const lista = [...new Set(ts.filter(t => t >= 0 && t <= sol.tFin))].sort((a, b) => a - b);
    estado.muestras = lista.map(t => sol.estado(t));
    const fin = sol.estado(sol.tFin);
    estado.ref = sol.montaje === 'motor' ? fin.Eelec : sol.E0;
    estado.ejeE = ejeLindo(0, estado.ref * 1.06 + 1e-6);
    estado.ejeT = ejeH(sol.tFin);
    $('barraTiempo').max = sol.tFin;
    // eje horizontal de posición
    if (sol.montaje === 'pista') estado.ejeS = ejeH(sol.geo.sFin);
    else if (sol.montaje === 'motor') estado.ejeS = ejeH(En.MOTOR.L);
    else estado.ejeS = ejeH(Math.max(0.1, sol.hMax * 1.05));
  }

  /* ---------- Dibujo ---------- */
  const geo = {};
  function grafica(id, o) { geo[id] = o.porTiempo ? { eje: o.eje, hMax: o.hMax, hMin: o.hMin || 0, extraArr: o.extraArr || 0 } : null; return Gr.dibujarGrafica($(id), o); }
  function leyendas(id, rot) {
    const angosto = $(id).getBoundingClientRect().width < 380;
    if (!angosto) return { rotulos: rot, extraArr: rot.length > 1 ? 17 * (rot.length - 1) : 0 };
    return { rotulos: rot.concat([[[['', false]], COL.suave]]), extraArr: 17 * rot.length };
  }
  const fz = formas;

  function dibujarExtra() {
    // también al predecir: las curvas en gris de todo el movimiento darían la respuesta
    if (oc('alguna') || bloqueado()) {
      geo.gExtra = null;
      const { ctx, w, h } = Gr.prepararLienzo($('gExtra'));
      ctx.font = `15px ${Gr.LETRA}`; ctx.fillStyle = COL.suave; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('La gráfica se muestra', w / 2, h / 2 - 10); ctx.fillText('al resolver la pregunta.', w / 2, h / 2 + 10);
      return;
    }
    const g = estado.graf[estado.montaje], t = estado.t, M = estado.muestras, sol = estado.sol, fo = fz();
    const hasta = M.filter(e => e.t <= t + 1e-12);
    const serie = (lst, fx, fy) => lst.map(e => [fx(e), fy(e)]);
    if (g === 'Et' || g === 'Es' || g === 'Ey') {
      const fx = g === 'Et' ? (e) => e.t : g === 'Ey' ? (e) => e.y : (e) => e.s;
      const curvas = [];
      const pon = (fy, color, ancho, raya) => {
        if (g === 'Et') { const pts = serie(M, fx, fy); curvas.push({ puntos: pts, color, ancho, raya, alfa: 0.2 }, { puntos: pts, color, ancho, raya, hasta: t }); }
        else { curvas.push({ puntos: serie(M, fx, fy), color, ancho, raya, alfa: 0.2 }, { puntos: serie(hasta, fx, fy), color, ancho, raya }); }
      };
      for (const k of fo.formas) pon(e => e[k], F[k].color, 2.6);
      if (fo.termicas.length) pon(e => e.Eterm, TERM, 2.6, [7, 4]);
      pon(e => e.total, COL.tinta, 4);
      if (fo.electrica) pon(e => e.Eelec, F.Eelec.color, 2, [3, 3]);
        const rot = fo.formas.map(k => [F[k].simb, F[k].color]).concat(fo.termicas.length ? [[[['térmica', false]], TERM]] : []).concat([[[['total', false]], COL.tinta]])
        .concat(fo.electrica ? [[[['eléctrica', false]], F.Eelec.texto]] : []);
      const eje = g === 'Et' ? estado.ejeT : estado.ejeS;
      const e = sol.estado(t);
      dibujarLeyenda(grafica('gExtra', {
        eje: estado.ejeE, hMax: eje.max, pasoH: eje.pasoH, rotulo: [['E', true], [' / J', false]], color: COL.tinta, porTiempo: g === 'Et',
        rotuloH: g === 'Et' ? undefined : g === 'Ey' ? [['y', true], [' / m', false]] : [['s', true], [' / m', false]],
        curvas, cursor: g === 'Et' ? { t } : { t: fx(e) }, ...leyendasLinea('gExtra', rot)
      }));
      return;
    }
    if (g === 'Pt') {
      const pts = serie(M, e => e.t, e => e.P), pe = serie(M, e => e.t, e => e.Pe);
      const Pmax = Math.max(...pe.map(p => p[1]), 1e-6);
      dibujarLeyenda(grafica('gExtra', {
        eje: ejeLindo(0, Pmax * 1.08), hMax: estado.ejeT.max, pasoH: estado.ejeT.pasoH, rotulo: [['P', true], [' / W', false]], color: COL.tinta, porTiempo: true,
        curvas: [{ puntos: pe, color: F.Eelec.color, alfa: 0.25 }, { puntos: pe, color: F.Eelec.color, hasta: t }, { puntos: pts, color: Es.FZ.FT.color, alfa: 0.25 }, { puntos: pts, color: Es.FZ.FT.color, hasta: t }],
        cursor: { t }, ...leyendasLinea('gExtra', [[[['eléctrica', false]], F.Eelec.texto], [[['P', true], [' = ', false], ['F', true], ['T', false, true], ['v', true], [' (cuerda)', false]], Es.FZ.FT.color]])
      }));
      return;
    }
    // F–s: fuerza del resorte o de la cuerda frente a la posición; el área sombreada es el trabajo
    const motor = sol.montaje === 'motor';
    const fy = motor ? (e) => e.FT : (e) => e.Fres;
    const col = motor ? Es.FZ.FT.color : Es.FZ.FH.color;
    let lst = M, lstH = hasta, sMin, sMax;
    if (motor) { lst = M.filter(e => e.fase !== 'llegada' && e.t > 0); lstH = lst.filter(e => e.t <= t); sMin = 0; sMax = En.MOTOR.L; }
    else { const sC = sol.geo.sC; lst = M.filter(e => e.s <= sC + 1e-9 && e.t <= (sol.piezas.find(p => Math.abs(p.s0 - sC) < 1e-12 && p.sigma > 0) || { t0: sol.tFin }).t0 + 1e-9); lstH = lst.filter(e => e.t <= t); sMin = sol.geo.sIni - 0.02; sMax = sC + 0.04; }
    const Fmax = Math.max(...lst.map(fy), 1e-6);
    const ejeX = motor ? estado.ejeS : { max: sMax, pasoH: { mayor: 0.02, menor: 0.01 } };
    const pts = lst.map(e => [e.s, fy(e)]);
    const ptsH = lstH.map(e => [e.s, fy(e)]);
    const G = grafica('gExtra', {
      eje: ejeLindo(0, Fmax * 1.12), hMax: ejeX.max, hMin: motor ? 0 : Math.floor(sMin * 50) / 50, pasoH: ejeX.pasoH,
      rotulo: [['F', true], [motor ? 'T' : 'H', false, true], [' / N', false]], color: col, rotuloH: [['s', true], [' / m', false]],
      fmtH: motor ? undefined : (x) => numero(x, 2),
      curvas: [{ puntos: pts, color: col, alfa: 0.25 }, { puntos: ptsH, color: col }]
    });
    if (G && estado.ver.area && ptsH.length > 1) {
      const ctx = $('gExtra').getContext('2d');
      ctx.save(); ctx.globalAlpha = 0.22; ctx.fillStyle = col;
      ctx.beginPath(); ctx.moveTo(G.X(ptsH[0][0]), G.Y(0));
      for (const p of ptsH) ctx.lineTo(G.X(p[0]), G.Y(p[1]));
      ctx.lineTo(G.X(ptsH[ptsH.length - 1][0]), G.Y(0)); ctx.closePath(); ctx.fill(); ctx.restore();
      const e = sol.estado(t), W = motor ? e.W.cuerda : 0.5 * sol.cfg.k * sol.cfg.dx * sol.cfg.dx - (e.s < sol.geo.sC ? e.Ee : 0);
      Gr.textoRico(ctx, [['área = ', false], ['W', true], [' = ' + nJ(motor ? W : areaResorte(e)) + ' J', false]], (G.x0 + G.x1) / 2, G.y0 + 14, 13, col, 'center', true);
      void W;
    }
  }
  // trabajo hecho por el resorte desde la salida hasta ahora (solo durante el primer disparo)
  function areaResorte(e) {
    const c = estado.sol.cfg, sC = estado.sol.geo.sC;
    const comp = Math.max(0, sC - Math.min(e.s, sC));
    return 0.5 * c.k * (c.dx * c.dx - comp * comp);
  }
  // Leyenda en una fila (o dos, si no cabe) a la derecha del rótulo del eje: se dibuja después de la gráfica
  function leyendasLinea(id, rot) {
    const cv = $(id), w = cv.getBoundingClientRect().width, ctx = cv.getContext('2d');
    const anchos = rot.map(r => Gr.medirRico(ctx, r[0], 13, true) + 14);
    const disp = w - 70;
    const filas = [[]]; let usado = 0;
    rot.forEach((r, i) => { if (usado + anchos[i] > disp && filas[filas.length - 1].length) { filas.push([]); usado = 0; } filas[filas.length - 1].push([r, anchos[i]]); usado += anchos[i]; });
    leyendaPendiente = { id, filas };
    return { extraArr: 17 * (filas.length - 1) + 4 };
  }
  let leyendaPendiente = null;
  function dibujarLeyenda(G) {
    const L = leyendaPendiente; leyendaPendiente = null;
    if (!L || !G) return;
    const cv = $(L.id), ctx = cv.getContext('2d'), w = cv.getBoundingClientRect().width;
    L.filas.forEach((fila, i) => {
      let x = w - 4;
      const y = G.y0 - 9 - 17 * (L.filas.length - 1 - i) - 4;
      for (let j = fila.length - 1; j >= 0; j--) { const [r, an] = fila[j]; Gr.textoRico(ctx, r[0], x, y, 13, r[1], 'right', true); x -= an; }
    });
  }

  function sankey() {
    const sol = estado.sol, e = sol.estado(estado.t), m = sol.montaje, c = sol.cfg, fo = fz();
    let entrada, titulo = 'Sankey: ¿dónde está la energía ahora?', rendimiento = null;
    if (m === 'pista') entrada = c.salida === 'resorte' ? { k: 'Ee', val: sol.E0, nombre: 'elástica inicial' } : { k: 'Ep', val: sol.E0, nombre: 'gravitatoria inicial' };
    else if (m === 'vertical') entrada = { k: 'Ek', val: sol.E0, nombre: 'cinética inicial' };
    else {
      entrada = { k: 'Eelec', val: e.Eelec, nombre: 'eléctrica' };
      titulo = 'Sankey: energía recibida hasta ahora';
      if (e.fase === 'llegada') { rendimiento = e.Ep / e.Eelec; titulo = 'Sankey del viaje completo'; }
    }
    const salidas = fo.formas.map(k => ({ k, val: e[k] })).concat(fo.termicas.map(k => ({ k, val: e[k], disipada: true })));
    Es.dibujarSankey($('gSankey'), { entrada, salidas, ref: estado.ref, titulo, rendimiento, oculta: ocForma, vacio: 'El motor todavía no recibe energía.' });
  }

  function dibujarTodo() {
    const sol = estado.sol, e = sol.estado(estado.t), m = sol.montaje;
    let fin = null;
    if (m === 'pista' && sol.tReposo !== null && estado.t >= sol.tReposo - 1e-9) fin = 'El carrito se detuvo';
    if (m === 'vertical' && estado.t >= sol.tFin - 1e-9) fin = 'Vuelve al punto de lanzamiento';
    if (m === 'motor' && e.fase === 'llegada') fin = 'Llegó: el freno lo sujeta';
    Es.dibujarEscena($('escena'), { sol, est: e, ver: estado.ver, jugando: estado.jugando, fin, oc });
    const fo = fz();
    Es.dibujarBarras($('gBarras'), { est: e, ref: estado.ref, formas: fo.formas, termicas: fo.termicas, electrica: fo.electrica, lineaRef: m === 'motor' ? undefined : sol.E0, oculta: ocForma });
    sankey();
    dibujarExtra();
    $('valT').innerHTML = `${v_('t')} = ${numero(estado.t, 2)} s`;
    lecturas(e);
    actualizarBoton();
  }

  /* ---------- Lecturas ---------- */
  function lecturas(e) {
    const sol = estado.sol, m = sol.montaje, c = sol.cfg, fo = fz();
    const fila = (cls, th, v, u, ocultar) => `<tr class="${cls}"><th>${th}</th><td>${ocultar ? '?' : v}</td><td class="u">${u}</td></tr>`;
    let h = '';
    if (m === 'vertical') h += fila('c-pos', `${v_('y')} <small>altura</small>`, n2(e.y), 'm', oc('alt'));
    else h += fila('c-pos', `${v_('s')} <small>posición en la pista</small>`, n2(e.s), 'm', oc('alt'));
    h += fila('c-vel', `${v_('v')} <small>velocidad</small>`, n2(e.v), 'm s⁻¹', oc('cin'));
    h += fila('c-ek', `${sub('E', 'k')} <small>= ½${v_('mv')}²</small>`, nJ(e.Ek), 'J', oc('cin'));
    h += fila('c-ep', `${sub('E', 'p')} <small>= ${v_('mg')}${m === 'motor' ? 'Δ' : ''}${v_('h')}</small>`, nJ(e.Ep), 'J', oc('alt'));
    if (fo.formas.includes('Ee')) h += fila('c-ee', `${sub('E', 'H')} <small>= ½${v_('k')}Δ${v_('x')}²</small>`, nJ(e.Ee), 'J', oc('elas'));
    for (const k of fo.termicas) h += fila('c-term', `${F[k].nombre.replace('térmica ', 'térmica<br><small>')}${F[k].nombre.includes('(') ? '</small>' : ''}`, nJ(e[k]), 'J', oc('term'));
    h += fila('c-total', `<b>total</b>`, nJ(e.total), 'J', oc('elas'));
    if (m === 'motor') {
      h += fila('c-ft', `${sub('F', 'T')} <small>cuerda</small>`, n2(e.FT), 'N', oc('pot'));
      h += fila('c-ft', `${v_('P')} <small>= ${sub('F', 'T')}${v_('v')}</small>`, n2(e.P), 'W', oc('pot'));
      h += fila('c-elec', `potencia eléctrica`, n2(e.Pe), 'W', oc('pot'));
      h += fila('c-elec', `eléctrica recibida`, nJ(e.Eelec), 'J', oc('pot'));
    }
    $('tablaLecturas').innerHTML = h;
    // trabajos
    const W = e.W, filas = [['peso', sub('W', 'g') + ' <small>peso</small>', W.peso], ['normal', `${sub('W', 'N')} <small>normal</small>`, W.normal]];
    if (m !== 'vertical' || false) filas.push(['roz', `${sub('W', 'f')} <small>rozamiento</small>`, W.roz]);
    if (m === 'vertical') { filas.splice(1, 1); if (c.aire) filas.push(['aire', `${sub('W', 'd')} <small>aire</small>`, W.aire]); }
    if (m === 'pista' && c.salida === 'resorte') filas.push(['resorte', `${sub('W', 'H')} <small>resorte</small>`, W.resorte]);
    if (m === 'pista') filas.push(['tope', `${v_('W')} <small>topes</small>`, W.tope]);
    if (m === 'motor') filas.push(['cuerda', `${sub('W', 'T')} <small>cuerda</small>`, W.cuerda]);
    const suma = W.peso + W.normal + W.roz + W.resorte + W.tope + W.aire + W.cuerda;
    const e0 = sol.estado(0);
    let t = filas.map(([, th, v]) => fila('', th, nJ(v), 'J')).join('');
    t += fila('c-suma', `<b>suma</b> <small>Σ${v_('W')}</small>`, nJ(suma), 'J');
    t += fila('c-ek', `Δ${sub('E', 'k')}`, nJ(e.Ek - e0.Ek), 'J');
    $('tablaTrabajos').innerHTML = oc('trab') ? `<tr><td class="oculto-txt">Se muestra al resolver la pregunta.</td></tr>` : t;

    // estado
    const ec = $('estadoEnergia');
    let txt = '', cls = 'desliza';
    if (m === 'pista') {
      if (e.fase === 'reposo') { txt = 'En reposo: ya no cambia ninguna energía.'; cls = 'reposo'; }
      else if (estado.t === 0) { txt = c.salida === 'resorte' ? 'El resorte está comprimido: toda la energía es elástica.' : 'En reposo en lo alto de la rampa: toda la energía es potencial gravitatoria.'; cls = 'reposo'; }
      else if (e.fase === 'resorte') txt = e.v >= 0 ? 'El resorte empuja: la energía elástica pasa a cinética.' : 'El carrito comprime el resorte: la cinética pasa a elástica.';
      else if (e.fase === 'bajada') txt = e.v >= 0 ? 'Baja por la rampa: la potencial gravitatoria pasa a cinética.' : 'Sube por la rampa: la cinética pasa a potencial gravitatoria.';
      else if (e.fase === 'subida') txt = e.v >= 0 ? 'Sube por la rampa: la cinética pasa a potencial gravitatoria.' : 'Baja por la rampa: la potencial gravitatoria pasa a cinética.';
      else txt = c.mu > 0 ? 'Tramo horizontal: el rozamiento convierte cinética en térmica.' : 'Tramo horizontal sin rozamiento: la energía cinética no cambia.';
      if (c.mu > 0 && e.fase !== 'reposo' && estado.t > 0 && e.fase !== 'horizontal') txt += ' Parte se disipa como térmica.';
    } else if (m === 'vertical') {
      if (estado.t === 0) { txt = 'Sale con toda su energía como cinética.'; cls = 'reposo'; }
      else if (estado.t >= sol.tFin - 1e-9) { txt = c.aire ? 'Vuelve con menos rapidez: parte de la energía se disipó en el aire.' : 'Vuelve con la misma rapidez con la que salió.'; cls = 'reposo'; }
      else if (Math.abs(estado.t - sol.tCumbre) < 0.02) txt = 'En la cumbre: v = 0 y toda la energía mecánica es potencial gravitatoria.';
      else txt = e.v > 0 ? 'Sube: la cinética pasa a potencial gravitatoria.' : 'Baja: la potencial gravitatoria pasa a cinética.';
      if (c.aire && estado.t > 0 && estado.t < sol.tFin) txt += ' El aire disipa energía todo el tiempo.';
    } else {
      txt = { arranque: 'Arranca: la cuerda tira más que lo que frenan el peso y el rozamiento; crecen la cinética y la potencial.', constante: 'Sube a rapidez constante: el trabajo de la cuerda pasa a potencial gravitatoria y térmica.', frenado: 'Frena: la cuerda tira menos; la cinética también pasa a potencial gravitatoria.', llegada: 'Llegó: el freno del motor lo sujeta.' }[e.fase];
      if (estado.t === 0) txt = 'Listo para subir: el motor todavía no recibe energía.';
      cls = e.fase === 'llegada' || estado.t === 0 ? 'reposo' : 'desliza';
    }
    ec.className = 'estado-roz ' + cls; ec.innerHTML = txt;
    $('notaEnergia').innerHTML = m === 'pista'
      ? `La normal no hace trabajo: siempre es perpendicular al movimiento. El total no cambia: la energía que «se pierde» pasa a térmica.`
      : m === 'vertical' ? (c.aire ? `Arrastre ${sub('F', 'd')} = ${v_('C')}${v_('v')}², con ${v_('C')} = ${numero(En.C_AIRE, 3)} kg m⁻¹ (la misma pelota para cualquier masa).` : 'Sin aire, solo el peso hace trabajo: la energía mecánica se conserva.')
        : `${sub('E', 'p')} se mide desde la salida. Rendimiento del sistema = ${sub('E', 'p')} ganada / energía eléctrica recibida.`;
  }

  /* ---------- Reproducción ---------- */
  let ultimoT = null;
  function cuadro(ahora) {
    if (!estado.jugando) { ultimoT = null; return; }
    const fin = estado.sol.tFin;
    if (ultimoT !== null) {
      estado.t = Math.min(fin, estado.t + Math.min(0.05, (ahora - ultimoT) / 1000) * estado.rapidez);
      if (estado.t >= fin) estado.jugando = false;
    }
    ultimoT = ahora;
    dibujarTodo();
    if (estado.jugando) requestAnimationFrame(cuadro); else { ultimoT = null; dibujarTodo(); }
  }
  function actualizarBoton() {
    const fin = estado.t >= estado.sol.tFin - 1e-9, bloq = bloqueado();
    for (const id of ['btnPlay', 'btnAdelante', 'barraTiempo']) $(id).disabled = bloq;
    $('reproduccion').classList.toggle('bloqueada', bloq);
    $('reproduccion').title = bloq ? 'Responde primero la pregunta; después pulsa «Empezar» para comprobarlo.' : '';
    $('btnPlay').setAttribute('aria-label', estado.jugando ? 'Pausar' : 'Empezar');
    $('txtPlay').textContent = estado.jugando ? 'Pausar' : (fin && estado.t > 0 ? 'Repetir' : estado.t > 0 ? 'Seguir' : 'Empezar');
    $('icoPlay').hidden = estado.jugando; $('icoPausa').hidden = !estado.jugando;
    $('barraTiempo').value = estado.t;
  }
  function reproducir() {
    if (bloqueado()) return;
    if (estado.t >= estado.sol.tFin - 1e-9) estado.t = 0;
    if (!estado.jugando) { estado.jugando = true; ultimoT = null; requestAnimationFrame(cuadro); }
    dibujarTodo();
  }
  function pausar() { estado.jugando = false; if (estado.sol) actualizarBoton(); }
  function irA(t) { if (bloqueado() && t > 0) t = 0; estado.t = Math.min(estado.sol.tFin, Math.max(0, t)); dibujarTodo(); }
  $('btnPlay').addEventListener('click', () => (estado.jugando ? (pausar(), dibujarTodo()) : reproducir()));
  $('btnReiniciar').addEventListener('click', () => { pausar(); irA(0); });
  $('btnAtras').addEventListener('click', () => { pausar(); irA(estado.t - 0.05); });
  $('btnAdelante').addEventListener('click', () => { pausar(); irA(estado.t + 0.05); });
  $('barraTiempo').addEventListener('input', (e) => { pausar(); irA(Number(e.target.value)); });
  $('rapidez').addEventListener('change', (e) => { estado.rapidez = Number(e.target.value); });

  /* ---------- Controles ---------- */
  function texto(c, x) { if (c.tipo === 'opciones') return ''; const u = c.unidad; return numero(x, c.dec) + (u === '%' ? ' %' : u === '°' ? '°' : u ? ' ' + u : ''); }
  function construirControles() {
    const par = P(), m = estado.montaje;
    $('controles').innerHTML = CONTROLES.map(c => {
      if (c.tipo === 'opciones') return `<div class="opciones-ctl" id="g-${c.id}"><label for="c-${c.id}">${lbl(c, m)}</label><select id="c-${c.id}">${c.opciones(m).map(o => `<option value="${o[0]}"${o[0] === par[c.id] ? ' selected' : ''}>${o[1]}</option>`).join('')}</select></div>`;
      const x = par[c.id] === undefined ? val(c.min, m) : par[c.id];
      return `<div class="deslizador ${c.cls || ''}" id="g-${c.id}"${c.ayuda ? ` title="${c.ayuda}"` : ''}><div class="fila"><label for="c-${c.id}">${lbl(c, m)}</label><output id="o-${c.id}">${texto(c, x)}</output></div>
        <input type="range" id="c-${c.id}" min="${val(c.min, m)}" max="${val(c.max, m)}" step="${val(c.paso, m)}" value="${x}"></div>`;
    }).join('');
    for (const c of CONTROLES) $('c-' + c.id).addEventListener(c.tipo === 'opciones' ? 'change' : 'input', () => alCambiar(c));
    visibilidad();
  }
  function visibilidad() {
    const par = P(), m = estado.montaje;
    for (const c of CONTROLES) $('g-' + c.id).hidden = c.vis ? !c.vis(par, m) : false;
    const opciones = GRAFS[m](par);
    if (!opciones.some(o => o[0] === estado.graf[m])) estado.graf[m] = 'Et';
    $('selectorGraf').innerHTML = opciones.map(([k, txt]) => {
      const [a, b] = txt.split('–');
      return `<button class="boton mini${estado.graf[m] === k ? ' activo' : ''}" data-graf="${k}" aria-pressed="${estado.graf[m] === k}"><span>${v_(a)}–${v_(b)}</span></button>`;
    }).join('');
    $('selectorGraf').querySelectorAll('.boton').forEach(b => b.addEventListener('click', () => { estado.graf[estado.montaje] = b.dataset.graf; visibilidad(); dibujarTodo(); }));
    $('grupoArea').hidden = estado.graf[m] !== 'Fs';
    $('aviso').textContent = estado.aviso;
  }
  function avisos() {
    const p = P(), m = estado.montaje, g = En.G;
    estado.aviso = '';
    if (m !== 'pista') return;
    if (p.salida === 'rampa' && Math.tan(p.thA * En.RAD) <= p.mu) estado.aviso = 'Con este rozamiento el carrito no arranca en la rampa: aumenta el ángulo o baja μ.';
    else if (p.salida === 'resorte' && p.k * p.dx <= p.mu * p.m * g) estado.aviso = 'El resorte no vence el rozamiento: el carrito no arranca.';
    else {
      const hTope = (En.PISTA.LB - En.L_CARRO / 2) * Math.sin(p.thB * En.RAD);
      if (En.alturaSinRoz(p) > hTope + 1e-9) estado.aviso = 'Tiene energía para pasar del final de la rampa de subida: chocará con el tope.';
    }
  }
  function alCambiar(c) {
    const par = P(), el = $('c-' + c.id), m = estado.montaje;
    const paso = val(c.paso, m);
    const x = c.tipo === 'opciones' ? el.value : Number((Math.round(Number(el.value) / paso) * paso).toFixed(4));
    if (x === par[c.id]) return;
    pausar();
    par[c.id] = x;
    if (c.tipo !== 'opciones') $('o-' + c.id).textContent = texto(c, x);
    avisos(); visibilidad(); recalcular(); dibujarTodo();
  }
  function marcarMontaje() {
    document.querySelectorAll('#escenas .nivel').forEach(b => { const a = b.dataset.montaje === estado.montaje; b.classList.toggle('activo', a); b.setAttribute('aria-pressed', String(a)); });
  }
  function ponerMontaje(m) {
    pausar();
    estado.montaje = m;
    marcarMontaje();
    avisos(); construirControles(); recalcular(); dibujarTodo();
  }
  document.querySelectorAll('#escenas .nivel').forEach(b => b.addEventListener('click', () => ponerMontaje(b.dataset.montaje)));
  for (const [id, k] of [['chkValores', 'valores'], ['chkFuerzas', 'fuerzas'], ['chkHuellas', 'huellas'], ['chkArea', 'area']]) {
    $(id).checked = estado.ver[k];
    $(id).addEventListener('change', (e) => { estado.ver[k] = e.target.checked; dibujarTodo(); });
  }
  // clic y arrastre en las gráficas con eje de tiempo para ir a un instante
  (function () {
    const cv = $('gExtra'); let abajo = false;
    const ir = (e) => {
      const g = geo.gExtra; if (!g) return;
      const r = cv.getBoundingClientRect();
      irA(Gr.geometria(r.width, r.height, g.eje, g.hMax, false, g.extraArr, g.hMin).T(e.clientX - r.left));
    };
    cv.addEventListener('pointerdown', (e) => { if (!geo.gExtra) return; abajo = true; cv.setPointerCapture(e.pointerId); pausar(); ir(e); });
    cv.addEventListener('pointermove', (e) => { if (abajo) ir(e); });
    cv.addEventListener('pointerup', () => { abajo = false; });
    cv.addEventListener('pointercancel', () => { abajo = false; });
  })();
  document.addEventListener('keydown', (e) => {
    const tag = (e.target.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'select' || tag === 'button' || tag === 'summary') return;
    if (e.code === 'Space') { e.preventDefault(); estado.jugando ? (pausar(), dibujarTodo()) : reproducir(); }
    else if (e.key === 'ArrowRight') { pausar(); irA(estado.t + 0.05); }
    else if (e.key === 'ArrowLeft') { pausar(); irA(estado.t - 0.05); }
  });

  /* ---------- Niveles con preguntas guiadas ---------- */
  NV.NIVELES.forEach((_, i) => { estado.preg[i + 1] = 0; });
  function ponerVer(ver) {
    estado.ver.fuerzas = !!(ver && ver.fuerzas); $('chkFuerzas').checked = estado.ver.fuerzas;
    estado.ver.huellas = false; $('chkHuellas').checked = false;
  }
  function cargarSituacion(id) {
    const sit = NV.SIT[id];
    pausar();
    estado.montaje = sit.montaje;
    estado.par[sit.montaje] = Object.assign({}, INICIAL[sit.montaje], sit.par);
    estado.graf[sit.montaje] = sit.graf || 'Et';
    estado.sit = id;
    ponerVer({ fuerzas: sit.fuerzas });
    marcarMontaje(); avisos(); construirControles(); recalcular(); dibujarTodo();
  }
  function pintarNiveles() {
    $('niveles').innerHTML = NV.NIVELES.map((nv, i) => `<button class="nivel${estado.modo === i + 1 ? ' activo' : ''}" data-modo="${i + 1}" aria-pressed="${estado.modo === i + 1}" title="${nv.nombre}"><b>Nivel ${i + 1}</b> ${nv.corto}</button>`).join('') +
      `<button class="nivel libre${estado.modo === 0 ? ' activo' : ''}" data-modo="0" aria-pressed="${estado.modo === 0}">Laboratorio libre</button>`;
    document.querySelectorAll('#niveles .nivel').forEach(b => b.addEventListener('click', () => ponerModo(Number(b.dataset.modo))));
  }
  function ponerModo(m) {
    pausar();
    estado.modo = m;
    pintarNiveles();
    $('escenas').hidden = m !== 0;
    $('guia').hidden = m === 0;
    if (m === 0) { estado.sit = null; $('ajustes').open = true; ponerMontaje(estado.montaje); return; }
    irPregunta(estado.preg[m], true);
  }
  function irPregunta(i, forzar) {
    const nv = NV.NIVELES[estado.modo - 1];
    i = Math.max(0, Math.min(nv.preguntas.length - 1, i));
    estado.preg[estado.modo] = i;
    const q = nv.preguntas[i];
    if (forzar || q.sit !== estado.sit) cargarSituacion(q.sit);
    else { visibilidad(); dibujarTodo(); }
    $('ajustes').open = !!q.ajustes || window.innerWidth >= 900;
    pintarGuia();
  }
  function pintarGuia() {
    const nv = NV.NIVELES[estado.modo - 1], i = estado.preg[estado.modo], q = nv.preguntas[i], r = estado.resp[clave()] || {};
    $('guiaNum').textContent = `${nv.nombre} · ${i + 1} de ${nv.preguntas.length}`;
    $('guiaPuntos').innerHTML = nv.preguntas.map((_, j) => {
      const rj = estado.resp[`${estado.modo}-${j}`];
      return `<button class="${j === i ? 'actual' : ''}${rj && rj.bien ? ' bien' : ''}" data-i="${j}" aria-label="Pregunta ${j + 1}${rj && rj.bien ? ' (resuelta)' : ''}"></button>`;
    }).join('');
    $('guiaPuntos').querySelectorAll('button').forEach(b => b.addEventListener('click', () => irPregunta(Number(b.dataset.i))));
    $('guiaSit').textContent = NV.SIT[q.sit].nombre;
    $('guiaTexto').innerHTML = q.texto + (bloqueado() ? '<p class="guia-aviso">Primero responde; después podrás pulsar «Empezar» para comprobarlo.</p>' : '');
    const corr = $('guiaCorr');
    if (q.tipo === 'opcion') {
      $('guiaResp').innerHTML = q.opciones.map((o, j) => {
        const cls = r.bien && o[1] ? ' bien' : (r.malas || []).includes(j) ? ' mal' : '';
        return `<button class="opc${cls}" data-j="${j}"${r.bien || cls ? ' disabled' : ''}>${o[0]}</button>`;
      }).join('');
      $('guiaResp').querySelectorAll('.opc').forEach(b => b.addEventListener('click', () => elegir(Number(b.dataset.j))));
    } else {
      $('guiaResp').innerHTML = `<div class="guia-valor"><input id="guiaInput" inputmode="decimal" autocomplete="off" aria-label="Tu respuesta"${r.bien ? ' disabled' : ''} value="${r.texto || ''}">` +
        `<span>${q.unidad || ''}</span><button class="boton mini primario" id="guiaComprobar"${r.bien ? ' disabled' : ''}>Comprobar</button></div>`;
      $('guiaComprobar').addEventListener('click', comprobar);
      $('guiaInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') comprobar(); });
    }
    corr.hidden = !r.mensaje; corr.className = 'correccion ' + (r.clase || ''); corr.innerHTML = r.mensaje || '';
    const ver = $('guiaVerRes'); if (ver) ver.addEventListener('click', verResolucion);
    $('guiaAnt').disabled = i === 0; $('guiaSig').disabled = i === nv.preguntas.length - 1;
  }
  function trasResolver() { visibilidad(); dibujarTodo(); pintarGuia(); }
  function elegir(j) {
    const q = pregActual(), r = estado.resp[clave()] = estado.resp[clave()] || { malas: [] };
    if (q.opciones[j][1]) Object.assign(r, { bien: true, clase: 'bien', mensaje: `<b>¡Correcto!</b> ${q.explicacion}` });
    else { r.malas.push(j); Object.assign(r, { clase: 'pista', mensaje: `<b>No es así.</b> ${q.opciones[j][2]}` }); }
    trasResolver();
  }
  const leerNumero = (txt) => Number(txt.replace(/\s/g, '').replace(',', '.').replace('−', '-').replace('–', '-'));
  // Corrección de un valor (también la usan las pruebas): con «medir», la respuesta sale de la simulación
  function corregir(q, par, x, sol) {
    const med = q.medir ? q.medir(sol) : null;
    const correcta = med ? med.valor : q.respuesta(par), tol = q.tol || 0.02;
    const cerca = (a, b) => Math.abs(a - b) <= (q.tolAbs || 0) + tol * Math.abs(b) + 1e-9;
    if (cerca(x, correcta)) return { bien: true };
    const err = (q.errores || []).find(er => cerca(x, er.valorMedido ? er.valorMedido(med) : er.valor(par)));
    if (err) return { bien: false, texto: err.texto };
    if (Math.abs(correcta) > 1e-9 && Math.abs(x + correcta) <= 0.02 * Math.abs(correcta)) return { bien: false, texto: 'El valor está bien; revisa el signo.' };
    if (Math.abs(correcta) > 1e-9 && [1000, 0.001, 100, 0.01].some(f => Math.abs(x - correcta * f) <= 0.02 * Math.abs(correcta * f))) return { bien: false, texto: 'Revisa las unidades: el resultado va en ' + (q.unidad || 'las unidades del SI') + '.' };
    return { bien: false, texto: q.pista };
  }
  const resolucion = (q) => q.resolucion(P(), q.medir ? q.medir(estado.sol) : undefined);
  function comprobar() {
    const q = pregActual(), r = estado.resp[clave()] = estado.resp[clave()] || { intentos: 0 };
    const txt = $('guiaInput').value.trim(); r.texto = txt;
    const x = leerNumero(txt);
    if (!txt || !isFinite(x)) { Object.assign(r, { clase: 'pista', mensaje: 'Escribe un número (con coma o punto decimal).' }); pintarGuia(); return; }
    const res = corregir(q, P(), x, estado.sol);
    if (res.bien) Object.assign(r, { bien: true, clase: 'bien', mensaje: `<b>¡Correcto!</b><br>${resolucion(q)}` });
    else {
      r.intentos = (r.intentos || 0) + 1;
      Object.assign(r, { clase: 'pista', mensaje: `<b>Todavía no.</b> ${res.texto}` + (r.intentos >= 2 ? '<br><button class="boton mini" id="guiaVerRes">Ver resolución</button>' : '') });
    }
    trasResolver();
  }
  function verResolucion() {
    const q = pregActual(), r = estado.resp[clave()];
    Object.assign(r, { vista: true, clase: 'solucion', mensaje: resolucion(q) });
    trasResolver();
  }
  $('guiaAnt').addEventListener('click', () => irPregunta(estado.preg[estado.modo] - 1));
  $('guiaSig').addEventListener('click', () => irPregunta(estado.preg[estado.modo] + 1));
  $('guiaReiniciar').addEventListener('click', () => { if (estado.sit) { cargarSituacion(estado.sit); pintarGuia(); } });

  /* ---------- Pestañas ---------- */
  function mostrarParte(parte) {
    document.querySelectorAll('.pestanas [role="tab"]').forEach(x => x.setAttribute('aria-selected', String(x.dataset.panel === parte)));
    $('panel-visor').hidden = parte !== 'explorar';
    $('panel-construir').hidden = parte !== 'construir';
    $('panel-practicar').hidden = parte !== 'practicar';
    if (parte === 'explorar') dibujarTodo(); else pausar();
    if (parte === 'construir' && window.ConstruirEnergiaUI) window.ConstruirEnergiaUI.mostrar();
    if (parte === 'practicar' && window.PracticarEnergiaUI) window.PracticarEnergiaUI.mostrar();
  }
  document.querySelectorAll('.pestanas [role="tab"]').forEach(tab => tab.addEventListener('click', () => { if (!tab.disabled) mostrarParte(tab.dataset.panel); }));
  // Desde Construir: abrir el montaje de una situación en el laboratorio libre
  function abrirLaboratorio(cfg) {
    mostrarParte('explorar');
    ponerModo(0);
    const m = cfg.montaje;
    if (m === 'pista') estado.par.pista = Object.assign({}, INICIAL.pista, { salida: cfg.salida, m: cfg.m, h: cfg.h, thA: cfg.thA, thB: cfg.thB, mu: cfg.mu, k: cfg.k, dx: cfg.dx });
    else if (m === 'vertical') estado.par.vertical = Object.assign({}, INICIAL.vertical, { m: cfg.m, u: cfg.u, aire: cfg.aire ? 'si' : 'no' });
    else estado.par.motor = Object.assign({}, INICIAL.motor, { m: cfg.m, th: cfg.th, mu: cfg.mu, v: cfg.v, eta: Math.round(cfg.eta * 100) });
    ponerMontaje(m);
    window.scrollTo(0, 0);
  }

  // ---------- Inicio ----------
  pintarNiveles();
  ponerModo(1);
  new ResizeObserver(() => dibujarTodo()).observe(document.querySelector('.taller'));
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(dibujarTodo);
  window.__simEnergia = { abrirLaboratorio, mostrarParte, estado, irA, dibujarTodo, recalcular, P, ponerMontaje, reproducir, pausar, alCambiar, construirControles, ponerModo, irPregunta, cargarSituacion, elegir, verResolucion, corregir, oc, bloqueado };
})();
