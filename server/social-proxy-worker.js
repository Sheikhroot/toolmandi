// ToolMandi Social — secure proxy (Cloudflare Worker)
// The browser talks ONLY to this Worker. The backend secret stays in the
// Worker environment and is never shipped to the frontend.
//
// Deploy:
//   1. Deploy the media backend (Render) from its own repo.
//   2. wrangler secret put TOOLMANDI_KEY      (same secret as Render)
//      wrangler secret put TOOLMANDI_BACKEND  (https://<service>.onrender.com)
//   3. Route this Worker at toolmandi.<domain>/api/social/*
//   4. In social-video-downloader/index.html set API_BASE = "/api/social"
//
// Add Cloudflare rate-limiting rules on /api/social/* before public launch.

const ALLOWED_HOSTS = new Set([
  "facebook.com", "www.facebook.com", "m.facebook.com", "fb.watch",
  "instagram.com", "www.instagram.com",
  "youtube.com", "www.youtube.com", "m.youtube.com", "music.youtube.com", "youtu.be",
  "x.com", "www.x.com", "twitter.com", "www.twitter.com",
  "pinterest.com", "www.pinterest.com", "pin.it",
  "tiktok.com", "www.tiktok.com", "vm.tiktok.com", "vt.tiktok.com",
]);
const QUALITIES = new Set(["best", "720", "480", "audio"]);

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method !== "POST" || !url.pathname.endsWith("/download")) {
      return json({ error: "not found" }, 404);
    }
    if (!env.TOOLMANDI_BACKEND || !env.TOOLMANDI_KEY) {
      return json({ error: "service not connected yet" }, 503);
    }
    let body;
    try { body = await request.json(); } catch { return json({ error: "bad request" }, 400); }

    let target;
    try { target = new URL(String(body.url || "")); } catch { return json({ error: "invalid link" }, 400); }
    if (target.protocol !== "https:" || !ALLOWED_HOSTS.has(target.hostname.toLowerCase())) {
      return json({ error: "unsupported platform" }, 400);
    }
    const quality = QUALITIES.has(body.quality) ? body.quality : "best";

    const upstream = await fetch(env.TOOLMANDI_BACKEND.replace(/\/$/, "") + "/download", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": "Bearer " + env.TOOLMANDI_KEY, // secret: server-side only
      },
      body: JSON.stringify({ url: target.toString(), quality }),
    });

    // Stream the file back without exposing backend URL or key.
    const headers = new Headers();
    for (const h of ["content-type", "content-length", "content-disposition"]) {
      const v = upstream.headers.get(h);
      if (v) headers.set(h, v);
    }
    return new Response(upstream.body, { status: upstream.status, headers });
  },
};

function json(obj, status) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}
