// spotify-turntable.js
// Load this after the turntable on your page:
//   <script src="turntable/spotify-turntable.js"></script>
//
// It asks /api/now-playing every 30 seconds, drops the needle when you're
// actually listening, and writes the song under the turntable.
{
  const API = "/api/now-playing";
  const POLL_MS = 30000;

  const tt = document.getElementById("turntable");
  const np = document.getElementById("tt-now-playing");
  let lastKey = "";
  let visitorChose = false; // a visitor clicked the turntable themselves

  // If a visitor clicks, respect their choice until my song or status changes.
  tt.addEventListener("click", () => { visitorChose = true; }, { capture: true });

  function timeAgo(iso) {
    const mins = Math.round((Date.now() - new Date(iso)) / 60000);
    if (mins < 1) return "just now";
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.round(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    return `${Math.round(hrs / 24)}d ago`;
  }

  function render(s) {
    if (!s.title) { np.hidden = true; return; }
    const label =
      s.status === "playing" ? "♪ now playing:" :
      s.status === "paused"  ? "paused on:" :
                               "last played:";
    const when = s.status === "idle" && s.playedAt ? ` · ${timeAgo(s.playedAt)}` : "";

    // build with textContent so song titles can never inject HTML
    np.replaceChildren();
    np.append(label + " ");
    const a = document.createElement("a");
    a.href = s.url; a.target = "_blank"; a.rel = "noopener";
    a.textContent = `${s.title} · ${s.artist}`;
    np.append(a, when);
    np.hidden = false;
  }

  async function update() {
    let s;
    try {
      s = await (await fetch(API, { cache: "no-store" })).json();
    } catch {
      return; // network hiccup: leave everything as it is
    }
    if (s.status === "offline") { np.hidden = true; return; }

    const key = `${s.status}|${s.title || ""}`;
    if (key !== lastKey) { visitorChose = false; lastKey = key; }

    if (!visitorChose && window.turntable) {
      s.status === "playing" ? window.turntable.play() : window.turntable.stop();
    }
    render(s);
  }

  update();
  setInterval(update, POLL_MS);
  // check again as soon as someone comes back to the tab
  document.addEventListener("visibilitychange", () => { if (!document.hidden) update(); });
}
