/* Meridian — shared behavior */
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
    nav.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", function () {
        nav.classList.remove("is-open");
        toggle.setAttribute("aria-expanded", "false");
      });
    });
  }

  /* ---------- Accessible form validation ---------- */
  var forms = document.querySelectorAll("form[data-validate]");

  forms.forEach(function (form) {
    var status = form.querySelector(".form-status");

    function getErrorEl(field) {
      var describedBy = field.getAttribute("aria-describedby");
      if (!describedBy) return null;
      var ids = describedBy.split(" ");
      for (var i = 0; i < ids.length; i++) {
        var el = document.getElementById(ids[i]);
        if (el && el.classList.contains("error-message")) return el;
      }
      return null;
    }

    function validateField(field) {
      var messages = [];
      var isCheckbox = field.type === "checkbox";
      var value = field.value ? field.value.trim() : "";

      if (field.hasAttribute("required")) {
        if (isCheckbox && !field.checked) {
          messages.push("Please check this box to continue.");
        } else if (!isCheckbox && value.length === 0) {
          messages.push("This field is required.");
        }
      }

      if (!messages.length && field.type === "email" && value) {
        var emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailPattern.test(value)) {
          messages.push("Enter a valid email address, like name@company.com.");
        }
      }

      if (!messages.length && field.hasAttribute("minlength") && value) {
        var min = parseInt(field.getAttribute("minlength"), 10);
        if (value.length < min) {
          messages.push("Please enter at least " + min + " characters.");
        }
      }

      var hasError = messages.length > 0;
      var errorEl = getErrorEl(field);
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
        if (field.getAttribute("data-touched") === "true") validateField(field);
      });
    });

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var allValid = true;
      fields.forEach(function (field) {
        field.setAttribute("data-touched", "true");
        if (!validateField(field)) allValid = false;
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

      if (status) {
        status.textContent = "Thanks — your message is in. We reply within one business day.";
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
