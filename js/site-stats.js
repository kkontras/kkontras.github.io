(function () {
  'use strict';

  // Visitor statistics for the home page (Umami: no cookies, nothing shown on the page).
  // All of it does nothing unless the Umami script is on the page and has loaded.
  function track(name, data) {
    try { if (window.umami && window.umami.track) { window.umami.track(name, data); } } catch (e) {}
  }

  // home-section: each section below the first once, when it comes into view.
  var sections = Array.prototype.slice.call(document.querySelectorAll('section.home-section[id]')).slice(1);
  if (sections.length && 'IntersectionObserver' in window) {
    var seen = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) { return; }
        seen.unobserve(entry.target);
        track('home-section', { id: entry.target.id });
      });
    }, { rootMargin: '0px 0px -30% 0px' });
    sections.forEach(function (s) { seen.observe(s); });
  }

  // Clicks: a contact address (the address itself is not sent), a link that leaves the site,
  // a PDF, or another page of the site. "section" says where on the page the link was.
  document.addEventListener('click', function (event) {
    var a = event.target.closest && event.target.closest('a[href]');
    if (!a) { return; }
    var section = a.closest('section.home-section[id]');
    var where = section ? section.id : 'menu';
    if (a.protocol === 'mailto:') {
      track('contact-click', { section: where });
    } else if (/^https?:$/.test(a.protocol) && a.host !== window.location.host) {
      track('outbound-link', { url: a.host + a.pathname, section: where });
    } else if (/\.pdf$/i.test(a.pathname)) {
      track('file-download', { file: a.pathname.split('/').pop() });
    } else if (a.pathname !== window.location.pathname) {
      track('page-click', { to: a.pathname, section: where });
    }
  });
})();
