// Both navigation bars point to the same sections on this page.
(() => {
  function syncLinks() {
    const hash = window.location.hash || '#driverDashboard';
    document.querySelectorAll('.nav-scroll a, .mobile-bottom-nav a').forEach(link => {
      const active = link.hash === hash;
      link.classList.toggle(link.classList.contains('nav-item') ? 'active' : 'is-active', active);
      if (active) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }
  window.addEventListener('hashchange', syncLinks);
  syncLinks();
})();
