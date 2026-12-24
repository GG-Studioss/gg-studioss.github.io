/* Contact form on the home page: sends the message to the studio's Google script (Code.gs), which emails it to us. */
(function () {
  "use strict";
  var API = "https://script.google.com/macros/s/AKfycbwOfJdvpKGMmbZlfiMVZH89vCcs-GoqPJ8ffbIv3AoohIMbC4CiGoEO7DXkQjxbWMoA/exec";
  var form = document.getElementById("contact-form"), msg = document.getElementById("contact-msg");
  var done = document.getElementById("contact-done"), send = form.querySelector("button[type=submit]");
  var ERRORS = {
    missing: "Please fill in every field.",
    email: "That email address does not look right. Please check it.",
    busy: "We are getting a lot of messages right now. Please try again in a minute."
  };

  // Links such as ./?subject=Privacy%20request#contact fill in the subject
  var subject = new URLSearchParams(location.search).get("subject");
  if (subject) form.elements.subject.value = subject.slice(0, 120);

  function fail(text) {
    msg.textContent = text || "Your message was not sent. Please try again, or ";
    if (!text) {
      var a = document.createElement("a");
      a.href = "mailto:hr.ggstudios@gmail.com?subject=" + encodeURIComponent(form.elements.subject.value) +
               "&body=" + encodeURIComponent(form.elements.message.value);
      a.textContent = "send it from your email app";
      msg.appendChild(a);
      msg.appendChild(document.createTextNode("."));
    }
    send.disabled = false;
    send.lastChild.textContent = "Send message";
  }
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    msg.textContent = "";
    send.disabled = true;
    send.lastChild.textContent = "Sending...";
    fetch(API, { method: "POST", body: new URLSearchParams(new FormData(form)) })
      .then(function (r) { return r.json(); })
      .then(function (data) {
        if (!data.ok) return fail(ERRORS[data.error]);
        document.getElementById("contact-to").textContent = form.elements.email.value.trim();
        form.reset();
        form.hidden = true;
        done.hidden = false;
        done.focus();
      })
      .catch(function () { fail(); });
  });
  document.getElementById("contact-again").addEventListener("click", function () {
    done.hidden = true;
    form.hidden = false;
    send.disabled = false;
    send.lastChild.textContent = "Send message";
    form.elements.email.focus();
  });
})();
