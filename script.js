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

  // The old floating particles, repurposed: stars that twinkle in the sky, dark mode only.
  // CSS hides the layer in light mode and for reduced motion, so only build it when it shows.
  var sky = document.querySelector('.hero__stars');
  var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  function buildStars() {
    if (!sky || sky.childElementCount || lightScheme.matches || reducedMotion.matches) return;
    var stars = document.createDocumentFragment();
    for (var i = 0; i < 40; i++) {
      var star = document.createElement('span');
      var size = 1 + Math.random() * 1.5;
      var cycle = 3 + Math.random() * 5;
      star.className = 'star';
      star.style.left = Math.random() * 100 + '%';
      star.style.top = Math.random() * 100 + '%';
      star.style.width = star.style.height = size.toFixed(1) + 'px';
      star.style.setProperty('--twinkle', cycle.toFixed(2) + 's');
      star.style.setProperty('--twinkle-delay', (-Math.random() * cycle).toFixed(2) + 's');
      stars.appendChild(star);
    }
    sky.appendChild(stars);
  }

  buildStars();
  lightScheme.addEventListener('change', buildStars);
})();
