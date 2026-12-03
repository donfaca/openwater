/* Carga ow-socios.js SIEMPRE en su última versión: le agrega la hora al pedido, así ni el navegador ni la caché de GitHub Pages
   (que guarda los archivos unos 10 minutos) muestran una copia vieja. Este archivito casi no cambia: lo que se actualiza es ow-socios.js. */
(function () {
  var s = document.createElement('script');
  s.src = './ow-socios.js?t=' + Date.now();
  s.async = false;
  (document.head || document.documentElement).appendChild(s);
})();
