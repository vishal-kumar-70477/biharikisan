(function () {
  'use strict';

  /* ============ API CONFIG ============

     Adjust these to match how your Express routes are mounted, e.g.
     app.use('/api/buyer', buyerRoutes)  ->  router.post('/register', register); router.post('/verify-otp', otpVerification);
  ============================================= */
  // The page and API are served by the same Express app.
  var API_BASE_URL = '';
  var ENDPOINTS = {
    register: '/biharikisan/auth/register',
    verifyOtp: '/biharikisan/auth/otp-verification'
  };

  function apiPost(path, body) {
    return fetch(API_BASE_URL + path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include', // needed so the httpOnly refreshToken cookie set by /register is stored
      body: JSON.stringify(body)
    }).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (data) {
        return { ok: res.ok && data?.success === true, status: res.status, data: data };
      });
    });
  }

  function showError(el, message) {
    if (!el) return;
    el.textContent = message;
    el.hidden = false;
    el.scrollIntoView({block:'nearest'});
  }
  function hideError(el) {
    if (!el) return;
    el.hidden = true;
    el.textContent = '';
  }

  /* ============ TABS ============ */
  var tabLogin = document.getElementById('tabLogin');
  var tabRegister = document.getElementById('tabRegister');
  var panelLogin = document.getElementById('panelLogin');
  var panelRegister = document.getElementById('panelRegister');
  var goRegisterBtn = document.getElementById('goRegister');

  function activateTab(which) {
    var loginActive = which === 'login';
    tabLogin.classList.toggle('is-active', loginActive);
    tabRegister.classList.toggle('is-active', !loginActive);
    tabLogin.setAttribute('aria-selected', loginActive);
    tabRegister.setAttribute('aria-selected', !loginActive);
    tabLogin.tabIndex = loginActive ? 0 : -1;
    tabRegister.tabIndex = loginActive ? -1 : 0;
    panelLogin.classList.toggle('is-active', loginActive);
    panelRegister.classList.toggle('is-active', !loginActive);
  }

  activateTab('login');
  document.querySelector('.tabs').addEventListener('keydown', function (event) {
    if (!['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return;
    event.preventDefault();
    const login = event.key === 'Home' || (event.key !== 'End' && event.target === tabRegister);
    activateTab(login ? 'login' : 'register');
    (login ? tabLogin : tabRegister).focus();
  });
  tabLogin.addEventListener('click', function () { activateTab('login'); });
  tabRegister.addEventListener('click', function () { activateTab('register'); });
  if (goRegisterBtn) goRegisterBtn.addEventListener('click', function () { activateTab('register'); tabRegister.focus(); });

  // Let the envelope finish opening before leaving, preserving native modified clicks.
  const otpLink = document.querySelector('.otp-login');
  function resetOtpLink() {
    otpLink.classList.remove('is-opening');
  }
  otpLink.addEventListener('click', function (event) {
    if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey ||
        event.shiftKey || event.altKey || !otpLink.getAnimations) return;
    if (otpLink.classList.contains('is-opening')) {
      event.preventDefault();
      return;
    }
    otpLink.classList.add('is-opening');
    const envelope = otpLink.querySelector('svg').getAnimations()[0];
    if (!envelope) return resetOtpLink();

    event.preventDefault();
    envelope.finished.then(function () {
      window.location.assign(otpLink.href);
    }, resetOtpLink);
  });
  window.addEventListener('pageshow', resetOtpLink);

  /* ============ PASSWORD VISIBILITY ============ */
  document.querySelectorAll('[data-toggle-pw]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var input = btn.previousElementSibling;
      var showing = input.type === 'text';
      btn.setAttribute('aria-pressed', String(!showing));
      input.type = showing ? 'password' : 'text';
      btn.setAttribute('aria-label', showing ? 'Show password' : 'Hide password');
    });
  });

  var loginForm = document.getElementById('loginForm');
  var loginError = document.getElementById('loginError');

  loginForm.addEventListener('submit', function (e) {
    e.preventDefault();

    if (loginForm.querySelector('[type=submit]').disabled) return;
    hideError(loginError);

    var email = loginForm.querySelector('[name="loginId"]').value.trim();
    var password = loginForm.querySelector('[name="password"]').value;

    if (!loginForm.reportValidity()) return;
    if (!email || !password) {
      showError(loginError, 'Email and password are required.');
      return;
    }

    var loginButton = loginForm.querySelector('button[type="submit"]');
    var originalText = loginButton.textContent;

    loginButton.disabled = true;
    loginButton.setAttribute('aria-busy', 'true');
    loginButton.textContent = 'Logging in...';

    apiPost('/biharikisan/auth/login', {
      email: email,
      password: password
    }).then(function (result) {

      loginButton.disabled = false;
      loginButton.removeAttribute('aria-busy');
      loginButton.textContent = originalText;

      if (!result.ok) {
        showError(
          loginError,
          (result.data && result.data.message) || 'Login failed.'
        );
        return;
      }

      var role = result.data.role;

      // Role ke according dashboard
      if (role === 'buyer') {
        window.location.href = '/buyerDash';
      }
      else if (role === 'seller') {
        window.location.href = '/farmerDash';
      }
      else if (role === 'driver') {
        window.location.href = '/driverDash';
      }
      else {
        showError(loginError, 'Invalid user role.');
      }

    }).catch(function (error) {

      console.error('Login error:', error);

      loginButton.disabled = false;
      loginButton.removeAttribute('aria-busy');
      loginButton.textContent = originalText;

      showError(
        loginError,
        'Connection failed. Check your network and try again.'
      );
    });
  });
  /* ============ REGISTER: STEP NAVIGATION ============ */
  var registerForm = document.getElementById('registerForm');
  var formError = document.getElementById('formError');
  var steps = Array.prototype.slice.call(registerForm.querySelectorAll('.step'));
  var progressSteps = Array.prototype.slice.call(document.querySelectorAll('#progress .progress__step'));
  var currentStep = 1;

  function goToStep(n) {
    currentStep = n;
    hideError(formError);
    steps.forEach(function (s) {
      s.classList.toggle('is-active', parseInt(s.getAttribute('data-step'), 10) === n);
    });
    progressSteps.forEach(function (p) {
      var num = parseInt(p.getAttribute('data-step'), 10);
      if (num === n) p.setAttribute('aria-current', 'step');
      else p.removeAttribute('aria-current');
      p.classList.toggle('is-active', num === n);
      p.classList.toggle('is-done', num < n);
    });
    const heading = steps[n - 1].querySelector('h1');
    heading.tabIndex = -1;
    heading.focus();
    heading.scrollIntoView({block:'nearest'});
  }

  registerForm.querySelectorAll('[data-next]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var step = btn.closest('.step');
      if (!validateStep(step)) return;
      var n = parseInt(step.getAttribute('data-step'), 10);
      goToStep(n + 1);
    });
  });

  registerForm.querySelectorAll('[data-back]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var step = btn.closest('.step');
      var n = parseInt(step.getAttribute('data-step'), 10);
      goToStep(n - 1);
    });
  });

  function validateStep(step) {
    var required = step.querySelectorAll('input[required]');
    for (var i = 0; i < required.length; i++) {
      const field = required[i];
      if (!field.value.trim() || !field.validity.valid) {
        field.setAttribute('aria-invalid', 'true');
        field.addEventListener('input', () => field.removeAttribute('aria-invalid'), {once:true});
        field.focus();
        field.setCustomValidity(field.value.trim() ? '' : 'Please fill in this field.');
        field.reportValidity();
        field.setCustomValidity('');
        return false;
      }
    }
    return true;
  }

  /* ============ FIELD REFERENCES ============ */
  var nameInput = registerForm.querySelector('input[name="fullName"]');
  var mobileInput = registerForm.querySelector('input[name="mobile"]');
  var emailInput = registerForm.querySelector('input[name="email"]');
  var villageInput = registerForm.querySelector('input[name="village"]');
  var districtInput = registerForm.querySelector('input[name="district"]');
  var stateInput = registerForm.querySelector('input[name="state"]');
  var passwordInput = registerForm.querySelector('input[name="password"]');
  var pincodeInput = registerForm.querySelector('input[name="pincode"]');

  /* ============ OTP BOXES ============ */
  document.querySelectorAll('.otp').forEach(function (group) {
    var boxes = Array.prototype.slice.call(group.querySelectorAll('.otp__box'));
    boxes.forEach(function (box, idx) {
      function fill(value) {
        const digits = value.replace(/D/g, '');
        const start = digits.length >= boxes.length ? 0 : idx;
        if (!digits) box.value = '';
        for (let i = start; i < boxes.length && i - start < digits.length; i++) {
          boxes[i].value = digits[i - start];
        }
        boxes[Math.min(start + digits.length, boxes.length - 1)].focus();
      }
      box.addEventListener('input', () => fill(box.value));
      box.addEventListener('paste', event => {
        event.preventDefault();
        fill(event.clipboardData.getData('text'));
      });
      box.addEventListener('focus', () => box.select());
      box.addEventListener('keydown', function (e) {
        if (e.key === 'Backspace' && !box.value && idx > 0) boxes[idx - 1].focus();
      });
    });
  });

  /* ============ STEP 2 -> ROLE SELECTION -> CALL /register ============ */
  var roleCards = Array.prototype.slice.call(document.querySelectorAll('.role-card'));
  var roleContinueBtn = document.getElementById('roleContinue');
  var selectedRole = null;

  function setPending(button, pending) {
    button.disabled = pending;
    button.setAttribute('aria-busy', String(pending));
    button.closest('.step').querySelector('[data-back]').disabled = pending;
    if (button === roleContinueBtn) roleCards.forEach(card => card.disabled = pending);
    else registerForm.querySelectorAll('.otp__box').forEach(box => box.readOnly = pending);
  }
  roleCards.forEach(function (card, index) {
    card.tabIndex = index === 0 ? 0 : -1;
    card.addEventListener('keydown', event => {
      if (!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(event.key)) return;
      event.preventDefault();
      const offset = ['ArrowUp','ArrowLeft'].includes(event.key) ? -1 : 1;
      const next = roleCards[(index + offset + roleCards.length) % roleCards.length];
      next.click();
      next.focus();
    });
    card.addEventListener('click', function () {
      roleCards.forEach(function (c) {
        c.tabIndex = c === card ? 0 : -1;
        c.classList.remove('is-selected');
        c.setAttribute('aria-checked', 'false');
      });
      card.classList.add('is-selected');
      card.setAttribute('aria-checked', 'true');
      selectedRole = card.getAttribute('data-role'); // 'seller' | 'buyer' | 'driver'
      roleContinueBtn.disabled = false;
    });
  });

  roleContinueBtn.addEventListener('click', function () {
    if (!selectedRole || roleContinueBtn.disabled) return;
    hideError(formError);

    var payload = {
      fullName: nameInput.value.trim(),
      email: emailInput.value.trim(),
      mobileNo: mobileInput.value.trim(),
      address: {
        village: villageInput.value.trim(),
        district: districtInput.value.trim(),
        state: stateInput.value.trim(),
        pincode: pincodeInput.value.trim(),
      },
      password: passwordInput.value.trim(),
      role: selectedRole
    };

    var originalText = roleContinueBtn.textContent;
    setPending(roleContinueBtn, true);
    roleContinueBtn.textContent = 'Creating account\u2026';

    apiPost(ENDPOINTS.register, payload).then(function (result) {
      setPending(roleContinueBtn, false);
      roleContinueBtn.textContent = originalText;
      if (result.ok) {
        var target = registerForm.querySelector('[data-step="3"] [data-target="email"]');
        if (target) target.textContent = payload.email;
        registerForm.querySelectorAll('.otp__box').forEach(box => box.value = '');
        goToStep(3);
      } else if (result.status === 409) {
        roleContinueBtn.disabled = false;
        showError(formError, (result.data && result.data.message) || 'This user already exists. Go back and check your mobile/email.');
      } else {
        roleContinueBtn.disabled = false;
        showError(formError, (result.data && result.data.message) || 'Something went wrong while creating your account. Please try again.');
      }
    }).catch(function () {
      setPending(roleContinueBtn, false);
      roleContinueBtn.textContent = originalText;
      showError(formError, 'Connection failed. Check your network and try again.');
    });
  });

  /* ============ STEP 3 -> VERIFY EMAIL OTP -> CALL /verify-otp ============ */
  var emailVerified = false;
  var verifyContinueBtn = document.getElementById('verifyContinue');

  document.querySelectorAll('[data-verify]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      hideError(formError);
      var key = btn.getAttribute('data-verify');
      var group = document.querySelector('.otp[data-otp="' + key + '"]');
      var boxes = group.querySelectorAll('.otp__box');
      var code = Array.prototype.map.call(boxes, function (b) { return b.value; }).join('');
      if (code.length < boxes.length) {
        showError(formError, 'Enter all six digits.');
        Array.from(boxes).find(b => !b.value).focus();
        return;
      }

      var originalText = btn.textContent;
      btn.textContent = 'Verifying\u2026';
      setPending(btn, true);

      apiPost(ENDPOINTS.verifyOtp, { email: emailInput.value.trim(), otp: code }).then(function (result) {
        if (result.ok) {
          btn.setAttribute('aria-busy', 'false');
          emailVerified = true;
          var badge = document.querySelector('[data-badge="' + key + '"]');
          badge.textContent = '\u2713 Verified';
          badge.classList.add('is-verified');
          btn.textContent = 'Verified';
          verifyContinueBtn.disabled = false;
          verifyContinueBtn.focus();
        } else {
          btn.textContent = originalText;
          setPending(btn, false);
          showError(formError, (result.data && result.data.message) || 'Invalid OTP. Please try again.');
        }
      }).catch(function () {
        btn.textContent = originalText;
        setPending(btn, false);
        showError(formError, 'Connection failed. Check your network and try again.');
      });
    });
  });

  registerForm.addEventListener('submit', event => event.preventDefault());
  registerForm.addEventListener('keydown', event => {
    if (event.key !== 'Enter' || event.isComposing || event.target.tagName !== 'INPUT') return;
    event.preventDefault();
    if (currentStep === 1) registerForm.querySelector('[data-next]').click();
    if (currentStep === 3) registerForm.querySelector('[data-verify]').click();
  });
  verifyContinueBtn.addEventListener('click', function () {
    if (!emailVerified) return;
    document.getElementById('sumName').textContent = nameInput.value || '\u2014';
    document.getElementById('sumRole').textContent = selectedRole || '\u2014';
    document.getElementById('sumEmail').textContent = emailInput.value || '\u2014';
    document.getElementById('sumMobile').textContent = mobileInput.value || '\u2014';
    goToStep(4);
  });

  /* ============ STEP 4 : DONE ============ */
  var dashboardBtn = document.getElementById('dashboardBtn');

  if (dashboardBtn) {
    dashboardBtn.addEventListener('click', function () {

      if (selectedRole === 'buyer') {
        window.location.href = '/buyerDash';
      }

      else if (selectedRole === 'seller') {
        window.location.href = '/farmerDash';
      }

      else if (selectedRole === 'driver') {
        window.location.href = '/driverDash';
      }

      else {
        alert('Role not selected');
      }

    });
  }
})();
