// Site behavior: theme, theme toggle, hero photo, stars, the landing-to-portfolio morph and the header colors.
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

  /* ---------- Landing and portfolio views ----------
     The landing fills the screen and doesn't scroll. A click anywhere on it, apart from its real
     links, morphs it into the portfolio: the photo shrinks into the header, the landing name glides
     into the portfolio title and the sections rise in below. Nothing reloads. The URL gains
     #portfolio, so Back (and the logo) morph back to the landing. */
  var hero = document.querySelector('.combo-hero');
  var nav = document.getElementById('siteNav');
  if (hero && nav) {
    var MORPH_MS = 850; // matches --morph-duration and --morph-ease in the CSS
    var MORPH_EASE = 'cubic-bezier(.65, 0, .25, 1)';
    var landingLayer = hero.querySelector('.hero-layer--landing');
    var landingName = hero.querySelector('.landing__name');
    var introName = hero.querySelector('.portfolio-intro h1');
    var morphing = false;

    var inPortfolio = function () { return root.classList.contains('is-portfolio'); };
    var hashWantsPortfolio = function () { return location.hash.length > 1 && location.hash !== '#top'; };

    // Position (relative to the header) and font size, for gliding one name onto the other.
    var place = function (el) {
      var r = el.getBoundingClientRect();
      var h = hero.getBoundingClientRect();
      return { x: r.left - h.left, y: r.top - h.top, size: parseFloat(getComputedStyle(el).fontSize) };
    };

    var glide = function (from, to) {
      var a = place(from);
      var b = place(to);
      var timing = { duration: MORPH_MS, easing: MORPH_EASE };
      return [
        from.animate([
          { transform: 'none' },
          { transform: 'translate(' + (b.x - a.x) + 'px, ' + (b.y - a.y) + 'px) scale(' + b.size / a.size + ')' }
        ], timing),
        from.animate([{ opacity: 1 }, { opacity: 1, offset: .2 }, { opacity: 0, offset: .5 }, { opacity: 0 }], MORPH_MS),
        to.animate([
          { transform: 'translate(' + (a.x - b.x) + 'px, ' + (a.y - b.y) + 'px) scale(' + a.size / b.size + ')' },
          { transform: 'none' }
        ], timing),
        to.animate([{ opacity: 0 }, { opacity: 0, offset: .42 }, { opacity: 1, offset: .72 }, { opacity: 1 }], MORPH_MS)
      ];
    };

    var scrollToTop = function () {
      return new Promise(function (resolve) {
        if (window.scrollY < 1) { resolve(); return; }
        window.scrollTo({ top: 0, behavior: reducedMotion.matches ? 'auto' : 'smooth' });
        var started = performance.now();
        (function wait() {
          if (window.scrollY < 1 || performance.now() - started > 1500) resolve();
          else requestAnimationFrame(wait);
        })();
      });
    };

    var setView = function (portfolio) {
      if (morphing || portfolio === inPortfolio()) return Promise.resolve();
      var outgoing = portfolio ? landingLayer : hero.querySelector('.hero-layer--portfolio');
      var focusFollows = outgoing.contains(document.activeElement) || nav.contains(document.activeElement);
      var swap = function () {
        root.classList.toggle('is-portfolio', portfolio);
        root.classList.toggle('is-landing', !portfolio);
        if (focusFollows) (portfolio ? introName : landingName).focus({ preventScroll: true });
        updateNav();
      };

      if (reducedMotion.matches || !hero.animate) {
        swap();
        return Promise.resolve();
      }

      morphing = true;
      var fromHeight = hero.offsetHeight;
      root.classList.add('is-morphing'); // both views laid out and visible while they cross
      var names = portfolio ? glide(landingName, introName) : glide(introName, landingName);
      swap();
      var toHeight = hero.offsetHeight;
      var animations = names.concat(hero.animate(
        [{ height: fromHeight + 'px' }, { height: toHeight + 'px' }],
        { duration: MORPH_MS, easing: MORPH_EASE }
      ));
      // A short landing (phone landscape) may have been scrolled; settle at the top with the morph.
      if (portfolio && window.scrollY > 0) window.scrollTo({ top: 0, behavior: 'smooth' });

      return Promise.all(animations.map(function (animation) { return animation.finished; })).then(function () {
        root.classList.remove('is-morphing');
        morphing = false;
        updateNav();
      });
    };

    var openPortfolio = function () {
      if (morphing || inPortfolio()) return;
      history.pushState(null, '', '#portfolio');
      setView(true);
    };

    var openLanding = function () {
      if (morphing || !inPortfolio()) return;
      history.pushState(null, '', location.pathname + location.search);
      scrollToTop().then(function () { setView(false); });
    };

    hero.addEventListener('click', function (event) {
      if (inPortfolio() || !landingLayer.contains(event.target)) return;
      var control = event.target.closest('a, button');
      if (control && !control.hasAttribute('data-morph')) return; // Resume, LinkedIn, GitHub open as links
      if (control) {
        if (event.metaKey || event.ctrlKey || event.shiftKey) return;
        event.preventDefault();
      } else if (String(window.getSelection())) {
        return; // selecting text isn't a click to move on
      }
      openPortfolio();
    });

    nav.querySelector('.site-nav__home').addEventListener('click', function (event) {
      if (event.metaKey || event.ctrlKey || event.shiftKey) return;
      event.preventDefault();
      openLanding();
    });

    // Back and Forward: morph to whichever view the URL now asks for, then find the section.
    window.addEventListener('popstate', function () {
      var portfolio = hashWantsPortfolio();
      if (portfolio === inPortfolio()) return;
      var section = portfolio && location.hash !== '#portfolio' &&
        document.getElementById(decodeURIComponent(location.hash.slice(1)));
      (portfolio ? setView(true) : scrollToTop().then(function () { return setView(false); })).then(function () {
        if (section) section.scrollIntoView({ behavior: reducedMotion.matches ? 'auto' : 'smooth' });
      });
    });

    /* ---------- Header colors ----------
       --over: 1 while the photo is behind the nav, 0 once the page is. --tone per group (and
       --bar-tone for the glass): how light the text should be for the patch of photo behind it. */
    var navTicking = false;
    var compact = null;
    var lastOver = null;
    var toneGroups = ['.site-nav__home', '.site-nav__links', '.site-nav__toggle'].map(function (selector) {
      return { el: nav.querySelector(selector), tone: null, cloud: null };
    });

    // A 64px-wide copy of the photo on screen, as relative luminance per pixel. Rebuilt whenever
    // the photo changes (theme, orientation); the file is same-origin, so the canvas is readable.
    var shade = null;
    var linear = [];
    for (var v = 0; v < 256; v++) {
      var c = v / 255;
      linear[v] = c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    }

    var readPhoto = function () {
      var src = photo && photo.complete && photo.naturalWidth ? photo.currentSrc : null;
      if (!src) return null;
      if (shade && shade.src === src) return shade;
      var cols = 64;
      var rows = Math.max(8, Math.round(cols * photo.naturalHeight / photo.naturalWidth));
      try {
        var canvas = document.createElement('canvas');
        canvas.width = cols;
        canvas.height = rows;
        var context = canvas.getContext('2d', { willReadFrequently: true });
        context.drawImage(photo, 0, 0, cols, rows);
        var px = context.getImageData(0, 0, cols, rows).data;
        var lum = new Float32Array(cols * rows);
        for (var i = 0; i < lum.length; i++) {
          lum[i] = 0.2126 * linear[px[i * 4]] + 0.7152 * linear[px[i * 4 + 1]] + 0.0722 * linear[px[i * 4 + 2]];
        }
        shade = { src: src, cols: cols, rows: rows, lum: lum };
      } catch (e) {
        shade = null;
      }
      return shade;
    };

    // Luminance of every sampled photo pixel behind a box on screen, following object-fit: cover
    // and the header's object-position. Null when none of the photo is behind it.
    var photoBehind = function (box, heroBox, map) {
      var top = Math.max(box.top, heroBox.top);
      var bottom = Math.min(box.bottom, heroBox.bottom);
      if (bottom <= top || box.right <= box.left) return null;
      var nw = photo.naturalWidth;
      var nh = photo.naturalHeight;
      var scale = Math.max(heroBox.width / nw, heroBox.height / nh);
      var heroStyle = getComputedStyle(hero);
      var posA = parseFloat(heroStyle.getPropertyValue('--pos-a')) / 100;
      var posB = parseFloat(heroStyle.getPropertyValue('--pos-b')) / 100;
      var p = parseFloat(heroStyle.getPropertyValue('--p')) || 0;
      var offsetX = (heroBox.width - nw * scale) / 2;
      var offsetY = (heroBox.height - nh * scale) * (posA + (posB - posA) * p);
      var col = function (x) { return Math.min(map.cols - 1, Math.max(0, Math.floor((x - heroBox.left - offsetX) / scale / nw * map.cols))); };
      var row = function (y) { return Math.min(map.rows - 1, Math.max(0, Math.floor((y - heroBox.top - offsetY) / scale / nh * map.rows))); };
      var values = [];
      for (var r = row(top), r1 = row(bottom); r <= r1; r++) {
        for (var k = col(box.left), k1 = col(box.right); k <= k1; k++) values.push(map.lum[r * map.cols + k]);
      }
      return values;
    };

    // Light or dark text, never a blend (a mid-gray reads on nothing). Each candidate is scored
    // by its contrast against the worst 10% of the photo behind it; the current one keeps its
    // place unless the other is clearly better, so a patch on the edge doesn't flicker.
    var LIGHT_TEXT = 0.83; // relative luminance of #E6ECEE
    var DARK_TEXT = 0.013; // #13201F
    var toneFor = function (values, current) {
      values.sort(function (x, y) { return x - y; });
      var darkest = values[Math.floor(values.length * 0.1)];
      var brightest = values[Math.ceil(values.length * 0.9) - 1];
      var light = (LIGHT_TEXT + 0.05) / (brightest + 0.05);
      var dark = (darkest + 0.05) / (DARK_TEXT + 0.05);
      if (current === '1' && light * 1.15 > dark) return '1';
      if (current === '0' && dark * 1.15 > light) return '0';
      return light >= dark ? '1' : '0';
    };

    // How strong a cloud behind the text has to be for about 5:1 against the worst 10% of the
    // photo (values already sorted by toneFor). The cloud's middle, where the text sits, is
    // roughly 70% opaque.
    var cloudFor = function (values, tone) {
      var need;
      if (tone === '1') {
        var brightest = values[Math.ceil(values.length * 0.9) - 1];
        need = brightest > 0.126 ? 1 - 0.126 / brightest : 0;
      } else {
        var darkest = values[Math.floor(values.length * 0.1)];
        need = darkest < 0.265 ? (0.265 - darkest) / (1 - darkest) : 0;
      }
      return Math.min(1, need / 0.7).toFixed(2);
    };

    var updateTones = function () {
      var map = readPhoto();
      if (!map) return;
      var heroBox = hero.getBoundingClientRect();
      var navBox = nav.getBoundingClientRect();
      var sum = 0;
      var count = 0;
      toneGroups.forEach(function (group) {
        if (!group.el || !group.el.getClientRects().length) return;
        var r = group.el.getBoundingClientRect();
        // The group's own width, the nav bar's height: the glow reaches a little past the text.
        var values = photoBehind({ left: r.left - 8, right: r.right + 8, top: navBox.top + 4, bottom: navBox.bottom - 4 }, heroBox, map);
        if (!values) return;
        var tone = toneFor(values, group.tone);
        sum += +tone;
        count++;
        if (tone !== group.tone) {
          group.tone = tone;
          group.el.style.setProperty('--tone', tone);
        }
        var cloud = cloudFor(values, tone);
        if (cloud !== group.cloud) {
          group.cloud = cloud;
          group.el.style.setProperty('--cloud', cloud);
        }
      });
      // The glass behind the bar takes the average, tinting dark under light text and light under dark.
      if (count) nav.style.setProperty('--bar-tone', (sum / count).toFixed(2));
    };

    var updateNav = function () {
      navTicking = false;
      if (!inPortfolio()) return;
      var isCompact = window.scrollY > 24;
      if (isCompact !== compact) {
        compact = isCompact;
        nav.classList.toggle('is-compact', isCompact);
      }
      // Flip once the photo's edge passes the middle of the nav; the CSS fades the change.
      var box = nav.getBoundingClientRect();
      var photoBottom = hero.getBoundingClientRect().bottom;
      var over = photoBottom - box.top > box.height / 2 ? '1' : '0';
      if (over !== lastOver) {
        lastOver = over;
        nav.style.setProperty('--over', over);
      }
      updateTones();
    };

    var queueNav = function () {
      if (navTicking) return;
      navTicking = true;
      requestAnimationFrame(updateNav);
    };

    window.addEventListener('scroll', queueNav, { passive: true });
    window.addEventListener('resize', queueNav);
    nav.addEventListener('transitionend', function (event) {
      if (event.target === nav) queueNav(); // the compact padding changes the nav's height
    });
    if (photo) photo.addEventListener('load', queueNav); // a new photo for the theme or orientation
    updateNav();
  }
})();

// Portfolio sections: phone menu, project modals, video facades,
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

  var nav = document.getElementById('siteNav');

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
