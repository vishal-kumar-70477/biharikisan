(function () {
  'use strict';

  var form = document.getElementById('otpVerificationForm');
  var input = form && form.elements.otp;
  var message = document.getElementById('otpMessage');
  if (!form || !input || !message) return;

  function showMessage(text) {
    message.textContent = text;
    message.hidden = false;
    message.classList.add('is-error');
  }

  input.addEventListener('input', function () {
    input.value = input.value.replace(/\D/g, '').slice(0, 6);
    input.removeAttribute('aria-invalid');
    message.hidden = true;
  });

  form.addEventListener('submit', async function (event) {
    event.preventDefault();
    message.hidden = true;
    if (!form.reportValidity()) return;
    if (!/^\d{6}$/.test(input.value)) {
      input.setAttribute('aria-invalid', 'true');
      showMessage('Please enter the complete 6-digit code.');
      input.focus();
      return;
    }

    var button = form.querySelector('button[type="submit"]');
    var oldText = button.innerHTML;
    button.disabled = true;
    button.setAttribute('aria-busy', 'true');
    button.textContent = 'Verifying…';

    try {
      var response = await fetch('/biharikisan/auth/login-by-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email: form.elements.email.value, otp: input.value })
      });
      var data = await response.json().catch(function () { return {}; });
      if (!response.ok || data.success !== true) {
        throw new Error(data.message || 'That code could not be verified. Please check it and try again.');
      }

      var destinations = { buyer: '/buyerDash', seller: '/farmerDash', driver: '/driverDash', admin: '/adminDashboard' };
      var destination = destinations[data.role];
      if (!destination) throw new Error('Your account role could not be identified. Please contact support.');
      window.location.assign(destination);
    } catch (error) {
      showMessage(error.message || 'Something went wrong. Please try again.');
      button.disabled = false;
      button.removeAttribute('aria-busy');
      button.innerHTML = oldText;
    }
  });
}());
