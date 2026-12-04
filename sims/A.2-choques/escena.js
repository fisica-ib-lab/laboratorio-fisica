/* Simulación A.2 · Choques, impulso y cantidad de movimiento — dibujo.
   Riel de aluminio con dos carritos (o un carrito y un tope con sensor de fuerza), parachoques que se comprimen,
   sensores de fuerza en cada carrito y de movimiento en los extremos; barras «antes / ahora».
   Aquí no hay física: posiciones, velocidades y fuerzas llegan de comun/choques.js. Todo se dibuja a escala:
   1 m del riel ocupa los mismos píxeles en los carritos, los parachoques y la escala. */

(function () {
  'use strict';
  const { numero } = window.Cinematica;
  const Ch = window.Choques;
  const Gr = window.Graficas;
  const { COL, LETRA, QUIETO, prepararLienzo, textoRico, medirRico, rectRedondo, pildora, flecha } = Gr;
  const MET = { claro: '#E4E9EF', brillo: '#F6F8FA', medio: '#8A97A6', oscuro: '#5A6B7D', pizarra: '#2F3E4E', dorado: '#E2B045' };
  // Colores de cada carrito (iguales en la escena, las gráficas, las barras y las tablas)
  const CAR = {
    A: { franja: '#2E74B5', linea: '#2E74B5', fondo: '#EEF3F9' },
    B: { franja: '#B06A00', linea: '#B06A00', fondo: '#FFF4DE' }
  };
  const FUERZA = '#B5367A';      // fuerza de contacto
  const PCOL = '#1F4D78';        // cantidad de movimiento
  const linea = (ctx, x1, y1, x2, y2) => { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); };
  const n2 = (x) => numero(x, 2);

  // Banderines (decorativos): un resorte amortiguado por carrito que reacciona a la aceleración
  const bandera = { A: { phi: 0.3, om: 0 }, B: { phi: 0.3, om: 0 }, ultimo: null };
  let pendiente = false, ultimo = null;

  /* Parachoques entre x0 (unido al carrito) y x1 (extremo libre), a la altura yc. tipo: elastico | inelastico | unidos | embolo | placa */
  function parachoques(ctx, tipo, x0, x1, yc, alto, pasador) {
    const dir = Math.sign(x1 - x0) || 1, L = Math.abs(x1 - x0);
    ctx.lineWidth = 1.2; ctx.strokeStyle = COL.tinta;
    const placa = 3;                              // placa del extremo
    const xp = x1 - dir * placa;
    if (tipo === 'placa') {                       // varilla rígida con placa plana (recibe el émbolo)
      ctx.strokeStyle = MET.oscuro; ctx.lineWidth = 3; linea(ctx, x0, yc, xp, yc);
      ctx.lineWidth = 1.2; ctx.strokeStyle = COL.tinta; ctx.fillStyle = MET.medio;
      const xr = Math.min(xp, x1); ctx.fillRect(xr, yc - alto / 2, placa, alto); ctx.strokeRect(xr, yc - alto / 2, placa, alto);
      return;
    }
    if (tipo === 'inelastico') {
      // bloque de goma: se aplasta (más bajo y más alto cuando se comprime)
      const nat = Math.max(1, Ch.B_PAR * escala.pxm - 9), comp = Math.max(0, 1 - L / nat);
      const h = alto * (0.8 + 0.5 * comp);
      rectRedondo(ctx, Math.min(x0, x1), yc - h / 2, L, h, Math.min(5, L / 2));
      ctx.fillStyle = '#3A3F45'; ctx.fill(); ctx.stroke();
      return;
    }
    // vástago
    ctx.strokeStyle = MET.oscuro; ctx.lineWidth = 2; linea(ctx, x0, yc, xp, yc);
    // resorte (en el émbolo, más grueso)
    const vueltas = tipo === 'embolo' ? 7 : 5, amp = tipo === 'embolo' ? alto * 0.42 : alto * 0.36;
    ctx.strokeStyle = tipo === 'embolo' ? '#6C7A00' : MET.oscuro; ctx.lineWidth = 1.3;
    ctx.beginPath();
    for (let i = 0; i <= vueltas * 2; i++) {
      const x = x0 + (xp - x0) * i / (vueltas * 2);
      const y = yc + (i === 0 || i === vueltas * 2 ? 0 : (i % 2 ? -amp : amp));
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
    // placa del extremo (velcro: con pelusa)
    ctx.lineWidth = 1.2; ctx.strokeStyle = COL.tinta;
    const xr = Math.min(xp, x1);
    ctx.fillStyle = tipo === 'unidos' ? '#7A8C5A' : MET.medio;
    ctx.fillRect(xr, yc - alto / 2, placa, alto); ctx.strokeRect(xr, yc - alto / 2, placa, alto);
    if (tipo === 'unidos') {
      ctx.strokeStyle = '#4E5E33'; ctx.lineWidth = 1;
      for (let y = yc - alto / 2 + 2; y < yc + alto / 2 - 1; y += 3) linea(ctx, x1, y, x1 + dir * 1.8, y + 1);
    }
    if (pasador) {
      // pasador rojo que sujeta el émbolo comprimido
      ctx.fillStyle = COL.ace; ctx.strokeStyle = COL.tinta; ctx.lineWidth = 1;
      const xm = (x0 + xp) / 2;
      ctx.fillRect(xm - 1.5, yc - alto * 0.85, 3, alto * 1.7); ctx.strokeRect(xm - 1.5, yc - alto * 0.85, 3, alto * 1.7);
      ctx.beginPath(); ctx.arc(xm, yc - alto * 0.85 - 3, 3, 0, 2 * Math.PI); ctx.fill(); ctx.stroke();
    }
  }
  const escala = { pxm: 300 };

  /* Carrito de laboratorio con su centro en xc (px). lado: dirección hacia el otro carrito (+1: el parachoques va a la derecha).
     o = { letra, colores, m, s (posición en m, para el giro de las ruedas), comp (compresión de su parachoques en m), tipo, pasador, jugando, v } */
  function carrito(ctx, xc, yP, o) {
    const pxm = escala.pxm, wC = Ch.L_CARRO * pxm, yT = yP - 28, yB = yP - 8, rR = 6.5;
    // ruedas: giran sin deslizar
    const giro = (o.s * pxm) / rR;
    for (const dx of [-0.3 * wC, 0.3 * wC]) {
      const cx = xc + dx, cy = yP - rR;
      ctx.beginPath(); ctx.arc(cx, cy, rR, 0, 2 * Math.PI); ctx.fillStyle = COL.tinta; ctx.fill();
      ctx.beginPath(); ctx.arc(cx, cy, 3.4, 0, 2 * Math.PI); ctx.fillStyle = '#C9D3DF'; ctx.fill();
      ctx.strokeStyle = COL.tinta; ctx.lineWidth = 1.1;
      for (let i = 0; i < 3; i++) { const a = giro + i * 2 * Math.PI / 3; linea(ctx, cx, cy, cx + 3.4 * Math.cos(a), cy + 3.4 * Math.sin(a)); }
    }
    // tope trasero (pequeño)
    const atras = -o.lado;
    ctx.strokeStyle = COL.tinta; ctx.lineWidth = 1.2; ctx.fillStyle = MET.medio;
    const xt = atras < 0 ? xc - wC / 2 - 4 : xc + wC / 2;
    ctx.fillRect(xt, yT + 7, 4, 6); ctx.strokeRect(xt, yT + 7, 4, 6);
    // cuerpo
    rectRedondo(ctx, xc - wC / 2, yT, wC, yB - yT, 4);
    ctx.fillStyle = '#B5CFEC'; ctx.fill();
    ctx.save(); ctx.clip(); ctx.fillStyle = o.colores.franja; ctx.fillRect(xc - wC / 2, yT, wC, 5); ctx.restore();
    ctx.lineWidth = 1.5; ctx.strokeStyle = COL.tinta; ctx.stroke();
    textoRico(ctx, [[o.letra, false]], xc, yT + 12.5, 13, COL.azulOsc, 'center', true);
    // pesas ranuradas: cada una 0,25 kg (el carrito vacío es 0,25 kg)
    if (o.caja !== undefined) {
      // caja abierta que se llena de arena (o.caja = fracción llena, de 0 a 1)
      const wc = wC * 0.86, hc = 16, x0 = xc - wc / 2, y0 = yT - hc;
      if (o.caja > 0) { ctx.fillStyle = '#D9B779'; const h = (hc - 2) * Math.min(1, o.caja); ctx.fillRect(x0 + 1.5, yT - 1 - h, wc - 3, h); }
      ctx.strokeStyle = COL.tinta; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0, yT); ctx.lineTo(x0 + wc, yT); ctx.lineTo(x0 + wc, y0); ctx.stroke();
      return { yT: y0, yB, wC, xc, xLibre: xc + wC / 2, yCuerpo: yT };
    }
    const nP = Math.round((o.m - 0.25) / 0.25), wp = Math.min(wC * 0.62, 34);
    for (let i = 0; i < nP; i++) {
      const y = yT - 4 * (i + 1);
      ctx.fillStyle = i % 2 ? '#9AA6B4' : '#B8C3CF'; ctx.fillRect(xc - wp / 2, y, wp, 4);
      ctx.strokeStyle = COL.tinta; ctx.lineWidth = 0.9; ctx.strokeRect(xc - wp / 2, y, wp, 4);
    }
    // sensor de fuerza (inalámbrico) entre el cuerpo y el parachoques
    const ladoX = o.lado > 0 ? xc + wC / 2 : xc - wC / 2;
    const xs0 = o.lado > 0 ? ladoX : ladoX - 9;
    rectRedondo(ctx, xs0, yT + 3, 9, 13, 2); ctx.fillStyle = MET.pizarra; ctx.fill(); ctx.lineWidth = 1.2; ctx.strokeStyle = COL.tinta; ctx.stroke();
    const luz = o.jugando && (QUIETO || Math.floor(performance.now() / 300) % 2 === 0);
    ctx.beginPath(); ctx.arc(xs0 + 4.5, yT + 6.5, 1.6, 0, 2 * Math.PI); ctx.fillStyle = luz ? '#4FD08A' : MET.medio; ctx.fill();
    // parachoques (con su compresión, a escala)
    const xBase = o.lado > 0 ? xs0 + 9 : xs0;
    const largo = o.largoPar * pxm - 9;       // el sensor ocupa parte del largo del parachoques
    const xLibre = xBase + o.lado * Math.max(2, largo - o.comp * pxm);
    parachoques(ctx, o.tipo, xBase, xLibre, yT + 10, 10, o.pasador);
    return { yT, yB, wC, xc, xLibre, yCuerpo: yT };
  }

  function banderin(ctx, id, x, yT, v, ahora, jugando, dt) {
    const b = bandera[id];
    const objetivo = jugando ? -Math.sign(v) * 1.43 * (1 - Math.exp(-Math.abs(v) / 0.5)) : 0.3;
    if (QUIETO) { b.phi = objetivo; b.om = 0; }
    else for (let i = 0; i < 4; i++) { const acc = 100 * (objetivo - b.phi) - 6 * b.om; b.om += acc * dt / 4; b.phi += b.om * dt / 4; }
    const y0 = yT - 30;
    ctx.strokeStyle = COL.tinta; ctx.lineWidth = 1.5; linea(ctx, x, yT, x, y0);
    ctx.beginPath(); ctx.arc(x, y0, 1.6, 0, 2 * Math.PI); ctx.fillStyle = COL.tinta; ctx.fill();
    const phi = b.phi, dir = [Math.sin(phi), Math.cos(phi)], nor = [Math.cos(phi), -Math.sin(phi)];
    const onda = (jugando && !QUIETO) ? 2 * Math.min(1, Math.abs(v)) : 0;
    const arr = [], aba = [];
    for (let i = 0; i <= 5; i++) {
      const f = i / 5, d = 14 * f, m = 3.2 * (1 - f), riz = onda * f * Math.sin(ahora / 70 - i * 1.3);
      const px = x + dir[0] * d + nor[0] * riz, py = y0 + 4 + dir[1] * d + nor[1] * riz;
      arr.push([px + nor[0] * m, py + nor[1] * m]); aba.push([px - nor[0] * m, py - nor[1] * m]);
    }
    ctx.beginPath(); ctx.moveTo(arr[0][0], arr[0][1]);
    for (let i = 1; i <= 5; i++) ctx.lineTo(arr[i][0], arr[i][1]);
    for (let i = 4; i >= 0; i--) ctx.lineTo(aba[i][0], aba[i][1]);
    ctx.closePath(); ctx.fillStyle = '#F2B84B'; ctx.fill(); ctx.lineWidth = 1.1; ctx.stroke();
    return Math.abs(objetivo - b.phi) > 0.004 || Math.abs(b.om) > 0.004;
  }

  // Sensor de movimiento en un extremo (dir = +1 apunta a la derecha)
  function sensorMov(ctx, x, yP, dir, jugando, ahora) {
    ctx.strokeStyle = COL.tinta; ctx.lineWidth = 1.2;
    const sx = dir > 0 ? x : x - 18;
    ctx.fillStyle = MET.oscuro; ctx.fillRect(sx + 4, yP - 5, 10, 5); ctx.strokeRect(sx + 4, yP - 5, 10, 5);
    rectRedondo(ctx, sx, yP - 27, 18, 22, 4); ctx.fillStyle = MET.pizarra; ctx.fill(); ctx.stroke();
    const xe = dir > 0 ? sx + 18 : sx;
    ctx.beginPath(); ctx.ellipse(xe, yP - 16, 2.6, 7, 0, 0, 2 * Math.PI); ctx.fillStyle = MET.dorado; ctx.fill(); ctx.lineWidth = 1; ctx.stroke();
    const parp = jugando && (QUIETO || Math.floor(ahora / 350) % 2 === 0);
    ctx.beginPath(); ctx.arc(dir > 0 ? sx + 6 : sx + 12, yP - 22, 1.8, 0, 2 * Math.PI); ctx.fillStyle = parp ? '#4FD08A' : MET.medio; ctx.fill();
    if (jugando && !QUIETO) {
      ctx.lineWidth = 1.3; ctx.strokeStyle = MET.oscuro;
      for (let i = 0; i < 3; i++) {
        const f = (ahora / 900 + i / 3) % 1;
        ctx.globalAlpha = 0.7 * (1 - f);
        ctx.beginPath(); ctx.arc(xe - dir * 4, yP - 16, 9 + f * 26, dir > 0 ? -0.55 : Math.PI - 0.55, dir > 0 ? 0.55 : Math.PI + 0.55); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    return sx;
  }

  // Rótulo de una fuerza junto a la punta de su flecha; si no cabe, va debajo de la flecha, dentro del dibujo
  function rotuloFuerza(ctx, partes, x, y, alinear, w) {
    const an = medirRico(ctx, partes, 13, true);
    const x0 = alinear === 'right' ? x - an : x;
    if (x0 >= 4 && x0 + an <= w - 4) { textoRico(ctx, partes, x, y, 13, FUERZA, alinear, true); return; }
    const xc = Math.max(4, Math.min(x0, w - 4 - an));
    ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fillRect(xc - 2, y + 9, an + 4, 16);
    textoRico(ctx, partes, xc, y + 17, 13, FUERZA, 'left', true);
  }

  /* o = { sol, est, ver: {valores, cm, huellas}, jugando, lenta (factor o null), fin } */
  function dibujarEscena(cv, o) {
    if (o.sol.cfg.montaje === 'mesa') return dibujarMesa(cv, o);
    ultimo = o;
    const lienzo = prepararLienzo(cv);
    if (lienzo.w < 20) return;
    const ctx = lienzo.ctx;
    const k = Math.max(0.8, Math.min(1.5, lienzo.h / 235));
    ctx.scale(k, k);
    const w = lienzo.w / k, h = lienzo.h / k;
    const ancha = w >= 640;
    const c = o.sol.cfg, e = o.est, tope = c.montaje === 'tope' || c.montaje === 'arena', arena = c.montaje === 'arena';
    const oc = o.ocultos || {};
    const ahora = performance.now();
    const dt = bandera.ultimo === null ? 0 : Math.min(0.05, (ahora - bandera.ultimo) / 1000);
    bandera.ultimo = ahora;
    const mIzq = ancha ? 70 : 34, mDer = ancha ? 44 : 26;
    const X = (x) => mIzq + (x - Ch.PISTA.min) / (Ch.PISTA.max - Ch.PISTA.min) * (w - mIzq - mDer);
    escala.pxm = (w - mIzq - mDer) / (Ch.PISTA.max - Ch.PISTA.min);
    const yP = h - 58;
    ctx.lineJoin = 'round';

    // Sentido positivo y avisos
    pildora(ctx, [['derecha +', false]], 52, 15, 13, COL.azul, COL.azulFondo, COL.azulOsc);
    flecha(ctx, 100, 15, 140, 15, COL.azul, 2.5, 10);
    const avisos = [];
    if (o.lenta) avisos.push([['Cámara lenta ×' + numero(o.lenta, o.lenta < 0.01 ? 3 : 2), false], COL.violeta, COL.violetaFondo]);
    if (o.fin) avisos.push([[o.fin, false], COL.ambar, COL.ambarFondo]);
    let xa = w - 6;
    for (const [txt, borde, fondo] of avisos) {
      const an = medirRico(ctx, [txt], 13, true) + 18;
      if (xa - an < 150) break;
      pildora(ctx, [txt], xa - an / 2, 15, 13, borde, fondo, borde);
      xa -= an + 6;
    }

    // Mesa y riel
    ctx.fillStyle = '#EFE8DC'; ctx.fillRect(0, yP + 17, w, 3);
    ctx.fillStyle = '#D3AC84'; ctx.fillRect(0, yP + 20, w, 5);
    const rx0 = X(Ch.PISTA.min) - 6, rx1 = X(Ch.PISTA.max) + 6;
    ctx.strokeStyle = COL.tinta; ctx.lineWidth = 1.2;
    for (const xp of [rx0 + 16, (rx0 + rx1) / 2, rx1 - 16]) {
      ctx.beginPath(); ctx.moveTo(xp - 6, yP + 11); ctx.lineTo(xp + 6, yP + 11); ctx.lineTo(xp + 9, yP + 17); ctx.lineTo(xp - 9, yP + 17); ctx.closePath();
      ctx.fillStyle = MET.oscuro; ctx.fill(); ctx.stroke();
    }
    ctx.fillStyle = MET.claro; ctx.fillRect(rx0, yP, rx1 - rx0, 11);
    ctx.fillStyle = MET.brillo; ctx.fillRect(rx0, yP, rx1 - rx0, 3);
    ctx.strokeRect(rx0, yP, rx1 - rx0, 11);
    for (let cm = 0; cm <= 200; cm += 10) {
      const x = X(cm / 100), largo = cm % 50 === 0 ? 7 : 4;
      ctx.strokeStyle = cm === 0 ? COL.azulOsc : MET.oscuro; ctx.lineWidth = cm === 0 ? 2 : 1;
      linea(ctx, x, yP + 10.5, x, yP + 10.5 - largo);
    }
    // topes de los extremos del riel
    ctx.strokeStyle = COL.tinta; ctx.lineWidth = 1.2; ctx.fillStyle = MET.medio;
    ctx.fillRect(rx0 - 1, yP - 12, 5, 12); ctx.strokeRect(rx0 - 1, yP - 12, 5, 12);
    if (!tope || arena) { ctx.fillRect(rx1 - 4, yP - 12, 5, 12); ctx.strokeRect(rx1 - 4, yP - 12, 5, 12); }
    // números de la escala
    for (let cm = 0; cm <= 200; cm += escala.pxm > 250 ? 25 : 50) {
      ctx.font = `${cm === 0 ? '700 ' : ''}13px ${LETRA}`; ctx.fillStyle = cm === 0 ? COL.azulOsc : COL.suave;
      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      ctx.fillText(numero(cm / 100, cm % 100 === 0 ? 0 : 2), X(cm / 100), yP + 28);
    }
    textoRico(ctx, [['x', true], [' / m', false]], w - 4, yP + (ancha ? 35 : 46), 13, COL.suave, 'right');

    // Sensores de movimiento (izquierda: mide A; derecha: mide B) con su cable a la interfaz
    const sxI = sensorMov(ctx, rx0 + 6, yP, 1, o.jugando, ahora);
    if (ancha) {
      ctx.strokeStyle = COL.tinta; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(sxI + 1, yP - 15); ctx.bezierCurveTo(sxI - 14, yP - 17, sxI - 4, yP + 17, 30, yP + 9); ctx.stroke(); ctx.lineCap = 'butt';
      ctx.lineWidth = 1.2;
      rectRedondo(ctx, 2, yP - 6, 29, 23, 3); ctx.fillStyle = MET.pizarra; ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#E8F1F8'; ctx.fillRect(6, yP - 2, 21, 11);
      ctx.strokeStyle = FUERZA; ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.moveTo(8, yP + 7); ctx.lineTo(14, yP + 7); ctx.quadraticCurveTo(16.5, yP - 4, 19, yP + 7); ctx.lineTo(25, yP + 7); ctx.stroke();
    }
    if (!tope) sensorMov(ctx, rx1 - 6, yP, -1, o.jugando, ahora);

    // Huellas cada 0,1 s
    if (o.ver.huellas) {
      for (let t = 0; t <= e.t + 1e-9; t += 0.1) {
        const s = o.sol.estado(t);
        for (const [x, col] of [[s.xA, CAR.A.linea], [tope ? null : s.xB, CAR.B.linea]]) {
          if (x === null) continue;
          ctx.beginPath(); ctx.arc(X(x), yP - 3, 3.2, 0, 2 * Math.PI); ctx.fillStyle = col; ctx.fill(); ctx.lineWidth = 1; ctx.strokeStyle = '#FFF'; ctx.stroke();
        }
      }
    }

    // Tope fijo con sensor de fuerza (montaje del rebote)
    const tipoPar = c.tipo === 'explosion' ? null : c.tipo;
    if (tope && !arena) {
      const xT = X(Ch.X_TOPE);
      ctx.strokeStyle = COL.tinta; ctx.lineWidth = 1.2;
      ctx.fillStyle = MET.oscuro; ctx.fillRect(xT + 9, yP - 44, 12, 44); ctx.strokeRect(xT + 9, yP - 44, 12, 44);   // soporte
      rectRedondo(ctx, xT, yP - 26, 10, 15, 2); ctx.fillStyle = MET.pizarra; ctx.fill(); ctx.stroke();               // sensor
      const luz = o.jugando && (QUIETO || Math.floor(ahora / 300) % 2 === 0);
      ctx.beginPath(); ctx.arc(xT + 5, yP - 22, 1.6, 0, 2 * Math.PI); ctx.fillStyle = luz ? '#4FD08A' : MET.medio; ctx.fill();
      const comp = e.d / 2, largo = Ch.B_PAR * escala.pxm;
      parachoques(ctx, tipoPar, xT, xT - Math.max(2, largo - comp * escala.pxm), yP - 18, 10, false);
      if (ancha) {
        ctx.strokeStyle = COL.tinta; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(xT + 15, yP - 44); ctx.bezierCurveTo(xT + 15, yP - 60, w - 4, yP - 40, w - 2, yP - 20); ctx.stroke(); ctx.lineCap = 'butt';
      }
      ctx.font = `12px ${LETRA}`; ctx.fillStyle = COL.suave; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
      const xcA = X(e.xA), vis = Math.max(0, Math.min(1, (xT - 30 - (xcA + 60)) / 30));
      if (vis > 0) { ctx.globalAlpha = vis; ctx.fillText('sensor de fuerza', xT + 18, yP - 58); ctx.globalAlpha = 1; }
    }

    // Carritos
    const vecinos = [];
    const explosion = c.tipo === 'explosion';
    const pasador = explosion && e.t < Ch.T_PASADOR - 1e-9;
    const dA = tope ? e.d / 2 : explosion ? e.d : e.d / 2, dB = tope ? 0 : explosion ? 0 : e.d / 2;
    // Arena: tolva ancha sobre el riel y lluvia de arena mientras cae
    if (arena) {
      const yTol = yP - 138, xt0 = X(0.22), xt1 = X(1.95);
      ctx.strokeStyle = COL.tinta; ctx.lineWidth = 1.2;
      ctx.fillStyle = MET.claro; ctx.beginPath(); ctx.moveTo(xt0, yTol - 14); ctx.lineTo(xt1, yTol - 14); ctx.lineTo(xt1 - 6, yTol); ctx.lineTo(xt0 + 6, yTol); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#D9B779'; ctx.fillRect(xt0 + 3, yTol - 13, xt1 - xt0 - 6, 5);
      if (e.fase === 'arena') {
        const fase = QUIETO ? 0 : (performance.now() / 600) % 1;
        const xcA = X(e.xA), wC = Ch.L_CARRO * escala.pxm * 0.86;
        ctx.strokeStyle = '#B8935A'; ctx.lineWidth = 1.2;
        for (let x = xt0 + 10; x < xt1 - 6; x += 9) {
          const dentro = Math.abs(x - xcA) < wC / 2 - 2;
          const yFin = dentro ? yP - 28 - 16 * (1 - Math.min(1, e.arena / Ch.ARENA.mMax)) : yP;
          ctx.globalAlpha = dentro ? 0.95 : 0.35;
          for (let k = 0; k < 4; k++) {
            const desfase = Math.abs(Math.sin(x * 12.9898) * 43758.5453) % 1;     // cada chorro con su propio ritmo
            const y = yTol + 2 + ((k / 4 + fase + desfase) % 1) * (yFin - yTol - 2);
            linea(ctx, x, y, x, Math.min(yFin, y + 5));
          }
        }
        ctx.globalAlpha = 1;
      }
      ctx.font = `12px ${LETRA}`; ctx.fillStyle = COL.suave; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
      ctx.fillText('tolva: la arena cae en vertical', xt1 - 8, yTol + 10);
    }
    const geoA = arena
      ? carrito(ctx, X(e.xA), yP, { letra: 'A', colores: CAR.A, m: c.mA, s: e.xA, lado: 1, caja: e.arena / Ch.ARENA.mMax, jugando: o.jugando })
      : carrito(ctx, X(e.xA), yP, { letra: 'A', colores: CAR.A, m: c.mA, s: e.xA, lado: 1, tipo: explosion ? 'embolo' : tipoPar, largoPar: Ch.B_PAR, comp: dA, pasador, jugando: o.jugando });
    // Arena con la mano: cuerda y dinamómetro delante del carrito
    if (arena && c.mantener) {
      const xb = geoA.xc + geoA.wC / 2, yc = geoA.yCuerpo + 10, xd = xb + 44;
      ctx.strokeStyle = COL.tinta; ctx.lineWidth = 1.2; linea(ctx, xb, yc, xd, yc);
      rectRedondo(ctx, xd, yc - 6, 34, 12, 4); ctx.fillStyle = MET.claro; ctx.fill(); ctx.stroke();
      ctx.strokeStyle = MET.oscuro; ctx.beginPath(); for (let i = 0; i <= 6; i++) ctx.lineTo(xd + 6 + i * 3.6, yc + (i % 2 ? -3 : 3)); ctx.stroke();
      if (e.F > 0) {
        flecha(ctx, xb + 2, yc - 13, xb + 40, yc - 13, FUERZA, 3, 9);
        const val = o.ver.valores && !oc.F ? [[' = ' + numero(e.F, 3) + ' N', false]] : [];
        textoRico(ctx, [['F', true], [' de la mano', false]].concat(val), xb + 44, yc - 13, 13, FUERZA, 'left', true);
      }
    }
    vecinos.push(['A', geoA, e.vA, e.pA, CAR.A]);
    if (!tope) {
      const geoB = carrito(ctx, X(e.xB), yP, { letra: 'B', colores: CAR.B, m: c.mB, s: e.xB, lado: -1, tipo: explosion ? 'placa' : tipoPar, largoPar: Ch.B_PAR, comp: dB, jugando: o.jugando });
      vecinos.push(['B', geoB, e.vB, e.pB, CAR.B]);
    }
    let inquieto = false;
    for (const [id, g, v] of vecinos) if (g.wC >= 40 && !arena) inquieto = banderin(ctx, id, g.xc + (id === 'A' ? -1 : 1) * g.wC * 0.32, g.yT, v, ahora, o.jugando, dt) || inquieto;

    // Centro de masa (sobre el riel)
    if (o.ver.cm && !tope) {
      const xcm = X((c.mA * e.xA + c.mB * e.xB) / (c.mA + c.mB));
      ctx.lineWidth = 1.3; ctx.strokeStyle = COL.tinta;
      ctx.beginPath(); ctx.arc(xcm, yP + 5, 5, 0, 2 * Math.PI); ctx.fillStyle = '#FFF'; ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(xcm, yP + 5); ctx.arc(xcm, yP + 5, 5, -Math.PI / 2, 0); ctx.lineTo(xcm, yP + 5); ctx.fillStyle = COL.tinta; ctx.fill();
      ctx.beginPath(); ctx.moveTo(xcm, yP + 5); ctx.arc(xcm, yP + 5, 5, Math.PI / 2, Math.PI); ctx.lineTo(xcm, yP + 5); ctx.fill();
      ctx.font = `12px ${LETRA}`; ctx.fillStyle = COL.suave; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      ctx.fillText('centro de masa', xcm, yP + 43);
    }

    // Fuerzas de contacto: salen del borde del cuerpo, alineadas con su centro
    if (e.F > 1e-9 && !arena) {
      const pxN = 60 / Math.max(o.sol.Fmax, 1e-9), L = e.F * pxN;
      const g = geoA, yc = g.yT + 10;
      const ladoA = g.xc - g.wC / 2 - 6;
      flecha(ctx, ladoA, yc, ladoA - L, yc, FUERZA, 3.5, Math.min(12, L));
      const rotA = [['F', true], [ancha ? (tope ? ' del tope' : ' de B') + ' sobre A' : '', false]].concat(o.ver.valores && !oc.F ? [[' = ' + numero(e.F, e.F >= 10 ? 1 : 2) + ' N', false]] : []);
      rotuloFuerza(ctx, rotA, ladoA - L - 5, yc, 'right', w);
      if (!tope) {
        const gb = vecinos[1][1], ladoB = gb.xc + gb.wC / 2 + 6;
        flecha(ctx, ladoB, yc, ladoB + L, yc, FUERZA, 3.5, Math.min(12, L));
        const rotB = [['F', true], [ancha ? ' de A sobre B' : '', false]].concat(o.ver.valores && !oc.F ? [[' = ' + numero(e.F, e.F >= 10 ? 1 : 2) + ' N', false]] : []);
        rotuloFuerza(ctx, rotB, ladoB + L + 5, yc, 'left', w);
      }
    }

    // Velocidad (verde) y cantidad de movimiento (azul oscuro), a escala, sobre cada carrito
    const vMax = Math.max(0.2, o.vMax || 1), pMax = Math.max(0.1, o.pMax || 1);
    const yV = yP - 28 - 40, yPm = yV - 14, yPil = yPm - 19;
    const pild = [];
    for (const [id, g, v, p, col] of vecinos) {
      if (Math.abs(v) > 1e-6) flecha(ctx, g.xc, yV, g.xc + v / vMax * 55, yV, COL.vel, 3.5, 10);
      if (Math.abs(p) > 1e-6) flecha(ctx, g.xc, yPm, g.xc + p / pMax * 55, yPm, PCOL, 3.5, 10);
      if (o.ver.valores && !oc[id]) pild.push({ g, partes: [[[['v', true], [id, false, true], [' = ' + n2(v) + ' m s⁻¹', false]], COL.vel, COL.velFondo], [[['p', true], [id, false, true], [' = ' + n2(p) + ' kg m s⁻¹', false]], PCOL, COL.azulFondo]], col });
    }
    // píldoras de valores (dos filas), sin salirse ni pisarse
    const filas = [yPil - 18, yPil];
    let finAnt = -Infinity;
    for (const pd of pild) {
      const anchos = pd.partes.map(pp => medirRico(ctx, pp[0], 12, true) + 18), ancho = Math.max(...anchos);
      let x0 = Math.max(4, Math.min(pd.g.xc - ancho / 2, w - 4 - ancho));
      if (x0 < finAnt + 6) x0 = finAnt + 6;
      pd.partes.forEach((pp, i) => pildora(ctx, pp[0], x0 + anchos[i] / 2, filas[i === 0 ? 1 : 0], 12, pp[1], pp[2], pp[1]));
      finAnt = x0 + ancho;
    }

    if (!o.jugando && inquieto && !pendiente) {
      pendiente = true;
      requestAnimationFrame(() => { pendiente = false; if (ultimo && cv.offsetParent !== null) dibujarEscena(cv, ultimo); });
    }
  }

  /* Barras «antes / ahora».
     o = { grupos: [{ tit: partes, antes: [A, B, total] (null = no hay), ahora: [...] }], ocultarAhora } */
  function dibujarBarras(cv, o) {
    const { ctx, w, h } = prepararLienzo(cv);
    if (w < 40 || h < 40) return;
    const grupos = o.grupos;
    const anchoG = (w - 8) / grupos.length;
    grupos.forEach((g, gi) => {
      const x0 = 4 + gi * anchoG, va = g.antes, vn = o.ocultarAhora ? va.map(() => null) : g.ahora;
      const todos = va.concat(vn).filter(x => x !== null && x !== undefined);
      let lo = Math.min(0, ...todos), hi = Math.max(0, ...todos);
      if (hi - lo < 1e-9) hi = lo + 1;
      const yT = 18, yB = h - 30, Y = (v) => yB - (v - lo) / (hi - lo) * (yB - yT);
      textoRico(ctx, g.tit, x0 + anchoG / 2, 8, 13, COL.azulOsc, 'center', true);
      ctx.strokeStyle = COL.tinta; ctx.lineWidth = 1.2;
      linea(ctx, x0 + 4, Y(0), x0 + anchoG - 4, Y(0));
      const nombres = ['A', 'B', 'total'], cols = [CAR.A.linea, CAR.B.linea, COL.tinta];
      const wb = (anchoG - 16) / 9;
      let x = x0 + 8;
      for (let i = 0; i < 3; i++) {
        if (va[i] === null || va[i] === undefined) { x += 3 * wb; continue; }
        ctx.save(); ctx.setLineDash([3, 2]); ctx.strokeStyle = cols[i]; ctx.lineWidth = 1.5;
        ctx.fillStyle = 'rgba(200,210,222,0.35)';
        ctx.fillRect(x, Math.min(Y(va[i]), Y(0)), wb, Math.abs(Y(va[i]) - Y(0)));
        ctx.strokeRect(x, Math.min(Y(va[i]), Y(0)), wb, Math.abs(Y(va[i]) - Y(0)));
        ctx.restore();
        if (vn[i] !== null && vn[i] !== undefined) { ctx.fillStyle = cols[i]; ctx.fillRect(x + wb, Math.min(Y(vn[i]), Y(0)), wb, Math.abs(Y(vn[i]) - Y(0))); }
        else if (o.ocultarAhora) { ctx.font = `700 13px ${LETRA}`; ctx.fillStyle = COL.suave; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('?', x + 1.5 * wb, (yT + yB) / 2); }
        ctx.font = `12px ${LETRA}`; ctx.fillStyle = i === 2 ? COL.tinta : cols[i]; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
        ctx.fillText(nombres[i], x + wb, yB + 4);
        x += 3 * wb;
      }
    });
    ctx.font = `12px ${LETRA}`; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    const yl = h - 8;
    ctx.save(); ctx.setLineDash([3, 2]); ctx.strokeStyle = COL.suave; ctx.lineWidth = 1.5; ctx.strokeRect(8, yl - 5, 12, 10); ctx.restore();
    ctx.fillStyle = COL.suave; ctx.fillText(o.etiquetaAntes || 'antes del choque', 24, yl);
    ctx.fillStyle = COL.suave; ctx.fillRect(w / 2 + 4, yl - 5, 12, 10); ctx.fillText(o.ocultarAhora ? 'ahora (oculto)' : (o.etiquetaAhora || 'ahora'), w / 2 + 20, yl);
  }

  /* ---------- NS · Mesa de aire vista desde arriba ---------- */
  function dibujarMesa(cv, o) {
    ultimo = o;
    const lienzo = prepararLienzo(cv);
    if (lienzo.w < 20) return;
    const ctx = lienzo.ctx, w = lienzo.w, h = lienzo.h;
    const M = Ch.MESA, c = o.sol.cfg, e = o.est, oc = o.ocultos || {};
    // escala: la mesa (1,2 m × 0,6 m) ocupa el lienzo dejando margen
    const mx = 44, myA = 30, myB = 20;
    const k = Math.min((w - 2 * mx) / M.ancho, (h - myA - myB) / M.alto);
    const ox = (w - k * M.ancho) / 2, oy = myA + (h - myA - myB - k * M.alto) / 2;
    const X = (x) => ox + x * k, Y = (y) => oy + (M.alto / 2 - y) * k;
    pildora(ctx, [['vista desde arriba', false]], 70, 14, 13, COL.azul, COL.azulFondo, COL.azulOsc);
    if (o.lenta === null && o.fin) pildora(ctx, [[o.fin, false]], w - 100, 14, 13, COL.ambar, COL.ambarFondo, COL.ambar, 160, w - 4);
    // mesa con su borde de aluminio y agujeros de aire
    ctx.fillStyle = MET.medio; ctx.fillRect(X(0) - 6, Y(M.alto / 2) - 6, k * M.ancho + 12, k * M.alto + 12);
    ctx.fillStyle = '#EEF2F7'; ctx.fillRect(X(0), Y(M.alto / 2), k * M.ancho, k * M.alto);
    ctx.strokeStyle = COL.tinta; ctx.lineWidth = 1.2; ctx.strokeRect(X(0) - 6, Y(M.alto / 2) - 6, k * M.ancho + 12, k * M.alto + 12); ctx.strokeRect(X(0), Y(M.alto / 2), k * M.ancho, k * M.alto);
    ctx.fillStyle = '#C9D3DF';
    const paso = 0.05;
    for (let x = paso; x < M.ancho - 1e-9; x += paso) for (let y = -M.alto / 2 + paso; y < M.alto / 2 - 1e-9; y += paso) { ctx.beginPath(); ctx.arc(X(x), Y(y), 1.2, 0, 2 * Math.PI); ctx.fill(); }
    // ejes x e y
    flecha(ctx, X(0) + 8, Y(-M.alto / 2) - 8, X(0) + 48, Y(-M.alto / 2) - 8, COL.azul, 2, 8);
    flecha(ctx, X(0) + 8, Y(-M.alto / 2) - 8, X(0) + 8, Y(-M.alto / 2) - 48, COL.azul, 2, 8);
    textoRico(ctx, [['x', true], [' +', false]], X(0) + 52, Y(-M.alto / 2) - 8, 12, COL.azulOsc, 'left', true);
    textoRico(ctx, [['y', true], [' +', false]], X(0) + 14, Y(-M.alto / 2) - 50, 12, COL.azulOsc, 'left', true);
    // trayectoria inicial de A (raya) y línea de los centros en el contacto
    ctx.save(); ctx.setLineDash([5, 4]); ctx.strokeStyle = COL.suave; ctx.lineWidth = 1;
    linea(ctx, X(M.x1), Y(c.b), X(M.ancho), Y(c.b));
    if (o.sol.t1 !== null && e.t > o.sol.t1) {
      const ec = o.sol.estado(o.sol.t1);
      ctx.strokeStyle = COL.tinta; linea(ctx, X(ec.x1[0]), Y(ec.x1[1]), X(ec.x2[0]), Y(ec.x2[1]));
    }
    ctx.restore();
    // huellas
    if (o.ver.huellas) for (let t = 0; t <= e.t + 1e-9; t += 0.1) {
      const s = o.sol.estado(t);
      for (const [q, col] of [[s.x1, CAR.A.linea], [s.x2, CAR.B.linea]]) { ctx.beginPath(); ctx.arc(X(q[0]), Y(q[1]), 2.8, 0, 2 * Math.PI); ctx.fillStyle = col; ctx.fill(); }
    }
    // discos
    const disco = (q, col, letra, fondo) => {
      ctx.beginPath(); ctx.arc(X(q[0]), Y(q[1]), M.r * k, 0, 2 * Math.PI); ctx.fillStyle = fondo; ctx.fill();
      ctx.lineWidth = 3; ctx.strokeStyle = col; ctx.stroke();
      ctx.lineWidth = 1.3; ctx.strokeStyle = COL.tinta; ctx.beginPath(); ctx.arc(X(q[0]), Y(q[1]), M.r * k + 1.5, 0, 2 * Math.PI); ctx.stroke();
      textoRico(ctx, [[letra, false]], X(q[0]), Y(q[1]), 13, COL.azulOsc, 'center', true);
    };
    disco(e.x1, CAR.A.linea, 'A', '#B5CFEC'); disco(e.x2, CAR.B.linea, 'B', '#F4DDB5');
    // velocidades (verde), a escala
    const kv = 70 / Math.max(0.2, c.uA);
    for (const [q, vv, id] of [[e.x1, e.v1, 'A'], [e.x2, e.v2, 'B']]) {
      const L = Math.hypot(vv[0], vv[1]);
      if (L < 1e-6) continue;
      const ux = vv[0] / L, uy = vv[1] / L, R0 = M.r * k + 3;
      const x0 = X(q[0]) + ux * R0, y0 = Y(q[1]) - uy * R0;
      flecha(ctx, x0, y0, x0 + vv[0] * kv, y0 - vv[1] * kv, COL.vel, 3.5, 10);
      const yp = Math.max(30, Math.min(h - 12, y0 - vv[1] * kv - uy * 14 - 10));
      if (o.ver.valores && !oc[id]) pildora(ctx, [['v', true], [id, false, true], [' = ' + n2(L) + ' m s⁻¹', false]], x0 + vv[0] * kv + ux * 50, yp, 12, COL.vel, COL.velFondo, COL.vel, 4, w - 4);
    }
  }

  /* Triángulo de cantidades de movimiento (NS): p de A antes; p de A y de B después, uno tras otro. */
  function dibujarTriangulo(cv, o) {
    const { ctx, w, h } = prepararLienzo(cv);
    if (w < 40 || h < 40) return;
    textoRico(ctx, [['Cantidades de movimiento (vectores)', false]], w / 2, 12, 13, COL.azulOsc, 'center', true);
    const a = o.antes, d = o.despues;
    if (!d || o.ocultar) {
      ctx.font = `14px ${LETRA}`; ctx.fillStyle = COL.suave; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(o.ocultar ? 'Se muestra al resolver la pregunta' : 'Aparece después del choque', w / 2, h / 2);
      return;
    }
    const P = a.P, pA = d.P1, pB = d.P2;
    const xs = [0, P[0], pA[0]], ys = [0, P[1], pA[1]];
    const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
    const k = Math.min((w - 60) / Math.max(1e-6, maxX - minX), (h - 70) / Math.max(1e-6, maxY - minY, (maxX - minX) * 0.3));
    const ox = 30 - minX * k + ((w - 60) - (maxX - minX) * k) / 2, oy = 34 + maxY * k + ((h - 70) - (maxY - minY) * k) / 2;
    const X = (x) => ox + x * k, Y = (y) => oy - y * k;
    ctx.save(); ctx.setLineDash([7, 4]); flecha(ctx, X(0), Y(0), X(P[0]), Y(P[1]), COL.tinta, 3, 11); ctx.restore();
    flecha(ctx, X(0), Y(0), X(pA[0]), Y(pA[1]), CAR.A.linea, 3.5, 11);
    flecha(ctx, X(pA[0]), Y(pA[1]), X(pA[0] + pB[0]), Y(pA[1] + pB[1]), CAR.B.linea, 3.5, 11);
    const et = (partes, x, y, col) => textoRico(ctx, partes, x, y, 13, col, 'center', true);
    et([['p', true], ['A', false, true], [' antes', false]], X(P[0] / 2), Y(P[1] / 2) + 14, COL.tinta);
    et([['p', true], ['A', false, true], ['′', false]], X(pA[0] / 2) - 12, Y(pA[1] / 2) - 10, CAR.A.linea);
    et([['p', true], ['B', false, true], ['′', false]], X(pA[0] + pB[0] / 2) + 16, Y(pA[1] + pB[1] / 2) - 8, CAR.B.linea);
    // ángulo entre las velocidades de después
    const L1 = Math.hypot(...d.v1), L2 = Math.hypot(...d.v2);
    if (L1 > 1e-9 && L2 > 1e-9) {
      const ang = Math.acos(Math.max(-1, Math.min(1, (d.v1[0] * d.v2[0] + d.v1[1] * d.v2[1]) / (L1 * L2)))) * 180 / Math.PI;
      textoRico(ctx, [['ángulo entre las velocidades después: ' + numero(ang, 1) + '°', false]], w / 2, h - 10, 12, COL.suave, 'center', true);
    }
  }

  // Carrito suelto (para Construir), con la escala px por metro que se pida
  function dibujarCarrito(ctx, xc, yP, o, pxm) { escala.pxm = pxm; return carrito(ctx, xc, yP, Object.assign({ s: 0, comp: 0, largoPar: Ch.B_PAR, jugando: false }, o)); }
  window.ChoquesEscena = { CAR, FUERZA, PCOL, MET, dibujarEscena, dibujarBarras, dibujarTriangulo, dibujarCarrito };
})();
