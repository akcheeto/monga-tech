// Portfolio page behavior: sticky nav, phone menu, project modals, video facades,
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
  var hero = document.querySelector('.portfolio-hero');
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
