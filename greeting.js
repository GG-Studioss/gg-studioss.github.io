/* GG Studio greeting: a picture that pops up when somebody opens the website, on any page.
 * It shows once per visit (browser tab) and only between the two dates, by the visitor's own clock.
 *
 * FOR ANOTHER HOLIDAY: put the new picture in the main folder, change the lines below,
 * then raise ?v= on greeting.js in all seven pages. After the last day nothing is shown or loaded.
 */
(function () {
  "use strict";
  var PICTURE = "new-year-2027.webp"; // square
  var ALT = "Happy New Year 2027 from GG Studio. New year, new levels. Thank you for playing with us!";
  var FROM = "2027-01-01", UNTIL = "2027-01-10"; // first and last day
  var KEY = "gg-greeting";

  var root = document.currentScript.src.replace(/greeting\.js.*$/, "");
  var now = new Date();
  var today = now.getFullYear() + "-" + ("0" + (now.getMonth() + 1)).slice(-2) + "-" + ("0" + now.getDate()).slice(-2);
  if (today < FROM || today > UNTIL || !window.HTMLDialogElement) return;
  if (/[?&]leave=/.test(location.search)) return; // somebody who came to stop the news emails
  try { if (sessionStorage.getItem(KEY) === PICTURE) return; } catch (e) { return; } // no storage: it would show on every page

  var box = document.createElement("dialog"), img = new Image(), close = document.createElement("button");
  box.className = "greeting";
  box.setAttribute("aria-label", "Happy New Year from GG Studio");
  box.tabIndex = -1;
  box.autofocus = true;
  close.type = "button";
  close.setAttribute("aria-label", "Close");
  close.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  close.addEventListener("click", function () { box.close(); });
  box.addEventListener("click", function (e) { if (e.target === box) box.close(); }); // a click beside the picture
  box.addEventListener("close", function () { box.remove(); });
  img.alt = ALT;
  img.width = img.height = 1080;
  img.onload = function () { // only opens when the picture is ready
    try { sessionStorage.setItem(KEY, PICTURE); } catch (e) {}
    box.appendChild(img);
    box.appendChild(close);
    document.body.appendChild(box);
    box.showModal();
  };
  img.src = root + PICTURE;
})();
