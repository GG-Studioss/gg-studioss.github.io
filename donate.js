/* GG Studio donations.
 *
 * ONE PLACE TO SET THE LINK: put the studio's donation page in DONATE_URL below
 * (for example a Ko-fi, Buy Me a Coffee or PayPal link). Then bump the ?v= on the
 * <script src="donate.js?v=..."> tag of every page, so visitors get the new file.
 *
 * Until a real link is set, everything donation-related stays hidden on the live
 * site and only shows on a local test server (localhost / 127.0.0.1).
 *
 * Markup it uses:
 *   [data-donate-link]  links whose href is set to DONATE_URL
 *   [data-donate-only]  elements kept hidden (via the hidden attribute) until a link is set
 *   <script src="donate.js" data-game="Game name">  adds the "Enjoying ...?" popup on a game page
 *
 * Every page that loads this file also gets a small round Patreon button in the bottom
 * corner. The first click opens it to "Support us on Patreon", the next one goes to Patreon.
 * Clicking anywhere else makes it round again. It steps aside while the game-page popup is open.
 */
(function () {
  "use strict";

  var DONATE_URL = "https://www.patreon.com/ggstudio11"; // the studio's Patreon page

  var HIDE_DAYS = 14;          // after close or click, stay away this long
  var SCROLL_SHARE = 0.6;      // show after the visitor has scrolled past 60% of the page...
  var ENGAGED_MS = 40000;      // ...or spent 40 seconds on it (tab visible), whichever comes first
  var KEY_HIDE = "gg-donate-hide-until";
  var KEY_SEEN = "gg-donate-seen";
  var PATREON_ICON = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><path d="M22.957 7.21c-.004-3.064-2.391-5.576-5.191-6.482-3.478-1.125-8.064-.962-11.384.604C2.357 3.231 1.093 7.391 1.046 11.54c-.039 3.411.302 12.396 5.369 12.46 3.765.047 4.326-4.804 6.068-7.141 1.24-1.662 2.836-2.132 4.801-2.618 3.376-.836 5.678-3.501 5.673-7.031Z"/></svg>';

  var script = document.currentScript;
  var gameName = script && script.getAttribute("data-game");

  var isPlaceholder = !/^https:\/\//.test(DONATE_URL);
  var isLocal = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
  if (isPlaceholder && !isLocal) return; // nothing to show until the real link is set

  function store(kind) {
    try { return window[kind]; } catch (e) { return null; }
  }

  // Links and sections.
  document.querySelectorAll("[data-donate-link]").forEach(function (a) {
    a.href = DONATE_URL;
    a.target = "_blank";
    a.rel = "noopener";
  });
  document.querySelectorAll("[data-donate-only]").forEach(function (el) {
    el.hidden = false;
  });

  // Floating button, on every page.
  var fab = document.createElement("a");
  fab.className = "donate-fab";
  fab.href = DONATE_URL;
  fab.target = "_blank";
  fab.rel = "noopener";
  fab.innerHTML = PATREON_ICON + "<span>Support us on Patreon</span>";
  function fabOpen(on) {
    fab.classList.toggle("is-open", on);
    fab.setAttribute("aria-expanded", String(on));
  }
  fabOpen(false);
  fab.addEventListener("click", function (e) {
    if (fab.classList.contains("is-open") && e.detail < 2) { // detail 2: the second half of a double click
      setTimeout(function () { fabOpen(false); }, 0);
      return;
    }
    e.preventDefault();
    fabOpen(true);
    fab.focus({ preventScroll: true }); // Safari does not focus a clicked link by itself
  });
  fab.addEventListener("blur", function () { fabOpen(false); });
  document.addEventListener("pointerdown", function (e) { if (!fab.contains(e.target)) fabOpen(false); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") fabOpen(false); });
  document.body.appendChild(fab);
  document.body.classList.add("has-donate-fab"); // footer leaves room for it
  function fabVisible(on) { fabOpen(false); fab.classList.toggle("is-hidden", !on); }

  if (!gameName) return; // the popup is only for game pages

  // Popup: once per visit, and not again for HIDE_DAYS after it was closed or used.
  var local = store("localStorage"), session = store("sessionStorage");
  try {
    if (session && session.getItem(KEY_SEEN)) return;
    if (local && Number(local.getItem(KEY_HIDE)) > Date.now()) return;
  } catch (e) { /* storage blocked: still fine to show once */ }

  var iconEl = document.querySelector(".icon-lg");
  var card = null, timer = null, visibleMs = 0, lastTick = Date.now();

  function scrolledEnough() {
    var doc = document.documentElement;
    var seen = (window.scrollY || doc.scrollTop) + window.innerHeight;
    return window.scrollY > 0 && seen / doc.scrollHeight >= SCROLL_SHARE;
  }

  function onScroll() { if (scrolledEnough()) show(); }

  function tick() {
    var now = Date.now();
    if (!document.hidden) visibleMs += now - lastTick;
    lastTick = now;
    if (visibleMs >= ENGAGED_MS) show();
  }

  function stopWatching() {
    window.removeEventListener("scroll", onScroll);
    clearInterval(timer);
  }

  function remember() {
    try { if (local) local.setItem(KEY_HIDE, String(Date.now() + HIDE_DAYS * 864e5)); } catch (e) {}
  }

  function close() {
    if (!card) return;
    remember();
    document.removeEventListener("keydown", onKey);
    card.classList.remove("is-open");
    fabVisible(true);
    var el = card;
    card = null;
    setTimeout(function () { el.remove(); }, 400);
  }

  function onKey(e) {
    if (e.key === "Escape" || e.key === "Esc") close();
  }

  function show() {
    if (card) return;
    stopWatching();
    try { if (session) session.setItem(KEY_SEEN, "1"); } catch (e) {}

    card = document.createElement("aside");
    card.className = "donate-pop";
    card.setAttribute("role", "dialog");
    card.setAttribute("aria-modal", "false");
    card.setAttribute("aria-labelledby", "donate-pop-title");
    card.setAttribute("aria-describedby", "donate-pop-text");
    card.innerHTML =
      '<button type="button" class="donate-pop-x" aria-label="Close">&times;</button>' +
      '<div class="donate-pop-row">' +
        (iconEl ? '<img class="donate-pop-icon" alt="" src="' + iconEl.getAttribute("src") + '">' : "") +
        '<div>' +
          '<p class="donate-pop-title" id="donate-pop-title"></p>' +
          '<p class="donate-pop-text" id="donate-pop-text">We are a small independent studio. Supporting us on Patreon helps us make more games.</p>' +
        '</div>' +
      '</div>' +
      '<div class="donate-pop-actions">' +
        '<a class="btn btn-red" target="_blank" rel="noopener">' + PATREON_ICON + 'Support on Patreon</a>' +
        '<button type="button" class="donate-pop-later">Maybe later</button>' +
      '</div>';
    card.querySelector(".donate-pop-title").textContent = "Enjoying " + gameName + "?";
    var link = card.querySelector("a");
    link.href = DONATE_URL;
    link.addEventListener("click", function () { remember(); setTimeout(close, 0); });
    card.querySelector(".donate-pop-x").addEventListener("click", close);
    card.querySelector(".donate-pop-later").addEventListener("click", close);
    document.addEventListener("keydown", onKey);

    fabVisible(false);
    document.body.appendChild(card);
    card.getBoundingClientRect(); // let the start position apply, so it slides in
    card.classList.add("is-open");
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  timer = setInterval(tick, 1000);
})();
