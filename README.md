# Seam Radio

Website for an online cricket radio station. Scroll or drag a 3D relief map as a cricket ball rolls between grounds, listen to ball-by-ball commentary, watch illustrated replays and browse fixtures.

It is plain HTML, CSS and JavaScript with no build step. To run it locally:

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Sample content

Matches, players, presenters, scores and fixtures are invented, and scores are simulated in the browser. The detour stories describe real events, but check them before launch.

## Add a live audio stream

In `radio.js`, set `stream` on a match to a public `https://` MP3 or AAC address:

```js
stream: 'https://your-server.example/melbourne.mp3'
```

The real stream then replaces the simulated crowd and computer voice for that match. Never put a streaming server password in this repository.

## Files

| File | What it does |
|---|---|
| `index.html`, `style.css` | Page structure and design |
| `app.js` | Scrolling, live section, videos, fixtures, detours |
| `map.js` | 3D relief map |
| `radio.js` | Match data, simulator and audio |
| `replay.js` | Illustrated replays |
| `vendor/` | three.js (MIT), d3-array, d3-geo and d3-contour (ISC), Natural Earth land outlines (public domain) |
