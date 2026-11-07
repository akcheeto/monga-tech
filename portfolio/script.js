// Portfolio page behavior: sticky nav, phone menu, project modals, video facades,
// resume viewer and the copy-email link.
(function () {
  'use strict';

  /* ---------- Sticky nav ---------- */
  var hero = document.querySelector('.portfolio-hero');
  var nav = document.getElementById('siteNav');

  new IntersectionObserver(function (entries) {
    nav.classList.toggle('is-stuck', !entries[0].isIntersecting);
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
  }

  function closeModal() {
    if (!openDialog) return;
    openDialog.close();
  }

  // Runs for every way a dialog can close, including the browser's own Esc handling.
  function onDialogClosed() {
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

  resumeToggle.addEventListener('click', function () {
    var open = resumeToggle.getAttribute('aria-expanded') === 'true';
    if (open) {
      resumeViewer.hidden = true;
    } else {
      var frame = resumeViewer.querySelector('iframe');
      if (!frame.src) frame.src = frame.dataset.src;
      resumeViewer.hidden = false;
      resumeViewer.scrollIntoView({ block: 'center' });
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
