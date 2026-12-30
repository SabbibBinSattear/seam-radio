// Match data, ball-by-ball simulator and radio audio. No DOM code in here.
// All fixtures and players are invented samples. Swap MATCHES for a real feed,
// and set `stream` on a match to a real audio URL to replace the synthesised sound.
const MATCHES = [
  { id: 'melbourne', city: 'Melbourne', country: 'Australia', tz: 'Australia/Melbourne', lon: 145, lat: -37.8, format: 'T20', bat: 'Australia', bowl: 'India', runs: 142, wkts: 4, balls: 98, target: 187, max: 120, stream: null,
    batters: ['Jack Harrow', 'Tom Selwyn', 'Ned Carrick', 'Will Astley', 'Ben Rourke', 'Sam Pell'], bowlers: ['Arjun Desai', 'Kabir Nair'], voices: ['Moira Kent', 'Dev Anand Rao'], lang: 'English' },
  { id: 'mumbai', city: 'Mumbai', country: 'India', tz: 'Asia/Kolkata', lon: 72.8, lat: 19, format: 'ODI', bat: 'India', bowl: 'England', runs: 211, wkts: 3, balls: 221, target: null, max: 300, stream: null,
    batters: ['Rohan Kulkarni', 'Ishaan Verma', 'Manav Joshi', 'Yash Pillai', 'Neel Bhatt'], bowlers: ['George Alder', 'Harry Finch'], voices: ['Farah Mistry', 'Giles Porter'], lang: 'Hindi and English' },
  { id: 'cape-town', city: 'Cape Town', country: 'South Africa', tz: 'Africa/Johannesburg', lon: 18.4, lat: -33.9, format: 'Test', bat: 'South Africa', bowl: 'Pakistan', runs: 268, wkts: 5, balls: 466, target: null, max: Infinity, stream: null,
    batters: ['Pieter Vos', 'Lwazi Dube', 'Dean Marais', 'Sipho Khoza', 'Ryan Botha'], bowlers: ['Hamza Tariq', 'Usman Gul'], voices: ['Thandi Mokoena', 'Imran Sethi'], lang: 'English' },
  { id: 'bridgetown', city: 'Bridgetown', country: 'Barbados', tz: 'America/Barbados', lon: -59.6, lat: 13.1, format: 'T20', bat: 'West Indies', bowl: 'New Zealand', runs: 61, wkts: 1, balls: 39, target: null, max: 120, stream: null,
    batters: ['Andre Clarke', 'Marlon Greaves', 'Kemar Boyce', 'Devon Alleyne', 'Shai Weekes'], bowlers: ['Luke Tamati', 'Finn Ashby'], voices: ['Clyde Brathwaite', 'Anna Whetu'], lang: 'English' }
];

const pick = (a, r) => a[Math.floor(r() * a.length)];
const LINES = {
  0: ['{bo} beats the outside edge of {ba}. Lovely ball.', '{ba} pushes it back to {bo}. No run.', 'Left alone outside off stump by {ba}.'],
  1: ['{ba} works it off the pads for a single.', 'Dropped into the covers and {ba} scampers one.'],
  2: ['{ba} clips it to deep square and hurries back for two.', 'Into the gap at cover. They run two.'],
  4: ['{ba} leans into the drive and it races away for four.', 'Short from {bo}, and {ba} pulls it hard to the rope. Four.'],
  6: ['{ba} goes down the ground. That is a long way back. Six.', 'Up, over midwicket and into the crowd. Six for {ba}.'],
  W: ['{bo} has {ba}! Bowled, middle stump out of the ground.', 'In the air, and taken at slip. {bo} strikes and {ba} is gone.']
};
const overs = b => Math.floor(b / 6) + '.' + b % 6;

