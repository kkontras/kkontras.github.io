(function () {
  'use strict';

  var root = document.documentElement;

  // Page background: light paper by default; ?theme=dark or the switch shows the dark site background.
  var switchButton = document.querySelector('.theme-switch');
  function applyTheme(theme) {
    root.setAttribute('data-theme', theme);
    if (switchButton) {
      switchButton.textContent = theme === 'dark' ? 'Light page' : 'Dark page';
      switchButton.setAttribute('aria-pressed', theme === 'dark' ? 'true' : 'false');
    }
  }
  var requested = new URLSearchParams(window.location.search).get('theme');
  applyTheme(requested === 'dark' ? 'dark' : 'light');
  if (switchButton) {
    switchButton.addEventListener('click', function () {
      applyTheme(root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
    });
  }

  // Reading progress.
  var bar = document.querySelector('.progress');
  if (bar) {
    var update = function () {
      var max = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, window.scrollY / max) : 0) + ')';
    };
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    update();
  }

  // Contents: mark the section being read.
  var links = Array.prototype.slice.call(document.querySelectorAll('.toc a'));
  if (links.length && 'IntersectionObserver' in window) {
    var byId = {};
    links.forEach(function (a) { byId[a.getAttribute('href').slice(1)] = a; });
    var headings = links.map(function (a) { return document.getElementById(a.getAttribute('href').slice(1)); }).filter(Boolean);
    var current = null;
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { current = entry.target.id; }
      });
      // Fall back to the last heading above the viewport top.
      var above = headings.filter(function (h) { return h.getBoundingClientRect().top < window.innerHeight * 0.35; });
      if (above.length) { current = above[above.length - 1].id; }
      links.forEach(function (a) { a.removeAttribute('aria-current'); });
      if (current && byId[current]) { byId[current].setAttribute('aria-current', 'true'); }
    }, { rootMargin: '0px 0px -60% 0px' });
    headings.forEach(function (h) { observer.observe(h); });
  }

  // Copy BibTeX.
  var copy = document.querySelector('.copy-bib');
  if (copy) {
    copy.addEventListener('click', function () {
      var text = document.getElementById('bibtex').textContent;
      var done = function () {
        copy.textContent = 'Copied';
        setTimeout(function () { copy.textContent = 'Copy BibTeX'; }, 2000);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, function () {});
      }
    });
  }
  // Site menu (phones): open and close the collapsed list.
  var nav = document.querySelector('.site-nav');
  var toggle = nav && nav.querySelector('.site-nav__toggle');
  if (toggle) {
    toggle.addEventListener('click', function () {
      var open = nav.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }
})();
