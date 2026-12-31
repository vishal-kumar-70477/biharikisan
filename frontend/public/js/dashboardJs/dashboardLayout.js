// Shared farmer and driver navigation. Profile and logout are handled by profileMenu.
(() => {
  const menu = document.getElementById('hamburgerBtn');
  const sidebar = document.getElementById('sidebar');
  const close = document.getElementById('closeSidebarBtn');
  const backdrop = document.getElementById('sidebarBackdrop');
  const mobile = matchMedia('(max-width: 860px)');

  function setOpen(open, restoreFocus = true) {
    sidebar.classList.toggle('open', open);
    sidebar.inert = mobile.matches && !open;
    backdrop.hidden = !open;
    menu.setAttribute('aria-expanded', String(open));
    if (open) close.focus();
    else if (restoreFocus) menu.focus({ preventScroll: true });
  }

  setOpen(false, false);
  mobile.addEventListener('change', () => setOpen(false, false));
  menu.addEventListener('click', () => setOpen(true));
  close.addEventListener('click', () => setOpen(false));
  backdrop.addEventListener('click', () => setOpen(false));
  sidebar.addEventListener('click', event => {
    if (mobile.matches && event.target.closest('a[href]:not(#logoutBtn)')) setOpen(false);
  });
  document.addEventListener('keydown', event => {
    if (backdrop.hidden) return;
    if (event.key === 'Escape') setOpen(false);
    if (event.key !== 'Tab') return;
    const links = sidebar.querySelectorAll('a[href]');
    const first = close, last = links[links.length - 1];
    if (event.target === (event.shiftKey ? first : last)) {
      event.preventDefault();
      (event.shiftKey ? last : first).focus();
    }
  });
  window.lucide?.createIcons();
})();
