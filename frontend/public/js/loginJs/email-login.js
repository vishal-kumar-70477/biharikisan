(function () {
  'use strict';

  var form = document.getElementById('emailLoginForm');
  var emailInput = form && form.elements.email;
  var message = document.getElementById('emailMessage');
  if (!form || !emailInput || !message) return;

  function showMessage(text, isError) {
    message.textContent = text;
    message.hidden = false;
    message.classList.toggle('is-error', Boolean(isError));
    message.classList.toggle('is-success', !isError);
  }

  form.addEventListener('submit', async function (event) {
    event.preventDefault();
    message.hidden = true;
    emailInput.value = emailInput.value.trim();
    if (!form.reportValidity()) return;

    var button = form.querySelector('button[type="submit"]');
    var oldText = button.innerHTML;
    button.disabled = true;
    button.setAttribute('aria-busy', 'true');
    button.textContent = 'Sending code…';

    try {
      var response = await fetch('/biharikisan/auth/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email: emailInput.value })
      });
      var data = await response.json().catch(function () { return {}; });
      if (!response.ok || data.success !== true) {
        throw new Error(data.message || 'We could not send a code. Check your email and try again.');
      }
      window.location.assign('/login-with-otp/verify?email=' + encodeURIComponent(emailInput.value));
    } catch (error) {
      showMessage(error.message || 'Something went wrong. Please try again.', true);
      button.disabled = false;
      button.removeAttribute('aria-busy');
      button.innerHTML = oldText;
    }
  });
}());
