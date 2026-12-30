(function () {
  'use strict';

  // Phone menu: close it after a link is chosen or on Escape.
  var menu = document.querySelector('.menu');
  menu.addEventListener('click', function (e) { if (e.target.closest('a')) menu.open = false; });
  menu.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && menu.open) { menu.open = false; menu.querySelector('summary').focus(); }
  });

  // Floating request button: shown unless another request button, the form or the footer is on screen.
  var floating = document.querySelector('.float-cta');
  if (floating && 'IntersectionObserver' in window) {
    var inView = new Set();
    var watcher = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) { inView[entry.isIntersecting ? 'add' : 'delete'](entry.target); });
      floating.classList.toggle('on', inView.size === 0);
    });
    document.querySelectorAll('main .btn[href="#request"], #request, footer').forEach(function (el) { watcher.observe(el); });
  }

  var form = document.getElementById('seat-form');
  var button = form.querySelector('button[type="submit"]');
  var formError = document.getElementById('form-error');
  var confirmation = document.getElementById('confirmation');
  var sending = false;
  form.noValidate = true;

  function required(message) {
    return function (value) { return value.trim() ? '' : message; };
  }
  var checks = {
    firstName: required('Please enter your first name.'),
    lastName: required('Please enter your last name.'),
    email: function (value) {
      value = value.trim();
      if (!value) return 'Please enter your email address.';
      return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) ? '' : 'Please enter a complete email address.';
    }
  };

  function check(name) {
    var input = form.elements[name];
    var error = document.getElementById(name + '-error');
    var message = checks[name](input.value);
    input.setAttribute('aria-invalid', message ? 'true' : 'false');
    error.textContent = message;
    error.hidden = !message;
    return !message;
  }

  Object.keys(checks).forEach(function (name) {
    var input = form.elements[name];
    input.addEventListener('blur', function () { if (input.value) check(name); });
    input.addEventListener('input', function () {
      if (input.getAttribute('aria-invalid') === 'true') check(name);
    });
  });

  function showFormError(message) {
    formError.textContent = message;
    formError.hidden = false;
  }

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    if (sending) return;
    formError.hidden = true;

    var invalid = Object.keys(checks).filter(function (name) { return !check(name); });
    if (invalid.length) { form.elements[invalid[0]].focus(); return; }

    // Never confirm a request that has nowhere to go.
    var endpoint = form.dataset.endpoint.trim();
    if (!endpoint) {
      showFormError('This form isn’t connected yet, so your note was not sent.');
      return;
    }

    var data = {};
    ['firstName', 'lastName', 'email', 'organization', 'carrying', 'referral'].forEach(function (name) {
      data[name] = form.elements[name].value.trim();
    });
    var chosen = form.querySelector('input[name="turningPoint"]:checked');
    data.turningPoint = chosen ? chosen.value : '';
    data.submittedAt = new Date().toISOString();
    data.pageUrl = window.location.href;

    sending = true;
    button.disabled = true;
    button.textContent = 'Sending…';

    fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify(data)
    }).then(function (response) {
      if (!response.ok) throw new Error('Request failed: ' + response.status);
      document.getElementById('form-container').hidden = true;
      confirmation.hidden = false;
      confirmation.focus();
    }).catch(function () {
      showFormError('Something went wrong while sending your note. Please try again.');
    }).finally(function () {
      sending = false;
      button.disabled = false;
      button.textContent = 'Here I am.';
    });
  });
})();
