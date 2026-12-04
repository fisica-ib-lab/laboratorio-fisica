/* Simulación A.2 · Choques — Construir (pantalla). Los datos y la corrección están en construir-datos.js. */

(function () {
  'use strict';
  const { numero } = window.Cinematica;
  const Gr = window.Graficas, Es = window.ChoquesEscena, D = window.ConstruirChoques;
  const { COL, LETRA, prepararLienzo, textoRico, pildora, flecha, rectRedondo } = Gr;
  const $ = (id) => document.getElementById(id);
  const v_ = (x) => `<span class="var">${x}</span>`;
  const sub = (x, s) => `${v_(x)}<sub>${s}</sub>`;
  const n2 = (x) => numero(x, 2), n3 = (x) => numero(x, 3);
  const CA = Es.CAR.A.linea, CB = Es.CAR.B.linea;
  const linea = (ctx, x1, y1, x2, y2) => { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); };
  const redondear = (x, p) => Number((Math.round(x / p) * p).toFixed(6));

  const est = { reto: 1, item: { 1: 0, 2: 0, 3: 0, 4: 0 }, trabajo: {}, resp: {}, arrastre: null, geo: null };
  const clave = () => `${est.reto}-${est.item[est.reto]}`;
  const itemActual = () => D.RETOS[est.reto - 1].items[est.item[est.reto]];
  const resp = () => (est.resp[clave()] = est.resp[clave()] || { intentos: 0 });

  /* ---------- Estado inicial del trabajo del alumno ---------- */
  function trabajoInicial() {
    const it = itemActual();
    if (est.reto === 1) return { vA: it.uA, vB: it.uB };
    if (est.reto === 2) { const g = D.rejilla2(it); return { te: redondear(g.tMax * 0.35, g.pasoT), tp: redondear(g.tMax * 0.175, g.pasoT), Fk: redondear(g.Fmax * 0.25, g.pasoF) }; }
    if (est.reto === 3) { if (it.tipo !== 'dibujo') return {}; const g = D.rejilla3(it); return { t0: redondear(g.tMax * 0.55, g.pasoT), tp: redondear(g.tMax * 0.68, g.pasoT), te: redondear(g.tMax * 0.9, g.pasoT), Fp: redondear(g.Fmax * 0.3 * Math.sign(it.Fp), g.pasoF) }; }
    return { q: [0.1, 0.1] };
  }
  const T = () => (est.trabajo[clave()] = est.trabajo[clave()] || trabajoInicial());

  /* ---------- Dibujo ---------- */
  function dibujar() {
    const cv = $('cLienzo');
    if (!cv || cv.offsetParent === null) return;
    const { ctx, w, h } = prepararLienzo(cv);
    if (w < 40) return;
    est.geo = null;
    if (est.reto === 1) dibujar1(ctx, w, h);
    else if (est.reto === 2) dibujarFt(ctx, w, h, 2);
    else if (est.reto === 3) { if (itemActual().tipo === 'dibujo') dibujarFt(ctx, w, h, 3); else dibujarTexto(ctx, w, h); }
    else dibujar4(ctx, w, h);
    if (est.reto === 1) barras1();
  }
  function dibujarTexto(ctx, w, h) {
    ctx.font = `16px ${LETRA}`; ctx.fillStyle = COL.suave; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('Responde en el recuadro de la derecha.', w / 2, h / 2);
  }
  function riel(ctx, x0, x1, yP) {
    ctx.fillStyle = '#EFE8DC'; ctx.fillRect(x0 - 10, yP + 17, x1 - x0 + 20, 3);
    ctx.fillStyle = '#D3AC84'; ctx.fillRect(x0 - 10, yP + 20, x1 - x0 + 20, 5);
    ctx.fillStyle = Es.MET.claro; ctx.fillRect(x0, yP, x1 - x0, 11); ctx.fillStyle = Es.MET.brillo; ctx.fillRect(x0, yP, x1 - x0, 3);
    ctx.strokeStyle = COL.tinta; ctx.lineWidth = 1.2; ctx.strokeRect(x0, yP, x1 - x0, 11);
  }

  // Reto 1: antes (arriba) y después (abajo, con flechas arrastrables)
  function dibujar1(ctx, w, h) {
    const it = itemActual(), t = T(), r = est.resp[clave()] || {};
    const x0 = 24, x1 = w - 24, pxm = Math.max(140, Math.min(300, (x1 - x0) / 2.2));
    const kv = Math.min(150, (x1 - x0) * 0.17);       // px por m s⁻¹
    const xA = x0 + (x1 - x0) * 0.33, xB = x0 + (x1 - x0) * 0.67;
    const filas = [{ y: h * 0.38, tit: 'Antes', vA: it.uA, vB: it.uB, fijo: true }, { y: h * 0.84, tit: 'Después (tu predicción)', vA: t.vA, vB: t.vB }];
    pildora(ctx, [['derecha +', false]], 52, 16, 13, COL.azul, COL.azulFondo, COL.azulOsc);
    flecha(ctx, 100, 16, 140, 16, COL.azul, 2.5, 10);
    const tipoPar = it.tipo === 'explosion' ? null : it.tipo;
    for (const [k, f] of filas.entries()) {
      ctx.font = `700 14px ${LETRA}`; ctx.fillStyle = COL.azulOsc; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText(f.tit, x0, f.y + 40);
      riel(ctx, x0, x1, f.y);
      // juntos: explosión (antes) y velcro (después); separados en los demás casos
      const juntos = (it.tipo === 'explosion' && k === 0) || (it.tipo === 'unidos' && k === 1), medio = (xA + xB) / 2;
      const xa = juntos ? medio - 0.13 * pxm : xA, xb = juntos ? medio + 0.13 * pxm : xB;
      const expl = it.tipo === 'explosion';
      const gA = Es.dibujarCarrito(ctx, xa, f.y, { letra: 'A', colores: Es.CAR.A, m: it.mA, lado: 1, tipo: expl ? 'embolo' : tipoPar, pasador: expl && k === 0 }, pxm);
      const gB = Es.dibujarCarrito(ctx, xb, f.y, { letra: 'B', colores: Es.CAR.B, m: it.mB, lado: -1, tipo: expl ? 'placa' : tipoPar }, pxm);
      for (const [g, vv, id] of [[gA, f.vA, 'A'], [gB, f.vB, 'B']]) {
        const y = g.yT - 40 - (juntos && id === 'B' ? 26 : 0), xt = g.xc + vv * kv;
        if (Math.abs(vv) > 1e-9) flecha(ctx, g.xc, y, xt, y, COL.vel, 4, 11);
        else { ctx.beginPath(); ctx.arc(g.xc, y, 3, 0, 2 * Math.PI); ctx.fillStyle = COL.vel; ctx.fill(); }
        const yPil = y - 18;
        pildora(ctx, [['v', true], [id, false, true], [(k ? '′' : '') + ' = ' + n2(vv) + ' m s⁻¹', false]], g.xc, yPil, 12, COL.vel, COL.velFondo, COL.vel, 4, w - 4);
        if (k === 1 && !r.bien) {
          ctx.beginPath(); ctx.arc(xt, y, 8, 0, 2 * Math.PI); ctx.fillStyle = 'rgba(46,138,87,0.18)'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = COL.vel; ctx.stroke();
        }
        if (k === 1) { est.geo = est.geo || { kv, y: {}, xc: {} }; est.geo.xc[id] = g.xc; est.geo.y[id] = y; }
      }
      // solución (tras «Ver solución»)
      if (k === 1 && r.vista) {
        const s = D.solucion1(it);
        ctx.save(); ctx.setLineDash([5, 4]);
        for (const [id, vv] of [['A', s.vA], ['B', s.vB]]) { const xc = est.geo.xc[id], y = est.geo.y[id] + 12; if (Math.abs(vv) > 1e-9) flecha(ctx, xc, y, xc + vv * kv, y, COL.suave, 2.5, 9); }
        ctx.restore();
        textoRico(ctx, [['solución (raya gris)', false]], x1, est.geo.y.A + 30, 12, COL.suave, 'right');
      }
    }
  }
  function barras1() {
    const it = itemActual(), t = T();
    const a = { pA: it.mA * it.uA, pB: it.mB * it.uB, EkA: 0.5 * it.mA * it.uA ** 2, EkB: 0.5 * it.mB * it.uB ** 2 };
    const d = { pA: it.mA * t.vA, pB: it.mB * t.vB, EkA: 0.5 * it.mA * t.vA ** 2, EkB: 0.5 * it.mB * t.vB ** 2 };
    Es.dibujarBarras($('cBarras'), {
      etiquetaAntes: 'antes', etiquetaAhora: 'tu después',
      grupos: [
        { tit: [['p', true], [' / kg m s⁻¹', false]], antes: [a.pA, a.pB, a.pA + a.pB], ahora: [d.pA, d.pB, d.pA + d.pB] },
        { tit: [['E', true], ['k', false, true], [' / J', false]], antes: [a.EkA, a.EkB, a.EkA + a.EkB], ahora: [d.EkA, d.EkB, d.EkA + d.EkB] }
      ]
    });
  }

  // Retos 2 y 3: ejes F–t y triángulos
  function dibujarFt(ctx, w, h, reto) {
    const it = itemActual(), t = T(), r = est.resp[clave()] || {};
    const g = reto === 2 ? D.rejilla2(it) : D.rejilla3(it);
    const pasoMayorT = D.lindo(g.tMax / 5), pasoMayorF = D.lindo(g.Fmax / 4);
    const dec = Math.max(0, Math.ceil(-Math.log10(pasoMayorT) - 1e-9));
    const G = Gr.dibujarGrafica($('cLienzo'), {
      eje: { min: -g.Fmax, max: g.Fmax, mayor: pasoMayorF, menor: pasoMayorF / 2 }, hMax: g.tMax, pasoH: { mayor: pasoMayorT, menor: pasoMayorT / 2 },
      fmtH: (x) => numero(x, dec), rotulo: [['F', true], [' / N', false]], color: Es.FUERZA, curvas: [],
      rotulos: reto === 2 ? [[[['F', true], [it.cuerpo === 'pelota' ? ' de la pared sobre la pelota' : ' sobre el carrito', false]], CA]] : [[[['F', true], [' de A sobre B (dada)', false]], CB], [[['F', true], [' de B sobre A (la tuya)', false]], CA]],
      extraArr: reto === 3 ? 17 : 0
    });
    if (!G) return;
    est.geo = { G, g };
    const tri = (p, col, relleno, raya) => {
      ctx.save();
      ctx.beginPath(); ctx.moveTo(G.X(p[0][0]), G.Y(0)); for (const q of p) ctx.lineTo(G.X(q[0]), G.Y(q[1])); ctx.closePath();
      ctx.globalAlpha = 0.22; ctx.fillStyle = col; if (relleno) ctx.fill(); ctx.globalAlpha = 1;
      if (raya) ctx.setLineDash(raya);
      ctx.beginPath(); ctx.moveTo(G.X(p[0][0]), G.Y(p[0][1])); for (const q of p.slice(1)) ctx.lineTo(G.X(q[0]), G.Y(q[1]));
      ctx.lineWidth = 3.5; ctx.strokeStyle = col; ctx.stroke(); ctx.restore();
    };
    const asa = (x, y, col) => { ctx.beginPath(); ctx.arc(G.X(x), G.Y(y), 8, 0, 2 * Math.PI); ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = col; ctx.stroke(); };
    if (reto === 2) {
      if (r.vista) { const F = D.Fpico2(it); tri([[0, 0], [it.dt / 2, F], [it.dt, 0]], COL.suave, false, [6, 4]); }
      tri([[0, 0], [t.tp, t.Fk], [t.te, 0]], CA, true);
      if (!r.bien) { asa(t.tp, t.Fk, CA); asa(t.te, 0, CA); }
      textoRico(ctx, [['Δ', false], ['t', true], [' = ' + n3(t.te) + ' s   ·   ', false], ['F', true], ['máx', false, true], [' = ' + numero(t.Fk, Math.abs(t.Fk) >= 100 ? 0 : 1) + ' N', false]], G.x1, G.y1 - 12, 13, COL.azulOsc, 'right', true);
    } else {
      tri([[it.t0, 0], [it.tp, it.Fp], [it.te, 0]], CB, true);
      if (r.vista) tri([[it.t0, 0], [it.tp, -it.Fp], [it.te, 0]], COL.suave, false, [6, 4]);
      tri([[t.t0, 0], [t.tp, t.Fp], [t.te, 0]], CA, true, [8, 4]);
      if (!r.bien) { asa(t.t0, 0, CA); asa(t.tp, t.Fp, CA); asa(t.te, 0, CA); }
    }
  }

  // Reto 4: vectores en el plano
  function dibujar4(ctx, w, h) {
    const it = itemActual(), t = T(), d = D.datos4(it), r = est.resp[clave()] || {};
    const pts = [[0, 0], d.objetivo];
    let acc = [0, 0]; for (const q of d.dados) { acc = [acc[0] + q[0], acc[1] + q[1]]; pts.push(acc); }
    // la escala depende solo de los datos (no del vector del alumno, para que no cambie al arrastrar)
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
    const mx = Math.max(0.3, ...xs.map(Math.abs), ...ys.map(Math.abs)) * 1.6;
    const k = Math.min((w - 60) / (2 * mx), (h - 60) / (2 * mx));
    const ox = w / 2 - k * (Math.max(...xs) + Math.min(...xs)) / 2, oy = h / 2 + k * (Math.max(...ys) + Math.min(...ys)) / 2;
    const X = (x) => ox + x * k, Y = (y) => oy - y * k;
    est.geo = { X, Y, k, ox, oy, base: acc };
    // cuadrícula cada 0,1 kg m s⁻¹
    ctx.strokeStyle = '#E3E8EF'; ctx.lineWidth = 1;
    for (let g = -3; g <= 3 + 1e-9; g += 0.1) { const x = X(g), y = Y(g); if (x > 0 && x < w) linea(ctx, x, 0, x, h); if (y > 0 && y < h) linea(ctx, 0, y, w, y); }
    ctx.strokeStyle = COL.suave; ctx.lineWidth = 1.3; linea(ctx, 0, Y(0), w, Y(0)); linea(ctx, X(0), 0, X(0), h);
    textoRico(ctx, [['x', true], [' +', false]], w - 6, Y(0) - 10, 12, COL.azulOsc, 'right', true);
    textoRico(ctx, [['y', true], [' +', false]], X(0) + 8, 12, 12, COL.azulOsc, 'left', true);
    textoRico(ctx, [['cuadrícula: 0,1 kg m s⁻¹', false]], 8, h - 10, 12, COL.suave, 'left');
    const et = (partes, x, y, col) => textoRico(ctx, partes, x, y, 13, col, 'center', true);
    if (d.antes) {
      ctx.save(); ctx.setLineDash([7, 4]); flecha(ctx, X(0), Y(0), X(d.antes[0]), Y(d.antes[1]), COL.tinta, 3, 11); ctx.restore();
      et([['p', true], ['A', false, true], [' antes', false]], X(d.antes[0] / 2), Y(d.antes[1] / 2) + 16, COL.tinta);
    } else {
      ctx.beginPath(); ctx.arc(X(0), Y(0), 5, 0, 2 * Math.PI); ctx.fillStyle = COL.tinta; ctx.fill();
      et([['antes: p = 0', false]], X(0) - 4, Y(0) + 18, COL.tinta);
    }
    acc = [0, 0];
    d.dados.forEach((q, i) => {
      const a = acc; acc = [acc[0] + q[0], acc[1] + q[1]];
      flecha(ctx, X(a[0]), Y(a[1]), X(acc[0]), Y(acc[1]), it.explosion ? (i ? '#7A4FB5' : '#2E8A57') : CA, 3.5, 11);
      const nom = it.explosion ? [['p', true], [String(i + 1), false, true]] : [['p', true], ['A', false, true], ['′', false]];
      et(nom, X((a[0] + acc[0]) / 2) - 14, Y((a[1] + acc[1]) / 2) - 12, it.explosion ? (i ? '#7A4FB5' : '#2E8A57') : CA);
    });
    if (r.vista) { const c = D.correcto4(it); ctx.save(); ctx.setLineDash([6, 4]); flecha(ctx, X(acc[0]), Y(acc[1]), X(acc[0] + c[0]), Y(acc[1] + c[1]), COL.suave, 2.5, 10); ctx.restore(); }
    const tip = [acc[0] + t.q[0], acc[1] + t.q[1]];
    flecha(ctx, X(acc[0]), Y(acc[1]), X(tip[0]), Y(tip[1]), CB, 3.5, 11);
    et(it.explosion ? [['p', true], ['3', false, true], [' (la tuya)', false]] : [['p', true], ['B', false, true], ['′ (la tuya)', false]], X((acc[0] + tip[0]) / 2) + 18, Y((acc[1] + tip[1]) / 2) + 14, CB);
    if (!r.bien) { ctx.beginPath(); ctx.arc(X(tip[0]), Y(tip[1]), 8, 0, 2 * Math.PI); ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = CB; ctx.stroke(); }
  }

  /* ---------- Arrastre ---------- */
  function punto(e) { const r = $('cLienzo').getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
  function empezar(e) {
    const r = est.resp[clave()] || {};
    if (r.bien || !est.geo) return;
    const [x, y] = punto(e), t = T(), it = itemActual();
    let cual = null;
    if (est.reto === 1) {
      const g = est.geo, dA = Math.hypot(x - (g.xc.A + t.vA * g.kv), y - g.y.A), dB = Math.hypot(x - (g.xc.B + t.vB * g.kv), y - g.y.B);
      if (Math.min(dA, dB) < 70) cual = dA <= dB ? 'vA' : 'vB';
    } else if (est.reto === 2 || (est.reto === 3 && it.tipo === 'dibujo')) {
      const { G } = est.geo, cand = est.reto === 2 ? [['pico', t.tp, t.Fk], ['fin', t.te, 0]] : [['ini', t.t0, 0], ['pico', t.tp, t.Fp], ['fin', t.te, 0]];
      let mejor = 1e9;
      for (const [nom, tx, fy] of cand) { const dd = Math.hypot(G.X(tx) - x, G.Y(fy) - y); if (dd < mejor && dd < 45) { mejor = dd; cual = nom; } }
    } else if (est.reto === 4) {
      const g = est.geo, tip = [g.base[0] + t.q[0], g.base[1] + t.q[1]];
      if (Math.hypot(g.X(tip[0]) - x, g.Y(tip[1]) - y) < 50) cual = 'punta';
    }
    if (!cual) return;
    est.arrastre = cual; $('cLienzo').setPointerCapture(e.pointerId); mover(e);
  }
  function mover(e) {
    if (!est.arrastre) return;
    const [x, y] = punto(e), t = T(), it = itemActual();
    if (est.reto === 1) {
      const g = est.geo, id = est.arrastre === 'vA' ? 'A' : 'B';
      t[est.arrastre] = Math.max(-1.5, Math.min(1.5, redondear((x - g.xc[id]) / g.kv, 0.01)));
    } else if (est.reto === 2 || est.reto === 3) {
      const { G, g } = est.geo, tt = Math.max(0, Math.min(g.tMax, redondear(G.T(x), g.pasoT)));
      const F = Math.max(-g.Fmax, Math.min(g.Fmax, redondear(g.Fmax - (y - G.y0) / (G.y1 - G.y0) * 2 * g.Fmax, g.pasoF)));
      if (est.reto === 2) {
        if (est.arrastre === 'pico') { t.tp = Math.max(g.pasoT, Math.min(t.te - g.pasoT, tt)); t.Fk = F; }
        else { t.te = Math.max(t.tp + g.pasoT, tt); }
      } else {
        if (est.arrastre === 'ini') t.t0 = Math.min(t.tp - g.pasoT, tt);
        else if (est.arrastre === 'fin') t.te = Math.max(t.tp + g.pasoT, tt);
        else { t.tp = Math.max(t.t0 + g.pasoT, Math.min(t.te - g.pasoT, tt)); t.Fp = F; }
      }
    } else {
      const g = est.geo, px = (x - g.ox) / g.k - g.base[0], py = (g.oy - y) / g.k - g.base[1];
      const lim = (u) => Math.max(-3, Math.min(3, u));
      t.q = [lim(redondear(px, D.PASO4)), lim(redondear(py, D.PASO4))];
    }
    void it;
    dibujar(); pintarControles();
  }
  function terminar() { est.arrastre = null; }

  /* ---------- Lateral ---------- */
  function pintarRetos() {
    $('retos').innerHTML = D.RETOS.map((r, i) => `<button class="nivel${est.reto === i + 1 ? ' activo' : ''}" data-reto="${i + 1}" aria-pressed="${est.reto === i + 1}"><b>${r.ns ? '<span class="etiqueta-ns">NS</span> ' : ''}Reto ${i + 1}</b> ${r.nombre}</button>`).join('');
    $('retos').querySelectorAll('.nivel').forEach(b => b.addEventListener('click', () => { est.reto = Number(b.dataset.reto); pintarRetos(); pintar(); }));
  }
  function textoItem(it) {
    if (est.reto === 1) return D.texto1(it);
    if (est.reto === 2) return it.texto + ' Arrastra el pico y el final del pulso (o escribe los valores) para dibujar la gráfica fuerza–tiempo. Considera que la fuerza crece y decrece de forma lineal.';
    if (est.reto === 3) return it.texto + (it.tipo === 'dibujo' ? ' Arrastra los tres vértices del triángulo azul (o escribe los valores).' : '');
    return D.texto4(it);
  }
  function pintar() {
    const ret = D.RETOS[est.reto - 1], i = est.item[est.reto], it = itemActual(), r = est.resp[clave()] || {};
    $('cNum').textContent = `${ret.nombre} · ${i + 1} de ${ret.items.length}`;
    $('cPuntos').innerHTML = ret.items.map((_, j) => { const rj = est.resp[`${est.reto}-${j}`]; return `<button class="${j === i ? 'actual' : ''}${rj && rj.bien ? ' bien' : ''}" data-i="${j}" aria-label="Situación ${j + 1}"></button>`; }).join('');
    $('cPuntos').querySelectorAll('button').forEach(b => b.addEventListener('click', () => { est.item[est.reto] = Number(b.dataset.i); pintar(); }));
    $('cNombre').textContent = it.nombre;
    $('cTexto').innerHTML = textoItem(it);
    const opcion = est.reto === 3 && it.tipo === 'opcion';
    $('cOpciones').hidden = !opcion;
    $('cBotones').hidden = opcion;
    $('cBarrasCaja').hidden = est.reto !== 1;
    $('cLab').hidden = est.reto !== 1 || !(r.bien || r.vista);
    if (opcion) {
      $('cOpciones').innerHTML = it.opciones.map((o, j) => { const cls = r.bien && o[1] ? ' bien' : (r.malas || []).includes(j) ? ' mal' : ''; return `<button class="opc${cls}" data-j="${j}"${r.bien || cls ? ' disabled' : ''}>${o[0]}</button>`; }).join('');
      $('cOpciones').querySelectorAll('.opc').forEach(b => b.addEventListener('click', () => elegir(Number(b.dataset.j))));
    }
    $('cComprobar').disabled = !!r.bien;
    const corr = $('cCorr');
    corr.hidden = !r.mensaje; corr.className = 'correccion ' + (r.clase || ''); corr.innerHTML = r.mensaje || '';
    const ver = $('cVerSol'); if (ver) ver.addEventListener('click', verSolucion);
    $('cAnt').disabled = i === 0; $('cSig').disabled = i === ret.items.length - 1;
    pintarControles(); dibujar();
  }
  // Controles numéricos (alternativa al arrastre; también para teclado y celular)
  const CTL = {
    1: () => [['vA', `${sub('v', 'A')}′`, 'm s⁻¹', 0.01, -1.5, 1.5], ['vB', `${sub('v', 'B')}′`, 'm s⁻¹', 0.01, -1.5, 1.5]],
    2: (it) => { const g = D.rejilla2(it); return [['te', `Δ${v_('t')}`, 's', g.pasoT, g.pasoT, g.tMax], ['Fk', `${v_('F')}<sub>máx</sub>`, 'N', g.pasoF, -g.Fmax, g.Fmax]]; },
    3: (it) => { if (it.tipo !== 'dibujo') return []; const g = D.rejilla3(it); return [['t0', 'comienzo', 's', g.pasoT, 0, g.tMax], ['tp', 'pico en', 's', g.pasoT, 0, g.tMax], ['te', 'final', 's', g.pasoT, 0, g.tMax], ['Fp', `${v_('F')} en el pico`, 'N', g.pasoF, -g.Fmax, g.Fmax]]; },
    4: () => [['qx', `${sub('p', 'x')}`, 'kg m s⁻¹', D.PASO4, -3, 3], ['qy', `${sub('p', 'y')}`, 'kg m s⁻¹', D.PASO4, -3, 3]]
  };
  const leerT = (k) => { const t = T(); return k === 'qx' ? t.q[0] : k === 'qy' ? t.q[1] : t[k]; };
  function escribirT(k, x) {
    const t = T(), it = itemActual();
    if (k === 'qx') t.q = [x, t.q[1]]; else if (k === 'qy') t.q = [t.q[0], x];
    else t[k] = x;
    if (est.reto === 2) { t.te = Math.max(t.te, 2 * D.rejilla2(it).pasoT); t.tp = redondear(t.te / 2, D.rejilla2(it).pasoT); }
  }
  function pintarControles() {
    const it = itemActual(), lista = CTL[est.reto](it), r = est.resp[clave()] || {};
    const dec = (p) => Math.max(0, Math.ceil(-Math.log10(p) - 1e-9));
    const cont = $('cCtl');
    const enfocado = document.activeElement && cont.contains(document.activeElement) ? document.activeElement.id : null;
    cont.innerHTML = lista.map(([k, rot, u, p]) => `<label class="c-num"><span>${rot}</span><input id="cn-${k}" inputmode="decimal" value="${numero(leerT(k), dec(p))}"${r.bien ? ' disabled' : ''}><span class="u">${u}</span></label>`).join('');
    for (const [k, , , p, lo, hi] of lista) {
      const el = $('cn-' + k);
      el.addEventListener('change', () => {
        const x = Number(el.value.replace(',', '.').replace('−', '-'));
        if (isFinite(x)) { escribirT(k, Math.max(lo, Math.min(hi, redondear(x, p)))); }
        pintarControles(); dibujar();
      });
    }
    if (enfocado && $(enfocado)) $(enfocado).focus();
    // lecturas del reto 4
    if (est.reto === 4) {
      const q = T().q, L = Math.hypot(...q), a = ((D.ang(q) % 360) + 360) % 360;
      cont.insertAdjacentHTML('beforeend', `<p class="c-lect">Tu vector: módulo ${n3(L)} kg m s⁻¹, dirección ${numero(a, 0)}° desde +${v_('x')}.</p>`);
    }
  }
  function comprobar() {
    const it = itemActual(), t = T(), r = resp();
    let res;
    if (est.reto === 1) res = D.corregir1(it, t.vA, t.vB);
    else if (est.reto === 2) res = D.corregir2(it, t.te, t.Fk);
    else if (est.reto === 3) res = D.corregir3(it, t);
    else res = D.corregir4(it, t.q);
    if (res.bien) Object.assign(r, { bien: true, clase: 'bien', mensaje: `<b>¡Correcto!</b><br>${res.texto}` });
    else {
      r.intentos++;
      Object.assign(r, { clase: 'pista', mensaje: `<b>Todavía no.</b> ${res.texto}` + (r.intentos >= 3 ? '<br><button class="boton mini" id="cVerSol">Ver solución</button>' : '') });
    }
    pintar();
  }
  function verSolucion() {
    const it = itemActual(), r = resp();
    let txt;
    if (est.reto === 1) txt = D.resolucion1(it);
    else if (est.reto === 2) txt = D.resolucion2(it);
    else if (est.reto === 3) txt = D.corregir3(it, { t0: it.t0, tp: it.tp, te: it.te, Fp: -it.Fp }).texto;
    else txt = D.corregir4(it, D.correcto4(it)).texto;
    Object.assign(r, { vista: true, clase: 'solucion', mensaje: 'Solución (en gris en el dibujo):<br>' + txt });
    pintar();
  }
  function elegir(j) {
    const it = itemActual(), r = resp(); r.malas = r.malas || [];
    if (it.opciones[j][1]) Object.assign(r, { bien: true, clase: 'bien', mensaje: `<b>¡Correcto!</b> ${it.explicacion}` });
    else { r.malas.push(j); Object.assign(r, { clase: 'pista', mensaje: `<b>No es así.</b> ${it.opciones[j][2]}` }); }
    pintar();
  }
  function reiniciar() { delete est.trabajo[clave()]; const r = est.resp[clave()]; if (r && !r.bien) delete est.resp[clave()]; pintar(); }

  $('cComprobar').addEventListener('click', comprobar);
  $('cBorrar').addEventListener('click', reiniciar);
  $('cAnt').addEventListener('click', () => { est.item[est.reto]--; pintar(); });
  $('cSig').addEventListener('click', () => { est.item[est.reto]++; pintar(); });
  $('cLab').addEventListener('click', () => { const it = itemActual(); if (window.__simChoques && window.__simChoques.abrirLaboratorio) window.__simChoques.abrirLaboratorio(it); });
  const cv = $('cLienzo');
  cv.addEventListener('pointerdown', empezar); cv.addEventListener('pointermove', mover);
  cv.addEventListener('pointerup', terminar); cv.addEventListener('pointercancel', terminar);
  new ResizeObserver(() => dibujar()).observe(cv);

  pintarRetos();
  window.ConstruirChoquesUI = { mostrar: () => pintar(), est, comprobar, verSolucion, T, itemActual };
})();
