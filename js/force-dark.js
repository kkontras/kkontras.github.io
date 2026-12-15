// The site is dark-only. Apply the dark theme and override any light preference
// a visitor saved earlier (both our own key and Wowchemy's wcTheme).
(() => {
  try {
    localStorage.setItem('main-site-theme', 'dark');
    localStorage.setItem('wcTheme', '1');
  } catch (e) { /* storage blocked: the class below still applies */ }
  const apply = () => {
    document.body.classList.remove('light');
    document.body.classList.add('dark');
  };
  apply();
  document.addEventListener('DOMContentLoaded', apply);
  window.addEventListener('load', apply);
})();
