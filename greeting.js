/* GG Studio pop-ups: a picture that opens when somebody comes to the website, on any page.
 * Each picture shows once per visit (browser tab) and only between its two dates, by the visitor's own clock.
 * One picture per page: with two of them, the second one opens on the next page of the visit.
 *
 * TO CHANGE THEM: edit the POPUPS list, then raise ?v= on greeting.js in all seven pages.
 *   picture      square picture, from the site root
 *   alt          the words in the picture, for people who cannot see it
 *   name         what it is, in a few words
 *   from, until  first and last day, "YYYY-MM-DD"
 *   link         optional page that a click on the picture opens, a full https:// address
 * After the last day nothing is shown or loaded.
 */
(function () {
  "use strict";
  var POPUPS = [
    { picture: "police-pursuit/update-1.8.webp", name: "Police Pursuit update", from: "2027-01-01", until: "2027-01-31",
      alt: "Police Pursuit: the biggest update yet. New mode: Zombies. Play free on the App Store, out now for iPhone and iPad.",
      link: "https://apps.apple.com/app/id6742723570" },
    { picture: "new-year-2027.webp", name: "Happy New Year from GG Studio", from: "2027-01-01", until: "2027-01-10",
      alt: "Happy New Year 2027 from GG Studio. New year, new levels. Thank you for playing with us!" }
  ];
  var KEY = "gg-greeting"; // the pictures already shown in this visit

  var root = document.currentScript.src.replace(/greeting\.js.*$/, "");
  var now = new Date(), seen;
  var today = now.getFullYear() + "-" + ("0" + (now.getMonth() + 1)).slice(-2) + "-" + ("0" + now.getDate()).slice(-2);
  if (!window.HTMLDialogElement) return;
  if (/[?&]leave=/.test(location.search)) return; // somebody who came to stop the news emails
  try { seen = (sessionStorage.getItem(KEY) || "").split(" "); } catch (e) { return; } // no storage: it would show on every page
  var pop = POPUPS.filter(function (p) { return today >= p.from && today <= p.until && seen.indexOf(p.picture) < 0; })[0];
  if (!pop) return;

  var box = document.createElement("dialog"), img = new Image(), close = document.createElement("button"), link;
  box.className = "greeting";
  box.setAttribute("aria-label", pop.name);
  box.tabIndex = -1;
  box.autofocus = true;
  close.type = "button";
  close.setAttribute("aria-label", "Close");
  close.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  close.addEventListener("click", function () { box.close(); });
  box.addEventListener("click", function (e) { if (e.target === box) box.close(); }); // a click beside the picture
  box.addEventListener("close", function () { box.remove(); });
  img.alt = pop.alt;
  img.width = img.height = 1080;
  if (pop.link) {
    link = document.createElement("a");
    link.href = pop.link;
    link.target = "_blank";
    link.rel = "noopener";
    link.appendChild(img);
    link.addEventListener("click", function () { setTimeout(function () { box.close(); }, 0); });
  }
  img.onload = function () { // only opens when the picture is ready
    try { sessionStorage.setItem(KEY, seen.concat(pop.picture).join(" ").trim()); } catch (e) {}
    box.appendChild(close);
    box.appendChild(link || img);
    document.body.appendChild(box);
    box.showModal();
  };
  img.src = root + pop.picture;
})();
