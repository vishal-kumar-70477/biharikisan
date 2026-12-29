// Each request owns one region or one control. Never block the page.
window.BkLoading = (() => {
  function skeleton(target, label, count = 3, kind = 'rows') {
    const group = document.createElement('span');
    group.className = 'bk-placeholder bk-placeholder--' + kind;
    group.setAttribute('role', 'status');
    group.setAttribute('aria-label', label);
    for (let i = 0; i < count; i++) {
      const row = document.createElement('span');
      row.setAttribute('aria-hidden', 'true');
      row.innerHTML = '<i></i><b></b><b></b>';
      group.append(row);
    }
    target.replaceChildren(group);
  }

  function start(button, label) {
    if (!button || button.disabled || button.getAttribute('aria-busy') === 'true') return null;
    const original = Array.from(button.childNodes);
    const previousLabel = button.getAttribute('aria-label');
    if (label && previousLabel) button.setAttribute('aria-label', label);
    button.disabled = true;
    button.setAttribute('aria-busy', 'true');
    if (label) button.textContent = label;
    return () => {
      if (label) button.replaceChildren(...original);
      if (label && previousLabel) button.setAttribute('aria-label', previousLabel);
      button.disabled = false;
      button.removeAttribute('aria-busy');
    };
  }

  async function run(button, label, action) {
    const finish = start(button, label);
    if (!finish) return;
    try { return await action(); }
    finally { finish(); }
  }

  // Only animate images that still have bytes to load.
  function clearPhoto(event) {
    if (event.target instanceof HTMLImageElement) event.target.classList.remove('bk-photo-loading');
  }
  document.addEventListener('load', clearPhoto, true);
  document.addEventListener('error', clearPhoto, true);
  document.addEventListener('DOMContentLoaded', () => {
    for (const image of document.images) {
      if (image.currentSrc && !image.complete) image.classList.add('bk-photo-loading');
    }
  });

  // Same-document tabs, downloads and modified clicks do not navigate away.
  let navigating;
  function clearNavigation() {
    navigating?.removeAttribute('data-bk-navigating');
    navigating = null;
  }
  window.addEventListener('pageshow', clearNavigation);
  window.addEventListener('pagehide', clearNavigation);
  window.navigation?.addEventListener('navigateerror', clearNavigation);
  document.addEventListener('click', event => {
    const link = event.target.closest('a[href]');
    if (!link || event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey ||
        event.shiftKey || event.altKey || link.hasAttribute('download') ||
        (link.target && link.target !== '_self') || link.origin !== location.origin ||
        (link.pathname === location.pathname && link.search === location.search)) return;
    clearNavigation();
    navigating = link;
    link.setAttribute('data-bk-navigating', '');

  });

  return { skeleton, start, run };
})();
