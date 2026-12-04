/* Simulación A.2 · Choques, impulso y cantidad de movimiento — Laboratorio libre (etapa 1).
   La física sale de comun/choques.js; el dibujo, de escena.js. */

(function () {
  'use strict';
  const { numero } = window.Cinematica;
  const Ch = window.Choques;
  const Gr = window.Graficas, Es = window.ChoquesEscena;
  const { COL } = Gr;
  const $ = (id) => document.getElementById(id);
  const v_ = (x) => `<span class="var">${x}</span>`;
  const sub = (x, s) => `${v_(x)}<sub>${s}</sub>`;
  const n2 = (x) => numero(x, 2);
  const n3 = (x) => numero(x, 3);

  /* ---------- Controles ---------- */
  const TIPOS = {
    dos: [['elastico', 'Elástico (resorte)'], ['inelastico', 'Inelástico (goma)'], ['unidos', 'Quedan unidos (velcro)'], ['explosion', 'Explosión (émbolo)']],
    tope: [['elastico', 'Elástico (resorte)'], ['inelastico', 'Inelástico (goma)']]
  };
  const CONTROLES = [
    { id: 'tipo', tipo: 'opciones', rotulo: 'Parachoques', opciones: (m) => TIPOS[m] },
    { id: 'rebote', tipo: 'rango', rotulo: 'Qué tan bien rebota', min: 10, max: 90, paso: 10, unidad: '%', dec: 0, vis: (p) => p.tipo === 'inelastico',
      ayuda: 'Rapidez con que se separan, en % de la rapidez con que se acercaban' },
    { id: 'rigidez', tipo: 'opciones', rotulo: 'Rigidez', opciones: () => [['blando', 'blando'], ['medio', 'medio'], ['rigido', 'rígido']], vis: (p) => p.tipo !== 'explosion' },
    { id: 'mA', tipo: 'rango', rotulo: `Masa de A ${sub('m', 'A')}`, min: 0.25, max: 2, paso: 0.25, unidad: 'kg', dec: 2 },
    { id: 'mB', tipo: 'rango', rotulo: `Masa de B ${sub('m', 'B')}`, min: 0.25, max: 2, paso: 0.25, unidad: 'kg', dec: 2, vis: (p, m) => m === 'dos' },
    { id: 'uA', tipo: 'rango', rotulo: `Velocidad inicial de A ${sub('u', 'A')}`, min: -1, max: 1, paso: 0.05, unidad: 'm s⁻¹', dec: 2, cls: 'c-vel', vis: (p) => p.tipo !== 'explosion' },
    { id: 'uB', tipo: 'rango', rotulo: `Velocidad inicial de B ${sub('u', 'B')}`, min: -1, max: 1, paso: 0.05, unidad: 'm s⁻¹', dec: 2, cls: 'c-vel', vis: (p, m) => m === 'dos' && p.tipo !== 'explosion' },
    { id: 'E', tipo: 'rango', rotulo: 'Energía del émbolo', min: 0.05, max: 0.5, paso: 0.05, unidad: 'J', dec: 2, vis: (p) => p.tipo === 'explosion' }
  ];
  const INICIAL = {
    dos: { tipo: 'elastico', rebote: 50, rigidez: 'medio', mA: 0.5, mB: 0.5, uA: 0.5, uB: 0, E: 0.2 },
    tope: { tipo: 'elastico', rebote: 50, rigidez: 'medio', mA: 0.5, mB: 0.5, uA: 0.5, uB: 0, E: 0.2 }
  };

  const estado = {
    montaje: 'dos', par: { dos: Object.assign({}, INICIAL.dos), tope: Object.assign({}, INICIAL.tope) },
    roz: false, sol: null, t: 0, jugando: false, rapidez: 1, lenta: true, graf3: 'p', area: false, media: false,
    ver: { valores: true, cm: false, huellas: false }, aviso: '', puntos: null
  };
  const P = () => estado.par[estado.montaje];
  const cfgFisica = () => {
    const p = P();
    return { montaje: estado.montaje, tipo: p.tipo, mA: p.mA, mB: p.mB, uA: p.uA, uB: p.uB, e: p.rebote / 100, rigidez: p.rigidez, E: p.E, rozamiento: estado.roz };
  };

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
  // Ventana de la F–t alrededor del contacto, con pasos «redondos»
  function ventanaF(t1, t2) {
    const dur = t2 - t1, a = t1 - 0.3 * dur, b = t2 + 0.3 * dur;
    for (const paso of [0.001, 0.002, 0.005, 0.01, 0.02, 0.05, 0.1]) {
      const lo = Math.floor(a / paso) * paso, hi = Math.ceil(b / paso) * paso;
      if ((hi - lo) / paso <= 6) return { min: Math.max(0, lo), max: hi, pasoH: { mayor: paso, menor: paso / 2 }, dec: Math.max(0, Math.round(-Math.log10(paso) + 0.3)) };
    }
    return { min: Math.max(0, a), max: b, pasoH: { mayor: dur / 4, menor: dur / 8 }, dec: 3 };
  }
  function recalcular() {
    const sol = Ch.simular(cfgFisica());
    estado.sol = sol; estado.t = 0;
    const tFin = sol.tFin, ts = [];
    for (let i = 0; i <= 500; i++) ts.push(tFin * i / 500);
    if (sol.t1 !== null) {
      const t2 = sol.t2 === null ? Math.min(tFin, sol.t1 + 0.2) : sol.t2;
      for (let i = 0; i <= 400; i++) ts.push(sol.t1 + (t2 - sol.t1) * i / 400);
      ts.push(sol.t1 - 1e-9, t2 + 1e-9);
    }
    ts.sort((a, b) => a - b);
    const pts = { vA: [], vB: [], pA: [], pB: [], p: [], EkA: [], EkB: [], Ek: [], F: [], FA: [] };
    let vMax = 0, pMax = 0;
    for (const t of ts) {
      if (t < 0 || t > tFin) continue;
      const e = sol.estado(t);
      pts.vA.push([t, e.vA]); pts.pA.push([t, e.pA]); pts.EkA.push([t, e.EkA]);
      if (estado.montaje === 'dos') { pts.vB.push([t, e.vB]); pts.pB.push([t, e.pB]); pts.EkB.push([t, e.EkB]); }
      pts.p.push([t, e.p]); pts.Ek.push([t, e.Ek]);
      pts.F.push([t, e.F]); pts.FA.push([t, -e.F]);
      vMax = Math.max(vMax, Math.abs(e.vA), Math.abs(e.vB || 0)); pMax = Math.max(pMax, Math.abs(e.pA), Math.abs(e.pB), Math.abs(e.p));
    }
    estado.puntos = pts; estado.vMax = vMax; estado.pMax = pMax;
    const rango = (arr) => { let lo = 0, hi = 0; for (const a of arr) for (const p of a) { lo = Math.min(lo, p[1]); hi = Math.max(hi, p[1]); } return [lo, hi]; };
    estado.ejeV = ejeLindo(...rango([pts.vA, pts.vB]).map((x, i) => x + (i ? 0.02 : -0.02)));
    estado.ejeP = ejeLindo(...rango([pts.pA, pts.pB, pts.p]).map((x, i) => x + (i ? 0.02 : -0.02)));
    estado.ejeE = ejeLindo(0, rango([pts.Ek])[1] * 1.08 + 1e-3);
    estado.ejeT = ejeTiempo(tFin);
    estado.ejeF = ejeLindo(-sol.Fmax * 1.12 - 1e-6, sol.Fmax * 1.12 + 1e-6);
    estado.vent = sol.t1 !== null && sol.t2 !== null ? ventanaF(sol.t1, sol.t2) : null;
    // «antes»: justo antes del contacto (sin rozamiento es igual que al comienzo)
    estado.antes = sol.t1 !== null ? sol.estado(Math.max(0, sol.t1 - 1e-9)) : sol.estado(0);
    $('barraTiempo').max = tFin;
  }

  /* ---------- Dibujo ---------- */
  const CA = Es.CAR.A.linea, CB = Es.CAR.B.linea;
  function curvasDe(lista, t) {
    const r = [];
    for (const c of lista) { if (!c.puntos.length) continue; r.push(Object.assign({}, c, { alfa: 0.22 })); r.push(Object.assign({}, c, { hasta: t })); }
    return r;
  }
  // Leyendas arriba a la derecha. Si el lienzo es angosto, van en su propia banda, encima del rótulo del eje.
  function leyendas(id, rot) {
    const angosto = $(id).getBoundingClientRect().width < 380;
    if (!angosto) return { rotulos: rot, extraArr: rot.length > 1 ? 17 * (rot.length - 1) : 0 };
    return { rotulos: rot.concat([[[['', false]], COL.suave]]), extraArr: 17 * rot.length };
  }
  function dibujarV() {
    const pts = estado.puntos, t = estado.t, tope = estado.montaje === 'tope';
    Gr.dibujarGrafica($('gV'), {
      eje: estado.ejeV, hMax: estado.ejeT.max, pasoH: estado.ejeT.pasoH, rotulo: [['v', true], [' / m s⁻¹', false]], color: COL.vel,
      curvas: curvasDe([{ puntos: pts.vA, color: CA }].concat(tope ? [] : [{ puntos: pts.vB, color: CB, raya: [7, 4] }]), t),
      cursor: { t }, ...leyendas('gV', [[[['v', true], ['A', false, true]], CA]].concat(tope ? [] : [[[['v', true], ['B', false, true], [' (raya)', false]], CB]]))
    });
  }
  function dibujarF() {
    const sol = estado.sol, cv = $('gF'), tope = estado.montaje === 'tope';
    if (!estado.vent) {
      Gr.dibujarGrafica(cv, { eje: { min: -1, max: 1, mayor: 0.5, menor: 0.25 }, hMax: 1, pasoH: { mayor: 0.2, menor: 0.1 }, rotulo: [['F', true], [' / N', false]],
        vacio: sol.t1 === null ? 'No hay choque:\nlos carritos no se alcanzan' : 'El choque no termina\nantes del final' });
      return;
    }
    const V = estado.vent, t = estado.t, pts = estado.puntos;
    const enV = (arr) => arr.filter(p => p[0] >= V.min - 1e-12 && p[0] <= V.max + 1e-12);
    const nB = tope ? 'tope' : 'B';
    const G = Gr.dibujarGrafica(cv, {
      eje: estado.ejeF, hMin: V.min, hMax: V.max, pasoH: V.pasoH, fmtH: (x) => numero(x, V.dec), rotulo: [['F', true], [' / N', false]], color: Es.FUERZA,
      curvas: curvasDe((tope ? [] : [{ puntos: enV(pts.F), color: CB }]).concat([{ puntos: enV(pts.FA), color: CA, raya: tope ? [] : [7, 4] }]), Math.max(V.min, t)),
      cursor: t >= V.min && t <= V.max ? { t } : undefined,
      ...leyendas('gF', tope ? [[[['F', true], [' del tope sobre A', false]], CA]] : [[[['F', true], [' de A sobre B', false]], CB], [[['F', true], [' de B sobre A (raya)', false]], CA]])
    });
    if (!G) return;
    const ctx = cv.getContext('2d'), t1 = sol.t1, t2 = sol.t2;
    void nB;
    // área bajo la curva hasta el instante actual = impulso recibido hasta ahora
    if (estado.area && t > t1) {
      const hasta = Math.min(t, t2);
      for (const [arr, col, signo] of (tope ? [] : [[pts.F, CB, 1]]).concat([[pts.FA, CA, -1]])) {
        const tramo = arr.filter(p => p[0] >= t1 && p[0] <= hasta);
        if (tramo.length < 2) continue;
        ctx.save(); ctx.globalAlpha = 0.25; ctx.fillStyle = col;
        ctx.beginPath(); ctx.moveTo(G.X(t1), G.Y(0));
        for (const p of tramo) ctx.lineTo(G.X(p[0]), G.Y(p[1]));
        ctx.lineTo(G.X(tramo[tramo.length - 1][0]), G.Y(0)); ctx.closePath(); ctx.fill(); ctx.restore();
        void signo;
      }
      const e = sol.estado(hasta), J = tope ? e.JA : e.JB;
      const partes = [['J', true], [tope ? ' sobre A' : ' sobre B', false], [' = ' + n3(J) + ' N s', false]];
      Gr.pildora(ctx, partes, (G.x0 + G.x1) / 2, G.y1 - 12, 12, tope ? CA : CB, '#FFF', tope ? CA : CB, G.x0 + 2, G.x1);
    }
    if (estado.media) {
      const e = sol.estado(t2 + 1e-9), J = tope ? e.JA : e.JB, Fm = Math.abs(J) / (t2 - t1);
      ctx.save(); ctx.setLineDash([6, 4]); ctx.strokeStyle = COL.tinta; ctx.lineWidth = 2;
      const y = G.Y(Fm);
      ctx.beginPath(); ctx.moveTo(G.X(t1), G.Y(0)); ctx.lineTo(G.X(t1), y); ctx.lineTo(G.X(t2), y); ctx.lineTo(G.X(t2), G.Y(0)); ctx.stroke(); ctx.restore();
      Gr.pildora(ctx, [['F', true], [' media = ' + n2(Fm) + ' N', false]], G.X(t2) + 10, y - 12, 12, COL.tinta, '#FFF', COL.tinta, G.x0 + 2, G.x1);
    }
  }
  function dibujarExtra() {
    const pts = estado.puntos, t = estado.t, tope = estado.montaje === 'tope', p = estado.graf3 === 'p';
    const A = p ? pts.pA : pts.EkA, B = p ? pts.pB : pts.EkB, T = p ? pts.p : pts.Ek;
    const nom = p ? [['p', true]] : [['E', true], ['k', false, true]];
    const conSub = (s) => p ? [['p', true], [s, false, true]] : [['E', true], ['k' + s, false, true]];
    Gr.dibujarGrafica($('gExtra'), {
      eje: p ? estado.ejeP : estado.ejeE, hMax: estado.ejeT.max, pasoH: estado.ejeT.pasoH,
      rotulo: nom.concat([[p ? ' / kg m s⁻¹' : ' / J', false]]), color: p ? Es.PCOL : COL.tinta,
      curvas: curvasDe((tope ? [] : [{ puntos: T, color: COL.tinta, ancho: 4.5 }]).concat([{ puntos: A, color: CA }]).concat(tope ? [] : [{ puntos: B, color: CB, raya: [7, 4] }]), t),
      cursor: { t },
      ...leyendas('gExtra', tope ? [[conSub('A'), CA]] : [[nom.concat([[' total (gruesa)', false]]), COL.tinta], [conSub('A').concat([['  ·  ', false]]).concat(conSub('B')).concat([[' (raya)', false]]), CB]])
    });
  }
  function factorLento() {
    const sol = estado.sol;
    if (!estado.lenta || sol.t1 === null) return null;
    const t2 = sol.t2 === null ? sol.t1 + 0.2 : sol.t2, margen = 0.02;
    if (estado.t < sol.t1 - margen || estado.t > t2 + margen) return null;
    // el contacto dura unos 2,5 s en pantalla
    return Math.min(estado.rapidez, (t2 - sol.t1 + 2 * margen) / 2.5);
  }
  function textoFin() {
    const sol = estado.sol;
    if (estado.t < sol.tFin - 1e-9) return null;
    const e = sol.estado(sol.tFin);
    if (e.xA <= Ch.X_MIN + 1e-3 || e.xA >= Ch.X_MAX - 1e-3 || (e.xB !== null && (e.xB <= Ch.X_MIN + 1e-3 || e.xB >= Ch.X_MAX - 1e-3))) return 'Fin: un carrito llega al final del riel';
    if (estado.roz && Math.abs(e.vA) < 1e-6 && Math.abs(e.vB) < 1e-6) return 'Fin: los carritos se detienen';
    return 'Fin de la medición';
  }
  function dibujarTodo() {
    const sol = estado.sol, e = sol.estado(estado.t);
    Es.dibujarEscena($('escena'), { sol, est: e, ver: estado.ver, jugando: estado.jugando, lenta: estado.jugando ? factorLento() : null, fin: textoFin(), vMax: estado.vMax, pMax: estado.pMax });
    dibujarV(); dibujarF(); dibujarExtra();
    Es.dibujarBarras($('gBarras'), { antes: estado.antes, ahora: e, tope: estado.montaje === 'tope' });
    actualizarTextos(e);
    actualizarBoton();
  }

  /* ---------- Lecturas ---------- */
  function actualizarTextos(e) {
    const sol = estado.sol, tope = estado.montaje === 'tope', c = sol.cfg;
    $('valT').innerHTML = `${v_('t')} = ${numero(estado.t, estado.t > 0 && sol.t1 !== null && sol.t2 !== null && estado.t >= sol.t1 - 0.02 && estado.t <= sol.t2 + 0.02 ? 3 : 2)} s`;
    const col = (x) => tope ? `<td>${x[0]}</td>` : `<td>${x[0]}</td><td>${x[1]}</td><td>${x[2]}</td>`;
    let h = `<tr class="cab"><th></th>${tope ? '<td>A</td>' : '<td class="ca">A</td><td class="cb">B</td><td>total</td>'}<td class="u"></td></tr>`;
    h += `<tr class="c-vel"><th>${v_('v')} <small>velocidad</small></th>${col([n2(e.vA), n2(e.vB), ''])}<td class="u">m s⁻¹</td></tr>`;
    h += `<tr class="c-p"><th>${v_('p')} <small>= ${v_('mv')}</small></th>${col([n3(e.pA), n3(e.pB), n3(e.p)])}<td class="u">kg m s⁻¹</td></tr>`;
    h += `<tr><th>${sub('E', 'k')} <small>= ½${v_('mv')}²</small></th>${col([n3(e.EkA), n3(e.EkB), n3(e.Ek)])}<td class="u">J</td></tr>`;
    const nCol = tope ? 1 : 3;
    const filaU = (th, val, u) => `<tr class="una"><th>${th}</th><td colspan="${nCol}">${val}</td><td class="u">${u}</td></tr>`;
    h += filaU(`${v_('F')} <small>de contacto, ahora</small>`, n2(e.F), 'N');
    const J = tope ? e.JA : e.JB;
    h += filaU(`${v_('J')} <small>impulso ${tope ? 'del tope sobre A' : 'de A sobre B'} hasta ahora</small>`, n3(J), 'N s');
    const hecho = sol.t2 !== null && estado.t >= sol.t2;
    h += filaU(`Δ${v_('t')} <small>duración del contacto</small>`, hecho ? numero(sol.t2 - sol.t1, 3) : '–', 's');
    h += filaU(`${v_('F')}<sub>máx</sub> <small>fuerza máxima</small>`, hecho ? n2(sol.Fmax) : '–', 'N');
    $('tablaLecturas').innerHTML = h;

    // estado del choque
    const ec = $('estadoChoque');
    let txt = '', cls = 'reposo';
    if (sol.t1 === null) { txt = c.tipo === 'explosion' ? '' : 'No hay choque con estas velocidades: A no alcanza a B antes del final.'; cls = 'desliza'; if (tope) txt = 'El carrito no llega al tope.'; if (!txt) txt = 'Sin choque'; }
    else if (estado.t < sol.t1) txt = c.tipo === 'explosion' ? 'Pasador puesto: el émbolo está comprimido.' : 'Antes del choque: cada carrito se mueve con velocidad constante.';
    else if (sol.t2 === null || estado.t < sol.t2) {
      cls = 'desliza';
      txt = c.tipo === 'explosion' ? 'El émbolo empuja a los dos carritos.' : e.fase === 'compresion' ? 'Contacto: los parachoques se comprimen.' : e.fase === 'unidos' ? 'El velcro los engancha.' : 'Contacto: los parachoques se recuperan.';
    } else {
      // la energía se compara justo al terminar el contacto (con rozamiento, después sigue frenando)
      const dEk = sol.estado(sol.t2 + 1e-9).Ek - estado.antes.Ek;
      const tipo = sol.tipoResultado;
      txt = tipo === 'quedan unidos' ? 'Después: quedan unidos (choque inelástico). ' : `Después: choque ${tipo}. `;
      if (tipo === 'explosión') txt = `Después de la explosión: ${sub('E', 'k')} aumentó ${n3(dEk)} J.`;
      else if (tipo === 'elástico') txt += `${sub('E', 'k')} total igual que antes.`;
      else txt += `En el choque se perdió ${n3(-dEk)} J de ${sub('E', 'k')} (${numero(-dEk / estado.antes.Ek * 100, 0)} %).`;
      if (estado.roz && tipo !== 'explosión') txt += ' Después, el rozamiento los sigue frenando.';
    }
    ec.className = 'estado-roz ' + cls; ec.innerHTML = txt;
    $('notaChoque').innerHTML = estado.roz
      ? `Con rozamiento (${v_('μ')} = ${numero(Ch.MU_ROZ, 2)}): la ${v_('p')} total cambia por el impulso del rozamiento.`
      : (tope ? 'El tope está fijo a la mesa: sobre A actúa una fuerza externa y su ' + v_('p') + ' cambia.' : `Sin rozamiento: la ${v_('p')} total no cambia en ningún instante.`);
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
    const fin = estado.t >= estado.sol.tFin - 1e-9;
    $('btnPlay').setAttribute('aria-label', estado.jugando ? 'Pausar' : 'Empezar');
    $('txtPlay').textContent = estado.jugando ? 'Pausar' : (fin && estado.t > 0 ? 'Repetir' : estado.t > 0 ? 'Seguir' : 'Empezar');
    $('icoPlay').hidden = estado.jugando; $('icoPausa').hidden = !estado.jugando;
    $('barraTiempo').value = estado.t;
  }
  function reproducir() {
    if (estado.t >= estado.sol.tFin - 1e-9) estado.t = 0;
    if (!estado.jugando) { estado.jugando = true; ultimoT = null; requestAnimationFrame(cuadro); }
    dibujarTodo(); actualizarBoton();
  }
  function pausar() { estado.jugando = false; actualizarBoton(); }
  function irA(t) { estado.t = Math.min(estado.sol.tFin, Math.max(0, t)); dibujarTodo(); actualizarBoton(); }
  function paso() {
    const sol = estado.sol;
    const cerca = sol.t1 !== null && estado.t >= sol.t1 - 0.02 && estado.t <= (sol.t2 === null ? sol.t1 + 0.2 : sol.t2) + 0.02;
    return cerca ? 0.001 : 0.05;
  }
  const dibujarYBoton = () => { dibujarTodo(); actualizarBoton(); };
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
    const par = P();
    $('controles').innerHTML = CONTROLES.map(c => {
      if (c.tipo === 'opciones') return `<div class="opciones-ctl" id="g-${c.id}"><label for="c-${c.id}">${c.rotulo}</label><select id="c-${c.id}">${c.opciones(estado.montaje).map(o => `<option value="${o[0]}"${o[0] === par[c.id] ? ' selected' : ''}>${o[1]}</option>`).join('')}</select></div>`;
      return `<div class="deslizador ${c.cls || ''}" id="g-${c.id}"${c.ayuda ? ` title="${c.ayuda}"` : ''}><div class="fila"><label for="c-${c.id}">${c.rotulo}</label><output id="o-${c.id}">${texto(c, par[c.id])}</output></div>
        <input type="range" id="c-${c.id}" min="${c.min}" max="${c.max}" step="${c.paso}" value="${par[c.id]}"></div>`;
    }).join('');
    for (const c of CONTROLES) {
      const el = $('c-' + c.id);
      el.addEventListener(c.tipo === 'opciones' ? 'change' : 'input', () => alCambiar(c));
    }
    visibilidad();
  }
  function visibilidad() {
    const par = P();
    for (const c of CONTROLES) $('g-' + c.id).hidden = c.vis ? !c.vis(par, estado.montaje) : false;
    $('chkCM').parentElement.hidden = estado.montaje === 'tope';
    $('aviso').textContent = estado.aviso;
  }
  function alCambiar(c) {
    const par = P(), el = $('c-' + c.id);
    let val = c.tipo === 'opciones' ? el.value : Number((Math.round(Number(el.value) / c.paso) * c.paso).toFixed(4));
    if (val === par[c.id]) return;
    pausar();
    par[c.id] = val;
    if (c.tipo !== 'opciones') $('o-' + c.id).textContent = texto(c, val);
    estado.aviso = '';
    if (estado.montaje === 'tope' && par.uA <= 0) estado.aviso = 'Con u_A ≤ 0 el carrito no llega al tope.';
    visibilidad(); recalcular(); dibujarYBoton();
  }
  function ponerMontaje(m) {
    pausar();
    estado.montaje = m; estado.aviso = '';
    document.querySelectorAll('#escenas .nivel').forEach(b => { const a = b.dataset.montaje === m; b.classList.toggle('activo', a); b.setAttribute('aria-pressed', String(a)); });
    construirControles(); recalcular(); dibujarYBoton();
  }
  document.querySelectorAll('#escenas .nivel').forEach(b => b.addEventListener('click', () => ponerMontaje(b.dataset.montaje)));
  [['chkValores', 'valores'], ['chkCM', 'cm'], ['chkHuellas', 'huellas']].forEach(([id, k]) => {
    estado.ver[k] = $(id).checked;
    $(id).addEventListener('change', (e) => { estado.ver[k] = e.target.checked; dibujarTodo(); });
  });
  $('chkRoz').addEventListener('change', (e) => { pausar(); estado.roz = e.target.checked; recalcular(); dibujarYBoton(); });
  $('chkArea').addEventListener('change', (e) => { estado.area = e.target.checked; dibujarTodo(); });
  $('chkMedia').addEventListener('change', (e) => { estado.media = e.target.checked; dibujarTodo(); });
  document.querySelectorAll('.selector-graf .boton').forEach(b => b.addEventListener('click', () => {
    estado.graf3 = b.dataset.graf;
    document.querySelectorAll('.selector-graf .boton').forEach(x => { const a = x === b; x.classList.toggle('activo', a); x.setAttribute('aria-pressed', String(a)); });
    dibujarTodo();
  }));

  // clic y arrastre sobre las gráficas para ir a un instante
  function arrastre(id, geo) {
    const cv = $(id); let abajo = false;
    const tDesde = (e) => { const r = cv.getBoundingClientRect(), g = geo(r); return g ? g.T(e.clientX - r.left) : null; };
    const ir = (e) => { const t = tDesde(e); if (t !== null) irA(t); };
    cv.addEventListener('pointerdown', (e) => { abajo = true; cv.setPointerCapture(e.pointerId); pausar(); ir(e); });
    cv.addEventListener('pointermove', (e) => { if (abajo) ir(e); });
    cv.addEventListener('pointerup', () => { abajo = false; });
    cv.addEventListener('pointercancel', () => { abajo = false; });
  }
  arrastre('gV', (r) => Gr.geometria(r.width, r.height, estado.ejeV, estado.ejeT.max));
  arrastre('gExtra', (r) => Gr.geometria(r.width, r.height, estado.ejeP, estado.ejeT.max));
  arrastre('gF', (r) => estado.vent ? Gr.geometria(r.width, r.height, estado.ejeF, estado.vent.max, false, 0, estado.vent.min) : null);

  document.addEventListener('keydown', (e) => {
    const tag = (e.target.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'select' || tag === 'button' || tag === 'summary') return;
    if (e.code === 'Space') { e.preventDefault(); estado.jugando ? (pausar(), dibujarTodo()) : reproducir(); }
    else if (e.key === 'ArrowRight') { pausar(); irA(estado.t + paso()); }
    else if (e.key === 'ArrowLeft') { pausar(); irA(estado.t - paso()); }
  });

  // ---------- Inicio ----------
  construirControles();
  recalcular();
  dibujarYBoton();
  new ResizeObserver(() => dibujarTodo()).observe(document.querySelector('.taller'));
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(dibujarTodo);

  // Para las pruebas automáticas
  window.__simChoques = { estado, irA, dibujarTodo, recalcular, P, ponerMontaje, reproducir, pausar };
})();
