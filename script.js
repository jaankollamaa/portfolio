// Theme handling. Dark is the default; the switch in the corner turns light mode on.
(function () {
  var root = document.documentElement;

  // 1. Run immediately (this file loads in <head>) so a saved light theme
  //    is applied before the page paints, avoiding a dark flash.
  try {
    if (localStorage.getItem("theme") === "light") {
      root.setAttribute("data-theme", "light");
    }
  } catch (e) {
    // Storage can be blocked; fall back to the dark default.
  }

  // 2. Wire up the switch once the page has loaded.
  document.addEventListener("DOMContentLoaded", function () {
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

    // Sync the switch with the theme applied in step 1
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
  });
})();
