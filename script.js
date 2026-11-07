// Site behavior: theme, theme toggle, hero photo, stars and the landing-to-portfolio collapse.
// Section behavior follows in the second block.
(function () {
  'use strict';

  var root = document.documentElement;
  var systemLight = window.matchMedia('(prefers-color-scheme: light)');
  var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  var photo = document.querySelector('.hero__photo img');

  /* ---------- Theme ----------
     The inline script in <head> picks the first theme. A choice made with the toggle is saved;
     until then the page follows the device setting, live. */
  function currentTheme() { return root.dataset.theme === 'light' ? 'light' : 'dark'; }

  function savedTheme() {
    try {
      var theme = localStorage.getItem('theme');
      return theme === 'light' || theme === 'dark' ? theme : null;
    } catch (e) { return null; }
  }

  function applyTheme(theme) {
    root.dataset.theme = theme;
    window.themeMedia(document);
    document.querySelectorAll('meta[name="theme-color"]').forEach(function (meta) {
      meta.content = theme === 'light' ? '#EEF2EE' : '#0F181B';
    });
    syncAlt();
    buildStars();
    syncToggle();
  }

  // <picture> swaps the photo per theme but has a single alt, so keep it in step.
  var altDark = photo ? photo.alt : '';
  function syncAlt() {
    if (photo) photo.alt = currentTheme() === 'light' ? photo.dataset.altLight : altDark;
  }

  // The old floating particles, repurposed: stars that twinkle in the sky, dark mode only.
  // CSS hides the layer in light mode and for reduced motion, so only build it when it shows.
  var sky = document.querySelector('.hero__stars');

  function buildStars() {
    if (!sky || sky.childElementCount || currentTheme() === 'light' || reducedMotion.matches) return;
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

  /* ---------- Theme toggle: a Liquid Glass switch. Tap it, press Space, or drag the knob. ---------- */
  var toggle = document.getElementById('themeToggle');
  var KNOB_TRAVEL = 30; // px, matches the CSS

  function syncToggle() {
    if (!toggle) return;
    toggle.setAttribute('aria-checked', String(currentTheme() === 'dark'));
    delete toggle.dataset.target;
  }

  // Start loading the other theme's photo when the visitor reaches for the toggle, so the swap
  // doesn't flash. A detached copy of the <picture> picks the right size for this screen.
  var warmedFor = null;
  var warmedCopy = null;
  function warmOtherPhoto() {
    var other = currentTheme() === 'light' ? 'dark' : 'light';
    if (!photo || warmedFor === other) return;
    warmedFor = other;
    warmedCopy = photo.parentNode.cloneNode(true);
    warmedCopy.querySelectorAll('source[data-theme]').forEach(function (source) {
      source.media = source.dataset.theme === other ? (source.dataset.media || 'all') : 'not all';
    });
    warmedCopy.querySelector('img').removeAttribute('fetchpriority');
  }

  // Resolves once the hero has loaded its new photo, or after 700ms at most.
  function photoSettled() {
    return new Promise(function (resolve) {
      if (!photo) { resolve(); return; }
      var timer = setTimeout(done, 700);
      function done() {
        clearTimeout(timer);
        photo.removeEventListener('load', done);
        photo.removeEventListener('error', done);
        resolve();
      }
      photo.addEventListener('load', done);
      photo.addEventListener('error', done);
    });
  }

  function chooseTheme(theme) {
    try { localStorage.setItem('theme', theme); } catch (e) {}
    toggle.dataset.target = theme; // the knob slides right away
    toggle.setAttribute('aria-checked', String(theme === 'dark'));
    if (!document.startViewTransition || reducedMotion.matches) {
      applyTheme(theme);
      return;
    }
    // Let the knob land, then cross-fade the whole page into the other theme.
    setTimeout(function () {
      document.startViewTransition(function () {
        var settled = photoSettled();
        applyTheme(theme);
        return settled;
      });
    }, 260);
  }

  if (toggle) {
    var drag = null;
    var ignoreClick = false;

    toggle.addEventListener('pointerenter', warmOtherPhoto);
    toggle.addEventListener('focus', warmOtherPhoto);

    toggle.addEventListener('pointerdown', function (event) {
      if (event.button !== 0) return;
      warmOtherPhoto();
      drag = {
        id: event.pointerId,
        startX: event.clientX,
        from: toggle.getAttribute('aria-checked') === 'true' ? KNOB_TRAVEL : 0,
        x: null
      };
      toggle.classList.add('is-pressed'); // the knob turns into a clear lens
      toggle.setPointerCapture(event.pointerId);
    });

    toggle.addEventListener('pointermove', function (event) {
      if (!drag || event.pointerId !== drag.id) return;
      var dx = event.clientX - drag.startX;
      if (drag.x === null && Math.abs(dx) < 4) return;
      drag.x = Math.max(0, Math.min(KNOB_TRAVEL, drag.from + dx));
      toggle.classList.add('is-dragging');
      toggle.style.setProperty('--drag-x', drag.x + 'px');
    });

    var release = function (event) {
      if (!drag || event.pointerId !== drag.id) return;
      var x = drag.x;
      drag = null;
      toggle.classList.remove('is-pressed', 'is-dragging');
      toggle.style.removeProperty('--drag-x');
      if (x === null) return; // a tap: the click handler toggles
      // A drag: the side the knob was let go on wins, and the click that follows is ignored.
      ignoreClick = true;
      setTimeout(function () { ignoreClick = false; }, 0);
      var theme = x > KNOB_TRAVEL / 2 ? 'dark' : 'light';
      if (theme !== currentTheme()) chooseTheme(theme);
    };
    toggle.addEventListener('pointerup', release);
    toggle.addEventListener('pointercancel', release);

    toggle.addEventListener('click', function () {
      if (ignoreClick) return;
      chooseTheme(toggle.getAttribute('aria-checked') === 'true' ? 'light' : 'dark');
    });
  }

  // Decorative grain loads once everything that matters has.
  var showGrain = function () { root.classList.add('grain-ready'); };
  if (document.readyState === 'complete') showGrain();
  else window.addEventListener('load', function () { setTimeout(showGrain, 0); });

  applyTheme(currentTheme());
  systemLight.addEventListener('change', function () {
    if (!savedTheme()) applyTheme(systemLight.matches ? 'light' : 'dark');
  });

  /* ---------- Landing collapse ---------- */
  // The hero is sticky inside .hero-scroller. While the page scrolls from 0 to `span`, the hero
  // stays pinned and shrinks from the landing height to the portfolio header height, so the
  // sections rise flush with its bottom edge. Afterwards it scrolls away like a normal header.
  var scroller = document.querySelector('.hero-scroller');
  if (scroller) {
    var hero = scroller.querySelector('.combo-hero');
    var probe = scroller.querySelector('.svh-probe');
    var landingLayer = hero.querySelector('.hero-layer--landing');
    var portfolioLayer = hero.querySelector('.hero-layer--portfolio');
    var intro = portfolioLayer.querySelector('.portfolio-intro');
    var navSlot = portfolioLayer.querySelector('.site-nav-slot');
    var landingHeight = 0;
    var headerHeight = 0;
    var span = 160;
    var collapsed = null;
    var ticking = false;

    var measure = function () {
      var svh = probe.offsetHeight;
      landingHeight = Math.max(svh, 560);
      // The portfolio header band, or taller if its text needs the room (narrow phones).
      var band = Math.min(Math.max(460, svh * 0.78), 680);
      var style = getComputedStyle(intro);
      var content = parseFloat(style.paddingTop) + parseFloat(style.paddingBottom) +
        (parseFloat(style.rowGap) || 0) * (intro.children.length - 1);
      Array.prototype.forEach.call(intro.children, function (child) { content += child.offsetHeight; });
      headerHeight = Math.ceil(Math.max(band, navSlot.offsetHeight + content));
      // At least 160px of scroll for the cross-fade, even when there is little to collapse.
      span = Math.max(landingHeight - headerHeight, 160);
      scroller.style.setProperty('--scroller-h', span + headerHeight + 'px');
      scroller.style.setProperty('--collapse-end', span + 'px');
      update();
    };

    var update = function () {
      var y = Math.max(0, window.scrollY);
      var height = Math.max(headerHeight, span + headerHeight - y);
      var progress = Math.min(1, y / span);
      hero.style.setProperty('--hero-h', height + 'px');
      hero.style.setProperty('--landing-h', Math.min(height, landingHeight) + 'px');
      hero.style.setProperty('--p', progress.toFixed(4));
      // Only one layer is interactive and exposed to assistive tech at a time.
      var isCollapsed = progress >= 0.5;
      if (isCollapsed !== collapsed) {
        collapsed = isCollapsed;
        landingLayer.inert = isCollapsed;
        portfolioLayer.inert = !isCollapsed;
      }
    };

    window.addEventListener('scroll', function () {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () { ticking = false; update(); });
    }, { passive: true });
    window.addEventListener('resize', measure);
    if (document.fonts) document.fonts.ready.then(measure);
    measure();

    // The scroller only has its final height now, so land on a deep-linked section again.
    if (location.hash.length > 1) {
      var target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
      if (target) target.scrollIntoView({ behavior: 'instant' });
    }
  }
})();

