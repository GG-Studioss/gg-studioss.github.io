/* GG Studio news bar: the moving strip of headlines above the header, on every page.
 *
 * TO CHANGE THE NEWS: edit the NEWS list below, then raise ?v= on news.js in all six pages.
 *   tag    short label in red (Update, Event, Out now, Play free, Coming 2028 ...)
 *   text   the headline. Only things that are true today: no ranks or ratings we do not have.
 *   link   page to open, from the site root ("memory-snap/"), or a full https:// address
 *   from   optional first day to show it, "YYYY-MM-DD"
 *   until  optional last day to show it, "YYYY-MM-DD"
 * With no news to show, the bar does not appear.
 */
(function () {
  "use strict";

  var NEWS = [
    { tag: "Update", text: "Police Pursuit: the biggest update yet is out now on iPhone and iPad", link: "police-pursuit/#update", until: "2027-02-28" },
    { tag: "New", text: "Police Pursuit is live on GamePix: play it free in your browser", link: "https://www.gamepix.com/play/police-pursuit" },
    { tag: "Event", text: "Memory Snap: the New Year special case opens Dec 26", link: "memory-snap/", until: "2026-12-25" },
    { tag: "Live now", text: "Memory Snap: play the New Year special case until Jan 8", link: "memory-snap/", from: "2026-12-26", until: "2027-01-08" },
    { tag: "Update", text: "Memory Snap 1.0.3 is out, with a smoother start into your first case", link: "memory-snap/", until: "2027-01-31" },
    { tag: "Play free", text: "Water Plant Illusion: 15-level demo in your browser", link: "waterplant/" },
    { tag: "Play free", text: "Cubic Odyssey: all 25 levels of Season 1 in your browser", link: "cubicodyssey/" },
    { tag: "Play free", text: "Police Pursuit: chase demo in your browser", link: "police-pursuit/" },
    { tag: "Out now", text: "Police Pursuit: free on iPhone and iPad", link: "police-pursuit/", from: "2027-03-01" },
    { tag: "Community", text: "Join the GG Studio community for news and updates", link: "community/" },
    { tag: "Coming 2028", text: "Water Plant Illusion: 150+ levels across 6 worlds", link: "waterplant/" },
    { tag: "Coming 2028", text: "Cubic Odyssey: 100 levels in 4 seasons", link: "cubicodyssey/" }
  ];
  var SPEED = 50; // pixels per second
  var CLOSED = "gg-news-closed"; // remembers which headlines were closed; new ones bring the bar back

  var script = document.currentScript;
  var root = script.src.replace(/news\.js.*$/, "");
  var now = new Date();
  var today = now.getFullYear() + "-" + ("0" + (now.getMonth() + 1)).slice(-2) + "-" + ("0" + now.getDate()).slice(-2);
  var items = NEWS.filter(function (n) { return (!n.from || today >= n.from) && (!n.until || today <= n.until); });
  var seen = items.map(function (n) { return n.text; }).join("|");
  var closed = null;
  try { closed = localStorage.getItem(CLOSED); } catch (e) {}
  if (!items.length || closed === seen) return;

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    return e;
  }
  function icon(d) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true" focusable="false"><path d="' + d + '"/></svg>';
  }
  function list(copy) {
    var ul = el("ul");
    if (copy) ul.setAttribute("aria-hidden", "true");
    items.forEach(function (n) {
      var li = el("li"), a = el("a");
      var out = /^https:/.test(n.link);
      a.href = out ? n.link : root + n.link;
      if (out) { a.target = "_blank"; a.rel = "noopener"; }
      if (copy) a.tabIndex = -1;
      a.appendChild(el("b", "", n.tag));
      a.appendChild(document.createTextNode(" " + n.text));
      li.appendChild(a);
      ul.appendChild(li);
    });
    return ul;
  }

  var bar = el("aside", "news");
  bar.setAttribute("aria-label", "GG Studio news");
  var view = el("div", "news-view"), track = el("div", "news-track");
  track.appendChild(list(false));
  track.appendChild(list(true)); // second copy makes the loop seamless
  view.appendChild(track);

  var pause = el("button", "news-btn news-pause"), close = el("button", "news-btn");
  pause.type = close.type = "button";
  function setPaused(p) {
    bar.classList.toggle("is-paused", p);
    pause.innerHTML = icon(p ? "M8 5l11 7-11 7z" : "M9 5v14M15 5v14");
    pause.setAttribute("aria-label", p ? "Play news" : "Pause news");
  }
  setPaused(false);
  pause.addEventListener("click", function () { setPaused(!bar.classList.contains("is-paused")); });
  close.innerHTML = icon("M6 6l12 12M18 6L6 18");
  close.setAttribute("aria-label", "Close news");
  close.addEventListener("click", function () {
    try { localStorage.setItem(CLOSED, seen); } catch (e) {}
    bar.remove();
    document.documentElement.classList.remove("has-news");
  });
  // Tabbing to a headline scrolls the view to it; put it back afterwards
  view.addEventListener("focusout", function () { view.scrollLeft = 0; });

  bar.appendChild(el("span", "news-label", "News"));
  bar.appendChild(view);
  bar.appendChild(pause);
  bar.appendChild(close);
  document.documentElement.classList.add("has-news");
  script.parentNode.insertBefore(bar, script);

  function pace() { track.style.animationDuration = Math.round(track.scrollWidth / 2 / SPEED) + "s"; }
  pace();
  window.addEventListener("load", pace);
})();
