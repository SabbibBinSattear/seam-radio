{
const $ = i => document.getElementById(i), still = matchMedia('(prefers-reduced-motion:reduce)');
const store = { get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };

// The route runs west to east. sky/ink colour each stop's scene.
const SCENE = {
  bridgetown: ['#f0c98f', 'Morning start, sea breeze across the ground.'],
  'cape-town': ['#efbf86', 'Day two of five, clear to the mountain.'],
  mumbai: ['#f0a860', 'Late afternoon, and the noise is building.'],
  melbourne: ['#3b2450', 'Night match, floodlights on.']
};
let games = MATCHES.map(m => new Match(m)).sort((a, b) => a.lon - b.lon), cur = 'melbourne';
const game = id => games.find(g => g.id === id), audio = new RadioAudio();
games.forEach(g => { for (let i = 0; i < 12; i++) g.ball(); });
const shots = {}; const shot = (g, e) => { if (e.o === 4 || e.o === 6 || e.o === 1 || e.o === 2) (shots[g.id] ||= []).unshift([Math.random() * 6.28, e.o]); if (shots[g.id]?.length > 16) shots[g.id].length = 16; };
games.forEach(g => g.log.forEach(e => shot(g, e)));

const chip = o => `<span class="b${o}">${o}</span>`;
const overRow = g => g.over.map(chip).join('') + '<span class="e"></span>'.repeat(6 - g.over.length);

$('stops').innerHTML = games.map(g => `<article class="stop" id="${g.id}"><h2>${g.city}</h2><div class="card">
<p><b>${g.bat} v ${g.bowl}</b>, ${g.format}</p><p class="mood">${SCENE[g.id][1]}</p><div class="s"><b data-s></b><span data-o></span></div><p data-st></p><p class="last" data-l></p>
<div class="row"><button class="go" data-listen="${g.id}">Listen to ${g.city}</button><a class="alt" href="#live" data-pick="${g.id}">Full commentary</a></div></div></article>`).join('');
$('route').innerHTML = games.map(g => `<li><button data-stop="${g.id}" aria-label="Go to ${g.city}"><span>${g.city}</span></button></li>`).join('');
$('tabs').innerHTML = games.map(g => `<button data-pick="${g.id}">${g.city}</button>`).join('');

const paintStop = g => { const a = $(g.id), q = s => a.querySelector(s); q('[data-s]').textContent = g.score; q('[data-o]').textContent = g.oversText + ' overs'; q('[data-st]').textContent = g.status; q('[data-l]').textContent = g.log[0].text; };
const ICON = { play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3v18l16-9z"/></svg>', stop: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3h5v18H5zM14 3h5v18h-5z"/></svg>' };
function paint() {
  const g = game(cur), on = audio.on;
  document.querySelectorAll('#tabs button').forEach(b => b.setAttribute('aria-pressed', b.dataset.pick === cur));
  $('b-teams').textContent = `${g.bat} v ${g.bowl}, ${g.format} in ${g.city}`; $('b-score').textContent = g.score; $('b-status').textContent = `${g.oversText} overs. ${g.status}`;
  $('b-bat').innerHTML = g.pair.map(p => `<p><span>${p.n}</span><b>${p.r} (${p.b})</b></p>`).join(''); $('b-over').innerHTML = overRow(g);
  $('b-listen').textContent = on ? 'Stop listening' : `Listen to ${g.city}`; $('b-voices').textContent = `On the microphone: ${g.voices.join(' and ')}. ${g.lang}.`;
  $('feed').innerHTML = g.log.map(e => `<li><time>${e.over}</time><span>${e.text}</span><span class="over">${chip(e.o)}</span></li>`).join('');
  $('wheel').innerHTML = `<ellipse cx="150" cy="165" rx="146" ry="160" fill="#2f8f4e"/><ellipse cx="150" cy="165" rx="136" ry="150" fill="none" stroke="#fff" stroke-width="2"/><ellipse cx="150" cy="165" rx="72" ry="82" fill="#3a9d5a" stroke="#fff" stroke-dasharray="5 6"/><path d="M139 128h22v74h-22z" fill="#d9bd84"/>` +
    (shots[cur] || []).map(([a, o]) => { const k = o > 3 ? 1 : .3 + o * .14, x = 150 + 136 * k * Math.cos(a), y = 140 + (Math.sin(a) > 0 ? 175 : 125) * k * Math.sin(a); return `<path d="M150 140 ${x} ${y}" stroke="${o === 6 ? '#ffb938' : '#fff'}" stroke-width="${o > 3 ? 3 : 1.5}" ${o < 4 ? 'stroke-dasharray="3 4"' : ''}/>` + (o > 3 ? `<circle cx="${x}" cy="${y}" r="9" fill="${o === 6 ? '#ffb938' : '#fff'}"/><text x="${x}" y="${y + 4.500}" text-anchor="middle" font-size="13" font-weight="700" fill="#08301f">${o}</text>` : ''); }).join('');
  $('p-play').innerHTML = on ? ICON.stop : ICON.play; $('p-play').setAttribute('aria-label', (on ? 'Stop ' : 'Play ') + g.city);
  $('p-name').textContent = `${g.city}: ${g.bat} ${g.score}`; $('p-line').textContent = on ? g.log[0].text : g.status;
}
function listen(id) { cur = id; Promise.resolve(audio.start(game(id))).catch(() => { audio.stop(); $('p-line').textContent = 'The stream did not start. Press play to try again.'; }); audio.call(game(id).log[0]); paint(); meter(); }
const choose = id => audio.on ? listen(id) : (cur = id, paint());

document.addEventListener('click', e => {
  const b = e.target.closest('[data-listen],[data-pick],[data-stop]'); if (!b) return;
  if ('listen' in b.dataset) listen(b.dataset.listen || cur);
  else if (b.dataset.pick) choose(b.dataset.pick);
  else $(b.dataset.stop).scrollIntoView({ behavior: still.matches ? 'auto' : 'smooth', block: 'center' });
});
const toggle = () => { audio.on ? (audio.stop(), paint()) : listen(cur); };
$('p-play').onclick = $('b-listen').onclick = toggle;
$('p-vol').oninput = e => audio.setVolume(+e.target.value);
$('p-voice').onchange = e => { audio.voice = e.target.checked; if (!audio.voice) window.speechSynthesis?.cancel(); };

let turn = 0; // one ground bowls every 1.8 s, so each match moves about every 7 s
setInterval(() => {
  if (document.hidden && !audio.on) return;
  const i = turn++ % games.length; let g = games[i];
  if (g.done) { if (g.rest = (g.rest || 0) + 1, g.rest < 5) return; g = games[i] = new Match(MATCHES.find(m => m.id === g.id)); shots[g.id] = []; }
  const e = g.ball(); shot(g, e); paintStop(g); if (g.id === cur) { paint(); audio.call(e); }
}, 1800);

function meter() {
  const c = $('meter').getContext('2d'), d = new Uint8Array(24);
  const f = () => { c.clearRect(0, 0, 120, 36); if (!audio.on) return; audio.analyser?.getByteFrequencyData(d); c.fillStyle = '#fff'; for (let i = 0; i < 15; i++) { const h = Math.max(3, d[i] / 255 * 36); c.fillRect(i * 8, 36 - h, 5, h); } if (!still.matches) requestAnimationFrame(f); }; f();
}

// Detours: real grounds and real stories.
const DET = [
  { n: 'St John’s', of: 'bridgetown', lon: -61.8, lat: 17.1, g: 'Antigua Recreation Ground', t: 'One batter, two world records', s: 'Brian Lara broke the Test record here twice, with 375 in 1994 and then 400 not out in 2004. Both innings came against England.' },
  { n: 'Kingston', of: 'bridgetown', lon: -76.8, lat: 18, g: 'Sabina Park, Jamaica', t: 'Sobers turns his first hundred into 365', s: 'Garfield Sobers had never made a Test century before 1958. When he finally did, against Pakistan, he kept going to 365 not out, a record that stood for 36 years.' },
  { n: 'Johannesburg', of: 'cape-town', lon: 28, lat: -26.2, g: 'The Wanderers', t: 'The day 434 was not enough', s: 'In March 2006 Australia made 434, the first one-day score past 400. South Africa chased it down with one wicket and one ball to spare.' },
  { n: 'London', of: 'cape-town', lon: -.2, lat: 51.5, g: 'Lord’s', t: 'A pitch on the side of a hill', s: 'The ground at Lord’s drops about two and a half metres from one side to the other. Bowlers choose their end by which way they want the slope to help.' },
  { n: 'Galle', of: 'mumbai', lon: 80.2, lat: 6, g: 'Galle International Stadium', t: 'Cricket under the fort', s: 'The ramparts of a colonial-era fort look straight down on the ground, with the Indian Ocean on either side. The stadium was rebuilt after the 2004 tsunami.' },
  { n: 'Sharjah', of: 'mumbai', lon: 55.4, lat: 25.3, g: 'Sharjah Cricket Stadium', t: 'The desert storm innings', s: 'A sandstorm stopped play here in April 1998. Sachin Tendulkar came back out and made 143 against Australia, then another hundred in the final two days later.' },
  { n: 'Adelaide', of: 'melbourne', lon: 138.6, lat: -34.9, g: 'Adelaide Oval', t: 'The scoreboard still worked by hand', s: 'The big scoreboard has stood on the hill since 1911, and people inside still turn it by hand. In 2015 the ground also hosted the first day-night Test.' },
  { n: 'Wellington', of: 'melbourne', lon: 174.8, lat: -41.3, g: 'Basin Reserve', t: 'A Test ground on a roundabout', s: 'Traffic circles the Basin Reserve all day. The land was going to be a harbour basin until an earthquake in 1855 lifted it out of the water.' }
];
const journey = $('journey'), stage = $('stage'), hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), SKY = ['#f4d6a5', ...games.map(g => SCENE[g.id][0])].map(hex);
const spots = [...games.map(g => ({ n: g.city, lon: g.lon, lat: g.lat, stop: g.id })), ...DET];
$('pins').innerHTML = spots.map((s, i) => `<button tabindex="-1" class="${s.stop ? 'main' : ''}" ${s.stop ? `data-stop="${s.stop}"` : `data-det="${i - games.length}"`} hidden>${s.n}</button>`).join('');
let map = null; try { map = makeMap($('map'), games); } catch (e) { console.warn('3D map unavailable', e); $('bar').querySelector('p').hidden = true; }
let W = 0, H = 0, pos = -1, focus = null, fk = 0, back = false; const pan = { x: 0, z: 0 };
const ease = x => x * x * (3 - 2 * x);
function where() { // 0 is the opening view, 1 to 4 the stops
  const mid = innerHeight / 2, c = [document.querySelector('.intro'), ...games.map(g => $(g.id))].map(e => { const r = e.getBoundingClientRect(); return r.top + r.height / 2; });
  let i = 0; while (i < c.length - 1 && c[i + 1] < mid) i++; if (i === c.length - 1) return i; const k = Math.max(0, Math.min(1, (mid - c[i]) / (c[i + 1] - c[i]))); return i + ease(Math.max(0, Math.min(1, (k - .15) / .7)));
}
function draw(p) {
  const i = Math.min(3, Math.floor(p)), k = p - i, col = SKY[i].map((v, j) => Math.round(v + (SKY[i + 1][j] - v) * k)), ink = p > 3.45 ? '#ffffff' : '#2a120a';
  journey.style.setProperty('--sky', `rgb(${col})`); journey.style.color = ink; document.querySelector('header').style.setProperty('--hink', ink);
  document.querySelectorAll('#route button').forEach((b, j) => j + 1 === Math.round(p) ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'));
  if (!map) return; map.draw(p, pan, `rgb(${col})`, Math.max(0, p - 3), focus, ease(fk));
  const mob = W <= 720, taken = [], order = [...spots.keys()].sort((a, b) => (spots[b] === focus) - (spots[a] === focus) || !!spots[b].stop - !!spots[a].stop);
  for (const j of order) { const s = spots[j], b = $('pins').children[j], q = map.screen(s.lon, s.lat, s.stop && Math.abs(p - 1 - j) < .5 || (p < 1 && j === 0) ? .46 : 0), w = s.n.length * 9 + 34, x = q.x - w / 2, y = q.y - 62; const clear = q.on && x > (mob ? 8 : W * .47) && x + w < W - 8 && y > 66 && y < H * (mob ? .3 : .78) && !taken.some(t => x < t[0] + t[2] + 6 && x + w > t[0] - 6 && Math.abs(y - t[1]) < 48); b.hidden = !clear; if (clear) { taken.push([x, y, w]); b.style.transform = `translate(${q.x}px,${y}px) translateX(-50%)`; } }
}
let raf = 0, dirty = true;
function tick() {
  raf = 0; if (!W) return; const want = where(), near = (a, b, e) => Math.abs(a - b) < e, go = still.matches ? 1 : .14; let more = false;
  if (pos < 0 || still.matches || near(want, pos, .002)) { if (pos !== want) dirty = true; pos = want; } else { pos += (want - pos) * go; more = dirty = true; }
  if (focus) { const g = back ? 0 : 1; if (!near(fk, g, .004)) { fk += (g - fk) * (still.matches ? 1 : .09); more = dirty = true; } else if (back) { focus = null; fk = 0; back = false; dirty = true; } }
  if (home && (pan.x || pan.z)) { const f = still.matches ? 0 : .86; pan.x *= f; pan.z *= f; if (Math.hypot(pan.x, pan.z) < .004) pan.x = pan.z = 0; more = dirty = true; }
  if (dirty) { dirty = false; draw(pos); } if (more) raf = requestAnimationFrame(tick);
}
let home = false; const wake = () => { raf ||= requestAnimationFrame(tick); };
const onScroll = () => { document.querySelector('header').classList.toggle('solid', journey.getBoundingClientRect().bottom < 80); home = true; wake(); };
addEventListener('scroll', onScroll, { passive: true });
const stageRO = new ResizeObserver(() => { W = stage.clientWidth; H = stage.clientHeight; map?.size(W, H); dirty = true; wake(); }); stageRO.observe(stage);
let grab = null; // drag to pan; scrolling brings the map back to the route
journey.addEventListener('pointerdown', e => { if (e.button || !map || e.target.closest('button,a,.card')) return; grab = [e.clientX, e.clientY]; home = false; journey.classList.add('drag'); });
addEventListener('pointermove', e => { if (!grab) return; const k = 5.5 / H, dx = (e.clientX - grab[0]) * k, dy = (e.clientY - grab[1]) * k, c = Math.cos(map.yaw), s = Math.sin(map.yaw); grab = [e.clientX, e.clientY]; const cap = (v, m) => Math.max(-m, Math.min(m, v)); pan.x = cap(pan.x + s * dx + c * dy, 5); pan.z = cap(pan.z - c * dx + s * dy, 4); dirty = true; wake(); });
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => { grab = null; journey.classList.remove('drag'); });
document.querySelectorAll('#stops .card').forEach((c, i) => c.insertAdjacentHTML('beforeend', `<div class="det" role="presentation">${DET.map((d, j) => d.of === games[i].id ? `<button data-det="${j}" aria-label="Detour to ${d.n}">${d.of === games[i].id && DET.findIndex(q => q.of === d.of) === j ? 'Detour to ' : 'or '}${d.n}</button>` : '').join('')}</div>`));
const story = $('story'); let wait = 0;
document.addEventListener('click', e => { const b = e.target.closest('[data-det]'); if (!b) return; const d = DET[b.dataset.det]; focus = d; back = false; home = true; dirty = true; wake(); $('d-place').textContent = `${d.g}, ${d.n}`; $('d-title').textContent = d.t; $('d-text').textContent = d.s; clearTimeout(wait); wait = setTimeout(() => story.open || story.showModal(), map && !still.matches ? 900 : 0); });
$('d-close').onclick = () => story.close(); story.onclick = e => { if (e.target === story) story.close(); }; story.onclose = () => { back = true; wake(); };

// Videos
const DAY = { sky: ['#4fb3e6', '#cdeefa'], sun: '#fff6c9', stand: '#33527a', roof: '#f4f6f8' }, DUSK = { sky: ['#e8705a', '#ffd38a'], sun: '#fff0b8', stand: '#5c2f4d', roof: '#ffe9cf' }, NIGHT = { sky: ['#10163d', '#35407e'], sun: '#eef0ff', stand: '#0c1130', roof: '#8f9bd6' };
const VIDS = [
  { t: 'Selwyn sends one over midwicket', d: 'Melbourne, 16th over', kind: 'six', type: 'Boundaries', kit: '#e0a800', away: '#2b6fd6', ...NIGHT, cap: 'Full and on the pads. Selwyn picks it up early and it clears the rope with plenty to spare.' },
  { t: 'Middle stump, flat on its back', d: 'Bridgetown, 4th over', kind: 'bowled', type: 'Wickets', kit: '#7a1530', away: '#15181d', ...DAY, cap: 'Tamati finds the gap between bat and pad. The middle stump goes for a walk.' },
  { t: 'Kulkarni drives through the covers', d: 'Mumbai, 31st over', kind: 'four', type: 'Boundaries', kit: '#2b6fd6', away: '#b3202c', ...DUSK, cap: 'Front foot, still head, and nobody in the ring moves. Four.' },
  { t: 'One-handed behind the stumps', d: 'Cape Town, 71st over', kind: 'catch', type: 'Wickets', kit: '#f2f2ee', away: '#f7f7f2', ...DAY, cap: 'A thin edge off Tariq, and the keeper goes up to take it.' },
  { t: 'Greaves goes straight and long', d: 'Bridgetown, 6th over', kind: 'six', type: 'Boundaries', kit: '#7a1530', away: '#15181d', ...DUSK, cap: 'Greaves clears the front leg and hits it back over the bowler.' }
];
let kind = 'All';
function vids() {
  $('kinds').innerHTML = ['All', 'Boundaries', 'Wickets'].map(k => `<button data-kind="${k}" aria-pressed="${k === kind}">${k}</button>`).join('');
  const l = VIDS.filter(v => kind === 'All' || v.type === kind); $('vids').innerHTML = l.map(v => `<button data-v="${VIDS.indexOf(v)}"><span class="pic"><canvas width="800" height="450"></canvas></span><b>${v.t}</b><small>${v.d}</small></button>`).join('');
  document.querySelectorAll('#vids canvas').forEach((c, i) => drawReplay(c.getContext('2d'), 800, 450, { six: .66, bowled: .66, four: .6, catch: .7 }[l[i].kind], l[i]));
}
$('kinds').onclick = e => { const k = e.target.dataset.kind; if (k) { kind = k; vids(); $('kinds').querySelector('[aria-pressed=true]').focus(); } };
const dlg = $('screen'), sc = $('s-canvas').getContext('2d'); let vid, vt = 0, run = false, last = 0;
const frame = n => { if (!dlg.open || vid.src) return; if (run) { vt += Math.min(50, n - last) / 5200; if (vt >= 1) { vt = 1; run = false; } } last = n; drawReplay(sc, 1280, 720, vt, vid); $('s-seek').value = vt; $('s-play').textContent = run ? 'Pause' : vt >= 1 ? 'Replay' : 'Play'; if (run) requestAnimationFrame(frame); };
const go = () => { last = performance.now(); requestAnimationFrame(frame); };
$('vids').onclick = e => { const b = e.target.closest('[data-v]'); if (!b) return; vid = VIDS[b.dataset.v]; $('s-title').textContent = vid.t; $('s-cap').textContent = vid.cap; $('s-canvas').setAttribute('aria-label', 'Illustrated replay. ' + vid.cap); const real = !!vid.src; $('s-video').hidden = !real; $('s-canvas').hidden = real; document.querySelector('.ctl').hidden = real; if (real) $('s-video').src = vid.src; vt = 0; run = !still.matches; dlg.showModal(); go(); };
$('s-play').onclick = () => { if (vt >= 1) vt = 0; run = !run; go(); }; $('s-seek').oninput = e => { vt = +e.target.value; run = false; go(); };
$('s-close').onclick = () => dlg.close(); dlg.onclick = e => { if (e.target === dlg) dlg.close(); }; dlg.onclose = () => { run = false; $('s-video').pause(); };

// Fixtures start from today so the list never goes stale. h is the UTC start hour.
const FIX = [['Sri Lanka', 'Bangladesh', 'Colombo', 'T20', 1, 13.5], ['England', 'Australia', 'London', 'Test, day one', 2, 10], ['Pakistan', 'South Africa', 'Lahore', 'ODI', 3, 9], ['New Zealand', 'Ireland', 'Wellington', 'T20', 5, 6], ['Afghanistan', 'Zimbabwe', 'Sharjah', 'ODI', 6, 10.5]];
let saved = store.get('seam-saved', []);
$('tz').textContent = Intl.DateTimeFormat().resolvedOptions().timeZone.replace(/_/g, ' ');
function fixtures() {
  const n = new Date(); $('fix').innerHTML = FIX.map(([a, b, c, f, d, h]) => { const t = new Date(Date.UTC(n.getUTCFullYear(), n.getUTCMonth(), n.getUTCDate() + d, 0, h * 60)), id = a + b, on = saved.includes(id);
    return `<li><time datetime="${t.toISOString()}"><b>${t.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</b>${t.toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' })}</time><h3>${a} v ${b}</h3><p>${c}, ${f}</p><button data-id="${id}" aria-pressed="${on}" aria-label="Save ${a} v ${b}">${on ? 'Saved' : 'Save'}</button></li>`; }).join('');
}
$('fix').onclick = e => { const id = e.target.dataset.id; if (!id) return; saved = saved.includes(id) ? saved.filter(x => x !== id) : [...saved, id]; store.set('seam-saved', saved); fixtures(); $('fix').querySelector(`[data-id="${id}"]`).focus(); };

const SHOWS = [
  ['The Night Watch', 'The last hour of play, retold for anyone who fell asleep at tea.', 'Every day after stumps', '<path fill="#1c2352" d="M0 0h300v300H0z"/><circle cx="205" cy="95" r="52" fill="#fff6c9"/><path d="M0 215q150-60 300 0v85H0z" fill="#1d7041"/><path d="M128 130h9v98h-9zM147 130h9v98h-9zM166 130h9v98h-9zM126 122h51v7h-51z" fill="#f3dfb0"/>'],
  ['Wrong ’Un', 'Spin bowling, one grip at a time, with the people who bowl it.', 'Tuesdays', '<path fill="#ffb938" d="M0 0h300v300H0z"/><circle cx="150" cy="150" r="96" fill="#a3161f"/><path d="M96 71q60 79 0 158M112 63q64 87 0 174" fill="none" stroke="#fff" stroke-width="5" stroke-dasharray="9 7"/><path d="M225 75a106 106 0 0 1 20 120" fill="none" stroke="#2b1602" stroke-width="9" stroke-linecap="round"/>'],
  ['Tea Interval', 'Twenty minutes of listeners’ questions, scorecards and cake.', 'Weekends at the tea break', '<path fill="#fff" d="M0 0h300v300H0z"/><path d="M0 220h300v80H0z" fill="#26804a"/><path d="M75 110h130v55a65 60 0 0 1-130 0z" fill="#a3161f"/><path d="M205 125h18a24 24 0 0 1 0 48h-20" fill="none" stroke="#a3161f" stroke-width="13"/><ellipse cx="140" cy="236" rx="98" ry="13" fill="#10213a"/><path d="M115 90q-14-20 0-38t0-34M160 90q-14-20 0-38t0-34" fill="none" stroke="#10213a" stroke-width="6" stroke-linecap="round"/>']
];
$('showlist').innerHTML = SHOWS.map(s => `<article><svg viewBox="0 0 300 300" aria-hidden="true">${s[3]}</svg><div><h3>${s[0]}</h3><p>${s[1]}</p><small>${s[2]}</small></div></article>`).join('');

games.forEach(paintStop); paint(); vids(); fixtures(); onScroll(); document.fonts?.ready.then(() => { dirty = true; onScroll(); });
}
