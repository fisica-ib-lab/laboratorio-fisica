/* Catálogo del laboratorio.
   Añadir una simulación = crear su carpeta en sims/ y añadir una entrada en «simulaciones».
   «ns: true» marca un subtema que es entero de NS. */

window.CATALOGO = {
  temas: [
    { codigo: "A", nombre: "Espacio, tiempo y movimiento", subtemas: [
      { codigo: "A.1", nombre: "Cinemática" },
      { codigo: "A.2", nombre: "Fuerzas y cantidad de movimiento" },
      { codigo: "A.3", nombre: "Trabajo, energía y potencia" },
      { codigo: "A.4", nombre: "Movimiento de cuerpos rígidos", ns: true },
      { codigo: "A.5", nombre: "Relatividad galileana y especial", ns: true }
    ]},
    { codigo: "B", nombre: "La perspectiva de partículas de la materia", subtemas: [
      { codigo: "B.1", nombre: "Transferencia de energía térmica" },
      { codigo: "B.2", nombre: "Efecto invernadero" },
      { codigo: "B.3", nombre: "Leyes de los gases" },
      { codigo: "B.4", nombre: "Termodinámica", ns: true },
      { codigo: "B.5", nombre: "Corriente y circuitos" }
    ]},
    { codigo: "C", nombre: "Ondas", subtemas: [
      { codigo: "C.1", nombre: "Movimiento armónico simple" },
      { codigo: "C.2", nombre: "Modelo de onda" },
      { codigo: "C.3", nombre: "Fenómenos ondulatorios" },
      { codigo: "C.4", nombre: "Ondas estacionarias y resonancia" },
      { codigo: "C.5", nombre: "Efecto Doppler" }
    ]},
    { codigo: "D", nombre: "Campos", subtemas: [
      { codigo: "D.1", nombre: "Campos gravitatorios" },
      { codigo: "D.2", nombre: "Campos eléctricos y magnéticos" },
      { codigo: "D.3", nombre: "Movimiento en campos electromagnéticos" },
      { codigo: "D.4", nombre: "Inducción", ns: true }
    ]},
    { codigo: "E", nombre: "Física nuclear y cuántica", subtemas: [
      { codigo: "E.1", nombre: "Estructura del átomo" },
      { codigo: "E.2", nombre: "Física cuántica", ns: true },
      { codigo: "E.3", nombre: "Desintegración radiactiva" },
      { codigo: "E.4", nombre: "Fisión" },
      { codigo: "E.5", nombre: "Fusión y estrellas" }
    ]}
  ],

  simulaciones: [
    {
      subtema: "A.1",
      titulo: "Un movimiento, tres gráficas",
      descripcion: "Explora el movimiento de un carrito y sus gráficas posición–tiempo, velocidad–tiempo y aceleración–tiempo; construye tu propio movimiento y practica con ejercicios que se corrigen al momento.",
      ficha: "A.1 · Ficha 1.3.4–1.3.6",
      ruta: "sims/A.1-tres-graficas/",
      miniatura: "sims/A.1-tres-graficas/miniatura.svg",
      palabras: "gráficas posición desplazamiento velocidad aceleración pendiente área carrito cinemática"
    },
    {
      subtema: "A.1",
      titulo: "Movimiento de proyectiles",
      descripcion: "Lanza una bola con un lanzador de laboratorio: componentes de la velocidad, tiempo de vuelo, alcance y altura máxima. Acierta al blanco y practica con ejercicios que se corrigen al momento.",
      ficha: "A.1 · Proyectiles",
      ruta: "sims/A.1-proyectiles/",
      miniatura: "sims/A.1-proyectiles/miniatura.svg",
      palabras: "proyectil proyectiles lanzamiento horizontal oblicuo parabólico tiro componentes alcance altura máxima tiempo de vuelo resistencia del aire cinemática"
    },
    {
      subtema: "A.1",
      titulo: "Ecuaciones del movimiento y caída libre",
      descripcion: "Suelta una bola o lánzala hacia arriba y mira cómo se cumplen las ecuaciones con aceleración uniforme en cada instante. Con puerta fotoeléctrica y huellas cada décima de segundo.",
      ficha: "A.1 · Aceleración uniforme",
      ruta: "sims/A.1-caida-libre/",
      miniatura: "sims/A.1-caida-libre/miniatura.svg",
      palabras: "caída libre lanzamiento vertical ecuaciones movimiento aceleración uniforme gravedad g suvat puerta fotoeléctrica cinemática"
    },
    {
      subtema: "A.2",
      titulo: "Diagramas de cuerpo libre y segunda ley",
      descripcion: "Siete montajes de laboratorio con sus fuerzas a escala: bloque tirado con un dinamómetro, plano inclinado, ascensor con balanza, máquina de Atwood, bloque con masa colgante, dos cuerdas y esfera en un líquido. Rozamiento estático y dinámico, tensión, empuje y velocidad terminal.",
      ficha: "A.2 · Leyes de Newton y fuerzas",
      ruta: "sims/A.2-fuerzas/",
      miniatura: "sims/A.2-fuerzas/miniatura.svg",
      palabras: "fuerzas leyes de newton segunda ley primera ley diagrama de cuerpo libre peso normal rozamiento estático dinámico coeficiente tensión fuerza elástica hooke dinamómetro empuje arrastre viscoso stokes velocidad terminal plano inclinado ascensor balanza atwood polea equilibrio dinámica"
    },
    {
      subtema: "A.2",
      titulo: "Choques, impulso y cantidad de movimiento",
      descripcion: "Dos carritos en un riel con sensores de fuerza: choques elásticos, inelásticos, con velcro y explosiones; rebote contra un tope. Gráficas fuerza–tiempo con el impulso como área, cantidad de movimiento total que se conserva y energía cinética antes y después.",
      ficha: "A.2 · Ficha 1.3.11–1.3.14",
      ruta: "sims/A.2-choques/",
      miniatura: "sims/A.2-choques/miniatura.svg",
      palabras: "choques colisiones cantidad de movimiento momento lineal impulso fuerza tiempo área conservación elástico inelástico explosión retroceso energía cinética rebote fuerza media airbag tercera ley carritos riel"
    },
    {
      subtema: "A.2",
      titulo: "Movimiento circular",
      descripcion: "Disco con cuerda en una mesa de aire, monedas en una plataforma giratoria, auto en una curva, péndulo cónico, círculo vertical y auto en una loma. Mira qué fuerza tira hacia el centro y qué pasa cuando no alcanza: corta la cuerda, haz deslizar la moneda o intenta completar el rizo.",
      ficha: "A.2 · Ficha 1.3.15–1.3.17",
      ruta: "sims/A.2-circular/",
      miniatura: "sims/A.2-circular/miniatura.svg",
      palabras: "movimiento circular uniforme fuerza centrípeta aceleración centrípeta velocidad angular período frecuencia rpm radián tangente centrífuga curva rozamiento plataforma giratoria moneda péndulo cónico rizo círculo vertical loma tensión normal rapidez mínima"
    },
    {
      subtema: "A.3",
      titulo: "Trabajo, energía y potencia",
      descripcion: "Un carrito en una pista con rampas y lanzador de resorte, una pelota lanzada hacia arriba y un motor que sube un carrito. Barras de energía y diagrama de Sankey en vivo, trabajo de cada fuerza, energía disipada por el rozamiento y el aire, potencia y rendimiento.",
      ficha: "A.3 · Trabajo, energía y potencia",
      ruta: "sims/A.3-energia/",
      miniatura: "sims/A.3-energia/miniatura.svg",
      palabras: "energía trabajo potencia rendimiento eficiencia sankey cinética potencial gravitatoria elástica resorte conservación energía mecánica rozamiento térmica disipada resistencia del aire motor fuerza desplazamiento área P = Fv rampa carrito"
    }
  ],

  enlaces: [
    {
      titulo: "Práctica de past papers",
      url: "https://script.google.com/macros/s/AKfycbxDHmHfbRNaGnRdTrSKG6PamDaMl_wWhwGceZfeOowrxNBUlfYSZgq5N6ZK6btmq1Oo/exec"
    }
  ]
};
