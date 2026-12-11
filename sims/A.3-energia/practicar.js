/* Simulación A.3 · Trabajo, energía y potencia — Practicar (pantalla): ejercicios al azar de practicar-ejercicios.js,
   corregidos uno a uno, sin puntaje. La figura muestra solo los datos del enunciado (nunca la respuesta). */

(function () {
  'use strict';
  const P = window.PracticarEnergia, Gr = window.Graficas, Es = window.EnergiaEscena, D = window.ConstruirEnergia;
  const { numero } = window.Cinematica;
  const { COL, LETRA, prepararLienzo, textoRico, pildora, flecha, rectRedondo } = Gr;
  const $ = (id) => document.getElementById(id);
  const RAD = Math.PI / 180;
  const MET = Es.MET, CUERPO = Es.CUERPO;
  const est = { grupo: 'todos', ej: null, intentos: 0, resuelto: false, malas: [], mensaje: null, texto: '' };
  const linea = (ctx, x1, y1, x2, y2) => { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); };
  const num = (x, d) => numero(x, d);

  function pintarGrupos() {
    $('pGrupos').innerHTML = P.GRUPOS.map(([g, t]) => `<button class="nivel${g === est.grupo ? ' activo' : ''}" data-g="${g}" aria-pressed="${g === est.grupo}">${t}</button>`).join('');
    $('pGrupos').querySelectorAll('.nivel').forEach(b => b.addEventListener('click', () => { est.grupo = b.dataset.g; pintarGrupos(); nuevo(); }));
  }
  function nuevo() {
    est.ej = P.generarDeGrupo(est.grupo, est.ej && est.ej.tipo);
    est.intentos = 0; est.resuelto = false; est.malas = []; est.mensaje = null; est.texto = '';
    pintar();
    const inp = $('eInput'); if (inp && window.matchMedia('(min-width: 900px)').matches) inp.focus();
  }

  /* ---------- Piezas de dibujo ---------- */
  function suelo(ctx, x0, x1, y) { ctx.fillStyle = '#EFE8DC'; ctx.fillRect(x0, y, x1 - x0, 3); ctx.fillStyle = '#D3AC84'; ctx.fillRect(x0, y + 3, x1 - x0, 5); }
  function caja(ctx, x, y, w, h) { rectRedondo(ctx, x, y, w, h, 3); ctx.fillStyle = CUERPO.relleno; ctx.fill(); ctx.save(); ctx.clip(); ctx.fillStyle = CUERPO.franja; ctx.fillRect(x, y, w, 4); ctx.restore(); ctx.strokeStyle = COL.tinta; ctx.lineWidth = 1.4; ctx.stroke(); }
  // rótulo en píldora con su color
  function rot(ctx, partes, x, y, color, fondo, w) {
    const an = Gr.medirRico(ctx, partes, 13, true) + 18;
    pildora(ctx, partes, Math.max(an / 2 + 3, Math.min(w - an / 2 - 3, x)), y, 13, color || COL.azulOsc, fondo || '#EEF3F9', color || COL.azul);
  }
  // cota con flechas en los dos extremos y su rótulo
  function cota(ctx, x1, y1, x2, y2, partes, color, w, lado) {
    ctx.strokeStyle = color; ctx.lineWidth = 1.3;
    flecha(ctx, (x1 + x2) / 2, (y1 + y2) / 2, x1, y1, color, 1.3, 6); flecha(ctx, (x1 + x2) / 2, (y1 + y2) / 2, x2, y2, color, 1.3, 6);
    const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1, nx = -dy / L * (lado || 1), ny = dx / L * (lado || 1);
    rot(ctx, partes, (x1 + x2) / 2 + nx * 18, (y1 + y2) / 2 + ny * 18, color, '#FFFFFF', w);
  }
  const PV = { fondo: '#E6F3EC', color: '#1E7B4F' };       // velocidad
  const PD = { fondo: '#FFF1E6', color: '#C25E0C' };       // desplazamiento
  const PE = { fondo: '#EEF3F9', color: '#2E74B5' };       // posición y alturas

  /* ---------- Figuras ---------- */
  function figura() {
    const e = est.ej, f = e.figura, cv = $('pFig');
    $('pSinFig').hidden = !!f; cv.hidden = !f;
    if (!f) return;
    if (f.tipo === 'sankey') return sankey(cv, f);
    if (f.tipo === 'fs') return grafFs(cv, f);
    const { ctx, w, h } = prepararLienzo(cv);
    if (w < 60) return;
    ctx.lineJoin = 'round';
    ({ oblicua, rampa, resorte, vertical, horizontal, grua, motor })[f.tipo](ctx, w, h, f);
  }

  function oblicua(ctx, w, h, f) {
    const y0 = h - 50; suelo(ctx, 0, w, y0);
    const bw = 70, bh = 44, x = w * 0.28;
    caja(ctx, x, y0 - bh, bw, bh);
    const ax = x + bw, ay = y0 - bh / 2, L = Math.min(150, w * 0.3), th = f.th * RAD;
    ctx.strokeStyle = '#7A5A2E'; ctx.lineWidth = 1.6; linea(ctx, ax, ay, ax + L * 1.25 * Math.cos(th), ay - L * 1.25 * Math.sin(th));
    flecha(ctx, ax, ay, ax + L * Math.cos(th), ay - L * Math.sin(th), Es.FZ.FT.color, 3, 10);
    ctx.save(); ctx.setLineDash([4, 3]); ctx.strokeStyle = COL.suave; ctx.lineWidth = 1; linea(ctx, ax, ay, ax + L + 20, ay); ctx.restore();
    ctx.strokeStyle = COL.tinta; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(ax, ay, 40, -th, 0); ctx.stroke();
    textoRico(ctx, [['θ', true], [' = ' + num(f.th, 0) + '°', false]], ax + 48 * Math.cos(th / 2) + 6, ay - 44 * Math.sin(th / 2), 13, COL.tinta, 'left', true);
    rot(ctx, [['F', true], [' = ' + num(f.F, 0) + ' N', false]], ax + L * Math.cos(th) + 40, ay - L * Math.sin(th) - 14, Es.FZ.FT.color, '#E3F2F3', w);
    flecha(ctx, x, y0 + 24, x + Math.min(w * 0.45, 220), y0 + 24, PD.color, 2.5, 9);
    rot(ctx, [['s', true], [' = ' + num(f.s, 1) + ' m', false]], x + Math.min(w * 0.45, 220) / 2, y0 + 38, PD.color, PD.fondo, w);
  }

  function rampa(ctx, w, h, f) {
    const y0 = h - 30; suelo(ctx, 0, w, y0);
    const th = f.th * RAD, base = Math.min(w * 0.62, (h - 80) / Math.tan(th)), alto = base * Math.tan(th);
    const xa = w * 0.18, xb = xa + base, yT = y0 - alto;      // la rampa sube de derecha (xb, y0) a izquierda (xa, yT)
    ctx.beginPath(); ctx.moveTo(xa, yT); ctx.lineTo(xb, y0); ctx.lineTo(xa, y0); ctx.closePath();
    ctx.fillStyle = MET.claro; ctx.fill(); ctx.strokeStyle = COL.tinta; ctx.lineWidth = 1.3; ctx.stroke();
    // ángulo en el pie
    ctx.beginPath(); ctx.arc(xb, y0, 34, Math.PI, Math.PI + th); ctx.stroke();
    textoRico(ctx, [['θ', true], [' = ' + num(f.th, 0) + '°', false]], xb - 44, y0 - 12, 13, COL.tinta, 'right', true);
    // cuerpo sobre la rampa: arriba si baja, al pie si sube
    const enLo = f.baja || !f.sube;
    const t = enLo ? 0.12 : 0.85, px = xa + (xb - xa) * t, py = yT + (y0 - yT) * t;
    const car = Es.carrito(ctx, px, py, -th, { m: f.m && f.m <= 1 ? f.m : 0.25, s: 0, pxm: 200 });
    void car;
    if (f.h !== undefined) {
      ctx.save(); ctx.setLineDash([4, 3]); ctx.strokeStyle = PE.color; ctx.lineWidth = 1.2; linea(ctx, xa - 26, yT, px, py); ctx.restore();
      cota(ctx, xa - 26, yT, xa - 26, y0, [['h', true], [' = ' + num(f.h, f.h < 1 ? 2 : 0) + ' m', false]], PE.color, w, 1);
    }
    if (f.L !== undefined) {
      const dx = f.sube ? -Math.cos(th) : Math.cos(th), dy = f.sube ? -Math.sin(th) : Math.sin(th);
      const nx = Math.sin(th), ny = -Math.cos(th), Lpx = Math.min(base * 0.6, 160);
      const x1 = px + nx * 42 - dx * 20, y1 = py + ny * 42 - dy * 20;
      flecha(ctx, x1, y1, x1 + dx * Lpx, y1 + dy * Lpx, PD.color, 2.5, 9);
      rot(ctx, [['L', true], [' = ' + num(f.L, 1) + ' m', false], [f.sube ? ' (sube)' : ' (baja)', false]], x1 + dx * Lpx / 2 + nx * 20, y1 + dy * Lpx / 2 + ny * 20, PD.color, PD.fondo, w);
      rot(ctx, [['m', true], [' = ' + num(f.m, 1) + ' kg', false]], px - 10, py + 26, COL.azulOsc, '#EEF3F9', w);
    }
    if (f.u) { const ux = px + 18, uy = py - 30; flecha(ctx, ux, uy, ux + 50 * Math.cos(th), uy + 50 * Math.sin(th), PV.color, 3, 9); rot(ctx, [['u', true], [' = ' + num(f.u, 1) + ' m s⁻¹', false]], ux + 60, uy - 16, PV.color, PV.fondo, w); }
    if (f.mu !== undefined) rot(ctx, [['μ', true], [' = ' + num(f.mu, 2), false]], (xa + xb) / 2 + 40, (yT + y0) / 2 + 28, COL.tinta, '#F4F6F8', w);
  }

  function resorte(ctx, w, h, f) {
    const y0 = h - 50; suelo(ctx, 0, w, y0);
    const xW = 40, xP = xW + Math.max(90, w * (f.h !== undefined ? 0.14 : 0.24));
    ctx.fillStyle = MET.oscuro; ctx.strokeStyle = COL.tinta; ctx.lineWidth = 1.2; ctx.fillRect(xW - 14, y0 - 80, 14, 80); ctx.strokeRect(xW - 14, y0 - 80, 14, 80);
    // resorte comprimido
    ctx.beginPath(); ctx.moveTo(xW, y0 - 24); const nZ = 16, d = (xP - xW) / (nZ + 1);
    for (let i = 1; i <= nZ; i++) ctx.lineTo(xW + d * i, y0 - 24 + (i % 2 ? -10 : 10)); ctx.lineTo(xP, y0 - 24); ctx.strokeStyle = COL.tinta; ctx.lineWidth = 1.6; ctx.stroke();
    if (f.carrito) Es.carrito(ctx, xP + 40, y0, 0, { m: f.m || 0.25, s: 0, pxm: 500 });
    else caja(ctx, xP, y0 - 56, 80, 56);
    // compresión respecto de la longitud natural
    const xN = xP + Math.max(40, w * 0.07);
    ctx.save(); ctx.setLineDash([4, 3]); ctx.strokeStyle = COL.suave; ctx.lineWidth = 1; linea(ctx, xN, y0 - 120, xN, y0 + 4); ctx.restore();
    rotuloG(ctx, 'longitud natural', xN + 6, y0 - 120);
    if (f.xcm !== undefined) cota(ctx, xP, y0 - 96, xN, y0 - 96, [['Δ', false], ['x', true], [' = ' + num(f.xcm, f.xcm % 1 ? 1 : 0) + ' cm', false]], PD.color, w, 1);
    rot(ctx, [['k', true], [' = ' + num(f.k, 0) + ' N m⁻¹', false]], xW + 40, y0 - 140, COL.azulOsc, '#EEF3F9', w);
    if (f.m && f.carrito) rot(ctx, [['m', true], [' = ' + num(f.m, 2) + ' kg', false]], xP + 40, y0 + 26, COL.azulOsc, '#EEF3F9', w);
    if (f.h !== undefined) {   // rampa al final de la pista y la altura que debe alcanzar
      const xr = w * 0.62, th = 28 * RAD, Lr = Math.min(w * 0.34, (y0 - 30) / Math.sin(th));
      ctx.strokeStyle = COL.tinta; ctx.lineWidth = 1.3; ctx.fillStyle = MET.claro;
      ctx.beginPath(); ctx.moveTo(xr, y0); ctx.lineTo(xr + Lr * Math.cos(th), y0 - Lr * Math.sin(th)); ctx.lineTo(xr + Lr * Math.cos(th), y0); ctx.closePath(); ctx.fill(); ctx.stroke();
      const yh = y0 - Lr * Math.sin(th) * 0.55, xh = xr + (y0 - yh) / Math.tan(th);
      ctx.save(); ctx.setLineDash([4, 3]); ctx.strokeStyle = PE.color; linea(ctx, xh, yh, xr + Lr * Math.cos(th) + 20, yh); ctx.restore();
      cota(ctx, xr + Lr * Math.cos(th) + 20, yh, xr + Lr * Math.cos(th) + 20, y0, [['h', true], [' = ' + num(f.h, 2) + ' m', false]], PE.color, w, -1);
      rotuloG(ctx, 'sin rozamiento', xr - 40, y0 + 26);
    }
  }
  function rotuloG(ctx, txt, x, y) { ctx.font = `12px ${LETRA}`; ctx.fillStyle = COL.suave; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(txt, x, y); }

  function vertical(ctx, w, h, f) {
    const y0 = h - 30; suelo(ctx, 0, w, y0);
    const x = w * 0.42, yL = y0 - 20;
    ctx.save(); ctx.setLineDash([5, 4]); ctx.strokeStyle = PE.color; ctx.lineWidth = 1.2; linea(ctx, x - 80, yL, x + 160, yL); ctx.restore();
    rotuloG(ctx, 'punto de lanzamiento', x + 50, yL + 12);
    ctx.beginPath(); ctx.arc(x, yL - 10, 10, 0, 2 * Math.PI); ctx.fillStyle = CUERPO.relleno; ctx.fill(); ctx.strokeStyle = COL.tinta; ctx.lineWidth = 1.4; ctx.stroke();
    flecha(ctx, x, yL - 24, x, yL - 90, PV.color, 3, 10);
    rot(ctx, [['u', true], [' = ' + num(f.u, f.u % 1 ? 1 : 0) + ' m s⁻¹', false]], x + 70, yL - 70, PV.color, PV.fondo, w);
    if (f.y !== undefined) {
      const yy = 40;
      ctx.save(); ctx.setLineDash([4, 3]); ctx.strokeStyle = PE.color; linea(ctx, x - 30, yy, x + 30, yy); ctx.restore();
      ctx.beginPath(); ctx.arc(x, yy, 7, 0, 2 * Math.PI); ctx.strokeStyle = COL.suave; ctx.setLineDash([3, 3]); ctx.stroke(); ctx.setLineDash([]);
      cota(ctx, x - 60, yy, x - 60, yL, [['h', true], [' = ' + num(f.y, f.y % 1 ? 1 : 0) + ' m', false]], PE.color, w, 1);
      flecha(ctx, x + 14, yy + 2, x + 14, yy - 20, PV.color, 2, 7);
      textoRico(ctx, [['v', true], [' = ?', false]], x + 22, yy - 12, 13, PV.color, 'left', true);
    }
  }

  function horizontal(ctx, w, h, f) {
    const y0 = h - 60; suelo(ctx, 0, w, y0);
    const x = w * 0.15;
    if (f.auto) {   // auto sencillo
      rectRedondo(ctx, x, y0 - 34, 110, 22, 6); ctx.fillStyle = CUERPO.relleno; ctx.fill(); ctx.strokeStyle = COL.tinta; ctx.lineWidth = 1.4; ctx.stroke();
      rectRedondo(ctx, x + 24, y0 - 52, 56, 20, 6); ctx.fillStyle = '#D9E6F4'; ctx.fill(); ctx.stroke();
      for (const xr of [x + 24, x + 86]) { ctx.beginPath(); ctx.arc(xr, y0 - 9, 9, 0, 2 * Math.PI); ctx.fillStyle = COL.tinta; ctx.fill(); }
      flecha(ctx, x + 116, y0 - 30, x + 190, y0 - 30, PV.color, 3, 10);
      rot(ctx, [['v', true], [' = ' + num(f.kmh, 0) + ' km h⁻¹', false]], x + 160, y0 - 52, PV.color, PV.fondo, w);
      rotuloG(ctx, 'frena hasta detenerse', x + 210, y0 - 28);
    } else {
      caja(ctx, x, y0 - 40, 60, 40);
      if (f.m) textoRico(ctx, [[num(f.m, 1) + ' kg', false]], x + 30, y0 - 18, 13, COL.azulOsc, 'center', true);
      if (f.v) { flecha(ctx, x + 66, y0 - 20, x + 140, y0 - 20, PV.color, 3, 10); rot(ctx, [['v', true], [' = ' + num(f.v, 1) + ' m s⁻¹', false]], x + 110, y0 - 42, PV.color, PV.fondo, w); }
    }
    if (f.d !== undefined) cota(ctx, x, y0 + 26, Math.min(w - 20, x + w * 0.62), y0 + 26, [['d', true], [' = ' + num(f.d, 1) + ' m', false]], PD.color, w, 1);
    if (f.mu !== undefined) rot(ctx, [['μ', true], [' = ' + num(f.mu, 2), false]], w - 70, y0 - 18, COL.tinta, '#F4F6F8', w);
    // superficie rugosa
    ctx.strokeStyle = MET.oscuro; ctx.lineWidth = 1; for (let xx = 4; xx < w; xx += 9) linea(ctx, xx, y0 + 3, xx + 5, y0 - 1);
  }

  function grua(ctx, w, h, f) {
    const y0 = h - 24; suelo(ctx, 0, w, y0);
    const xm = w * 0.3, yTop = 30;
    ctx.fillStyle = MET.medio; ctx.strokeStyle = COL.tinta; ctx.lineWidth = 1.2;
    ctx.fillRect(xm - 6, yTop, 12, y0 - yTop); ctx.strokeRect(xm - 6, yTop, 12, y0 - yTop);
    ctx.fillRect(xm - 30, yTop - 6, 170, 10); ctx.strokeRect(xm - 30, yTop - 6, 170, 10);
    rectRedondo(ctx, xm - 26, y0 - 40, 30, 28, 4); ctx.fillStyle = MET.pizarra; ctx.fill(); ctx.stroke();
    ctx.fillStyle = MET.dorado; ctx.fillRect(xm - 20, y0 - 30, 12, 3);
    const xc = xm + 120, yC = y0 - (y0 - yTop) * 0.62;
    ctx.strokeStyle = '#7A5A2E'; ctx.lineWidth = 1.6; linea(ctx, xc, yTop + 4, xc, yC);
    caja(ctx, xc - 24, yC, 48, 36);
    textoRico(ctx, [[num(f.m, 0) + ' kg', false]], xc, yC + 20, 13, COL.azulOsc, 'center', true);
    ctx.save(); ctx.setLineDash([4, 3]); ctx.strokeStyle = PE.color; ctx.lineWidth = 1.2; linea(ctx, xc + 24, yC + 36, xc + 90, yC + 36); ctx.restore();
    cota(ctx, xc + 80, yC + 36, xc + 80, y0, [['h', true], [' = ' + num(f.h, 0) + ' m', false]], PE.color, w, -1);
    rotuloG(ctx, 'motor', xm - 26, y0 - 50);
  }

  function motor(ctx, w, h, f) {
    const y0 = h - 26; suelo(ctx, 0, w, y0);
    const th = f.th * RAD, base = Math.min(w * 0.62, (h - 90) / Math.tan(th)), xa = w * 0.12, xb = xa + base, yT = y0 - base * Math.tan(th);
    ctx.beginPath(); ctx.moveTo(xa, y0); ctx.lineTo(xb, yT); ctx.lineTo(xb, y0); ctx.closePath(); ctx.fillStyle = MET.claro; ctx.fill(); ctx.strokeStyle = COL.tinta; ctx.lineWidth = 1.3; ctx.stroke();
    ctx.beginPath(); ctx.arc(xa, y0, 34, -th, 0); ctx.stroke();
    textoRico(ctx, [['θ', true], [' = ' + num(f.th, 0) + '°', false]], xa + 42, y0 - 10, 13, COL.tinta, 'left', true);
    const px = xa + (xb - xa) * 0.4, py = y0 + (yT - y0) * 0.4;
    Es.carrito(ctx, px, py, th, { m: 0.25, s: 0, pxm: 220 });
    const nrm = [-Math.sin(th), -Math.cos(th)], gx = px + 22 * Math.cos(th) + nrm[0] * 18, gy = py - 22 * Math.sin(th) + nrm[1] * 18;
    const tx = xb + nrm[0] * 18, ty = yT + nrm[1] * 18;
    ctx.strokeStyle = '#7A5A2E'; ctx.lineWidth = 1.6; linea(ctx, gx, gy, tx, ty);
    ctx.beginPath(); ctx.arc(tx + nrm[0] * 8, ty + nrm[1] * 8, 8, 0, 2 * Math.PI); ctx.fillStyle = MET.claro; ctx.fill(); ctx.strokeStyle = COL.tinta; ctx.lineWidth = 1.2; ctx.stroke();
    rectRedondo(ctx, tx + 10, ty - 36, 34, 22, 4); ctx.fillStyle = MET.pizarra; ctx.fill(); ctx.stroke();
    rotuloG(ctx, 'motor', tx + 10, ty - 46);
    flecha(ctx, px - 10 * Math.cos(th) + nrm[0] * 46, py + 10 * Math.sin(th) + nrm[1] * 46, px + 50 * Math.cos(th) + nrm[0] * 46, py - 50 * Math.sin(th) + nrm[1] * 46, PV.color, 3, 9);
    rot(ctx, [['v', true], [' = ' + num(f.v, 2) + ' m s⁻¹ constante', false]], px + nrm[0] * 76, py + nrm[1] * 76, PV.color, PV.fondo, w);
    rot(ctx, [['μ', true], [' = ' + num(f.mu, 2), false]], (xa + xb) / 2 + 30, (y0 + yT) / 2 + 30, COL.tinta, '#F4F6F8', w);
  }

  function grafFs(cv, f) {
    const pts = f.pts, sMax = pts[pts.length - 1][0], Fm = Math.max(...pts.map(p => p[1]));
    const may = [1, 2, 5, 10, 20].find(p => Fm / p <= 6) || 20;
    const G = Gr.dibujarGrafica(cv, { eje: { min: 0, max: Math.ceil(Fm * 1.2 / may) * may, mayor: may, menor: may / 2 }, hMax: Math.ceil(sMax + 0.5), pasoH: { mayor: 1, menor: 0.5 },
      fmtH: (x) => numero(x, 0), rotulo: [['F', true], [' / N', false]], rotuloH: [['s', true], [' / m', false]], color: COL.azulOsc,
      curvas: [{ puntos: pts, color: '#2E74B5', ancho: 3 }] });
    if (!G) return;
    const ctx = cv.getContext('2d');
    ctx.save(); ctx.setLineDash([3, 3]); ctx.strokeStyle = COL.suave; ctx.lineWidth = 1;
    for (const [s, F] of pts) { if (F > 0) { linea(ctx, G.X(0), G.Y(F), G.X(s), G.Y(F)); linea(ctx, G.X(s), G.Y(0), G.X(s), G.Y(F)); } }
    ctx.restore();
    for (const [s, F] of pts) {
      ctx.beginPath(); ctx.arc(G.X(s), G.Y(F), 4, 0, 2 * Math.PI); ctx.fillStyle = '#2E74B5'; ctx.fill();
      if (F > 0) textoRico(ctx, [[`(${numero(s, s % 1 ? 1 : 0)} m; ${numero(F, 0)} N)`, false]], G.X(s) + 6, G.Y(F) - 12, 12, COL.azulOsc, 'left', true);
    }
  }

  function sankey(cv, f) {
    const salidas = f.sal.map(s => ({ k: s.id, info: Object.assign({}, D.ETQ[s.id], { nombre: s.nombre, lineas: null }), val: s.val, disipada: !s.util }));
    const ocultas = f.sal.filter(s => s.oculta).map(s => s.id);
    Es.dibujarSankey(cv, { entrada: { k: f.ent[0], info: D.ETQ[f.ent[0]], val: f.tot, nombre: f.ent[1] }, salidas, ref: f.tot * 1.1, unidad: 'J',
      titulo: 'Diagrama de Sankey (en J)', oculta: (k) => ocultas.includes(k) });
  }

  /* ---------- Tarjeta ---------- */
  function pintar() {
    const e = est.ej;
    $('eTermino').textContent = e.termino;
    $('eGrupo').textContent = (P.GRUPOS.find(g => g[0] === e.grupo) || [, ''])[1];
    $('eTexto').innerHTML = e.texto;
    if (e.opciones) {
      $('eResp').innerHTML = e.opciones.map((o, j) => {
        const cls = est.resuelto && o[1] ? ' bien' : est.malas.includes(j) ? ' mal' : '';
        return `<button class="opc${cls}" data-j="${j}"${est.resuelto || cls ? ' disabled' : ''}>${o[0]}</button>`;
      }).join('');
      $('eResp').querySelectorAll('.opc').forEach(b => b.addEventListener('click', () => elegir(Number(b.dataset.j))));
    } else {
      $('eResp').innerHTML = `<div class="guia-valor"><input id="eInput" inputmode="decimal" autocomplete="off" aria-label="Tu respuesta"${est.resuelto ? ' disabled' : ''} value="${est.texto || ''}">` +
        `<span>${e.unidad}</span><button class="boton mini primario" id="eComprobar"${est.resuelto ? ' disabled' : ''}>Comprobar</button></div>`;
      $('eComprobar').addEventListener('click', comprobar);
      $('eInput').addEventListener('keydown', (ev) => { if (ev.key === 'Enter') comprobar(); });
    }
    const m = est.mensaje, c = $('eCorr');
    c.hidden = !m; if (m) { c.className = 'correccion ' + m.clase; c.innerHTML = m.html; }
    const vr = $('eVerRes'); if (vr) vr.addEventListener('click', verResolucion);
    figura();
  }
  function comprobar() {
    const e = est.ej, txt = $('eInput').value.trim(); est.texto = txt;
    const x = Number(txt.replace(/\s/g, '').replace(',', '.').replace('−', '-').replace('–', '-'));
    if (!txt || !isFinite(x)) { est.mensaje = { clase: 'pista', html: 'Escribe un número (con coma o punto decimal).' }; pintar(); return; }
    const r = P.corregir(e, x);
    if (r.bien) { est.resuelto = true; est.mensaje = { clase: 'bien', html: `<b>¡Correcto!</b>${e.resolucion}` }; }
    else {
      est.intentos++;
      est.mensaje = { clase: 'pista', html: `<b>Todavía no.</b> ${r.texto}` + (est.intentos >= 2 ? '<br><button class="boton mini" id="eVerRes">Ver resolución</button>' : '') };
    }
    pintar();
  }
  function verResolucion() { est.resuelto = true; est.mensaje = { clase: 'solucion', html: `<b>Resolución.</b>${est.ej.resolucion}` }; pintar(); }
  function elegir(j) {
    const e = est.ej, o = e.opciones[j];
    if (o[1]) { est.resuelto = true; est.mensaje = { clase: 'bien', html: `<b>¡Correcto!</b> ${e.explicacion}` }; }
    else { est.malas.push(j); est.mensaje = { clase: 'pista', html: `<b>No es así.</b> ${o[2]}` }; }
    pintar();
  }
  $('eNuevo').addEventListener('click', nuevo);
  new ResizeObserver(() => { if (!$('panel-practicar').hidden && est.ej) figura(); }).observe($('pFig').parentElement);

  function mostrar() { if (!est.ej) { pintarGrupos(); nuevo(); } else pintar(); }
  window.PracticarEnergiaUI = { mostrar, nuevo, est, pintar, generarTipo: (t) => { est.ej = P.generar(t); est.intentos = 0; est.resuelto = false; est.malas = []; est.mensaje = null; est.texto = ''; pintar(); } };
})();
