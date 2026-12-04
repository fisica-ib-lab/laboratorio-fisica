/* Simulación A.2 · Choques — Practicar (pantalla): ejercicios al azar de practicar-ejercicios.js, corregidos uno a uno, sin puntaje.
   La figura muestra solo los datos del enunciado (nunca la respuesta). */

(function () {
  'use strict';
  const P = window.PracticarChoques, Gr = window.Graficas, Es = window.ChoquesEscena, Ch = window.Choques;
  const { numero } = window.Cinematica;
  const { COL, LETRA, prepararLienzo, textoRico, pildora, flecha } = Gr;
  const $ = (id) => document.getElementById(id);
  const n2 = (x) => numero(x, 2), n1 = (x) => numero(x, 1);
  const est = { grupo: 'todos', ej: null, intentos: 0, resuelto: false, malas: [], mensaje: null, texto: '' };
  const linea = (ctx, x1, y1, x2, y2) => { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); };

  function pintarGrupos() {
    $('pGrupos').innerHTML = P.GRUPOS.map(([g, t]) => `<button class="nivel${g === est.grupo ? ' activo' : ''}" data-g="${g}" aria-pressed="${g === est.grupo}">${g === 'ns' ? '<span class="etiqueta-ns">NS</span> 2D' : t}</button>`).join('');
    $('pGrupos').querySelectorAll('.nivel').forEach(b => b.addEventListener('click', () => { est.grupo = b.dataset.g; pintarGrupos(); nuevo(); }));
  }
  function nuevo() {
    est.ej = P.generarDeGrupo(est.grupo, est.ej && est.ej.tipo);
    est.intentos = 0; est.resuelto = false; est.malas = []; est.mensaje = null; est.texto = '';
    pintar();
    const inp = $('eInput'); if (inp && window.matchMedia('(min-width: 900px)').matches) inp.focus();
  }

  /* ---------- Figuras ---------- */
  function figura() {
    const e = est.ej, f = e.figura, cv = $('pFig');
    $('pSinFig').hidden = !!f; cv.hidden = !f;
    if (!f) return;
    const { ctx, w, h } = prepararLienzo(cv);
    if (w < 60) return;
    ctx.lineJoin = 'round';
    ({ carritos, pared, oblicuo, ft, manguera, arena, vectores })[f.tipo](ctx, w, h, f);
  }
  function mesaRiel(ctx, x0, x1, yP) {
    ctx.fillStyle = '#EFE8DC'; ctx.fillRect(0, yP + 17, ctx.canvas.width, 3);
    ctx.fillStyle = '#D3AC84'; ctx.fillRect(0, yP + 20, ctx.canvas.width, 5);
    ctx.fillStyle = Es.MET.claro; ctx.fillRect(x0, yP, x1 - x0, 11); ctx.fillStyle = Es.MET.brillo; ctx.fillRect(x0, yP, x1 - x0, 3);
    ctx.strokeStyle = COL.tinta; ctx.lineWidth = 1.2; ctx.strokeRect(x0, yP, x1 - x0, 11);
  }
  const flechaV = (ctx, x, y, vv, kv, rot, w) => {
    if (Math.abs(vv) > 1e-9) flecha(ctx, x, y, x + vv * kv, y, COL.vel, 4, 11); else { ctx.beginPath(); ctx.arc(x, y, 3, 0, 2 * Math.PI); ctx.fillStyle = COL.vel; ctx.fill(); }
    pildora(ctx, rot, x, y - 20, 13, COL.vel, COL.velFondo, COL.vel, 4, w - 4);
  };
  function carritos(ctx, w, h, f) {
    const yP = h * 0.72, x0 = 20, x1 = w - 20, pxm = Math.max(150, Math.min(320, (x1 - x0) / 2.6));
    pildora(ctx, [['derecha +', false]], 52, 16, 13, COL.azul, COL.azulFondo, COL.azulOsc);
    flecha(ctx, 100, 16, 140, 16, COL.azul, 2.5, 10);
    mesaRiel(ctx, x0, x1, yP);
    const umax = Math.max(0.2, Math.abs(f.uA || 0), Math.abs(f.uB || 0)), kv = Math.min(110, (x1 - x0) * 0.16) / umax;
    const etiq = (id, m) => f.vagones ? `${id} · ${numero(m, 0)} × 10³ kg` : `${id} · ${n2(m)} kg`;
    if (f.uno) {
      const g = Es.dibujarCarrito(ctx, w * 0.45, yP, { letra: 'A', colores: Es.CAR.A, m: Math.min(f.mA, 2), lado: 1, tipo: null }, pxm);
      flechaV(ctx, g.xc, g.yT - 40, f.uA, kv, [['u', true], [' = ' + n2(f.uA) + ' m s⁻¹', false]], w);
      const L = 60 * Math.sign(f.Fext), xb = g.xc + Math.sign(f.Fext) * (g.wC / 2 + 8), yc = g.yT + 10;
      flecha(ctx, xb, yc, xb + L, yc, Es.FUERZA, 3.5, 11);
      textoRico(ctx, [['F', true], [' = ' + n1(Math.abs(f.Fext)) + ' N', false]], xb + L + 6 * Math.sign(L), yc, 13, Es.FUERZA, L > 0 ? 'left' : 'right', true);
      textoRico(ctx, [[etiq('A', f.mA), false]], g.xc, yP + 38, 13, COL.azulOsc, 'center', true);
      return;
    }
    const juntos = f.embolo, medio = w / 2;
    const xa = juntos ? medio - 0.13 * pxm : w * 0.3, xb = juntos ? medio + 0.13 * pxm : w * 0.7;
    const gA = Es.dibujarCarrito(ctx, xa, yP, { letra: 'A', colores: Es.CAR.A, m: Math.min(f.mA, 2), lado: 1, tipo: juntos ? 'embolo' : 'elastico', pasador: juntos }, pxm);
    const gB = Es.dibujarCarrito(ctx, xb, yP, { letra: 'B', colores: Es.CAR.B, m: Math.min(f.mB, 2), lado: -1, tipo: juntos ? 'placa' : 'elastico' }, pxm);
    if (!juntos) {
      flechaV(ctx, gA.xc, gA.yT - 40, f.uA, kv, [['u', true], ['A', false, true], [' = ' + n2(f.uA) + ' m s⁻¹', false]], w);
      flechaV(ctx, gB.xc, gB.yT - 40, f.uB, kv, [['u', true], ['B', false, true], [' = ' + n2(f.uB) + ' m s⁻¹', false]], w);
    } else textoRico(ctx, [['en reposo, resorte comprimido', false]], medio, gA.yT - 40, 13, COL.suave, 'center');
    textoRico(ctx, [[etiq('A', f.mA), false]], gA.xc, yP + 38, 13, COL.azulOsc, 'center', true);
    textoRico(ctx, [[etiq('B', f.mB), false]], gB.xc, yP + 38, 13, COL.azulOsc, 'center', true);
  }
  function pelota(ctx, x, y, r) {
    ctx.beginPath(); ctx.arc(x, y, r, 0, 2 * Math.PI); ctx.fillStyle = '#F2B84B'; ctx.fill(); ctx.lineWidth = 1.4; ctx.strokeStyle = COL.tinta; ctx.stroke();
    ctx.beginPath(); ctx.arc(x - r * 0.3, y - r * 0.3, r * 0.75, 0.2, 1.4); ctx.stroke();
  }
  function pared(ctx, w, h, f) {
    if (f.vertical) {
      const yS = h - 40;
      ctx.fillStyle = '#D3AC84'; ctx.fillRect(0, yS, w, 10); ctx.fillStyle = '#EFE8DC'; ctx.fillRect(0, yS, w, 3);
      const xa = w * 0.35, xb = w * 0.65, r = 16;
      pelota(ctx, xa, yS - r - 70, r); pelota(ctx, xb, yS - r - 2, r);
      flecha(ctx, xa, yS - r - 50, xa, yS - 20, COL.vel, 4, 11);
      flecha(ctx, xb, yS - 2 * r - 8, xb, yS - 2 * r - 70, COL.vel, 4, 11);
      pildora(ctx, [['llega a ' + n1(f.u) + ' m s⁻¹', false]], xa - 80, yS - 60, 13, COL.vel, COL.velFondo, COL.vel, 4, w - 4);
      pildora(ctx, [['sale a ' + n1(f.v) + ' m s⁻¹', false]], xb + 85, yS - 80, 13, COL.vel, COL.velFondo, COL.vel, 4, w - 4);
      textoRico(ctx, [['suelo', false]], w - 10, yS + 22, 12, COL.suave, 'right');
      return;
    }
    const xP = w * 0.78, y = h * 0.5, r = 16;
    ctx.fillStyle = Es.MET.medio; ctx.fillRect(xP, 20, 16, h - 40); ctx.strokeStyle = COL.tinta; ctx.lineWidth = 1.2; ctx.strokeRect(xP, 20, 16, h - 40);
    for (let yy = 26; yy < h - 24; yy += 10) linea(ctx, xP + 16, yy, xP + 24, yy - 6);
    pelota(ctx, xP - r - 2, y, r);
    flecha(ctx, xP - 160, y - 30, xP - 40, y - 30, COL.vel, 4, 11);
    flecha(ctx, xP - 40, y + 30, xP - 160, y + 30, COL.vel, 4, 11);
    pildora(ctx, [['antes: ' + n1(f.u) + ' m s⁻¹', false]], xP - 100, y - 52, 13, COL.vel, COL.velFondo, COL.vel, 4, w - 4);
    pildora(ctx, [['después: ' + n1(f.v) + ' m s⁻¹', false]], xP - 100, y + 52, 13, COL.vel, COL.velFondo, COL.vel, 4, w - 4);
  }
  function oblicuo(ctx, w, h, f) {
    const xP = w * 0.72, y = h * 0.5, L = Math.min(150, h * 0.42), th = f.th * Math.PI / 180;
    ctx.fillStyle = Es.MET.medio; ctx.fillRect(xP, 14, 16, h - 28); ctx.strokeStyle = COL.tinta; ctx.lineWidth = 1.2; ctx.strokeRect(xP, 14, 16, h - 28);
    ctx.save(); ctx.setLineDash([5, 4]); ctx.strokeStyle = COL.suave; linea(ctx, xP - L - 20, y, xP, y); ctx.restore();
    const xi = xP - L * Math.cos(th), yi = y - L * Math.sin(th), xo = xP - L * Math.cos(th), yo = y + L * Math.sin(th);
    flecha(ctx, xi, yi, xP - 4, y - 2, COL.vel, 4, 11); flecha(ctx, xP - 4, y + 2, xo, yo, COL.vel, 4, 11);
    pelota(ctx, xi, yi, 13);
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(xP, y, 44, Math.PI, Math.PI - s * th, s > 0); ctx.lineWidth = 1.5; ctx.strokeStyle = COL.azulOsc; ctx.stroke(); }
    const rr = 66, hb = th / 2;
    textoRico(ctx, [['θ', true]], xP - rr * Math.cos(hb), y - rr * Math.sin(hb), 13, COL.azulOsc, 'center', true);
    textoRico(ctx, [['θ', true]], xP - rr * Math.cos(hb), y + rr * Math.sin(hb), 13, COL.azulOsc, 'center', true);
    textoRico(ctx, [['θ', true], [' = ' + f.th + '°', false]], 16, 20, 13, COL.azulOsc, 'left', true);
    pildora(ctx, [['v', true], [' = ' + numero(f.v, 0) + ' m s⁻¹', false]], xi - 10, yi - 26, 13, COL.vel, COL.velFondo, COL.vel, 4, w - 4);
    textoRico(ctx, [['perpendicular a la pared', false]], 16, y - 10, 12, COL.suave, 'left');
  }
  function ft(ctx, w, h, f) {
    const tMax = Math.max(...f.pts.map(p => p[0])) * 1.15, Fm = Math.max(...f.pts.map(p => Math.abs(p[1]))), neg = f.pts.some(p => p[1] < 0);
    const paso = Es && window.ConstruirChoques ? window.ConstruirChoques.lindo(tMax / 5) : tMax / 5;
    const pF = f.sinValorF ? 0.25 : window.ConstruirChoques.lindo(Fm / 4);
    const eje = { min: neg ? -Fm * 1.25 : 0, max: neg ? Fm * 0.4 : Fm * 1.25, mayor: f.sinValorF ? 1 : pF, menor: f.sinValorF ? 1 : pF / 2 };
    const dec = Math.max(0, Math.ceil(-Math.log10(paso) - 1e-9));
    const G = Gr.dibujarGrafica($('pFig'), {
      eje, hMax: Math.ceil(tMax / paso) * paso, pasoH: { mayor: paso, menor: paso / 2 }, fmtH: (x) => numero(x, dec), rotulo: [['F', true], [' / N', false]], color: Es.FUERZA,
      curvas: [{ puntos: f.pts, color: Es.FUERZA, ancho: 3.5 }]
    });
    if (!G) return;
    ctx.save(); ctx.globalAlpha = 0.18; ctx.fillStyle = Es.FUERZA; ctx.beginPath(); ctx.moveTo(G.X(f.pts[0][0]), G.Y(0));
    for (const p of f.pts) ctx.lineTo(G.X(p[0]), G.Y(p[1])); ctx.lineTo(G.X(f.pts[f.pts.length - 1][0]), G.Y(0)); ctx.fill(); ctx.restore();
    if (f.sinValorF) {
      // sin escala de fuerza: solo «F máx» en el pico
      ctx.fillStyle = '#FFF'; ctx.fillRect(0, G.y0 - 4, G.x0 - 4, G.y1 - G.y0 + 8);
      const pk = f.pts.reduce((a, p) => Math.abs(p[1]) > Math.abs(a[1]) ? p : a);
      pildora(ctx, [['F', true], ['máx', false, true], [' = ?', false]], G.X(pk[0]), G.Y(pk[1]) - 16, 13, Es.FUERZA, '#FFF', Es.FUERZA, G.x0, G.x1);
      textoRico(ctx, [['Δ', false], ['t', true], [' = ' + numero(f.pts[f.pts.length - 1][0], 2) + ' s', false]], (G.X(0) + G.X(f.pts[f.pts.length - 1][0])) / 2, G.Y(0) - 12, 13, COL.azulOsc, 'center', true);
    }
  }
  function manguera(ctx, w, h, f) {
    const y = h * 0.5, xP = w * 0.8;
    ctx.fillStyle = Es.MET.medio; ctx.fillRect(xP, 20, 16, h - 40); ctx.strokeStyle = COL.tinta; ctx.lineWidth = 1.2; ctx.strokeRect(xP, 20, 16, h - 40);
    ctx.fillStyle = '#3A7D44'; ctx.fillRect(30, y - 8, 90, 16); ctx.strokeRect(30, y - 8, 90, 16);
    ctx.fillStyle = Es.MET.oscuro; ctx.fillRect(120, y - 6, 22, 12); ctx.strokeRect(120, y - 6, 22, 12);
    ctx.strokeStyle = '#5DA9E9'; ctx.lineWidth = 7; ctx.lineCap = 'round'; linea(ctx, 146, y, xP - 3, y);
    ctx.lineWidth = 3; for (let k = 0; k < 6; k++) linea(ctx, xP - 4, y + 4, xP - 14 - k * 3, y + 20 + k * 14); ctx.lineCap = 'butt';
    flecha(ctx, w * 0.35, y - 30, w * 0.55, y - 30, COL.vel, 4, 11);
    pildora(ctx, [['v', true], [' = ' + numero(f.v, 0) + ' m s⁻¹', false]], w * 0.45, y - 54, 13, COL.vel, COL.velFondo, COL.vel, 4, w - 4);
    textoRico(ctx, [['pared', false]], xP + 8, 12, 12, COL.suave, 'center');
  }
  function arena(ctx, w, h, f) {
    const yP = h * 0.75, pxm = Math.min(320, w / 2.6);
    mesaRiel(ctx, 20, w - 20, yP);
    const g = Es.dibujarCarrito(ctx, w * 0.42, yP, { letra: 'A', colores: Es.CAR.A, m: 0.25, lado: 1, caja: 0.4 }, pxm);
    ctx.strokeStyle = '#B8935A'; ctx.lineWidth = 1.2;
    for (let x = g.xc - 18; x <= g.xc + 18; x += 8) for (let k = 0; k < 4; k++) linea(ctx, x, 30 + k * 22 + (x % 7), x, 36 + k * 22 + (x % 7));
    textoRico(ctx, [['arena que cae en vertical', false]], g.xc + 30, 34, 12, COL.suave, 'left');
    flecha(ctx, g.xc + g.wC / 2 + 6, g.yCuerpo + 10, g.xc + g.wC / 2 + 70, g.yCuerpo + 10, Es.FUERZA, 3.5, 11);
    textoRico(ctx, [['F', true], [' = ?', false]], g.xc + g.wC / 2 + 76, g.yCuerpo + 10, 13, Es.FUERZA, 'left', true);
    flechaV(ctx, g.xc, g.yT - 40, f.u, 90 / Math.max(f.u, 0.2), [['v', true], [' = ' + n2(f.u) + ' m s⁻¹ (constante)', false]], w);
  }
  function vectores(ctx, w, h, f) {
    const xs = [0], ys = [0];
    for (const [px, py] of f.flechas) { xs.push(px); ys.push(py); }
    const span = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys), 0.1);
    const k = Math.min((w - 120) / span, (h - 80) / span) * 0.85;
    const ox = w / 2 - k * (Math.max(...xs) + Math.min(...xs)) / 2, oy = h / 2 + k * (Math.max(...ys) + Math.min(...ys)) / 2;
    ctx.strokeStyle = COL.suave; ctx.lineWidth = 1.2; linea(ctx, 10, oy, w - 10, oy); linea(ctx, ox, 10, ox, h - 10);
    textoRico(ctx, [['x', true], [' +', false]], w - 12, oy - 10, 12, COL.azulOsc, 'right', true);
    textoRico(ctx, [['y', true], [' +', false]], ox + 8, 14, 12, COL.azulOsc, 'left', true);
    const cols = ['#2E8A57', '#7A4FB5', Es.CAR.A.linea];
    f.flechas.forEach(([px, py, rot, raya], i) => {
      const col = raya ? COL.tinta : rot.startsWith('pA') ? Es.CAR.A.linea : cols[i];
      ctx.save(); if (raya) ctx.setLineDash([7, 4]);
      flecha(ctx, ox, oy, ox + px * k, oy - py * k, col, 3.5, 11); ctx.restore();
      const nom = rot.replace('pA', 'p').split(' ');
      textoRico(ctx, [['p', true], [rot.startsWith('pA') ? 'A' : rot.slice(1), false, true], [rot.includes('′') ? '′' : rot.includes('antes') ? ' antes' : '', false], [' = ' + P.c3(Math.hypot(px, py)) + ' kg m s⁻¹', false]],
        ox + px * k / 2 + (py ? 14 : 0), oy - py * k / 2 + (py ? 0 : 16), 13, col, py ? 'left' : 'center', true);
      void nom;
    });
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
  window.PracticarChoquesUI = { mostrar, nuevo, est, pintar };
  void Ch;
})();
