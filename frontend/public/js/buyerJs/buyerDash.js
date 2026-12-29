(() => {
  window.lucide?.createIcons();
  const menu = document.getElementById('hamburgerBtn');
  const sidebar = document.getElementById('sidebar');
  const backdrop = document.getElementById('sidebarBackdrop');

  // My Orders has its own drawer and focus handling.
  if (menu && sidebar && backdrop) {
    menu.setAttribute('aria-controls', 'sidebar');
    menu.setAttribute('aria-expanded', 'false');
    function setOpen(open) {
      sidebar.classList.toggle('open', open);
      backdrop.classList.toggle('show', open);
      menu.setAttribute('aria-expanded', String(open));
      if (open) sidebar.querySelector('a[href]')?.focus();
      else menu.focus();
    }
    menu.addEventListener('click', () => setOpen(!sidebar.classList.contains('open')));
    backdrop.addEventListener('click', () => setOpen(false));
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && sidebar.classList.contains('open')) setOpen(false);
    });
  }

  const logoutBtn = document.getElementById('logoutBtn');
  logoutBtn.addEventListener("click", async (e) => {
      e.preventDefault();

      if (logoutBtn.hasAttribute('aria-busy')) return;
      const label = logoutBtn.querySelector('.label');
      const original = label?.textContent;
      logoutBtn.setAttribute('aria-busy', 'true');
      if (label) label.textContent = 'Signing out...';
      try {
          const response = await fetch('/biharikisan/auth/logout', { credentials: 'include' });
          const result = await response.json();
          if (!response.ok || !result.success) throw new Error(result.message || 'Please try again.');
          window.location.href = '/';
      } catch (error) {
          logoutBtn.removeAttribute('aria-busy');
          if (label) label.textContent = original;
          alert('Could not sign out. ' + error.message);
      }
  });
})();
