/* Promoción de lanzamiento de la plataforma de past papers (igual que Config → promo_hasta de la plataforma).
   Hasta el 31/12/2026 23:59 (hora de Lima) se ven los textos de la promoción; después, cada elemento con
   data-promo-normal vuelve solo a su texto de siempre (48 h de acceso completo). */
(function () {
  var FIN = Date.parse('2026-12-31T23:59:00-05:00');
  if (Date.now() <= FIN) return;
  var els = document.querySelectorAll('[data-promo-normal]');
  for (var i = 0; i < els.length; i++) els[i].textContent = els[i].getAttribute('data-promo-normal');
})();
