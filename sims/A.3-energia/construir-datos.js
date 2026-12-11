/* Simulación A.3 · Trabajo, energía y potencia — Construir: situaciones de los tres retos y su corrección.
   Sin pantalla (también lo cargan las pruebas con node). Los valores que salen de los montajes se calculan con
   comun/energia.js; los demás son datos del enunciado.

   Reto 1 «Dibuja el Sankey»: el alumno elige las salidas en un banco (con distractores), les da un valor (anchura de la
   flecha), las clasifica (útil → a la derecha; disipada → hacia abajo) y escribe el rendimiento.
   Reto 2 «Barras de energía»: con las barras de «antes», ajusta las de «después».
   Reto 3 «Trabajo como área»: dibuja la gráfica F–s (arrastrando puntos o escalones) y escribe el trabajo. */

(function (raiz) {
  'use strict';
  const En = raiz.Energia || (typeof require !== 'undefined' ? require('../../comun/energia.js') : null);
  const G = En.G, RAD = En.RAD;
  const v = (x) => `<span class="var">${x}</span>`;
  const s_ = (x, s) => `${v(x)}<sub>${s}</sub>`;
  const n = (x, d) => { const r = Math.abs(x) < 0.5 * Math.pow(10, -d) ? 0 : x; return (r < 0 ? '−' : '') + Math.abs(r).toFixed(d).replace('.', ','); };
  // 3 cifras significativas (como número y como texto)
  const r3 = (x) => x === 0 ? 0 : Number(x.toPrecision(3));
  const n3 = (x) => { const a = Math.abs(x); if (a < 1e-12) return '0'; return n(x, a >= 100 ? 0 : a >= 10 ? 1 : a >= 1 ? 2 : a >= 0.1 ? 3 : 4); };

  /* ---------- Rótulos de las flechas del Sankey ---------- */
  const T_ = '#A8461F';
  const ETQ = {
    electrica: { nombre: 'eléctrica', color: '#E2B045', texto: '#9C6500' },
    quimica: { nombre: 'química', color: '#6B7F2A' },
    gravitatoria: { nombre: 'potencial gravitatoria', lineas: ['potencial', 'gravitatoria'], color: '#2E74B5' },
    elastica: { nombre: 'potencial elástica', lineas: ['potencial', 'elástica'], color: '#B5367A' },
    cinetica: { nombre: 'cinética', color: '#1E7B4F' },
    luz: { nombre: 'luz', color: '#E8C547', texto: '#8A6D00' },
    sonido: { nombre: 'sonido', color: '#8A97A6', texto: '#5A6B7D' },
    termAmb: { nombre: 'térmica (al ambiente)', lineas: ['térmica', 'al ambiente'], color: T_ },
    termMotor: { nombre: 'térmica en el motor', lineas: ['térmica', 'en el motor'], color: '#7A2E14' },
    termRoz: { nombre: 'térmica (rozamiento)', lineas: ['térmica', 'rozamiento'], color: T_ },
    termEscape: { nombre: 'térmica (gases de escape)', lineas: ['térmica', 'gases'], color: '#C9693D' },
    termRefri: { nombre: 'térmica (agua de refrigeración)', lineas: ['térmica', 'refrigeración'], color: T_ },
    termCuerpo: { nombre: 'térmica (calor del cuerpo)', lineas: ['térmica', 'del cuerpo'], color: T_ },
    agua: { nombre: 'térmica del agua (calentarla)', lineas: ['térmica', 'del agua'], color: '#D27A4E' },
    desaparece: { nombre: 'energía que desaparece', lineas: ['energía que', 'desaparece'], color: '#B8C3CF', texto: '#5A6B7D' },
    nuclear: { nombre: 'nuclear', color: '#6E5A8C' }
  };
  const P_DES = 'La energía no desaparece: toda la que entra sale en alguna forma (se conserva).';

  /* ---------- Valores sacados de los montajes de la simulación ---------- */
  function buscar(sol, t0, t1, f) {            // primer instante en [t0, t1] con f(estado) ≥ 0 (f creciente en el tramo)
    let a = t0, b = t1; for (let i = 0; i < 100; i++) { const m = (a + b) / 2; if (f(sol.estado(m)) >= 0) b = m; else a = m; } return (a + b) / 2;
  }
  const pieza = (sol, nombre, sigma) => sol.piezas.find(q => q.seg.nombre === nombre && q.sigma === sigma);
  function cimaB(sol) { const q = pieza(sol, 'subida', 1); return sol.estado(q.t1); }
  const SIMS = {
    rampa: (mu) => En.simular({ montaje: 'pista', salida: 'rampa', m: 0.5, h: 0.3, thA: 30, thB: 30, mu, k: 200, dx: 0.06 }),
    resorte: (mu) => En.simular({ montaje: 'pista', salida: 'resorte', m: 0.5, h: 0.3, thA: 30, thB: 30, mu, k: 200, dx: 0.06 }),
    vertical: (m, u, aire) => En.simular({ montaje: 'vertical', m, u, aire }),
    motor: () => En.simular({ montaje: 'motor', m: 0.5, th: 15, mu: 0.05, v: 0.3, eta: 0.7 })
  };

  /* ================= Reto 1 · Dibuja el Sankey ================= */
  // salidas: [id, valor, útil]; banco: ids (los que no son salidas, distractores) con su pista si se eligen
  function S1(nombre, texto, entrada, unidad, salidas, distractores, extra) {
    return Object.assign({ nombre, texto, entrada, unidad, salidas: salidas.map(([id, val, util]) => ({ id, val, util })), distractores }, extra || {});
  }
  const R1 = [];
  R1.push(S1('Lámpara incandescente', `Una lámpara incandescente recibe 100 J de energía eléctrica cada segundo y emite 5 J como luz. El resto se va al ambiente como energía térmica.`,
    { id: 'electrica', val: 100 }, 'J', [['luz', 5, true], ['termAmb', 95, false]],
    { desaparece: P_DES, quimica: 'La lámpara no guarda energía química: recibe energía eléctrica y la transforma.', cinetica: 'Ninguna parte de la lámpara se pone en movimiento.' }));
  R1.push(S1('Lámpara LED', `Una lámpara LED recibe 10 J de energía eléctrica cada segundo. Su rendimiento es del 40 %: esa parte sale como luz y el resto como energía térmica.`,
    { id: 'electrica', val: 10 }, 'J', [['luz', 4, true], ['termAmb', 6, false]],
    { desaparece: P_DES, sonido: 'Una lámpara LED no emite sonido apreciable.', quimica: 'La lámpara recibe energía eléctrica, no química.' }));
  R1.push(S1('Motor que levanta una carga', `Un motor eléctrico recibe 200 J y sube una carga: la carga gana 150 J de energía potencial gravitatoria. En el motor se producen 40 J de energía térmica y el resto sale como sonido.`,
    { id: 'electrica', val: 200 }, 'J', [['gravitatoria', 150, true], ['termMotor', 40, false], ['sonido', 10, false]],
    { desaparece: P_DES, luz: 'El motor no emite luz.', nuclear: 'En un motor eléctrico no hay reacciones nucleares.' }));
  R1.push(S1('Automóvil', `El combustible de un auto libera 100 kJ de energía química. El auto gana 25 kJ de energía cinética; 60 kJ salen como energía térmica con los gases de escape, 10 kJ como energía térmica por el rozamiento interno del motor y el resto como sonido.`,
    { id: 'quimica', val: 100 }, 'kJ', [['cinetica', 25, true], ['termEscape', 60, false], ['termRoz', 10, false], ['sonido', 5, false]],
    { desaparece: P_DES, electrica: 'En este auto la energía química del combustible no pasa por energía eléctrica que salga del sistema.', luz: 'La luz de los faros no es parte de este balance.' }));
  R1.push(S1('Central térmica de gas', `Una central quema 20 kg de gas natural (densidad de energía 50 MJ kg⁻¹). Produce 400 MJ de energía eléctrica; 520 MJ salen como energía térmica en el agua de refrigeración y el resto como energía térmica con los gases de la chimenea.`,
    { id: 'quimica', val: 1000 }, 'MJ', [['electrica', 400, true], ['termRefri', 520, false], ['termEscape', 80, false]],
    { desaparece: P_DES, nuclear: 'Es una central de gas: la energía sale de la combustión (química), no del núcleo.', cinetica: 'La central no termina con energía cinética: las turbinas giran a rapidez constante.' },
    { pistaEntrada: `La energía química es masa × densidad de energía: 20 kg × 50 MJ kg⁻¹.` }));
  R1.push(S1('Hervidor eléctrico', `Un hervidor recibe 2000 J de energía eléctrica. El 85 % calienta el agua; el resto calienta el hervidor y el aire de alrededor.`,
    { id: 'electrica', val: 2000 }, 'J', [['agua', 1700, true], ['termAmb', 300, false]],
    { desaparece: P_DES, luz: 'La luz del piloto es despreciable en este balance.', sonido: 'El sonido del agua al hervir es despreciable en este balance.' }));
  R1.push(S1('Persona que sube una escalera', `Una persona de 60 kg sube 5,0 m por una escalera. Sus músculos usan 12 000 J de energía química de los alimentos; lo que no se convierte en energía potencial gravitatoria sale como energía térmica del cuerpo.`,
    { id: 'quimica', val: 12000 }, 'J', [['gravitatoria', r3(60 * G * 5), true], ['termCuerpo', 12000 - r3(60 * G * 5), false]],
    { desaparece: P_DES, cinetica: 'Sube a ritmo constante: arriba y abajo tiene la misma (pequeña) energía cinética.', elastica: 'No hay resortes que queden comprimidos.' },
    { pistaFalta: `La energía potencial que gana es ${v('mg')}Δ${v('h')} = 60 × 9,81 × 5,0.` }));
  // de la simulación: carrito con rozamiento hasta lo alto de la otra rampa
  {
    const sol = SIMS.rampa(0.1), c = cimaB(sol), yB = r3(c.y), E0 = r3(sol.E0), Ep = r3(0.5 * G * yB);
    R1.push(S1('Carrito con rozamiento (simulación)', `En la pista con rozamiento, el carrito de 0,50 kg sale del reposo a 0,30 m de altura y sube por la otra rampa solo hasta ${n3(yB)} m. Dibuja el Sankey desde la salida hasta ese punto (allí está quieto).`,
      { id: 'gravitatoria', val: E0 }, 'J', [['gravitatoria', Ep, true], ['termRoz', r3(E0 - Ep), false]],
      { desaparece: P_DES, cinetica: 'En lo alto de la rampa el carrito está quieto: no le queda energía cinética.', sonido: 'El ruido de las ruedas es despreciable en este balance.' },
      { sim: { montaje: 'pista', salida: 'rampa', mu: 0.1 }, nombreUtil: 'la energía potencial que le queda arriba',
        pistaEntrada: `La energía de entrada es ${v('mgh')} = 0,50 × 9,81 × 0,30.` }));
  }
  // de la simulación: motor y rampa (viaje completo)
  {
    const sol = SIMS.motor(), f = sol.estado(sol.tFin), Ee = r3(f.Eelec), Ep = r3(f.Ep);
    const Em = r3(Ee * 0.3), Er = r3(Ee * 0.7 - Ep);
    R1.push(S1('Motor y rampa (simulación)', `En el montaje del motor (rendimiento del motor 70 %), el motor recibe ${n3(Ee)} J de energía eléctrica en todo el viaje y el carrito gana ${n3(Ep)} J de energía potencial gravitatoria. Al llegar está quieto. El resto del trabajo de la cuerda se disipó por rozamiento.`,
      { id: 'electrica', val: Ee }, 'J', [['gravitatoria', Ep, true], ['termMotor', Em, false], ['termRoz', r3(Ee - Ep - Em), false]],
      { desaparece: P_DES, cinetica: 'Al llegar a la marca el carrito está quieto.', quimica: 'El motor recibe energía eléctrica.' },
      { sim: { montaje: 'motor' }, pistaFalta: `El motor convierte en trabajo el 70 % de la eléctrica; el 30 % se queda en el motor como térmica. Del trabajo de la cuerda, lo que no es ${s_('E', 'p')} se disipó por rozamiento.` }));
    void Er;
  }
  // de la simulación: lanzador de resorte con rozamiento
  {
    const sol = SIMS.resorte(0.05), c = cimaB(sol), yB = r3(c.y), E0 = r3(sol.E0), Ep = r3(0.5 * G * yB);
    R1.push(S1('Lanzador de resorte (simulación)', `El resorte del lanzador (${v('k')} = 200 N m⁻¹) está comprimido 0,060 m. Con rozamiento, el carrito de 0,50 kg sube por la rampa hasta ${n3(yB)} m de altura, donde se detiene. Dibuja el Sankey desde la salida hasta ese punto.`,
      { id: 'elastica', val: E0 }, 'J', [['gravitatoria', Ep, true], ['termRoz', r3(E0 - Ep), false]],
      { desaparece: P_DES, cinetica: 'Arriba el carrito está quieto.', elastica: 'Al final el resorte ya no está comprimido: no le queda energía elástica.' },
      { sim: { montaje: 'pista', salida: 'resorte', mu: 0.05 }, pistaEntrada: `La energía de entrada es ½${v('k')}Δ${v('x')}² = ½ × 200 × 0,060².` }));
  }
  R1.forEach(it => { it.banco = it.salidas.map(s => s.id).concat(Object.keys(it.distractores)); it.banco.sort((a, b) => ETQ[a].nombre.localeCompare(ETQ[b].nombre, 'es')); });
  const util1 = (it) => it.salidas.filter(s => s.util).reduce((a, s) => a + s.val, 0);
  const rend1 = (it) => 100 * util1(it) / it.entrada.val;
  const paso1 = (it) => it.entrada.val / 100;            // cuadrícula del arrastre: 1 % de la entrada
  const nombreE = (id) => ETQ[id].nombre;

  function corregir1(it, t) {
    const E = it.entrada.val, u = it.unidad;
    const ids = t.salidas.map(s => s.id), correctas = it.salidas.map(s => s.id);
    const dist = t.salidas.find(s => !correctas.includes(s.id));
    if (dist) return { bien: false, paso: 'distractor', texto: `«${nombreE(dist.id)}»: ${it.distractores[dist.id] || 'esa forma de energía no aparece en esta situación.'}` };
    const falta = correctas.filter(id => !ids.includes(id));
    if (falta.length) return { bien: false, paso: 'falta', texto: `Falta ${falta.length === 1 ? 'una salida' : falta.length + ' salidas'}. Relee el enunciado: ¿en qué formas sale la energía?` };
    for (const s of t.salidas) {
      const c = it.salidas.find(x => x.id === s.id);
      if (!!s.util !== c.util) return { bien: false, paso: 'clase', texto: c.util ? `«${nombreE(s.id)}» es la energía útil: es lo que se quiere obtener. Va hacia la derecha.` : `«${nombreE(s.id)}» no es lo que se quiere obtener: es energía disipada y va hacia abajo.` };
    }
    const suma = t.salidas.reduce((a, s) => a + (s.val || 0), 0);
    if (Math.abs(suma - E) > 0.02 * E) return { bien: false, paso: 'suma', texto: `Tus salidas suman ${n3(suma)} ${u}, pero entran ${n3(E)} ${u}: la energía se conserva, así que la suma de las anchuras de salida tiene que ser igual a la de entrada.` };
    for (const s of t.salidas) {
      const c = it.salidas.find(x => x.id === s.id);
      if (Math.abs(s.val - c.val) > Math.max(0.005 * E, 0.03 * c.val)) return { bien: false, paso: 'valor', texto: `Revisa el valor (la anchura) de «${nombreE(s.id)}».` + (it.pistaFalta ? ' ' + it.pistaFalta : '') };
    }
    const R = rend1(it);
    if (!isFinite(t.rend)) return { bien: false, paso: 'rend', texto: 'Escribe el rendimiento en %.' };
    if (t.rend > 100) return { bien: false, paso: 'rend', texto: 'El rendimiento no puede ser mayor que 100 %: la energía útil nunca supera a la de entrada.' };
    if (Math.abs(t.rend - (100 - R)) <= 0.6 && Math.abs(R - 50) > 1) return { bien: false, paso: 'rend', texto: 'Ese es el porcentaje disipado. El rendimiento es la energía útil entre la de entrada.' };
    if (Math.abs(t.rend - R / 100) <= 0.006 * Math.max(1, R / 100)) return { bien: false, paso: 'rend', texto: 'Exprésalo en porcentaje (multiplica por 100).' };
    if (Math.abs(t.rend - R) > Math.max(0.5, 0.02 * R)) return { bien: false, paso: 'rend', texto: `Rendimiento = energía útil / energía de entrada × 100 %.` };
    return { bien: true, texto: resolucion1(it) };
  }
  function resolucion1(it) {
    const u = it.unidad, U = util1(it), E = it.entrada.val;
    const lineas = it.salidas.map(s => `${nombreE(s.id)}: ${n3(s.val)} ${u}${s.util ? ' (útil →)' : ' (disipada ↓)'}`).join('; ');
    return `Entra ${n3(E)} ${u} de energía ${nombreE(it.entrada.id)}. Salidas: ${lineas}. Suman ${n3(it.salidas.reduce((a, s) => a + s.val, 0))} ${u}.<br>` +
      `Rendimiento = ${n3(U)} / ${n3(E)} × 100 % = <b>${n(rend1(it), 1)} %</b>`;
  }
  const texto1 = (it) => it.texto + ` Elige las salidas en el banco, dales su valor (escríbelo o arrastra la flecha) y clasifícalas: útil (→) o disipada (↓). Después escribe el rendimiento.`;

  /* ================= Reto 2 · Barras de energía ================= */
  const NOMB = { Ek: `${s_('E', 'k')}`, Ep: `${s_('E', 'p')}`, Ee: `${s_('E', 'H')}`, Eroz: 'térmica (rozamiento)', Eaire: 'térmica (aire)', Emotor: 'térmica (motor)' };
  const R2 = [];
  function S2(nombre, texto, sol, t, formas, extra) {
    const e = sol.estado(t), e0 = sol.estado(0);
    const antes = {}, despues = {};
    for (const k of formas) { antes[k] = e0[k]; despues[k] = e[k]; }
    const ref = sol.montaje === 'motor' ? e.Eelec : sol.E0;
    return Object.assign({ nombre, texto, montaje: sol.montaje, cfg: sol.cfg, t, formas, antes, despues, ref, electrica: sol.montaje === 'motor' ? e.Eelec : null }, extra || {});
  }
  {
    const sol = SIMS.rampa(0), q = pieza(sol, 'bajada', 1);
    const t = buscar(sol, q.t0, q.t1, (e) => 0.15 - e.y);
    R2.push(S2('A mitad de la bajada', `Sin rozamiento, el carrito de 0,50 kg sale del reposo a 0,30 m de altura. Ajusta las barras cuando pasa por 0,15 m de altura en la bajada.`, sol, t, ['Ek', 'Ep', 'Eroz'],
      { pistas: { Ek: 'Sin rozamiento, lo que pierde de Ep lo gana como Ek.', Ep: `${s_('E', 'p')} = ${v('mgh')} con la altura de ese instante.` } }));
  }
  {
    const sol = SIMS.rampa(0.1), q = pieza(sol, 'horizontal', 1), t = q.t1;
    const e = sol.estado(t), eBaj = sol.estado(q.t0).Eroz;
    R2.push(S2('Después del tramo horizontal', `Con rozamiento, el mismo carrito baja la rampa (se disipan ${n3(r3(eBaj))} J) y cruza el tramo horizontal (se disipan ${n3(r3(e.Eroz - eBaj))} J más). Ajusta las barras al final del tramo horizontal.`, sol, t, ['Ek', 'Ep', 'Eroz'],
      { pistas: { Eroz: 'La térmica es todo lo disipado hasta ese instante: suma las dos cantidades.', Ek: 'La Ek es lo que queda de la energía inicial después de restar lo disipado.' } }));
  }
  {
    const sol = SIMS.rampa(0.1), q = pieza(sol, 'subida', 1), t = q.t1, y = sol.estado(t).y;
    R2.push(S2('En lo alto de la otra rampa', `Con rozamiento, el carrito sube por la otra rampa hasta ${n3(r3(y))} m de altura y se detiene un instante. Ajusta las barras en ese punto.`, sol, t, ['Ek', 'Ep', 'Eroz'],
      { pistas: { Ep: `${s_('E', 'p')} = ${v('mgh')} con la altura a la que llega.`, Eroz: 'Lo que falta para llegar a la energía total se disipó.' } }));
  }
  {
    const sol = SIMS.resorte(0), q = sol.piezas.find(p => Math.abs(p.s0 - sol.geo.sC) < 1e-12 && p.sigma > 0);
    R2.push(S2('Al salir del resorte', `El resorte (${v('k')} = 200 N m⁻¹) está comprimido 0,060 m. Sin rozamiento, ajusta las barras en el instante en que el carrito se separa del resorte.`, sol, q.t0, ['Ek', 'Ep', 'Ee', 'Eroz'],
      { pistas: { Ee: 'Al separarse, el resorte está en su longitud natural.', Ek: 'Toda la energía elástica pasó a cinética.' } }));
  }
  {
    const sol = SIMS.resorte(0.1), q = sol.piezas.find(p => Math.abs(p.s0 - sol.geo.sC) < 1e-12 && p.sigma > 0);
    R2.push(S2('Al salir del resorte, con rozamiento', `Ahora hay rozamiento (${v('μ')} = 0,10) mientras el resorte empuja 0,060 m al carrito de 0,50 kg. Ajusta las barras cuando se separa del resorte.`, sol, q.t0, ['Ek', 'Ep', 'Ee', 'Eroz'],
      { pistas: { Eroz: `Energía disipada = ${v('μmg')} × distancia = 0,10 × 0,50 × 9,81 × 0,060.`, Ek: 'Ek = energía elástica inicial − energía disipada.' } }));
  }
  {
    const sol = SIMS.vertical(0.1, 4, false);
    R2.push(S2('Pelota en la cumbre', `Una pelota de 0,10 kg sale hacia arriba a 4,0 m s⁻¹, sin resistencia del aire. Ajusta las barras en la cumbre.`, sol, sol.tCumbre, ['Ek', 'Ep', 'Eaire'],
      { pistas: { Ek: 'En la cumbre la pelota está quieta un instante.', Ep: 'Sin aire, toda la Ek inicial es Ep en la cumbre.' } }));
  }
  {
    const sol = SIMS.vertical(0.05, 6, true), y = sol.estado(sol.tCumbre).y;
    R2.push(S2('Pelota en la cumbre, con aire', `Una pelota liviana de 0,050 kg sale hacia arriba a 6,0 m s⁻¹ y, con resistencia del aire, solo sube hasta ${n3(r3(y))} m. Ajusta las barras en la cumbre.`, sol, sol.tCumbre, ['Ek', 'Ep', 'Eaire'],
      { pistas: { Ep: `${s_('E', 'p')} = ${v('mgh')} con la altura que alcanza.`, Eaire: 'Lo que falta para la energía total se disipó en el aire.' } }));
  }
  {
    const sol = SIMS.motor(), f = sol.fases;
    const t = buscar(sol, f.T1, f.T2, (e) => e.s - 0.75), e = sol.estado(t);
    R2.push(S2('Motor a mitad de la subida', `El motor (rendimiento 70 %) sube el carrito de 0,50 kg por la rampa de 15° a 0,30 m s⁻¹, con ${v('μ')} = 0,05. Cuando el carrito ha recorrido 0,60 m sobre la rampa, el motor ha recibido ${n3(r3(e.Eelec))} J de energía eléctrica. Ajusta las barras en ese instante.`, sol, t, ['Ek', 'Ep', 'Eroz', 'Emotor'],
      { pistas: { Emotor: 'El 30 % de la energía eléctrica se queda en el motor como térmica.', Eroz: `Energía disipada = ${v('μmg')} cos θ × 0,60 m.`, Ep: `Sube 0,60 × sen 15° de altura.`, Ek: `${s_('E', 'k')} = ½${v('mv')}² con la rapidez de subida.` } }));
  }
  const paso2 = (it) => it.ref / 200;
  function corregir2(it, val) {
    const ref = it.ref, suma = it.formas.reduce((a, k) => a + (val[k] || 0), 0);
    if (Math.abs(suma - ref) > 0.025 * ref) return { bien: false, paso: 'suma', texto: it.electrica !== null
      ? `Tus barras suman ${n3(suma)} J, pero el motor ha recibido ${n3(ref)} J: toda la energía eléctrica tiene que estar en alguna barra.`
      : `Tus barras suman ${n3(suma)} J, pero la energía total es ${n3(ref)} J: la energía se conserva, así que la suma tiene que ser la misma que antes.` };
    for (const k of it.formas) if (it.despues[k] < 1e-9 && val[k] > 0.03 * ref) {
      const por = { Ek: 'En ese instante está quieto: no tiene energía cinética.', Ep: 'Está a la altura de referencia: su energía potencial gravitatoria es 0.', Ee: 'El resorte ya no está comprimido: no le queda energía elástica.' }[k] || 'Sin rozamiento ni aire no se disipa energía.';
      return { bien: false, paso: 'cero', texto: `${NOMB[k]}: ${por}` };
    }
    for (const k of it.formas) if (it.despues[k] > 1e-9 && val[k] < 1e-9) return { bien: false, paso: 'cero', texto: `Falta la barra de ${NOMB[k]}: en ese instante no es cero.` };
    for (const k of it.formas) if (Math.abs(val[k] - it.despues[k]) > 0.03 * ref) return { bien: false, paso: 'valor', texto: `Revisa la barra de ${NOMB[k]}.` + (it.pistas && it.pistas[k] ? ' ' + it.pistas[k] : '') };
    return { bien: true, texto: resolucion2(it) };
  }
  function resolucion2(it) {
    return it.formas.map(k => `${NOMB[k]} = ${n3(it.despues[k])} J`).join('; ') + `.<br>Suman <b>${n3(it.formas.reduce((a, k) => a + it.despues[k], 0))} J</b>, ${it.electrica !== null ? 'la energía eléctrica recibida' : 'la misma energía total que al principio'}.`;
  }

  /* ================= Reto 3 · Trabajo como área ================= */
  // lineal: nodos (s) con F en cada uno, unidos por rectas; escalones: tramos [s0, s1] con F constante
  const R3 = [];
  R3.push({ nombre: 'Comprimir un resorte', forma: 'lineal', nodos: [0, 0.04, 0.08], Fc: [0, 8, 16], pasoF: 0.5, Fmax: 20, sMax: 0.1, pasoS: 0.02,
    texto: `Una mano comprime 0,080 m un resorte de constante ${v('k')} = 200 N m⁻¹, despacio. Dibuja la fuerza de la mano frente a la compresión y calcula el trabajo que hace.`,
    errores: [{ W: 16 * 0.08, texto: 'La gráfica es un triángulo, no un rectángulo: área = ½ × base × altura.' }],
    explicacion: `El área del triángulo es ½ × 0,080 × 16 = ½${v('k')}Δ${v('x')}²: el trabajo de la mano queda guardado como ${s_('E', 'H')} en el resorte.` });
  R3.push({ nombre: 'Estirar un resorte ya estirado', forma: 'lineal', nodos: [0.02, 0.04, 0.06], Fc: [5, 10, 15], pasoF: 0.5, Fmax: 20, sMax: 0.08, sMin: 0, pasoS: 0.02,
    texto: `Un resorte de ${v('k')} = 250 N m⁻¹ ya está estirado 0,020 m. Una mano lo estira despacio hasta 0,060 m. Dibuja la fuerza de la mano entre 0,020 m y 0,060 m y calcula el trabajo que hace.`,
    errores: [{ W: 0.5 * 250 * 0.04 * 0.04, texto: 'La fuerza no empieza en cero: el área es un trapecio, no un triángulo.' }, { W: 15 * 0.04, texto: 'La fuerza no es 15 N todo el tiempo: el área es un trapecio.' }],
    explicacion: `Área del trapecio = (5 + 15)/2 × 0,040 = ½${v('k')}(${s_('x', '2')}² − ${s_('x', '1')}²): la ${s_('E', 'H')} aumenta en esa cantidad.` });
  R3.push({ nombre: 'Fuerza que crece y luego es constante', forma: 'lineal', nodos: [0, 1, 2, 3, 4, 5], Fc: [0, 10, 20, 20, 20, 20], pasoF: 1, Fmax: 25, sMax: 5, pasoS: 1,
    texto: `Una fuerza a lo largo del desplazamiento crece de 0 a 20 N de manera uniforme en los primeros 2,0 m y después se mantiene en 20 N hasta los 5,0 m. Dibuja la gráfica ${v('F')}–${v('s')} y calcula el trabajo total.`,
    errores: [{ W: 100, texto: 'La fuerza no vale 20 N desde el principio: en los primeros 2,0 m el área es un triángulo.' }, { W: 60, texto: 'Falta el área de los primeros 2,0 m (el triángulo).' }],
    explicacion: 'Área = triángulo (½ × 2,0 × 20 = 20 J) + rectángulo (3,0 × 20 = 60 J) = 80 J.' });
  {
    const Fr = r3(0.1 * 0.5 * G);
    R3.push({ nombre: 'El rozamiento en el tramo horizontal', forma: 'escalones', tramos: [[0, 0.8]], Fc: [-Fr], pasoF: 0.01, Fmax: 0.6, sMax: 1, pasoS: 0.2, negativo: true,
      texto: `En el tramo horizontal de 0,80 m, el rozamiento (${v('μ')} = 0,10) actúa sobre el carrito de 0,50 kg, que se mueve hacia la derecha (+). Dibuja la fuerza de rozamiento frente a la posición y calcula su trabajo (con signo).`,
      errores: [{ W: Fr * 0.8, texto: 'El rozamiento va hacia la izquierda, contra el movimiento: su fuerza es negativa y su trabajo también.' }],
      explicacion: `${s_('W', 'f')} = −${v('μmg')}${v('d')} = −${n3(Fr)} × 0,80: el área queda debajo del eje. Esa energía se disipa como térmica.` });
  }
  {
    const Fx = r3(30 * Math.cos(40 * RAD));
    R3.push({ nombre: 'Fuerza oblicua', forma: 'escalones', tramos: [[0, 3]], Fc: [Fx], pasoF: 0.1, Fmax: 35, sMax: 4, pasoS: 1,
      texto: `Se tira de un bloque con una cuerda: 30 N a 40° sobre la horizontal, mientras el bloque avanza 3,0 m en horizontal. Dibuja la componente de la fuerza a lo largo del desplazamiento y calcula el trabajo de la cuerda.`,
      errores: [{ W: 90, texto: 'Solo trabaja la componente a lo largo del desplazamiento: F cos θ.' }, { W: 30 * Math.sin(40 * RAD) * 3, texto: 'Revisa la componente: a lo largo del desplazamiento es F cos θ, no F sen θ.' }],
      explicacion: `${v('W')} = ${v('Fs')} cos ${v('θ')} = 30 × 3,0 × cos 40°: el área del rectángulo de altura ${v('F')} cos ${v('θ')} = ${n3(Fx)} N.` });
  }
  {
    const sol = SIMS.motor(), f = sol.fases;
    const F = f.F.map(r3), d = [f.d1, f.d2, f.d3].map(r3);
    const s1 = r3(d[0]), s2 = r3(d[0] + d[1]), s3 = r3(d[0] + d[1] + d[2]);
    R3.push({ nombre: 'La cuerda del motor (simulación)', forma: 'escalones', tramos: [[0, s1], [s1, s2], [s2, s3]], Fc: F, pasoF: 0.01, Fmax: 2, sMax: 1.4, pasoS: 0.2,
      texto: `En el montaje del motor, la cuerda tira con ${n3(F[0])} N en el arranque (los primeros ${n3(d[0])} m), con ${n3(F[1])} N a rapidez constante (los ${n3(d[1])} m siguientes) y con ${n3(F[2])} N al frenar (los últimos ${n3(d[2])} m). Dibuja la gráfica ${s_('F', 'T')}–${v('s')} (con ${v('s')} desde la salida) y calcula el trabajo de la cuerda.`,
      errores: [{ W: F[0] * s3, texto: 'La fuerza no es la misma en los tres tramos: suma el área de cada rectángulo.' }],
      explicacion: `${v('W')} = ${n3(F[0])} × ${n3(d[0])} + ${n3(F[1])} × ${n3(d[1])} + ${n3(F[2])} × ${n3(d[2])}. Es la misma área que dibuja la gráfica ${v('F')}–${v('s')} de la simulación.`, sim: { montaje: 'motor' } });
  }
  const nPuntos3 = (it) => it.forma === 'lineal' ? it.nodos.length : it.tramos.length;
  function area3(it, F) {
    if (it.forma === 'escalones') return it.tramos.reduce((a, [p, q], i) => a + F[i] * (q - p), 0);
    let A = 0; for (let i = 1; i < it.nodos.length; i++) A += (F[i] + F[i - 1]) / 2 * (it.nodos[i] - it.nodos[i - 1]); return A;
  }
  const W3 = (it) => area3(it, it.Fc);
  function corregir3(it, t) {
    const F = t.F, Wc = W3(it), tolF = 0.05 * it.Fmax;
    const signo = F.reduce((a, x) => a + x, 0);
    if (it.negativo && signo > 0) return { bien: false, paso: 'signo', texto: 'El rozamiento se opone al movimiento (hacia la izquierda, −): la gráfica va por debajo del eje.' };
    if (!it.negativo && signo < 0) return { bien: false, paso: 'signo', texto: 'Esta fuerza va en el sentido del movimiento: la gráfica va por encima del eje.' };
    for (let i = 0; i < F.length; i++) if (Math.abs(F[i] - it.Fc[i]) > tolF) {
      const donde = it.forma === 'lineal' ? `en ${v('s')} = ${n(it.nodos[i], it.pasoS < 0.1 ? 2 : 1)} m` : (it.tramos.length > 1 ? `en el tramo ${i + 1}` : 'en la altura del rectángulo');
      return { bien: false, paso: 'forma', texto: `Revisa la gráfica ${donde}: usa los datos del enunciado.` };
    }
    if (!isFinite(t.W)) return { bien: false, paso: 'W', texto: 'Escribe el trabajo.' };
    const cerca = (x, y) => Math.abs(x - y) <= 0.02 * Math.abs(y) + 1e-9;
    if (cerca(t.W, Wc)) return { bien: true, texto: resolucion3(it) };
    const er = (it.errores || []).find(e => cerca(t.W, e.W));
    if (er) return { bien: false, paso: 'W', texto: er.texto };
    if (cerca(-t.W, Wc)) return { bien: false, paso: 'W', texto: 'Revisa el signo del trabajo: es el del área (por debajo del eje, negativo).' };
    return { bien: false, paso: 'W', texto: 'El trabajo es el área entre la gráfica y el eje: divídela en rectángulos y triángulos.' };
  }
  const resolucion3 = (it) => `${it.explicacion}<br>${v('W')} = <b>${n3(W3(it))} J</b>`;

  const RETOS = [
    { nombre: 'Dibuja el Sankey', items: R1 },
    { nombre: 'Barras de energía', items: R2 },
    { nombre: 'Trabajo como área', items: R3 }
  ];
  const api = { RETOS, ETQ, NOMB, corregir1, corregir2, corregir3, resolucion1, resolucion2, resolucion3, rend1, util1, paso1, paso2, area3, W3, nPuntos3, texto1, r3, n3 };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else raiz.ConstruirEnergia = api;
})(this);
