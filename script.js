// Site behavior: theme, theme toggle, hero photo, stars, the landing-to-portfolio morph and the header colors.
// Section behavior follows in the second block.

// The springs from the motion principles, read from the CSS tokens so both share one source:
// spring('snap') -> { ease: 'linear(...)', ms: time to settle completely, visual: when it looks
// done, which is when anything that follows should start }.
var spring = (function () {
  var VISUAL = { snap: 250, glide: 450, throw: 450, pop: 350, sweep: 900, float: 1300, unfold: 800, burst: 180 };
  var supported = window.CSS && CSS.supports && CSS.supports('transition-timing-function', 'linear(0, 1)');
  var cache = {};
  return function (name) {
    if (cache[name]) return cache[name];
    var style = getComputedStyle(document.documentElement);
    return (cache[name] = {
      ease: supported ? style.getPropertyValue('--' + name).trim() : 'cubic-bezier(.2, .8, .2, 1)',
      ms: supported ? parseFloat(style.getPropertyValue('--' + name + '-ms')) : VISUAL[name],
      visual: VISUAL[name]
    });
  };
})();

// Smooth wheel and trackpad scrolling (Lenis, self-hosted in assets/vendor). It loads after the
// page has, so it never competes with the photo. Touch screens keep the browser's own scrolling
// and don't download it; with reduced motion it isn't loaded at all.
var smoothScroll = window.smoothScroll = null;
(function () {
  var touchOnly = window.matchMedia('(hover: none) and (pointer: coarse)').matches;
  if (touchOnly || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var start = function () {
    var script = document.createElement('script');
    script.src = '/assets/vendor/lenis/lenis.min.js';
    script.onload = function () {
      smoothScroll = window.smoothScroll = new window.Lenis({ autoRaf: true, lerp: 0.12, smoothWheel: true, syncTouch: false });
      if (document.documentElement.classList.contains('view-open')) smoothScroll.stop();
      snapToSections(smoothScroll);
    };
    document.head.appendChild(script);
  };
  if (document.readyState === 'complete') start();
  else window.addEventListener('load', start);
})();

// Headings catch the scroll on the first way down. Each section title is "armed" while the page
// is above it. When wheel or trackpad scrolling, heading downward, settles within a third of
// the window of an armed title (a little before it, or a little past it), the page settles on
// it, so the title sits 20px under the sticky header. Landing on a title, or scrolling on past
// it, disarms it: from then on scrolling down never pulls back to it, until the page goes back
// above it. Scrolling up never snaps. The bottom of the page is a stop on the way down too.
// The move is the Glide spring.
function snapToSections(lenis) {
  var w = 2 * Math.PI / 0.45; // Glide: 0.45s, no bounce
  var glide = function (t) { var s = t * 0.66; return Math.min(1, 1 - Math.exp(-w * s) * (1 + w * s)); };
  var root = document.documentElement;
  var titles = Array.prototype.slice.call(document.querySelectorAll('.section-title'));
  var armed = titles.map(function () { return true; });
  var timer = null;
  var downward = false;

  // The same place a header tab takes you: the section's scroll-margin puts its title there.
  var stopOf = function (title) {
    var section = title.closest('.section');
    var margin = parseFloat(getComputedStyle(section).scrollMarginTop) || 0;
    return Math.min(lenis.limit, Math.round(section.getBoundingClientRect().top + window.scrollY - margin));
  };

  // Going back clearly above a title (not just a fraction of a pixel) arms it again.
  lenis.on('scroll', function () {
    titles.forEach(function (title, i) {
      if (!armed[i] && lenis.scroll < stopOf(title) - 24) armed[i] = true;
    });
  });

  var settle = function () {
    if (!downward || !root.classList.contains('is-portfolio') || root.classList.contains('view-open') || lenis.isStopped) return;
    var heading = lenis.targetScroll;
    var reach = window.innerHeight / 3;
    var pick = null;
    // At the bottom of the page, the bottom wins: nothing pulls back up from there.
    if (heading >= lenis.limit - 1) {
      titles.forEach(function (title, i) { armed[i] = false; });
      return;
    }
    titles.forEach(function (title, i) {
      if (!armed[i]) return;
      var at = stopOf(title);
      if (Math.abs(at - heading) <= reach && Math.abs(at - heading) > 1 &&
          (pick === null || Math.abs(at - heading) < Math.abs(pick.at - heading))) pick = { at: at, i: i };
    });
    // Whatever happens, titles this scroll has gone past are spent until the page is above them again.
    titles.forEach(function (title, i) { if (stopOf(title) <= heading) armed[i] = false; });
    if (pick) {
      armed[pick.i] = false;
      lenis.scrollTo(pick.at, { duration: 0.66, easing: glide });
    } else if (lenis.limit > heading + 1 && lenis.limit - heading <= reach) {
      lenis.scrollTo(lenis.limit, { duration: 0.66, easing: glide });
    }
  };

  lenis.on('virtual-scroll', function (event) {
    if (event.deltaY) downward = event.deltaY > 0;
    clearTimeout(timer);
    timer = setTimeout(settle, 160);
  });
}

// Scroll the page to a y position or an element (respecting its scroll-margin-top), smoothly,
// through Lenis when it's running. Resolves when it gets there (or after 1.5s at most).
function scrollPage(target) {
  return new Promise(function (resolve) {
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var timer = setTimeout(resolve, 1500);
    var done = function () { clearTimeout(timer); resolve(); };
    if (smoothScroll) {
      smoothScroll.scrollTo(target, { onComplete: done }); // Lenis applies scroll-margin-top itself
      return;
    }
    var offset = typeof target === 'number' ? 0 : -(parseFloat(getComputedStyle(target).scrollMarginTop) || 0);
    var y = typeof target === 'number' ? target : target.getBoundingClientRect().top + window.scrollY + offset;
    if (Math.abs(window.scrollY - y) < 1) { done(); return; }
    window.scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
    (function wait() {
      if (Math.abs(window.scrollY - y) < 1) done();
      else requestAnimationFrame(wait);
    })();
  });
}

(function () {
  'use strict';

  var root = document.documentElement;
  var systemLight = window.matchMedia('(prefers-color-scheme: light)');
  var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  var photo = document.querySelector('.hero__photo img');

  /* ---------- Theme ----------
     The page loads in the device's dark/light setting. A choice made with the slider is saved
     with the device's mode at that moment, and holds (across reloads and visits) until the device
     itself switches mode; then the device setting wins again and the choice is dropped. The inline
     script in <head> applies the same rule before first paint. */
  function currentTheme() { return root.dataset.theme === 'light' ? 'light' : 'dark'; }
  function deviceTheme() { return systemLight.matches ? 'light' : 'dark'; }

  function saveChoice(theme) {
    try { localStorage.setItem('theme-choice', JSON.stringify({ theme: theme, device: deviceTheme() })); } catch (e) {}
  }

  function dropChoice() {
    try { localStorage.removeItem('theme-choice'); } catch (e) {}
  }

  // Tidy up: the old always-wins setting, and a choice made while the device was in the other mode.
  try {
    localStorage.removeItem('theme');
    var stored = JSON.parse(localStorage.getItem('theme-choice'));
    if (stored && stored.device !== deviceTheme()) dropChoice();
  } catch (e) {}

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

  // The switch shows the theme last asked for, which can be ahead of the page mid-fade.
  var wantedTheme = null;
  function syncToggle() {
    if (!toggle) return;
    var shown = wantedTheme || currentTheme();
    toggle.setAttribute('aria-checked', String(shown === 'dark'));
    if (shown === currentTheme()) delete toggle.dataset.target;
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

  // Resolves once the hero has its new photo, or after `limit` ms, whichever is first.
  function photoSettled(limit) {
    return new Promise(function (resolve) {
      if (!photo) { resolve(); return; }
      var timer = setTimeout(done, limit);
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

  // The knob slides and the page starts fading on the same click. The switch has its own live
  // layer in the view transition (see the CSS), so its slide isn't frozen by the fade. The new
  // photo gets up to 100ms to arrive; it is usually fetched already (see warmOtherPhoto).
  // Reduced motion keeps the fade: only movement is removed.
  // Spammable: every click moves the knob at once. If a fade is already running, the page
  // goes straight on to the latest choice when it lands, so clicks are never lost and the page
  // never flickers through the ones in between.
  var fading = false;
  function chooseTheme(theme) {
    saveChoice(theme);
    wantedTheme = theme;
    toggle.dataset.target = theme;
    toggle.setAttribute('aria-checked', String(theme === 'dark'));
    if (!document.startViewTransition) {
      wantedTheme = null;
      applyTheme(theme);
      return;
    }
    if (!fading) fadeTo(theme);
  }

  function fadeTo(theme) {
    fading = true;
    var transition = document.startViewTransition(function () {
      var settled = photoSettled(100);
      applyTheme(theme);
      return settled;
    });
    transition.finished.finally(function () {
      fading = false;
      if (wantedTheme && wantedTheme !== currentTheme()) fadeTo(wantedTheme);
      else {
        wantedTheme = null;
        syncToggle();
      }
    });
  }

  if (toggle) {
    var drag = null;
    var ignoreClick = false;
    var knob = toggle.querySelector('.theme-toggle__knob');

    // Let go of a dragged knob and it carries on at the speed it was moving, settling on the
    // Throw spring (0.45s, bounce 0.15). The spring is stepped here because it has to start at
    // the release velocity, which a CSS curve can't take.
    var throwKnob = function (fromX, toX, velocity) {
      if (reducedMotion.matches || !knob.animate) return;
      var w = 2 * Math.PI / 0.45;
      var z = 0.85;
      var wd = w * Math.sqrt(1 - z * z);
      var d0 = fromX - toX;
      var b = (velocity + z * w * d0) / wd;
      var frames = [];
      for (var t = 0; t < 1.5; t += 1 / 60) {
        var d = Math.exp(-z * w * t) * (d0 * Math.cos(wd * t) + b * Math.sin(wd * t));
        frames.push({ transform: 'translateX(' + (toX + d).toFixed(2) + 'px)' });
        if (t > 0.1 && Math.abs(d) < 0.2) break;
      }
      frames.push({ transform: 'translateX(' + toX + 'px)' });
      knob.animate(frames, { duration: (frames.length - 1) * 1000 / 60, easing: 'linear' });
    };

    toggle.addEventListener('pointerenter', warmOtherPhoto);
    toggle.addEventListener('focus', warmOtherPhoto);

    toggle.addEventListener('pointerdown', function (event) {
      if (event.button !== 0) return;
      warmOtherPhoto();
      drag = {
        id: event.pointerId,
        startX: event.clientX,
        from: toggle.getAttribute('aria-checked') === 'true' ? KNOB_TRAVEL : 0,
        x: null,
        samples: []
      };
      toggle.classList.add('is-pressed'); // the knob turns into a clear lens
      toggle.setPointerCapture(event.pointerId);
    });

    toggle.addEventListener('pointermove', function (event) {
      if (!drag || event.pointerId !== drag.id) return;
      var dx = event.clientX - drag.startX;
      if (drag.x === null && Math.abs(dx) < 4) return;
      drag.x = Math.max(0, Math.min(KNOB_TRAVEL, drag.from + dx));
      drag.samples.push({ x: drag.x, t: event.timeStamp });
      if (drag.samples.length > 6) drag.samples.shift();
      toggle.classList.add('is-dragging');
      toggle.style.setProperty('--drag-x', drag.x + 'px');
    });

    var release = function (event) {
      if (!drag || event.pointerId !== drag.id) return;
      var x = drag.x;
      // Release speed (px/s) over the last ~80ms of the drag
      var velocity = 0;
      var recent = drag.samples.filter(function (sample) { return event.timeStamp - sample.t < 80; });
      if (recent.length > 1) {
        var first = recent[0];
        var last = recent[recent.length - 1];
        if (last.t > first.t) velocity = (last.x - first.x) / (last.t - first.t) * 1000;
      }
      drag = null;
      toggle.classList.remove('is-pressed', 'is-dragging');
      toggle.style.removeProperty('--drag-x');
      if (x === null) return; // a tap: the click handler toggles
      // A drag: where the knob was heading wins (a flick carries it over), and the click that
      // follows is ignored.
      ignoreClick = true;
      setTimeout(function () { ignoreClick = false; }, 0);
      var heading = x + velocity * 0.1;
      var theme = heading > KNOB_TRAVEL / 2 ? 'dark' : 'light';
      throwKnob(x, theme === 'dark' ? KNOB_TRAVEL : 0, velocity);
      if (theme !== currentTheme()) chooseTheme(theme);
    };
    toggle.addEventListener('pointerup', release);
    toggle.addEventListener('pointercancel', release);

    toggle.addEventListener('click', function () {
      if (ignoreClick) return;
      chooseTheme(toggle.getAttribute('aria-checked') === 'true' ? 'light' : 'dark');
    });

    // While the page cross-fades, Chrome hands clicks to <html> instead of what's under them.
    // Catch the ones that land on the switch, so it can be clicked as fast as anyone likes.
    document.addEventListener('click', function (event) {
      if (!fading || event.target !== root) return;
      var r = toggle.getBoundingClientRect();
      if (event.clientX < r.left - 6 || event.clientX > r.right + 6 || event.clientY < r.top - 6 || event.clientY > r.bottom + 6) return;
      chooseTheme(toggle.getAttribute('aria-checked') === 'true' ? 'light' : 'dark');
    });
  }

  // Decorative grain loads once everything that matters has.
  var showGrain = function () { root.classList.add('grain-ready'); };
  if (document.readyState === 'complete') showGrain();
  else window.addEventListener('load', function () { setTimeout(showGrain, 0); });

  applyTheme(currentTheme());
  // The device switched mode: it wins over any earlier choice.
  systemLight.addEventListener('change', function () {
    dropChoice();
    if (deviceTheme() !== currentTheme()) applyTheme(deviceTheme());
  });

  /* ---------- Landing and portfolio views ----------
     The landing fills the screen and doesn't scroll. A click anywhere on it, apart from its real
     links, morphs it into the portfolio: the photo shrinks into the header, the landing name glides
     into the portfolio title and the sections rise in below. Nothing reloads. The URL gains
     #portfolio, so Back (and the logo) morph back to the landing. */
  var hero = document.querySelector('.combo-hero');
  var nav = document.getElementById('siteNav');
  if (hero && nav) {
    var UNFOLD = spring('unfold'); // the CSS uses the same spring for --p (--morph-duration)
    var landingLayer = hero.querySelector('.hero-layer--landing');
    var landingName = hero.querySelector('.landing__name');
    var introName = hero.querySelector('.portfolio-intro h1');

    var inPortfolio = function () { return root.classList.contains('is-portfolio'); };
    var hashWantsPortfolio = function () {
      return location.pathname.indexOf('/projects/') === 0 || (location.hash.length > 1 && location.hash !== '#top');
    };

    // Position (relative to the header) and font size, for gliding one name onto the other.
    var place = function (el) {
      var r = el.getBoundingClientRect();
      var h = hero.getBoundingClientRect();
      return { x: r.left - h.left, y: r.top - h.top, size: parseFloat(getComputedStyle(el).fontSize) };
    };

    // The two names move together on the spring. Their cross-fade is keyed to how far the move
    // has got (keyframe offsets are in the spring's progress, not in time): the old name is gone
    // by 45% of the way, the new one is in by 80%.
    var glide = function (from, to) {
      var a = place(from);
      var b = place(to);
      var timing = { duration: UNFOLD.ms, easing: UNFOLD.ease };
      return [
        from.animate([
          { transform: 'none', opacity: 1 },
          { opacity: 1, offset: .15 },
          { opacity: 0, offset: .45 },
          { transform: 'translate(' + (b.x - a.x) + 'px, ' + (b.y - a.y) + 'px) scale(' + b.size / a.size + ')', opacity: 0 }
        ], timing),
        to.animate([
          { transform: 'translate(' + (a.x - b.x) + 'px, ' + (a.y - b.y) + 'px) scale(' + a.size / b.size + ')', opacity: 0 },
          { opacity: 0, offset: .45 },
          { opacity: 1, offset: .8 },
          { transform: 'none', opacity: 1 }
        ], timing)
      ];
    };

    var scrollToTop = function () { return scrollPage(0); };


    // The view being shown, or being morphed to.
    var target = function () { return morph ? morph.portfolio : inPortfolio(); };
    var morph = null; // { portfolio, animations, done } while the views are crossing

    var swap = function (portfolio, focusFollows) {
      root.classList.toggle('is-portfolio', portfolio);
      root.classList.toggle('is-landing', !portfolio);
      if (focusFollows) (portfolio ? introName : landingName).focus({ preventScroll: true });
      updateNav();
    };

    var outgoingHasFocus = function (portfolio) {
      var outgoing = portfolio ? landingLayer : hero.querySelector('.hero-layer--portfolio');
      return outgoing.contains(document.activeElement) || nav.contains(document.activeElement);
    };

    var setView = function (portfolio) {
      // Mid-morph and asked for the other view: turn around from where it is on screen. The
      // animations run back from their current point and --p's CSS transition reverses from its
      // current value, so nothing jumps.
      if (morph) {
        if (morph.portfolio !== portfolio) {
          morph.portfolio = portfolio;
          swap(portfolio, outgoingHasFocus(portfolio));
          morph.animations.forEach(function (animation) { animation.reverse(); });
        }
        return morph.done;
      }
      if (portfolio === inPortfolio()) return Promise.resolve();
      var focusFollows = outgoingHasFocus(portfolio);

      if (!hero.animate) {
        swap(portfolio, focusFollows);
        return Promise.resolve();
      }

      morph = { portfolio: portfolio, animations: [] };
      root.classList.add('is-morphing'); // both views laid out and visible while they cross
      var finish = function () {
        root.classList.remove('is-morphing');
        morph = null;
        updateNav();
        updateIntroTones();
      };

      // Reduced motion: nothing moves or resizes, the two views cross-fade on Snap.
      if (reducedMotion.matches) {
        swap(portfolio, focusFollows);
        if (portfolio) updateIntroTones(1);
        morph.done = new Promise(function (resolve) {
          setTimeout(function () { finish(); resolve(); }, spring('snap').ms);
        });
        return morph.done;
      }

      var fromHeight = hero.offsetHeight;
      var names = portfolio ? glide(landingName, introName) : glide(introName, landingName);
      swap(portfolio, focusFollows);
      var toHeight = hero.offsetHeight;
      if (portfolio) updateIntroTones(1); // measured on the final layout, so the text fades in right
      morph.animations = names.concat(hero.animate(
        [{ height: fromHeight + 'px' }, { height: toHeight + 'px' }],
        { duration: UNFOLD.ms, easing: UNFOLD.ease }
      ));
      // A short landing (phone landscape) may have been scrolled; settle at the top with the morph.
      if (portfolio && window.scrollY > 0) scrollPage(0);

      morph.done = Promise.all(morph.animations.map(function (animation) { return animation.finished; })).then(finish);
      return morph.done;
    };

    var openPortfolio = function () {
      if (target()) return;
      history.pushState(null, '', '#portfolio');
      setView(true);
    };

    var openLanding = function () {
      if (!target()) return;
      history.pushState(null, '', '/');
      scrollToTop().then(function () { setView(false); });
    };

    // Scrolling down on the landing opens the portfolio too: a wheel or trackpad, or the scroll
    // keys. If the landing is taller than the window (zoomed in), it scrolls to its end first.
    var landingAtEnd = function () {
      return window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
    };

    window.addEventListener('wheel', function (event) {
      if (target() || event.ctrlKey || event.deltaY <= 4 || !landingAtEnd()) return;
      openPortfolio();
    }, { passive: true });

    window.addEventListener('keydown', function (event) {
      if (target() || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
      var keys = { ArrowDown: 1, PageDown: 1, End: 1, ' ': 1 };
      if (!keys[event.key] || !landingAtEnd()) return;
      if (event.key === ' ' && event.target.closest && event.target.closest('a, button')) return; // Space presses those
      event.preventDefault();
      openPortfolio();
    });

    hero.addEventListener('click', function (event) {
      if (target() || !landingLayer.contains(event.target)) return;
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

    // On a touch screen, a swipe up (scrolling down) opens the portfolio too. The landing has
    // touch-action: pinch-zoom, so the swipe doesn't also try to scroll the page.
    var swipe = null;
    landingLayer.addEventListener('touchstart', function (event) {
      swipe = !target() && event.touches.length === 1
        ? { x: event.touches[0].clientX, y: event.touches[0].clientY } : null;
    }, { passive: true });
    landingLayer.addEventListener('touchmove', function (event) {
      if (!swipe || event.touches.length !== 1) return;
      var dx = event.touches[0].clientX - swipe.x;
      var dy = event.touches[0].clientY - swipe.y;
      if (dy < -24 && -dy > Math.abs(dx)) {
        swipe = null;
        openPortfolio();
      }
    }, { passive: true });
    landingLayer.addEventListener('touchend', function () { swipe = null; }, { passive: true });

    nav.querySelector('.site-nav__home').addEventListener('click', function (event) {
      if (event.metaKey || event.ctrlKey || event.shiftKey) return;
      event.preventDefault();
      openLanding();
    });

    // Back and Forward: morph to whichever view the URL now asks for, then find the section.
    window.addEventListener('popstate', function () {
      var portfolio = hashWantsPortfolio();
      if (portfolio === target()) return;
      var section = portfolio && location.hash !== '#portfolio' &&
        document.getElementById(decodeURIComponent(location.hash.slice(1)));
      (portfolio ? setView(true) : scrollToTop().then(function () { return setView(false); })).then(function () {
        if (section) scrollPage(section);
      });
    });

    /* ---------- Header colors ----------
       --over: 1 while the photo is behind the nav, 0 once the page is. --tone per group (and
       --bar-tone for the glass): how light the text should be for the patch of photo behind it. */
    var navTicking = false;
    var lastScrolled = null;
    var lastShrink = null;
    var shrinkBy = null; // from the CSS; re-read on resize (phones use a smaller value)
    var lastOver = null;
    var group = function (el) { return { el: el, tone: null, cloud: null }; };
    var navGroups = Array.prototype.map.call(nav.querySelectorAll('.tone'), group);
    var introGroups = Array.prototype.map.call(hero.querySelectorAll('.portfolio-intro .tone'), group);

    // A 64px-wide copy of the photo on screen, as relative luminance per pixel. Rebuilt whenever
    // the photo changes (theme, orientation); the file is same-origin, so the canvas is readable.
    var shade = null;
    var linear = [];
    for (var v = 0; v < 256; v++) {
      var c = v / 255;
      linear[v] = c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    }

    // Drawing a photo the browser hasn't decoded yet would decode it on the main thread, so the
    // first read waits for decode() (done off the main thread) and comes back via relayout.
    var decoded = {};
    var readPhoto = function () {
      var src = photo && photo.complete && photo.naturalWidth ? photo.currentSrc : null;
      if (!src) return null;
      if (shade && shade.src === src) return shade;
      if (!decoded[src]) {
        if (decoded[src] === undefined) {
          decoded[src] = false;
          (photo.decode ? photo.decode() : Promise.resolve()).then(function () {
            decoded[src] = true;
            relayout();
          }, function () { decoded[src] = true; relayout(); });
        }
        return null;
      }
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
    var photoBehind = function (box, heroBox, map, progress) {
      var top = Math.max(box.top, heroBox.top);
      var bottom = Math.min(box.bottom, heroBox.bottom);
      if (bottom <= top || box.right <= box.left) return null;
      var nw = photo.naturalWidth;
      var nh = photo.naturalHeight;
      var scale = Math.max(heroBox.width / nw, heroBox.height / nh);
      var heroStyle = getComputedStyle(hero);
      var posA = parseFloat(heroStyle.getPropertyValue('--pos-a')) / 100;
      var posB = parseFloat(heroStyle.getPropertyValue('--pos-b')) / 100;
      var p = progress === undefined ? parseFloat(heroStyle.getPropertyValue('--p')) || 0 : progress;
      // The phone dim (black at --dim × --p) darkens what's behind the text
      var dimmed = Math.pow(1 - (parseFloat(heroStyle.getPropertyValue('--dim')) || 0) * p, 2.2);
      var offsetX = (heroBox.width - nw * scale) / 2;
      var offsetY = (heroBox.height - nh * scale) * (posA + (posB - posA) * p);
      var col = function (x) { return Math.min(map.cols - 1, Math.max(0, Math.floor((x - heroBox.left - offsetX) / scale / nw * map.cols))); };
      var row = function (y) { return Math.min(map.rows - 1, Math.max(0, Math.floor((y - heroBox.top - offsetY) / scale / nh * map.rows))); };
      var values = [];
      for (var r = row(top), r1 = row(bottom); r <= r1; r++) {
        for (var k = col(box.left), k1 = col(box.right); k <= k1; k++) values.push(map.lum[r * map.cols + k] * dimmed);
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

    // How strong the halo around the text has to be for about 5:1 against the worst 10% of the
    // photo (values already sorted by toneFor). The halo hugs the letters, so it only darkens
    // (or lightens) about half of what's behind them at full strength.
    var cloudFor = function (values, tone) {
      var need;
      if (tone === '1') {
        var brightest = values[Math.ceil(values.length * 0.9) - 1];
        need = brightest > 0.126 ? 1 - 0.126 / brightest : 0;
      } else {
        var darkest = values[Math.floor(values.length * 0.1)];
        need = darkest < 0.265 ? (0.265 - darkest) / (1 - darkest) : 0;
      }
      return Math.min(1, need / 0.5).toFixed(2);
    };

    var setTone = function (group, values) {
      var tone = toneFor(values, group.tone);
      if (tone !== group.tone) {
        group.tone = tone;
        group.el.style.setProperty('--tone', tone);
      }
      var cloud = cloudFor(values, tone);
      if (cloud !== group.cloud) {
        group.cloud = cloud;
        group.el.style.setProperty('--cloud', cloud);
      }
      return +tone;
    };

    // The header groups are measured across the bar's height, as the photo slides under them.
    var updateNavTones = function () {
      var map = readPhoto();
      if (!map) return;
      var heroBox = hero.getBoundingClientRect();
      var navBox = nav.getBoundingClientRect();
      var sum = 0;
      var count = 0;
      navGroups.forEach(function (group) {
        if (!group.el.getClientRects().length) return;
        var r = group.el.getBoundingClientRect();
        // The group's own width, the bar's height: the glow reaches a little past the text.
        var bottom = navBox.bottom - (shrinkBy || 0) * Math.min(1, Math.max(0, window.scrollY) / 48);
        var values = photoBehind({ left: r.left - 8, right: r.right + 8, top: navBox.top + 4, bottom: bottom - 4 }, heroBox, map);
        if (!values) return;
        sum += setTone(group, values);
        count++;
      });
      // The glass behind the bar takes the average, tinting dark under light text and light under dark.
      if (count) nav.style.setProperty('--bar-tone', (sum / count).toFixed(2));
    };

    // The intro scrolls with the photo, so it only needs measuring when the layout or photo changes.
    var updateIntroTones = function (progress) {
      var map = readPhoto();
      if (!map || !inPortfolio()) return;
      var heroBox = hero.getBoundingClientRect();
      introGroups.forEach(function (group) {
        var r = group.el.getBoundingClientRect();
        var values = photoBehind({ left: r.left - 4, right: r.right + 4, top: r.top - 4, bottom: r.bottom + 4 }, heroBox, map, progress);
        if (values) setTone(group, values);
      });
    };

    // The bar's size follows the scroll position frame by frame (no timed transition), so it
    // keeps pace with a fling or the bounce at the top. Glass once anything is under it.
    var updateNav = function () {
      navTicking = false;
      if (!inPortfolio()) return;
      // Read everything first, then write, so a frame never forces an extra layout.
      var y = Math.max(0, window.scrollY);
      var shrink = Math.min(1, y / 48);
      var box = nav.getBoundingClientRect();
      var photoBottom = hero.getBoundingClientRect().bottom;
      if (shrinkBy === null) shrinkBy = parseFloat(getComputedStyle(nav).getPropertyValue('--shrink-by')) || 0;
      var barBottom = box.bottom - shrinkBy * shrink; // the box keeps its size; the bar is drawn shorter
      // Flip once the photo's edge passes the middle of the bar; the CSS fades the change.
      var over = photoBottom - box.top > (barBottom - box.top) / 2 ? '1' : '0';
      if (shrink.toFixed(3) !== lastShrink) {
        lastShrink = shrink.toFixed(3);
        nav.style.setProperty('--shrink', lastShrink);
      }
      var scrolled = y > 4;
      if (scrolled !== lastScrolled) {
        lastScrolled = scrolled;
        nav.classList.toggle('is-scrolled', scrolled);
      }
      if (over !== lastOver) {
        lastOver = over;
        nav.style.setProperty('--over', over);
      }
      updateNavTones();
    };

    var queueNav = function () {
      if (navTicking) return;
      navTicking = true;
      requestAnimationFrame(updateNav);
    };

    var relayout = function () {
      shrinkBy = null;
      queueNav();
      requestAnimationFrame(function () { updateIntroTones(); });
    };

    window.addEventListener('scroll', queueNav, { passive: true });
    window.addEventListener('resize', relayout);
    if (photo) photo.addEventListener('load', relayout); // a new photo for the theme or orientation
    // The intro's entrance animation moves it while it plays; measure again once it lands.
    hero.querySelector('.portfolio-intro').addEventListener('animationend', relayout);
    if (document.fonts) document.fonts.ready.then(relayout);
    updateNav();
    updateIntroTones();

    // Off screen, the hero's twinkling stars stop (see .hero-offscreen in the CSS).
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        root.classList.toggle('hero-offscreen', !entries[0].isIntersecting);
      }).observe(hero);
    }
  }
})();

// Portfolio sections: scroll reveals, phone menu, video facades, project views and the
// copy-email link.
(function () {
  'use strict';

  var motion = window.matchMedia('(prefers-reduced-motion: no-preference)').matches;
  var SNAP = spring('snap');
  var GLIDE = spring('glide');
  var POP = spring('pop');

  /* ---------- Skills: the sum of the experience and project tags ----------
     Built from the tags on the cards, so a skill is listed only if an experience or project
     lists it, and the list changes when the cards do. Grouped by the tags' color category,
     most used first. Each skill is a button; hover, focus or a tap shows where it was used. */
  var skillGrid = document.getElementById('skillGrid');
  var skillTip = document.getElementById('skillTip');
  var SKILL_GROUPS = [
    { name: 'Software and AI', cats: ['software', 'infra'] },
    { name: 'Engineering and CAD', cats: ['eng'] },
    { name: 'Hardware and robotics', cats: ['hw'] },
    { name: 'Biomedical and lab', cats: ['bio'] },
    { name: 'Data and research', cats: ['data'] }
  ];
  var skills = {};
  if (skillGrid) {
    document.querySelectorAll('main .exp-card, main .project-card').forEach(function (card) {
      var isProject = card.classList.contains('project-card');
      var title = card.querySelector('h3').textContent.trim();
      card.querySelectorAll('.tag').forEach(function (tag) {
        var name = tag.textContent.trim();
        var key = name.toLowerCase();
        if (!skills[key]) skills[key] = { name: name, cat: tag.dataset.cat, experience: [], projects: [] };
        var list = isProject ? skills[key].projects : skills[key].experience;
        if (list.indexOf(title) < 0) list.push(title);
      });
    });
    var all = Object.keys(skills).map(function (key) { return skills[key]; });
    var uses = function (skill) { return skill.experience.length + skill.projects.length; };
    SKILL_GROUPS.forEach(function (group) {
      var members = all.filter(function (skill) { return group.cats.indexOf(skill.cat) >= 0; });
      if (!members.length) return;
      members.sort(function (a, b) { return uses(b) - uses(a) || a.name.localeCompare(b.name); });
      var box = document.createElement('div');
      box.className = 'skill-card';
      box.dataset.cat = group.cats[0];
      var heading = document.createElement('h3');
      heading.textContent = group.name;
      var list = document.createElement('ul');
      list.className = 'chips';
      members.forEach(function (skill) {
        var item = document.createElement('li');
        var chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'chip';
        chip.dataset.cat = skill.cat;
        chip.dataset.skill = skill.name.toLowerCase();
        chip.setAttribute('aria-describedby', 'skillTip');
        chip.textContent = skill.name;
        if (uses(skill) > 1) {
          var count = document.createElement('span');
          count.className = 'chip__count';
          count.textContent = uses(skill);
          count.setAttribute('aria-hidden', 'true');
          chip.appendChild(count);
        }
        item.appendChild(chip);
        list.appendChild(item);
      });
      box.appendChild(heading);
      box.appendChild(list);
      skillGrid.appendChild(box);
    });
  }

  // The popover: grows out of the skill (Pop) as it fades in (Snap), above it, or below when
  // there's no room under the header.
  var tipFor = null;
  var tipShownAt = 0;
  function showSkill(chip) {
    var skill = skills[chip.dataset.skill];
    if (!skill || !skillTip || (tipFor === chip && !skillTip.hidden)) return;
    tipFor = chip;
    tipShownAt = performance.now();
    skillTip.textContent = '';
    var title = document.createElement('strong');
    title.textContent = skill.name;
    skillTip.appendChild(title);
    [['Experience', skill.experience], ['Projects', skill.projects]].forEach(function (part) {
      if (!part[1].length) return;
      var label = document.createElement('span');
      label.className = 'skill-tip__label';
      label.textContent = part[0];
      var items = document.createElement('ul');
      part[1].forEach(function (name) {
        var li = document.createElement('li');
        li.textContent = name;
        items.appendChild(li);
      });
      skillTip.appendChild(label);
      skillTip.appendChild(items);
    });
    skillTip.hidden = false;
    var r = chip.getBoundingClientRect();
    var w = skillTip.offsetWidth;
    var h = skillTip.offsetHeight;
    var above = r.top - h - 10 > 76;
    var left = Math.min(Math.max(12, r.left + r.width / 2 - w / 2), window.innerWidth - w - 12);
    skillTip.style.left = left + 'px';
    skillTip.style.top = (above ? r.top - h - 10 : r.bottom + 10) + 'px';
    skillTip.style.transformOrigin = (r.left + r.width / 2 - left) + 'px ' + (above ? '100%' : '0');
    skillTip.animate([{ opacity: 0 }, { opacity: 1 }], { duration: SNAP.ms, easing: SNAP.ease });
    if (motion) skillTip.animate([{ transform: 'scale(.92)' }, { transform: 'none' }], { duration: POP.ms, easing: POP.ease });
  }

  function hideSkill() {
    if (!skillTip || skillTip.hidden) return;
    tipFor = null;
    skillTip.hidden = true;
  }

  if (skillGrid) {
    skillGrid.addEventListener('pointerover', function (event) {
      var chip = event.target.closest('.chip');
      if (chip && event.pointerType !== 'touch' && chip !== tipFor) showSkill(chip);
    });
    skillGrid.addEventListener('pointerout', function (event) {
      var chip = event.target.closest('.chip');
      if (chip && event.pointerType !== 'touch' && !chip.contains(event.relatedTarget)) hideSkill();
    });
    skillGrid.addEventListener('focusin', function (event) {
      var chip = event.target.closest('.chip');
      if (chip) showSkill(chip);
    });
    skillGrid.addEventListener('focusout', hideSkill);
    // A tap shows it; tapping the same skill again hides it (unless it has only just appeared,
    // from the hover or focus that came with this same click)
    skillGrid.addEventListener('click', function (event) {
      var chip = event.target.closest('.chip');
      if (!chip) return;
      if (tipFor === chip && !skillTip.hidden && performance.now() - tipShownAt > 400) hideSkill();
      else showSkill(chip);
    });
    document.addEventListener('pointerdown', function (event) {
      if (tipFor && !event.target.closest('.chip')) hideSkill();
    });
    window.addEventListener('scroll', hideSkill, { passive: true });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') hideSkill();
    });
  }

  /* ---------- Scroll reveals: once per element ----------
     Movement on Glide, the fade on Snap, as the principles ask. */
  function animateIn(el, transform, delay) {
    var timing = function (curve) { return { duration: curve.ms, easing: curve.ease, delay: delay || 0, fill: 'backwards' }; };
    el.animate([{ transform: transform }, { transform: 'none' }], timing(GLIDE));
    el.animate([{ opacity: 0 }, { opacity: 1 }], timing(SNAP));
  }

  function stagger(items, transform, start, step) {
    items.forEach(function (item, index) {
      animateIn(item, transform, start + index * step);
    });
  }

  var reveals = {
    'section-title': function (el) {
      animateIn(el, 'translateY(12px)');
    },
    'contact__body': function (el) {
      animateIn(el, 'translateY(12px)');
    },
    'exp-card': function (el) {
      animateIn(el, 'translateX(-20px)');
      stagger(el.querySelectorAll('.exp-card__bullets li'), 'translateX(-10px)', 120, 30);
    },
    'project-card': function (el) {
      animateIn(el, 'translateY(20px)');
      stagger(el.querySelectorAll('.tag'), 'scale(.85)', 200, 30);
    },
    'skill-card': function (el) {
      animateIn(el, 'translateY(15px)');
      stagger(el.querySelectorAll('.chip'), 'scale(.92)', 150, 20);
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

  /* ---------- Project views ----------
     A project opens full screen under the sticky header. A plain ghost shape (the view's color,
     keeping the card's rounded corners until the very end) unfolds from the card on Glide while
     the card fades into it, and the content fades in as it lands. Closing, every way, is a fade:
     the project fades out and the card back in. The header stays usable: a tab or the logo
     closes the project and then goes there. Each project has a link, /projects/<name>/,
     shown while it's open (Back closes it); loading that link lands on the card. Asked to close
     mid-open (or reopen mid-close), it turns around from where it is. */
  var scrim = document.querySelector('.project-scrim');
  var ghost = document.querySelector('.project-ghost');
  var behind = ['main', '.site-footer', '.combo-hero'].map(function (s) { return document.querySelector(s); });
  var openView = null; // { dialog, card, opener, animations, closing, afterClose }

  function lockScroll() {
    var scrollbar = window.innerWidth - document.documentElement.clientWidth;
    document.documentElement.classList.add('view-open');
    document.body.style.paddingRight = scrollbar ? scrollbar + 'px' : '';
  }

  function unlockScroll() {
    document.documentElement.classList.remove('view-open');
    document.body.style.paddingRight = '';
  }

  function cardFor(dialog) {
    var opener = document.querySelector('[data-project="' + dialog.id + '"]');
    return opener && opener.closest('.project-card');
  }

  // Shapes as clips on the full-window ghost: the card's box, and the sheet's
  function cardShape(card) {
    var r = card.getBoundingClientRect();
    return 'inset(' + r.top + 'px ' + (window.innerWidth - r.right) + 'px ' +
      (window.innerHeight - r.bottom) + 'px ' + r.left + 'px round 16px)';
  }

  // Most of the way to full screen with the card's corners still rounded; they only square off
  // in the last stretch, as it meets the window's edges.
  function nearlyFull(card) {
    var r = card.getBoundingClientRect();
    var k = 0.12;
    return 'inset(' + r.top * k + 'px ' + (window.innerWidth - r.right) * k + 'px ' +
      (window.innerHeight - r.bottom) * k + 'px ' + r.left * k + 'px round 16px)';
  }

  // Images in a project are fetched and decoded when its card is approached, so opening it
  // doesn't stall on them.
  function warmProject(dialog) {
    if (!dialog || dialog.dataset.warm) return;
    dialog.dataset.warm = '1';
    dialog.querySelectorAll('img').forEach(function (img) {
      img.loading = 'eager';
      if (img.decode) img.decode().catch(function () {});
    });
  }

  // quiet: open without the unfold (a project arrived at by its link, not by a click)
  function openProject(dialog, opener, fromHistory, quiet) {
    if (openView) {
      // Folding away and asked back: turn around from where it is.
      if (openView.dialog === dialog && openView.closing) {
        var back = openView;
        back.closing = false;
        back.animations.forEach(function (animation) { animation.reverse(); });
        Promise.all(back.animations.map(function (a) { return a.finished; })).then(function () {
          if (openView === back && !back.closing) ghost.hidden = true;
        });
      }
      return;
    }
    stopVideos();
    warmProject(dialog);
    var card = cardFor(dialog);
    lockScroll();
    if (smoothScroll) smoothScroll.stop();
    behind.forEach(function (el) { if (el) el.inert = true; });
    scrim.hidden = false;
    dialog.show();
    dialog.scrollTop = 0;
    dialog.querySelector('.project-view__back').focus({ preventScroll: true });
    // The address bar shows the project's share link, which has its own link preview. Arriving
    // by that link, it takes over the current entry (browsers skip entries a page adds on load),
    // so Back leaves for wherever the link was clicked.
    if (!fromHistory && card) {
      var share = '/projects/' + card.id + '/';
      if (quiet) history.replaceState({ project: dialog.id, landed: true }, '', share);
      else history.pushState({ project: dialog.id }, '', share);
    }

    var view = openView = { dialog: dialog, card: card, opener: opener, closing: false, afterClose: null };
    var glide = { duration: GLIDE.ms, easing: GLIDE.ease, fill: 'both' };
    var snap = { duration: SNAP.ms, easing: SNAP.ease, fill: 'both' };
    if (motion && card && !quiet) {
      ghost.hidden = false;
      view.animations = [
        ghost.animate([
          { clipPath: cardShape(card), opacity: 0 },
          { opacity: 1, offset: .2 },
          { clipPath: nearlyFull(card), offset: .88 },
          { clipPath: 'inset(0px 0px 0px 0px round 0px)', opacity: 1 }
        ], glide),
        card.animate([{ opacity: 1 }, { opacity: 0 }], snap),
        scrim.animate([{ opacity: 0 }, { opacity: 1 }], snap),
        // The sheet and its content come in once the ghost has all but filled it (offsets are
        // spring progress), so nothing shows outside the shape as it grows.
        dialog.animate([{ opacity: 0 }, { opacity: 0, offset: .75 }, { opacity: 1 }], glide),
        dialog.querySelector('.project-view__body').animate([{ transform: 'translateY(12px)' }, { transform: 'translateY(12px)', offset: .75 }, { transform: 'none' }], glide)
      ];
    } else {
      // Reduced motion: nothing moves, the sheet and scrim fade in on Snap
      view.animations = [
        dialog.animate([{ opacity: 0 }, { opacity: 1 }], snap),
        scrim.animate([{ opacity: 0 }, { opacity: 1 }], snap)
      ];
    }
    Promise.all(view.animations.map(function (a) { return a.finished; })).then(function () {
      if (openView === view && !view.closing) ghost.hidden = true; // the sheet covers it now
    });
  }

  function finishClose(view) {
    view.dialog.close();
    view.animations.forEach(function (animation) { animation.cancel(); });
    ghost.hidden = true;
    scrim.hidden = true;
    behind.forEach(function (el) { if (el) el.inert = false; });
    stopVideos();
    unlockScroll();
    if (smoothScroll) smoothScroll.start();
    openView = null;
    if (view.opener) view.opener.focus({ preventScroll: true });
    if (view.afterClose) view.afterClose();
  }

  function closeProject(fromHistory) {
    if (!openView || openView.closing) return;
    var view = openView;
    // Opened from this page: step back through history, and popstate closes it from there.
    // Arrived at by its link: there's nothing to step back to on this site, so the address
    // just becomes the portfolio's (a reload then stays on the page).
    if (fromHistory !== true && history.state && history.state.project === view.dialog.id) {
      if (!history.state.landed) {
        history.back();
        return;
      }
      history.replaceState(null, '', '/#portfolio');
    }
    view.closing = true;
    var running = view.animations.some(function (animation) { return animation.playState === 'running'; });
    if (running) {
      // Still opening: fold back from where it is, and finish when it's back in the card.
      view.animations.forEach(function (animation) { animation.reverse(); });
      Promise.all(view.animations.map(function (a) { return a.finished; })).then(function () {
        if (view.closing) finishClose(view);
      });
      return;
    }
    var old = view.animations;
    var snap = { duration: SNAP.ms, easing: SNAP.ease, fill: 'both' };
    // Closing is a fade: the project and the scrim fade out on Snap while the card fades back in.
    view.animations = [
      view.dialog.animate([{ opacity: 1 }, { opacity: 0 }], snap),
      scrim.animate([{ opacity: 1 }, { opacity: 0 }], snap)
    ];
    if (view.card) view.animations.push(view.card.animate([{ opacity: 0 }, { opacity: 1 }], snap));
    old.forEach(function (animation) { animation.cancel(); });
    // Done once it has visually faded; the spring's tail doesn't hold anything up.
    setTimeout(function () {
      if (view.closing && openView === view) finishClose(view);
    }, SNAP.visual);
  }

  window.addEventListener('popstate', function () {
    var wanted = history.state && history.state.project;
    if (openView && openView.dialog.id !== wanted) closeProject(true);
    else if (wanted && (!openView || openView.closing)) {
      var dialog = document.getElementById(wanted);
      if (dialog) openProject(dialog, document.querySelector('[data-project="' + wanted + '"]'), true);
    }
  });

  document.querySelectorAll('.project-card__open').forEach(function (button) {
    var dialog = document.getElementById(button.dataset.project);
    var card = button.closest('.project-card');
    card.addEventListener('pointerenter', function () { warmProject(dialog); });
    button.addEventListener('focus', function () { warmProject(dialog); });
    button.addEventListener('click', function () { openProject(dialog, button); });
  });

  document.querySelectorAll('.project-view').forEach(function (dialog) {
    dialog.querySelector('.project-view__back').addEventListener('click', closeProject);
  });

  scrim.addEventListener('click', function () { closeProject(); });

  // A project's link (/projects/<name>/, which sends people on to /#<name>) opens that project.
  // Closing it shows the project's card on the portfolio.
  var linkedCard = location.hash.length > 1 && document.getElementById(decodeURIComponent(location.hash.slice(1)));
  if (linkedCard && linkedCard.classList.contains('project-card')) {
    var linkedOpener = linkedCard.querySelector('.project-card__open');
    linkedCard.scrollIntoView({ behavior: 'instant', block: 'start' }); // closing reveals its card
    openProject(document.getElementById(linkedOpener.dataset.project), linkedOpener, false, true);
  }

  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && openView && !openView.closing) {
      event.preventDefault();
      closeProject();
    }
  });

  // The header works while a project is open: a tab or the logo closes it, then goes there.
  nav.addEventListener('click', function (event) {
    var link = event.target.closest('a');
    if (!link || !openView || openView.closing) return;
    event.preventDefault();
    event.stopPropagation();
    setMenu(false);
    openView.afterClose = function () { link.click(); };
    closeProject();
  }, true);

  /* ---------- Copy email ----------
     The address cross-fades into "✓ Copied" in place (Snap, the check on Pop) for 3 seconds. */
  var emailLink = document.getElementById('emailLink');
  var emailStatus = document.getElementById('emailStatus');
  var emailAddress = emailLink.dataset.email;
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
      emailLink.classList.add('is-copied');
      emailStatus.textContent = 'Email address copied';
      clearTimeout(emailTimer);
      emailTimer = setTimeout(function () {
        emailLink.classList.remove('is-copied');
        emailStatus.textContent = '';
      }, 3000);
    }).catch(function () {
      // Copying isn't possible here, so fall back to the mail app.
      window.location.href = emailLink.href;
    });
  });

  // Section links (Experience, Skills, Contact…) scroll there smoothly without changing the
  // address: only projects get links.
  document.addEventListener('click', function (event) {
    if (event.defaultPrevented || event.button !== 0 ||
        event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    var link = event.target.closest('a[href^="#"]');
    var id = link && link.getAttribute('href').slice(1);
    var section = id && document.getElementById(id);
    if (!section || !document.documentElement.classList.contains('is-portfolio')) return;
    event.preventDefault();
    scrollPage(section);
  });

  // iOS Safari only applies :active (the press feedback) when a touch listener exists.
  document.addEventListener('touchstart', function () {}, { passive: true });
})();
