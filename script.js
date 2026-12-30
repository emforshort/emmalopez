if (matchMedia("(hover: hover) and (pointer: fine)").matches) {
    const c = document.querySelector(".cursor");
    addEventListener("mousemove", (e) => {
      c.style.transform = `translate(${e.clientX - 9}px, ${e.clientY - 9}px)`;
      c.classList.add("is-visible");
    });
    document.addEventListener("mouseleave", () => c.classList.remove("is-visible"));
  }
// Line the sidebar's name lockup up with the terminal: the top of the white arch sits level
// with the top of the terminal window. The terminal is centered, so its height on the page
// changes with the window size; this re-measures on load, once fonts are in, and on resize.
(function () {
  const sidebar = document.querySelector(".sidebar");
  const win = document.querySelector(".win:not(.win-tools)");
  if (!sidebar || !win) return;

  const NUDGE_UP = 16;              // px: lockup sits this much higher than the terminal top

  function topOnPage(el) {          // offsetTop ignores the bounce/float animation
    let y = 0;
    for (; el; el = el.offsetParent) y += el.offsetTop;
    return y;
  }
  function align() {
    if (matchMedia("(max-width: 900px)").matches) {   // sidebar is a top band there
      sidebar.style.paddingTop = "";
      return;
    }
    sidebar.style.paddingTop = (topOnPage(win) - NUDGE_UP) + "px";
  }
  align();
  if (document.fonts) document.fonts.ready.then(align);
  addEventListener("resize", align);
})();

// Live local time for each city in the sidebar (e.g. "11:31:07 PM").
// Each <time> has a data-tz attribute with its time zone.
const clocks = document.querySelectorAll("time[data-tz]");

function updateClocks() {
  const now = new Date();
  clocks.forEach((el) => {
    el.textContent = now.toLocaleTimeString("en-US", {
      timeZone: el.dataset.tz,
      hour: "numeric",
      minute: "2-digit",
      second: "2-digit",
    });
  });
}

updateClocks();
setInterval(updateClocks, 1000); // refresh every second


// ---------- custom circle cursor ----------
// The circle glides after the mouse; it grows over links and buttons.
const cursor = document.querySelector(".cursor");
const hasMouse = matchMedia("(hover: hover) and (pointer: fine)").matches;
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

if (cursor && hasMouse) {
  document.documentElement.classList.add("has-cursor");
  let mouseX = 0, mouseY = 0, x = 0, y = 0;
  const ease = reduceMotion ? 1 : 0.25; // lower = more glide, 1 = no lag

  addEventListener("mousemove", (e) => {
    mouseX = e.clientX;
    mouseY = e.clientY;
    cursor.classList.add("is-visible");
    cursor.classList.toggle("is-hover", !!e.target.closest("a, button"));
  });
  document.addEventListener("mouseleave", () => cursor.classList.remove("is-visible"));
  addEventListener("mousedown", () => cursor.classList.add("is-down"));
  addEventListener("mouseup", () => cursor.classList.remove("is-down"));

  (function follow() {
    x += (mouseX - x) * ease;
    y += (mouseY - y) * ease;
    cursor.style.transform = `translate(${x}px, ${y}px)`;
    requestAnimationFrame(follow);
  })();
}