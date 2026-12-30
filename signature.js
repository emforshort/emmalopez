/*
  Signature write-on.
  img/signature-write.png is your signature with one trick: its RED channel stores
  *when* the pen reaches each pixel (0 = first stroke, 255 = last). This script
  reveals the ink in that order, so it looks like it's being written.

  Usage: <canvas class="sig-write" data-src="img/signature-write.png"
                 data-delay="700" data-duration="2400"></canvas>
  Optional: data-color="#1e4bd2"
            data-static  (show it fully written, without the animation)
*/
(function () {
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var SOFT = 0.045; // how soft the "wet ink" front is (bigger = smoother)

  function hexToRgb(hex) {
    var n = parseInt(hex.replace('#', ''), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function setup(canvas) {
    var img = new Image();
    img.onload = function () {
      var w = img.naturalWidth, h = img.naturalHeight;
      canvas.width = w; canvas.height = h;
      var ctx = canvas.getContext('2d');
      var src;
      try {
        ctx.drawImage(img, 0, 0);
        src = ctx.getImageData(0, 0, w, h).data;
      } catch (e) {
        // Opened as a local file (file://)? Browsers block reading pixels there.
        // Run it from a local server (VS Code "Live Server") or your deployed site.
        return;
      }
      var rgb = hexToRgb(canvas.dataset.color || '#1e4bd2');
      var out = ctx.createImageData(w, h), o = out.data;
      var idx = [], when = [], alpha = [];
      for (var i = 0; i < src.length; i += 4) {
        if (src[i + 3] === 0) continue;
        o[i] = rgb[0]; o[i + 1] = rgb[1]; o[i + 2] = rgb[2];
        idx.push(i + 3); when.push(src[i] / 255); alpha.push(src[i + 3]);
      }
      function draw(T) {
        for (var k = 0; k < idx.length; k++) {
          var f = (T - when[k]) / SOFT;
          // smoothstep fade so each bit of ink eases in
          o[idx[k]] = f <= 0 ? 0 : f >= 1 ? alpha[k] : alpha[k] * f * f * (3 - 2 * f);
        }
        ctx.putImageData(out, 0, 0);
      }
      // data-static: show the finished signature right away, no write-on.
      if (reduceMotion || 'static' in canvas.dataset) { draw(2); return; }
      draw(0);
      var delay = +canvas.dataset.delay || 0;
      var duration = +canvas.dataset.duration || 2200;
      setTimeout(function () {
        var start = null;
        requestAnimationFrame(function step(ts) {
          if (start === null) start = ts;
          var p = Math.min(1, (ts - start) / duration);
          // gentle sine ease: steady pen speed, soft start and finish
          var e = 0.5 - 0.5 * Math.cos(Math.PI * p);
          e = 0.75 * p + 0.25 * e;
          draw(e * (1 + SOFT));
          if (p < 1) requestAnimationFrame(step);
        });
      }, delay);
    };
    img.src = canvas.dataset.src;
  }

  document.querySelectorAll('canvas.sig-write').forEach(setup);
})();