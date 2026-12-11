// api/now-playing.js
// Serverless function (Vercel). Keeps your Spotify keys on the server and returns
// a small JSON status your site can show next to the turntable.
//
// Needs three environment variables in your hosting dashboard:
//   SPOTIFY_CLIENT_ID, SPOTIFY_CLIENT_SECRET, SPOTIFY_REFRESH_TOKEN
//
// Response shapes:
//   { status: "playing", title, artist, album, albumArt, url, progressMs, durationMs }
//   { status: "paused",  title, artist, album, albumArt, url }
//   { status: "idle",    title, artist, album, albumArt, url, playedAt }  // last played
//   { status: "idle" }                                                    // nothing ever played
//   { status: "offline" }                                                 // Spotify/API error

let cached = { token: null, expires: 0 };

async function getAccessToken() {
  if (cached.token && Date.now() < cached.expires) return cached.token;
  const basic = Buffer.from(
    `${process.env.SPOTIFY_CLIENT_ID}:${process.env.SPOTIFY_CLIENT_SECRET}`
  ).toString("base64");
  const r = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: {
      Authorization: `Basic ${basic}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({
      grant_type: "refresh_token",
      refresh_token: process.env.SPOTIFY_REFRESH_TOKEN,
    }),
  });
  if (!r.ok) throw new Error(`token ${r.status}`);
  const data = await r.json();
  // access tokens last about an hour; refresh a minute early
  cached = { token: data.access_token, expires: Date.now() + (data.expires_in - 60) * 1000 };
  return cached.token;
}

const trackInfo = (t) => ({
  title: t.name,
  artist: t.artists.map((a) => a.name).join(", "),
  album: t.album?.name,
  albumArt: t.album?.images?.[0]?.url,
  url: t.external_urls?.spotify,
});

export default async function handler(req, res) {
  try {
    const token = await getAccessToken();
    const auth = { headers: { Authorization: `Bearer ${token}` } };

    // 1) What am I listening to right now?
    //    200 = something is loaded in the player, 204 = nothing playing at all
    const now = await fetch("https://api.spotify.com/v1/me/player/currently-playing", auth);
    if (now.status === 200) {
      const d = await now.json();
      // podcasts and ads come back without a track, so they fall through to "last played"
      if (d.currently_playing_type === "track" && d.item) {
        res.setHeader("Cache-Control", "s-maxage=15, stale-while-revalidate=30");
        return res.json({
          status: d.is_playing ? "playing" : "paused",
          ...trackInfo(d.item),
          progressMs: d.progress_ms,
          durationMs: d.item.duration_ms,
        });
      }
    }

    // 2) Not listening → show the last song I played instead
    const recent = await fetch(
      "https://api.spotify.com/v1/me/player/recently-played?limit=1",
      auth
    );
    res.setHeader("Cache-Control", "s-maxage=60, stale-while-revalidate=120");
    if (recent.ok) {
      const last = (await recent.json()).items?.[0];
      if (last) return res.json({ status: "idle", ...trackInfo(last.track), playedAt: last.played_at });
    }
    return res.json({ status: "idle" });
  } catch (err) {
    console.error(err);
    res.setHeader("Cache-Control", "s-maxage=30");
    return res.status(200).json({ status: "offline" });
  }
}
