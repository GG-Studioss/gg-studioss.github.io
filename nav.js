/* GG Studio header. Loaded right after <nav>, so the first paint is already correct.
 *  - .is-top      while the page is at the top: the bar is see-through and the hero glow runs behind it
 *  - aria-current on the home page: marks the menu link of the section on screen
 * Without this file the bar simply stays dark glass.
 */
(function () {
  "use strict";
  var nav = document.querySelector(".nav");
  var links = {}, sections = [], queued = false;

  function update() {
    queued = false;
    nav.classList.toggle("is-top", window.scrollY < 12);
    if (!sections.length) return;
    var line = window.innerHeight * 0.4, current = "";
    sections.forEach(function (s) {
      if (s.getBoundingClientRect().top <= line) current = s.classList.contains("games") ? "games" : s.id;
    });
    Object.keys(links).forEach(function (id) {
      if (id === current) links[id].setAttribute("aria-current", "true");
      else links[id].removeAttribute("aria-current");
    });
  }
  function queue() {
    if (!queued) { queued = true; requestAnimationFrame(update); }
  }

  update();
  window.addEventListener("scroll", queue, { passive: true });
  window.addEventListener("resize", queue);
  window.addEventListener("load", function () { update(); nav.classList.add("is-ready"); });
  document.addEventListener("DOMContentLoaded", function () {
    nav.querySelectorAll('ul a[href^="#"]:not(.nav-cta)').forEach(function (a) {
      links[a.getAttribute("href").slice(1)] = a;
    });
    if (Object.keys(links).length) sections = [].slice.call(document.querySelectorAll("section"));
    update();
  });
})();
