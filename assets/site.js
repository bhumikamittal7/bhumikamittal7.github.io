/* Shared by every page with the site header: the colour theme and the
   menu on small screens. Load it in <head>, so the theme is set before the
   page is drawn. */
(function () {
  const root = document.documentElement;

  // Browsers that block storage throw on localStorage; the theme then lasts one page.
  function savedTheme() {
    try { return localStorage.getItem('theme'); } catch (error) { return null; }
  }

  function saveTheme(theme) {
    try { localStorage.setItem('theme', theme); } catch (error) { /* not saved */ }
  }

  function systemTheme() {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }

  function applyTheme(theme) {
    root.setAttribute('data-theme', theme);
  }

  function setUpThemeToggle() {
    const toggle = document.getElementById('theme-toggle');
    if (!toggle) return;

    toggle.addEventListener('click', function () {
      const nextTheme = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      applyTheme(nextTheme);
      saveTheme(nextTheme);
    });
  }

  function setUpMenu() {
    const menuToggle = document.getElementById('menu-toggle');
    if (!menuToggle) return;

    menuToggle.addEventListener('click', function () {
      const isOpen = menuToggle.parentNode.classList.toggle('nav-open');
      menuToggle.setAttribute('aria-expanded', String(isOpen));
    });
  }

  const theme = savedTheme();
  applyTheme(theme === 'light' || theme === 'dark' ? theme : systemTheme());

  document.addEventListener('DOMContentLoaded', function () {
    setUpMenu();
    setUpThemeToggle();
  });
})();
