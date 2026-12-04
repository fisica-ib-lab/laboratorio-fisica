/* Simulación A.2 · Choques, impulso y cantidad de movimiento — Explorar (niveles con preguntas guiadas y laboratorio libre).
   La física sale de comun/choques.js; el dibujo, de escena.js; los niveles y sus preguntas, de niveles.js. */

(function () {
  'use strict';
  const { numero } = window.Cinematica;
  const Ch = window.Choques;
  const Gr = window.Graficas, Es = window.ChoquesEscena, NV = window.NivelesChoques;
  const { COL } = Gr;
  const $ = (id) => document.getElementById(id);
  const v_ = (x) => `<span class="var">${x}</span>`;
  const sub = (x, s) => `${v_(x)}<sub>${s}</sub>`;
  const n2 = (x) => numero(x, 2);
  const n3 = (x) => numero(x, 3);
  const CA = Es.CAR.A.linea, CB = Es.CAR.B.linea;

  /* ---------- Controles ---------- */
  const TIPOS = {
    dos: [['elastico', 'Elástico (resorte)'], ['inelastico', 'Inelástico (goma)'], ['unidos', 'Quedan unidos (velcro)'], ['explosion', 'Explosión (émbolo)']],
    tope: [['elastico', 'Elástico (resorte)'], ['inelastico', 'Inelástico (goma)']],
    mesa: [['elastico', 'Elástico'], ['inelastico', 'Inelástico']],
    arena: [['elastico', '—']]
  };
  const es = (...m) => (p, mont) => m.includes(mont);
  const CONTROLES = [
    { id: 'tipo', tipo: 'opciones', rotulo: 'Choque', opciones: (m) => TIPOS[m], vis: (p, m) => m !== 'arena' },
    { id: 'rebote', tipo: 'rango', rotulo: 'Qué tan bien rebota', min: 10, max: 90, paso: 10, unidad: '%', dec: 0, vis: (p, m) => m !== 'arena' && p.tipo === 'inelastico',
      ayuda: 'Rapidez con que se separan, en % de la rapidez con que se acercaban' },
    { id: 'rigidez', tipo: 'opciones', rotulo: 'Rigidez', opciones: () => [['blando', 'blando'], ['medio', 'medio'], ['rigido', 'rígido']], vis: (p, m) => (m === 'dos' || m === 'tope') && p.tipo !== 'explosion' },
    { id: 'mA', tipo: 'rango', rotulo: (m) => m === 'arena' ? `Masa del carrito vacío ${sub('m', '0')}` : m === 'mesa' ? `Masa del disco A ${sub('m', 'A')}` : `Masa de A ${sub('m', 'A')}`, min: 0.25, max: 2, paso: 0.25, unidad: 'kg', dec: 2 },
    { id: 'mB', tipo: 'rango', rotulo: (m) => m === 'mesa' ? `Masa del disco B ${sub('m', 'B')}` : `Masa de B ${sub('m', 'B')}`, min: 0.25, max: 2, paso: 0.25, unidad: 'kg', dec: 2, vis: es('dos', 'mesa') },
    { id: 'uA', tipo: 'rango', rotulo: (m) => m === 'mesa' ? `Velocidad inicial de A ${sub('u', 'A')} (en x)` : `Velocidad inicial de A ${sub('u', 'A')}`, min: (m) => m === 'mesa' ? 0.1 : -1, max: 1, paso: 0.05, unidad: 'm s⁻¹', dec: 2, cls: 'c-vel', vis: (p, m) => !(m === 'dos' && p.tipo === 'explosion') },
    { id: 'uB', tipo: 'rango', rotulo: () => `Velocidad inicial de B ${sub('u', 'B')}`, min: -1, max: 1, paso: 0.05, unidad: 'm s⁻¹', dec: 2, cls: 'c-vel', vis: (p, m) => m === 'dos' && p.tipo !== 'explosion' },
    { id: 'E', tipo: 'rango', rotulo: 'Energía del émbolo', min: 0.05, max: 0.5, paso: 0.05, unidad: 'J', dec: 2, vis: (p, m) => m === 'dos' && p.tipo === 'explosion' },
    { id: 'R', tipo: 'rango', rotulo: 'Arena que cae en el carrito', min: 0.1, max: 0.5, paso: 0.05, unidad: 'kg s⁻¹', dec: 2, vis: es('arena') },
    { id: 'mantener', tipo: 'opciones', rotulo: 'Fuerza horizontal', opciones: () => [['libre', 'ninguna'], ['mano', 'una mano mantiene v']], vis: es('arena') },
    { id: 'b', tipo: 'rango', rotulo: () => `Parámetro de impacto ${v_('b')}`, min: -9, max: 9, paso: 0.5, unidad: 'cm', dec: 1, vis: es('mesa'),
      ayuda: 'Distancia entre la recta por la que va A y el centro de B (0 = choque de frente)' }
  ];
  const lbl = (c, m) => typeof c.rotulo === 'function' ? c.rotulo(m) : c.rotulo;
  const minimo = (c, m) => typeof c.min === 'function' ? c.min(m) : c.min;
  const BASE = { tipo: 'elastico', rebote: 50, rigidez: 'medio', mA: 0.5, mB: 0.5, uA: 0.5, uB: 0, E: 0.2, R: 0.25, mantener: 'libre', b: 5 };
  const INICIAL = { dos: Object.assign({}, BASE), tope: Object.assign({}, BASE), arena: Object.assign({}, BASE, { uA: 0.6 }), mesa: Object.assign({}, BASE, { uA: 0.6 }) };

  const VER0 = { valores: true, cm: false, huellas: false, area: false, media: false, comparar: false, graf3: 'p' };
  const estado = {
    montaje: 'dos', par: {}, roz: false, sol: null, t: 0, jugando: false, rapidez: 1, lenta: true,
    ver: Object.assign({}, VER0), aviso: '', puntos: null, otras: [],
    modo: 1, preg: {}, resp: {}, sit: null
  };
  for (const m in INICIAL) estado.par[m] = Object.assign({}, INICIAL[m]);
  const P = () => estado.par[estado.montaje];
  const cfgFisica = () => {
    const p = P();
    return { montaje: estado.montaje, tipo: p.tipo, mA: p.mA, mB: p.mB, uA: p.uA, uB: p.uB, e: p.tipo === 'elastico' ? 1 : p.rebote / 100, rigidez: p.rigidez, E: p.E,
      rozamiento: estado.roz && (estado.montaje === 'dos' || estado.montaje === 'tope'), R: p.R, mantener: p.mantener === 'mano', b: p.b / 100 };
  };
  const unCuerpo = () => estado.montaje === 'tope' || estado.montaje === 'arena';

  /* ---------- Pregunta activa: qué se oculta y si se puede reproducir ---------- */
  const pregActual = () => estado.modo ? NV.NIVELES[estado.modo - 1].preguntas[estado.preg[estado.modo] || 0] : null;
  const clave = () => `${estado.modo}-${estado.preg[estado.modo] || 0}`;
  const resuelta = () => { const r = estado.resp[clave()]; return !!(r && (r.bien || r.vista)); };
  function oculto(k) {
    const q = pregActual();
    return !!(q && q.oculta && q.oculta.includes(k) && q.sit === estado.sit && !resuelta());
  }
  const bloqueado = () => { const q = pregActual(); return !!(q && q.predecir && q.sit === estado.sit && !resuelta()); };
  // Instante desde el que se ocultan los datos del «después»
  const tOculto = () => estado.sol.t1 === null ? Infinity : estado.sol.t1;
  function ocultos(t) {
    const des = oculto('despues'), desA = oculto('despuesA'), imp = oculto('impulso'), fza = oculto('fuerza');
    const tarde = t > tOculto() + 1e-12;
    return { A: tarde && (des || desA), B: tarde && des, total: tarde && (des || desA), F: (des || imp || fza) && tarde, J: des || imp || desA, triangulo: des || desA };
  }

  /* ---------- Cálculo ---------- */
  function ejeLindo(min, max) {
    for (const paso of [0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500, 1000]) {
      const lo = Math.floor(min / paso + 1e-9) * paso, hi0 = Math.ceil(max / paso - 1e-9) * paso, hi = hi0 > lo ? hi0 : lo + paso;
      if ((hi - lo) / paso <= 5.001) return { min: lo, max: hi, mayor: paso, menor: paso / 2 };
    }
    return { min, max, mayor: (max - min) / 4, menor: (max - min) / 8 };
  }
  function ejeTiempo(Tf) {
    for (const [mayor, menor] of [[0.1, 0.05], [0.2, 0.1], [0.5, 0.1], [1, 0.5], [2, 1], [5, 1]])
      if (Tf / mayor <= 8) return { max: Math.max(mayor, Math.ceil(Tf / mayor - 1e-9) * mayor), pasoH: { mayor, menor } };
    return { max: Tf, pasoH: { mayor: Tf / 4, menor: Tf / 8 } };
  }
  function ventanaF(t1, t2) {
    const dur = t2 - t1, a = t1 - 0.3 * dur, b = t2 + 0.3 * dur;
    for (const paso of [0.001, 0.002, 0.005, 0.01, 0.02, 0.05, 0.1]) {
      const lo = Math.floor(a / paso) * paso, hi = Math.ceil(b / paso) * paso;
      if ((hi - lo) / paso <= 6) return { min: Math.max(0, lo), max: hi, pasoH: { mayor: paso, menor: paso / 2 }, dec: Math.max(0, Math.round(-Math.log10(paso) + 0.3)) };
    }
    return { min: Math.max(0, a), max: b, pasoH: { mayor: dur / 4, menor: dur / 8 }, dec: 3 };
  }
  const rango = (arrs) => { let lo = 0, hi = 0; for (const a of arrs) for (const p of a) { lo = Math.min(lo, p[1]); hi = Math.max(hi, p[1]); } return [lo, hi]; };
  const conMargen = ([lo, hi]) => [lo - (lo < 0 ? 0.02 : 0), hi + 0.02];
  function muestrear(sol) {
    const tFin = sol.tFin, ts = [];
    for (let i = 0; i <= 500; i++) ts.push(tFin * i / 500);
    if (sol.t1 !== null && sol.t2 !== null && sol.t2 > sol.t1) for (let i = 0; i <= 400; i++) ts.push(sol.t1 + (sol.t2 - sol.t1) * i / 400);
    if (sol.t1 !== null) ts.push(sol.t1 - 1e-9, sol.t1 + 1e-9);
    if (sol.t2 !== null) ts.push(sol.t2 - 1e-9, sol.t2 + 1e-9);
    return ts.filter(t => t >= 0 && t <= tFin).sort((a, b) => a - b);
  }
  function recalcular() {
    const sol = Ch.simular(cfgFisica());
    estado.sol = sol; estado.t = 0;
    const m = estado.montaje, ts = muestrear(sol);
    const pts = { vA: [], vB: [], pA: [], pB: [], p: [], EkA: [], EkB: [], Ek: [], F: [], FA: [], m: [], pAy: [], pBy: [], py: [] };
    let vMax = 0, pMax = 0;
    for (const t of ts) {
      const e = sol.estado(t);
      pts.vA.push([t, e.vA]); pts.pA.push([t, e.pA]); pts.EkA.push([t, e.EkA]); pts.p.push([t, e.p]); pts.Ek.push([t, e.Ek]);
      if (!unCuerpo()) { pts.vB.push([t, e.vB]); pts.pB.push([t, e.pB]); pts.EkB.push([t, e.EkB]); }
      pts.F.push([t, e.F]); pts.FA.push([t, -e.F]);
      if (m === 'arena') pts.m.push([t, e.m]);
      if (m === 'mesa') { pts.pAy.push([t, e.P1[1]]); pts.pBy.push([t, e.P2[1]]); pts.py.push([t, e.P[1]]); }
      vMax = Math.max(vMax, Math.abs(e.vA), Math.abs(e.vB || 0)); pMax = Math.max(pMax, Math.abs(e.pA), Math.abs(e.pB), Math.abs(e.p));
    }
    estado.puntos = pts; estado.vMax = vMax; estado.pMax = pMax;
    // al predecir, ejes simétricos: el rango no debe delatar si algo cambia de sentido
    const sim = (r) => bloqueado() ? [-Math.max(-r[0], r[1]), Math.max(-r[0], r[1])] : r;
    estado.ejeV = ejeLindo(...conMargen(sim(rango([pts.vA, pts.vB]))));
    estado.ejeP = ejeLindo(...conMargen(sim(rango([pts.pA, pts.pB, pts.p]))));
    estado.ejeE = ejeLindo(0, rango([pts.Ek])[1] * 1.08 + 1e-3);
    estado.ejeT = ejeTiempo(sol.tFin);
    estado.ejeF = ejeLindo(-sol.Fmax * 1.12 - 1e-6, sol.Fmax * 1.12 + 1e-6);
    estado.vent = (m === 'dos' || m === 'tope') && sol.t1 !== null && sol.t2 !== null && sol.t2 > sol.t1 ? ventanaF(sol.t1, sol.t2) : null;
    if (m === 'arena') estado.ejeM = ejeLindo(0, rango([pts.m])[1] * 1.08);
    if (m === 'mesa') { const [lo, hi] = conMargen(rango([pts.pAy, pts.pBy, pts.py])); estado.ejePy = ejeLindo(Math.min(lo, -0.05), Math.max(hi, 0.05)); }
    // tres rigideces superpuestas (nivel 2)
    estado.otras = [];
    if (estado.ver.comparar && estado.vent && cfgFisica().tipo !== 'explosion') {
      const sg = m === 'tope' ? -1 : 1;
      for (const rig of ['blando', 'medio', 'rigido']) {
        if (rig === P().rigidez) continue;
        const s2 = Ch.simular(Object.assign(cfgFisica(), { rigidez: rig }));
        if (s2.t1 === null || s2.t2 === null) continue;
        const pts2 = [];
        for (let i = 0; i <= 300; i++) { const t = s2.t1 - 0.3 * (s2.t2 - s2.t1) + 1.6 * (s2.t2 - s2.t1) * i / 300; pts2.push([t, sg * s2.estado(t).F]); }
        estado.otras.push({ rig, sol: s2, pts: pts2 });
      }
      const todos = [sol].concat(estado.otras.map(o => o.sol)), Fm = Math.max(...todos.map(x => x.Fmax));
      estado.ejeF = ejeLindo(-Fm * 1.12, Fm * 1.12);
      estado.vent = ventanaF(Math.min(...todos.map(x => x.t1)), Math.max(...todos.map(x => x.t2)));
    }
    estado.antes = sol.t1 !== null ? sol.estado(Math.max(0, sol.t1 - 1e-9)) : sol.estado(0);
    $('barraTiempo').max = sol.tFin;
  }

  /* ---------- Dibujo ---------- */
  // Curvas: la fantasma (toda la medición, tenue) y la recorrida hasta t. Con datos ocultos, las dos se cortan en tOculto.
  function curvasDe(lista, t) {
    const r = [], prediccion = bloqueado();
    for (const c of lista) {
      if (!c.puntos.length) continue;
      const corte = c.oculta ? tOculto() : Infinity;
      const pts = corte < Infinity ? c.puntos.filter(p => p[0] <= corte) : c.puntos;
      // mientras se predice no se muestra la curva fantasma (daría la respuesta)
      if (!prediccion) r.push(Object.assign({}, c, { puntos: pts, alfa: 0.22 }));
      r.push(Object.assign({}, c, { puntos: pts, hasta: Math.min(t, corte) }));
    }
    return r;
  }
  function leyendas(id, rot) {
    const angosto = $(id).getBoundingClientRect().width < 380;
    if (!angosto) return { rotulos: rot, extraArr: rot.length > 1 ? 17 * (rot.length - 1) : 0 };
    return { rotulos: rot.concat([[[['', false]], COL.suave]]), extraArr: 17 * rot.length };
  }
  const geo = {};       // última geometría de cada gráfica (para hacer clic en ellas)
  function grafica(id, o) { geo[id] = o.vacio ? null : { eje: o.eje, hMax: o.hMax, hMin: o.hMin || 0, extraArr: o.extraArr || 0 }; return Gr.dibujarGrafica($(id), o); }
  const leyendaAB = (s) => [[['p', true], [s, false, true], [' total (gruesa)', false]], COL.tinta];

  function dibujarV() {
    const pts = estado.puntos, t = estado.t, uno = unCuerpo(), oc = ocultos(Infinity);
    if (estado.montaje === 'mesa') {
      grafica('gV', {
        eje: estado.ejeP, hMax: estado.ejeT.max, pasoH: estado.ejeT.pasoH, rotulo: [['p', true], ['x', false, true], [' / kg m s⁻¹', false]], color: Es.PCOL,
        curvas: curvasDe([{ puntos: pts.p, color: COL.tinta, ancho: 4.5, oculta: oc.total }, { puntos: pts.pA, color: CA, oculta: oc.A }, { puntos: pts.pB, color: CB, raya: [7, 4], oculta: oc.B }], t),
        cursor: { t }, ...leyendas('gV', [leyendaAB('x'), [[['A', false], ['  ·  ', false], ['B (raya)', false]], CB]])
      });
      return;
    }
    grafica('gV', {
      eje: estado.ejeV, hMax: estado.ejeT.max, pasoH: estado.ejeT.pasoH, rotulo: [['v', true], [' / m s⁻¹', false]], color: COL.vel,
      curvas: curvasDe([{ puntos: pts.vA, color: CA, oculta: oc.A }].concat(uno ? [] : [{ puntos: pts.vB, color: CB, raya: [7, 4], oculta: oc.B }]), t),
      cursor: { t }, ...leyendas('gV', [[[['v', true], ['A', false, true]], CA]].concat(uno ? [] : [[[['v', true], ['B', false, true], [' (raya)', false]], CB]]))
    });
  }
  function dibujarF() {
    const sol = estado.sol, cv = $('gF'), m = estado.montaje, t = estado.t, pts = estado.puntos, oc = ocultos(Infinity);
    if (m === 'mesa') {
      grafica('gF', {
        eje: estado.ejePy, hMax: estado.ejeT.max, pasoH: estado.ejeT.pasoH, rotulo: [['p', true], ['y', false, true], [' / kg m s⁻¹', false]], color: Es.PCOL,
        curvas: curvasDe([{ puntos: pts.py, color: COL.tinta, ancho: 4.5, oculta: oc.total }, { puntos: pts.pAy, color: CA, oculta: oc.A }, { puntos: pts.pBy, color: CB, raya: [7, 4], oculta: oc.B }], t),
        cursor: { t }, ...leyendas('gF', [leyendaAB('y'), [[['A', false], ['  ·  ', false], ['B (raya)', false]], CB]])
      });
      return;
    }
    if (m === 'arena') {
      grafica('gF', {
        eje: estado.ejeM, hMax: estado.ejeT.max, pasoH: estado.ejeT.pasoH, rotulo: [['m', true], [' / kg', false]], color: COL.tinta,
        curvas: curvasDe([{ puntos: pts.m, color: '#8C6A2E' }], t), cursor: { t },
        ...leyendas('gF', [[[['masa de carrito + arena', false]], '#8C6A2E']])
      });
      return;
    }
    const tope = m === 'tope';
    if (!estado.vent) {
      grafica('gF', { eje: { min: -1, max: 1, mayor: 0.5, menor: 0.25 }, hMax: 1, pasoH: { mayor: 0.2, menor: 0.1 }, rotulo: [['F', true], [' / N', false]],
        vacio: sol.t1 === null ? (tope ? 'No hay choque:\nel carrito no llega al tope' : 'No hay choque:\nlos carritos no se alcanzan') : 'El choque no termina\nantes del final' });
      return;
    }
    const V = estado.vent;
    const enV = (arr) => arr.filter(p => p[0] >= V.min - 1e-12 && p[0] <= V.max + 1e-12);
    const extras = estado.otras.map(o => ({ puntos: o.pts, color: '#7D8896', ancho: 2.2 }));
    const G = grafica('gF', {
      eje: estado.ejeF, hMin: V.min, hMax: V.max, pasoH: V.pasoH, fmtH: (x) => numero(x, V.dec), rotulo: [['F', true], [' / N', false]], color: Es.FUERZA,
      curvas: extras.concat(curvasDe((tope ? [] : [{ puntos: enV(pts.F), color: CB }]).concat([{ puntos: enV(pts.FA), color: CA, raya: tope ? [] : [7, 4] }]), Math.max(V.min, t))),
      cursor: t >= V.min && t <= V.max ? { t } : undefined,
      ...leyendas('gF', tope ? [[[['F', true], [' del tope sobre A', false]], CA]].concat(estado.otras.length ? [[[['otras rigideces (gris)', false]], COL.suave]] : [])
        : [[[['F', true], [' de A sobre B', false]], CB], [[['F', true], [' de B sobre A (raya)', false]], CA]])
    });
    if (!G) return;
    const ctx = cv.getContext('2d'), t1 = sol.t1, t2 = sol.t2, sg = tope ? -1 : 1;
    // rótulos de las rigideces junto a su pico
    for (const o of estado.otras) {
      const tp = (o.sol.t1 + o.sol.t2) / 2, Fp = sg * o.sol.estado(tp).F;
      Gr.pildora(ctx, [[o.rig === 'rigido' ? 'rígido' : o.rig, false]], G.X(tp), G.Y(Fp) - sg * 12, 11, COL.suave, '#FFF', COL.suave, G.x0 + 2, G.x1);
    }
    if (estado.otras.length) Gr.pildora(ctx, [[P().rigidez === 'rigido' ? 'rígido' : P().rigidez, false]], G.X((t1 + t2) / 2), G.Y(sg * sol.estado((t1 + t2) / 2).F) - sg * 12, 11, CA, '#FFF', CA, G.x0 + 2, G.x1);
    // área bajo la curva hasta el instante actual = impulso recibido hasta ahora
    if (estado.ver.area && t > t1) {
      const hasta = Math.min(t, t2);
      for (const [arr, col] of (tope ? [] : [[pts.F, CB]]).concat([[pts.FA, CA]])) {
        const tramo = arr.filter(p => p[0] >= t1 && p[0] <= hasta);
        if (tramo.length < 2) continue;
        ctx.save(); ctx.globalAlpha = 0.25; ctx.fillStyle = col;
        ctx.beginPath(); ctx.moveTo(G.X(t1), G.Y(0));
        for (const p of tramo) ctx.lineTo(G.X(p[0]), G.Y(p[1]));
        ctx.lineTo(G.X(tramo[tramo.length - 1][0]), G.Y(0)); ctx.closePath(); ctx.fill(); ctx.restore();
      }
      const e = sol.estado(hasta), J = tope ? e.JA : e.JB;
      const partes = [['J', true], [tope ? ' sobre A' : ' sobre B', false], [' = ' + (oc.J ? '?' : n3(J)) + ' N s', false]];
      Gr.pildora(ctx, partes, (G.x0 + G.x1) / 2, tope ? G.y0 + 14 : G.y1 - 12, 12, tope ? CA : CB, '#FFF', tope ? CA : CB, G.x0 + 2, G.x1);
    }
    if (estado.ver.media) {
      const e = sol.estado(t2 + 1e-9), J = tope ? e.JA : e.JB, Fm = Math.abs(J) / (t2 - t1);
      ctx.save(); ctx.setLineDash([6, 4]); ctx.strokeStyle = COL.tinta; ctx.lineWidth = 2;
      const y = G.Y(sg * Fm);
      ctx.beginPath(); ctx.moveTo(G.X(t1), G.Y(0)); ctx.lineTo(G.X(t1), y); ctx.lineTo(G.X(t2), y); ctx.lineTo(G.X(t2), G.Y(0)); ctx.stroke(); ctx.restore();
      Gr.pildora(ctx, [['F', true], [' media' + (oc.J ? '' : ' = ' + n2(Fm) + ' N'), false]], G.X(t2) + 10, y - sg * 12, 12, COL.tinta, '#FFF', COL.tinta, G.x0 + 2, G.x1);
    }
  }
  function dibujarExtra() {
    const pts = estado.puntos, t = estado.t, uno = unCuerpo(), p = estado.ver.graf3 === 'p', oc = ocultos(Infinity);
    if (estado.montaje === 'mesa') {
      const e = estado.sol.estado(t);
      Es.dibujarTriangulo($('gExtra'), { antes: estado.sol.antes, despues: estado.sol.t1 !== null && t > estado.sol.t1 ? e : null, ocultar: oc.triangulo });
      geo.gExtra = null;
      return;
    }
    const A = p ? pts.pA : pts.EkA, B = p ? pts.pB : pts.EkB, T = p ? pts.p : pts.Ek;
    const nom = p ? [['p', true]] : [['E', true], ['k', false, true]];
    const conSub = (s) => p ? [['p', true], [s, false, true]] : [['E', true], ['k' + s, false, true]];
    grafica('gExtra', {
      eje: p ? estado.ejeP : estado.ejeE, hMax: estado.ejeT.max, pasoH: estado.ejeT.pasoH,
      rotulo: nom.concat([[p ? ' / kg m s⁻¹' : ' / J', false]]), color: p ? Es.PCOL : COL.tinta,
      curvas: curvasDe((uno ? [] : [{ puntos: T, color: COL.tinta, ancho: 4.5, oculta: oc.total }]).concat([{ puntos: A, color: CA, oculta: oc.A }]).concat(uno ? [] : [{ puntos: B, color: CB, raya: [7, 4], oculta: oc.B }]), t),
      cursor: { t },
      ...leyendas('gExtra', uno ? [[conSub('A').concat(estado.montaje === 'arena' ? [[' (carrito + arena)', false]] : []), CA]] : [[nom.concat([[' total (gruesa)', false]]), COL.tinta], [conSub('A').concat([['  ·  ', false]]).concat(conSub('B')).concat([[' (raya)', false]]), CB]])
    });
  }
  function factorLento() {
    const sol = estado.sol;
    if (!estado.lenta || sol.t1 === null || !(estado.montaje === 'dos' || estado.montaje === 'tope')) return null;
    const t2 = sol.t2 === null ? sol.t1 + 0.2 : sol.t2, margen = 0.02;
    if (estado.t < sol.t1 - margen || estado.t > t2 + margen) return null;
    return Math.min(estado.rapidez, (t2 - sol.t1 + 2 * margen) / 2.5);
  }
  function textoFin() {
    const sol = estado.sol;
    if (estado.t < sol.tFin - 1e-9) return null;
    const e = sol.estado(sol.tFin), m = estado.montaje;
    if (m === 'mesa') return 'Fin de la medición';
    if (m === 'arena' && sol.tLleno && sol.tFin >= sol.tLleno) return 'Fin: la caja está llena';
    if (e.xA <= Ch.X_MIN + 1e-3 || e.xA >= Ch.X_MAX - 1e-3 || (e.xB !== null && (e.xB <= Ch.X_MIN + 1e-3 || e.xB >= Ch.X_MAX - 1e-3))) return 'Fin: un carrito llega al final del riel';
    if (estado.roz && Math.abs(e.vA) < 1e-6 && Math.abs(e.vB) < 1e-6) return 'Fin: los carritos se detienen';
    return 'Fin de la medición';
  }
  function dibujarTodo() {
    if (!estado.sol) return;
    const sol = estado.sol, e = sol.estado(estado.t), oc = ocultos(estado.t);
    Es.dibujarEscena($('escena'), { sol, est: e, ver: estado.ver, jugando: estado.jugando, lenta: estado.jugando ? factorLento() : null, fin: textoFin(), vMax: estado.vMax, pMax: estado.pMax, ocultos: oc });
    dibujarV(); dibujarF(); dibujarExtra();
    dibujarBarras(e, oc);
    actualizarTextos(e, oc);
    actualizarBoton();
  }
  function dibujarBarras(e, oc) {
    const m = estado.montaje, a = estado.antes;
    let grupos;
    if (m === 'mesa') {
      grupos = [
        { tit: [['p', true], ['x', false, true], [' / kg m s⁻¹', false]], antes: [a.P1[0], a.P2[0], a.P[0]], ahora: [e.P1[0], e.P2[0], e.P[0]] },
        { tit: [['p', true], ['y', false, true], [' / kg m s⁻¹', false]], antes: [a.P1[1], a.P2[1], a.P[1]], ahora: [e.P1[1], e.P2[1], e.P[1]] }
      ];
    } else {
      const uno = unCuerpo();
      grupos = [
        { tit: [['p', true], [' / kg m s⁻¹', false]], antes: [a.pA, uno ? null : a.pB, uno ? null : a.p], ahora: [e.pA, uno ? null : e.pB, uno ? null : e.p] },
        { tit: [['E', true], ['k', false, true], [' / J', false]], antes: [a.EkA, uno ? null : a.EkB, uno ? null : a.Ek], ahora: [e.EkA, uno ? null : e.EkB, uno ? null : e.Ek] }
      ];
    }
    $('titBarras').textContent = m === 'arena' ? 'Antes de la arena y ahora' : 'Antes del choque y ahora';
    Es.dibujarBarras($('gBarras'), { grupos, ocultarAhora: oc.A || oc.B });
  }

  /* ---------- Lecturas ---------- */
  function actualizarTextos(e, oc) {
    const sol = estado.sol, m = estado.montaje, uno = unCuerpo(), c = sol.cfg;
    const enContacto = sol.t1 !== null && sol.t2 !== null && estado.t >= sol.t1 - 0.02 && estado.t <= sol.t2 + 0.02 && (m === 'dos' || m === 'tope');
    $('valT').innerHTML = `${v_('t')} = ${numero(estado.t, enContacto ? 3 : 2)} s`;
    const Q = '?';
    const fmtA = (x, f) => oc.A ? Q : f(x), fmtB = (x, f) => oc.B ? Q : f(x), fmtT = (x, f) => oc.total ? Q : f(x);
    const col = (a, b, tot) => uno ? `<td>${a}</td>` : `<td>${a}</td><td>${b}</td><td>${tot}</td>`;
    let h = `<tr class="cab"><th></th>${uno ? `<td class="ca">${m === 'arena' ? 'carrito + arena' : 'A'}</td>` : '<td class="ca">A</td><td class="cb">B</td><td>total</td>'}<td class="u"></td></tr>`;
    const nCol = uno ? 1 : 3;
    const filaU = (th, val, u) => `<tr class="una"><th>${th}</th><td colspan="${nCol}">${val}</td><td class="u">${u}</td></tr>`;
    if (m === 'mesa') {
      const vm = (vv) => Math.hypot(vv[0], vv[1]);
      h += `<tr class="c-vel"><th>|${v_('v')}| <small>rapidez</small></th>${col(fmtA(vm(e.v1), n2), fmtB(vm(e.v2), n2), '')}<td class="u">m s⁻¹</td></tr>`;
      h += `<tr class="c-p"><th>${sub('p', 'x')}</th>${col(fmtA(e.P1[0], n3), fmtB(e.P2[0], n3), fmtT(e.P[0], n3))}<td class="u">kg m s⁻¹</td></tr>`;
      h += `<tr class="c-p"><th>${sub('p', 'y')}</th>${col(fmtA(e.P1[1], n3), fmtB(e.P2[1], n3), fmtT(e.P[1], n3))}<td class="u">kg m s⁻¹</td></tr>`;
      h += `<tr><th>${sub('E', 'k')}</th>${col(fmtA(e.Ek1, n3), fmtB(e.Ek2, n3), fmtT(e.Ek, n3))}<td class="u">J</td></tr>`;
      const desp = sol.t1 !== null && estado.t > sol.t1, L1 = Math.hypot(...e.v1), L2 = Math.hypot(...e.v2);
      const ang = desp && L1 > 1e-9 && L2 > 1e-9 ? Math.acos(Math.max(-1, Math.min(1, (e.v1[0] * e.v2[0] + e.v1[1] * e.v2[1]) / (L1 * L2)))) * 180 / Math.PI : null;
      h += filaU('Ángulo entre las velocidades', ang === null ? '–' : oc.A || oc.B ? Q : numero(ang, 1), '°');
    } else {
      h += `<tr class="c-vel"><th>${v_('v')} <small>velocidad</small></th>${col(fmtA(e.vA, n2), fmtB(e.vB, n2), '')}<td class="u">m s⁻¹</td></tr>`;
      if (m === 'arena') h += `<tr><th>${v_('m')} <small>masa</small></th>${col(n3(e.m), '', '')}<td class="u">kg</td></tr>`;
      h += `<tr class="c-p"><th>${v_('p')} <small>= ${v_('mv')}</small></th>${col(fmtA(e.pA, n3), fmtB(e.pB, n3), fmtT(e.p, n3))}<td class="u">kg m s⁻¹</td></tr>`;
      h += `<tr><th>${sub('E', 'k')} <small>= ½${v_('mv')}²</small></th>${col(fmtA(e.EkA, n3), fmtB(e.EkB, n3), fmtT(e.Ek, n3))}<td class="u">J</td></tr>`;
      if (m === 'arena') {
        h += filaU(`Arena en la caja`, n3(e.arena), 'kg');
        if (c.mantener) h += filaU(`${v_('F')} <small>de la mano (dinamómetro)</small>`, oc.F ? Q : n3(e.F), 'N');
      } else {
        h += filaU(`${v_('F')} <small>de contacto, ahora</small>`, oc.F ? Q : n2(e.F), 'N');
        const J = m === 'tope' ? e.JA : e.JB;
        h += filaU(`${v_('J')} <small>impulso ${m === 'tope' ? 'del tope sobre A' : 'de A sobre B'} hasta ahora</small>`, oc.J && estado.t > tOculto() ? Q : n3(J), 'N s');
        const hecho = sol.t2 !== null && estado.t >= sol.t2;
        h += filaU(`Δ${v_('t')} <small>duración del contacto</small>`, hecho ? numero(sol.t2 - sol.t1, 4) : '–', 's');
        h += filaU(`${v_('F')}<sub>máx</sub> <small>fuerza máxima</small>`, hecho ? (oc.J ? Q : n2(sol.Fmax)) : '–', 'N');
      }
    }
    $('tablaLecturas').innerHTML = h;

    // estado del choque
    const ec = $('estadoChoque');
    let txt = '', cls = 'reposo';
    if (m === 'arena') {
      txt = estado.t < Ch.ARENA.t0 ? 'Todavía no cae arena: el carrito va con velocidad constante.' : e.fase === 'arena' ? (c.mantener ? 'Cae arena y la mano tira para mantener la velocidad.' : 'Cae arena: la masa aumenta y la velocidad disminuye.') : 'La caja está llena: ya no cae más arena dentro.';
      cls = e.fase === 'arena' ? 'desliza' : 'reposo';
    } else if (sol.t1 === null) { txt = m === 'tope' ? 'El carrito no llega al tope.' : m === 'mesa' ? 'Los discos no se tocan: |b| es mayor que la suma de los radios.' : 'No hay choque con estas velocidades: A no alcanza a B antes del final.'; cls = 'desliza'; }
    else if (estado.t < sol.t1) txt = c.tipo === 'explosion' ? 'Pasador puesto: el émbolo está comprimido.' : m === 'mesa' ? 'Antes del choque.' : 'Antes del choque: cada carrito se mueve con velocidad constante.';
    else if (m !== 'mesa' && (sol.t2 === null || estado.t < sol.t2)) {
      cls = 'desliza';
      txt = c.tipo === 'explosion' ? 'El émbolo empuja a los dos carritos.' : e.fase === 'compresion' ? 'Contacto: los parachoques se comprimen.' : e.fase === 'unidos' ? 'El velcro los engancha.' : 'Contacto: los parachoques se recuperan.';
    } else if (oc.A || oc.B) txt = 'Después del choque (los valores se muestran al resolver la pregunta).';
    else {
      const dEk = sol.estado(sol.t2 + 1e-9).Ek - estado.antes.Ek, tipo = sol.tipoResultado;
      txt = tipo === 'quedan unidos' ? 'Después: quedan unidos (choque inelástico). ' : `Después: choque ${tipo}. `;
      if (tipo === 'explosión') txt = `Después de la explosión: ${sub('E', 'k')} aumentó ${n3(dEk)} J.`;
      else if (tipo === 'elástico') txt += `${sub('E', 'k')} total igual que antes.`;
      else txt += `En el choque se perdió ${n3(-dEk)} J de ${sub('E', 'k')} (${numero(-dEk / estado.antes.Ek * 100, 0)} %).`;
      if (estado.roz && tipo !== 'explosión' && m !== 'mesa') txt += ' Después, el rozamiento los sigue frenando.';
    }
    ec.className = 'estado-roz ' + cls; ec.innerHTML = txt;
    $('notaChoque').innerHTML = m === 'arena'
      ? `La arena cae en vertical: no aporta cantidad de movimiento horizontal.${c.mantener ? ` La mano ejerce ${v_('F')} = Δ${v_('p')}/Δ${v_('t')} aunque ${v_('v')} sea constante.` : ''}`
      : m === 'mesa' ? 'Discos lisos sobre un colchón de aire: sin rozamiento. El contacto dura muy poco y se trata como instantáneo.'
        : estado.roz ? `Con rozamiento (${v_('μ')} = ${numero(Ch.MU_ROZ, 2)}): la ${v_('p')} total cambia por el impulso del rozamiento.`
          : (m === 'tope' ? 'El tope está fijo a la mesa: sobre A actúa una fuerza externa y su ' + v_('p') + ' cambia.' : `Sin rozamiento: la ${v_('p')} total no cambia en ningún instante.`);
  }

  /* ---------- Reproducción ---------- */
  let ultimoT = null;
  function cuadro(ahora) {
    if (!estado.jugando) { ultimoT = null; return; }
    const fin = estado.sol.tFin;
    if (ultimoT !== null) {
      const f = factorLento() || estado.rapidez;
      estado.t = Math.min(fin, estado.t + Math.min(0.05, (ahora - ultimoT) / 1000) * f);
      if (estado.t >= fin) estado.jugando = false;
    }
    ultimoT = ahora;
    dibujarTodo();
    if (estado.jugando) requestAnimationFrame(cuadro); else { ultimoT = null; dibujarTodo(); }
  }
  function actualizarBoton() {
    const fin = estado.t >= estado.sol.tFin - 1e-9, bloq = bloqueado();
    $('btnPlay').setAttribute('aria-label', estado.jugando ? 'Pausar' : 'Empezar');
    $('txtPlay').textContent = estado.jugando ? 'Pausar' : (fin && estado.t > 0 ? 'Repetir' : estado.t > 0 ? 'Seguir' : 'Empezar');
    $('icoPlay').hidden = estado.jugando; $('icoPausa').hidden = !estado.jugando;
    $('barraTiempo').value = estado.t;
    for (const id of ['btnPlay', 'btnAdelante', 'barraTiempo']) $(id).disabled = bloq;
    $('reproduccion').classList.toggle('bloqueada', bloq);
    $('reproduccion').title = bloq ? 'Responde primero la pregunta; después pulsa «Empezar» para comprobarlo.' : '';
  }
  function reproducir() {
    if (bloqueado()) return;
    if (estado.t >= estado.sol.tFin - 1e-9) estado.t = 0;
    if (!estado.jugando) { estado.jugando = true; ultimoT = null; requestAnimationFrame(cuadro); }
    dibujarTodo();
  }
  function pausar() { estado.jugando = false; if (estado.sol) actualizarBoton(); }
  function irA(t) { if (bloqueado() && t > 0) t = 0; estado.t = Math.min(estado.sol.tFin, Math.max(0, t)); dibujarTodo(); }
  function paso() {
    const sol = estado.sol;
    const cerca = (estado.montaje === 'dos' || estado.montaje === 'tope') && sol.t1 !== null && estado.t >= sol.t1 - 0.02 && estado.t <= (sol.t2 === null ? sol.t1 + 0.2 : sol.t2) + 0.02;
    return cerca ? 0.001 : 0.05;
  }
  $('btnPlay').addEventListener('click', () => (estado.jugando ? (pausar(), dibujarTodo()) : reproducir()));
  $('btnReiniciar').addEventListener('click', () => { pausar(); irA(0); });
  $('btnAtras').addEventListener('click', () => { pausar(); irA(estado.t - paso()); });
  $('btnAdelante').addEventListener('click', () => { pausar(); irA(estado.t + paso()); });
  $('barraTiempo').addEventListener('input', (e) => { pausar(); irA(Number(e.target.value)); });
  $('rapidez').addEventListener('change', (e) => { estado.rapidez = Number(e.target.value); });
  $('chkLenta').addEventListener('change', (e) => { estado.lenta = e.target.checked; });

  /* ---------- Controles ---------- */
  function texto(c, val) { return c.tipo === 'opciones' ? '' : numero(val, c.dec) + (c.unidad === '%' ? ' %' : ' ' + c.unidad); }
  function construirControles() {
    const par = P(), m = estado.montaje;
    $('controles').innerHTML = CONTROLES.map(c => {
      if (c.tipo === 'opciones') return `<div class="opciones-ctl" id="g-${c.id}"><label for="c-${c.id}">${lbl(c, m)}</label><select id="c-${c.id}">${c.opciones(m).map(o => `<option value="${o[0]}"${o[0] === par[c.id] ? ' selected' : ''}>${o[1]}</option>`).join('')}</select></div>`;
      return `<div class="deslizador ${c.cls || ''}" id="g-${c.id}"${c.ayuda ? ` title="${c.ayuda}"` : ''}><div class="fila"><label for="c-${c.id}">${lbl(c, m)}</label><output id="o-${c.id}">${texto(c, par[c.id])}</output></div>
        <input type="range" id="c-${c.id}" min="${minimo(c, m)}" max="${c.max}" step="${c.paso}" value="${par[c.id]}"></div>`;
    }).join('');
    for (const c of CONTROLES) $('c-' + c.id).addEventListener(c.tipo === 'opciones' ? 'change' : 'input', () => alCambiar(c));
    visibilidad();
  }
  function visibilidad() {
    const par = P(), m = estado.montaje;
    for (const c of CONTROLES) $('g-' + c.id).hidden = c.vis ? !c.vis(par, m) : false;
    $('chkCM').parentElement.hidden = m !== 'dos';
    $('chkRoz').parentElement.hidden = !(m === 'dos' || m === 'tope');
    const conF = m === 'dos' || m === 'tope';
    $('grupoArea').hidden = !conF; $('grupoMedia').hidden = !conF; $('chkLenta').parentElement.hidden = !conF;
    $('selectorGraf').hidden = m === 'mesa';
    $('aviso').textContent = estado.aviso;
  }
  function alCambiar(c) {
    const par = P(), el = $('c-' + c.id);
    const val = c.tipo === 'opciones' ? el.value : Number((Math.round(Number(el.value) / c.paso) * c.paso).toFixed(4));
    if (val === par[c.id]) return;
    pausar();
    par[c.id] = val;
    if (c.tipo !== 'opciones') $('o-' + c.id).textContent = texto(c, val);
    estado.aviso = '';
    if (estado.montaje === 'tope' && par.uA <= 0) estado.aviso = 'Con u_A ≤ 0 el carrito no llega al tope.';
    if (estado.montaje === 'mesa' && Math.abs(par.b) >= 2 * Ch.MESA.r * 100) estado.aviso = 'Con |b| ≥ 10 cm (dos radios) los discos no se tocan.';
    visibilidad(); recalcular(); dibujarTodo();
  }
  function marcarMontaje() {
    document.querySelectorAll('#escenas .nivel').forEach(b => { const a = b.dataset.montaje === estado.montaje; b.classList.toggle('activo', a); b.setAttribute('aria-pressed', String(a)); });
  }
  function ponerMontaje(m) {
    pausar();
    estado.montaje = m; estado.aviso = '';
    marcarMontaje();
    construirControles(); recalcular(); dibujarTodo();
  }
  document.querySelectorAll('#escenas .nivel').forEach(b => b.addEventListener('click', () => ponerMontaje(b.dataset.montaje)));
  const CASILLAS = [['chkValores', 'valores'], ['chkCM', 'cm'], ['chkHuellas', 'huellas'], ['chkArea', 'area'], ['chkMedia', 'media']];
  function marcarGraf() {
    document.querySelectorAll('.selector-graf .boton').forEach(x => { const a = x.dataset.graf === estado.ver.graf3; x.classList.toggle('activo', a); x.setAttribute('aria-pressed', String(a)); });
  }
  function ponerVer(ver) {
    estado.ver = Object.assign({}, VER0, ver || {});
    for (const [id, k] of CASILLAS) $(id).checked = estado.ver[k];
    marcarGraf();
  }
  CASILLAS.forEach(([id, k]) => $(id).addEventListener('change', (e) => { estado.ver[k] = e.target.checked; dibujarTodo(); }));
  $('chkRoz').addEventListener('change', (e) => { pausar(); estado.roz = e.target.checked; recalcular(); dibujarTodo(); });
  document.querySelectorAll('.selector-graf .boton').forEach(b => b.addEventListener('click', () => { estado.ver.graf3 = b.dataset.graf; marcarGraf(); dibujarTodo(); }));

  // clic y arrastre sobre las gráficas para ir a un instante
  function arrastre(id) {
    const cv = $(id); let abajo = false;
    const tDesde = (e) => {
      const g = geo[id]; if (!g) return null;
      const r = cv.getBoundingClientRect();
      return Gr.geometria(r.width, r.height, g.eje, g.hMax, false, g.extraArr, g.hMin).T(e.clientX - r.left);
    };
    const ir = (e) => { const t = tDesde(e); if (t !== null) irA(t); };
    cv.addEventListener('pointerdown', (e) => { if (!geo[id]) return; abajo = true; cv.setPointerCapture(e.pointerId); pausar(); ir(e); });
    cv.addEventListener('pointermove', (e) => { if (abajo) ir(e); });
    cv.addEventListener('pointerup', () => { abajo = false; });
    cv.addEventListener('pointercancel', () => { abajo = false; });
  }
  ['gV', 'gF', 'gExtra'].forEach(arrastre);

  document.addEventListener('keydown', (e) => {
    const tag = (e.target.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'select' || tag === 'button' || tag === 'summary') return;
    if (e.code === 'Space') { e.preventDefault(); estado.jugando ? (pausar(), dibujarTodo()) : reproducir(); }
    else if (e.key === 'ArrowRight') { pausar(); irA(estado.t + paso()); }
    else if (e.key === 'ArrowLeft') { pausar(); irA(estado.t - paso()); }
  });

  /* ---------- Niveles con preguntas guiadas ---------- */
  NV.NIVELES.forEach((_, i) => { estado.preg[i + 1] = 0; });
  function cargarSituacion(id) {
    const sit = NV.SIT[id];
    pausar();
    estado.montaje = sit.montaje;
    estado.par[sit.montaje] = Object.assign({}, INICIAL[sit.montaje], sit.par);
    estado.roz = !!sit.roz; $('chkRoz').checked = estado.roz;
    estado.sit = id; estado.aviso = '';
    ponerVer(sit.ver);
    marcarMontaje(); construirControles(); recalcular(); dibujarTodo();
  }
  function pintarNiveles() {
    $('niveles').innerHTML = NV.NIVELES.map((nv, i) => `<button class="nivel${estado.modo === i + 1 ? ' activo' : ''}" data-modo="${i + 1}" aria-pressed="${estado.modo === i + 1}" title="${nv.nombre} (ficha ${nv.apartado})"><b>${nv.ns ? '<span class="etiqueta-ns">NS</span> ' : ''}Nivel ${i + 1}</b> ${nv.corto}</button>`).join('') +
      `<button class="nivel libre${estado.modo === 0 ? ' activo' : ''}" data-modo="0" aria-pressed="${estado.modo === 0}">Laboratorio libre</button>`;
    document.querySelectorAll('#niveles .nivel').forEach(b => b.addEventListener('click', () => ponerModo(Number(b.dataset.modo))));
  }
  function ponerModo(m) {
    pausar();
    estado.modo = m;
    pintarNiveles();
    $('escenas').hidden = m !== 0;
    $('guia').hidden = m === 0;
    if (m === 0) {
      estado.sit = null; $('ajustes').open = true;
      ponerVer({ valores: estado.ver.valores });
      ponerMontaje(estado.montaje); return;
    }
    irPregunta(estado.preg[m], true);
  }
  function irPregunta(i, forzar) {
    const nv = NV.NIVELES[estado.modo - 1];
    i = Math.max(0, Math.min(nv.preguntas.length - 1, i));
    estado.preg[estado.modo] = i;
    const q = nv.preguntas[i];
    if (forzar || q.sit !== estado.sit) cargarSituacion(q.sit);
    else { visibilidad(); dibujarTodo(); }
    $('ajustes').open = !!q.ajustes;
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
  // Corrección de un valor (también la usan las pruebas)
  function corregir(q, par, x) {
    const correcta = q.respuesta(par), tol = q.tol || 0.02;
    const cerca = (a, b) => Math.abs(a - b) <= (q.tolAbs !== undefined ? q.tolAbs : 0) + tol * Math.abs(b) + 1e-9;
    if (cerca(x, correcta)) return { bien: true };
    const err = (q.errores || []).find(er => cerca(x, er.valor(par)));
    if (err) return { bien: false, texto: err.texto };
    if (Math.abs(correcta) > 1e-9 && Math.abs(x + correcta) <= 0.02 * Math.abs(correcta)) return { bien: false, texto: 'El módulo está bien; revisa el signo (derecha +).' };
    if (Math.abs(correcta) > 1e-9 && [1000, 0.001, 100, 0.01, 3.6, 1 / 3.6].some(f => Math.abs(x - correcta * f) <= 0.02 * Math.abs(correcta * f))) return { bien: false, texto: 'Revisa las unidades: el resultado va en ' + (q.unidad || 'las unidades del SI') + '.' };
    return { bien: false, texto: q.pista };
  }
  function comprobar() {
    const q = pregActual(), r = estado.resp[clave()] = estado.resp[clave()] || { intentos: 0 };
    const txt = $('guiaInput').value.trim(); r.texto = txt;
    const x = leerNumero(txt);
    if (!txt || !isFinite(x)) { Object.assign(r, { clase: 'pista', mensaje: 'Escribe un número (con coma o punto decimal).' }); pintarGuia(); return; }
    const res = corregir(q, P(), x);
    if (res.bien) Object.assign(r, { bien: true, clase: 'bien', mensaje: `<b>¡Correcto!</b><br>${q.resolucion(P())}` });
    else {
      r.intentos = (r.intentos || 0) + 1;
      Object.assign(r, { clase: 'pista', mensaje: `<b>Todavía no.</b> ${res.texto}` + (r.intentos >= 2 ? '<br><button class="boton mini" id="guiaVerRes">Ver resolución</button>' : '') });
    }
    trasResolver();
  }
  function verResolucion() {
    const q = pregActual(), r = estado.resp[clave()];
    Object.assign(r, { vista: true, clase: 'solucion', mensaje: q.resolucion(P()) });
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
    if (parte === 'construir' && window.ConstruirChoquesUI) window.ConstruirChoquesUI.mostrar();
    if (parte === 'practicar' && window.PracticarChoquesUI) window.PracticarChoquesUI.mostrar();
  }
  document.querySelectorAll('.pestanas [role="tab"]').forEach(tab => tab.addEventListener('click', () => { if (!tab.disabled) mostrarParte(tab.dataset.panel); }));
  // Desde Construir: abrir la misma situación del reto 1 en el laboratorio libre
  function abrirLaboratorio(it) {
    mostrarParte('explorar');
    ponerModo(0);
    estado.par.dos = Object.assign({}, INICIAL.dos, { tipo: it.tipo, mA: it.mA, mB: it.mB, uA: it.uA, uB: it.uB, rebote: it.rebote || 50, E: it.E || 0.2 });
    estado.roz = false; $('chkRoz').checked = false;
    ponerMontaje('dos');
  }

  // ---------- Inicio ----------
  pintarNiveles();
  ponerModo(1);
  new ResizeObserver(() => dibujarTodo()).observe(document.querySelector('.taller'));
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(dibujarTodo);

  // Para las pruebas automáticas
  window.__simChoques = { abrirLaboratorio, mostrarParte, estado, irA, dibujarTodo, recalcular, P, ponerMontaje, reproducir, pausar, ponerModo, irPregunta, cargarSituacion, elegir, verResolucion, corregir, ocultos, bloqueado };
})();
