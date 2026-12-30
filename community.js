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
  // A picture opens the link of its post. Without a link it is just a picture
  function picture(id, i, total, title, link) {
    var frame = el(link ? "a" : "div"), img = el("img"), base = "https://lh3.googleusercontent.com/d/" + id;
    if (link) { frame.href = link; frame.target = "_blank"; frame.rel = "noopener"; }
    img.alt = title + (total > 1 ? ", image " + (i + 1) + " of " + total : "");
    img.loading = "lazy";
    img.referrerPolicy = "no-referrer";
    img.onerror = function () { // second address for the same picture, then give up quietly
      img.onerror = function () { frame.remove(); };
      img.src = "https://drive.google.com/thumbnail?id=" + id + "&sz=w1200";
    };
    img.src = base + "=w1200";
    frame.appendChild(img);
    return frame;
  }
  /* ---------- Reactions ---------- */
  // Same names as REACTIONS in Code.gs
  var REACTIONS = [
    { key: "like", name: "Like", icon: "\uD83D\uDC4D" }, { key: "celebrate", name: "Celebrate", icon: "\uD83D\uDC4F" },
    { key: "love", name: "Love", icon: "\u2764\uFE0F" }, { key: "fire", name: "Fire", icon: "\uD83D\uDD25" },
    { key: "funny", name: "Funny", icon: "\uD83D\uDE04" }
  ];
  // Only members can react. The browser keeps { posts: { postId: "like" } } to show the member's own choice.
  // "id" is a random code from before reactions were for members only; Code.gs swaps it for the member code.
  var mine = {};
  try { mine = JSON.parse(localStorage.getItem("gg-reactions")) || {}; } catch (e) {}
  mine.posts = mine.posts || {};
  var bars = []; // one function per post on the page, to show the member's reactions after signing in
  var memberCode = "";
  try { memberCode = localStorage.getItem("gg-member-code") || ""; } catch (e) {}
  function remember() { try { localStorage.setItem("gg-reactions", JSON.stringify(mine)); } catch (e) {} }

  function reactionBar(post) {
    var bar = el("div", "react"), pick = el("div", "react-pick"), btn = el("button", "react-btn"), sum = el("span", "react-sum"), err = el("span", "react-err");
    var icon = el("span", "react-icon"), word = el("span");
    var counts = Object.assign({}, post.reactions), saved = mine.posts[post.id] || "", now = saved, busy = false, timer;
    var gate = el("div", "react-gate"), join = el("a", "", "Join for free");
    if (saved && !counts[saved]) counts[saved] = 1;
    bars.push(function () {
      now = saved = mine.posts[post.id] || "";
      if (saved && !counts[saved]) counts[saved] = 1;
      askJoin(false);
      draw();
    });
    // Shown instead of the choices when the visitor is not a member yet
    function askJoin(yes) {
      gate.textContent = "";
      gate.hidden = !yes;
      if (!yes) return;
      open(false);
      gate.appendChild(el("b", "", page.contains("is-member") ? "Confirm your email once to react" : "Only members can react"));
      if (!page.contains("is-member")) gate.appendChild(join);
      gate.appendChild(emailForm(page.contains("is-member") ? "" : "Already a member?", function () { btn.focus(); open(true); }));
    }
    join.href = "#join";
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
      if (!memberCode) return askJoin(true);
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
      fetch(API, { method: "POST", body: new URLSearchParams({ form: "react", post: post.id, member: memberCode, old: mine.id || "", reaction: sent }) })
        .then(function (r) { return r.json(); })
        .then(function (data) {
          if (!data.ok) throw new Error(data.error);
          busy = false;
          saved = sent;
          if (sent) mine.posts[post.id] = sent; else delete mine.posts[post.id];
          remember();
          if (now === saved) { counts = data.reactions; draw(); } else send();
        })
        .catch(function (e) {
          busy = false;
          if (now) counts[now]--;
          if (saved) counts[saved] = (counts[saved] || 0) + 1;
          now = saved;
          draw();
          if (e.message !== "member") { err.textContent = "Your reaction was not saved. Please try again."; return; }
          memberCode = ""; // no longer in the members list
          try { localStorage.removeItem("gg-member-code"); } catch (x) {}
          askJoin(true);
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
      if (mouse && memberCode) { clearTimeout(timer); timer = setTimeout(open, 180, true); }
    });
    wrap.addEventListener("pointerleave", function (e) {
      if (e.pointerType === "mouse") { mouse = false; clearTimeout(timer); timer = setTimeout(open, 300, false); }
    });
    btn.addEventListener("click", function (e) {
      if (!memberCode) return askJoin(gate.hidden);
      if (mouse && e.detail) return choose(now || "like");
      open(!bar.classList.contains("open"));
    });
    wrap.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && bar.classList.contains("open")) { open(false); btn.focus(); }
    });
    document.addEventListener("pointerdown", function (e) { if (!wrap.contains(e.target)) open(false); });
    wrap.addEventListener("focusout", function (e) { if (e.relatedTarget && !wrap.contains(e.relatedTarget)) open(false); });

    open(false);
    askJoin(false);
    draw();
    wrap.appendChild(btn); wrap.appendChild(pick);
    bar.appendChild(wrap); bar.appendChild(sum); bar.appendChild(err); bar.appendChild(gate);
    return bar;
  }

  // The video's picture with a play button. The YouTube player only loads after a click, which keeps the page fast
  function video(url, title) {
    var m = /^https:\/\/(?:youtu\.be|www\.youtube\.com\/(shorts))\/([\w-]{11})$/.exec(url || "");
    if (!m) return null;
    var frame = el("div", "post-video" + (m[1] ? " short" : "")), btn = el("button"), img = el("img"), out = el("a", "", "Watch on YouTube");
    btn.type = "button";
    btn.setAttribute("aria-label", "Play video: " + title);
    img.src = "https://i.ytimg.com/vi/" + m[2] + "/hqdefault.jpg";
    img.alt = ""; img.loading = "lazy";
    btn.appendChild(img);
    btn.appendChild(el("span"));
    btn.addEventListener("click", function () {
      var player = el("iframe");
      player.src = "https://www.youtube-nocookie.com/embed/" + m[2] + "?autoplay=1&rel=0&playsinline=1";
      player.title = title;
      player.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
      player.allowFullscreen = true;
      player.referrerPolicy = "strict-origin-when-cross-origin"; // YouTube refuses to play without it
      frame.replaceChild(player, btn);
      player.focus();
    });
    frame.appendChild(btn);
    out.href = url; out.target = "_blank"; out.rel = "noopener";
    out.setAttribute("aria-label", "Watch on YouTube: " + title);
    var both = document.createDocumentFragment();
    both.appendChild(frame); both.appendChild(out);
    return both;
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
      var clip = video(p.video, p.title);
      if (clip) card.appendChild(clip);
      var link = /^https:\/\//.test(p.link) ? p.link : "";
      var ids = (p.images || []).filter(function (id) { return /^[\w-]+$/.test(id); });
      if (ids.length) {
        var pics = el("div", "post-pics" + (ids.length > 1 ? " many" : ""));
        ids.forEach(function (id, i) { pics.appendChild(picture(id, i, ids.length, p.title, link)); });
        card.appendChild(pics);
      }
      if (link) {
        var a = el("a", "", "Read more");
        a.href = link; a.target = "_blank"; a.rel = "noopener";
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
      shown = 0;
      bars = [];
      box.textContent = "";
      if (posts.length) showMore(); else note("No posts yet. Join now and be here for the first one.");
    }).catch(function () { note("The news could not load. Please refresh the page to try again."); });
  }
  more.addEventListener("click", showMore);
  load();

  /* ---------- Stop the news emails (the link in each email ends in ?leave=code) ---------- */
  var code = new URLSearchParams(location.search).get("leave");
  if (code) {
    var mail = document.getElementById("mail-box"), title = mail.querySelector("h2"), info = mail.querySelector("p"), press = mail.querySelector("button");
    var want = "no";
    mail.hidden = false;
    mail.scrollIntoView({ block: "center" });
    press.addEventListener("click", function () {
      press.disabled = true;
      fetch(API, { method: "POST", body: new URLSearchParams({ form: "news", code: code, want: want }) })
        .then(function (r) { return r.json(); })
        .then(function (data) {
          press.disabled = false;
          if (data.error === "gone") {
            title.textContent = "This link does not work any more";
            info.textContent = "Please use the link in your newest email from us, or write to us with the Contact button.";
            press.hidden = true;
            return;
          }
          if (!data.ok) throw new Error(data.error);
          var off = want === "no";
          title.textContent = off ? "Done. No more news emails" : "Welcome back to the news emails";
          info.textContent = off ? "You are still a member of the community. Changed your mind?" : "We will email you when there is a new post.";
          press.textContent = off ? "Get the emails again" : "Stop the emails";
          want = off ? "yes" : "no";
        })
        .catch(function () {
          press.disabled = false;
          info.textContent = "That did not work. Please try again in a minute.";
        });
    });
  }

  /* ---------- Join form ---------- */
  var form = document.getElementById("join-form"), msg = document.getElementById("join-msg");
  var send = form.querySelector("button[type=submit]");
  var ERRORS = {
    missing: "Please fill in every field and tick the box.",
    email: "That email address does not look right. Please check it.",
    busy: "Lots of people are joining right now. Please try again in a minute.",
    code: "That code is not right. Please check the email and try again.",
    expired: "That code does not work any more. Please press \"Send the code again\".",
    wait: "We already sent the code a few times. Please check your spam folder, or try again in 15 minutes.",
    full: "We cannot send any more codes today. Please try again tomorrow."
  };
  var FAILED = "Something went wrong and you have not been added yet. Please try again.";

  // The browser remembers the first name, joining date and member code, so members are not asked to join again
  var page = document.documentElement.classList, done = document.getElementById("join-done");
  function signIn(data) {
    memberCode = data.code || "";
    try { localStorage.setItem("gg-member-code", memberCode); } catch (e) {}
    remember();
    bars.forEach(function (refresh) { refresh(); });
  }
  // A small form that recognises a member by email, for a new phone or browser
  function emailForm(text, then) {
    var f = el("form", "member-form"), label = el("label", "", text), input = el("input"), b = el("button", "", "Continue"), note = el("p");
    input.type = "email"; input.required = true; input.maxLength = 120; input.autocomplete = "email"; input.placeholder = "Your email";
    input.setAttribute("aria-label", "Your email");
    note.setAttribute("role", "alert");
    if (text) f.appendChild(label);
    f.appendChild(input); f.appendChild(b); f.appendChild(note);
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      note.textContent = "";
      b.disabled = true;
      fetch(API, { method: "POST", body: new URLSearchParams({ form: "member", email: input.value }) })
        .then(function (r) { return r.json(); })
        .then(function (data) {
          b.disabled = false;
          if (!data.ok) {
            note.textContent = data.error === "unknown" ? "We could not find that email. Please check it, or join for free." : ERRORS[data.error] || "Please try again.";
            return;
          }
          var name = data.first || "";
          try { name = name || localStorage.getItem("gg-member") || ""; } catch (x) {}
          input.value = "";
          member(name, data.since, "already");
          signIn(data);
          then();
        })
        .catch(function () { b.disabled = false; note.textContent = "That did not work. Please try again."; });
    });
    return f;
  }
  function member(name, since, joined) { // joined: "new" or "already" right after sending a form
    var date = document.getElementById("join-since");
    document.getElementById("join-hello").textContent = "Welcome" + (joined === "new" ? "" : " back") + (name ? ", " + name : "") + "!";
    document.getElementById("join-text").textContent = joined === "already" ? "You are already a member of the GG Studio community."
      : "You are part of the GG Studio community. Thank you for joining." +
        (joined === "new" ? " We sent you a welcome email. If it is in your spam folder, please press \"Not spam\" so you get our news." : "");
    date.hidden = !/^\d{4}-\d\d-\d\d$/.test(since);
    date.textContent = date.hidden ? "" : "Member since " + niceDate(since);
    page.add("is-member");
    try {
      localStorage.setItem("gg-member", name);
      localStorage.setItem("gg-member-since", since);
    } catch (e) {}
  }
  if (page.contains("is-member")) {
    member(localStorage.getItem("gg-member"), localStorage.getItem("gg-member-since") || "");
    // Remembered without a name (from before the name came from the members list): get it now
    if (!localStorage.getItem("gg-member") && memberCode) {
      fetch(API, { method: "POST", body: new URLSearchParams({ form: "member", member: memberCode }) })
        .then(function (r) { return r.json(); })
        .then(function (data) { if (data.ok && data.first && page.contains("is-member")) member(data.first, data.since); })
        .catch(function () {}); // the page works without the name too
    }
  }
  document.getElementById("join-already").appendChild(emailForm("Already a member?", function () { done.focus(); }));
  document.getElementById("join-again").addEventListener("click", function () {
    try {
      localStorage.removeItem("gg-member");
      localStorage.removeItem("gg-member-since");
      localStorage.removeItem("gg-member-code");
      localStorage.removeItem("gg-reactions");
    } catch (e) {}
    memberCode = "";
    mine = { posts: {} };
    page.remove("is-member");
    load(); // draws the posts again without this member's reactions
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
  // Second step: the visitor types the code we emailed, which shows that the address exists and is theirs
  var step = document.getElementById("join-code"), codeInput = step.elements.code, codeMsg = document.getElementById("code-msg");
  var stepButtons = step.querySelectorAll("button");
  function showStep(on) {
    step.hidden = !on;
    form.hidden = on;
    codeInput.value = codeMsg.textContent = "";
  }
  function post(code) {
    var data = new URLSearchParams(new FormData(form));
    if (code) data.set("code", code);
    return fetch(API, { method: "POST", body: data }).then(function (r) { return r.json(); });
  }
  function joined(data) {
    member(data.first || form.elements.first.value.trim(), data.since || "", data.already ? "already" : "new");
    signIn(data);
    form.reset();
    ready();
    showStep(false);
    done.focus();
  }
  function fromStep(code) {
    codeMsg.textContent = "";
    stepButtons.forEach(function (b) { b.disabled = true; });
    post(code)
      .then(function (data) {
        if (data.ok) return joined(data);
        codeMsg.textContent = data.error === "confirm" ? "Sent. Please check your inbox and spam folder." : ERRORS[data.error] || FAILED;
        codeInput.select();
      })
      .catch(function () { codeMsg.textContent = FAILED; })
      .then(function () { stepButtons.forEach(function (b) { b.disabled = false; }); });
  }
  step.addEventListener("submit", function (e) { e.preventDefault(); fromStep(codeInput.value); });
  document.getElementById("code-again").addEventListener("click", function () { fromStep(""); });
  document.getElementById("code-back").addEventListener("click", function () { showStep(false); form.elements.email.focus(); });

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (!API) return fail("Sign-ups are not open yet. Please check back soon.");
    msg.textContent = "";
    send.disabled = true;
    send.lastChild.textContent = "Please wait...";
    post()
      .then(function (data) {
        if (data.ok) return joined(data);
        if (data.error !== "confirm") return fail(ERRORS[data.error] || FAILED);
        ready();
        showStep(true);
        document.getElementById("code-email").textContent = form.elements.email.value.trim();
        codeInput.focus();
      })
      .catch(function () { fail(FAILED); });
  });
})();
