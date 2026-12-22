// Runs before the page is drawn, so the wrong theme never flashes up.
// A saved choice wins; otherwise follow the system setting.
(function () {
  var saved = null;
  try {
    saved = localStorage.getItem("devscope-theme");
  } catch {
    // Browser storage is blocked, so there is no saved choice
  }
  var prefersDark = matchMedia("(prefers-color-scheme: dark)").matches;
  var isDark = saved ? saved === "dark" : prefersDark;
  document.documentElement.dataset.theme = isDark ? "dark" : "light";
})();
