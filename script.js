// Dark is the default theme; the switch in the corner turns light mode on.
// This file loads in <head>, so the first part runs before the page paints.
(function () {
  var root = document.documentElement;
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var canHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  // Tell the CSS that JavaScript is running (the reveal effect needs this,
  // so content is never hidden if the script fails to load).
  root.classList.add("js");

  // Apply a saved light theme straight away to avoid a dark flash.
  try {
    if (localStorage.getItem("theme") === "light") {
      root.setAttribute("data-theme", "light");
    }
  } catch (e) {
    // Storage can be blocked; fall back to the dark default.
  }

  // Play the intro once per visit: not again when coming back to the homepage
  // in the same tab (also skipped with "reduce motion").
  // Adding the class now (before the page paints) means the overlay is already
  // covering the page on the very first frame.
  var introSeen = false;
  try {
    introSeen = sessionStorage.getItem("intro-seen") === "1";
  } catch (e) {
    // Storage can be blocked; the intro then plays on every load.
  }
  if (!reduceMotion && !introSeen) root.classList.add("intro-active");

  document.addEventListener("DOMContentLoaded", function () {
    setupThemeSwitch();
    setupSpotlightCards();
    setupMagneticButtons();
    setupMouseBackground();

    // Scroll reveal and the typing line wait until the intro is over.
    var startReveal = setupScrollReveal();
    playIntro(function () {
      startReveal();
      setupRotatingText();
    });

    // ---------- Intro animation ----------
    // The animation itself is pure CSS. This code only decides when to start
    // the rest of the page, and lets visitors skip it.
    function playIntro(onDone) {
      var intro = document.getElementById("intro");
      if (!root.classList.contains("intro-active") || !intro) {
        root.classList.remove("intro-active");
        onDone();
        return;
      }

      try {
        sessionStorage.setItem("intro-seen", "1");
      } catch (e) {}

      var started = false;
      var finished = false;
      function startPage() {
        if (started) return;
        started = true;
        onDone();
      }
      function finish() {
        if (finished) return;
        finished = true;
        clearTimeout(startTimer);
        clearTimeout(endTimer);
        document.removeEventListener("keydown", skip);
        root.classList.remove("intro-active");
        intro.remove();
        startPage();
      }
      function skip() {
        if (finished) return;
        intro.classList.add("is-skipping");
        startPage();
        setTimeout(finish, 250);
      }

      var startTimer = setTimeout(startPage, 2300); // page content starts appearing
      var endTimer = setTimeout(finish, 2700);      // overlay removed for good
      intro.addEventListener("click", skip);
      document.addEventListener("keydown", skip);
    }

    // ---------- Light / dark switch ----------
    function setupThemeSwitch() {
      var button = document.getElementById("theme-switch");
      var themeColor = document.querySelector('meta[name="theme-color"]');
      if (!button) return;

      function apply(isLight) {
        if (isLight) {
          root.setAttribute("data-theme", "light");
        } else {
          root.removeAttribute("data-theme");
        }
        button.setAttribute("aria-checked", String(isLight));
        if (themeColor) {
          themeColor.setAttribute("content", isLight ? "#f6f7f9" : "#0f1218");
        }
      }

      apply(root.getAttribute("data-theme") === "light");

      button.addEventListener("click", function () {
        var isLight = button.getAttribute("aria-checked") !== "true";
        apply(isLight);
        try {
          localStorage.setItem("theme", isLight ? "light" : "dark");
        } catch (e) {
          // Ignore: the choice just won't be remembered.
        }
      });
    }

    // ---------- Spotlight glow that follows the mouse on cards ----------
    // The script only stores the mouse position in two CSS variables;
    // the CSS (.card::before) draws the glow from them.
    function setupSpotlightCards() {
      document.querySelectorAll(".card").forEach(function (card) {
        card.addEventListener("pointermove", function (event) {
          var rect = card.getBoundingClientRect();
          card.style.setProperty("--mx", event.clientX - rect.left + "px");
          card.style.setProperty("--my", event.clientY - rect.top + "px");
        });
      });
    }

    // ---------- Magnetic buttons ----------
    // When the pointer comes within a short distance of a button, the button
    // leans toward it. Moving away (or leaving the window) lets it spring back.
    function setupMagneticButtons() {
      if (reduceMotion || !canHover) return;

      var buttons = document.querySelectorAll(".button");
      var REACH = 60;     // px around the button where the pull starts
      var STRENGTH = 0.3; // how much of the distance to the cursor it follows
      var MAX_MOVE = 14;  // px, so a button never wanders far

      function reset(button) {
        button.style.transform = "";
      }

      document.addEventListener("pointermove", function (event) {
        buttons.forEach(function (button) {
          var rect = button.getBoundingClientRect();
          var near =
            event.clientX > rect.left - REACH && event.clientX < rect.right + REACH &&
            event.clientY > rect.top - REACH && event.clientY < rect.bottom + REACH;

          if (!near) {
            reset(button);
            return;
          }
          var dx = (event.clientX - (rect.left + rect.width / 2)) * STRENGTH;
          var dy = (event.clientY - (rect.top + rect.height / 2)) * STRENGTH;
          dx = Math.max(-MAX_MOVE, Math.min(MAX_MOVE, dx));
          dy = Math.max(-MAX_MOVE, Math.min(MAX_MOVE, dy));
          button.style.transform = "translate(" + dx + "px, " + dy + "px)";
        });
      });

      document.documentElement.addEventListener("mouseleave", function () {
        buttons.forEach(reset);
      });
    }

    // ---------- Mouse-reactive background ----------
    // Three soft glows. Each one eases toward a target that depends on the
    // mouse position (easing = moving a fraction of the remaining distance
    // every frame), which gives the smooth, lagging motion.
    function setupMouseBackground() {
      var blobA = document.getElementById("blob-a");
      var blobB = document.getElementById("blob-b");
      var blobC = document.getElementById("blob-c");
      if (reduceMotion || !canHover || !blobA || !blobB || !blobC) return;

      var mouse = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
      var smooth = { x: mouse.x, y: mouse.y }; // slow, for the two big glows
      var follow = { x: mouse.x, y: mouse.y }; // quicker, for the cursor glow
      var running = false;

      function frame() {
        smooth.x += (mouse.x - smooth.x) * 0.05;
        smooth.y += (mouse.y - smooth.y) * 0.05;
        follow.x += (mouse.x - follow.x) * 0.15;
        follow.y += (mouse.y - follow.y) * 0.15;

        // -1 (left/top edge) .. 1 (right/bottom edge)
        var nx = (smooth.x / window.innerWidth - 0.5) * 2;
        var ny = (smooth.y / window.innerHeight - 0.5) * 2;

        blobA.style.transform = "translate3d(" + nx * 180 + "px, " + ny * 180 + "px, 0)";
        blobB.style.transform = "translate3d(" + nx * 110 + "px, " + ny * 110 + "px, 0)";
        blobC.style.transform = "translate3d(" + follow.x + "px, " + follow.y + "px, 0)";

        var settled =
          Math.abs(mouse.x - smooth.x) < 0.3 && Math.abs(mouse.y - smooth.y) < 0.3 &&
          Math.abs(mouse.x - follow.x) < 0.3 && Math.abs(mouse.y - follow.y) < 0.3;
        if (settled) {
          running = false; // stop the loop until the mouse moves again
        } else {
          requestAnimationFrame(frame);
        }
      }

      document.addEventListener("pointermove", function (event) {
        if (event.pointerType === "touch") return;
        mouse.x = event.clientX;
        mouse.y = event.clientY;
        blobC.classList.add("is-active");
        if (!running) {
          running = true;
          requestAnimationFrame(frame);
        }
      });

      document.documentElement.addEventListener("mouseleave", function () {
        blobC.classList.remove("is-active");
      });
    }

    // ---------- Fade/slide elements in as they scroll into view ----------
    // Elements are tagged straight away, but only start being watched when the
    // returned function is called (after the intro).
    function setupScrollReveal() {
      var items = document.querySelectorAll(
        ".hero-grid > *, main section h2, main .section-intro, main .card"
      );

      items.forEach(function (item) {
        item.classList.add("reveal");
        // Stagger cards that sit next to each other in the same grid.
        if (item.classList.contains("card")) {
          var siblings = Array.prototype.filter.call(item.parentElement.children, function (el) {
            return el.classList.contains("card");
          });
          item.style.setProperty("--delay", siblings.indexOf(item) * 100 + "ms");
        }
      });

      return function start() {
        // No animation wanted, or an old browser: just show everything.
        if (reduceMotion || !("IntersectionObserver" in window)) {
          items.forEach(function (item) { item.classList.add("is-visible"); });
          return;
        }

        var observer = new IntersectionObserver(function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-visible");
              observer.unobserve(entry.target); // animate only once
            }
          });
        }, { threshold: 0.15 });

        items.forEach(function (item) { observer.observe(item); });
      };
    }

    // ---------- Typing effect in the hero ----------
    function setupRotatingText() {
      var target = document.getElementById("rotating-text");
      if (!target || reduceMotion) return; // keep the static first phrase

      var phrases = [
        "solving problems",
        "learning to code",
        "building SQL detective games",
        "tinkering with technology"
      ];
      var phraseIndex = 0;
      var charIndex = phrases[0].length; // the HTML already shows the first phrase
      var deleting = true;

      function tick() {
        var phrase = phrases[phraseIndex];
        var delay;

        if (deleting) {
          charIndex--;
          delay = 35;
          if (charIndex === 0) {
            deleting = false;
            phraseIndex = (phraseIndex + 1) % phrases.length;
            delay = 350;
          }
        } else {
          charIndex++;
          delay = 70;
          if (charIndex === phrase.length) {
            deleting = true;
            delay = 1800; // pause on the finished phrase
          }
        }

        target.textContent = phrases[phraseIndex].slice(0, charIndex);
        setTimeout(tick, delay);
      }

      setTimeout(tick, 1800);
    }
  });
})();
// Experience badge: append how long the role has lasted (e.g. "4 yrs 5 mos")
document.addEventListener("DOMContentLoaded", function () {
  var badge = document.getElementById("exp-badge");
  if (!badge) return;
  var p = badge.dataset.start.split("-");
  var now = new Date();
  var months = (now.getFullYear() - +p[0]) * 12 + (now.getMonth() + 1 - +p[1]);
  if (months < 1) return;
  var y = Math.floor(months / 12), m = months % 12, parts = [];
  if (y) parts.push(y + (y === 1 ? " yr" : " yrs"));
  if (m) parts.push(m + (m === 1 ? " mo" : " mos"));
  badge.append(" · " + parts.join(" "));
});
