// Applies the saved theme before the first paint, so the page does not flash the wrong colours.
(function () {
  try {
    var t = localStorage.getItem('raaspaisa-theme');
    var dark = t === 'dark' || (t !== 'light' && window.matchMedia('(prefers-color-scheme: dark)').matches);
    if (dark) document.documentElement.classList.add('dark');
  } catch (e) {}
})();
