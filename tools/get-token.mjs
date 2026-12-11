// get-token.mjs — run once on your own computer to get your Spotify refresh token.
//
//   CLIENT_ID=xxx CLIENT_SECRET=yyy node get-token.mjs
//
// Then open the link it prints, approve, and copy the REFRESH TOKEN into your
// hosting dashboard as SPOTIFY_REFRESH_TOKEN. Never put it in your frontend code.
import http from "node:http";

const { CLIENT_ID, CLIENT_SECRET } = process.env;
const REDIRECT = "http://127.0.0.1:8888/callback"; // add this exact URI in the Spotify dashboard
const scope = "user-read-currently-playing user-read-recently-played";

if (!CLIENT_ID || !CLIENT_SECRET) {
  console.error("Set CLIENT_ID and CLIENT_SECRET first.");
  process.exit(1);
}

console.log(
  "\nOpen this link:\n\nhttps://accounts.spotify.com/authorize?" +
    new URLSearchParams({ client_id: CLIENT_ID, response_type: "code", redirect_uri: REDIRECT, scope }) +
    "\n"
);

http
  .createServer(async (req, res) => {
    const code = new URL(req.url, REDIRECT).searchParams.get("code");
    if (!code) return res.end();
    const r = await fetch("https://accounts.spotify.com/api/token", {
      method: "POST",
      headers: {
        Authorization: "Basic " + Buffer.from(`${CLIENT_ID}:${CLIENT_SECRET}`).toString("base64"),
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({ grant_type: "authorization_code", code, redirect_uri: REDIRECT }),
    });
    const data = await r.json();
    if (data.refresh_token) {
      console.log("\nREFRESH TOKEN:\n" + data.refresh_token + "\n");
      res.end("Got it! Check your terminal, you can close this tab.");
    } else {
      console.error(data);
      res.end("Something went wrong. Check your terminal.");
    }
    process.exit(0);
  })
  .listen(8888);
