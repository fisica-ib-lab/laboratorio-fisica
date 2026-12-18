/* Simulación A.2 · Movimiento circular — dibujo.
   Seis montajes, diagrama de cuerpo libre con la fuerza neta aparte, triángulo de velocidades y comparación arriba | abajo.
   Aquí no hay física: todos los valores llegan de comun/circular.js. Colores y flechas de fuerza: los de A.2 · Fuerzas. */

(function () {
  'use strict';
  const { numero } = window.Cinematica;
  const Gr = window.Graficas, Ci = window.Circular, Fu = window.FuerzasEscena;
  const { COL, LETRA, QUIETO, prepararLienzo, textoRico, medirRico, rectRedondo, pildora, flecha } = Gr;
  const { FZ, NETA, N1, salida, flechasFuerza } = Fu;
  FZ.FV = { color: '#46525F', sub: 'V', nombre: 'fuerza de la varilla' };
  const MET = { claro: '#E4E9EF', brillo: '#F6F8FA', medio: '#8A97A6', oscuro: '#5A6B7D', pizarra: '#2F3E4E', dorado: '#E2B045' };
  const RAD = Math.PI / 180, PI2 = 2 * Math.PI;
  const COLQ = { relleno: '#F4DDB5', linea: '#B06A00' };
  const n2 = (x) => numero(x, 2);
  const c3 = (x) => numero(x, Math.abs(x) >= 100 ? 0 : Math.abs(x) >= 10 ? 1 : 2);

  const linea = (ctx, x1, y1, x2, y2) => { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); };
  const circulo = (ctx, x, y, r) => { ctx.beginPath(); ctx.arc(x, y, r, 0, PI2); };
  const trazo = (ctx, color, ancho, raya) => { ctx.strokeStyle = color; ctx.lineWidth = ancho; ctx.setLineDash(raya || []); };
  function rotulo(ctx, txt, x, y, alinear) {
    ctx.font = `12px ${LETRA}`; ctx.fillStyle = COL.suave; ctx.textAlign = alinear || 'center'; ctx.textBaseline = 'middle'; ctx.fillText(txt, x, y);
  }
  function mesa(ctx, x0, x1, y) { ctx.fillStyle = '#EFE8DC'; ctx.fillRect(x0, y, x1 - x0, 3); ctx.fillStyle = '#D3AC84'; ctx.fillRect(x0, y + 3, x1 - x0, 5); }
  function cable(ctx, x1, y1, c1x, c1y, c2x, c2y, x2, y2) {
    trazo(ctx, COL.tinta, 2.2); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.bezierCurveTo(c1x, c1y, c2x, c2y, x2, y2); ctx.stroke(); ctx.lineCap = 'butt';
  }
  // Interfaz de laboratorio con su pantalla: rótulo pequeño y lectura
  function interfaz(ctx, x, y, titulo, partes, jugando) {
    const w = 104, h = 52;
    trazo(ctx, COL.tinta, 1.3); rectRedondo(ctx, x, y, w, h, 5); ctx.fillStyle = MET.pizarra; ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#E8F1F8'; ctx.fillRect(x + 6, y + 6, w - 12, h - 18);
    ctx.font = `11px ${LETRA}`; ctx.fillStyle = COL.suave; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(titulo, x + w / 2, y + 13);
    textoRico(ctx, partes, x + w / 2, y + 29, 14, COL.azulOsc, 'center', true);
    ctx.fillStyle = MET.dorado; ctx.fillRect(x + 7, y + h - 8, 16, 3);
    const luz = jugando && (QUIETO || Math.floor(performance.now() / 300) % 2 === 0);
    circulo(ctx, x + w - 10, y + h - 6.5, 2); ctx.fillStyle = luz ? '#4FD08A' : MET.medio; ctx.fill();
  }
  function avisos(ctx, w, lista) {
    let xa = w - 6;
    for (const [txt, borde, fondo] of lista) {
      const an = medirRico(ctx, [[txt, false]], 13, true) + 18;
      if (xa - an < 130) break;
      pildora(ctx, [[txt, false]], xa - an / 2, 15, 13, borde, fondo, borde); xa -= an + 6;
    }
  }

  /* ---------- Flechas de v, a y fuerzas sobre un cuerpo ----------
     q = { c: cuerpo para «salida» ({cx, cy, r} o {cx, cy, w, h, ang}), P: (vector 3D) → [dx, dy] en ejes de pantalla con y hacia arriba } */
  function flechas(ctx, e, q, E, w, h, letra) {
    const { ver, esc } = E, c = q.c;
    const puestas = [];
    const pon = (vec, k, color, fondo, partes, lado, alCostado) => {
      const [dx, dy0] = q.P(vec), dy = -dy0, L = Math.hypot(dx, dy) * k;
      if (L < 3) return;
      const ux = dx * k / L, uy = dy * k / L;
      let [x, y] = salida(c, ux, uy);
      if (lado) { x += -uy * lado; y += ux * lado; }
      flecha(ctx, x, y, x + ux * L, y + uy * L, 'rgba(255,255,255,0.9)', 6.5, Math.min(15, L + 2));
      flecha(ctx, x, y, x + ux * L, y + uy * L, color, 3.5, Math.min(11, L));
      const an = medirRico(ctx, partes, 12, true) + 18;
      let xp = x + ux * (L + 6) + ux * an / 2, yp = y + uy * (L + 15);
      // la píldora de a va al costado de la flecha (el otro costado queda para r)
      if (alCostado) { xp = x + ux * L * 0.85 - uy * (an / 2 + 9) ; yp = y + uy * L * 0.85 + ux * 19; }
      xp = Math.max(an / 2 + 3, Math.min(w - an / 2 - 3, xp)); yp = Math.max(38, Math.min(h - 12, yp));
      for (const z of puestas) if (Math.abs(z[0] - xp) < (z[2] + an) / 2 && Math.abs(z[1] - yp) < 22) yp = z[1] + (yp >= z[1] ? 23 : -23);
      puestas.push([xp, yp, an]);
      return [partes, xp, yp, color, fondo];
    };
    const pil = [], s = letra ? [[letra, false, true]] : [];
    if (ver.fuerzas) {
      const lista = e.fuerzas.map(f => { const [x, y] = q.P([f.x, f.y, f.z]); return { f: { tipo: f.tipo, x, y, mod: f.mod }, c }; }).filter(o => Math.hypot(o.f.x, o.f.y) * esc.F > 2);
      flechasFuerza(ctx, lista, esc.F, { halo: true, valores: ver.valores && !q.sinValF && !ver.a, mili: E.mili }, w, h);
    }
    if (ver.a) pil.push(pon(e.a, esc.a, COL.ace, COL.aceFondo, [['a', true], ...s].concat(ver.valores ? [[' = ' + c3(e.aMod) + ' m s⁻²', false]] : []), ver.fuerzas ? 10 : 0, true));
    if (ver.v) pil.push(pon(e.v, esc.v, COL.vel, COL.velFondo, [['v', true], ...s].concat(ver.valores ? [[' = ' + c3(e.rapidez) + ' m s⁻¹', false]] : []), 0));
    for (const p of pil) if (p) pildora(ctx, p[0], p[1], p[2], 12, p[3], p[4], p[3], 3, w - 3);
  }
  // Arco con flecha para ω alrededor de (x, y); sentido +1 antihorario
  function arcoOmega(ctx, x, y, R, sentido, partes) {
    const a0 = -20 * RAD, a1 = 235 * RAD;                  // en ejes con y hacia arriba
    trazo(ctx, COL.azulOsc, 2.4);
    ctx.beginPath();
    for (let i = 0; i <= 40; i++) { const a = a0 + (a1 - a0) * i / 40; ctx.lineTo(x + R * Math.cos(a), y - R * Math.sin(a)); }
    ctx.stroke();
    const a = sentido > 0 ? a1 : a0, d = sentido > 0 ? 1 : -1;
    const px = x + R * Math.cos(a), py = y - R * Math.sin(a), tx = -Math.sin(a) * d, ty = -Math.cos(a) * d;
    flecha(ctx, px - tx * 2, py - ty * 2, px + tx * 9, py + ty * 9, COL.azulOsc, 2.4, 9);
    if (partes) textoRico(ctx, partes, x, y - R - 10, 13, COL.azulOsc, 'center', true);
  }
  function huellas(ctx, E, xy, est, desde) {
    if (!E.ver.huellas) return;
    const t = E.est.t, i1 = Math.floor(t / 0.1 + 1e-9), i0 = Math.max(Math.ceil((desde || 0) / 0.1), i1 - 80);
    for (let i = i0; i <= i1; i++) {
      const [x, y] = xy(est(i * 0.1));
      circulo(ctx, x, y, 2.8); ctx.fillStyle = '#2E74B5'; ctx.fill(); trazo(ctx, '#FFF', 1); ctx.stroke();
    }
  }
  // solo el rótulo de r, junto a la cuerda o la varilla
  function rotuloR(ctx, x0, y0, x1, y1, partes) {
    const L = Math.hypot(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / L, ny = (x1 - x0) / L, an = medirRico(ctx, partes, 13, true);
    textoRico(ctx, partes, x0 + (x1 - x0) * 0.6 + nx * (an / 2 + 7), y0 + (y1 - y0) * 0.6 + ny * 13, 13, COL.azul, 'center', true);
  }
  function cotaR(ctx, x0, y0, x1, y1, partes, lado, fr) {
    trazo(ctx, COL.azul, 1.4, [5, 4]); linea(ctx, x0, y0, x1, y1); ctx.setLineDash([]);
    const L = Math.hypot(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / L * (lado || 1), ny = (x1 - x0) / L * (lado || 1);
    const an = medirRico(ctx, partes, 13, true), q = fr === undefined ? 0.6 : fr, mx = x0 + (x1 - x0) * q + nx * (an / 2 + 7), my = y0 + (y1 - y0) * q + ny * 13;
    ctx.fillStyle = 'rgba(255,255,255,0.82)'; ctx.fillRect(mx - an / 2 - 2, my - 8, an + 4, 16);
    textoRico(ctx, partes, mx, my, 13, COL.azul, 'center', true);
  }
  const rotR = (E, r, u) => [['r', true]].concat(E.ver.valores ? [[' = ' + (u === 'm0' ? numero(r, 0) : n2(r)) + ' m', false]] : []);

  /* ---------- Cuerpos ---------- */
  function bola(ctx, x, y, R, relleno) {
    circulo(ctx, x, y, R); ctx.fillStyle = relleno || '#B5CFEC'; ctx.fill(); trazo(ctx, COL.tinta, 1.4); ctx.stroke();
    ctx.save(); circulo(ctx, x, y, R - 0.7); ctx.clip(); ctx.fillStyle = relleno ? COLQ.linea : '#2E74B5'; ctx.fillRect(x - R, y - 1.5, 2 * R, 3); ctx.restore();
    trazo(ctx, COL.tinta, 1.4); circulo(ctx, x, y, R); ctx.stroke();
  }
  // Auto visto de lado, sobre (x, y) = punto de contacto bajo el centro; devuelve el cuerpo para las flechas
  function autoLado(ctx, x, y, ang, L, giro) {
    const H = L * 0.34, rR = L * 0.095;
    ctx.save(); ctx.translate(x, y); ctx.rotate(-ang); ctx.lineJoin = 'round';
    trazo(ctx, COL.tinta, 1.4);
    ctx.beginPath(); ctx.moveTo(-L * 0.28, -H * 0.62); ctx.lineTo(-L * 0.17, -H); ctx.lineTo(L * 0.12, -H); ctx.lineTo(L * 0.27, -H * 0.62); ctx.closePath(); ctx.fillStyle = '#EAF2FA'; ctx.fill(); ctx.stroke();
    linea(ctx, -L * 0.02, -H, -L * 0.02, -H * 0.62);
    rectRedondo(ctx, -L / 2, -H * 0.66, L, H * 0.44, H * 0.14); ctx.fillStyle = '#B5CFEC'; ctx.fill(); ctx.save(); ctx.clip(); ctx.fillStyle = '#2E74B5'; ctx.fillRect(-L / 2, -H * 0.36, L, H * 0.16); ctx.restore();
    rectRedondo(ctx, -L / 2, -H * 0.66, L, H * 0.44, H * 0.14); ctx.stroke();
    ctx.fillStyle = MET.dorado; ctx.fillRect(L / 2 - 4, -H * 0.56, 4, 4);
    for (const dx of [-0.3 * L, 0.3 * L]) {
      circulo(ctx, dx, -rR, rR); ctx.fillStyle = COL.tinta; ctx.fill(); circulo(ctx, dx, -rR, rR * 0.55); ctx.fillStyle = '#C9D3DF'; ctx.fill();
      trazo(ctx, COL.tinta, 1.1); for (let i = 0; i < 3; i++) { const a = giro + i * PI2 / 3; linea(ctx, dx, -rR, dx + rR * 0.55 * Math.cos(a), -rR + rR * 0.55 * Math.sin(a)); }
    }
    ctx.restore();
    const d = H / 2;                                     // centro del auto, a H/2 de la carretera
    return { cx: x - d * Math.sin(ang), cy: y - d * Math.cos(ang), w: L, h: H, ang };
  }
  // Auto visto desde arriba, centrado en (x, y), mirando hacia «ang» (antihorario)
  function autoArriba(ctx, x, y, ang, L) {
    const A = L * 0.46;
    ctx.save(); ctx.translate(x, y); ctx.rotate(-ang);
    ctx.fillStyle = COL.tinta; for (const dx of [-0.3, 0.3]) for (const s of [-1, 1]) ctx.fillRect(dx * L - L * 0.09, s * A / 2 - 1.8, L * 0.18, 3.6);
    trazo(ctx, COL.tinta, 1.4);
    rectRedondo(ctx, -L / 2, -A / 2, L, A, A * 0.28); ctx.fillStyle = '#B5CFEC'; ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#2E74B5'; ctx.fillRect(-L * 0.47, -1.6, L * 0.94, 3.2);
    rectRedondo(ctx, -L * 0.24, -A * 0.38, L * 0.4, A * 0.76, 3); ctx.fillStyle = '#EAF2FA'; ctx.fill(); ctx.stroke();
    ctx.fillStyle = MET.dorado; ctx.fillRect(L / 2 - 3, -A * 0.36, 3, 3.4); ctx.fillRect(L / 2 - 3, A * 0.36 - 3.4, 3, 3.4);
    ctx.restore();
    return { cx: x, cy: y, w: L, h: A, ang };
  }

  const arriba = (v) => [v[0], v[1]];                    // vista desde arriba
  const frente = (v) => [v[0], v[2]];                    // plano vertical

  /* ======================= Escenas ======================= */
  const ESCENAS = {
    disco(ctx, w, h, E) {
      const { sol, est: e, ver } = E, c = sol.cfg, M = Ci.MESA;
      const ancha = w >= 700, der = ancha ? 130 : 10;
      const k = Math.min((w - 24 - der) / M.ancho, (h - 44) / M.alto);
      const ox = (w - der + (ancha ? 10 : 0)) / 2, oy = 30 + (h - 38) / 2;
      const X = (x) => ox + x * k, Y = (y) => oy - y * k;
      // mesa de aire con su borde y sus agujeros
      ctx.fillStyle = MET.medio; ctx.fillRect(X(-M.ancho / 2) - 5, Y(M.alto / 2) - 5, k * M.ancho + 10, k * M.alto + 10);
      ctx.fillStyle = '#EEF2F7'; ctx.fillRect(X(-M.ancho / 2), Y(M.alto / 2), k * M.ancho, k * M.alto);
      trazo(ctx, COL.tinta, 1.2); ctx.strokeRect(X(-M.ancho / 2) - 5, Y(M.alto / 2) - 5, k * M.ancho + 10, k * M.alto + 10); ctx.strokeRect(X(-M.ancho / 2), Y(M.alto / 2), k * M.ancho, k * M.alto);
      ctx.fillStyle = '#C9D3DF';
      for (let x = -M.ancho / 2 + 0.05; x < M.ancho / 2 - 0.01; x += 0.1) for (let y = -M.alto / 2 + 0.05; y < M.alto / 2 - 0.01; y += 0.1) { circulo(ctx, X(x), Y(y), 1.1); ctx.fill(); }
      if (ancha) {
        // cable del sensor central (por debajo de la mesa) a la interfaz
        cable(ctx, X(M.ancho / 2) + 5, oy + 20, X(M.ancho / 2) + 26, oy + 22, w - 100, h - 8, w - 62, h - 34);
        interfaz(ctx, w - 112, h - 84, 'sensor de fuerza', [[e.circular ? n2(e.tension) + ' N' : '0,00 N', false]], E.jugando);
      }
      if (ver.tray) {
        trazo(ctx, COL.suave, 1.3, [6, 5]); circulo(ctx, X(0), Y(0), c.r * k); ctx.stroke();
        if (c.corte !== null && c.corte !== undefined && e.t >= c.corte) { const a = sol.estado(c.corte).pos, b = sol.estado(sol.tFin).pos; trazo(ctx, COL.vel, 1.4, [4, 4]); linea(ctx, X(a[0]), Y(a[1]), X(b[0]), Y(b[1])); }
        ctx.setLineDash([]);
      }
      huellas(ctx, E, (s) => [X(s.pos[0]), Y(s.pos[1])], sol.estado);
      const x = X(e.pos[0]), y = Y(e.pos[1]), R = M.rDisco * k;
      // cuerda: tensa mientras gira; cortada, queda floja junto al sensor
      trazo(ctx, COL.tinta, 1.7);
      if (e.circular) { const d = Math.hypot(x - X(0), y - Y(0)); linea(ctx, X(0), Y(0), x - (x - X(0)) / d * R, y - (y - Y(0)) / d * R); }
      else {
        const f = e.fi, q = Math.min(1, (e.t - c.corte) / 0.5), ux = Math.cos(f), uy = -Math.sin(f), l = c.r * k * (1 - 0.25 * q);
        ctx.beginPath(); ctx.moveTo(X(0), Y(0));
        for (let i = 1; i <= 24; i++) { const s = i / 24, o = q * 7 * Math.sin(s * 11) * s; ctx.lineTo(X(0) + ux * l * s - uy * o, Y(0) + uy * l * s + ux * o); }
        ctx.stroke();
      }
      // sensor central
      circulo(ctx, X(0), Y(0), 11); ctx.fillStyle = MET.pizarra; ctx.fill(); trazo(ctx, COL.tinta, 1.3); ctx.stroke(); circulo(ctx, X(0), Y(0), 4); ctx.fillStyle = MET.dorado; ctx.fill();
      if (ver.radio && e.circular) {
        rotuloR(ctx, X(0), Y(0), x, y, rotR(E, c.r));
        arcoOmega(ctx, X(0), Y(0), 22, sol.sentido, [['ω', true]]);
      }
      circulo(ctx, x, y, R); ctx.fillStyle = '#B5CFEC'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#2E74B5'; ctx.stroke(); trazo(ctx, COL.tinta, 1.3); circulo(ctx, x, y, R + 1.5); ctx.stroke(); circulo(ctx, x, y, 2); ctx.fillStyle = COL.tinta; ctx.fill();
      pildora(ctx, [['vista desde arriba', false]], 68, 15, 13, COL.azul, COL.azulFondo, COL.azulOsc);
      if (e.circular) rotulo(ctx, 'mesa de aire (sin rozamiento)', X(-M.ancho / 2) + 8, Y(-M.alto / 2) - 10, 'left');
      flechas(ctx, e, { c: { cx: x, cy: y, r: R + 1.5 }, P: arriba }, E, w, h);
    },

    plataforma(ctx, w, h, E) {
      const { sol, est: e, ver } = E, c = sol.cfg, R0 = Ci.PLAT.R;
      const ancha = w >= 700;
      const k = (h - 52) / 2 / R0, ox = ancha ? w * 0.36 : w / 2, oy = 32 + (h - 40) / 2;
      const X = (x) => ox + x * k, Y = (y) => oy - y * k;
      const gira = e.giro;
      circulo(ctx, ox, oy, R0 * k + 3); ctx.fillStyle = MET.medio; ctx.fill(); trazo(ctx, COL.tinta, 1.4); ctx.stroke();
      circulo(ctx, ox, oy, R0 * k); ctx.fillStyle = '#F3F6F9'; ctx.fill(); trazo(ctx, COL.tinta, 1); ctx.stroke();
      // escala: circunferencias cada 5 cm y dos radios que giran con la plataforma
      trazo(ctx, '#C9D3DF', 1); for (let r = 0.05; r < R0 - 0.01; r += 0.05) { circulo(ctx, ox, oy, r * k); ctx.stroke(); }
      for (let i = 0; i < 4; i++) { const a = gira + i * Math.PI / 2; trazo(ctx, i ? '#C9D3DF' : MET.medio, i ? 1 : 2); linea(ctx, ox, oy, X(R0 * Math.cos(a)), Y(R0 * Math.sin(a))); }
      circulo(ctx, ox, oy, 7); ctx.fillStyle = MET.pizarra; ctx.fill(); trazo(ctx, COL.tinta, 1.2); ctx.stroke();
      if (ver.tray) { trazo(ctx, COL.suave, 1.4, [6, 5]); for (const b of sol.cuerpos) { circulo(ctx, ox, oy, b.r * k); ctx.stroke(); } ctx.setLineDash([]); }
      const cuerpos = [[e, sol.cuerpos[0], 'P', null]].concat(e.Q ? [[e.Q, sol.cuerpos[1], 'Q', COLQ]] : []);
      for (const [s, b, , q] of cuerpos) {
        // camino de la moneda desde que desliza
        if (ver.tray && b.tD !== null && s.t > b.tD) {
          trazo(ctx, q ? q.linea : COL.azul, 2); ctx.beginPath();
          const fin = Math.min(s.t, b.tCae); for (let i = 0; i <= 60; i++) { const z = b.estado(b.tD + (fin - b.tD) * i / 60); ctx.lineTo(X(z.pos[0]), Y(z.pos[1])); } ctx.stroke();
        }
      }
      huellas(ctx, E, (s) => [X(s.pos[0]), Y(s.pos[1])], (t) => sol.cuerpos[0].estado(t));
      arcoOmega(ctx, ox, oy, 19, 1, [['ω', true]]);
      const Rm = 10;
      if (ver.radio && e.circular) cotaR(ctx, ox, oy, X(e.pos[0]), Y(e.pos[1]), rotR(E, c.r), 1);
      for (const [s, , let_, q] of cuerpos) { const x = X(s.pos[0]), y = Y(s.pos[1]); circulo(ctx, x, y, Rm); ctx.fillStyle = q ? '#E9C98F' : '#F2D27A'; ctx.fill(); trazo(ctx, COL.tinta, 1.4); ctx.stroke(); circulo(ctx, x, y, Rm - 3); trazo(ctx, q ? COLQ.linea : '#A87B1C', 1); ctx.stroke(); if (cuerpos.length > 1) textoRico(ctx, [[let_, false]], x, y, 11, COL.tinta, 'center', true); }
      for (const [s, , let_] of cuerpos) flechas(ctx, s, { c: { cx: X(s.pos[0]), cy: Y(s.pos[1]), r: Rm }, P: arriba }, E, ancha ? w * 0.72 : w, h, cuerpos.length > 1 ? let_ : null);
      pildora(ctx, [['vista desde arriba', false]], 68, 15, 13, COL.azul, COL.azulFondo, COL.azulOsc);
      if (ancha) {
        // vista lateral: plataforma, motor e interfaz
        const xL = w * 0.8, kl = Math.min(w * 0.17, 130) / R0, yM = h - 18, yP = h * 0.4;
        mesa(ctx, xL - R0 * kl - 24, w - 4, yM);
        trazo(ctx, COL.tinta, 1.3);
        rectRedondo(ctx, xL - 24, yM - 40, 48, 40, 4); ctx.fillStyle = MET.pizarra; ctx.fill(); ctx.stroke(); ctx.fillStyle = MET.dorado; ctx.fillRect(xL - 16, yM - 12, 14, 3);
        ctx.fillStyle = MET.medio; ctx.fillRect(xL - 4, yP + 8, 8, yM - 48 - yP); ctx.strokeRect(xL - 4, yP + 8, 8, yM - 48 - yP);
        ctx.fillStyle = MET.claro; ctx.fillRect(xL - R0 * kl, yP, 2 * R0 * kl, 8); ctx.strokeRect(xL - R0 * kl, yP, 2 * R0 * kl, 8);
        for (const [s, , , q] of cuerpos) {
          const zc = s.pos[2] / Ci.PLAT.alto * (yM - yP), x = xL + s.pos[0] * kl;
          ctx.fillStyle = q ? '#E9C98F' : '#F2D27A'; ctx.fillRect(x - 8, yP - 5 - zc, 16, 5); ctx.strokeRect(x - 8, yP - 5 - zc, 16, 5);
        }
        pildora(ctx, [['vista lateral', false]], xL, yP - 30, 12, COL.azul, COL.azulFondo, COL.azulOsc);
        cable(ctx, xL + 24, yM - 16, xL + 34, yM - 14, xL + 36, yM - 30, xL + 48, yM - 26); interfaz(ctx, Math.min(xL + 46, w - 108), yM - 52, 'rapidez del motor', [[numero(e.wPlat * 60 / PI2, 1) + ' rpm', false]], E.jugando);
        rotulo(ctx, 'motor', xL - 30, yM - 20, 'right');
      }
    },

    curva(ctx, w, h, E) {
      const { sol, est: e, ver } = E, c = sol.cfg, r = c.r;
      const der = sol.derrapa ? 2.05 : 1.25, izq = 0.8;
      const k = Math.min((h - 62) / (2.22 * r), (w - 20) / ((der + izq) * r));
      const ox = w / 2 + (izq - der) / 2 * r * k, oy = 34 + (h - 42) / 2;
      const X = (x) => ox + x * k, Y = (y) => oy - y * k, An = 34;
      ctx.fillStyle = '#EAF1E6'; ctx.fillRect(0, 28, w, h - 28);
      // carretera: recta, media vuelta y recta
      const ruta = () => { ctx.beginPath(); ctx.moveTo(0, Y(-r)); ctx.lineTo(X(0), Y(-r)); ctx.arc(X(0), Y(0), r * k, Math.PI / 2, -Math.PI / 2, true); ctx.lineTo(0, Y(r)); };
      const mojada = c.mus <= 0.45;
      ctx.lineJoin = 'round'; trazo(ctx, COL.tinta, An + 2.4); ruta(); ctx.stroke(); trazo(ctx, mojada ? '#B9C7D6' : '#CBD1D8', An); ruta(); ctx.stroke(); trazo(ctx, '#FFFFFF', 1.6, [10, 9]); ruta(); ctx.stroke(); ctx.setLineDash([]);
      circulo(ctx, X(0), Y(0), 3); ctx.fillStyle = COL.azul; ctx.fill();
      if (ver.tray) {
        trazo(ctx, COL.azul, 1.6, [5, 4]);
        if (sol.derrapa) { linea(ctx, X(-0.7 * r), Y(-r), X(sol.estado(sol.tFin).pos[0]), Y(-r)); } ctx.setLineDash([]);
      }
      if (e.fase === 'derrapa' || e.fase === 'parado') { trazo(ctx, 'rgba(31,42,54,0.5)', 3); for (const s of [-6, 6]) linea(ctx, X(0), Y(-r) + s, X(e.pos[0]) - 12, Y(-r) + s); }
      huellas(ctx, E, (s) => [X(s.pos[0]), Y(s.pos[1])], sol.estado);
      if (ver.radio) { const p = e.circular ? e.pos : [r * Math.cos(-0.5), r * Math.sin(-0.5)]; cotaR(ctx, X(0), Y(0), X(p[0]), Y(p[1]), rotR(E, r, 'm0'), 1); rotulo(ctx, 'centro de la curva', X(0) - 8, Y(0), 'right'); }
      const ang = Math.atan2(e.v[1], e.v[0] || (e.rapidez ? 0 : 1));
      const cu = autoArriba(ctx, X(e.pos[0]), Y(e.pos[1]), ang, 40);
      flechas(ctx, e, { c: cu, P: arriba }, E, w, h);
      ctx.fillStyle = '#FFF'; ctx.fillRect(0, 0, w, 28);
      pildora(ctx, [['vista desde arriba', false]], 68, 15, 13, COL.azul, COL.azulFondo, COL.azulOsc);
      if (w > 420) rotulo(ctx, 'el auto no está a escala', 140, 16, 'left');
    },

    conico(ctx, w, h, E) {
      const { sol, est: e, ver } = E, c = sol.cfg, H = Ci.CONICO.H;
      const ancha = w >= 620, yM = h - 22, k = (h - 64) / H, elev = 0.26;
      const ox = ancha ? w * 0.36 : w / 2;
      const X = (p) => ox + p[0] * k, Y = (p) => yM - p[2] * k - p[1] * k * elev;
      mesa(ctx, 0, w, yM);
      // soporte con motor
      const xs = ox - Math.min(1.02 * k, ox - 26), yT = yM - H * k - 14;
      trazo(ctx, COL.tinta, 1.3); ctx.fillStyle = MET.medio; ctx.fillRect(xs - 4, yT - 6, 8, yM - yT + 6); ctx.strokeRect(xs - 4, yT - 6, 8, yM - yT + 6);
      ctx.fillStyle = MET.oscuro; ctx.fillRect(xs - 22, yM - 6, 44, 6); ctx.strokeRect(xs - 22, yM - 6, 44, 6);
      ctx.fillStyle = MET.claro; ctx.fillRect(xs - 8, yT - 2, ox - xs + 22, 6); ctx.strokeRect(xs - 8, yT - 2, ox - xs + 22, 6);
      rectRedondo(ctx, ox - 17, yT - 14, 34, 22, 4); ctx.fillStyle = MET.pizarra; ctx.fill(); ctx.stroke(); ctx.fillStyle = MET.dorado; ctx.fillRect(ox - 11, yT - 8, 10, 3);
      const P0 = [0, 0, H];
      trazo(ctx, COL.tinta, 2.4); linea(ctx, ox, yT + 8, X(P0), Y(P0));
      rotulo(ctx, 'motor', ox + 24, yT - 8, 'left');
      const zB = sol.zB, r = sol.rCirc, x = X(e.pos), y = Y(e.pos);
      // eje vertical y circunferencia (elipse: se ve un poco desde arriba)
      trazo(ctx, COL.suave, 1.1, [4, 4]); linea(ctx, X(P0), Y(P0), X([0, 0, zB]), Y([0, 0, zB]));
      if (ver.tray && r > 0) {
        trazo(ctx, COL.suave, 1.4, [6, 5]); ctx.beginPath(); ctx.ellipse(ox, Y([0, 0, zB]), r * k, r * k * elev, 0, 0, PI2); ctx.stroke();
        if (e.fase === 'cae') { trazo(ctx, COL.vel, 1.6, [4, 4]); ctx.beginPath(); for (let i = 0; i <= 40; i++) { const s = sol.estado(c.corte + (sol.tFin - c.corte) * i / 40); ctx.lineTo(X(s.pos), Y(s.pos)); } ctx.stroke(); }
      }
      ctx.setLineDash([]);
      huellas(ctx, E, (s) => [X(s.pos), Y(s.pos)], sol.estado);
      if (ver.radio && e.circular) {
        cotaR(ctx, ox, Y([0, 0, zB]), x, y, rotR(E, r), 1, 0);
        // ángulo θ junto al punto de enganche
        const a = Math.atan2(y - Y(P0), x - X(P0)), a0 = Math.PI / 2; trazo(ctx, COL.ambar, 1.8); ctx.beginPath(); ctx.arc(X(P0), Y(P0), 34, Math.min(a, a0), Math.max(a, a0)); ctx.stroke();
        const am = (a + a0) / 2; textoRico(ctx, [['θ', true]], X(P0) + 47 * Math.cos(am), Y(P0) + 47 * Math.sin(am), 14, COL.ambar, 'center', true);
      }
      trazo(ctx, COL.tinta, 1.7);
      if (e.fase !== 'cae') linea(ctx, X(P0), Y(P0), x, y);
      else { ctx.beginPath(); ctx.moveTo(X(P0), Y(P0)); const l = c.L * k * 0.96; for (let i = 1; i <= 20; i++) ctx.lineTo(X(P0) + 4 * Math.sin(i * 0.8) * i / 20 * Math.max(0, 1 - (e.t - c.corte)), Y(P0) + l * i / 20); ctx.stroke(); }
      const Rb = 11; bola(ctx, x, y, Rb);
      const proy = (v) => [v[0], v[2] + v[1] * elev];
      flechas(ctx, e, { c: { cx: x, cy: y, r: Rb }, P: proy, sinValF: true }, E, ancha ? w * 0.7 : w, h);
      pildora(ctx, [['vista lateral', false]], 52, 15, 13, COL.azul, COL.azulFondo, COL.azulOsc);
      if (ancha) {
        const xc = w * 0.84, yc = h * 0.55, R = Math.min(w * 0.13, h * 0.31), ka = R / Math.max(0.35, Math.hypot(...sol.estado(sol.tFin).pos.slice(0, 2)), r);
        trazo(ctx, COL.rejMayor, 1); ctx.fillStyle = '#FFF'; rectRedondo(ctx, xc - R - 14, yc - R - 14, 2 * R + 28, 2 * R + 28, 8); ctx.fill(); ctx.stroke();
        pildora(ctx, [['vista desde arriba', false]], xc, yc - R - 14, 12, COL.azul, COL.azulFondo, COL.azulOsc);
        if (r > 0) { trazo(ctx, COL.suave, 1.2, [5, 4]); circulo(ctx, xc, yc, r * ka); ctx.stroke(); ctx.setLineDash([]); }
        const x2 = xc + e.pos[0] * ka, y2 = yc - e.pos[1] * ka;
        trazo(ctx, COL.tinta, 1.5); if (e.fase !== 'cae') linea(ctx, xc, yc, x2, y2); else { const p = sol.estado(c.corte).pos; trazo(ctx, COL.vel, 1.4, [4, 4]); linea(ctx, xc + p[0] * ka, yc - p[1] * ka, x2, y2); ctx.setLineDash([]); }
        circulo(ctx, xc, yc, 3); ctx.fillStyle = MET.pizarra; ctx.fill();
        const vv = Math.hypot(e.v[0], e.v[1]);
        if (ver.v && vv > 0) { const L = 36; flecha(ctx, x2, y2, x2 + e.v[0] / vv * L, y2 - e.v[1] / vv * L, COL.vel, 2.8, 9); }
        if (ver.a && e.circular) { const L = Math.min(30, Math.max(14, r * ka * 0.7)); flecha(ctx, x2, y2, x2 + e.a[0] / e.aMod * L, y2 - e.a[1] / e.aMod * L, COL.ace, 2.8, 9); }
        bola(ctx, x2, y2, 6);
      }
    },

    vertical(ctx, w, h, E) {
      const { sol, est: e, ver } = E, c = sol.cfg, r = c.r, rizo = c.tipo === 'rizo';
      const yM = h - 18, Rpx = h * 0.345 * (0.8 + 0.2 * r / 0.5), k = Rpx / r, hc = rizo ? 13 : 0;
      const ox = w / 2, yPista = yM - 14, oy = rizo ? yPista - hc - Rpx : Math.max(38 + Rpx, yM - 34 - Rpx);
      const X = (x) => ox + x * k, Y = (z) => oy - z * k;
      mesa(ctx, 0, w, yM);
      const x = X(e.pos[0]), y = Y(e.pos[2]);
      if (!rizo) {
        // poste con el eje (motor en la varilla, sensor en la cuerda)
        trazo(ctx, COL.tinta, 1.2); ctx.fillStyle = MET.medio; ctx.fillRect(ox - 4, oy, 8, yM - oy); ctx.strokeRect(ox - 4, oy, 8, yM - oy);
        ctx.fillStyle = MET.oscuro; ctx.fillRect(ox - 34, yM - 6, 68, 6); ctx.strokeRect(ox - 34, yM - 6, 68, 6);
      }
      if (ver.tray) { trazo(ctx, COL.suave, 1.3, [6, 5]); if (!rizo) { circulo(ctx, ox, oy, Rpx); ctx.stroke(); } ctx.setLineDash([]); }
      if (rizo) {
        const Rp = Rpx + hc, xa = X(-Ci.RIZO.recta * r) - 26, xb = X(Ci.RIZO.recta * r) + 26;
        // pista horizontal y rizo de aluminio (contorno oscuro y relleno claro)
        const pista = () => { ctx.beginPath(); ctx.moveTo(xa, yPista + 3); ctx.lineTo(xb, yPista + 3); ctx.moveTo(ox + Rp + 3, oy); ctx.arc(ox, oy, Rp + 3, 0, PI2); };
        trazo(ctx, COL.tinta, 7.4); pista(); ctx.stroke(); trazo(ctx, MET.claro, 4.8); pista(); ctx.stroke();
        for (const xp of [xa + 16, ox - 46, ox + 46, xb - 16]) { ctx.beginPath(); ctx.moveTo(xp - 5, yPista + 7); ctx.lineTo(xp + 5, yPista + 7); ctx.lineTo(xp + 8, yM); ctx.lineTo(xp - 8, yM); ctx.closePath(); ctx.fillStyle = MET.oscuro; ctx.fill(); trazo(ctx, COL.tinta, 1); ctx.stroke(); }
        circulo(ctx, ox, oy, 2.5); ctx.fillStyle = COL.azul; ctx.fill();
      }
      // puntos más alto y más bajo
      for (const [z, t, dy] of [[1, 'arriba', rizo ? -24 : -22], [-1, 'abajo', rizo ? 0 : 22]]) {
        if (rizo && z < 0) continue;
        rotulo(ctx, 'punto más ' + (z > 0 ? 'alto' : 'bajo'), ox + (z > 0 ? 0 : 60), oy - z * Rpx + dy, z > 0 ? 'center' : 'left');
      }
      if (ver.tray && sol.tSuelta !== null && e.t > sol.tSuelta) { trazo(ctx, COL.vel, 1.7, [4, 4]); ctx.beginPath(); for (let i = 0; i <= 40; i++) { const s = sol.estado(sol.tSuelta + (sol.tFin - sol.tSuelta) * i / 40); ctx.lineTo(X(s.pos[0]), Y(s.pos[2])); } ctx.stroke(); ctx.setLineDash([]); }
      huellas(ctx, E, (s) => [X(s.pos[0]), Y(s.pos[2])], sol.estado);
      const Rb = 12;
      if (c.tipo === 'varilla') { const a = Math.atan2(y - oy, x - ox); ctx.save(); ctx.translate(ox, oy); ctx.rotate(a); trazo(ctx, COL.tinta, 1.1); ctx.fillStyle = MET.claro; ctx.fillRect(0, -3, Rpx, 6); ctx.strokeRect(0, -3, Rpx, 6); ctx.restore(); }
      if (c.tipo === 'cuerda') {
        trazo(ctx, COL.tinta, 1.7); ctx.beginPath(); ctx.moveTo(ox, oy);
        const d = Math.hypot(x - ox, y - oy), f = Math.sqrt(Math.max(0, Rpx * Rpx - d * d)) * 0.8;        // floja: curva más larga que la distancia
        if (e.circular) ctx.lineTo(x, y); else ctx.quadraticCurveTo((ox + x) / 2, (oy + y) / 2 + f, x, y);
        ctx.stroke();
      }
      if (!rizo) { rectRedondo(ctx, ox - 14, oy - 14, 28, 28, 5); ctx.fillStyle = MET.pizarra; ctx.fill(); trazo(ctx, COL.tinta, 1.3); ctx.stroke(); circulo(ctx, ox, oy, 5); ctx.fillStyle = MET.dorado; ctx.fill(); trazo(ctx, COL.tinta, 1); ctx.stroke(); }
      if (ver.radio) {
        if (e.circular) {
          if (rizo) cotaR(ctx, ox, oy, x, y, rotR(E, r), 1);
          else rotuloR(ctx, ox, oy, x, y, rotR(E, r));
        } else if (rizo) cotaR(ctx, ox, oy, ox + Rpx * 0.8, oy - Rpx * 0.6, rotR(E, r), -1);
      }
      let cu;
      if (rizo) {
        // carrito pequeño: gira con la pista; en el vuelo conserva la inclinación con la que se soltó
        const ang = e.fase === 'pista' ? 0 : e.fi, wC = 34, hC = 11;
        ctx.save(); ctx.translate(x, y); ctx.rotate(-ang);
        const giro = e.fase === 'pista' ? e.pos[0] * k / 4.5 : (e.fi * Rpx) / 4.5;
        for (const dx of [-10, 10]) { circulo(ctx, dx, hc - 4.5, 4.5); ctx.fillStyle = COL.tinta; ctx.fill(); circulo(ctx, dx, hc - 4.5, 2.4); ctx.fillStyle = '#C9D3DF'; ctx.fill(); trazo(ctx, COL.tinta, 1); linea(ctx, dx - 2.4 * Math.cos(giro), hc - 4.5 - 2.4 * Math.sin(giro), dx + 2.4 * Math.cos(giro), hc - 4.5 + 2.4 * Math.sin(giro)); }
        rectRedondo(ctx, -wC / 2, -hC / 2, wC, hC, 3); ctx.fillStyle = '#B5CFEC'; ctx.fill(); ctx.fillStyle = '#2E74B5'; ctx.fillRect(-wC / 2 + 1, -hC / 2 + 1, wC - 2, 3); trazo(ctx, COL.tinta, 1.4); rectRedondo(ctx, -wC / 2, -hC / 2, wC, hC, 3); ctx.stroke();
        ctx.restore(); cu = { cx: x, cy: y, w: wC, h: hC + 4, ang };
      } else { bola(ctx, x, y, Rb); cu = { cx: x, cy: y, r: Rb }; }
      // regla de escala y lectura del sensor
      if (w >= 620) {
        const l = 0.1 * k, x0 = 16, y0 = yM - 14; trazo(ctx, COL.suave, 1.6); linea(ctx, x0, y0, x0 + l, y0); linea(ctx, x0, y0 - 4, x0, y0 + 4); linea(ctx, x0 + l, y0 - 4, x0 + l, y0 + 4); rotulo(ctx, '10 cm', x0 + l / 2, y0 - 10);
        if (!rizo) {
          const F = e.sujecion;
          cable(ctx, ox + 14, oy + 8, ox + Rpx * 0.5, yM - 2, w - 190, yM - 60, w - 112, yM - 24);
          interfaz(ctx, w - 114, yM - 52, 'sensor del eje', [[(Math.abs(F) < 0.005 ? '0,00' : n2(F)) + ' N', false]], E.jugando);
        }
      }
      flechas(ctx, e, { c: cu, P: frente }, E, w, h);
      pildora(ctx, [['vista de frente', false]], 60, 15, 13, COL.azul, COL.azulFondo, COL.azulOsc);
    },

    loma(ctx, w, h, E) {
      const { sol, est: e, ver } = E, c = sol.cfg, r = c.r, xm = sol.xMax;
      const k = (w - 12) / (2 * xm), ox = w / 2, Lc = Math.max(46, Math.min(74, w * 0.08)), yC = Math.round(h * 0.56);
      const X = (x) => ox + x * k, Y = (z) => yC - z * k;
      // terreno
      ctx.beginPath(); ctx.moveTo(0, h); for (let i = 0; i <= 160; i++) { const xx = -xm * 1.02 + 2.04 * xm * i / 160; ctx.lineTo(X(xx), Y(sol.suelo(xx))); } ctx.lineTo(w, h); ctx.closePath(); ctx.fillStyle = '#EAF1E6'; ctx.fill();
      const borde = (d) => { ctx.beginPath(); for (let i = 0; i <= 160; i++) { const xx = -xm * 1.02 + 2.04 * xm * i / 160; ctx.lineTo(X(xx), Y(sol.suelo(xx)) + d); } };
      trazo(ctx, COL.tinta, 10.5); borde(5); ctx.stroke(); trazo(ctx, '#CBD1D8', 8); borde(5); ctx.stroke();
      if (ver.radio) {
        // radio de curvatura: el centro queda fuera del dibujo
        const b = Ci.LOMA.b, p = [[-Math.sin(b), Math.cos(b)], [Math.sin(b), Math.cos(b)]];
        trazo(ctx, COL.azul, 1.3, [5, 4]);
        for (const [sx, cz] of p) { const x0 = X(r * sx), y0 = Y(r * (cz - 1)) + 10, L = h - y0; linea(ctx, x0, y0, x0 - sx / cz * L, h); }
        linea(ctx, ox, yC + 10, ox, h); ctx.setLineDash([]);
        const t = rotR(E, r, 'm0').concat(w > 420 ? [[' (el centro está más abajo)', false]] : []), an = medirRico(ctx, t, 13, true);
        ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.fillRect(ox + 8, h - 22, an + 6, 17); textoRico(ctx, t, ox + 11, h - 13, 13, COL.azul, 'left', true);
      }
      if (ver.tray && sol.despega && e.t > sol.t1) { trazo(ctx, COL.vel, 1.7, [4, 4]); ctx.beginPath(); for (let i = 0; i <= 40; i++) { const s = sol.estado(sol.t1 + (sol.tFin - sol.t1) * i / 40); ctx.lineTo(X(s.pos[0]), Y(s.pos[2])); } ctx.stroke(); ctx.setLineDash([]); }
      huellas(ctx, E, (s) => [X(s.pos[0]), Y(s.pos[2])], sol.estado);
      const cu = autoLado(ctx, X(e.pos[0]), Y(e.pos[2]), e.incl, Lc, (e.pos[0] * k) / (Lc * 0.095));
      flechas(ctx, e, { c: cu, P: frente }, E, w, h);
      pildora(ctx, [['vista lateral', false]], 52, 15, 13, COL.azul, COL.azulFondo, COL.azulOsc);
      if (w > 420) rotulo(ctx, 'el auto no está a escala', 106, 16, 'left');
    }
  };

  // E = { sol, est, ver: {v, a, fuerzas, valores, radio, tray, huellas}, max: {v, a, F}, jugando, avisos, mili }
  function dibujarEscena(cv, E) {
    const lz = prepararLienzo(cv);
    if (lz.w < 60 || lz.h < 60) return;
    const ctx = lz.ctx, kz = Math.max(1, Math.min(1.5, lz.h / 330, lz.w / 760));
    ctx.scale(kz, kz); ctx.lineJoin = 'round';
    const w = lz.w / kz, h = lz.h / kz, f = Math.min(1, h / 290, w / 420);
    E = Object.assign({}, E, { esc: { v: 70 * f / Math.max(1e-9, E.max.v), a: 62 * f / Math.max(1e-9, E.max.a), F: 74 * f / Math.max(1e-9, E.max.F) } });
    ESCENAS[E.sol.cfg.montaje](ctx, w, h, E);
    avisos(ctx, w, E.avisos || []);
  }

  /* ======================= Diagrama de cuerpo libre =======================
     Siempre en un plano vertical. En los montajes horizontales, ese plano contiene la fuerza neta, que apunta a la izquierda. */
  function planoDCL(e, vertical) {
    if (vertical) return { P: frente };
    const n = Math.hypot(e.a[0], e.a[1]);
    let u = n > 1e-9 ? [-e.a[0] / n, -e.a[1] / n] : [1, 0];
    return { P: (v) => [v[0] * u[0] + v[1] * u[1], v[2]], haciaNeta: n > 1e-9 };
  }
  function particula(ctx, e, P, cx, cy, pxN, ver, w, h, forma, mili) {
    const ang = e.incl || 0;
    ctx.fillStyle = '#B5CFEC'; trazo(ctx, COL.tinta, 1.4);
    let caja;
    if (forma === 'bola') { circulo(ctx, cx, cy, 8); ctx.fill(); ctx.stroke(); caja = { cx, cy, r: 8 }; }
    else { ctx.save(); ctx.translate(cx, cy); ctx.rotate(-ang); ctx.fillRect(-9, -9, 18, 18); ctx.strokeRect(-9, -9, 18, 18); ctx.restore(); caja = { cx, cy, w: 18, h: 18, ang }; }
    circulo(ctx, cx, cy, 2.5); ctx.fillStyle = COL.tinta; ctx.fill();
    const lista = e.fuerzas.map(f => {
      const [x, y] = P([f.x, f.y, f.z]), g = { tipo: f.tipo, x, y, mod: f.mod };
      if (ver.componentes && f.tipo === 'FT' && Math.abs(x) > 1e-9 && Math.abs(y) > 1e-9) g.comp = [[1, 0, [['F', true], ['T', false, true], [' sen θ', false]]], [0, 1, [['F', true], ['T', false, true], [' cos θ', false]]]];
      return { f: g, c: caja };
    });
    flechasFuerza(ctx, lista, pxN, { valores: ver.valores, componentes: ver.componentes, mili }, w, h);
  }
  function recuadroNeta(ctx, x0, ancho, y, alto, e, P, nota, mili) {
    ctx.fillStyle = '#FBEDED'; rectRedondo(ctx, x0, y, ancho, alto, 6); ctx.fill();
    const cx = x0 + ancho / 2, yp = y + (nota ? 11 : alto / 2);
    if (e.netaMod < 1e-9 * (e.m * Ci.G)) { textoRico(ctx, [['F', true], ['neta', false, true], [' = 0: línea recta, ', false], ['v', true], [' constante', false]], cx, y + alto / 2, 13, NETA, 'center', true); return; }
    const valor = mili ? c3(e.netaMod * 1000) + ' mN' : N1(e.netaMod) + ' N';
    const t = textoRico(ctx, [['F', true], ['neta', false, true], [' = ', false], ['ma', true], [' = ' + valor, false]], cx - 16, yp, 13, NETA, 'center', true);
    const [nx, ny] = P(e.neta), n = Math.hypot(nx, ny) || 1, ux = nx / n, uy = -ny / n, xa = cx - 16 + t / 2 + 20;
    ctx.save(); ctx.setLineDash([4, 3]); flecha(ctx, xa - ux * 11, yp - uy * 8, xa + ux * 11, yp + uy * 8, NETA, 2.5, 8); ctx.restore();
    if (nota) textoRico(ctx, [[nota, false]], cx, y + 27, 12, NETA, 'center');
  }
  // o = { est, Fmax, ver, vertical, forma, mili, nota, titulo, centro }
  function dibujarDCL(cv, o) {
    const { ctx, w, h } = prepararLienzo(cv);
    if (w < 60 || h < 60) return;
    const e = o.est, pie = o.nota ? 38 : 26, { P, haciaNeta } = planoDCL(e, o.vertical);
    textoRico(ctx, [[o.titulo || 'Diagrama de cuerpo libre', false]], 8, 11, 13, COL.azulOsc, 'left', true);
    const cx = w / 2 + (haciaNeta ? Math.min(30, w * 0.07) : 0), cy = 24 + (h - 24 - pie) / 2, Lmax = Math.max(14, Math.min(w * 0.3, (h - 24 - pie) / 2 - 31));
    if (o.centro && Math.abs(P([e.centro[0] - e.pos[0], e.centro[1] - e.pos[1], 0])[0]) > 0.35 * Math.hypot(e.centro[0] - e.pos[0], e.centro[1] - e.pos[1], e.centro[2] - e.pos[2])) {
      // hacia dónde queda el centro de la trayectoria
      const [dx, dy] = P([e.centro[0] - e.pos[0], e.centro[1] - e.pos[1], e.centro[2] - e.pos[2]]), d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = -dy / d;
      const L = Math.min(Math.abs(ux) > 1e-6 ? (w / 2 - 26) / Math.abs(ux) : 1e9, Math.abs(uy) > 1e-6 ? ((h - 24 - pie) / 2 - 8) / Math.abs(uy) : 1e9);
      trazo(ctx, COL.gris, 1.2, [3, 4]); linea(ctx, cx, cy, cx + ux * L, cy + uy * L); ctx.setLineDash([]);
      rotulo(ctx, 'centro', cx + ux * L + (Math.abs(ux) < 0.5 ? 26 : 0), cy + uy * L + (Math.abs(ux) >= 0.5 ? 12 : 0));
    }
    particula(ctx, e, P, cx, cy, Lmax / o.Fmax, o.ver, w, h - pie, o.forma, o.mili);
    recuadroNeta(ctx, 6, w - 12, h - pie, pie - 3, e, P, o.nota, o.mili);
  }

  /* ======================= Triángulo de velocidades ======================= */
  // D = variacionV(…) o null; P proyecta al plano del movimiento; giro en grados
  function dibujarVelocidades(cv, o) {
    const { ctx, w, h } = prepararLienzo(cv);
    if (w < 60 || h < 60) return;
    textoRico(ctx, [['Variación de la velocidad en Δ', false], ['t', true]], 8, 11, 13, COL.azulOsc, 'left', true);
    const D = o.D;
    if (!D) { ctx.font = `14px ${LETRA}`; ctx.fillStyle = COL.suave; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; (o.vacio || 'Solo mientras gira').split('\n').forEach((l, i) => ctx.fillText(l, w / 2, h / 2 + i * 19 - 8)); return; }
    const n = Math.hypot(...D.v1), v1 = arriba(D.v1), v2 = arriba(D.v2);
    const alto = h - 24 - 44, R = Math.min(alto * 0.8, w * 0.36), k = R / n;
    // se centra el triángulo
    const mx = (v1[0] + v2[0]) / 2 * k / 1.6, my = (v1[1] + v2[1]) / 2 * k / 1.6;
    const ox = w / 2 - mx, oy = 24 + alto / 2 + my;
    const A = [ox + v1[0] * k, oy - v1[1] * k], B = [ox + v2[0] * k, oy - v2[1] * k];
    flecha(ctx, ox, oy, A[0], A[1], '#7DB89A', 3, 10); flecha(ctx, ox, oy, B[0], B[1], COL.vel, 3, 10);
    flecha(ctx, A[0], A[1], B[0], B[1], COL.ace, 3.4, Math.min(10, Math.hypot(B[0] - A[0], B[1] - A[1]) * 0.8));
    const rot = (p, partes, color, s) => { const L = Math.hypot(p[0], p[1]) || 1; const nx = -p[1] / L * s, ny = -p[0] / L * s; textoRico(ctx, partes, ox + p[0] * k * 0.55 + nx * 20, oy - p[1] * k * 0.55 + ny * 13, 13, color, 'center', true); };
    const giroPos = v1[0] * v2[1] - v1[1] * v2[0] > 0 ? 1 : -1;
    rot(v1, [['v', true], ['inicial', false, true]], '#4E9472', -giroPos); rot(v2, [['v', true], ['final', false, true]], COL.vel, giroPos);
    const me = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], l = Math.hypot(me[0] - ox, me[1] - oy) || 1;
    textoRico(ctx, [['Δ', false], ['v', true]], Math.max(14, Math.min(w - 14, me[0] + (me[0] - ox) / l * 18)), Math.max(30, Math.min(h - 54, me[1] + (me[1] - oy) / l * 14)), 14, COL.ace, 'center', true);
    const y = h - 31;
    textoRico(ctx, [['Δ', false], ['v', true], [' / Δ', false], ['t', true], [' = ' + n2(D.dvMod) + ' / ' + numero(D.dt, 3) + ' = ' + c3(D.cociente) + ' m s⁻²', false]], w / 2, y, 13, COL.ace, 'center', true);
    textoRico(ctx, [['v', true], ['² / ', false], ['r', true], [' = ' + c3(D.a) + ' m s⁻² (cuando Δ', false], ['t', true], [' → 0)', false]], w / 2, y + 18, 13, COL.tinta, 'center');
  }

  /* ======================= Comparación de dos puntos ======================= */
  // pares: [{ titulo, e, texto }] (e = null: «texto» en su lugar)
  function dibujarComparacion(cv, o) {
    const { ctx, w, h } = prepararLienzo(cv);
    if (w < 60 || h < 60) return;
    const an = w / 2, pie = 26, Lmax = Math.max(14, (h - 22 - pie) / 2 - 31);
    o.pares.forEach((p, i) => {
      ctx.save(); ctx.translate(an * i, 0); ctx.beginPath(); ctx.rect(0, 0, an, h); ctx.clip();
      textoRico(ctx, [[p.titulo, false]], an / 2, 11, 13, COL.azulOsc, 'center', true);
      if (!p.e) { ctx.font = `13px ${LETRA}`; ctx.fillStyle = COL.suave; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; p.texto.split('\n').forEach((l, j, a) => ctx.fillText(l, an / 2, h / 2 + (j - (a.length - 1) / 2) * 18)); }
      else {
        particula(ctx, p.e, frente, an / 2, 22 + (h - 22 - pie) / 2, Lmax / o.Fmax, { valores: true }, an, h - pie, o.forma);
        ctx.fillStyle = '#FBEDED'; rectRedondo(ctx, 4, h - pie, an - 8, pie - 3, 6); ctx.fill();
        const nula = p.e.netaMod < 1e-9 * p.e.m * Ci.G, t = textoRico(ctx, [['F', true], ['neta', false, true], [nula ? ' = 0' : ' = ' + N1(p.e.netaMod) + ' N', false]], an / 2 - (nula ? 0 : 7), h - pie / 2 - 1, 13, NETA, 'center', true);
        if (!nula) { const s = p.e.neta[2] > 0 ? -1 : 1, xa = an / 2 - 7 + t / 2 + 10, yp = h - pie / 2 - 1; flecha(ctx, xa, yp - s * 8, xa, yp + s * 8, NETA, 2.5, 8); }
      }
      ctx.restore();
    });
    trazo(ctx, COL.rejMayor, 1); linea(ctx, an, 6, an, h - 4);
  }

  window.CircularEscena = { FZ, NETA, N1, c3, dibujarEscena, dibujarDCL, dibujarVelocidades, dibujarComparacion };
})();
