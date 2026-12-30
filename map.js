// The relief map: land stacked in sand-coloured contour layers, with the route laid over it as a leather seam.
// One unit is ten degrees. x is east, z is south, y is up. Relief is stylised, not surveyed.
function makeMap(canvas, stops) {
  const X0 = -100, Y1 = 62, GW = 560, GH = 236, T = THREE, STEP = .1;
  T.ColorManagement.enabled = true; const r = new T.WebGLRenderer({ canvas, antialias: true }); r.outputEncoding = T.sRGBEncoding;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(36, 1, .1, 60); scene.fog = new T.Fog('#f4d6a5', 9, 25);
  const sky = new T.HemisphereLight('#fffaf0', '#d9a878', .85), sun = new T.DirectionalLight('#fff0d0', .75); sun.position.set(-6, 9, 5); scene.add(sky, sun);

  // Height field: a land mask, blurred so interiors rise, broken up with smooth noise.
  const m = document.createElement('canvas'); m.width = GW; m.height = GH; const c = m.getContext('2d', { willReadFrequently: true });
  const flat = d3.geoTransform({ point(x, y) { this.stream.point((x - X0) * 2, (Y1 - y) * 2); } }); c.fillStyle = '#fff'; c.beginPath(); d3.geoPath(flat, c)(LAND); c.fill();
  const px = c.getImageData(0, 0, GW, GH).data, mask = Float32Array.from({ length: GW * GH }, (_, i) => px[i * 4] / 255);
  const blur = (a, n) => { for (let pass = 0; pass < 2; pass++) for (const [st, len, rows, rs] of [[1, GW, GH, GW], [GW, GH, GW, 1]]) { const o = new Float32Array(a.length); for (let y = 0; y < rows; y++) { let s = 0; const at = i => a[y * rs + Math.max(0, Math.min(len - 1, i)) * st]; for (let i = -n; i <= n; i++) s += at(i); for (let i = 0; i < len; i++) { o[y * rs + i * st] = s / (2 * n + 1); s += at(i + n + 1) - at(i - n); } } a = o; } return a; };
  const coast = blur(mask, 1), inner = blur(mask, 7), shelf = blur(mask, 11);
  const wave = (x, y) => .5 + .25 * Math.sin(x * .071 + 2 * Math.sin(y * .043)) + .25 * Math.sin(y * .093 + 1.7 * Math.sin(x * .037 + 1));
  const hill = inner.map((v, i) => coast[i] < .5 ? 0 : v * (.45 + .75 * wave(i % GW, i / GW | 0)));
  const cuts = [.38, .52, .66, .8, .93], tone = ['#edc88f', '#e5b577', '#dc9f60', '#cf874c', '#bd6d3d', '#a65531'];
  const X = gx => (gx / 2 + X0) / 10, Y = gy => (Y1 - gy / 2) / 10;
  const contour = (f, t) => d3.contours().size([GW, GH]).contour(Array.from(f), t).coordinates;
  const edge = new T.LineBasicMaterial({ color: '#8a4a28', transparent: true, opacity: .45 });
  const outline = (polys, y, mat) => { const v = []; polys.forEach(p => p.forEach(ring => { for (let i = 1; i < ring.length; i++) v.push(X(ring[i - 1][0]), y, -Y(ring[i - 1][1]), X(ring[i][0]), y, -Y(ring[i][1])); })); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); scene.add(new T.LineSegments(g, mat)); };
  [[coast, .5], ...cuts.map(t => [hill, t])].forEach(([f, t], i) => {
    const polys = contour(f, t).filter(p => p[0].length > 7), V = q => new T.Vector2(X(q[0]), Y(q[1]));
    const g = new T.ExtrudeGeometry(polys.map(p => { const s = new T.Shape(p[0].map(V)); s.holes = p.slice(1).map(h => new T.Path(h.map(V))); return s; }), { depth: STEP, bevelEnabled: false }); g.rotateX(-Math.PI / 2); g.translate(0, i * STEP, 0);
    scene.add(new T.Mesh(g, new T.MeshLambertMaterial({ color: tone[i] }))); outline(polys, (i + 1) * STEP + .004, edge);
  });
  const sea = new T.Mesh(new T.PlaneGeometry(120, 120), new T.MeshLambertMaterial({ color: '#3f9f9c' })); sea.rotation.x = -Math.PI / 2; scene.add(sea);
  const foam = new T.LineBasicMaterial({ color: '#d8f0e4', transparent: true, opacity: .4 }); [.1, .22, .36].forEach(t => outline(contour(shelf, t), .006, foam));
  const height = (x, z) => { const gx = Math.round((x * 10 - X0) * 2), gy = Math.round((Y1 + z * 10) * 2), i = gy * GW + gx; return coast[i] < .5 ? 0 : STEP * (1 + cuts.filter(t => hill[i] >= t).length); };

  // Route: a red leather strip, white centre line, slanted stitches either side.
  const N = 600, flatPts = stops.map(s => new T.Vector3(s.lon / 10, 0, -s.lat / 10)), curve = new T.CatmullRomCurve3(flatPts, false, 'catmullrom', .6);
  const P = Array.from({ length: N + 1 }, (_, i) => curve.getPoint(i / N)), raw = P.map(p => height(p.x, p.z)), near = (a, f, n) => a.map((_, i) => f(a.slice(Math.max(0, i - n), i + n + 1)));
  near(near(raw, a => Math.max(...a), 5), a => a.reduce((s, v) => s + v, 0) / a.length, 5).forEach((h, i) => P[i].y = h + .035);
  const side = i => { const a = P[Math.max(0, i - 1)], b = P[Math.min(N, i + 1)]; return new T.Vector3(a.z - b.z, 0, b.x - a.x).normalize(); };
  const strip = (w, up, color) => { const v = [], ix = []; P.forEach((p, i) => { const s = side(i); v.push(p.x - s.x * w, p.y + up, p.z - s.z * w, p.x + s.x * w, p.y + up, p.z + s.z * w); if (i < N) { const k = i * 2; ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setIndex(ix); scene.add(new T.Mesh(g, new T.MeshBasicMaterial({ color, side: T.DoubleSide }))); };
  strip(.15, 0, '#a3161f'); strip(.012, .008, '#ffffff');
  const len = curve.getLength(), count = Math.round(len / .1), st = new T.InstancedMesh(new T.BoxGeometry(.075, .012, .02), new T.MeshBasicMaterial({ color: '#fff' }), count * 2), o = new T.Object3D();
  for (let k = 0; k < count; k++) { const u = curve.getUtoTmapping((k + .5) / count) * N, i = Math.min(N - 1, Math.floor(u)), p = P[i].clone().lerp(P[i + 1], u - i), s = side(i), a = Math.atan2(s.z, s.x); [-1, 1].forEach((d, j) => { o.position.set(p.x + s.x * .082 * d, p.y + .01, p.z + s.z * .082 * d); o.rotation.y = -a + d * .5; o.updateMatrix(); st.setMatrixAt(k * 2 + j, o.matrix); }); }
  scene.add(st);

  // Ball
  const t = document.createElement('canvas'); t.width = 512; t.height = 256; const b = t.getContext('2d'); b.fillStyle = '#b01a24'; b.fillRect(0, 0, 512, 256); b.fillStyle = '#fff'; b.fillRect(0, 126, 512, 4); for (let i = 0; i < 512; i += 13) { b.fillRect(i, 106, 5, 13); b.fillRect(i, 137, 5, 13); }
  const tex = new T.CanvasTexture(t); tex.encoding = T.sRGBEncoding; const R = .2, ball = new T.Mesh(new T.SphereGeometry(R, 40, 28), new T.MeshPhongMaterial({ map: tex, shininess: 50, specular: '#663333' })), roll = new T.Group(); ball.rotation.x = Math.PI / 2; roll.add(ball); const heading = new T.Group(); heading.add(roll); scene.add(heading);
  const shade = new T.Mesh(new T.CircleGeometry(R * .9, 30), new T.MeshBasicMaterial({ color: '#3a1c10', transparent: true, opacity: .35 })); shade.rotation.x = -Math.PI / 2; scene.add(shade);

  const at = q => { const u = Math.max(0, Math.min(1, q)) * N, i = Math.min(N - 1, Math.floor(u)); return P[i].clone().lerp(P[i + 1], u - i); };
  const mix = (a, b, k) => a + (b - a) * k, look = new T.Vector3(); let W = 1, H = 1;
  return {
    size(w, h) { W = w; H = h; r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.setSize(w, h, false); cam.aspect = w / h; },
    // p: 0 is the opening view, 1 to 4 the stops. pan: dragged offset. focus: a detour to look at.
    draw(p, pan, color, night, focus, fk) {
      const q = Math.max(0, p - 1) / (stops.length - 1), here = at(q), a = at(q - .05), b2 = at(q + .05), yaw = Math.atan2(b2.z - a.z, b2.x - a.x) * .55, mob = W <= 720, open = Math.max(0, 1 - p), hop = Math.sin((Math.max(0, p - 1) % 1) * Math.PI);
      heading.position.set(here.x, here.y + R, here.z); heading.rotation.y = -Math.atan2(b2.z - a.z, b2.x - a.x); roll.rotation.z = -q * len / R; shade.position.set(here.x + .1, here.y + .012, here.z - .05);
      const tx = mix(here.x, focus ? focus.lon / 10 : 0, fk) + pan.x, tz = mix(here.z, focus ? -focus.lat / 10 : 0, fk) + pan.z;
      const back = mix(3.7, 3.3, open) + hop * 1.5 + (mob ? 1.2 : 0), up = mix(2.7, 1.5, open) + hop * 1.3 + (mob ? .9 : 0), dir = yaw - .75 * (1 - open);
      this.yaw = dir; look.set(tx + Math.cos(dir) * mix(.5, 1.6, open), .2, tz + Math.sin(dir) * mix(.5, 1.6, open)); cam.position.set(tx - Math.cos(dir) * back, up, tz - Math.sin(dir) * back); cam.lookAt(look);
      cam.setViewOffset(W, H, mob ? 0 : -W * .2, mob ? H * .29 : 0, W, H); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
      scene.background = scene.fog.color.set(color); sky.intensity = mix(.85, .5, night); sun.intensity = mix(.75, .3, night); sun.color.set(night > .5 ? '#c9c6ff' : '#fff0d0'); r.render(scene, cam);
    },
    screen(lon, lat, lift = 0) { const x = lon / 10, z = -lat / 10, v = new T.Vector3(x, height(x, z) + .08 + lift, z), d = v.distanceTo(cam.position); v.project(cam); return { x: (v.x + 1) / 2 * W, y: (1 - v.y) / 2 * H, on: v.z < 1 && d < 15, d }; }
  };
}
