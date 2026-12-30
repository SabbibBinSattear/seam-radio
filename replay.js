// Illustrated replays, drawn on canvas. t runs 0 to 1. Give a video a `src` in app.js to play footage instead.
function drawReplay(c, w, h, t, v) {
  const u = h / 720, W = w / u, lerp = (a, b, k) => a + (b - a) * Math.max(0, Math.min(1, k));
  c.save(); c.scale(u, u); c.lineCap = c.lineJoin = 'round';
  const pan = v.kind === 'six' ? -260 * Math.max(0, t - .5) : 0;
  const sky = c.createLinearGradient(0, 0, 0, 430); sky.addColorStop(0, v.sky[0]); sky.addColorStop(1, v.sky[1]);
  c.fillStyle = sky; c.fillRect(0, 0, W, 720);
  c.fillStyle = v.sun; c.beginPath(); c.arc(W * .24 + pan * .1, 150, 58, 0, 7); c.fill();
  // stands and crowd
  c.fillStyle = v.stand; c.beginPath(); c.moveTo(-300 + pan * .3, 440); c.lineTo(-300 + pan * .3, 250); c.quadraticCurveTo(W / 2, 330, W + 300, 230); c.lineTo(W + 300, 440); c.fill();
  c.fillStyle = v.roof; c.beginPath(); c.moveTo(-300 + pan * .3, 262); c.quadraticCurveTo(W / 2, 340, W + 300, 242); c.lineTo(W + 300, 206); c.quadraticCurveTo(W / 2, 306, -300, 226); c.fill();
  const cheer = t > .62 ? Math.sin(t * 90) * 5 : 0;
  for (let r = 0; r < 4; r++) for (let i = 0; i < 74; i++) { const x = i * 24 + r * 9 - 200 + pan * .3; c.fillStyle = ['#fff', v.kit, '#ffd873', '#e98b7a', '#9cc4dc'][(i * 7 + r * 3) % 5]; c.beginPath(); c.arc(x, 346 + r * 21 + (i % 2 ? cheer : -cheer) + Math.abs(x - W / 2) * -.03, 7, 0, 7); c.fill(); }
  c.fillStyle = '#fff'; c.fillRect(0, 432, W, 10);
  c.fillStyle = '#2f8f4e'; c.fillRect(0, 440, W, 280); c.fillStyle = '#26804a'; for (let i = -1; i < 6; i++) { c.beginPath(); c.moveTo(i * 290 + 90, 440); c.lineTo(i * 290 + 230, 440); c.lineTo(i * 290 + 150, 720); c.lineTo(i * 290 - 60, 720); c.fill(); }
  c.fillStyle = '#d9bd84'; c.beginPath(); c.moveTo(120, 588); c.lineTo(W - 70, 588); c.lineTo(W - 20, 660); c.lineTo(60, 660); c.fill();
  c.strokeStyle = '#fff'; c.lineWidth = 4; c.beginPath(); c.moveTo(W - 250, 588); c.lineTo(W - 232, 660); c.moveTo(230, 588); c.lineTo(205, 660); c.stroke();
  const limb = (p, col, lw) => { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); p.forEach((q, i) => c[i ? 'lineTo' : 'moveTo'](...q)); c.stroke(); };
  const shade = (x, y, r) => { c.fillStyle = '#0a3a2255'; c.beginPath(); c.ellipse(x, y, r, r * .2, 0, 0, 7); c.fill(); };
  // stumps
  const sx = W - 150, hit = v.kind === 'bowled' ? Math.max(0, t - .5) * 2 : 0;
  shade(sx, 630, 46);
  [-16, 0, 16].forEach((d, i) => { c.save(); c.translate(sx + d + hit * (60 + i * 50), 630 - (i == 1 ? 120 * Math.sin(Math.min(1, hit * 1.4) * 3.14) : 0)); c.rotate(hit * (i + 1) * 1.1); c.fillStyle = '#f3dfb0'; c.fillRect(-4, -112, 8, 112); c.restore(); });
  c.fillStyle = v.kit; if (!hit) c.fillRect(sx - 22, 512, 44, 7); else { const k = hit; c.fillRect(sx + 100 * k, 512 - 330 * k + 420 * k * k, 24, 7); c.fillRect(sx + 40 * k, 512 - 420 * k + 460 * k * k, 24, 7); }
  // bowler
  const bx = lerp(90, 330, t / .3), run = t < .3 ? Math.sin(t * 60) : .3, arm = lerp(-2.6, 1.1, (t - .2) / .14);
  shade(bx, 634, 50); limb([[bx - 38 * run, 630], [bx - 14 * run, 575], [bx, 520], [bx + 16 * run, 575], [bx + 42 * run, 630]], '#fff', 22);
  limb([[bx, 520], [bx + 12, 430]], v.away, 46); limb([[bx + 12, 432], [bx + 12 + 84 * Math.cos(arm - 1.2), 432 + 84 * Math.sin(arm - 1.2)]], '#8a5a3c', 15); limb([[bx + 10, 440], [bx - 34, 482]], '#8a5a3c', 15);
  c.fillStyle = '#8a5a3c'; c.beginPath(); c.arc(bx + 18, 382, 23, 0, 7); c.fill(); c.fillStyle = v.away; c.beginPath(); c.arc(bx + 18, 377, 24, 3.14, 0); c.fill();
  // batter
  const px = W - 290, swing = v.kind === 'bowled' ? lerp(0, .7, (t - .46) / .1) : lerp(0, 1, (t - .43) / .14), a = lerp(-2.3, 2.6, swing);
  shade(px, 634, 60); limb([[px - 40, 630], [px - 26, 575], [px, 520], [px + 24, 575], [px + 34, 630]], '#fff', 28); limb([[px, 520], [px - 8, 432]], v.kit, 50);
  const hx = px - 52 - 14 * swing, hy = 486 - 40 * Math.abs(swing - .5); limb([[px - 8, 442], [px - 34, 474], [hx, hy]], '#6d452e', 16);
  c.save(); c.translate(hx, hy); c.rotate(a * .8 + .5); c.fillStyle = '#6b3b1f'; c.fillRect(-4, -8, 8, 40); c.fillStyle = '#e9c98d'; c.beginPath(); c.roundRect(-12, 30, 24, 104, 7); c.fill(); c.fillStyle = '#caa35f'; c.fillRect(5, 34, 7, 96); c.restore();
  c.fillStyle = '#6d452e'; c.beginPath(); c.arc(px - 14, 384, 22, 0, 7); c.fill(); c.fillStyle = v.kit; c.beginPath(); c.arc(px - 12, 378, 27, 2.9, .3); c.fill(); c.fillRect(px - 48, 378, 30, 7);
  // ball
  const at = k => {
    if (k < .3) return [bx + 80, 420];
    if (k < .42) { const q = (k - .3) / .12; return [lerp(410, px - 210, q), 360 + 262 * q * q]; }
    if (k < .5) { const q = (k - .42) / .08; return [lerp(px - 210, px - 58, q), 622 - 85 * q]; }
    const q = (k - .5) / .5;
    if (v.kind === 'six') return [lerp(px - 58, 200, q), 537 - 1250 * q + 1010 * q * q];
    if (v.kind === 'four') return [lerp(px - 58, -40, q * 1.25), 537 + 90 * Math.min(1, q * 4) - 180 * q];
    if (v.kind === 'catch') return [lerp(px - 58, px + 215, q * 2), 537 - 330 * Math.sin(Math.min(1, q * 2) * 2.6)];
    return [lerp(px - 58, W - 60, q * 2.4), 537 + 80 * Math.min(1, q * 2)];
  };
  if (v.kind === 'catch') { const f = px + 228, j = 50 * Math.sin(Math.max(0, Math.min(1, (t - .55) / .35)) * 3.14); shade(f, 600, 40); limb([[f - 18, 596 - j], [f, 520 - j], [f + 20, 596 - j]], '#fff', 20); limb([[f, 520 - j], [f, 450 - j]], v.away, 40); limb([[f, 452 - j], [f - 14, 388 - j]], '#8a5a3c', 14); c.fillStyle = '#8a5a3c'; c.beginPath(); c.arc(f + 6, 410 - j, 19, 0, 7); c.fill(); }
  for (let i = 9; i >= 0; i--) { const k = t - i * .008; if (k < .3) continue; const [x, y] = at(k); c.globalAlpha = i ? .28 - i * .025 : 1; c.fillStyle = i ? '#fff' : '#a3161f'; c.beginPath(); c.arc(x, y, i ? 9 : 13, 0, 7); c.fill(); }
  c.globalAlpha = 1; c.restore();
}
