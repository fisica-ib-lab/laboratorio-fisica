/* Simulación A.3 · Trabajo, energía y potencia — Construir (pantalla). Datos y corrección en construir-datos.js. */

(function () {
  'use strict';
  const { numero } = window.Cinematica;
  const En = window.Energia, Gr = window.Graficas, Es = window.EnergiaEscena, D = window.ConstruirEnergia;
  const { COL, LETRA, prepararLienzo, textoRico, rectRedondo } = Gr;
  const $ = (id) => document.getElementById(id);
  const v_ = (x) => `<span class="var">${x}</span>`;
  const n3 = D.n3;
  const linea = (ctx, x1, y1, x2, y2) => { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); };
  const redondear = (x, p) => Number((Math.round(x / p) * p).toPrecision(10));
  const dec = (p) => Math.max(0, Math.ceil(-Math.log10(p) - 1e-9));
  const leer = (txt) => String(txt).trim() === '' ? NaN : Number(String(txt).replace(/\s/g, '').replace(',', '.').replace('−', '-').replace('–', '-'));

  const est = { reto: 1, item: { 1: 0, 2: 0, 3: 0 }, trabajo: {}, resp: {}, arrastre: null, geo: null };
  const clave = () => `${est.reto}-${est.item[est.reto]}`;
  const itemActual = () => D.RETOS[est.reto - 1].items[est.item[est.reto]];
  const resp = () => (est.resp[clave()] = est.resp[clave()] || { intentos: 0 });
  const solucionVista = () => { const r = est.resp[clave()]; return !!(r && r.vista); };

  function trabajoInicial() {
    const it = itemActual();
    if (est.reto === 1) return { salidas: [], rend: NaN };
    if (est.reto === 2) { const v = {}; for (const k of it.formas) v[k] = 0; return { v }; }
    return { F: Array(D.nPuntos3(it)).fill(0), W: NaN };
  }
  const T = () => (est.trabajo[clave()] = est.trabajo[clave()] || trabajoInicial());

  /* ---------- Dibujo ---------- */
  function dibujar() {
    const cv = $('cLienzo');
    if (!cv || cv.offsetParent === null) return;
    est.geo = null;
    if (est.reto === 1) dibujar1(cv);
    else if (est.reto === 2) dibujar2(cv);
    else dibujar3(cv);
  }

  // Reto 1: el Sankey del alumno a escala (o la solución, si la pidió)
  function dibujar1(cv) {
    const it = itemActual(), t = T(), sol = solucionVista();
    const sal = (sol ? it.salidas.map(s => ({ id: s.id, val: s.val, util: s.util })) : t.salidas)
      .map(s => ({ k: s.id, info: D.ETQ[s.id], val: s.val || 0, disipada: !s.util, ref: s }));
    const geom = [];
    Es.dibujarSankey(cv, { entrada: { k: it.entrada.id, info: D.ETQ[it.entrada.id], val: it.entrada.val, nombre: 'entrada · ' + D.ETQ[it.entrada.id].nombre },
      salidas: sal, ref: it.entrada.val * 1.15, unidad: it.unidad, geom, titulo: sol ? 'Solución' : 'Tu diagrama de Sankey (a escala)' });
    est.geo = { geom };
    const ctx = cv.getContext('2d'), r = cv.getBoundingClientRect();
    const suma = sal.reduce((a, s) => a + s.val, 0);
    ctx.font = `13px ${LETRA}`; ctx.textAlign = 'right'; ctx.textBaseline = 'top';
    const ok = Math.abs(suma - it.entrada.val) <= 0.005 * it.entrada.val;
    ctx.fillStyle = sal.length ? (ok ? '#1E7B4F' : '#9C6500') : COL.suave;
    ctx.fillText(sal.length ? `suma de salidas: ${n3(suma)} ${it.unidad}` : 'Elige las salidas en el banco.', r.width - 8, 4);
  }

  // Reto 2: barras de antes (fijas) y de después (las del alumno)
  function dibujar2(cv) {
    const it = itemActual(), t = T(), sol = solucionVista();
    const { ctx, w, h } = prepararLienzo(cv);
    if (w < 60) return;
    const val = sol ? it.despues : t.v;
    const M = { izq: 44, der: 12, arr: 44, aba: 46 };
    const ref = it.ref, yTop = M.arr, y0 = h - M.aba, alto = y0 - yTop, esc = alto / (ref * 1.15);
    const n = it.formas.length + 1, gap = 26;
    const anchoGrupo = (w - M.izq - M.der - gap) / 2, ancho = anchoGrupo / n, bw = Math.min(44, ancho * 0.62);
    // eje y rejilla
    ctx.strokeStyle = COL.rejMenor || '#E3E8EE'; ctx.lineWidth = 1;
    const paso = [0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5].find(p => ref * 1.15 / p <= 8) || 10;
    ctx.font = `12px ${LETRA}`; ctx.fillStyle = COL.suave; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    for (let e = 0; e <= ref * 1.15 + 1e-9; e += paso) { const y = y0 - e * esc; linea(ctx, M.izq, y, w - M.der, y); ctx.fillText(numero(e, dec(paso)), M.izq - 5, y); }
    textoRico(ctx, [['E', true], [' / J', false]], M.izq - 4, yTop - 16, 13, COL.azulOsc, 'right', true);
    ctx.strokeStyle = COL.tinta; ctx.lineWidth = 1.2; linea(ctx, M.izq, y0, w - M.der, y0);
    // línea de la energía total
    ctx.save(); ctx.setLineDash([5, 4]); ctx.strokeStyle = COL.tinta; linea(ctx, M.izq, y0 - ref * esc, w - M.der, y0 - ref * esc); ctx.restore();
    const grupo = (x0, valores, tit, editable) => {
      ctx.font = `700 13px ${LETRA}`; ctx.fillStyle = COL.azulOsc; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
      ctx.fillText(tit, x0 + anchoGrupo / 2, yTop - 18);
      const zonas = [];
      it.formas.forEach((k, i) => {
        const cx = x0 + ancho * (i + 0.5), vv = Math.max(0, valores[k] || 0), hh = vv * esc;
        const col = (Es.FORMAS[k] || {}).color || '#A8461F';
        ctx.fillStyle = col; ctx.fillRect(cx - bw / 2, y0 - hh, bw, hh);
        ctx.strokeStyle = COL.tinta; ctx.lineWidth = 1.2; ctx.strokeRect(cx - bw / 2, y0 - hh, bw, hh);
        if (editable && !sol) {   // asa para arrastrar
          ctx.fillStyle = '#FFF'; ctx.strokeStyle = col; ctx.lineWidth = 2;
          rectRedondo(ctx, cx - bw / 2 - 3, y0 - hh - 5, bw + 6, 10, 4); ctx.fill(); ctx.stroke();
          zonas.push({ k, cx, x0: cx - bw / 2 - 8, x1: cx + bw / 2 + 8 });
        }
        ctx.font = `700 12px ${LETRA}`; ctx.fillStyle = (Es.FORMAS[k] || {}).texto || col; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
        ctx.fillText(n3(vv), cx, y0 - hh - 7);
        const nom = { Ek: [['E', true], ['k', false, true]], Ep: [['E', true], ['p', false, true]], Ee: [['E', true], ['H', false, true]] }[k];
        if (nom) textoRico(ctx, nom, cx, y0 + 13, 12, col, 'center', true);
        else { ctx.font = `700 11px ${LETRA}`; ctx.textBaseline = 'top'; ctx.fillText('térmica', cx, y0 + 5); ctx.fillText({ Eroz: 'rozam.', Eaire: 'aire', Emotor: 'motor' }[k], cx, y0 + 18); }
      });
      // total apilado
      const cx = x0 + ancho * (n - 0.5); let y = y0, suma = 0;
      for (const k of it.formas) { const hh = Math.max(0, valores[k] || 0) * esc; ctx.fillStyle = (Es.FORMAS[k] || {}).color; ctx.fillRect(cx - bw / 2, y - hh, bw, hh); y -= hh; suma += Math.max(0, valores[k] || 0); }
      ctx.strokeStyle = COL.tinta; ctx.lineWidth = 2; ctx.strokeRect(cx - bw / 2, y, bw, y0 - y);
      ctx.font = `700 12px ${LETRA}`; ctx.fillStyle = COL.tinta; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom'; ctx.fillText(n3(suma), cx, y - 3);
      ctx.textBaseline = 'top'; ctx.fillText('total', cx, y0 + 6);
      return zonas;
    };
    const antesTit = it.electrica !== null ? 'Al salir (el motor aún no recibe energía)' : 'Al salir';
    grupo(M.izq, it.antes, antesTit, false);
    ctx.strokeStyle = COL.rejMayor || '#C9D3DF'; ctx.lineWidth = 1; linea(ctx, M.izq + anchoGrupo + gap / 2, yTop - 30, M.izq + anchoGrupo + gap / 2, y0 + 30);
    const zonas = grupo(M.izq + anchoGrupo + gap, val, sol ? 'Solución' : 'Tu predicción (arrastra las barras)', true);
    if (it.electrica !== null) {
      ctx.font = `700 12px ${LETRA}`; ctx.fillStyle = '#9C6500'; ctx.textAlign = 'right'; ctx.textBaseline = 'bottom';
      ctx.fillText(`energía eléctrica recibida: ${n3(it.electrica)} J`, w - M.der, y0 - ref * esc - 3);
    }
    est.geo = { zonas, y0, esc };
  }

  // Reto 3: gráfica F–s del alumno con puntos (o escalones) arrastrables y su área
  function dibujar3(cv) {
    const it = itemActual(), t = T(), sol = solucionVista(), F = sol ? it.Fc : t.F;
    const sMin = it.sMin !== undefined ? it.sMin : 0;
    const neg = !!it.negativo;
    const may = [0.05, 0.1, 0.2, 0.25, 0.5, 1, 2, 5, 10].find(p => it.Fmax / p <= 5);
    const eje = neg ? { min: -it.Fmax, max: it.Fmax * 0.3, mayor: may, menor: may / 2 } : { min: 0, max: it.Fmax, mayor: may, menor: may / 2 };
    const pts = it.forma === 'lineal' ? it.nodos.map((s, i) => [s, F[i]]) : it.tramos.flatMap(([a, b], i) => [[a, F[i]], [b, F[i]]]);
    const G = Gr.dibujarGrafica(cv, {
      eje, hMax: it.sMax, hMin: sMin, pasoH: { mayor: it.pasoS, menor: it.pasoS / 2 }, fmtH: (x) => numero(x, it.pasoS < 0.1 ? 2 : it.pasoS < 1 ? 1 : 0),
      rotulo: [['F', true], [' / N', false]], rotuloH: [['s', true], [' / m', false]], color: COL.azulOsc, curvas: []
    });
    if (!G) return;
    const ctx = cv.getContext('2d');
    // área
    ctx.save(); ctx.globalAlpha = 0.2; ctx.fillStyle = sol ? '#8A97A6' : '#2E74B5';
    ctx.beginPath(); ctx.moveTo(G.X(pts[0][0]), G.Y(0));
    for (const p of pts) ctx.lineTo(G.X(p[0]), G.Y(p[1]));
    ctx.lineTo(G.X(pts[pts.length - 1][0]), G.Y(0)); ctx.closePath(); ctx.fill(); ctx.restore();
    // gráfica
    ctx.strokeStyle = sol ? '#5A6B7D' : '#2E74B5'; ctx.lineWidth = 3; ctx.beginPath();
    pts.forEach((p, i) => i ? ctx.lineTo(G.X(p[0]), G.Y(p[1])) : ctx.moveTo(G.X(p[0]), G.Y(p[1]))); ctx.stroke();
    if (it.forma === 'escalones') {   // líneas verticales entre escalones (punteadas)
      ctx.save(); ctx.setLineDash([3, 3]); ctx.lineWidth = 1.2;
      for (let i = 1; i < it.tramos.length; i++) linea(ctx, G.X(it.tramos[i][0]), G.Y(F[i - 1]), G.X(it.tramos[i][0]), G.Y(F[i]));
      ctx.restore();
    }
    const asas = [];
    if (!sol) {
      const asa = (x, y, i) => { ctx.beginPath(); ctx.arc(x, y, 7, 0, 2 * Math.PI); ctx.fillStyle = '#FFF'; ctx.fill(); ctx.strokeStyle = '#2E74B5'; ctx.lineWidth = 2.5; ctx.stroke(); asas.push({ i, x, y }); };
      if (it.forma === 'lineal') it.nodos.forEach((s, i) => asa(G.X(s), G.Y(F[i]), i));
      else it.tramos.forEach(([a, b], i) => asa(G.X((a + b) / 2), G.Y(F[i]), i));
    }
    const A = D.area3(it, F);
    textoRico(ctx, [['área de tu gráfica = ' + n3(A) + ' J', false]], (G.x0 + G.x1) / 2, G.y0 + 12, 13, sol ? '#5A6B7D' : '#2E74B5', 'center', true);
    est.geo = { G, asas, eje };
  }

  /* ---------- Escena pequeña del reto 2 (sin valores) ---------- */
  let solEscena = null, claveEscena = null;
  function escena2() {
    const cv = $('cEscena');
    cv.hidden = est.reto !== 2;
    if (est.reto !== 2) return;
    const it = itemActual();
    if (claveEscena !== clave()) { solEscena = En.simular(it.cfg); claveEscena = clave(); }
    Es.dibujarEscena(cv, { sol: solEscena, est: solEscena.estado(it.t), ver: { valores: false, fuerzas: false, huellas: false }, jugando: false, fin: null, oc: () => true });
  }

  /* ---------- Arrastre ---------- */
  const punto = (e) => { const r = $('cLienzo').getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  function empezar(e) {
    if (!est.geo || solucionVista() || (est.resp[clave()] || {}).bien) return;
    const [x, y] = punto(e), t = T();
    let a = null;
    if (est.reto === 1) {
      const g = est.geo.geom.find(q => x >= q.x0 && x <= q.x1 && y >= q.y0 && y <= q.y1);
      if (g) a = { tipo: 1, s: g.s.ref, dir: g.dir, x, y, val0: g.s.ref.val || 0, esc: est.geo.geom.esc };
    } else if (est.reto === 2) {
      const z = est.geo.zonas.find(q => x >= q.x0 && x <= q.x1);
      if (z) a = { tipo: 2, k: z.k };
    } else {
      let mejor = null, d = 26;
      for (const q of est.geo.asas) { const dd = Math.hypot(q.x - x, q.y - y); if (dd < d) { d = dd; mejor = q; } }
      if (!mejor && est.geo.asas.length) { mejor = est.geo.asas.reduce((m, q) => Math.abs(q.x - x) < Math.abs(m.x - x) ? q : m); if (Math.abs(mejor.x - x) > 40) mejor = null; }
      if (mejor) a = { tipo: 3, i: mejor.i };
    }
    if (!a) return;
    est.arrastre = a; $('cLienzo').setPointerCapture(e.pointerId); e.preventDefault(); mover(e); void t;
  }
  function mover(e) {
    const a = est.arrastre; if (!a) return;
    const [x, y] = punto(e), t = T(), it = itemActual();
    if (a.tipo === 1) {
      const d = a.dir === 'der' ? (y - a.y) : (x - a.x);
      a.s.val = Math.max(0, redondear(a.val0 + d / a.esc, D.paso1(it)));
    } else if (a.tipo === 2) {
      const g = est.geo;
      t.v[a.k] = Math.max(0, Math.min(it.ref * 1.15, redondear((g.y0 - y) / g.esc, D.paso2(it))));
    } else {
      const g = est.geo, F = g.G.V(y);
      t.F[a.i] = Math.max(g.eje.min, Math.min(g.eje.max, redondear(F, it.pasoF)));
    }
    dibujar(); pintarControles(true);
  }
  function terminar() { est.arrastre = null; }

  /* ---------- Lateral ---------- */
  function pintarRetos() {
    $('retos').innerHTML = D.RETOS.map((r, i) => `<button class="nivel${est.reto === i + 1 ? ' activo' : ''}" data-reto="${i + 1}" aria-pressed="${est.reto === i + 1}"><b>Reto ${i + 1}</b> ${r.nombre}</button>`).join('');
    $('retos').querySelectorAll('.nivel').forEach(b => b.addEventListener('click', () => { est.reto = Number(b.dataset.reto); pintarRetos(); pintar(); }));
  }
  function textoItem(it) {
    if (est.reto === 1) return D.texto1(it);
    if (est.reto === 2) return it.texto + ' Arrastra la parte de arriba de cada barra (o escribe los valores).';
    return it.texto + (it.forma === 'lineal' ? ' Arrastra los puntos azules (o escribe los valores) y después escribe el trabajo.' : ' Arrastra cada tramo hacia arriba o hacia abajo (o escribe los valores) y después escribe el trabajo.');
  }
  function pintar() {
    const ret = D.RETOS[est.reto - 1], i = est.item[est.reto], it = itemActual(), r = est.resp[clave()] || {};
    $('cNum').textContent = `${ret.nombre} · ${i + 1} de ${ret.items.length}`;
    $('cPuntos').innerHTML = ret.items.map((_, j) => { const rj = est.resp[`${est.reto}-${j}`]; return `<button class="${j === i ? 'actual' : ''}${rj && rj.bien ? ' bien' : ''}" data-i="${j}" aria-label="Situación ${j + 1}"></button>`; }).join('');
    $('cPuntos').querySelectorAll('button').forEach(b => b.addEventListener('click', () => { est.item[est.reto] = Number(b.dataset.i); pintar(); }));
    $('cNombre').textContent = it.nombre;
    $('cTexto').innerHTML = textoItem(it);
    $('cComprobar').disabled = !!r.bien || !!r.vista;
    const corr = $('cCorr');
    corr.hidden = !r.mensaje; corr.className = 'correccion ' + (r.clase || ''); corr.innerHTML = r.mensaje || '';
    const ver = $('cVerSol'); if (ver) ver.addEventListener('click', verSolucion);
    const cfgLab = est.reto === 2 ? it.cfg : it.sim ? cfgDeSim(it) : null;
    $('cLab').hidden = !cfgLab || !(r.bien || r.vista);
    $('cAnt').disabled = i === 0; $('cSig').disabled = i === ret.items.length - 1;
    pintarControles(false); escena2(); dibujar();
  }
  // configuración del laboratorio para los ítems de los retos 1 y 3 que salen de la simulación
  function cfgDeSim(it) {
    if (it.sim.montaje === 'motor') return { montaje: 'motor', m: 0.5, th: 15, mu: 0.05, v: 0.3, eta: 0.7 };
    return { montaje: 'pista', salida: it.sim.salida, m: 0.5, h: 0.3, thA: 30, thB: 30, mu: it.sim.mu, k: 200, dx: 0.06 };
  }
  function pintarControles(soloValores) {
    const it = itemActual(), t = T(), r = est.resp[clave()] || {}, cerrado = !!(r.bien || r.vista);
    const dis = cerrado ? ' disabled' : '';
    const banco = $('cBanco'), filas = $('cFilas'), ctl = $('cCtl');
    if (soloValores) {   // durante el arrastre solo se actualizan los números (sin perder el foco)
      if (est.reto === 1) t.salidas.forEach((s, j) => { const el = $('cv-' + j); if (el && document.activeElement !== el) el.value = numero(s.val || 0, dec(D.paso1(it))); });
      else if (est.reto === 2) it.formas.forEach(k => { const el = $('cb-' + k); if (el && document.activeElement !== el) el.value = numero(t.v[k], dec(D.paso2(it))); });
      else t.F.forEach((f, j) => { const el = $('cf-' + j); if (el && document.activeElement !== el) el.value = numero(f, dec(it.pasoF)); });
      return;
    }
    banco.hidden = est.reto !== 1; filas.hidden = est.reto !== 1;
    if (est.reto === 1) {
      const elegidos = t.salidas.map(s => s.id);
      banco.innerHTML = `<div class="c-fila-tit" style="width:100%">Banco de salidas (toca para añadir o quitar):</div>` + it.banco.map(id => {
        const E = D.ETQ[id], sel = elegidos.includes(id);
        return `<button data-id="${id}" class="${sel ? 'elegida' : ''}" style="border-color:${E.color};${sel ? `background:${E.color}22` : ''}"${dis}>${E.nombre}</button>`;
      }).join('');
      banco.querySelectorAll('button').forEach(b => b.addEventListener('click', () => alternar(b.dataset.id)));
      filas.innerHTML = (t.salidas.length ? `<div class="c-fila-tit">Tus salidas (valor en ${it.unidad}):</div>` : '') + t.salidas.map((s, j) =>
        `<div class="c-fila"><span class="nom" style="color:${D.ETQ[s.id].texto || D.ETQ[s.id].color}">${D.ETQ[s.id].nombre}</span>` +
        `<input id="cv-${j}" inputmode="decimal" value="${numero(s.val || 0, dec(D.paso1(it)))}" aria-label="Valor de ${D.ETQ[s.id].nombre}"${dis}>` +
        `<select id="cu-${j}" aria-label="Útil o disipada"${dis}><option value="1"${s.util ? ' selected' : ''}>útil →</option><option value="0"${s.util ? '' : ' selected'}>disipada ↓</option></select>` +
        `<button class="quitar" data-j="${j}" aria-label="Quitar"${dis}>×</button></div>`).join('');
      t.salidas.forEach((s, j) => {
        $('cv-' + j).addEventListener('change', (e) => { const x = leer(e.target.value); if (isFinite(x) && x >= 0) s.val = x; pintarControles(false); dibujar(); });
        $('cu-' + j).addEventListener('change', (e) => { s.util = e.target.value === '1'; dibujar(); });
      });
      filas.querySelectorAll('.quitar').forEach(b => b.addEventListener('click', () => { t.salidas.splice(Number(b.dataset.j), 1); pintarControles(false); dibujar(); }));
      ctl.innerHTML = `<label class="c-num"><span>Rendimiento</span><input id="cRend" inputmode="decimal" value="${isFinite(t.rend) ? numero(t.rend, 1) : ''}"${dis}><span class="u">%</span></label>`;
      $('cRend').addEventListener('change', (e) => { t.rend = leer(e.target.value); });
    } else if (est.reto === 2) {
      const NOM = { Ek: `${v_('E')}<sub>k</sub>`, Ep: `${v_('E')}<sub>p</sub>`, Ee: `${v_('E')}<sub>H</sub>`, Eroz: 'térm. rozam.', Eaire: 'térm. aire', Emotor: 'térm. motor' };
      ctl.innerHTML = it.formas.map(k => `<label class="c-num"><span>${NOM[k]}</span><input id="cb-${k}" inputmode="decimal" value="${numero(t.v[k], dec(D.paso2(it)))}"${dis}><span class="u">J</span></label>`).join('');
      it.formas.forEach(k => $('cb-' + k).addEventListener('change', (e) => { const x = leer(e.target.value); if (isFinite(x) && x >= 0) t.v[k] = x; pintarControles(false); dibujar(); }));
    } else {
      const rot = (j) => it.forma === 'lineal' ? `${v_('F')} en ${numero(it.nodos[j], it.pasoS < 0.1 ? 2 : 1)} m` : (it.tramos.length > 1 ? `${v_('F')} tramo ${j + 1}` : `${v_('F')}`);
      ctl.innerHTML = t.F.map((f, j) => `<label class="c-num"><span>${rot(j)}</span><input id="cf-${j}" inputmode="decimal" value="${numero(f, dec(it.pasoF))}"${dis}><span class="u">N</span></label>`).join('') +
        `<label class="c-num"><span>Trabajo ${v_('W')}</span><input id="cW" inputmode="decimal" value="${isFinite(t.W) ? String(t.W).replace('.', ',') : ''}"${dis}><span class="u">J</span></label>`;
      t.F.forEach((f, j) => $('cf-' + j).addEventListener('change', (e) => { const x = leer(e.target.value); if (isFinite(x)) t.F[j] = x; pintarControles(false); dibujar(); }));
      $('cW').addEventListener('change', (e) => { t.W = leer(e.target.value); });
    }
  }
  function alternar(id) {
    const t = T(), it = itemActual(), j = t.salidas.findIndex(s => s.id === id);
    if (j >= 0) t.salidas.splice(j, 1);
    else t.salidas.push({ id, val: 0, util: false });
    void it;
    pintarControles(false); dibujar();
  }
  function leerCampos() {
    // lo escrito y todavía no confirmado con «Enter» también cuenta
    const t = T();
    if (est.reto === 1) { const el = $('cRend'); if (el) t.rend = leer(el.value); t.salidas.forEach((s, j) => { const x = leer($('cv-' + j).value); if (isFinite(x) && x >= 0) s.val = x; }); }
    else if (est.reto === 3) { const el = $('cW'); if (el) t.W = leer(el.value); t.F.forEach((f, j) => { const x = leer($('cf-' + j).value); if (isFinite(x)) t.F[j] = x; }); }
    else itemActual().formas.forEach(k => { const x = leer($('cb-' + k).value); if (isFinite(x) && x >= 0) t.v[k] = x; });
  }
  function comprobar() {
    leerCampos();
    const it = itemActual(), t = T(), r = resp();
    const res = est.reto === 1 ? D.corregir1(it, t) : est.reto === 2 ? D.corregir2(it, t.v) : D.corregir3(it, t);
    if (res.bien) Object.assign(r, { bien: true, clase: 'bien', mensaje: `<b>¡Correcto!</b><br>${res.texto}` });
    else {
      r.intentos++;
      Object.assign(r, { clase: 'pista', mensaje: `<b>Todavía no.</b> ${res.texto}` + (r.intentos >= 3 ? '<br><button class="boton mini" id="cVerSol">Ver solución</button>' : '') });
    }
    pintar();
  }
  function verSolucion() {
    const it = itemActual(), r = resp();
    const txt = est.reto === 1 ? D.resolucion1(it) : est.reto === 2 ? D.resolucion2(it) : D.resolucion3(it);
    Object.assign(r, { vista: true, clase: 'solucion', mensaje: 'Solución (en el dibujo):<br>' + txt });
    pintar();
  }
  function reiniciar() { delete est.trabajo[clave()]; const r = est.resp[clave()]; if (r && !r.bien) delete est.resp[clave()]; pintar(); }

  $('cComprobar').addEventListener('click', comprobar);
  $('cBorrar').addEventListener('click', reiniciar);
  $('cAnt').addEventListener('click', () => { est.item[est.reto]--; pintar(); });
  $('cSig').addEventListener('click', () => { est.item[est.reto]++; pintar(); });
  $('cLab').addEventListener('click', () => {
    const it = itemActual(), cfg = est.reto === 2 ? it.cfg : cfgDeSim(it);
    if (window.__simEnergia && window.__simEnergia.abrirLaboratorio) window.__simEnergia.abrirLaboratorio(cfg);
  });
  const cv = $('cLienzo');
  cv.addEventListener('pointerdown', empezar); cv.addEventListener('pointermove', mover);
  cv.addEventListener('pointerup', terminar); cv.addEventListener('pointercancel', terminar);
  new ResizeObserver(() => { dibujar(); escena2(); }).observe(cv);

  pintarRetos();
  window.ConstruirEnergiaUI = { mostrar: () => pintar(), est, comprobar, verSolucion, T, itemActual, alternar };
})();
