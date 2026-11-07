// Shared by the landing page and the portfolio header.
(function () {
  'use strict';

  var lightScheme = window.matchMedia('(prefers-color-scheme: light)');

  // <picture> swaps the photo per color scheme but has a single alt, so keep it in step.
  var photo = document.querySelector('.hero__photo img');
  if (photo) {
    var altDark = photo.alt;
    var syncAlt = function () {
      photo.alt = lightScheme.matches ? photo.dataset.altLight : altDark;
    };
    syncAlt();
    lightScheme.addEventListener('change', syncAlt);
  }
})();
