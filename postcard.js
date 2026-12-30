// Postmark the postcard with today's date, and scale the 1100 x 610 postcard to fit its container.
(function () {
  // Date first, so it still updates even if anything below fails.
  var now = new Date();
  var months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  document.querySelector('.pm-day').textContent = months[now.getMonth()] + ' ' + now.getDate();
  document.querySelector('.pm-year').textContent = now.getFullYear();

  var fit = document.querySelector('.card-fit');
  var card = document.querySelector('.postcard');
  function resize() { card.style.setProperty('--fit', fit.clientWidth / 1100); }
  new ResizeObserver(resize).observe(fit);
  resize();

  // Turn the card over: click, or Enter / Space when it has keyboard focus.
  function flip() { card.classList.toggle('is-flipped'); }
  card.addEventListener('click', flip);
  card.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(); }
  });

  // 3D tilt: the card leans a few degrees toward the mouse (mouse only, not with reduced motion).
  var MAX_TILT = 6; // degrees
  var canTilt = matchMedia('(hover: hover) and (pointer: fine)').matches &&
                !matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (canTilt) {
    fit.addEventListener('mousemove', function (e) {
      var r = fit.getBoundingClientRect();
      var x = (e.clientX - r.left) / r.width - 0.5;  // -0.5 (left) to 0.5 (right)
      var y = (e.clientY - r.top) / r.height - 0.5;  // -0.5 (top) to 0.5 (bottom)
      card.style.setProperty('--ry', (x * 2 * MAX_TILT).toFixed(2) + 'deg');
      card.style.setProperty('--rx', (-y * 2 * MAX_TILT).toFixed(2) + 'deg');
    });
    fit.addEventListener('mouseleave', function () {
      card.style.setProperty('--rx', '0deg');
      card.style.setProperty('--ry', '0deg');
    });
  }
})();
