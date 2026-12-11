// ------------------------------------------------------------
// Turntable — click to drop the needle, click again to stop.
//
// Other scripts can control it:
//   turntable.play()   turntable.stop()   turntable.playing  (true / false)
// It also fires a "turntable" event: event.detail.playing
// ------------------------------------------------------------
{
  const IMAGES = "turntable/images/";

  // ---------- settings ----------
  const LABEL_FRAMES = 48;          // frames in label-frames.webp
  const FULL_SPEED = Math.PI;       // radians per second → one turn every 2 s
  const ARM_SWING_MS = 900;         // matches the CSS transition on .tt-arm
  const NOTE_EVERY_MS = 760;

  // Geometry of the drawing (in original 2360 × 1640 pixels)
  const ART_WIDTH = 2360;
  const CENTER = [1050, 517];       // middle of the label = spin centre
  const SQUASH = 0.37;              // how flat the record looks in perspective
  const TILT = (-4 * Math.PI) / 180;

  // Light streaks: [distance from centre, start angle, length, thickness]
  const STREAKS = [
    [520, -0.60, 190, 24],                 // double streak, top right
    [432, -0.56, 150, 20],
    [520, -0.60 + Math.PI, 190, 24],       // matching double streak, opposite side
    [432, -0.56 + Math.PI, 150, 20],
    [478, 3.95, 165, 28],                  // single streaks
    [427, 1.03, 185, 30],
  ];

  // Where notes start floating from: [left %, top %]
  const NOTE_LANES = [[30, 24], [46, 20], [60, 18], [70, 22]];

  // ---------- elements ----------
  const button  = document.getElementById("turntable");
  const record  = document.getElementById("tt-record");
  const label   = document.getElementById("tt-label");
  const canvas  = document.getElementById("tt-streaks");
  const ctx     = canvas.getContext("2d");

  const grain = new Image();        // crayon texture for the streaks
  grain.src = IMAGES + "grain.webp";

  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ---------- state ----------
  let playing = false;
  let angle = 0;          // how far the record has turned
  let speed = 0;          // current speed
  let targetSpeed = 0;    // speed we're easing toward
  let lastTime = 0;
  let frameId = 0;
  let dropTimer = 0;
  let noteTimer = 0;
  let noteCount = 0;

  // ---------- spinning ----------
  function tick(time) {
    const dt = Math.min(0.05, (time - (lastTime || time)) / 1000);
    lastTime = time;

    // spin up quickly, wind down gently
    const ease = targetSpeed > speed ? 1.6 : 0.9;
    speed += (targetSpeed - speed) * Math.min(1, ease * dt * 2);
    if (Math.abs(targetSpeed - speed) < 0.01) speed = targetSpeed;

    angle = (angle + speed * dt) % (2 * Math.PI);
    draw();

    if (speed > 0 || targetSpeed > 0) {
      frameId = requestAnimationFrame(tick);
    } else {
      frameId = 0;
      lastTime = 0;
    }
  }

  function startTicking() {
    if (!frameId) frameId = requestAnimationFrame(tick);
  }

  function draw() {
    // label: pick the frame that matches the angle
    const i = Math.floor((angle / (2 * Math.PI)) * LABEL_FRAMES) % LABEL_FRAMES;
    label.style.backgroundPosition = `0 ${(i * 100) / (LABEL_FRAMES - 1)}%`;

    // record: squash into perspective, then turn
    record.style.transform =
      `rotate(-4deg) scaleY(${SQUASH}) rotate(${angle}rad) translate(-50%, -50%)`;

    drawStreaks();
  }

  // ---------- light streaks ----------
  // A point on the record, `r` pixels from the centre, at angle `u`, in drawing pixels.
  function pointOnRecord(r, u) {
    const x = r * Math.cos(u);
    const y = SQUASH * r * Math.sin(u);
    return [
      CENTER[0] + x * Math.cos(TILT) - y * Math.sin(TILT),
      CENTER[1] + x * Math.sin(TILT) + y * Math.cos(TILT),
    ];
  }

  function drawStreaks() {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w) return;

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (canvas.width !== Math.round(w * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    const scale = canvas.width / ART_WIDTH;

    ctx.globalCompositeOperation = "source-over";
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = "#fff";
    ctx.lineCap = "round";

    // each streak is an arc of fixed length that rides around with the record
    for (const [r, start, length, width] of STREAKS) {
      let u = start + angle;
      let p = pointOnRecord(r, u);
      let travelled = 0;
      ctx.beginPath();
      ctx.moveTo(p[0] * scale, p[1] * scale);
      while (travelled < length) {
        u += 0.004;
        const q = pointOnRecord(r, u);
        travelled += Math.hypot(q[0] - p[0], q[1] - p[1]);
        p = q;
        ctx.lineTo(p[0] * scale, p[1] * scale);
      }
      ctx.lineWidth = width * scale;
      ctx.stroke();
    }

    // rough the streaks up with the crayon grain
    if (grain.complete) {
      ctx.globalCompositeOperation = "destination-in";
      ctx.fillStyle = ctx.createPattern(grain, "repeat");
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
  }

  grain.onload = drawStreaks;
  new ResizeObserver(drawStreaks).observe(canvas);

  // ---------- music notes ----------
  function spawnNote() {
    const isBig = noteCount % 3 === 1;
    const [left, top] = NOTE_LANES[noteCount++ % NOTE_LANES.length];
    const drift = (Math.random() * 2 - 1) * 6;
    const tilt = Math.random() < 0.5 ? -1 : 1;

    const note = document.createElement("img");
    note.className = "tt-note" + (isBig ? " is-big" : "");
    note.src = IMAGES + (isBig ? "note-big.webp" : "note-small.webp");
    note.alt = "";
    note.style.left = left + Math.random() * 4 + "%";
    note.style.top = top + "%";
    button.appendChild(note);

    // rise, sway, tilt and fade out
    const float = note.animate(
      [
        { transform: `translate(0, 0) rotate(${-8 * tilt}deg) scale(.6)`, opacity: 0 },
        { transform: `translate(${drift * 15}%, -120%) rotate(${8 * tilt}deg) scale(1)`, opacity: 1, offset: 0.2 },
        { transform: `translate(${-drift * 20}%, -260%) rotate(${-6 * tilt}deg) scale(1)`, opacity: 1, offset: 0.65 },
        { transform: `translate(${drift * 30}%, -380%) rotate(${10 * tilt}deg) scale(.9)`, opacity: 0 },
      ],
      { duration: 2600 + Math.random() * 700, easing: "ease-out" }
    );
    float.onfinish = () => note.remove();
  }

  function setNotes(on) {
    clearInterval(noteTimer);
    if (on && !reduceMotion) {
      spawnNote();
      noteTimer = setInterval(spawnNote, NOTE_EVERY_MS);
    }
  }

  // ---------- play / stop ----------
  function setPlaying(on) {
    if (on === playing) return;
    playing = on;
    clearTimeout(dropTimer);

    button.setAttribute("aria-pressed", on);
    button.setAttribute("aria-label", on ? "Stop the record" : "Play the record");

    if (on) {
      button.classList.add("is-on");          // arm swings over
      dropTimer = setTimeout(() => {           // then the needle drops
        button.classList.add("is-down");
        targetSpeed = reduceMotion ? FULL_SPEED / 2 : FULL_SPEED;
        startTicking();
        setNotes(true);
      }, reduceMotion ? 0 : ARM_SWING_MS);
    } else {
      button.classList.remove("is-down", "is-on");
      targetSpeed = 0;                         // record winds down
      startTicking();
      setNotes(false);
    }

    button.dispatchEvent(new CustomEvent("turntable", { bubbles: true, detail: { playing: on } }));
  }

  button.addEventListener("click", () => setPlaying(!playing));

  // public controls (used by spotify-turntable.js)
  window.turntable = {
    play: () => setPlaying(true),
    stop: () => setPlaying(false),
    get playing() { return playing; },
  };
}
