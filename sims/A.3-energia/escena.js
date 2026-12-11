/* Simulación A.3 · Trabajo, energía y potencia — dibujo.
   Escena de laboratorio de cada montaje (pista con rampas y lanzador, tiro vertical, motor y rampa),
   barras de energía y diagrama de Sankey en vivo. Aquí no hay física: todo llega de comun/energia.js.
   Las escenas se dibujan a escala (1 m ocupa los mismos píxeles en horizontal y en vertical). */

(function () {
  'use strict';
  const { numero } = window.Cinematica;
  const En = window.Energia;
  const Gr = window.Graficas;
  const { COL, LETRA, QUIETO, prepararLienzo, textoRico, medirRico, rectRedondo, pildora, flecha } = Gr;
  const MET = { claro: '#E4E9EF', brillo: '#F6F8FA', medio: '#8A97A6', oscuro: '#5A6B7D', pizarra: '#2F3E4E', dorado: '#E2B045' };
  const CUERPO = { relleno: '#B5CFEC', franja: '#2E74B5' };

  // Formas de energía: el mismo color en la escena, las barras, el Sankey, las gráficas y las tablas
  const FORMAS = {
    Ek: { color: '#1E7B4F', fondo: '#E6F3EC', simb: [['E', true], ['k', false, true]], nombre: 'cinética' },
    Ep: { color: '#2E74B5', fondo: '#EEF3F9', simb: [['E', true], ['p', false, true]], nombre: 'potencial gravitatoria', corto: 'gravitatoria' },
    Ee: { color: '#B5367A', fondo: '#F8E9F1', simb: [['E', true], ['H', false, true]], nombre: 'potencial elástica', corto: 'elástica' },
    Eroz: { color: '#A8461F', fondo: '#F7E6DE', nombre: 'térmica (rozamiento)', corto: 'térmica · rozamiento', lineas: ['térmica', 'rozamiento'] },
    Etope: { color: '#D27A4E', fondo: '#FBEDE5', nombre: 'térmica (choque con el tope)', corto: 'térmica · tope', lineas: ['térmica', 'tope'] },
    Eaire: { color: '#C9693D', fondo: '#FAEAE1', nombre: 'térmica (aire)', corto: 'térmica · aire', lineas: ['térmica', 'aire'] },
    Emotor: { color: '#7A2E14', fondo: '#F2E1DA', nombre: 'térmica en el motor', corto: 'térmica · motor', lineas: ['térmica', 'en el motor'] },
    Eelec: { color: '#E2B045', texto: '#9C6500', fondo: '#FFF4DE', nombre: 'eléctrica', corto: 'eléctrica' }
  };
  const TERMICAS = ['Eroz', 'Etope', 'Eaire', 'Emotor'];
  const TERM = '#A8461F';
  // Fuerzas: los mismos colores que en «Diagramas de cuerpo libre» (A.2)
  const FZ = {
    Fg: { color: '#5B4B8A', sub: 'g' }, FN: { color: '#2E74B5', sub: 'N' }, Ff: { color: '#C25E0C', sub: 'f' },
    FT: { color: '#0F7C86', sub: 'T' }, FH: { color: '#B5367A', sub: 'H' }, Fd: { color: '#8C2D19', sub: 'd' }
  };
  const PX_N = 6.5;           // píxeles por newton en las flechas de fuerza
  const L_MIN = 11;           // una fuerza muy pequeña (el rozamiento) se dibuja con esta longitud mínima para que se vea

  const linea = (ctx, x1, y1, x2, y2) => { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); };
  const n2 = (x) => numero(x, 2), n3 = (x) => numero(x, 3);
  // energía con 3 cifras significativas (o «0»)
  function nJ(x) {
    const a = Math.abs(x);
    if (a < 5e-5) return '0';
    return numero(x, a >= 100 ? 0 : a >= 10 ? 1 : a >= 1 ? 2 : 3);
  }
  function mesaLab(ctx, x0, x1, y) {
    ctx.fillStyle = '#EFE8DC'; ctx.fillRect(x0, y, x1 - x0, 3);
    ctx.fillStyle = '#D3AC84'; ctx.fillRect(x0, y + 3, x1 - x0, 5);
  }
  function rotulo(ctx, txt, x, y, alinear, alfa) {
    ctx.save(); ctx.globalAlpha = alfa === undefined ? 1 : alfa;
    ctx.font = `12px ${LETRA}`; ctx.fillStyle = COL.suave; ctx.textAlign = alinear || 'center'; ctx.textBaseline = 'middle'; ctx.fillText(txt, x, y);
    ctx.restore();
  }
  // rótulo con línea guía corta hasta (xa, ya)
  function rotuloGuia(ctx, txt, x, y, xa, ya, alinear, alfa) {
    ctx.save(); ctx.globalAlpha = alfa === undefined ? 1 : alfa;
    ctx.strokeStyle = COL.suave; ctx.lineWidth = 1; linea(ctx, xa, ya, x, y + (y < ya ? 6 : -6));
    ctx.restore();
    rotulo(ctx, txt, x, y, alinear, alfa);
  }

  // Banderín decorativo con resorte amortiguado: reacciona a la aceleración a lo largo de la pista
  const bandera = { phi: 0.25, om: 0, ultimo: null };
  function banderin(ctx, x, y, a, jugando, dt) {
    const b = bandera;
    const objetivo = jugando ? Math.max(-1.3, Math.min(1.3, 0.25 - 0.22 * a)) : 0.25;
    if (QUIETO) { b.phi = objetivo; b.om = 0; }
    else for (let i = 0; i < 4; i++) { const acc = 90 * (objetivo - b.phi) - 6 * b.om; b.om += acc * dt / 4; b.phi += b.om * dt / 4; }
    ctx.strokeStyle = COL.tinta; ctx.lineWidth = 1.4; linea(ctx, x, y, x, y - 22);
    const y0 = y - 22, phi = b.phi;
    ctx.beginPath(); ctx.moveTo(x, y0);
    ctx.lineTo(x - 13 * Math.cos(phi), y0 + 3 - 13 * Math.sin(phi) * 0.4 + 2);
    ctx.lineTo(x, y0 + 8); ctx.closePath();
    ctx.fillStyle = '#F2B84B'; ctx.fill(); ctx.lineWidth = 1.1; ctx.stroke();
    return Math.abs(objetivo - b.phi) > 0.004 || Math.abs(b.om) > 0.004;
  }

  /* Carrito de laboratorio con su punto de apoyo (centro, sobre la pista) en (px, py), girado ang (rad, antihorario).
     o = { m, s (recorrido, para el giro de las ruedas), pxm } — devuelve la caja del cuerpo en coordenadas locales */
  function carrito(ctx, px, py, ang, o) {
    const wC = Math.max(26, En.L_CARRO * o.pxm), rR = 5.5, yB = -2 * rR + 1, yT = yB - 17;
    ctx.save(); ctx.translate(px, py); ctx.rotate(-ang);
    const giro = (o.s * o.pxm) / rR;
    for (const dx of [-0.3 * wC, 0.3 * wC]) {
      ctx.beginPath(); ctx.arc(dx, -rR, rR, 0, 2 * Math.PI); ctx.fillStyle = COL.tinta; ctx.fill();
      ctx.beginPath(); ctx.arc(dx, -rR, 2.9, 0, 2 * Math.PI); ctx.fillStyle = '#C9D3DF'; ctx.fill();
      ctx.strokeStyle = COL.tinta; ctx.lineWidth = 1.1;
      for (let i = 0; i < 3; i++) { const a = giro + i * 2 * Math.PI / 3; linea(ctx, dx, -rR, dx + 2.9 * Math.cos(a), -rR + 2.9 * Math.sin(a)); }
    }
    // topes delantero y trasero
    ctx.fillStyle = MET.medio; ctx.strokeStyle = COL.tinta; ctx.lineWidth = 1.1;
    for (const xt of [-wC / 2 - 3, wC / 2]) { ctx.fillRect(xt, yT + 5, 3, 6); ctx.strokeRect(xt, yT + 5, 3, 6); }
    rectRedondo(ctx, -wC / 2, yT, wC, yB - yT, 4);
    ctx.fillStyle = CUERPO.relleno; ctx.fill();
    ctx.save(); ctx.clip(); ctx.fillStyle = CUERPO.franja; ctx.fillRect(-wC / 2, yT, wC, 4); ctx.restore();
    ctx.lineWidth = 1.4; ctx.strokeStyle = COL.tinta; ctx.stroke();
    // pesas ranuradas de 0,25 kg (el carrito vacío es 0,25 kg)
    const nP = Math.round((o.m - 0.25) / 0.25), wp = Math.min(wC * 0.6, 26);
    for (let i = 0; i < nP; i++) {
      const y = yT - 4 * (i + 1);
      ctx.fillStyle = i % 2 ? '#9AA6B4' : '#B8C3CF'; ctx.fillRect(-wp / 2, y, wp, 4);
      ctx.strokeStyle = COL.tinta; ctx.lineWidth = 0.9; ctx.strokeRect(-wp / 2, y, wp, 4);
    }
    ctx.restore();
    return { wC, yT, yB, alto: yB - yT, arriba: yT - 4 * nP };
  }
  // Pasa de coordenadas locales del carrito (x a lo largo de la pista, y hacia abajo en pantalla) a pantalla
  const aPantalla = (px, py, ang, lx, ly) => [px + lx * Math.cos(ang) + ly * Math.sin(ang), py - lx * Math.sin(ang) + ly * Math.cos(ang)];

  // Flecha de fuerza que sale del borde del cuerpo, alineada con su centro (cx, cy). dir en pantalla (unitario).
  // caja = semiejes del cuerpo (hx a lo largo de ux, hy a lo largo de uy, con ang del cuerpo)
  function flechaFuerza(ctx, f, cx, cy, ang, hx, hy, w, h, pxN) {
    if (Math.abs(f.F) < 1e-6) return;
    const L = Math.max(L_MIN, Math.abs(f.F) * (pxN || PX_N));
    const dx = f.dir[0], dy = f.dir[1];
    // dirección en coordenadas del cuerpo
    const lx = dx * Math.cos(ang) - dy * Math.sin(ang), ly = dx * Math.sin(ang) + dy * Math.cos(ang);
    const tBorde = Math.min(Math.abs(lx) > 1e-9 ? hx / Math.abs(lx) : Infinity, Math.abs(ly) > 1e-9 ? hy / Math.abs(ly) : Infinity);
    const x0 = cx + dx * tBorde, y0 = cy + dy * tBorde, x1 = x0 + dx * L, y1 = y0 + dy * L;
    const col = FZ[f.tipo].color;
    flecha(ctx, x0, y0, x1, y1, col, 3, 9);
    const partes = [['F', true], [FZ[f.tipo].sub, false, true]];
    const an = medirRico(ctx, partes, 13, true);
    let tx = x1 + dx * 10 + (Math.abs(dx) > 0.3 ? (dx > 0 ? an / 2 : -an / 2) : 9), ty = y1 + dy * 10;
    tx = Math.max(4 + an / 2, Math.min(w - 4 - an / 2, tx)); ty = Math.max(8, Math.min(h - 8, ty));
    ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.fillRect(tx - an / 2 - 2, ty - 8, an + 4, 16);
    textoRico(ctx, partes, tx, ty, 13, col, 'center', true);
  }

  // Sensor de movimiento girado: (x, y) = centro de la cara emisora, dir = ángulo en pantalla hacia donde mira
  function sensorMov(ctx, x, y, ang, jugando, ahora) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
    ctx.strokeStyle = COL.tinta; ctx.lineWidth = 1.2;
    rectRedondo(ctx, -22, -11, 22, 22, 4); ctx.fillStyle = MET.pizarra; ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(0, 0, 2.6, 7, 0, 0, 2 * Math.PI); ctx.fillStyle = MET.dorado; ctx.fill(); ctx.lineWidth = 1; ctx.stroke();
    const parp = jugando && (QUIETO || Math.floor(ahora / 350) % 2 === 0);
    ctx.beginPath(); ctx.arc(-17, -6, 1.8, 0, 2 * Math.PI); ctx.fillStyle = parp ? '#4FD08A' : MET.medio; ctx.fill();
    if (jugando && !QUIETO) {
      ctx.lineWidth = 1.3; ctx.strokeStyle = MET.oscuro;
      for (let i = 0; i < 3; i++) {
        const f = (ahora / 900 + i / 3) % 1;
        ctx.globalAlpha = 0.7 * (1 - f);
        ctx.beginPath(); ctx.arc(-4, 0, 9 + f * 26, -0.55, 0.55); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }
  // Interfaz con pantalla sobre la mesa; «pantalla(ctx, x, y, w, h)» dibuja su contenido
  function interfaz(ctx, x, yMesa, jugando, ahora, pantalla) {
    const w = 46, h = 30, y = yMesa - h;
    ctx.strokeStyle = COL.tinta; ctx.lineWidth = 1.2;
    rectRedondo(ctx, x, y, w, h, 4); ctx.fillStyle = MET.pizarra; ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#E8F1F8'; ctx.fillRect(x + 5, y + 4, w - 10, h - 13);
    ctx.fillStyle = MET.dorado; ctx.fillRect(x + 5, y + h - 6, 10, 2.5);
    const luz = jugando && (QUIETO || Math.floor(ahora / 300) % 2 === 0);
    ctx.beginPath(); ctx.arc(x + w - 8, y + h - 5, 1.8, 0, 2 * Math.PI); ctx.fillStyle = luz ? '#4FD08A' : MET.medio; ctx.fill();
    if (pantalla) { ctx.save(); ctx.beginPath(); ctx.rect(x + 5, y + 4, w - 10, h - 13); ctx.clip(); pantalla(ctx, x + 5, y + 4, w - 10, h - 13); ctx.restore(); }
    return { x, y, w, h };
  }
  function cable(ctx, x1, y1, x2, y2, c1x, c1y, c2x, c2y) {
    ctx.strokeStyle = COL.tinta; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.bezierCurveTo(c1x, c1y, c2x, c2y, x2, y2); ctx.stroke(); ctx.lineCap = 'butt';
  }
  // mini barras de energía en la pantalla de la interfaz
  const pantallaBarras = (e, ref) => (ctx, x, y, w, h) => {
    const claves = ['Ek', 'Ep', 'Ee', 'Eterm'];
    const cols = [FORMAS.Ek.color, FORMAS.Ep.color, FORMAS.Ee.color, TERM];
    const bw = w / 4 - 2;
    claves.forEach((k, i) => { const v = Math.max(0, e[k] / ref) * (h - 2); ctx.fillStyle = cols[i]; ctx.fillRect(x + 1 + i * (bw + 2), y + h - 1 - v, bw, v); });
  };

  // Resorte en zigzag entre (x1, y) y (x2, y)
  function resorte(ctx, x1, x2, y, alto, vueltas) {
    ctx.strokeStyle = COL.tinta; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(x1, y);
    const n = vueltas * 2, d = (x2 - x1) / (n + 2);
    ctx.lineTo(x1 + d, y);
    for (let i = 0; i < n; i++) ctx.lineTo(x1 + d * (i + 1.5), y + (i % 2 ? alto : -alto));
    ctx.lineTo(x2 - d, y); ctx.lineTo(x2, y); ctx.stroke();
  }

  // Perfil de aluminio entre dos puntos de su superficie (pantalla)
  function tramoPerfil(ctx, x1, y1, x2, y2, grosor) {
    const L = Math.hypot(x2 - x1, y2 - y1), nx = -(y2 - y1) / L, ny = (x2 - x1) / L;   // normal hacia abajo en pantalla
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x2 + nx * grosor, y2 + ny * grosor); ctx.lineTo(x1 + nx * grosor, y1 + ny * grosor); ctx.closePath();
    ctx.fillStyle = MET.claro; ctx.fill();
    ctx.strokeStyle = COL.tinta; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.strokeStyle = MET.brillo; ctx.lineWidth = 2; linea(ctx, x1 + nx * 1.6, y1 + ny * 1.6, x2 + nx * 1.6, y2 + ny * 1.6);
  }
  function pata(ctx, x, yTop, yMesa) {
    ctx.strokeStyle = COL.tinta; ctx.lineWidth = 1.1;
    ctx.fillStyle = MET.medio; ctx.fillRect(x - 2, yTop, 4, yMesa - yTop - 4); ctx.strokeRect(x - 2, yTop, 4, yMesa - yTop - 4);
    ctx.beginPath(); ctx.moveTo(x - 6, yMesa - 4); ctx.lineTo(x + 6, yMesa - 4); ctx.lineTo(x + 8, yMesa); ctx.lineTo(x - 8, yMesa); ctx.closePath();
    ctx.fillStyle = MET.oscuro; ctx.fill(); ctx.stroke();
  }
  // Píldora de valor con su color
  function pildoraValor(ctx, partes, x, y, color, fondo, w) {
    return pildora(ctx, partes, x, y, 13, color, fondo, color, 4, w - 4);
  }

  /* ============== Escena ============== */
  let ultimo = null, pendiente = false;
  // o.oc(k): ¿se oculta la clave k ('cin', 'alt', 'pot'…) mientras no se responda la pregunta?
  const oc = (o, k) => !!(o.oc && o.oc(k));
  /* o = { sol, est, ver: {valores, fuerzas, huellas}, jugando, fin } */
  function dibujarEscena(cv, o) {
    ultimo = o;
    const lienzo = prepararLienzo(cv);
    if (lienzo.w < 20) return;
    const ctx = lienzo.ctx;
    const k = Math.max(0.8, Math.min(1.5, lienzo.h / 250));
    ctx.scale(k, k);
    const w = lienzo.w / k, h = lienzo.h / k;
    const ahora = performance.now();
    const dt = bandera.ultimo === null ? 0 : Math.min(0.05, (ahora - bandera.ultimo) / 1000);
    bandera.ultimo = ahora;
    ctx.lineJoin = 'round';
    let mueve = false;
    if (o.sol.montaje === 'pista') mueve = escenaPista(ctx, w, h, o, ahora, dt);
    else if (o.sol.montaje === 'vertical') mueve = escenaVertical(ctx, w, h, o, ahora, dt);
    else mueve = escenaMotor(ctx, w, h, o, ahora, dt);
    if (o.fin) { const an = medirRico(ctx, [[o.fin, false]], 13, true) + 18; pildora(ctx, [[o.fin, false]], w - 6 - an / 2, 15, 13, COL.ambar, COL.ambarFondo, COL.ambar); }
    // el banderín sigue asentándose después de pausar
    if (mueve && !o.jugando && !pendiente) { pendiente = true; requestAnimationFrame(() => { pendiente = false; if (ultimo && !ultimo.jugando) dibujarEscena(cv, ultimo); }); }
  }

  function escenaPista(ctx, w, h, o, ahora, dt) {
    const sol = o.sol, geo = sol.geo, c = sol.cfg, e = o.est, ancha = w >= 640;
    const segs = geo.segs, ult = segs[segs.length - 1];
    const xFin = ult.x0 + (ult.s1 - ult.s0) * Math.cos(ult.phi), yFinB = (ult.s1 - ult.s0) * Math.sin(ult.phi);
    const yTopA = segs[0].y0;
    const xSpan = xFin, ySpan = Math.max(yTopA, yFinB);
    const yMesa = h - 26, yBase = yMesa - 16;
    const mIzq = c.salida === 'resorte' ? (ancha ? 52 : 34) : (ancha ? 40 : 18), mDer = ancha ? 92 : 24;
    const pxm = Math.min((w - mIzq - mDer) / xSpan, (yBase - 44) / ySpan);
    const x0 = mIzq + ((w - mIzq - mDer) - xSpan * pxm) / 2;
    const X = (x) => x0 + x * pxm, Y = (y) => yBase - y * pxm;
    const P = (s) => { const p = geo.punto(Math.max(0, Math.min(geo.sFin, s))); return [X(p.x), Y(p.y)]; };

    mesaLab(ctx, 0, w, yMesa);
    // Ep = 0: el nivel del tramo horizontal (se ve bajo las rampas)
    ctx.save(); ctx.setLineDash([5, 4]); ctx.strokeStyle = FORMAS.Ep.color; ctx.lineWidth = 1.2;
    linea(ctx, X(0) - (c.salida === 'resorte' ? 0 : 10), Y(0), X(xSpan) + 10, Y(0)); ctx.restore();
    textoRico(ctx, [['E', true], ['p', false, true], [' = 0', false]], X(ult.x0) + 26, Y(0) + 8, 12, FORMAS.Ep.color, 'left', true);

    // patas y soportes
    for (const q of segs) {
      if (q.phi === 0) { pata(ctx, X(q.x0) + 18, Y(0) + 8, yMesa); pata(ctx, X(q.x0 + (q.s1 - q.s0)) - 18, Y(0) + 8, yMesa); }
      else {
        // soporte vertical cerca del extremo alto de la rampa
        const sAlto = q.phi < 0 ? q.s0 + 0.08 : q.s1 - 0.08;
        const [px, py] = P(sAlto);
        pata(ctx, px, py + 8, yMesa);
        ctx.fillStyle = MET.oscuro; ctx.strokeStyle = COL.tinta; ctx.lineWidth = 1; ctx.fillRect(px - 5, py + 6, 10, 5); ctx.strokeRect(px - 5, py + 6, 10, 5);
      }
    }
    // perfil de la pista
    for (const q of segs) { const a = P(q.s0 + 1e-9), b = P(q.s1 - 1e-9); tramoPerfil(ctx, a[0], a[1], b[0], b[1], 8); }
    for (let i = 1; i < segs.length; i++) { const p = P(segs[i].s0); ctx.beginPath(); ctx.arc(p[0], p[1] + 4, 4, 0, 2 * Math.PI); ctx.fillStyle = MET.claro; ctx.fill(); }
    // con rozamiento, la pista se tiñe levemente donde el carrito ya pasó (solo decorativo)
    if (c.mu > 0 && e.t > 0) {
      let sLo = geo.sIni, sHi = geo.sIni;
      for (const p of sol.piezas) { if (p.t0 > e.t) break; const sf = p.t1 <= e.t ? sol.estado(p.t1).s : e.s; sLo = Math.min(sLo, p.s0, sf); sHi = Math.max(sHi, p.s0, sf); }
      ctx.save(); ctx.globalAlpha = 0.28; ctx.strokeStyle = FORMAS.Eroz.color; ctx.lineWidth = 3; ctx.lineCap = 'round';
      ctx.beginPath();
      const pasos = Math.max(2, Math.ceil((sHi - sLo) / 0.02));
      for (let i = 0; i <= pasos; i++) { const [px, py] = P(sLo + (sHi - sLo) * i / pasos); if (i === 0) ctx.moveTo(px, py + 1.5); else ctx.lineTo(px, py + 1.5); }
      ctx.stroke(); ctx.restore();
    }
    // escala grabada cada 10 cm a lo largo de la pista
    ctx.strokeStyle = MET.oscuro; ctx.lineWidth = 1;
    for (let cm = 10; cm < geo.sFin * 100; cm += 10) {
      const s = cm / 100, q = geo.seg(s, 1), [px, py] = P(s), L = cm % 50 === 0 ? 5 : 3;
      const nx = Math.sin(q.phi), ny = Math.cos(q.phi);
      linea(ctx, px + nx * 1, py + ny * 1, px + nx * (1 + L), py + ny * (1 + L));
    }
    // topes de los extremos
    const tope = (s, lado) => {
      const q = geo.seg(s, -lado), [px, py] = P(s), a = q.phi;
      ctx.save(); ctx.translate(px, py); ctx.rotate(-a);
      ctx.fillStyle = MET.medio; ctx.strokeStyle = COL.tinta; ctx.lineWidth = 1.2;
      const x = lado > 0 ? -1 : -5; ctx.fillRect(x, -15, 6, 15); ctx.strokeRect(x, -15, 6, 15);
      ctx.fillStyle = '#3A3F45'; ctx.fillRect(lado > 0 ? x - 3 : x + 6, -12, 3, 9);   // goma
      ctx.restore();
    };
    if (c.salida !== 'resorte') tope(0, -1);
    tope(geo.sFin, 1);

    // cuerpo del carrito
    const sC = e.s;
    const pA = P(sC - 0.05), pB = P(sC + 0.05);
    const ang = Math.atan2(-(pB[1] - pA[1]), pB[0] - pA[0]);
    const cxp = (pA[0] + pB[0]) / 2, cyp = (pA[1] + pB[1]) / 2;

    // lanzador de resorte
    if (c.salida === 'resorte') {
      const xW = X(0);
      ctx.fillStyle = MET.oscuro; ctx.strokeStyle = COL.tinta; ctx.lineWidth = 1.2;
      ctx.fillRect(xW - 10, Y(0) - 34, 10, 42); ctx.strokeRect(xW - 10, Y(0) - 34, 10, 42);
      const xPlaca = X(En.PISTA.L_RES - e.comp);
      const yR = Y(0) - 13;
      resorte(ctx, xW, xPlaca - 2, yR, 5, 7);
      ctx.fillStyle = MET.medio; ctx.fillRect(xPlaca - 3, yR - 9, 4, 18); ctx.strokeRect(xPlaca - 3, yR - 9, 4, 18);
      const alfa = Math.max(0.25, Math.min(1, (cxp - xPlaca - 40) / 40));
      if (ancha) rotuloGuia(ctx, 'lanzador de resorte', xW + 34, Y(0) - 46, xW + 16, yR - 8, 'left', alfa);
    }

    // sensor de movimiento en lo alto de la rampa de subida, mirando hacia abajo de la rampa
    {
      const q = ult, [px, py] = P(geo.sFin - 0.02);
      const a = q.phi;
      const sx = px - Math.cos(a) * 2 + Math.sin(a) * -22, sy = py + Math.sin(a) * 2 - Math.cos(a) * 22;
      sensorMov(ctx, sx, sy, Math.PI - a + 0 * a, o.jugando, ahora);
      if (ancha) {
        const it = interfaz(ctx, w - 56, yMesa, o.jugando, ahora, o.oc && o.oc('alguna') ? null : pantallaBarras(e, sol.E0 || 1));
        cable(ctx, sx + 6, sy - 9, it.x + it.w / 2, it.y, sx + 30, sy - 30, it.x + 20, it.y - 40);
        const alfa = Math.max(0.25, Math.min(1, Math.hypot(cxp - sx, cyp - sy) / 60 - 0.5));
        rotulo(ctx, 'sensor de movimiento', sx - 24, sy - 4, 'right', alfa);
      }
    }

    // huellas cada 0,1 s
    if (o.ver.huellas) {
      for (let t = 0; t <= e.t + 1e-9; t += 0.1) {
        const s = sol.estado(t).s, p = P(s), q = geo.seg(s, 1);
        ctx.beginPath(); ctx.arc(p[0] - Math.sin(q.phi) * 3, p[1] - Math.cos(q.phi) * 3, 3, 0, 2 * Math.PI);
        ctx.fillStyle = CUERPO.franja; ctx.fill(); ctx.lineWidth = 1; ctx.strokeStyle = '#FFF'; ctx.stroke();
      }
    }

    // cota de la altura de salida
    if (c.salida !== 'resorte') {
      const [px, py] = P(geo.sIni);
      ctx.save(); ctx.setLineDash([4, 3]); ctx.strokeStyle = FORMAS.Ep.color; ctx.lineWidth = 1.2;
      const xc = px - 18; linea(ctx, xc, py, xc, Y(0)); linea(ctx, xc - 4, py, px - 4, py); ctx.restore();
      flecha(ctx, xc, (py + Y(0)) / 2, xc, py + 1, FORMAS.Ep.color, 1.4, 6); flecha(ctx, xc, (py + Y(0)) / 2, xc, Y(0) - 1, FORMAS.Ep.color, 1.4, 6);
      pildoraValor(ctx, [['h', true], [' = ' + n2(c.h) + ' m', false]], xc - 34, (py + Y(0)) / 2, FORMAS.Ep.color, FORMAS.Ep.fondo, w);
    }

    const car = carrito(ctx, cxp, cyp, ang, { m: c.m, s: e.s, pxm });
    // banderín sobre el carrito (en su parte trasera)
    const [bx, by] = aPantalla(cxp, cyp, ang, -car.wC / 2 + 5, car.yT);
    const acel = e.v !== 0 ? -9.81 * Math.sin(e.phi) + e.Ff / c.m + e.Fres / c.m : 0;
    const mueve = banderin(ctx, bx, by, acel, o.jugando, dt);

    // fuerzas sobre el carrito
    const [ccx, ccy] = aPantalla(cxp, cyp, ang, 0, (car.yT + car.yB) / 2);
    if (o.ver.fuerzas) {
      const t = [Math.cos(ang), -Math.sin(ang)], n = [-Math.sin(ang), -Math.cos(ang)];   // tangente (a lo largo de +s) y normal (hacia fuera)
      const fz = [{ tipo: 'Fg', F: e.Fg, dir: [0, 1] }, { tipo: 'FN', F: e.FN, dir: n }];
      if (Math.abs(e.Ff) > 1e-6) fz.push({ tipo: 'Ff', F: Math.abs(e.Ff), dir: e.Ff > 0 ? t : [-t[0], -t[1]] });
      if (e.Fres > 1e-6) fz.push({ tipo: 'FH', F: e.Fres, dir: t });
      for (const f of fz) flechaFuerza(ctx, f, ccx, ccy, ang, car.wC / 2 + 2, car.alto / 2, w, h);
    }
    // valores: v y altura del carrito
    if (o.ver.valores) {
      const [vx, vy] = aPantalla(cxp, cyp, ang, 0, car.arriba - 14);
      pildoraValor(ctx, [['v', true], [' = ' + (oc(o, 'cin') ? '?' : n2(e.v) + ' m s⁻¹'), false]], vx, Math.max(14, vy - (o.ver.fuerzas ? e.FN * PX_N * Math.cos(ang) + 20 : 0)), FORMAS.Ek.color, FORMAS.Ek.fondo, w);
      if (e.y > 0.01 && e.t > 0 && !oc(o, 'alt')) {
        const yp = cyp, xa = cxp + car.wC / 2 + 10;
        ctx.save(); ctx.setLineDash([3, 3]); ctx.strokeStyle = FORMAS.Ep.color; ctx.lineWidth = 1; linea(ctx, xa, yp, xa, Y(0)); ctx.restore();
        pildoraValor(ctx, [['y', true], [' = ' + n2(e.y) + ' m', false]], xa + 34, (yp + Y(0)) / 2, FORMAS.Ep.color, FORMAS.Ep.fondo, w);
      }
    }
    return mueve;
  }

  function escenaVertical(ctx, w, h, o, ahora) {
    const sol = o.sol, c = sol.cfg, e = o.est, ancha = w >= 640;
    const yMesa = h - 18, yBoca = yMesa - 46;
    const hRef = c.u * c.u / (2 * En.G);
    const pxm = (yBoca - 40) / (Math.ceil(hRef * 10 + 1) / 10);
    const Y = (y) => yBoca - y * pxm;
    const xL = ancha ? w * 0.42 : w * 0.5;
    mesaLab(ctx, 0, w, yMesa);
    // varilla graduada (a la izquierda del lanzador)
    const xV = xL - 62, yTopV = Y(Math.ceil(hRef * 10 + 1) / 10);
    ctx.fillStyle = MET.claro; ctx.strokeStyle = COL.tinta; ctx.lineWidth = 1.2;
    ctx.fillRect(xV - 3, yTopV - 6, 6, yMesa - yTopV + 2); ctx.strokeRect(xV - 3, yTopV - 6, 6, yMesa - yTopV + 2);
    ctx.fillStyle = MET.oscuro; ctx.fillRect(xV - 14, yMesa - 5, 28, 5); ctx.strokeRect(xV - 14, yMesa - 5, 28, 5);
    const hTop = Math.ceil(hRef * 10 + 1) / 10;
    for (let dm = 0; dm <= Math.round(hTop * 10); dm++) {
      const y = Y(dm / 10), L = dm % 5 === 0 ? 7 : 4;
      ctx.strokeStyle = MET.oscuro; ctx.lineWidth = 1; linea(ctx, xV + 3, y, xV + 3 + L, y);
      if (dm % 5 === 0) { ctx.font = `12px ${LETRA}`; ctx.fillStyle = COL.suave; ctx.textAlign = 'right'; ctx.textBaseline = 'middle'; ctx.fillText(numero(dm / 10, dm % 10 ? 1 : 0), xV - 6, y); }
    }
    textoRico(ctx, [['y', true], [' / m', false]], xV - 6, yTopV - 14, 12, COL.suave, 'right');
    // Ep = 0 a la altura de la boca del lanzador
    ctx.save(); ctx.setLineDash([5, 4]); ctx.strokeStyle = FORMAS.Ep.color; ctx.lineWidth = 1.2; linea(ctx, xV, yBoca, w - 8, yBoca); ctx.restore();
    textoRico(ctx, [['E', true], ['p', false, true], [' = 0', false]], xL + 30, yBoca - 9, 12, FORMAS.Ep.color, 'left', true);
    // lanzador vertical
    ctx.strokeStyle = COL.tinta; ctx.lineWidth = 1.2;
    ctx.fillStyle = MET.oscuro; ctx.fillRect(xL - 22, yMesa - 8, 44, 8); ctx.strokeRect(xL - 22, yMesa - 8, 44, 8);
    rectRedondo(ctx, xL - 11, yBoca, 22, yMesa - 8 - yBoca, 3); ctx.fillStyle = MET.pizarra; ctx.fill(); ctx.stroke();
    ctx.fillStyle = MET.dorado; ctx.fillRect(xL - 7, yMesa - 22, 14, 3);
    ctx.fillStyle = MET.claro; ctx.fillRect(xL - 13, yBoca - 3, 26, 4); ctx.strokeRect(xL - 13, yBoca - 3, 26, 4);
    if (ancha) rotuloGuia(ctx, 'lanzador vertical', xL + 46, yMesa - 30, xL + 12, yMesa - 26, 'left');
    // sensor de movimiento arriba, mirando hacia abajo, con su brazo y cable a la interfaz
    const ySens = Math.max(18, yTopV - 4);
    ctx.fillStyle = MET.medio; ctx.strokeStyle = COL.tinta; ctx.lineWidth = 1.1;
    ctx.fillRect(xV, ySens - 16, xL - xV, 4); ctx.strokeRect(xV, ySens - 16, xL - xV, 4);
    sensorMov(ctx, xL, ySens + 4, Math.PI / 2, o.jugando, ahora);
    if (ancha) {
      const it = interfaz(ctx, xV - 90, yMesa, o.jugando, ahora, o.oc && o.oc('alguna') ? null : pantallaBarras(e, sol.E0));
      cable(ctx, xL - 14, ySens - 6, it.x + it.w / 2, it.y, xV - 30, ySens - 2, it.x + it.w / 2, it.y - 60);
      rotulo(ctx, 'sensor de movimiento', xL + 18, ySens - 4, 'left', Math.max(0.25, Math.min(1, (Y(e.y) - ySens - 20) / 40)));
    }
    // huellas: subida a la izquierda, bajada a la derecha
    if (o.ver.huellas) {
      for (let t = 0; t <= e.t + 1e-9; t += 0.1) {
        const s = sol.estado(t), dx = s.v >= 0 ? -16 : 16;
        ctx.beginPath(); ctx.arc(xL + dx, Y(s.y), 3, 0, 2 * Math.PI); ctx.fillStyle = s.v >= 0 ? CUERPO.franja : '#9C6500'; ctx.fill();
        ctx.lineWidth = 1; ctx.strokeStyle = '#FFF'; ctx.stroke();
      }
    }
    // pelota
    const R = 8, yb = Y(e.y) - R;
    if (c.aire && o.jugando && !QUIETO && Math.abs(e.v) > 0.8) {
      ctx.strokeStyle = 'rgba(90,107,125,0.45)'; ctx.lineWidth = 1;
      const L = Math.min(22, Math.abs(e.v) * 4), sgn = e.v > 0 ? 1 : -1;
      for (const dx of [-5, 0, 5]) linea(ctx, xL + dx, yb + sgn * (R + 3), xL + dx, yb + sgn * (R + 3 + L));
    }
    ctx.beginPath(); ctx.arc(xL, yb, R, 0, 2 * Math.PI); ctx.fillStyle = CUERPO.relleno; ctx.fill();
    ctx.save(); ctx.clip(); ctx.strokeStyle = CUERPO.franja; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(xL - 10, yb, 10, -0.9, 0.9); ctx.stroke(); ctx.restore();
    ctx.lineWidth = 1.4; ctx.strokeStyle = COL.tinta; ctx.beginPath(); ctx.arc(xL, yb, R, 0, 2 * Math.PI); ctx.stroke();
    // fuerzas
    if (o.ver.fuerzas) {
      // pelotas livianas: la escala de las flechas es mayor que en los carritos (12 px por newton)
      flechaFuerza(ctx, { tipo: 'Fg', F: e.Fg, dir: [0, 1] }, xL, yb, 0, R, R, w, h, 12);
      if (Math.abs(e.Fd) > 1e-6) flechaFuerza(ctx, { tipo: 'Fd', F: Math.abs(e.Fd), dir: [0, e.Fd > 0 ? -1 : 1] }, xL - (e.Fd > 0 ? 0 : 0), yb, 0, R, R, w, h, 12);
    }
    if (o.ver.valores) {
      pildoraValor(ctx, [['v', true], [' = ' + (oc(o, 'cin') ? '?' : n2(e.v) + ' m s⁻¹'), false]], xL + 70, yb, FORMAS.Ek.color, FORMAS.Ek.fondo, w);
      if (e.y > 0.02 && !oc(o, 'alt')) pildoraValor(ctx, [['y', true], [' = ' + n2(e.y) + ' m', false]], xL - 30 - (ancha ? 70 : 40), yb, FORMAS.Ep.color, FORMAS.Ep.fondo, w);
    }
    return false;
  }

  function escenaMotor(ctx, w, h, o, ahora, dt) {
    const sol = o.sol, c = sol.cfg, e = o.est, ancha = w >= 640, th = c.th * En.RAD, L = En.MOTOR.L;
    const yMesa = h - 26, yBase = yMesa - 14;
    const xSpan = L * Math.cos(th) + 0.25, ySpan = L * Math.sin(th) + 0.2;
    const mIzq = ancha ? 30 : 14, mDer = ancha ? 100 : 20;
    const pxm = Math.min((w - mIzq - mDer) / xSpan, (yBase - 40) / ySpan);
    const x0 = mIzq + ((w - mIzq - mDer) - xSpan * pxm) / 2 + 0.04 * pxm;
    const P = (s) => [x0 + s * Math.cos(th) * pxm, yBase - s * Math.sin(th) * pxm];
    mesaLab(ctx, 0, w, yMesa);
    // rampa: pie apoyado, soporte en lo alto
    const [xa, ya] = P(0), [xb, yb] = P(L);
    pata(ctx, xa + 10, ya + 6, yMesa);
    pata(ctx, xb - 14, yb + 8, yMesa);
    tramoPerfil(ctx, xa, ya, xb, yb, 8);
    ctx.strokeStyle = MET.oscuro; ctx.lineWidth = 1;
    for (let cm = 10; cm < L * 100; cm += 10) {
      const [px, py] = P(cm / 100), Lt = cm % 50 === 0 ? 5 : 3;
      linea(ctx, px + Math.sin(th), py + Math.cos(th), px + Math.sin(th) * (1 + Lt), py + Math.cos(th) * (1 + Lt));
    }
    // Ep = 0 en el punto de salida
    const [xs0, ys0] = P(En.MOTOR.s0);
    ctx.save(); ctx.setLineDash([5, 4]); ctx.strokeStyle = FORMAS.Ep.color; ctx.lineWidth = 1.2; linea(ctx, xs0, ys0, xb + 20, ys0); ctx.restore();
    textoRico(ctx, [['E', true], ['p', false, true], [' = 0', false]], xb + 4, ys0 - 9, 12, FORMAS.Ep.color, 'left', true);
    // marcas de salida y llegada
    for (const [s, txt] of [[En.MOTOR.s0, 'salida'], [En.MOTOR.s1, 'llegada']]) {
      const [px, py] = P(s);
      ctx.strokeStyle = '#C00000'; ctx.lineWidth = 2; linea(ctx, px, py, px + Math.sin(th) * 9, py + Math.cos(th) * 9);
      rotulo(ctx, txt, px + Math.sin(th) * 20, py + Math.cos(th) * 20);
    }
    // polea en lo alto: la cuerda va paralela a la rampa, a la altura del gancho del carrito (18 px)
    const Rp = 8, HG = 18, nrm = [-Math.sin(th), -Math.cos(th)];
    const [xe, ye] = P(L - 0.01);
    const tx = xe + nrm[0] * HG, ty = ye + nrm[1] * HG;          // punto donde la cuerda toca la polea
    const xp = tx + nrm[0] * Rp, yp = ty + nrm[1] * Rp;           // centro de la polea
    ctx.strokeStyle = MET.oscuro; ctx.lineWidth = 4; linea(ctx, xb - 3, yb + 2, xp, yp);
    const giro = (e.s - En.MOTOR.s0) * pxm / Rp;
    ctx.lineWidth = 1.2; ctx.strokeStyle = COL.tinta;
    ctx.beginPath(); ctx.arc(xp, yp, Rp, 0, 2 * Math.PI); ctx.fillStyle = MET.claro; ctx.fill(); ctx.stroke();
    ctx.strokeStyle = MET.oscuro; ctx.lineWidth = 1.4;
    for (let i = 0; i < 3; i++) { const a = -giro + i * 2 * Math.PI / 3; linea(ctx, xp, yp, xp + Math.cos(a) * (Rp - 2), yp + Math.sin(a) * (Rp - 2)); }
    ctx.beginPath(); ctx.arc(xp, yp, 2.5, 0, 2 * Math.PI); ctx.fillStyle = MET.pizarra; ctx.fill();
    // motor junto a la polea (una correa los une); se calienta un poco según su energía térmica
    const mx = xp + 8, my = yp - 30;
    ctx.strokeStyle = COL.tinta; ctx.lineWidth = 1.2;
    ctx.fillStyle = MET.oscuro; ctx.fillRect(mx + 8, my + 22, 6, yp - my - 18); ctx.strokeRect(mx + 8, my + 22, 6, yp - my - 18);
    rectRedondo(ctx, mx, my, 34, 22, 4); ctx.fillStyle = MET.pizarra; ctx.fill(); ctx.stroke();
    const eF = sol.estado(sol.tFin).Emotor || 1, calor = Math.max(0, Math.min(1, e.Emotor / eF));
    if (calor > 0) { ctx.save(); ctx.globalAlpha = 0.45 * calor; rectRedondo(ctx, mx, my, 34, 22, 4); ctx.fillStyle = '#D0532A'; ctx.fill(); ctx.restore(); }
    for (let i = 0; i < 4; i++) { ctx.fillStyle = MET.oscuro; ctx.fillRect(mx + 5 + i * 7, my + 4, 3, 14); }
    ctx.fillStyle = MET.dorado; ctx.fillRect(mx + 34, my + 7, 4, 8); ctx.strokeStyle = COL.tinta; ctx.strokeRect(mx + 34, my + 7, 4, 8);
    ctx.strokeStyle = COL.tinta; ctx.lineWidth = 1; linea(ctx, mx + 6, my + 20, xp, yp);
    // carrito y cuerda
    const [pAx, pAy] = P(e.s - 0.05), [pBx, pBy] = P(e.s + 0.05);
    const cxp = (pAx + pBx) / 2, cyp = (pAy + pBy) / 2;
    const wC0 = Math.max(26, En.L_CARRO * pxm);
    const [gx, gy] = aPantalla(cxp, cyp, th, wC0 / 2 + 3, -HG);
    ctx.strokeStyle = '#7A5A2E'; ctx.lineWidth = 1.6; linea(ctx, gx, gy, tx, ty);
    // interfaz con la potencia eléctrica
    if (ancha) {
      const it = interfaz(ctx, w - 62, yMesa, o.jugando, ahora, (cx, x, y, ww, hh) => {
        cx.font = `700 10px ${LETRA}`; cx.fillStyle = '#9C6500'; cx.textAlign = 'center'; cx.textBaseline = 'middle';
        cx.fillText(oc(o, 'pot') ? '? W' : numero(e.Pe, 2) + ' W', x + ww / 2, y + hh / 2 + 0.5);
      });
      cable(ctx, mx + 30, my + 4, it.x + it.w / 2, it.y, mx + 70, my - 20, it.x + 30, it.y - 60);
      rotulo(ctx, 'medidor de potencia', it.x - 6, it.y + it.h / 2, 'right');
      rotulo(ctx, 'motor', mx + 17, my - 9);
    }
    const car = carrito(ctx, cxp, cyp, th, { m: c.m, s: e.s, pxm });
    const [bx, by] = aPantalla(cxp, cyp, th, -car.wC / 2 + 5, car.yT);
    const mueve = banderin(ctx, bx, by, e.a || 0, o.jugando, dt);
    const [ccx, ccy] = aPantalla(cxp, cyp, th, 0, (car.yT + car.yB) / 2);
    if (o.ver.fuerzas) {
      const t = [Math.cos(th), -Math.sin(th)], n = [-Math.sin(th), -Math.cos(th)];
      const fz = [{ tipo: 'Fg', F: e.Fg, dir: [0, 1] }, { tipo: 'FN', F: e.FN, dir: n }, { tipo: 'FT', F: e.FT, dir: t }];
      if (Math.abs(e.Ff) > 1e-6) fz.push({ tipo: 'Ff', F: Math.abs(e.Ff), dir: e.Ff > 0 ? t : [-t[0], -t[1]] });
      for (const f of fz) flechaFuerza(ctx, f, ccx, ccy, th, car.wC / 2 + 2, car.alto / 2, w, h);
    }
    if (o.ver.valores) {
      const [vx, vy] = aPantalla(cxp, cyp, th, 0, car.arriba - 14);
      pildoraValor(ctx, [['v', true], [' = ' + (oc(o, 'cin') ? '?' : n2(e.v) + ' m s⁻¹'), false]], vx - 30, Math.max(14, vy - (o.ver.fuerzas ? e.FN * PX_N * Math.cos(th) + 20 : 0)), FORMAS.Ek.color, FORMAS.Ek.fondo, w);
    }
    return mueve;
  }

  /* ============== Barras de energía ============== */
  /* o = { est, ref (energía de la escala), formas: ['Ek','Ep',...], termicas: [...], electrica (bool), oculta(k) → bool
     con k = 'Ek' | 'Ep' | 'Ee' | 'term' | 'total' | 'Eelec' } */
  function dibujarBarras(cv, o) {
    const { ctx, w, h } = prepararLienzo(cv);
    if (w < 40) return;
    const e = o.est;
    const grupos = o.formas.map(k => ({ k, partes: [FORMAS[k].simb ? FORMAS[k].simb : [[FORMAS[k].corto, false]]], val: e[k], pilas: [[k, e[k]]] }));
    grupos.push({ k: 'term', partes: [[['térmica', false]]], val: e.Eterm, pilas: o.termicas.map(t => [t, e[t]]) });
    const totalPilas = o.formas.map(k => [k, e[k]]).concat(o.termicas.map(t => [t, e[t]]));
    grupos.push({ k: 'total', partes: [[['total', false]]], val: e.total, pilas: totalPilas, total: true });
    if (o.electrica) grupos.push({ k: 'Eelec', partes: [[['eléctrica', false]], [['recibida', false]]], val: e.Eelec, pilas: [['Eelec', e.Eelec]] });
    const M = { izq: 8, der: 8, arr: 30, aba: 40 };
    const n = grupos.length, ancho = (w - M.izq - M.der) / n, bw = Math.min(40, ancho * 0.6);
    const y0 = h - M.aba, alto = y0 - M.arr;
    const ref = Math.max(o.ref, 1e-9), esc = alto / ref;
    // título
    textoRico(ctx, [['Energía / J', false]], M.izq, 12, 13, COL.azulOsc, 'left', true);
    // línea de la energía de entrada (total que se conserva)
    ctx.strokeStyle = COL.rejMayor; ctx.lineWidth = 1; linea(ctx, M.izq, y0, w - M.der, y0);
    grupos.forEach((g, i) => {
      const cx = M.izq + ancho * (i + 0.5);
      let y = y0;
      for (const [k, v] of g.pilas) {
        const hh = Math.max(0, v) * esc;
        if (hh <= 0) continue;
        ctx.fillStyle = FORMAS[k].color; ctx.fillRect(cx - bw / 2, y - hh, bw, hh);
        if (g.total) { ctx.strokeStyle = '#FFF'; ctx.lineWidth = 1; linea(ctx, cx - bw / 2, y - hh, cx + bw / 2, y - hh); }
        y -= hh;
      }
      ctx.strokeStyle = COL.tinta; ctx.lineWidth = g.total ? 2 : 1.2;
      ctx.strokeRect(cx - bw / 2, y, bw, y0 - y);
      // valor
      const txt = o.oculta && o.oculta(g.k) ? '?' : nJ(g.val);
      ctx.font = `700 12px ${LETRA}`; ctx.fillStyle = g.total ? COL.tinta : (FORMAS[g.k] ? (FORMAS[g.k].texto || FORMAS[g.k].color) : TERM);
      ctx.textAlign = 'center'; ctx.textBaseline = 'bottom'; ctx.fillText(txt, cx, Math.max(M.arr - 2, y - 3));
      // nombre
      let yy = y0 + 12;
      for (const p of g.partes) { textoRico(ctx, p, cx, yy, 12, g.total ? COL.tinta : (FORMAS[g.k] ? (FORMAS[g.k].texto || FORMAS[g.k].color) : TERM), 'center', true); yy += 14; }
    });
    // referencia: energía de entrada al empezar (línea discontinua sobre las barras)
    if (o.lineaRef !== undefined) {
      const yr = y0 - o.lineaRef * esc;
      ctx.save(); ctx.setLineDash([5, 4]); ctx.strokeStyle = COL.tinta; ctx.lineWidth = 1; linea(ctx, M.izq, yr, w - M.der, yr); ctx.restore();
    }
  }

  /* ============== Sankey en vivo ============== */
  /* o = { entrada: {k, val, nombre}, salidas: [{k, val, disipada (abajo)}], ref, titulo, oculta(k) → bool, rendimiento,
           unidad ('J' por defecto), geom (lista donde se guardan los rectángulos de cada banda, para arrastrarlas) }
     Una banda puede traer «info» propia ({ nombre, lineas, color, texto }) en lugar de una clave de FORMAS. */
  function dibujarSankey(cv, o) {
    const { ctx, w, h } = prepararLienzo(cv);
    const inf = (x) => x.info || FORMAS[x.k];
    const U = o.unidad || 'J';
    if (w < 60) return;
    textoRico(ctx, [[o.titulo || 'Diagrama de Sankey', false]], 8, 12, 13, COL.azulOsc, 'left', true);
    const derechas = o.salidas.filter(s => !s.disipada && s.val > 1e-9);
    const abajo = o.salidas.filter(s => s.disipada && s.val > 1e-9);
    ctx.font = `700 12px ${LETRA}`;
    const lineasDer = (x) => (inf(x).lineas || [inf(x).corto || inf(x).nombre]);
    const etiqDer = Math.max(84, ...derechas.map(x => Math.max(...lineasDer(x).map(t => ctx.measureText(t).width)) + 12));
    const x0 = 10, xR = w - etiqDer;
    const yTop = 34;
    const altoMax = Math.max(30, (h - yTop - 64) * 0.62);
    const esc = altoMax / Math.max(o.ref, 1e-9);
    const Wd = o.entrada.val * esc;
    if (o.entrada.val <= 1e-9) {
      ctx.font = `14px ${LETRA}`; ctx.fillStyle = COL.suave; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(o.vacio || 'Todavía no entra energía.', w / 2, h / 2); return;
    }
    // reparto vertical en el punto de división
    const nAb = abajo.length;
    const anchoAb = abajo.reduce((s, a) => s + a.val * esc, 0);
    const gap = 6, rMin = 8;
    // espacio horizontal que necesitan las bandas que bajan
    let xS = x0 + Math.max(36, Math.min(80, (xR - x0) * 0.28));
    const ocK = (k) => !!(o.oculta && o.oculta(TERMICAS.includes(k) ? 'term' : k));
    const valTxt = (v, k) => ocK(k) ? '?' : nJ(v) + ' ' + U;
    if (o.geom) { o.geom.length = 0; o.geom.esc = esc; }
    // entrada
    const colEnt = inf(o.entrada).color;
    ctx.fillStyle = colEnt; ctx.fillRect(x0, yTop, xS - x0, Wd);
    // bandas hacia la derecha (útiles o que siguen en el sistema); los rótulos se separan si las bandas son finas
    let y = yTop, yEt = -Infinity;
    for (const s of derechas) {
      const ww = s.val * esc, col = inf(s).color;
      const punta = Math.min(12, Math.max(6, ww * 0.6));
      ctx.fillStyle = col;
      ctx.fillRect(xS, y, xR - punta - xS, ww);
      if (o.geom) o.geom.push({ s, dir: 'der', x0: xS, y0: y - 4, x1: xR, y1: y + ww + 4 });
      ctx.beginPath(); ctx.moveTo(xR - punta, y - 3); ctx.lineTo(xR, y + ww / 2); ctx.lineTo(xR - punta, y + ww + 3); ctx.closePath(); ctx.fill();
      const lin = lineasDer(s).concat([valTxt(s.val, s.k)]);
      const ym = Math.max(y + ww / 2, yEt + 14 * lin.length);
      yEt = ym;
      if (ym - (y + ww / 2) > 3) { ctx.strokeStyle = col; ctx.lineWidth = 1; linea(ctx, xR + 2, y + ww / 2, xR + 2, ym - 6); }
      ctx.font = `700 12px ${LETRA}`; ctx.fillStyle = inf(s).texto || col; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      lin.forEach((t, i) => ctx.fillText(t, xR + 5, ym + 14 * (i - (lin.length - 1) / 2)));
      y += ww;
    }
    // bandas que bajan (energía disipada): la de más abajo gira primero; sus rótulos no se pisan
    const anchoEt = (s) => { ctx.font = `700 11.5px ${LETRA}`; return Math.max(...(inf(s).lineas || [inf(s).nombre]).concat([valTxt(s.val, s.k)]).map(t => ctx.measureText(t).width)); };
    let xc = xS + 4, yAb = yTop + Wd, centroAnt = null, anchoAnt = 0;
    const yFin = h - 44;
    const etiquetas = [];
    for (let i = nAb - 1; i >= 0; i--) {
      const s = abajo[i], ww = s.val * esc, col = inf(s).color, an = anchoEt(s);
      const a = yAb - ww;
      const r = rMin, R = ww + r;
      if (centroAnt !== null) xc = Math.max(xc, centroAnt + (anchoAnt + an) / 2 + 8 - (r + R) / 2);
      ctx.fillStyle = col;
      ctx.fillRect(xS - 0.5, a, xc - xS + 1, ww);
      ctx.beginPath();
      ctx.moveTo(xc, a); ctx.arc(xc, a + R, R, -Math.PI / 2, 0); ctx.lineTo(xc + R, yFin - 10);
      ctx.lineTo(xc + r, yFin - 10); ctx.arc(xc, a + R, r, 0, -Math.PI / 2, true); ctx.closePath(); ctx.fill();
      const punta = Math.min(10, Math.max(6, ww * 0.6));
      ctx.beginPath(); ctx.moveTo(xc + r - 3, yFin - 10); ctx.lineTo(xc + R + 3, yFin - 10); ctx.lineTo(xc + (r + R) / 2, yFin - 10 + punta); ctx.closePath(); ctx.fill();
      centroAnt = xc + (r + R) / 2; anchoAnt = an;
      if (o.geom) o.geom.push({ s, dir: 'abajo', x0: xc + r - 4, y0: a, x1: xc + R + 4, y1: yFin });
      etiquetas.push({ x: centroAnt, s });
      yAb = a;
      xc = xc + R - r + gap;
    }
    for (const et of etiquetas) {
      const lin = (inf(et.s).lineas || [inf(et.s).nombre]).concat([valTxt(et.s.val, et.s.k)]);
      ctx.font = `700 11.5px ${LETRA}`; ctx.fillStyle = inf(et.s).texto || inf(et.s).color; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      const x = Math.max(30, Math.min(w - 30, et.x));
      lin.forEach((t, i) => ctx.fillText(t, x, yFin + 2 + 13 * i));
    }
    // entrada: rótulo sobre la banda
    const ne = o.entrada.nombre + ': ' + valTxt(o.entrada.val, o.entrada.k);
    ctx.font = `700 12px ${LETRA}`; ctx.textAlign = 'left'; ctx.textBaseline = 'bottom'; ctx.fillStyle = inf(o.entrada).texto || colEnt;
    ctx.fillText(ne, x0, yTop - 3);
    if (o.rendimiento !== undefined && o.rendimiento !== null) {
      ctx.font = `700 12px ${LETRA}`; ctx.fillStyle = COL.azulOsc; ctx.textAlign = 'right'; ctx.textBaseline = 'top';
      ctx.fillText(o.oculta && o.oculta('rend') ? 'rendimiento = ?' : 'rendimiento = ' + numero(o.rendimiento * 100, 0) + ' %', w - 6, 4);
    }
  }

  window.EnergiaEscena = { FORMAS, TERMICAS, FZ, MET, CUERPO, dibujarEscena, dibujarBarras, dibujarSankey, carrito, nJ };
})();
