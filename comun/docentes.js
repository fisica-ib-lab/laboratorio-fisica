/* Vista de docente: solo con el enlace «?docentes» y solo mientras esa pestaña siga abierta.
   Los alumnos ven el laboratorio sin nada de docentes (pero con Past papers). */
(function () {
  // Solo dura mientras la pestaña esté abierta (sessionStorage): al cerrarla, el sitio vuelve a la vista de alumnos.
  // «?alumnos» en el enlace quita la vista de docente al instante.
  var q = location.search;
  var conEnlace = /[?&]docentes(=|&|$)/.test(q) || /\/materiales\//.test(location.pathname);
  var quitar = /[?&]alumnos?(=|&|$)/.test(q);
  try { localStorage.removeItem('ibseven-docente'); } catch (e) {}
  var docente = conEnlace;
  try {
    if (quitar) sessionStorage.removeItem('ibseven-docente');
    else if (conEnlace) sessionStorage.setItem('ibseven-docente', '1');
    docente = !quitar && (conEnlace || sessionStorage.getItem('ibseven-docente') === '1');
  } catch (e) {}
  if (docente) document.documentElement.classList.add('docente');
})();

/* Antes los enlaces a la plataforma abrían el modo invitado; desde el 28 nov 2026 todos se registran (48 h de acceso completo; hasta el 31 dic 2026, promoción: acceso completo hasta esa fecha — ver comun/promo.js). */
