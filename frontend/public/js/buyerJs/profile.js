(function () {
  'use strict';

  var dialog = document.getElementById('deleteAccountDialog');
  var form = document.getElementById('deleteAccountForm');
  if (!dialog || !form) return;

  var email = document.getElementById('deleteEmail');
  var otp = document.getElementById('deleteOtp');
  var message = document.getElementById('deleteAccountMessage');
  var sendButton = document.getElementById('sendDeleteCode');
  var submitButton = form.querySelector('[type="submit"]');

  function showMessage(text, isError) {
    message.textContent = text;
    message.classList.toggle('is-error', Boolean(isError));
  }

  document.getElementById('openDeleteDialog').addEventListener('click', function () {
    dialog.showModal();
    email.focus();
  });

  document.getElementById('cancelDeleteDialog').addEventListener('click', function () {
    dialog.close();
  });

  sendButton.addEventListener('click', async function () {
    email.value = email.value.trim();
    if (!email.reportValidity()) return;

    sendButton.disabled = true;
    showMessage('Sending verification code...', false);
    try {
      var response = await fetch('/biharikisan/auth/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email: email.value })
      });
      var data = await response.json().catch(function () { return {}; });
      if (!response.ok || data.success !== true) {
        throw new Error(data.message || 'Could not send verification code.');
      }
      showMessage('Verification code sent. Check your email.', false);
      otp.focus();
    } catch (error) {
      showMessage(error.message || 'Could not send verification code.', true);
    } finally {
      sendButton.disabled = false;
    }
  });

  form.addEventListener('submit', async function (event) {
    event.preventDefault();
    email.value = email.value.trim();
    if (!form.reportValidity()) return;

    submitButton.disabled = true;
    showMessage('Deleting account...', false);
    try {
      var response = await fetch('/biharikisan/auth/delete-account', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email: email.value, otp: otp.value.trim() })
      });
      var data = await response.json().catch(function () { return {}; });
      if (!response.ok || data.success !== true) {
        throw new Error(data.message || 'Account deletion failed.');
      }
      window.location.assign('/');
    } catch (error) {
      showMessage(error.message || 'Account deletion failed.', true);
      submitButton.disabled = false;
    }
  });

  dialog.addEventListener('click', function (event) {
    if (event.target === dialog) dialog.close();
  });
}());
