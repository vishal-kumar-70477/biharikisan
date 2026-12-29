/* =========================================================================
   NAVBAR + ROLE CHOOSER
   Nothing here touches existing auth, cart, search, or routing logic.
   It wires up:
     - the mobile hamburger drawer
     - category active-state
     - the Login -> User / Admin role chooser modal
   and exposes two small helpers your existing code can call:
     - updateLoginState(isLoggedIn, name)
     - updateCartCount(count)
   ========================================================================= */

(function () {
  /* ---------------- Mobile drawer ---------------- */
  const hamburgerBtn = document.getElementById('hamburgerBtn');
  const drawer = document.getElementById('mobileDrawer');
  const overlay = document.getElementById('drawerOverlay');
  const closeDrawerBtn = document.getElementById('closeDrawer');

  const modal = document.querySelector('.role-modal');
  const form = modal.querySelector('form');
  const submit = form.querySelector('[type=submit]');
  const label = submit.textContent;

  document.querySelector('.back-to-top').addEventListener('click', () => {
    window.scrollTo({top:0, behavior:matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'});
  });

  function fitDialog() {
    const view = window.visualViewport;
    if (!view || !roleOverlay.classList.contains('open')) return;
    roleOverlay.style.setProperty('--view-height', view.height + 'px');
    roleOverlay.style.setProperty('--view-top', view.offsetTop + 'px');
    if (form.contains(document.activeElement)) document.activeElement.scrollIntoView({block:'nearest'});
  }
  window.visualViewport?.addEventListener('resize', fitDialog);
  window.visualViewport?.addEventListener('scroll', fitDialog);
  form.addEventListener('submit', event => {
    if (submit.disabled) return event.preventDefault();
    submit.disabled = true;
    submit.setAttribute('aria-busy','true');
    submit.textContent = 'Signing in...';
  });
  window.addEventListener('pageshow', () => {
    submit.disabled = false;
    submit.removeAttribute('aria-busy');
    submit.textContent = label;
  });

  function openDrawer() {
    if (!drawer || !overlay || !hamburgerBtn) return;
    drawer.classList.add('open');
    closeDrawerBtn.focus();
    overlay.classList.add('open');
    drawer.setAttribute('aria-hidden', 'false');
    hamburgerBtn.setAttribute('aria-expanded', 'true');
    document.body.style.overflow = 'hidden';
  }

  function closeDrawer() {
    if (!drawer || !overlay || !hamburgerBtn) return;
    if (drawer.classList.contains('open')) hamburgerBtn.focus();
    drawer.classList.remove('open');
    overlay.classList.remove('open');
    drawer.setAttribute('aria-hidden', 'true');
    hamburgerBtn.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
  }

  if (hamburgerBtn) hamburgerBtn.addEventListener('click', openDrawer);
  if (closeDrawerBtn) closeDrawerBtn.addEventListener('click', closeDrawer);
  if (overlay) overlay.addEventListener('click', closeDrawer);

  /* ---------------- Category active-state (visual only) ---------------- */
  document.querySelectorAll('.cat-link[data-cat]').forEach((link) => {
    link.addEventListener('click', function () {
      document.querySelectorAll('.cat-link').forEach((el) => {
        el.classList.remove('active');
        if (el.matches('button')) el.setAttribute('aria-pressed', 'false');
      });
      this.classList.add('active');
      if (this.matches('button')) this.setAttribute('aria-pressed', 'true');
    });
  });

  /* ---------------- Role chooser (User / Admin) ---------------- */
  const loginBtn    = document.getElementById('loginBtn');
  const roleOverlay = document.getElementById('roleOverlay');
  const roleClose   = document.getElementById('roleClose');
  const stepChoose  = document.getElementById('stepChoose');
  const stepAdmin   = document.getElementById('stepAdmin');
  const cardUser    = document.getElementById('cardUser');
  const cardAdmin   = document.getElementById('cardAdmin');

  function showStep(step) {
    modal.setAttribute('aria-labelledby', step === 'admin' ? 'adminTitle' : 'roleTitle');
    if (stepChoose) stepChoose.hidden = step !== 'choose';
    if (stepAdmin)  stepAdmin.hidden  = step !== 'admin';
  }

  function openRoleModal() {
    if (!roleOverlay) return;
    showStep('choose');
    roleOverlay.classList.add('open');
    roleOverlay.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    fitDialog();
    if (cardUser) cardUser.focus();
  }

  function closeRoleModal() {
    if (!roleOverlay) return;
    if (roleOverlay.classList.contains('open')) loginBtn.focus();
    roleOverlay.classList.remove('open');
    roleOverlay.setAttribute('aria-hidden', 'true');
    // Don't unlock scroll if the mobile drawer is still open
    if (!drawer || !drawer.classList.contains('open')) {
      document.body.style.overflow = '';
    }
  }

  if (loginBtn) {
    loginBtn.addEventListener('click', function (e) {
      // Already logged in -> let the normal link work
      if (loginBtn.classList.contains('is-logged-in')) return;
      e.preventDefault();
      openRoleModal();
    });
  }

  // User -> normal flow (page that has both login and register)
  if (cardUser) {
    cardUser.addEventListener('click', function () {
      window.location.href = '/dash/register';
    });
  }

  // Admin -> login form only, no register
  if (cardAdmin) {
    cardAdmin.addEventListener('click', function () {
      showStep('admin');
      const firstInput = stepAdmin && stepAdmin.querySelector('input');
      if (firstInput) firstInput.focus();
    });
  }

  document.querySelectorAll('[data-back]').forEach((b) =>
    b.addEventListener('click', () => { showStep('choose'); cardAdmin.focus(); })
  );

  if (roleClose) roleClose.addEventListener('click', closeRoleModal);
  if (roleOverlay) {
    roleOverlay.addEventListener('click', function (e) {
      if (e.target === roleOverlay) closeRoleModal();
    });
  }

  /* ---------------- Escape key: close whichever is open ---------------- */
  document.addEventListener('keydown', function (e) {
    const panel = roleOverlay.classList.contains('open') ? modal : drawer.classList.contains('open') ? drawer : null;
    if (panel && e.key === 'Tab') {
      const items = [...panel.querySelectorAll('a[href], button:enabled, input')].filter(el => el.getClientRects().length);
      const first = items[0], last = items.at(-1);
      if (document.activeElement === (e.shiftKey ? first : last)) {
        e.preventDefault();
        (e.shiftKey ? last : first).focus();
      }
    }
    if (e.key !== 'Escape') return;
    closeRoleModal();
    closeDrawer();
  });

  /* ---------------- Helper: call from your existing auth check ---------------- */
  // Example: if (userIsLoggedIn) updateLoginState(true, user.firstName);
  window.updateLoginState = function (isLoggedIn, name) {
    const btn = document.getElementById('loginBtn');
    const label = document.getElementById('loginLabel');
    if (!btn || !label) return;
    if (isLoggedIn) {
      btn.classList.add('is-logged-in');
      label.textContent = name ? name.split(' ')[0] : 'Account';
      btn.setAttribute('aria-label', 'View your account');
      btn.setAttribute('title', 'Account');
      // btn.href = '/dash/account'; // uncomment if you have a separate account route
    } else {
      btn.classList.remove('is-logged-in');
      label.textContent = 'Login';
      btn.setAttribute('aria-label', 'Login or sign up');
      btn.setAttribute('title', 'Login');
    }
  };

  /* ---------------- Helper: call wherever your cart count changes ---------------- */
  // Example: updateCartCount(cartItems.length);
  window.updateCartCount = function (count) {
    const el = document.getElementById('cartCount');
    if (!el) return;
    el.textContent = count > 99 ? '99+' : String(count);
    const cartLink = document.getElementById('cartLink');
    if (cartLink) cartLink.setAttribute('aria-label', `View cart, ${count} items`);
  };
})();