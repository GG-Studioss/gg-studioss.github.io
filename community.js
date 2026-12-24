/* GG Studio community page: shows the posts from the studio's Google Sheet and sends the join form to it.
 * API is the address of the "Website" web app (Code.gs in the Sheet), ending in /exec.
 */
(function () {
  "use strict";
  var API = "https://script.google.com/macros/s/AKfycbwOfJdvpKGMmbZlfiMVZH89vCcs-GoqPJ8ffbIv3AoohIMbC4CiGoEO7DXkQjxbWMoA/exec";

  /* ---------- Posts ---------- */
  var box = document.getElementById("posts"), more = document.getElementById("more");
  var PAGE = 6, posts = [], shown = 0;

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    return e;
  }
  function note(text) {
    box.textContent = "";
    box.appendChild(el("p", "post-note", text));
  }
  function niceDate(d) {
    var p = d.split("-");
    var date = new Date(+p[0], p[1] - 1, +p[2]);
    return isNaN(date) ? d : date.toLocaleDateString("en", { year: "numeric", month: "long", day: "numeric" });
  }
  // Pictures live in the studio's Google Drive
  function picture(id, i, total, title) {
    var a = el("a"), img = el("img"), base = "https://lh3.googleusercontent.com/d/" + id;
    a.href = base + "=w1600"; a.target = "_blank"; a.rel = "noopener";
    img.alt = title + (total > 1 ? ", image " + (i + 1) + " of " + total : "");
    img.loading = "lazy";
    img.referrerPolicy = "no-referrer";
    img.onerror = function () { // second address for the same picture, then give up quietly
      img.onerror = function () { a.remove(); };
      img.src = "https://drive.google.com/thumbnail?id=" + id + "&sz=w1200";
    };
    img.src = base + "=w1200";
    a.appendChild(img);
    return a;
  }
  function showMore() {
    posts.slice(shown, shown + PAGE).forEach(function (p) {
      var card = el("article", "post"), meta = el("div", "post-meta"), time = el("time", "", niceDate(p.date));
      time.dateTime = p.date;
      if (p.label) meta.appendChild(el("span", "post-label", p.label));
      meta.appendChild(time);
      card.appendChild(meta);
      card.appendChild(el("h3", "", p.title));
      card.appendChild(el("p", "", p.text));
      var ids = (p.images || []).filter(function (id) { return /^[\w-]+$/.test(id); });
      if (ids.length) {
        var pics = el("div", "post-pics" + (ids.length > 1 ? " many" : ""));
        ids.forEach(function (id, i) { pics.appendChild(picture(id, i, ids.length, p.title)); });
        card.appendChild(pics);
      }
      if (/^https:\/\//.test(p.link)) {
        var a = el("a", "", "Read more");
        a.href = p.link; a.target = "_blank"; a.rel = "noopener";
        a.setAttribute("aria-label", "Read more: " + p.title);
        card.appendChild(a);
      }
      box.appendChild(card);
    });
    shown += PAGE;
    more.hidden = shown >= posts.length;
  }
  function load() {
    if (!API) return note("News is on its way. Please check back soon.");
    fetch(API + "?posts=1").then(function (r) { return r.json(); }).then(function (data) {
      posts = data.posts;
      box.textContent = "";
      if (posts.length) showMore(); else note("No posts yet. Join now and be here for the first one.");
    }).catch(function () { note("The news could not load. Please refresh the page to try again."); });
  }
  more.addEventListener("click", showMore);
  load();

  /* ---------- Join form ---------- */
  var form = document.getElementById("join-form"), msg = document.getElementById("join-msg");
  var send = form.querySelector("button[type=submit]");
  var ERRORS = {
    missing: "Please fill in every field and tick the box.",
    email: "That email address does not look right. Please check it.",
    busy: "Lots of people are joining right now. Please try again in a minute."
  };
  var FAILED = "Something went wrong and you have not been added yet. Please try again.";

  function fail(text) {
    msg.textContent = text;
    send.disabled = false;
    send.lastChild.textContent = "Join the community";
  }
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (!API) return fail("Sign-ups are not open yet. Please check back soon.");
    msg.textContent = "";
    send.disabled = true;
    send.lastChild.textContent = "Joining...";
    fetch(API, { method: "POST", body: new URLSearchParams(new FormData(form)) })
      .then(function (r) { return r.json(); })
      .then(function (data) {
        if (!data.ok) return fail(ERRORS[data.error] || FAILED);
        var done = document.getElementById("join-done");
        document.getElementById("join-name").textContent = form.elements.first.value.trim();
        form.reset();
        form.hidden = true;
        done.hidden = false;
        done.focus();
      })
      .catch(function () { fail(FAILED); });
  });
})();
