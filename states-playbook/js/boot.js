// Runs before the page paints: applies the reader's saved text size so the page does not jump.
(function () {
  try {
    var s = localStorage.getItem('isp-size');
    if (s === '1' || s === '3') document.documentElement.setAttribute('data-size', s);
  } catch (e) { /* storage blocked: keep the default size */ }
})();
