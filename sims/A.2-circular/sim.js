/* Simulación A.2 · Movimiento circular — Explorar (laboratorio libre).
   La física sale de comun/circular.js; el dibujo, de escena.js. */

(function () {
  'use strict';
  const { numero } = window.Cinematica;
  const Ci = window.Circular, Gr = window.Graficas, Es = window.CircularEscena;
  const { COL } = Gr, { FZ } = Es, c3 = Es.c3;
  const G = Ci.G, RAD = Ci.RAD, PI2 = 2 * Math.PI;
  const $ = (id) => document.getElementById(id);
  const v_ = (x) => `<span class="var">${x}</span>`;
  const sub = (x, s) => `${v_(x)}<sub>${s}</sub>`;
  const n2 = (x) => numero(x, 2);

  /* ---------- Controles ---------- */
  const es = (...m) => (p, mont) => m.includes(mont);
  const auto = (m) => m === 'curva' || m === 'loma';
  const redondo = (x, p) => Math.floor(x / p + 1e-9) * p;
  const CONTROLES = [
    { id: 'tipo', tipo: 'opciones', rotulo: 'Versión', opciones: () => [['rizo', 'carrito en un rizo'], ['cuerda', 'bola con cuerda'], ['varilla', 'varilla con motor']], vis: es('vertical') },
    { id: 'm', tipo: 'rango', rotulo: (m) => ({ disco: 'Masa del disco ', plataforma: 'Masa de la moneda ', curva: 'Masa del auto ', loma: 'Masa del auto ', conico: 'Masa de la bola ', vertical: 'Masa ' })[m] + v_('m'),
      min: (m) => auto(m) ? 800 : m === 'disco' ? 0.1 : m === 'plataforma' ? 5 : 0.05, max: (m) => auto(m) ? 1600 : m === 'plataforma' ? 20 : 0.5, paso: (m) => auto(m) ? 100 : m === 'plataforma' ? 5 : 0.05,
      unidad: (m) => m === 'plataforma' ? 'g' : 'kg', dec: (m) => auto(m) || m === 'plataforma' ? 0 : 2 },
    { id: 'r', tipo: 'rango', rotulo: (m) => (m === 'plataforma' ? 'Distancia de P al eje ' : m === 'loma' ? 'Radio de la loma ' : 'Radio ') + v_('r'),
      min: (m) => auto(m) ? 20 : m === 'plataforma' ? 0.05 : 0.15, max: (m) => m === 'curva' ? 100 : m === 'loma' ? 80 : m === 'plataforma' ? 0.3 : 0.5, paso: (m) => auto(m) ? 5 : m === 'plataforma' ? 0.01 : 0.05,
      unidad: 'm', dec: (m) => auto(m) ? 0 : 2, cls: 'c-pos', vis: (p, m) => m !== 'conico' },
    { id: 'L', tipo: 'rango', rotulo: () => `Largo del hilo ${v_('L')}`, min: 0.3, max: 1, paso: 0.05, unidad: 'm', dec: 2, cls: 'c-pos', vis: es('conico') },
    { id: 'v', tipo: 'rango', rotulo: () => `Rapidez ${v_('v')}`, min: (m) => auto(m) ? 5 : 0.5, max: (m) => auto(m) ? 30 : 2.5, paso: (m) => auto(m) ? 0.5 : 0.1, unidad: 'm s⁻¹', dec: 1, cls: 'c-vel', vis: es('disco', 'curva', 'loma') },
    { id: 'u', tipo: 'rango', rotulo: (m, p) => p.tipo === 'varilla' ? `Rapidez ${v_('v')} (constante)` : `Rapidez en el punto más bajo`, min: (m, p) => p.tipo === 'varilla' ? 0.5 : 1, max: (m, p) => p.tipo === 'varilla' ? 3 : 6, paso: 0.1, unidad: 'm s⁻¹', dec: 1, cls: 'c-vel', vis: es('vertical') },
    { id: 'w', tipo: 'rango', rotulo: (m, p) => (p.crece === 'si' ? 'Velocidad angular inicial ' : 'Velocidad angular ') + v_('ω'), min: (m) => m === 'conico' ? 1 : 0, max: (m, p) => m === 'conico' ? redondo(Ci.wConico(Ci.CONICO.thMax, p.L), 0.1) : 8, paso: 0.1, unidad: 'rad s⁻¹', dec: 1, vis: es('plataforma', 'conico') },
    { id: 'sentido', tipo: 'opciones', rotulo: 'Sentido de giro', opciones: () => [['1', 'antihorario'], ['-1', 'horario']], vis: es('disco') },
    { id: 'crece', tipo: 'opciones', rotulo: 'El motor', opciones: () => [['no', 'mantiene ω'], ['si', 'aumenta ω']], vis: es('plataforma') },
    { id: 'sup', tipo: 'opciones', rotulo: 'Carretera', opciones: () => [['seca', 'seca'], ['mojada', 'mojada'], ['otra', 'elegir μ']], vis: es('curva') },
    { id: 'mus', tipo: 'rango', rotulo: () => `Coeficiente estático ${sub('μ', 's')}`, min: (m) => m === 'curva' ? 0.2 : 0.1, max: (m) => m === 'curva' ? 0.9 : 0.8, paso: 0.05, unidad: '', dec: 2, vis: (p, m) => m === 'plataforma' || (m === 'curva' && p.sup === 'otra') },
    { id: 'mud', tipo: 'rango', rotulo: () => `Coeficiente dinámico ${sub('μ', 'd')}`, min: 0.05, max: (m, p) => Number((p.mus - 0.05).toFixed(2)), paso: 0.05, unidad: '', dec: 2, vis: (p, m) => m === 'plataforma' || (m === 'curva' && p.sup === 'otra') },
    { id: 'conQ', tipo: 'opciones', rotulo: 'Segunda moneda', opciones: () => [['no', 'no'], ['si', 'sí, moneda Q']], vis: es('plataforma') },
    { id: 'rQ', tipo: 'rango', rotulo: () => `Distancia de Q al eje`, min: 0.05, max: 0.3, paso: 0.01, unidad: 'm', dec: 2, cls: 'c-pos', vis: (p, m) => m === 'plataforma' && p.conQ === 'si' }
  ];
  const val = (x) => typeof x === 'function' ? x(estado.montaje, P()) : x;
  const INICIAL = {
    disco: { m: 0.2, r: 0.4, v: 1, sentido: '1' },
    plataforma: { m: 10, r: 0.2, w: 3, mus: 0.4, mud: 0.3, crece: 'no', conQ: 'no', rQ: 0.1 },
    curva: { m: 1200, r: 50, v: 15, sup: 'seca', mus: 0.8, mud: 0.6 },
    conico: { m: 0.2, L: 0.8, w: 3.8 },
    vertical: { tipo: 'rizo', m: 0.1, r: 0.2, u: 3.5 },
    loma: { m: 900, r: 40, v: 12 }
  };
  const CARRETERA = { seca: { mus: 0.8, mud: 0.6 }, mojada: { mus: 0.4, mud: 0.3 } };
  const GRAFS = {
    disco: ['w2', 'v', 'f', 'r'], plataforma: ['w2', 'w', 'f', 'r'], curva: ['w2', 'v', 'f', 'r'], conico: ['w2', 'w', 'f'], vertical: ['fi'], loma: ['vN']
  };
  const ROT = { w2: 'ω²', w: 'ω', v: 'v', f: 'f', r: 'r' };

  const estado = {
    montaje: 'disco', par: {}, corte: { disco: null, conico: null }, sol: null, t: 0, jugando: false, rapidez: 1, rapidezAMano: false,
    ver: { v: true, a: true, fuerzas: false, valores: true, radio: true, tray: true, huellas: false, componentes: false },
    graf: { disco: 'w2', plataforma: 'w2', curva: 'v', conico: 'w2', vertical: 'fi', loma: 'vN' }, giro: 60, puntos: { disco: [], plataforma: [], curva: [], conico: [] }
  };
  for (const m in INICIAL) estado.par[m] = Object.assign({}, INICIAL[m]);
  const P = () => estado.par[estado.montaje];
  const mKg = () => estado.montaje === 'plataforma' ? P().m / 1000 : P().m;
  function cfgFisica() {
    const p = P(), m = estado.montaje;
    if (m === 'disco') return { montaje: m, m: p.m, r: p.r, v: p.v, sentido: Number(p.sentido), corte: estado.corte.disco };
    if (m === 'plataforma') return { montaje: m, m: p.m / 1000, r: p.r, w: p.w, mus: p.mus, mud: p.mud, crece: p.crece === 'si', rQ: p.conQ === 'si' ? p.rQ : null };
    if (m === 'curva') return { montaje: m, m: p.m, r: p.r, v: p.v, mus: p.mus, mud: p.mud };
    if (m === 'conico') return { montaje: m, m: p.m, L: p.L, w: p.w, corte: estado.corte.conico };
    if (m === 'vertical') return { montaje: m, tipo: p.tipo, m: p.m, r: p.r, u: p.u };
    return { montaje: m, m: p.m, r: p.r, v: p.v };
  }

  /* ---------- Cálculo ---------- */
  function ejeLindo(lo, hi) {
    for (let e = -4; e < 6; e++) for (const b of [1, 2, 5]) {
      const paso = b * 10 ** e, a = Math.floor(lo / paso + 1e-9) * paso, z = Math.max(a + paso, Math.ceil(hi / paso - 1e-9) * paso);
      if ((z - a) / paso <= 5.001) return { min: a, max: z, mayor: paso, menor: paso / 2 };
    }
    return { min: lo, max: hi, mayor: (hi - lo) / 4, menor: (hi - lo) / 8 };
  }
  function ejeH(hi) { const e = ejeLindo(0, hi); return { max: e.max, pasoH: { mayor: e.mayor, menor: e.menor } }; }
  function repite(sol) {
    const m = sol.cfg.montaje;
    if (m === 'disco' || m === 'conico') return sol.cfg.corte === null;
    if (m === 'plataforma') return !sol.cfg.crece && sol.cuerpos.every(b => b.tD === null);
    return m === 'vertical' && sol.cfg.tipo !== 'rizo' && sol.destino !== 'suelta';
  }
  function recalcular(conT) {
    const sol = Ci.simular(cfgFisica());
    estado.sol = sol; estado.t = conT ? Math.min(estado.t, sol.tFin) : 0;
    const M = { v: 0, a: 0, F: 0 };
    for (let i = 0; i <= 300; i++) {
      const e = sol.estado(sol.tFin * i / 300);
      for (const s of e.Q ? [e, e.Q] : [e]) {
        // la caída final no fija la escala de las flechas
        if (s.fase === 'cae' && estado.montaje === 'plataforma') continue;
        M.v = Math.max(M.v, s.rapidez); M.a = Math.max(M.a, s.aMod); for (const f of s.fuerzas) M.F = Math.max(M.F, f.mod);
      }
    }
    estado.max = M; estado.repite = repite(sol);
    $('barraTiempo').max = sol.tFin;
    if (!estado.rapidezAMano) {
      const ref = estado.repite && sol.T ? sol.T : sol.cfg.montaje === 'vertical' ? sol.tFin / 1.5 : sol.cfg.corte !== null && sol.cfg.corte !== undefined ? sol.T : sol.tFin;
      estado.rapidez = ref < 0.35 ? 0.1 : ref < 0.9 ? 0.25 : ref < 1.4 ? 0.5 : 1;
      $('rapidez').value = String(estado.rapidez);
    }
  }
  // cámara lenta mientras la moneda desliza (dura alrededor de medio segundo)
  const lenta = (e) => estado.montaje === 'plataforma' && P().crece === 'si' && e.fase !== 'gira' && estado.rapidez > 0.25;

  /* ---------- Gráfica ---------- */
  // Fuerza neta en función de la magnitud elegida, con las demás fijas
  function modeloGrafica(g) {
    const p = P(), m = estado.montaje, M = mKg();
    const r0 = p.r, rDe = (w) => m === 'conico' ? p.L * Math.sin(Ci.thConico(w, p.L)) : r0;
    if (g === 'r') {
      const fijaV = m !== 'plataforma', rMax = m === 'curva' ? 100 : m === 'plataforma' ? Ci.PLAT.R : 0.5, pts = [];
      for (let i = 0; i <= 200; i++) { const r = rMax * i / 200; if (fijaV && r < rMax * 0.04) continue; pts.push([r, fijaV ? M * p.v * p.v / r : M * p.w * p.w * r]); }
      return { pts, xMax: rMax, nota: fijaV ? [['v', true], [' fija', false]] : [['ω', true], [' fija', false]] };
    }
    const wMax = m === 'disco' ? 2.5 / p.r : m === 'plataforma' ? 8 : m === 'curva' ? 30 / p.r : Ci.wConico(Ci.CONICO.thMax, p.L), pts = [];
    const fx = { w2: (w) => w * w, w: (w) => w, v: (w) => w * rDe(w), f: (w) => w / PI2 }[g];
    for (let i = 0; i <= 300; i++) { const w = wMax * i / 300; pts.push([fx(w), M * w * w * rDe(w)]); }
    return { pts, xMax: fx(wMax), nota: m === 'conico' ? [['L', true], [' fijo', false]] : [['r', true], [' fijo', false]] };
  }
  function medida() {
    const s = actual(); if (!s || !s.circular) return null;
    return { w2: s.w * s.w, w: s.w, v: s.rapidez, f: s.w / PI2, r: s.r, F: s.m * s.rapidez * s.rapidez / s.r };
  }
  // el cuerpo (P) en el instante actual o, en la curva, mientras gira
  function actual() {
    const sol = estado.sol, e = sol.estado(estado.t);
    if (estado.montaje === 'curva' && !sol.derrapa && !e.circular) return sol.estado((sol.t1 + sol.t2) / 2);
    return e;
  }
  const UNI = { w2: [['ω', true], ['² / rad² s⁻²', false]], w: [['ω', true], [' / rad s⁻¹', false]], v: [['v', true], [' / m s⁻¹', false]], f: [['f', true], [' / Hz', false]], r: [['r', true], [' / m', false]] };
  function dibujarGraf() {
    const m = estado.montaje, g = estado.graf[m], p = P(), sol = estado.sol, e = sol.estado(estado.t);
    if (g === 'fi') return grafPosicion(e);
    if (g === 'vN') return grafLoma();
    const mod = modeloGrafica(g), mili = m === 'plataforma', kilo = m === 'curva', esc = mili ? 1000 : kilo ? 0.001 : 1;
    const lim = m === 'plataforma' || m === 'curva' ? p.mus * mKg() * G * esc : null, q = medida(), reg = estado.puntos[m];
    const pts = mod.pts.map(z => [z[0], z[1] * esc]);
    let Fmax = Math.max(...pts.map(z => z[1]), 1e-6);
    if (g === 'r' && m !== 'plataforma') Fmax = Math.min(Fmax, 3.2 * (q ? q.F * esc : lim || Fmax));
    if (lim) Fmax = Math.min(Fmax, 1.7 * lim);
    Fmax = Math.max(Fmax, lim || 0, q ? q.F * esc : 0, ...reg.map(z => z.F * esc).filter(F => F < 3 * Fmax));
    const ejeX = ejeH(Math.max(mod.xMax, ...reg.map(z => z[g])));
    const lejos = lim ? pts.filter(z => z[1] > lim) : [], cerca = lim ? pts.filter(z => z[1] <= lim) : pts;
    const curvas = [{ puntos: cerca, color: Es.NETA, ancho: 2.8 }];
    if (lejos.length) curvas.push({ puntos: lejos, color: Es.NETA, ancho: 2, raya: [5, 5], alfa: 0.4 });
    if (lim) curvas.push({ puntos: [[0, lim], [ejeX.max, lim]], color: FZ.Ff.color, ancho: 2, raya: [7, 4] });
    const Gm = Gr.dibujarGrafica($('gExtra'), {
      eje: ejeLindo(0, Fmax * 1.08), hMax: ejeX.max, pasoH: ejeX.pasoH, rotulo: [['F', true], ['neta', false, true], [mili ? ' / mN' : kilo ? ' / kN' : ' / N', false]], color: Es.NETA, rotuloH: UNI[g],
      curvas, rotulos: [[mod.nota, COL.suave]]
    });
    if (!Gm) return;
    const ctx = $('gExtra').getContext('2d');
    ctx.save(); ctx.beginPath(); ctx.rect(Gm.x0 - 8, Gm.y0 - 8, Gm.x1 - Gm.x0 + 16, Gm.y1 - Gm.y0 + 16); ctx.clip();
    for (const z of reg) { ctx.beginPath(); ctx.arc(Gm.X(z[g]), Gm.Y(z.F * esc), 4, 0, PI2); ctx.fillStyle = '#FFF'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = COL.azulOsc; ctx.stroke(); }
    if (q) { ctx.beginPath(); ctx.arc(Gm.X(q[g]), Gm.Y(q.F * esc), 6, 0, PI2); ctx.fillStyle = Es.NETA; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#FFF'; ctx.stroke(); }
    ctx.restore();
    if (lim) Gr.textoRico(ctx, [['máximo: ', false], ['μ', true], ['s', false, true], ['F', true], ['N', false, true]], Gm.x0 + 8, Gm.Y(lim) - 10, 12, FZ.Ff.color, 'left', true);
  }
  // Fuerza de la cuerda, la pista o la varilla según la posición en la vuelta
  function grafPosicion(e) {
    const sol = estado.sol, c = sol.cfg, f = sol.tipoF, col = FZ[f].color, pts = [];
    const fMax = sol.destino === 'completa' ? PI2 : sol.destino === 'oscila' ? sol.fiMax : sol.fiSuelta;
    for (let i = 0; i <= 240; i++) { const fi = fMax * i / 240, v2 = sol.libre ? Math.max(0, c.u * c.u - 2 * G * c.r * (1 - Math.cos(fi))) : c.u * c.u; pts.push([fi / RAD, Ci.radial(c.m, c.r, v2, fi)]); }
    const F = pts.map(z => z[1]), eje = ejeLindo(Math.min(0, ...F) * 1.05, Math.max(...F) * 1.3);
    const marcas = [{ t: 0, y: pts[0][1], nombre: 'abajo' }]; if (sol.arriba) marcas.push({ t: 180, y: sol.arriba.F, nombre: 'arriba' });
    let cur; if (e.circular) { let a = e.fi % PI2; if (a < 0) a = -a; cur = { t: a / RAD, y: e.sujecion }; }
    const rot = { FT: 'tensión de la cuerda', FN: 'normal de la pista', FV: 'varilla: + tira, − empuja' }[f];
    Gr.dibujarGrafica($('gExtra'), { eje, hMax: 360, pasoH: { mayor: 90, menor: 45 }, rotulo: [['F', true], [FZ[f].sub, false, true], [' / N', false]], color: col, rotuloH: [['posición / °', false]],
      curvas: [{ puntos: pts, color: col }], marcas, cursor: cur, rotulos: [[[[rot, false]], COL.suave]] });
  }
  function grafLoma() {
    const p = P(), mg = p.m * G, vd = Ci.vDespega(p.r), pts = [], eje = ejeH(30);
    for (let i = 0; i <= 100; i++) { const v = Math.min(30, vd) * i / 100; pts.push([v, (mg - p.m * v * v / p.r) / 1000]); }
    const N = p.v <= vd ? (mg - p.m * p.v * p.v / p.r) / 1000 : 0;
    Gr.dibujarGrafica($('gExtra'), { eje: ejeLindo(0, mg / 1000 * 1.08), hMax: 30, pasoH: eje.pasoH, rotulo: [['F', true], ['N', false, true], [' / kN', false]], color: FZ.FN.color, rotuloH: UNI.v,
      curvas: [{ puntos: [[0, mg / 1000], [30, mg / 1000]], color: FZ.Fg.color, ancho: 2, raya: [7, 4] }, { puntos: pts, color: FZ.FN.color }].concat(vd < 30 ? [{ puntos: [[vd, 0], [30, 0]], color: FZ.FN.color, ancho: 4 }] : []),
      cursor: { t: p.v, y: N }, rotulos: [[[['en la cima; a trazos, ', false], ['F', true], ['g', false, true]], COL.suave]] });
  }

  /* ---------- Dibujo ---------- */
  const fz = (tipo, z) => ({ tipo, x: 0, y: 0, z, mod: Math.abs(z) });
  const estatico = (m, fuerzas) => { const n = fuerzas.reduce((s, f) => s + f.z, 0); return { m, fuerzas, a: [0, 0, n / m], neta: [0, 0, n], netaMod: Math.abs(n), incl: 0 }; };
  function comparacion() {
    const sol = estado.sol, c = sol.cfg, mg = c.m * G;
    let pares;
    if (estado.montaje === 'loma') {
      pares = [{ titulo: 'Detenido', e: estatico(c.m, [fz('Fg', -mg), fz('FN', mg)]) },
        sol.cima ? { titulo: 'Cima, a ' + numero(c.v, 1) + ' m s⁻¹', e: estatico(c.m, [fz('Fg', -mg), fz('FN', sol.cima.F)]) } : { titulo: 'Cima, a ' + numero(c.v, 1) + ' m s⁻¹', texto: 'despega antes\nde la cima' }];
    } else {
      const ab = { titulo: 'Punto más bajo', e: estatico(c.m, [fz('Fg', -mg), fz(sol.tipoF, sol.abajo.F)]) };
      let ar;
      if (sol.arriba) ar = { titulo: 'Punto más alto', e: estatico(c.m, [fz('Fg', -mg)].concat(Math.abs(sol.arriba.F) > 1e-9 * mg ? [fz(sol.tipoF, -sol.arriba.F)] : [])) };
      else ar = { titulo: 'Punto más alto', texto: 'no llega\na ese punto' };
      pares = [ab, ar];
    }
    const Fmax = Math.max(...pares.filter(p => p.e).flatMap(p => p.e.fuerzas.map(f => f.mod)));
    Es.dibujarComparacion($('gMedio'), { pares, Fmax, forma: estado.montaje === 'loma' || sol.cfg.tipo === 'rizo' ? 'caja' : 'bola' });
  }
  function notaNeta(e) {
    const m = estado.montaje;
    if (e.netaMod < 1e-9 * e.m * G) return null;
    if (e.fase === 'cae' || e.fase === 'aire' || e.fase === 'suelta') return 'solo actúa el peso: cae en parábola';
    if (e.fase === 'desliza') return 'contraria al deslizamiento; no basta para que gire';
    if (e.fase === 'derrapa') return 'contraria a la velocidad: el auto frena';
    if (e.alfa) return 'casi hacia el centro: una parte pequeña aumenta la rapidez';
    if (m === 'vertical' && estado.sol.libre && Math.abs(Math.sin(e.fi)) > 0.03) return 'no apunta al centro: la rapidez está cambiando';
    return 'apunta al centro: hace de fuerza centrípeta';
  }
  function listaAvisos(e) {
    const A = [], amb = (t) => A.push([t, COL.ambar, COL.ambarFondo]);
    const T = { desliza: 'La moneda desliza', cae: estado.montaje === 'conico' ? 'Hilo cortado: cae en parábola' : 'La moneda cae', derrapa: 'Derrapa', parado: 'Se detuvo', aire: 'Está en el aire', suelta: P().tipo === 'cuerda' ? 'Cuerda floja' : 'Perdió el contacto', libre: 'Cuerda cortada: sigue recto', cuelga: 'No se separa de la vertical' }[e.fase];
    if (T) amb(T);
    const f = lenta(e) && estado.jugando ? 0.25 : estado.rapidez;
    if (f < 1) A.push(['Cámara lenta ×' + numero(f, f < 0.2 ? 1 : f === 0.5 ? 1 : 2), COL.violeta, COL.violetaFondo]);
    return A;
  }
  function dibujarTodo() {
    const sol = estado.sol, e = sol.estado(estado.t), m = estado.montaje, vertical = m === 'vertical' || m === 'loma';
    const mili = m === 'plataforma'; e.mili = mili; if (e.Q) e.Q.mili = mili;
    Es.dibujarEscena($('escena'), { sol, est: e, ver: estado.ver, max: estado.max, jugando: estado.jugando, avisos: listaAvisos(e), mili });
    Es.dibujarDCL($('gDCL'), { est: e, Fmax: estado.max.F, ver: estado.ver, vertical, forma: m === 'conico' || (m === 'vertical' && P().tipo !== 'rizo') ? 'bola' : 'caja', mili, nota: notaNeta(e), centro: e.circular,
      titulo: e.Q ? 'Diagrama de cuerpo libre de P' : m === 'conico' ? 'Diagrama de cuerpo libre (plano del hilo)' : vertical ? 'Diagrama de cuerpo libre' : 'Diagrama de cuerpo libre (visto de lado)' });
    if (vertical) comparacion();
    else {
      const D = e.circular && !e.alfa ? Ci.variacionV(sol, estado.t, estado.giro * RAD) : null;
      Es.dibujarVelocidades($('gMedio'), { D, vacio: e.alfa ? 'Solo con ω constante' : m === 'curva' && !sol.derrapa ? 'En la recta v no cambia.\nAparece al entrar en la curva.' : 'Solo mientras gira' });
    }
    dibujarGraf();
    $('valT').innerHTML = `${v_('t')} = ${numero(estado.t, 2)} s`;
    lecturas(e);
    actualizarBoton();
  }

  /* ---------- Lecturas ---------- */
  const fF = (x) => estado.montaje === 'plataforma' ? c3(x * 1000) : c3(x);
  function lecturas(e) {
    const sol = estado.sol, m = estado.montaje, c = sol.cfg, dos = !!e.Q, cs = dos ? [e, e.Q] : [e], uF = m === 'plataforma' ? 'mN' : 'N';
    const fila = (cls, th, f, u) => `<tr class="${cls}"><th>${th}</th>${cs.map(s => `<td>${f(s)}</td>`).join('')}<td class="u">${u}</td></tr>`;
    const si = (f) => (s) => s.circular ? f(s) : '—';
    let h = dos ? '<tr class="cab"><td></td><td class="ca">P</td><td class="cb">Q</td><td></td></tr>' : '';
    h += fila('c-vel', `${v_('v')} <small>rapidez</small>`, s => c3(s.rapidez), 'm s⁻¹');
    if (m !== 'loma') {
      h += fila('c-pos', `${v_('r')} <small>radio</small>`, si(s => s.r >= 20 ? numero(s.r, 0) : n2(s.r)), 'm');
      h += fila('c-w', `${v_('ω')} <small>= ${v_('v')}/${v_('r')}</small>`, si(s => c3(s.w)), 'rad s⁻¹');
      if (m !== 'curva') h += fila('c-w', `<small>en vueltas por minuto</small>`, si(s => numero(s.w * 60 / PI2, 1)), 'rpm');
      if (!(m === 'vertical' && sol.libre) && !e.alfa) {
        h += fila('', `${v_('T')} <small>período = 2π/${v_('ω')}</small>`, si(s => s.w > 0 ? c3(PI2 / s.w) : '—'), 's');
        h += fila('', `${v_('f')} <small>frecuencia = 1/${v_('T')}</small>`, si(s => numero(s.w / PI2, s.w < 6.28 ? 3 : 2)), 'Hz');
      }
      if (m === 'conico') h += fila('c-th', `${v_('θ')} <small>con la vertical</small>`, () => numero(sol.th / RAD, 1), '°');
    }
    h += fila('c-ace', `${v_('a')} <small>${e.circular && !(m === 'vertical' && sol.libre) ? `= ${v_('v')}²/${v_('r')}` : 'aceleración'}</small>`, s => c3(s.aMod), 'm s⁻²');
    $('tablaLecturas').innerHTML = h;
    // fuerzas
    const orden = ['Fg', 'FN', 'Ff', 'FT', 'FV'], quien = { Fg: 'la Tierra', FN: { plataforma: 'la plataforma', disco: 'el aire de la mesa', curva: 'la carretera', loma: 'la carretera', vertical: 'la pista' }[m], Ff: m === 'plataforma' ? 'la plataforma' : 'la carretera', FT: m === 'conico' ? 'el hilo' : 'la cuerda', FV: 'la varilla' };
    let t = '';
    for (const k of orden) {
      if (!cs.some(s => s.fuerzas.some(f => f.tipo === k))) continue;
      t += fila('', `<span style="color:${FZ[k].color}">${sub('F', FZ[k].sub)}</span> <small>${quien[k]}</small>`, s => { const f = s.fuerzas.find(q => q.tipo === k); return f ? fF(f.mod) : '—'; }, uF);
    }
    t += fila('c-suma c-ace', `<b>${sub('F', 'neta')}</b> <small>suma = ${v_('ma')}</small>`, s => fF(s.netaMod), uF);
    $('tablaFuerzas').innerHTML = t;
    // estado
    let txt = '', cls = 'reposo';
    const pc = (x) => numero(x * 100, 0) + ' %';
    if (m === 'disco') txt = e.circular ? `La cuerda da la fuerza hacia el centro: ${sub('F', 'neta')} = ${sub('F', 'T')}.` : (cls = 'desliza', 'Sin cuerda no hay fuerza neta: sale por la tangente, en línea recta y con rapidez constante.');
    if (m === 'plataforma') {
      const uno = (s, q) => s.fase === 'gira' ? (s.rapidez === 0 && !e.alfa ? `${q}está en reposo.` : `${q}gira: el rozamiento usado es el ${pc(s.uso)} del máximo.`) : (cls = 'desliza', s.fase === 'desliza' ? `${q}desliza: el rozamiento no alcanza para ${v_('ω')}²${v_('r')} y se aleja del eje.` : `${q}salió de la plataforma.`);
      txt = dos ? uno(e, 'P ') + '<br>' + uno(e.Q, 'Q ') : uno(e, '').replace(/^./, x => x.toUpperCase());
    }
    if (m === 'curva') txt = sol.derrapa && e.fase !== 'recta' ? (cls = 'desliza', `Derrapa: haría falta ${numero(c.m * c.v * c.v / c.r, 0)} N y el rozamiento llega a ${numero(c.mus * c.m * G, 0)} N.`) : e.circular ? `Gira: usa el ${pc(e.uso)} del rozamiento máximo.` : `En la recta, a rapidez constante, ${sub('F', 'neta')} = 0.`;
    if (m === 'conico') txt = e.fase === 'cae' ? (cls = 'desliza', 'Sin hilo solo actúa el peso: sale por la tangente y cae en parábola.') : e.fase === 'cuelga' ? (cls = 'desliza', `Con ${v_('ω')} ≤ √(${v_('g')}/${v_('L')}) = ${n2(Math.sqrt(G / c.L))} rad s⁻¹ el hilo se queda vertical.`) : `${sub('F', 'T')} cos ${v_('θ')} = ${v_('mg')} y ${sub('F', 'T')} sen ${v_('θ')} = ${sub('F', 'neta')}.`;
    if (m === 'vertical') {
      if (sol.destino === 'completa') txt = !sol.libre ? (sol.arriba.F < -1e-9 ? 'Arriba la varilla empuja la bola (el peso solo ya es mayor que la fuerza neta).' : 'La varilla tira de la bola en toda la vuelta.') : `Completa la vuelta: arriba ${v_('v')} = ${n2(sol.arriba.v)} m s⁻¹, y √(${v_('gr')}) = ${n2(Math.sqrt(G * c.r))} m s⁻¹.`;
      else if (sol.destino === 'oscila') { txt = 'No pasa de la altura del centro: sube y vuelve a bajar sin soltarse.'; cls = 'desliza'; }
      else { txt = c.tipo === 'cuerda' ? 'No completa la vuelta: la cuerda se afloja antes de llegar arriba.' : 'No completa la vuelta: pierde el contacto con la pista antes de llegar arriba.'; cls = 'desliza'; }
    }
    if (m === 'loma') txt = sol.despega ? (cls = 'desliza', `Despega: ${v_('v')} es mayor que √(${v_('gr')}) = ${numero(Ci.vDespega(c.r), 1)} m s⁻¹.`) : `En la cima ${sub('F', 'N')} = ${numero(sol.cima.F, 0)} N, menor que el peso (${numero(c.m * G, 0)} N).`;
    const el = $('estadoCirc'); el.className = 'estado-roz ' + cls; if (el.innerHTML !== txt) el.innerHTML = txt;
    $('notaCirc').innerHTML = {
      disco: 'La mesa de aire sostiene el disco sin rozamiento: la cuerda queda horizontal.',
      plataforma: `Al deslizar, el motor mantiene ${v_('ω')} fija y el rozamiento pasa a ser dinámico.`,
      curva: 'Modelo: rapidez constante y, si derrapa, ruedas bloqueadas que frenan con rozamiento dinámico.',
      conico: `Al mover un control se ve el nuevo movimiento estable, no el cambio. ${v_('T')} es el período; ${sub('F', 'T')}, la tensión.`,
      vertical: sol.libre ? 'Sin rozamiento: la rapidez baja al subir y aumenta al bajar.' : 'El motor mantiene la rapidez. Fuera de los puntos más alto y más bajo, la varilla también empuja de lado para equilibrar el peso.',
      loma: 'Modelo: rapidez constante. El rozamiento de la carretera compensa la parte del peso a lo largo de la pendiente.'
    }[m];
  }

  /* ---------- Reproducción ---------- */
  let ultimoT = null;
  function cuadro(ahora) {
    if (!estado.jugando) { ultimoT = null; return; }
    const fin = estado.sol.tFin;
    if (ultimoT !== null) {
      const f = lenta(estado.sol.estado(estado.t)) ? 0.25 : estado.rapidez;
      let t = estado.t + Math.min(0.05, (ahora - ultimoT) / 1000) * f;
      if (t >= fin) { if (estado.repite) t -= fin; else { t = fin; estado.jugando = false; } }
      estado.t = t;
    }
    ultimoT = ahora;
    dibujarTodo();
    if (estado.jugando) requestAnimationFrame(cuadro); else ultimoT = null;
  }
  function actualizarBoton() {
    const fin = estado.t >= estado.sol.tFin - 1e-9, m = estado.montaje;
    $('btnPlay').setAttribute('aria-label', estado.jugando ? 'Pausar' : 'Empezar');
    $('txtPlay').textContent = estado.jugando ? 'Pausar' : (fin && estado.t > 0 ? 'Repetir' : estado.t > 0 ? 'Seguir' : 'Empezar');
    $('icoPlay').hidden = estado.jugando; $('icoPausa').hidden = !estado.jugando;
    $('barraTiempo').value = estado.t;
    const b = $('btnCortar'), hay = m === 'disco' || m === 'conico';
    b.hidden = !hay;
    if (hay) { const txt = estado.corte[m] === null ? (m === 'disco' ? 'Cortar la cuerda' : 'Cortar el hilo') : (m === 'disco' ? 'Volver a atar la cuerda' : 'Volver a atar el hilo'); if (b.textContent !== txt) b.textContent = txt; }
    const bq = $('btnRegistrar'); bq.hidden = !estado.puntos[m]; $('btnBorrar').hidden = !(estado.puntos[m] && estado.puntos[m].length);
    if (!bq.hidden) bq.disabled = !medida();
  }
  function reproducir() {
    if (estado.t >= estado.sol.tFin - 1e-9) estado.t = 0;
    if (!estado.jugando) { estado.jugando = true; ultimoT = null; requestAnimationFrame(cuadro); }
    dibujarTodo();
  }
  function pausar() { estado.jugando = false; if (estado.sol) actualizarBoton(); }
  function irA(t) { estado.t = Math.min(estado.sol.tFin, Math.max(0, t)); dibujarTodo(); }
  function cortar() {
    const m = estado.montaje;
    if (estado.corte[m] === null) { estado.corte[m] = estado.t; recalcular(true); reproducir(); }
    else { estado.corte[m] = null; pausar(); recalcular(); dibujarTodo(); }
  }
  $('btnCortar').addEventListener('click', cortar);
  $('btnPlay').addEventListener('click', () => (estado.jugando ? (pausar(), dibujarTodo()) : reproducir()));
  $('btnReiniciar').addEventListener('click', () => { pausar(); irA(0); });
  $('btnAtras').addEventListener('click', () => { pausar(); irA(estado.t - 0.05); });
  $('btnAdelante').addEventListener('click', () => { pausar(); irA(estado.t + 0.05); });
  $('barraTiempo').addEventListener('input', (e) => { pausar(); irA(Number(e.target.value)); });
  $('rapidez').addEventListener('change', (e) => { estado.rapidez = Number(e.target.value); estado.rapidezAMano = true; dibujarTodo(); });
  $('btnRegistrar').addEventListener('click', () => { const q = medida(), L = estado.puntos[estado.montaje]; if (!q) return; if (!L.some(z => Math.abs(z.w - q.w) < 1e-6 && Math.abs(z.r - q.r) < 1e-6 && Math.abs(z.F - q.F) < 1e-9)) L.push(q); if (L.length > 12) L.shift(); dibujarTodo(); });
  $('btnBorrar').addEventListener('click', () => { estado.puntos[estado.montaje] = []; dibujarTodo(); });
  $('giro').addEventListener('input', (e) => { estado.giro = Number(e.target.value); $('oGiro').textContent = estado.giro + '°'; dibujarTodo(); });

  /* ---------- Controles ---------- */
  const lbl = (c) => typeof c.rotulo === 'function' ? c.rotulo(estado.montaje, P()) : c.rotulo;
  function texto(c, x) { if (c.tipo === 'opciones') return ''; const u = val(c.unidad); return numero(x, val(c.dec)) + (u ? ' ' + u : ''); }
  function construirControles() {
    const par = P(), m = estado.montaje, vis = CONTROLES.filter(c => !c.vis || c.vis(par, m));
    $('controles').innerHTML = vis.map(c => {
      if (c.tipo === 'opciones') return `<div class="opciones-ctl" id="g-${c.id}"><label for="c-${c.id}">${lbl(c)}</label><select id="c-${c.id}">${c.opciones().map(o => `<option value="${o[0]}"${o[0] === par[c.id] ? ' selected' : ''}>${o[1]}</option>`).join('')}</select></div>`;
      const x = par[c.id];
      return `<div class="deslizador ${c.cls || ''}" id="g-${c.id}"><div class="fila"><label for="c-${c.id}">${lbl(c)}</label><output id="o-${c.id}">${texto(c, x)}</output></div>
        <input type="range" id="c-${c.id}" min="${val(c.min)}" max="${val(c.max)}" step="${val(c.paso)}" value="${x}"></div>`;
    }).join('');
    for (const c of vis) $('c-' + c.id).addEventListener(c.tipo === 'opciones' ? 'change' : 'input', () => alCambiar(c));
    // elementos que dependen del montaje
    const opciones = GRAFS[m], g = $('selectorGraf');
    g.innerHTML = opciones.length < 2 ? '' : opciones.map(k => `<button class="boton mini${estado.graf[m] === k ? ' activo' : ''}" data-graf="${k}" aria-pressed="${estado.graf[m] === k}"><span>${v_('F')}–${k === 'w2' ? v_('ω') + '²' : v_(ROT[k])}</span></button>`).join('');
    g.querySelectorAll('.boton').forEach(b => b.addEventListener('click', () => { estado.graf[m] = b.dataset.graf; construirControles(); dibujarTodo(); }));
    $('grupoGiro').hidden = m === 'vertical' || m === 'loma';
    $('grupoComp').hidden = m !== 'conico';
  }
  // Mantiene las combinaciones posibles: μd < μs, ángulo ≤ 70° y la franja de la loma que no se ofrece
  function ajustar(id, antes) {
    const p = P(), m = estado.montaje; let aviso = '';
    if (m === 'curva' && id === 'sup' && CARRETERA[p.sup]) Object.assign(p, CARRETERA[p.sup]);
    if (p.mud !== undefined && p.mud > p.mus - 0.05 + 1e-9) p.mud = Number((p.mus - 0.05).toFixed(2));
    if (m === 'conico') { const t = Number(redondo(Ci.wConico(Ci.CONICO.thMax, p.L), 0.1).toFixed(1)); if (p.w > t) { p.w = t; aviso = 'La simulación llega hasta θ = 70°.'; } }
    if (m === 'vertical' && id === 'tipo') { p.u = p.tipo === 'varilla' ? 1.5 : 3.5; if (p.tipo === 'varilla') p.r = 0.3; else p.r = 0.2; }
    if (m === 'loma' && Ci.enFranja(p.v, p.r)) { const sube = id === 'v' && p.v > antes; while (Ci.enFranja(p.v, p.r)) p.v = Number((p.v + (sube ? 0.5 : -0.5)).toFixed(1)); }
    if (m === 'plataforma' && p.conQ === 'si' && Math.abs(p.rQ - p.r) < 1e-9) aviso = 'P y Q están a la misma distancia: se ven una encima de la otra.';
    $('aviso').textContent = aviso;
  }
  const REHACER = ['tipo', 'sup', 'conQ', 'crece', 'mus', 'L'];
  function alCambiar(c) {
    const par = P(), el = $('c-' + c.id), m = estado.montaje, paso = val(c.paso), antes = par[c.id];
    const x = c.tipo === 'opciones' ? el.value : Number((Math.round(Number(el.value) / paso) * paso).toFixed(4));
    if (x === antes) return;
    const seguia = estado.jugando && estado.repite;
    if (!seguia) pausar();
    par[c.id] = x;
    if (m === 'disco' || m === 'conico') estado.corte[m] = null;
    ajustar(c.id, antes);
    if (REHACER.includes(c.id)) {
      if (c.tipo === 'opciones') { construirControles(); const n = $('c-' + c.id); if (n) n.focus(); }
      else for (const id of ['mud', 'w']) { const k = CONTROLES.find(q => q.id === id), n = $('c-' + id); if (n) { n.max = val(k.max); n.value = par[id]; $('o-' + id).textContent = texto(k, par[id]); } }
    }
    if (c.tipo !== 'opciones') { $('o-' + c.id).textContent = texto(c, par[c.id]); if (Number(el.value) !== par[c.id]) el.value = par[c.id]; }
    recalcular();
    if (seguia && !estado.repite) pausar();
    dibujarTodo();
  }
  function ponerMontaje(m) {
    pausar();
    estado.montaje = m; estado.rapidezAMano = false;
    if (m in estado.corte) estado.corte[m] = null;
    document.querySelectorAll('#escenas .nivel').forEach(b => { const a = b.dataset.montaje === m; b.classList.toggle('activo', a); b.setAttribute('aria-pressed', String(a)); });
    ajustar(null); construirControles(); recalcular(); dibujarTodo();
  }
  document.querySelectorAll('#escenas .nivel').forEach(b => b.addEventListener('click', () => ponerMontaje(b.dataset.montaje)));
  for (const [id, k] of [['chkV', 'v'], ['chkA', 'a'], ['chkFuerzas', 'fuerzas'], ['chkValores', 'valores'], ['chkTray', 'tray'], ['chkHuellas', 'huellas'], ['chkComp', 'componentes']]) {
    $(id).checked = estado.ver[k];
    $(id).addEventListener('change', (e) => { estado.ver[k] = e.target.checked; dibujarTodo(); });
  }
  document.addEventListener('keydown', (e) => {
    const tag = (e.target.tagName || '').toLowerCase();
    if (['input', 'select', 'button', 'summary'].includes(tag)) return;
    if (e.code === 'Space') { e.preventDefault(); estado.jugando ? (pausar(), dibujarTodo()) : reproducir(); }
    else if (e.key === 'ArrowRight') { pausar(); irA(estado.t + 0.05); }
    else if (e.key === 'ArrowLeft') { pausar(); irA(estado.t - 0.05); }
  });

  // ---------- Inicio ----------
  ponerMontaje('disco');
  new ResizeObserver(() => dibujarTodo()).observe(document.querySelector('.taller'));
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(dibujarTodo);
  window.__simCircular = { estado, irA, dibujarTodo, recalcular, P, ponerMontaje, reproducir, pausar, cortar, construirControles };
})();