class Match {
  constructor(m, rand = Math.random) {
    Object.assign(this, m); this.rand = rand; this.log = []; this.over = []; this.done = false;
    this.next = 2; this.pair = [{ n: m.batters[0], r: 47, b: 31 }, { n: m.batters[1], r: 18, b: 14 }];
  }
  get score() { return `${this.runs}/${this.wkts}`; }
  get oversText() { return overs(this.balls); }
  get rate() { return (this.runs / this.balls * 6).toFixed(2); }
  get status() {
    if (this.done) return this.target && this.runs >= this.target ? `${this.bat} won` : this.target ? `${this.bowl} won` : 'Innings closed';
    if (this.target) return `${this.bat} need ${this.target - this.runs} from ${this.max - this.balls}`;
    return `${this.bat} batting, run rate ${this.rate}`;
  }
  ball() {
    if (this.done) return null;
    if (this.balls % 6 === 0) this.over = [];
    const x = this.rand(), slow = this.format === 'Test';
    const o = slow ? (x < .66 ? 0 : x < .85 ? 1 : x < .91 ? 2 : x < .975 ? 4 : x < .985 ? 6 : 'W')
                   : (x < .32 ? 0 : x < .66 ? 1 : x < .76 ? 2 : x < .89 ? 4 : x < .95 ? 6 : 'W');
    const s = this.pair[0], bo = this.bowlers[Math.floor(this.balls / 6) % this.bowlers.length];
    this.balls++; s.b++;
    if (o === 'W') this.wkts++; else { this.runs += o; s.r += o; }
    const e = { over: overs(this.balls), o, text: pick(LINES[o], this.rand).replace('{ba}', s.n).replace('{bo}', bo), score: this.score };
    this.over.push(o); this.log.unshift(e); this.log.length = Math.min(this.log.length, 40);
    if (o === 'W') this.next < this.batters.length ? this.pair[0] = { n: this.batters[this.next++], r: 0, b: 0 } : this.done = true;
    if (o === 1) this.pair.reverse();
    if (this.balls % 6 === 0) this.pair.reverse();
    if (this.wkts >= 10 || this.balls >= this.max || (this.target && this.runs >= this.target)) this.done = true;
    return e;
  }
}

// Crowd murmur, bat crack and cheers from Web Audio; words from the browser's own voice.
class RadioAudio {
  constructor() { this.on = false; this.vol = .7; this.voice = true; this.el = null; }
  start(match) {
    this.stop(); this.on = true;
    if (match.stream) { this.el = new Audio(match.stream); this.el.volume = this.vol; return this.el.play(); }
    const c = this.c ||= new (window.AudioContext || window.webkitAudioContext)();
    if (!this.master) {
      this.master = c.createGain(); this.analyser = c.createAnalyser(); this.analyser.fftSize = 128;
      this.master.connect(this.analyser).connect(c.destination);
      const b = this.noise = c.createBuffer(1, c.sampleRate * 4, c.sampleRate), d = b.getChannelData(0); let l = 0;
      for (let i = 0; i < d.length; i++) { l = (l + .02 * (Math.random() * 2 - 1)) / 1.02; d[i] = l * 3; }
      const s = c.createBufferSource(), f = c.createBiquadFilter(); this.crowd = c.createGain();
      s.buffer = b; s.loop = true; f.type = 'bandpass'; f.frequency.value = 620; f.Q.value = .5; this.crowd.gain.value = .5;
      s.connect(f).connect(this.crowd).connect(this.master); s.start();
    }
    this.master.gain.setTargetAtTime(this.vol, c.currentTime, .1);
    return c.resume();
  }
  stop() {
    this.on = false; this.el?.pause(); this.el = null; window.speechSynthesis?.cancel();
    this.c && this.c.suspend();
  }
  setVolume(v) { this.vol = v; if (this.el) this.el.volume = v; if (this.master) this.master.gain.setTargetAtTime(v, this.c.currentTime, .05); }
  call(e) {
    if (!this.on || this.el) return;
    const t = this.c.currentTime, big = e.o === 4 || e.o === 6 || e.o === 'W';
    const s = this.c.createBufferSource(), f = this.c.createBiquadFilter(), g = this.c.createGain();
    s.buffer = this.noise; f.type = 'highpass'; f.frequency.value = 1400;
    g.gain.setValueAtTime(5, t); g.gain.exponentialRampToValueAtTime(.001, t + .07);
    s.connect(f).connect(g).connect(this.master); s.start(t, Math.random() * 3, .1);
    if (big) { this.crowd.gain.setTargetAtTime(2.2, t + .25, .2); this.crowd.gain.setTargetAtTime(.5, t + 2, 1.1); }
    if (this.voice && window.speechSynthesis) {
      speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(e.text);
      u.rate = big ? 1.15 : 1; u.pitch = big ? 1.15 : .95; u.volume = this.vol; speechSynthesis.speak(u);
    }
  }
}
