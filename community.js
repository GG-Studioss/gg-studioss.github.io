/* GG Studio community page: shows the posts from the studio's Google Sheet, and sends reactions and the join form to it.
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
  /* ---------- Reactions ---------- */
  // Same names as REACTIONS in Code.gs
  var REACTIONS = [
    { key: "like", name: "Like", icon: "\uD83D\uDC4D" }, { key: "celebrate", name: "Celebrate", icon: "\uD83D\uDC4F" },
    { key: "love", name: "Love", icon: "\u2764\uFE0F" }, { key: "fire", name: "Fire", icon: "\uD83D\uDD25" },
    { key: "funny", name: "Funny", icon: "\uD83D\uDE04" }
  ];
  // { id: random code, posts: { postId: "like" } }, kept in this browser so a visitor has one reaction per post
  var mine = {};
  try { mine = JSON.parse(localStorage.getItem("gg-reactions")) || {}; } catch (e) {}
  mine.posts = mine.posts || {};
  function visitor() {
    if (!mine.id) mine.id = Array.from(crypto.getRandomValues(new Uint8Array(16)), function (b) { return ("0" + b.toString(16)).slice(-2); }).join("");
    return mine.id;
  }
  function remember() { try { localStorage.setItem("gg-reactions", JSON.stringify(mine)); } catch (e) {} }

  function reactionBar(post) {
    var bar = el("div", "react"), pick = el("div", "react-pick"), btn = el("button", "react-btn"), sum = el("span", "react-sum"), err = el("span", "react-err");
    var icon = el("span", "react-icon"), word = el("span");
    var counts = Object.assign({}, post.reactions), saved = mine.posts[post.id] || "", now = saved, busy = false, timer;
    if (saved && !counts[saved]) counts[saved] = 1;
    btn.type = "button";
    btn.setAttribute("aria-haspopup", "true");
    btn.appendChild(icon); btn.appendChild(word);
    pick.setAttribute("role", "group");
    pick.setAttribute("aria-label", "Choose a reaction");
    err.setAttribute("role", "alert");

    function find(key) { return REACTIONS.filter(function (r) { return r.key === key; })[0]; }
    function open(yes) {
      clearTimeout(timer);
      bar.classList.toggle("open", yes);
      btn.setAttribute("aria-expanded", yes);
    }
    function draw() {
      var r = find(now);
      icon.textContent = (r || REACTIONS[0]).icon;
      word.textContent = (r || REACTIONS[0]).name;
      btn.classList.toggle("on", !!r);
      btn.setAttribute("aria-label", r ? "You reacted: " + r.name + ". Change your reaction" : "React to this post");
      [].forEach.call(pick.children, function (b, i) { b.setAttribute("aria-pressed", REACTIONS[i].key === now); });
      var used = REACTIONS.filter(function (x) { return counts[x.key] > 0; }).sort(function (a, b) { return counts[b.key] - counts[a.key]; });
      var total = used.reduce(function (n, x) { return n + counts[x.key]; }, 0);
      sum.textContent = "";
      if (!total) { sum.textContent = "Be the first to react"; sum.removeAttribute("title"); return; }
      var icons = el("span", "react-icons");
      icons.setAttribute("aria-hidden", "true");
      used.slice(0, 3).forEach(function (x) { icons.appendChild(el("i", "", x.icon)); });
      sum.appendChild(icons);
      sum.appendChild(el("span", "", total + (total === 1 ? " reaction" : " reactions")));
      sum.title = used.map(function (x) { return x.name + " " + counts[x.key]; }).join(", ");
    }
    function choose(key) {
      key = key === now ? "" : key; // the same one again takes it back
      if (now) counts[now]--;
      if (key) counts[key] = (counts[key] || 0) + 1;
      now = key;
      err.textContent = "";
      open(false);
      draw();
      send();
    }
    // Shows the choice at once and saves it behind the scenes, one request at a time
    function send() {
      if (busy || now === saved) return;
      busy = true;
      var sent = now;
      fetch(API, { method: "POST", body: new URLSearchParams({ form: "react", post: post.id, visitor: visitor(), reaction: sent }) })
        .then(function (r) { return r.json(); })
        .then(function (data) {
          if (!data.ok) throw new Error(data.error);
          busy = false;
          saved = sent;
          if (sent) mine.posts[post.id] = sent; else delete mine.posts[post.id];
          remember();
          if (now === saved) { counts = data.reactions; draw(); } else send();
        })
        .catch(function () {
          busy = false;
          if (now) counts[now]--;
          if (saved) counts[saved] = (counts[saved] || 0) + 1;
          now = saved;
          draw();
          err.textContent = "Your reaction was not saved. Please try again.";
        });
    }

    REACTIONS.forEach(function (r) {
      var b = el("button");
      b.type = "button";
      b.setAttribute("aria-label", r.name);
      b.appendChild(el("span", "react-emoji", r.icon));
      b.appendChild(el("span", "react-name", r.name));
      b.addEventListener("click", function () { choose(r.key); if (document.activeElement === b) btn.focus(); });
      pick.appendChild(b);
    });
    // Mouse: hover shows the choices, a click likes or takes it back. Touch and keyboard: the button opens the choices.
    var mouse = false, wrap = el("div", "react-wrap");
    wrap.addEventListener("pointerenter", function (e) {
      mouse = e.pointerType === "mouse";
      if (mouse) { clearTimeout(timer); timer = setTimeout(open, 180, true); }
    });
    wrap.addEventListener("pointerleave", function (e) {
      if (e.pointerType === "mouse") { mouse = false; clearTimeout(timer); timer = setTimeout(open, 300, false); }
    });
    btn.addEventListener("click", function (e) {
      if (mouse && e.detail) return choose(now || "like");
      open(!bar.classList.contains("open"));
    });
    wrap.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && bar.classList.contains("open")) { open(false); btn.focus(); }
    });
    document.addEventListener("pointerdown", function (e) { if (!wrap.contains(e.target)) open(false); });
    wrap.addEventListener("focusout", function (e) { if (e.relatedTarget && !wrap.contains(e.relatedTarget)) open(false); });

    open(false);
    draw();
    wrap.appendChild(btn); wrap.appendChild(pick);
    bar.appendChild(wrap); bar.appendChild(sum); bar.appendChild(err);
    return bar;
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
      if (p.id) card.appendChild(reactionBar(p));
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

  // The browser remembers the first name and joining date, so members are not asked to join again
  var page = document.documentElement.classList, done = document.getElementById("join-done");
  function member(name, since, joined) { // joined: "new" or "already" right after sending the form
    var date = document.getElementById("join-since");
    document.getElementById("join-hello").textContent = "Welcome" + (joined === "new" ? "" : " back") + (name ? ", " + name : "") + "!";
    document.getElementById("join-text").textContent = joined === "already" ? "You are already a member of the GG Studio community."
      : "You are part of the GG Studio community. Thank you for joining.";
    date.hidden = !/^\d{4}-\d\d-\d\d$/.test(since);
    date.textContent = date.hidden ? "" : "Member since " + niceDate(since);
    page.add("is-member");
    try {
      localStorage.setItem("gg-member", name);
      localStorage.setItem("gg-member-since", since);
    } catch (e) {}
  }
  if (page.contains("is-member")) member(localStorage.getItem("gg-member"), localStorage.getItem("gg-member-since") || "");
  document.getElementById("join-already").addEventListener("click", function () { member("", ""); done.focus(); });
  document.getElementById("join-again").addEventListener("click", function () {
    try {
      localStorage.removeItem("gg-member");
      localStorage.removeItem("gg-member-since");
    } catch (e) {}
    page.remove("is-member");
    form.elements.first.focus();
  });

  function ready() {
    send.disabled = false;
    send.lastChild.textContent = "Join the community";
  }
  function fail(text) {
    msg.textContent = text;
    ready();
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
        member(form.elements.first.value.trim(), data.since || "", data.already ? "already" : "new");
        form.reset();
        ready();
        done.focus();
      })
      .catch(function () { fail(FAILED); });
  });
})();
