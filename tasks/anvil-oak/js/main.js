/* Anvil & Oak Woodworks — shared behavior */
(function () {
  "use strict";

  /* ---------- Mobile nav toggle ---------- */
  var toggle = document.querySelector(".nav-toggle");
  var nav = document.querySelector(".primary-nav");
  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      var isOpen = nav.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", String(isOpen));
    });
  }

  /* ---------- Generic accessible form validation ---------- */
  // Applies to any <form data-validate> on the page (contact form).
  var forms = document.querySelectorAll("form[data-validate]");

  forms.forEach(function (form) {
    var status = form.querySelector(".form-status");

    var validators = {
      required: function (field) {
        var value = field.value.trim();
        return value.length > 0 ? "" : "This field is required.";
      },
      email: function (field) {
        var value = field.value.trim();
        if (!value) return "";
        var pattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return pattern.test(value) ? "" : "Enter a valid email address, like name@example.com.";
      },
      phone: function (field) {
        var value = field.value.trim();
        if (!value) return "";
        var digits = value.replace(/\D/g, "");
        return digits.length >= 7 ? "" : "Enter a valid phone number.";
      },
      minlength: function (field) {
        var min = parseInt(field.getAttribute("minlength"), 10);
        if (!min) return "";
        var value = field.value.trim();
        if (!value) return "";
        return value.length >= min ? "" : "Please enter at least " + min + " characters.";
      },
      checkboxRequired: function (field) {
        return field.checked ? "" : "You need to agree before sending this.";
      }
    };

    function getErrorEl(field) {
      var id = field.getAttribute("aria-describedby");
      if (!id) return null;
      // a field can reference multiple ids (hint + error) — find the error one
      var ids = id.split(" ");
      for (var i = 0; i < ids.length; i++) {
        var el = document.getElementById(ids[i]);
        if (el && el.classList.contains("error-message")) return el;
      }
      return null;
    }

    function validateRadioGroup(name) {
      var group = form.querySelectorAll('input[type="radio"][name="' + name + '"]');
      if (!group.length) return true;
      var anyChecked = Array.prototype.some.call(group, function (r) { return r.checked; });
      var errorEl = document.getElementById(name + "-error");
      if (errorEl) errorEl.textContent = anyChecked ? "" : "Please choose one option.";
      return anyChecked;
    }

    function validateField(field) {
      var messages = [];
      var isCheckbox = field.type === "checkbox";
      var isRadio = field.type === "radio";

      if (isRadio) {
        return validateRadioGroup(field.name);
      }

      if (field.hasAttribute("required")) {
        var msg = isCheckbox
          ? validators.checkboxRequired(field)
          : validators.required(field);
        if (msg) messages.push(msg);
      }
      if (!messages.length && field.type === "email") {
        var emailMsg = validators.email(field);
        if (emailMsg) messages.push(emailMsg);
      }
      if (!messages.length && field.type === "tel") {
        var phoneMsg = validators.phone(field);
        if (phoneMsg) messages.push(phoneMsg);
      }
      if (!messages.length && field.hasAttribute("minlength")) {
        var minMsg = validators.minlength(field);
        if (minMsg) messages.push(minMsg);
      }

      var errorEl = getErrorEl(field);
      var hasError = messages.length > 0;

      field.setAttribute("aria-invalid", hasError ? "true" : "false");
      if (errorEl) errorEl.textContent = hasError ? messages[0] : "";

      return !hasError;
    }

    var fields = form.querySelectorAll("input, textarea, select");
    fields.forEach(function (field) {
      field.addEventListener("blur", function () {
        field.setAttribute("data-touched", "true");
        validateField(field);
      });
      field.addEventListener("input", function () {
        if (field.getAttribute("data-touched") === "true") {
          validateField(field);
        }
        // live character counter, if a counter element is linked
        var counterId = field.getAttribute("data-counter");
        if (counterId) {
          var counter = document.getElementById(counterId);
          var max = field.getAttribute("maxlength");
          if (counter && max) {
            counter.textContent = field.value.length + " / " + max;
          }
        }
      });
    });

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var allValid = true;

      fields.forEach(function (field) {
        field.setAttribute("data-touched", "true");
        var ok = validateField(field);
        if (!ok) allValid = false;
      });

      if (!allValid) {
        if (status) {
          status.textContent = "Please fix the highlighted fields before sending.";
          status.className = "form-status is-visible error";
        }
        var firstInvalid = form.querySelector('[aria-invalid="true"]');
        if (firstInvalid) firstInvalid.focus();
        return;
      }

      // No backend is wired up in this template — simulate a successful send.
      if (status) {
        status.textContent = "Thank you — your message has been sent. We reply within two business days.";
        status.className = "form-status is-visible success";
      }
      form.reset();
      fields.forEach(function (field) {
        field.removeAttribute("data-touched");
        field.setAttribute("aria-invalid", "false");
      });
    });
  });
})();
