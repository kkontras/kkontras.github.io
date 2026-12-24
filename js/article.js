(function () {
  'use strict';

  var root = document.documentElement;

  // Visitor statistics: does nothing unless the Umami script is on the page and has loaded.
  function track(name, data) {
    try { if (window.umami && window.umami.track) { window.umami.track(name, data); } } catch (e) {}
  }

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
      track('copy-bibtex');
      var done = function () {
        copy.textContent = 'Copied';
        setTimeout(function () { copy.textContent = 'Copy BibTeX'; }, 2000);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, function () {});
      }
    });
  }
  // ---------- Statistics (all of it does nothing without the Umami script) ----------
  // "Active": the page is in front and the reader scrolled, moved or typed in the last 30 seconds.
  var lastInput = Date.now();
  ['scroll', 'mousemove', 'keydown', 'touchstart', 'pointerdown'].forEach(function (type) {
    window.addEventListener(type, function () { lastInput = Date.now(); }, { passive: true });
  });
  function active() {
    return document.visibilityState === 'visible' && Date.now() - lastInput < 30000;
  }
  function label(el) { return el.textContent.replace(/\s+/g, ' ').trim().slice(0, 60); }

  // section: each section once, when its heading comes into view (reached, not necessarily read).
  var sections = Array.prototype.slice.call(document.querySelectorAll('.article h2[id]'));
  if (sections.length && 'IntersectionObserver' in window) {
    var seen = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) { return; }
        seen.unobserve(entry.target);
        track('section', { title: label(entry.target) });
      });
    }, { rootMargin: '0px 0px -25% 0px' });
    sections.forEach(function (h) { seen.observe(h); });
  }

  // section-read: the reader stayed in a section for about a third of the time it takes to read it
  // (at 4 words a second; at least 8 and at most 60 seconds).
  // read-time: active time on the page, reported at 1, 3 and 10 minutes.
  var needed = sections.map(function (h) {
    var words = 0;
    for (var n = h.nextElementSibling; n && n.tagName !== 'H2'; n = n.nextElementSibling) {
      words += (n.textContent || '').split(/\s+/).length;
    }
    return Math.max(8, Math.min(60, Math.round(words / 4 / 3)));
  });
  var dwell = sections.map(function () { return 0; });
  var marks = [60, 180, 600];
  var activeSeconds = 0;
  setInterval(function () {
    if (!active()) { return; }
    activeSeconds += 1;
    if (marks.length && activeSeconds >= marks[0]) { track('read-time', { minutes: marks.shift() / 60 }); }
    var at = -1;
    for (var i = 0; i < sections.length; i += 1) {
      if (sections[i].getBoundingClientRect().top < window.innerHeight * 0.4) { at = i; }
    }
    if (at < 0 || dwell[at] < 0) { return; }
    dwell[at] += 1;
    if (dwell[at] >= needed[at]) {
      dwell[at] = -1;
      track('section-read', { title: label(sections[at]) });
    }
  }, 1000);

  // figure-view: a figure or table stayed on screen for 4 seconds.
  var figures = Array.prototype.slice.call(document.querySelectorAll('figure[id]'));
  if (figures.length && 'IntersectionObserver' in window) {
    var timers = {};
    var looked = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        var id = entry.target.id;
        var inView = entry.isIntersecting &&
          (entry.intersectionRatio >= 0.5 || entry.intersectionRect.height >= window.innerHeight * 0.6);
        if (!inView) { clearTimeout(timers[id]); timers[id] = null; return; }
        if (timers[id]) { return; }
        timers[id] = setTimeout(function () {
          if (document.visibilityState !== 'visible') { timers[id] = null; return; }
          looked.unobserve(entry.target);
          track('figure-view', { figure: id });
        }, 4000);
      });
    }, { threshold: [0, 0.25, 0.5, 0.75] });
    figures.forEach(function (f) { looked.observe(f); });
  }

  // contents-click, figure-open (at full size) and outbound-link.
  document.addEventListener('click', function (event) {
    var a = event.target.closest && event.target.closest('a[href]');
    if (!a) { return; }
    var figure = a.closest('figure');
    if (a.closest('.toc, .toc-inline')) {
      track('contents-click', { title: label(a) });
    } else if (figure && a.closest('.plate')) {
      track('figure-open', { figure: figure.id || a.getAttribute('href') });
    } else if (/^https?:$/.test(a.protocol) && a.host !== window.location.host) {
      track('outbound-link', { url: a.host + a.pathname });
    }
  });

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