// Portfolio sections: sticky nav, phone menu, project modals, video facades,
// resume viewer and the copy-email link.
(function () {
  'use strict';

  var motion = window.matchMedia('(prefers-reduced-motion: no-preference)').matches;
  var EASE_OUT_CUBIC = 'cubic-bezier(.215, .61, .355, 1)';
  var EASE_OUT_QUAD = 'cubic-bezier(.25, .46, .45, .94)';
  var EASE_IN_CUBIC = 'cubic-bezier(.55, .055, .675, .19)';

  /* ---------- Scroll reveals: once per element ---------- */
  function animateIn(el, from, duration, easing, delay) {
    el.animate([from, { opacity: 1, transform: 'none' }], {
      duration: duration,
      easing: easing,
      delay: delay || 0,
      fill: 'backwards'
    });
  }

  function stagger(items, from, duration, easing, start, step) {
    items.forEach(function (item, index) {
      animateIn(item, from, duration, easing, start + index * step);
    });
  }

  var reveals = {
    'section-title': function (el) {
      animateIn(el, { opacity: 0, transform: 'translateY(12px)' }, 350, EASE_OUT_CUBIC);
    },
    'contact__body': function (el) {
      animateIn(el, { opacity: 0, transform: 'translateY(12px)' }, 350, EASE_OUT_CUBIC);
    },
    'exp-card': function (el) {
      animateIn(el, { opacity: 0, transform: 'translateX(-20px)' }, 400, EASE_OUT_CUBIC);
      stagger(el.querySelectorAll('.exp-card__bullets li'), { opacity: 0, transform: 'translateX(-10px)' }, 300, EASE_OUT_QUAD, 120, 30);
    },
    'project-card': function (el) {
      animateIn(el, { opacity: 0, transform: 'translateY(20px) scale(.98)' }, 350, EASE_OUT_CUBIC);
      stagger(el.querySelectorAll('.tag'), { opacity: 0, transform: 'scale(.85)' }, 250, EASE_OUT_CUBIC, 200, 30);
    },
    'skill-card': function (el) {
      animateIn(el, { opacity: 0, transform: 'translateY(15px)' }, 350, EASE_OUT_CUBIC);
      stagger(el.querySelectorAll('.chip'), { opacity: 0, transform: 'scale(.92)' }, 250, EASE_OUT_CUBIC, 150, 20);
    }
  };

  if (motion) {
    var revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var el = entry.target;
        revealObserver.unobserve(el);
        el.classList.add('is-in');
        reveals[el.dataset.reveal](el);
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -30px 0px' });

    Object.keys(reveals).forEach(function (name) {
      document.querySelectorAll('.' + name).forEach(function (el) {
        el.dataset.reveal = name;
        revealObserver.observe(el);
      });
    });
  }

  /* ---------- Sticky nav ---------- */
  var hero = document.querySelector('.combo-hero');
  var nav = document.getElementById('siteNav');

  new IntersectionObserver(function (entries) {
    var stuck = !entries[0].isIntersecting;
    nav.classList.toggle('is-stuck', stuck);
    if (stuck && motion) {
      nav.animate([{ transform: 'translateY(-100%)' }, { transform: 'none' }], { duration: 200, easing: EASE_OUT_CUBIC });
    }
  }).observe(hero);

  /* ---------- Phone menu ---------- */
  var navToggle = document.getElementById('navToggle');

  function setMenu(open) {
    nav.classList.toggle('is-open', open);
    navToggle.setAttribute('aria-expanded', String(open));
    navToggle.setAttribute('aria-label', open ? 'Close menu' : 'Menu');
  }

  navToggle.addEventListener('click', function () {
    setMenu(navToggle.getAttribute('aria-expanded') !== 'true');
  });

  nav.addEventListener('click', function (event) {
    if (event.target.closest('.nav-link')) setMenu(false);
  });

  document.addEventListener('click', function (event) {
    if (!nav.contains(event.target)) setMenu(false);
  });

  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && navToggle.getAttribute('aria-expanded') === 'true') {
      setMenu(false);
      navToggle.focus();
    }
  });

  /* ---------- Video facades: nothing loads from YouTube until a click ---------- */
  var activeVideos = [];

  function playVideo(facade) {
    var iframe = document.createElement('iframe');
    iframe.src = 'https://www.youtube-nocookie.com/embed/' + facade.dataset.video + '?autoplay=1';
    iframe.title = facade.dataset.title;
    iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
    iframe.referrerPolicy = 'strict-origin-when-cross-origin';
    iframe.allowFullscreen = true;
    facade.replaceWith(iframe);
    activeVideos.push({ iframe: iframe, facade: facade });
    iframe.focus();
  }

  function stopVideos() {
    activeVideos.forEach(function (video) { video.iframe.replaceWith(video.facade); });
    activeVideos = [];
  }

  document.querySelectorAll('.video-facade').forEach(function (facade) {
    facade.addEventListener('click', function () { playVideo(facade); });
  });

  /* ---------- Project modals ---------- */
  var openDialog = null;
  var openerButton = null;
  var closing = false;

  function lockScroll() {
    var scrollbar = window.innerWidth - document.documentElement.clientWidth;
    document.documentElement.classList.add('modal-open');
    document.body.style.paddingRight = scrollbar ? scrollbar + 'px' : '';
  }

  function unlockScroll() {
    document.documentElement.classList.remove('modal-open');
    document.body.style.paddingRight = '';
  }

  function openModal(dialog, opener) {
    if (openDialog) return;
    stopVideos();
    openDialog = dialog;
    openerButton = opener;
    lockScroll();
    dialog.showModal();
    dialog.scrollTop = 0;
    if (motion) {
      var panel = dialog.querySelector('.modal__panel');
      dialog.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 180, easing: EASE_OUT_QUAD });
      animateIn(panel, { opacity: 0, transform: 'translateY(15px) scale(.95)' }, 250, EASE_OUT_CUBIC, 30);
    }
  }

  function closeModal() {
    if (!openDialog || closing) return;
    var dialog = openDialog;
    if (!motion) {
      dialog.close();
      return;
    }
    closing = true;
    var panel = dialog.querySelector('.modal__panel');
    var exits = [
      dialog.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, easing: EASE_IN_CUBIC, fill: 'forwards' }),
      panel.animate([
        { opacity: 1, transform: 'none' },
        { opacity: 0, transform: 'translateY(15px) scale(.95)' }
      ], { duration: 180, easing: EASE_IN_CUBIC, fill: 'forwards' })
    ];
    Promise.all(exits.map(function (exit) { return exit.finished; })).then(function () {
      dialog.close();
      exits.forEach(function (exit) { exit.cancel(); });
    });
  }

  // Runs for every way a dialog can close, including the browser's own Esc handling.
  function onDialogClosed() {
    closing = false;
    stopVideos();
    unlockScroll();
    openDialog = null;
    if (openerButton) openerButton.focus();
    openerButton = null;
  }

  function focusableIn(dialog) {
    return Array.prototype.filter.call(
      dialog.querySelectorAll('a[href], button:not([disabled]), iframe, [tabindex]:not([tabindex="-1"])'),
      function (el) { return el.offsetParent !== null; }
    );
  }

  document.querySelectorAll('.project-card__open').forEach(function (button) {
    button.addEventListener('click', function () {
      openModal(document.getElementById(button.dataset.modal), button);
    });
  });

  document.querySelectorAll('.modal').forEach(function (dialog) {
    dialog.addEventListener('close', onDialogClosed);

    dialog.addEventListener('cancel', function (event) {
      event.preventDefault();
      closeModal();
    });

    // The dialog element itself is the backdrop; the panel covers the rest.
    dialog.addEventListener('click', function (event) {
      if (event.target === dialog) closeModal();
    });

    dialog.querySelector('.modal__close').addEventListener('click', closeModal);

    // Keep Tab inside the panel instead of letting it reach the browser's own UI.
    dialog.addEventListener('keydown', function (event) {
      if (event.key !== 'Tab') return;
      var items = focusableIn(dialog);
      if (!items.length) return;
      var first = items[0];
      var last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    });
  });

  /* ---------- Resume viewer ---------- */
  var resumeToggle = document.getElementById('resumeToggle');
  var resumeViewer = document.getElementById('resumeViewer');

  var resumeAnimation = null;

  resumeToggle.addEventListener('click', function () {
    var open = resumeToggle.getAttribute('aria-expanded') === 'true';
    if (resumeAnimation) resumeAnimation.cancel();

    if (open) {
      if (motion) {
        resumeAnimation = resumeViewer.animate(
          [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-10px)' }],
          { duration: 250, easing: EASE_IN_CUBIC, fill: 'forwards' }
        );
        var closingAnimation = resumeAnimation;
        closingAnimation.onfinish = function () {
          resumeViewer.hidden = true;
          closingAnimation.cancel();
        };
      } else {
        resumeViewer.hidden = true;
      }
    } else {
      var frame = resumeViewer.querySelector('iframe');
      if (!frame.getAttribute('src')) frame.src = frame.dataset.src;
      resumeViewer.hidden = false;
      if (motion) {
        resumeAnimation = resumeViewer.animate(
          [{ opacity: 0, transform: 'translateY(-10px)' }, { opacity: 1, transform: 'none' }],
          { duration: 300, easing: EASE_OUT_CUBIC }
        );
      }
      setTimeout(function () {
        resumeViewer.scrollIntoView({ behavior: motion ? 'smooth' : 'auto', block: 'center' });
      }, motion ? 200 : 0);
    }

    resumeToggle.setAttribute('aria-expanded', String(!open));
    resumeToggle.textContent = open ? 'Resume (PDF)' : 'Hide resume';
  });

  /* ---------- Copy email ---------- */
  var emailLink = document.getElementById('emailLink');
  var emailStatus = document.getElementById('emailStatus');
  var emailAddress = emailLink.textContent;
  var emailTimer = null;

  // navigator.clipboard only exists on secure origins, so plain http needs the fallback.
  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).catch(function () { return legacyCopy(text); });
    }
    return legacyCopy(text);
  }

  function legacyCopy(text) {
    return new Promise(function (resolve, reject) {
      var area = document.createElement('textarea');
      area.value = text;
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      var copied = document.execCommand('copy');
      area.remove();
      if (copied) resolve(); else reject(new Error('copy failed'));
    });
  }

  emailLink.addEventListener('click', function (event) {
    event.preventDefault();
    copyText(emailAddress).then(function () {
      emailLink.textContent = 'Copied!';
      emailLink.classList.add('is-copied');
      emailStatus.textContent = 'Email address copied';
      clearTimeout(emailTimer);
      emailTimer = setTimeout(function () {
        emailLink.textContent = emailAddress;
        emailLink.classList.remove('is-copied');
        emailStatus.textContent = '';
      }, 1500);
    }).catch(function () {
      // Copying isn't possible here, so fall back to the mail app.
      window.location.href = emailLink.href;
    });
  });
})();
