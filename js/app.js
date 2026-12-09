(function () {
  'use strict';

  const F = window.Forest;
  const TAU = Math.PI * 2;

  // ---------- settings ----------

  const LEAF_COLORS = [
    ['#2d6a4f', 'Dark green'], ['#40916c', 'Green'], ['#52b788', 'Mint green'], ['#a7c957', 'Lime'],
    ['#ffd166', 'Yellow'], ['#f4a261', 'Orange'], ['#e76f51', 'Red'], ['#ffafcc', 'Pink'],
    ['#cdb4db', 'Lavender'], ['#8ecae6', 'Blue'], ['#f1f5f9', 'Snowy'],
  ];

  const ANIMAL_COLORS = [
    ['natural', 'Natural'], ['#ff70a6', 'Pink'], ['#ff595e', 'Red'], ['#ff924c', 'Orange'],
    ['#ffca3a', 'Yellow'], ['#8ac926', 'Green'], ['#2ec4b6', 'Teal'], ['#4d96ff', 'Blue'],
    ['#b388eb', 'Purple'], ['#ffffff', 'White'], ['#5c5f66', 'Gray'], ['#3a2a20', 'Dark brown'],
  ];

  const TREE_SIZES = [
    { id: 'small', label: 'Small', value: 0.3, bush: 0.1, stump: 0.09 },
    { id: 'medium', label: 'Medium', value: 0.42, bush: 0.14, stump: 0.12 },
    { id: 'large', label: 'Large', value: 0.55, bush: 0.18, stump: 0.16 },
  ];

  const MUSH_COLORS = [
    ['natural', 'Natural'], ['#e63946', 'Red'], ['#ff924c', 'Orange'], ['#ffca3a', 'Yellow'],
    ['#ff70a6', 'Pink'], ['#b388eb', 'Purple'], ['#4d96ff', 'Blue'], ['#5fd8c8', 'Teal'],
    ['#ffffff', 'White'], ['#9c6b4e', 'Brown'],
  ];

  const MUSH_SIZES = [
    { id: 'small', label: 'Small', value: 0.022 },
    { id: 'medium', label: 'Medium', value: 0.03 },
    { id: 'large', label: 'Large', value: 0.04 },
  ];

  const MUSH_WHERE = [
    { id: 'ground', label: 'Ground' },
    { id: 'tree', label: 'Trees' },
    { id: 'stump', label: 'Stumps' },
  ];

  // Bushes and stumps are low: animals hide behind them and pop up over the top.
  // edge: where they hide things, cover: how wide, clip: what pokes out above, top: their top.
  const LOW = {
    bush: { edge: 0.62, cover: 0.72, clip: 0.45, top: 1 },
    stump: { edge: 0.4, cover: 0.48, clip: 0.84, top: 0.97 },
  };
  const isLow = (t) => !!LOW[t.shape];

  const ANIMAL_SIZES = [
    { id: 'small', label: 'Small', value: 0.8 },
    { id: 'medium', label: 'Medium', value: 1 },
    { id: 'large', label: 'Large', value: 1.25 },
  ];

  const SPEEDS = [
    { id: 'slow', value: 0.55, icon: '🐢', label: 'Slow' },
    { id: 'medium', value: 1, icon: '🦊', label: 'Medium' },
    { id: 'fast', value: 1.5, icon: '🐇', label: 'Fast' },
  ];

  const TIMES = [
    { id: 'cycle', icon: '🔄', label: 'Day and night' },
    { id: 'day', icon: '☀️', label: 'Day' },
    { id: 'sunset', icon: '🌅', label: 'Sunset' },
    { id: 'night', icon: '🌙', label: 'Night' },
  ];

  const SEASONS = [
    { id: 'cycle', icon: '🔄', label: 'All the seasons' },
    { id: 'spring', icon: '🌷', label: 'Spring' },
    { id: 'summer', icon: '🌻', label: 'Summer' },
    { id: 'fall', icon: '🍂', label: 'Fall' },
    { id: 'winter', icon: '❄️', label: 'Winter' },
  ];
  // Where the year stops for each season (0 spring, 1 summer, 2 fall, 3 winter).
  // Spring and summer in the middle of the season, fall early (while the leaves are still on), winter in the middle.
  const FIXED_SEASON = { spring: 0.5, summer: 1.5, fall: 2.12, winter: 3.5 };
  const FALL_COLORS = ['#e76f51', '#f4a261', '#ffb703', '#d62828', '#e9c46a', '#f77f00'];

  const MAX_TREES = 12;
  const MAX_ANIMALS = 16;
  const MAX_MUSHROOMS = 24;
  const STORE_KEY = 'forest.v1';

  const STARTER_TREES = [
    { shape: 'pine', color: '#2d6a4f', size: 'large', x: 0.1, z: 0.2 },
    { shape: 'round', color: '#52b788', size: 'medium', x: 0.32, z: 0.6 },
    { shape: 'bush', color: '#40916c', size: 'medium', x: 0.47, z: 0.9 },
    { shape: 'birch', color: '#a7c957', size: 'large', x: 0.62, z: 0.3 },
    { shape: 'blossom', color: '#ffafcc', size: 'small', x: 0.8, z: 0.7 },
    { shape: 'pine', color: '#40916c', size: 'medium', x: 0.94, z: 0.1 },
  ];
  // A big bear and a little cub.
  const BEAR_FAMILY = [
    { kind: 'bear', color: 'natural', size: 'large' },
    { kind: 'bear', color: 'natural', size: 'small' },
  ];

  const STARTER_ANIMALS = [
    { kind: 'fox', color: 'natural', size: 'medium' },
    { kind: 'bunny', color: 'natural', size: 'medium' },
    { kind: 'squirrel', color: 'natural', size: 'medium' },
    { kind: 'deer', color: 'natural', size: 'medium' },
    { kind: 'hedgehog', color: 'natural', size: 'medium' },
    { kind: 'bird', color: 'natural', size: 'medium' },
    { kind: 'owl', color: 'natural', size: 'medium' },
    { kind: 'raccoon', color: 'natural', size: 'medium' },
    { kind: 'bat', color: 'natural', size: 'medium' },
    ...BEAR_FAMILY,
  ];

  // One whole day and night takes this many seconds at medium speed.
  const DAY_LENGTH = 240;
  // Where the clock stops for the fixed times of day (0 = sunrise).
  const FIXED_TIME = { day: 0.25, sunset: 0.505, night: 0.76 };

  // The sky through the day. t: 0 sunrise, 0.5 sunset, 0.75 midnight.
  const DAY = { top: '#7ec8ee', mid: '#a6dcf4', bot: '#cdeefa', tint: [0, 0, 0, 0], dark: 0, cloud: [255, 255, 255, 0.85] };
  const NIGHT = { top: '#0e1636', mid: '#1b2a5e', bot: '#36497f', tint: [15, 25, 75, 0.45], dark: 1, cloud: [150, 160, 210, 0.22] };
  const DAWN = { top: '#6f78c4', mid: '#e9a7b5', bot: '#ffd6a8', tint: [255, 160, 120, 0.12], dark: 0.35, cloud: [255, 214, 214, 0.8] };
  const SUNSET = { top: '#7a77c9', mid: '#f6a38f', bot: '#ffd9a0', tint: [255, 120, 70, 0.14], dark: 0.25, cloud: [255, 200, 190, 0.8] };
  const SKY_KEYS = [
    [0, DAWN], [0.07, DAY], [0.43, DAY], [0.5, SUNSET], [0.58, NIGHT], [0.93, NIGHT], [1, DAWN],
  ];

  const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- helpers ----------

  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (list) => list[Math.floor(Math.random() * list.length)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const $ = (id) => document.getElementById(id);
  const ease = (k) => k * k * (3 - 2 * k);
  let nextId = 1;

  function load() {
    try {
      return JSON.parse(localStorage.getItem(STORE_KEY)) || null;
    } catch (e) {
      return null;
    }
  }

  let saveTimer = 0;
  const savedTrees = () => trees.filter((t) => !t.leaving);
  function save() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      try {
        localStorage.setItem(
          STORE_KEY,
          JSON.stringify({
            mode: state.mode,
            tree: state.tree,
            animal: state.animal,
            speed: state.speed,
            timeMode: state.timeMode,
            season: state.season,
            yr: state.yr,
            moon: state.moon,
            tod: state.tod,
            panelOpen: state.panelOpen,
            panelSize: state.panelSize,
            sound: state.sound,
            bears: 1,
            mush: 1,
            mushroom: state.mushroom,
            trees: savedTrees().map((t) => ({
              shape: t.shape, color: t.color, size: t.size, x: t.x, z: t.z, seed: t.seed,
            })),
            mushrooms: mushrooms
              .filter((m) => !m.leaving && (m.host == null || savedTrees().some((t) => t.id === m.host)))
              .map((m) => ({
                kind: m.kind, color: m.color, size: m.size, where: m.where,
                host: m.host == null ? null : savedTrees().findIndex((t) => t.id === m.host),
                gx: m.gx, gy: m.gy, u: m.u, side: m.side, dx: m.dx, dy: m.dy, top: m.top,
              })),
            animals: animals.filter((a) => !a.leaving && !a.visitor).map((a) => ({ kind: a.kind, color: a.color, size: a.size })),
          })
        );
      } catch (e) {
        /* storage full or blocked: not important */
      }
    }, 300);
  }

  // ---------- state ----------

  const saved = load() || {};
  const state = {
    mode: ['animals', 'mushrooms'].includes(saved.mode) ? saved.mode : 'trees',
    tree: Object.assign({ shape: 'round', color: '#40916c', size: 'medium' }, saved.tree),
    animal: Object.assign({ kind: 'fox', color: 'natural', size: 'medium' }, saved.animal),
    mushroom: Object.assign({ kind: 'toadstool', color: 'natural', size: 'medium', where: 'ground' }, saved.mushroom),
    speed: saved.speed || (reduceMotion ? 'slow' : 'medium'),
    timeMode: TIMES.some((t) => t.id === saved.timeMode) ? saved.timeMode : 'cycle',
    season: SEASONS.some((t) => t.id === saved.season) ? saved.season : 'cycle',
    moon: Number.isInteger(saved.moon) ? saved.moon : 4, // which night of the moon's month (4 = full)
    yr: typeof saved.yr === 'number' ? ((saved.yr % 4) + 4) % 4 : 1.5,
    tod: typeof saved.tod === 'number' ? saved.tod % 1 : 0.2,
    panelOpen: typeof saved.panelOpen === 'boolean' ? saved.panelOpen : true,
    panelSize: Object.assign({ bottom: null, side: null }, saved.panelSize),
    sound: saved.sound === true, // off unless turned on
  };
  if (!F.ANIMALS[state.animal.kind]) state.animal.kind = 'fox';
  if (!F.TREE_SHAPES.some((s) => s.id === state.tree.shape)) state.tree.shape = 'round';

  // ---------- gentle sounds (off by default) ----------

  const Sound = (() => {
    let ac = null;
    let lastAmbient = -10;
    function audio() {
      if (!state.sound || document.visibilityState !== 'visible') return null;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!ac) ac = new AC();
      if (ac.state === 'suspended') ac.resume();
      return ac;
    }
    function tone(freq, start, dur, vol, opts) {
      const a = audio();
      if (!a) return;
      opts = opts || {};
      const t0 = a.currentTime + start;
      const o = a.createOscillator();
      const g = a.createGain();
      o.type = opts.type || 'sine';
      o.frequency.setValueAtTime(freq, t0);
      if (opts.to) o.frequency.exponentialRampToValueAtTime(opts.to, t0 + dur * 0.8);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(vol, t0 + (opts.attack || 0.015));
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g);
      g.connect(a.destination);
      o.start(t0);
      o.stop(t0 + dur + 0.05);
    }
    let noiseBuf = null;
    function hush(dur, vol, freq, start) {
      // Soft filtered noise, like leaves.
      const a = audio();
      if (!a) return;
      if (!noiseBuf) {
        noiseBuf = a.createBuffer(1, a.sampleRate, a.sampleRate);
        const d = noiseBuf.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
      const src = a.createBufferSource();
      src.buffer = noiseBuf;
      const f = a.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.value = freq;
      f.Q.value = 0.8;
      const g = a.createGain();
      const t0 = a.currentTime + (start || 0);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(vol, t0 + dur * 0.3);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(f);
      f.connect(g);
      g.connect(a.destination);
      src.start(t0);
      src.stop(t0 + dur + 0.05);
    }
    // Each animal always says hello with its own notes.
    const NOTES = { fox: 523, bunny: 659, deer: 440, squirrel: 784, hedgehog: 587, raccoon: 494, bear: 392, bird: 880, owl: 330 };
    const api = {
      hello(kind) {
        if (kind === 'bird') return api.chirp(true);
        if (kind === 'owl') return api.hoot(true);
        const f = NOTES[kind] || 523;
        tone(f, 0, 0.2, 0.06);
        tone(f * 1.25, 0.12, 0.28, 0.05);
      },
      // Up close (through the binoculars) each animal has its own little voice.
      voice(kind) {
        const V = {
          fox() {
            tone(760, 0, 0.14, 0.05, { type: 'triangle', to: 1050 });
            tone(800, 0.2, 0.16, 0.045, { type: 'triangle', to: 1100 });
          },
          bunny() {
            for (let i = 0; i < 3; i++) hush(0.07, 0.04, 5200, i * 0.11);
            tone(1400, 0.38, 0.1, 0.025, { to: 1700 });
          },
          deer() {
            tone(640, 0, 0.42, 0.045, { type: 'triangle', to: 540, attack: 0.05 });
            tone(660, 0.05, 0.3, 0.015, { to: 600 });
          },
          squirrel() {
            for (let i = 0; i < 6; i++) tone(1900 + (i % 2) * 350, i * 0.065, 0.05, 0.025);
          },
          hedgehog() {
            for (let i = 0; i < 4; i++) hush(0.09, 0.05, 900 + i * 120, i * 0.12);
          },
          raccoon() {
            for (let i = 0; i < 7; i++) tone(i % 2 ? 1050 : 900, i * 0.05, 0.05, 0.03, { type: 'triangle' });
          },
          bear() {
            tone(150, 0, 0.6, 0.07, { type: 'triangle', to: 120, attack: 0.08 });
            tone(225, 0.05, 0.5, 0.03, { type: 'triangle', to: 180, attack: 0.08 });
          },
          bird() {
            [2350, 2650, 2350, 3000].forEach((f, i) => tone(f, i * 0.12, 0.09, 0.025, { to: f * 1.25 }));
          },
          owl() {
            api.hoot(true);
          },
          bat() {
            for (let i = 0; i < 3; i++) tone(3100, i * 0.09, 0.05, 0.016, { to: 3700 });
          },
        };
        (V[kind] || V.fox)();
      },
      chirp(force) {
        if (!force && !ambientOk()) return;
        const n = 2 + Math.floor(Math.random() * 2);
        const base = 2300 + Math.random() * 500;
        for (let i = 0; i < n; i++) tone(base, i * 0.11, 0.08, 0.022, { to: base * 1.35 });
      },
      hoot(force) {
        if (!force && !ambientOk()) return;
        tone(392, 0, 0.32, 0.045, { to: 350, attack: 0.06 });
        tone(392, 0.45, 0.42, 0.04, { to: 340, attack: 0.06 });
      },
      rustle() {
        hush(0.5, 0.05, 1800);
        hush(0.35, 0.025, 3500);
      },
      mushroom(kind) {
        if (kind === 'grow') {
          tone(392, 0, 0.5, 0.04, { to: 784, attack: 0.2 });
          tone(1175, 0.42, 0.25, 0.025);
          return;
        }
        if (kind === 'glowing') {
          [1319, 1760, 2093].forEach((f, i) => tone(f, i * 0.07, 0.5, 0.025));
          return;
        }
        // Boing!
        const f = kind === 'tall' ? 420 : kind === 'shelf' ? 260 : kind === 'button' ? 380 : 320;
        tone(f, 0, 0.32, 0.06, { to: f * 2, attack: 0.01 });
        tone(f * 2, 0.12, 0.25, 0.03, { to: f * 1.2 });
      },
      snowman() {
        tone(523, 0, 0.18, 0.05, { type: 'triangle' });
        tone(659, 0.13, 0.18, 0.05, { type: 'triangle' });
        tone(784, 0.26, 0.32, 0.045, { type: 'triangle' });
      },
      moon() {
        tone(659, 0, 0.6, 0.035);
        tone(988, 0.15, 0.7, 0.03);
      },
      wish() {
        [1047, 1319, 1568, 2093, 2637].forEach((f, i) => tone(f, i * 0.12, 1.2, 0.03));
      },
      look() {
        tone(523, 0, 0.25, 0.04);
        tone(784, 0.1, 0.35, 0.04);
      },
      unlook() {
        tone(784, 0, 0.25, 0.035);
        tone(523, 0.1, 0.35, 0.035);
      },
      shootingStar() {
        tone(2637, 0, 0.5, 0.018, { to: 1319 });
        tone(3136, 0.08, 0.45, 0.01, { to: 1568 });
      },
      flutter() {
        tone(1568, 0, 0.16, 0.025);
        tone(2093, 0.07, 0.2, 0.02);
      },
      plant() {
        tone(392, 0, 0.18, 0.05);
        tone(523, 0.1, 0.18, 0.05);
        tone(659, 0.2, 0.3, 0.05);
      },
      bye() {
        tone(523, 0, 0.18, 0.045);
        tone(392, 0.12, 0.3, 0.04);
      },
      tick() {
        tone(660, 0, 0.1, 0.035);
      },
      chime() {
        tone(784, 0, 0.4, 0.05);
        tone(988, 0.13, 0.4, 0.05);
        tone(1175, 0.26, 0.6, 0.05);
      },
    };
    // Background sounds (birds, owls) stay rare, so the forest is calm.
    function ambientOk() {
      if (clock - lastAmbient < 2.5) return false;
      lastAmbient = clock;
      return true;
    }
    return api;
  })();

  let trees = [];
  let animals = [];
  const particles = [];
  let fireflies = [];
  let clouds = [];
  let stars = [];

  const canvas = $('scene');
  const mainCtx = canvas.getContext('2d');
  let ctx = mainCtx; // what the drawing code draws on right now
  const worldLayer = document.createElement('canvas');
  const worldCtx = worldLayer.getContext('2d');
  const landLayer = document.createElement('canvas');
  let W = 0;
  let H = 0;
  let DPR = 1;
  let groundY = 0;
  let clock = 0;

  const speedValue = () => (SPEEDS.find((s) => s.id === state.speed) || SPEEDS[1]).value;
  const sizeOf = (list, id) => list.find((z) => z.id === id) || list[1];

  // ---------- time of day ----------

  function hexRgb(hex) {
    const n = parseInt(hex.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  const mixNum = (a, b, k) => a + (b - a) * k;
  const mixHex = (a, b, k) => {
    const x = hexRgb(a);
    const y = hexRgb(b);
    return `rgb(${x.map((v, i) => Math.round(mixNum(v, y[i], k))).join(',')})`;
  };
  const mixArr = (a, b, k) => a.map((v, i) => mixNum(v, b[i], k));

  /** What the sky looks like at time t (0..1). */
  function skyAt(t) {
    let i = 0;
    while (i < SKY_KEYS.length - 2 && t > SKY_KEYS[i + 1][0]) i++;
    const [t0, a] = SKY_KEYS[i];
    const [t1, b] = SKY_KEYS[i + 1];
    const k = clamp((t - t0) / (t1 - t0), 0, 1);
    const e = k * k * (3 - 2 * k);
    return {
      top: mixHex(a.top, b.top, e),
      mid: mixHex(a.mid, b.mid, e),
      bot: mixHex(a.bot, b.bot, e),
      tint: mixArr(a.tint, b.tint, e),
      cloud: mixArr(a.cloud, b.cloud, e),
      dark: mixNum(a.dark, b.dark, e),
    };
  }

  let sky = skyAt(state.tod);

  // Shooting stars, now and then on a dark night.
  const shooting = [];
  let nextShootingStar = 8;
  function updateShootingStars(dt) {
    for (const s of shooting) s.age += dt;
    while (shooting.length && shooting[0].age > shooting[0].life) shooting.shift();
    if (sky.dark < 0.8) {
      nextShootingStar = Math.max(nextShootingStar, rand(4, 10));
      return;
    }
    nextShootingStar -= dt;
    if (nextShootingStar > 0) return;
    nextShootingStar = rand(12, 35);
    const dir = Math.random() < 0.5 ? -1 : 1;
    shooting.push({
      x: rand(0.15, 0.85) * W,
      y: rand(0.05, 0.3) * groundY,
      vx: dir * rand(0.26, 0.4) * Math.max(W, H),
      vy: rand(0.09, 0.16) * Math.max(W, H),
      age: 0,
      life: rand(1.9, 2.5),
    });
    Sound.shootingStar();
  }

  /** The shooting star under a tap (screen position), if any. */
  function hitShootingStar(px, py) {
    for (const s of shooting) {
      const hx = s.x + s.vx * s.age;
      const hy = s.y + s.vy * s.age;
      const tx = hx - s.vx * 0.5;
      const ty = hy - s.vy * 0.5;
      const dx = hx - tx;
      const dy = hy - ty;
      const k = clamp(((px - tx) * dx + (py - ty) * dy) / (dx * dx + dy * dy || 1), 0, 1);
      if (Math.hypot(px - (tx + dx * k), py - (ty + dy * k)) < 44) return s;
    }
    return null;
  }

  const skySparkles = [];
  function makeWish(s) {
    const hx = s.x + s.vx * s.age;
    const hy = s.y + s.vy * s.age;
    shooting.splice(shooting.indexOf(s), 1);
    for (let i = 0; i < 22; i++) {
      const a = Math.random() * TAU;
      const sp = rand(20, 90);
      skySparkles.push({ x: hx, y: hy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, age: 0, life: rand(1.8, 3), r: rand(2, 4.5) });
    }
    note('✨ Make a wish! ✨', 3600);
    setTimeout(() => note('⭐ I hope it comes true! ⭐', 3000), 3800);
    Sound.wish();
  }

  function drawSkySparkles(dt) {
    for (const p of skySparkles) {
      p.age += dt;
      p.vx *= 0.97;
      p.vy = p.vy * 0.97 + 8 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      const k = p.age / p.life;
      ctx.globalAlpha = Math.max(0, 1 - k) * (0.7 + Math.sin(p.age * 12) * 0.3);
      ctx.fillStyle = '#fff6c8';
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const r = i % 2 ? p.r * 0.35 : p.r;
        const a = (i / 8) * TAU;
        ctx.lineTo(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    while (skySparkles.length && skySparkles[0].age > skySparkles[0].life) skySparkles.shift();
  }

  function drawShootingStars() {
    for (const s of shooting) {
      const k = s.age / s.life;
      const fade = Math.sin(Math.min(1, k) * Math.PI);
      const hx = s.x + s.vx * s.age;
      const hy = s.y + s.vy * s.age;
      const tail = 0.5;
      const tx = hx - s.vx * tail;
      const ty = hy - s.vy * tail;
      const g = ctx.createLinearGradient(hx, hy, tx, ty);
      g.addColorStop(0, `rgba(255,255,240,${(0.95 * fade).toFixed(3)})`);
      g.addColorStop(1, 'rgba(255,255,240,0)');
      ctx.strokeStyle = g;
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(hx, hy);
      ctx.lineTo(tx, ty);
      ctx.stroke();
      ctx.globalAlpha = fade;
      ctx.fillStyle = '#fffbe6';
      ctx.beginPath();
      ctx.arc(hx, hy, 2.4, 0, TAU);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }
  const isNight = () => sky.dark > 0.6;

  /** Is this animal asleep right now? */
  function asleep(a) {
    const act = (F.ANIMALS[a.kind] || {}).active;
    if (act === 'day') return isNight();
    if (act === 'night' && (F.ANIMALS[a.kind] || {}).flies) return !isNight();
    return false;
  }
  /** Night animals on the ground are a bit sleepy in the day. */
  const lazy = (a) => (F.ANIMALS[a.kind] || {}).active === 'night' && !isNight();

  function advanceClock(dt) {
    if (state.timeMode === 'cycle') {
      const before = state.tod;
      state.tod = (state.tod + (dt * speedValue()) / DAY_LENGTH) % 1;
      if (state.tod < before) state.moon++; // a new day: tonight's moon is a little different
      return;
    }
    // Glide forward to the chosen time, so the sun keeps going the same way.
    let d = FIXED_TIME[state.timeMode] - state.tod;
    if (d < 0) d += 1;
    if (d > 0.995) d = 0;
    if (d > 0) state.tod = (state.tod + Math.min(d, dt * 0.07)) % 1;
  }

  // ---------- seasons ----------

  // How much of each season it is right now: [spring, summer, fall, winter], adding up to 1.
  let SW = [0, 1, 0, 0];

  function advanceSeason(dt) {
    if (state.season === 'cycle') {
      // A season for each day and night.
      state.yr = (state.yr + (dt * speedValue()) / DAY_LENGTH) % 4;
    } else {
      let d = FIXED_SEASON[state.season] - state.yr;
      if (d > 2) d -= 4;
      if (d < -2) d += 4;
      const step = Math.sign(d) * Math.min(Math.abs(d), dt * 0.5);
      state.yr = (((state.yr + step) % 4) + 4) % 4;
    }
    // Each season stays a while and then changes gently into the next.
    const y = state.yr;
    const yi = Math.floor(y);
    const e = yi + ease(clamp((y - yi - 0.7) / 0.3, 0, 1));
    const i = Math.floor(e) % 4;
    const f = e - Math.floor(e);
    SW = [0, 0, 0, 0];
    SW[i] += 1 - f;
    SW[(i + 1) % 4] += f;
    // Leaves: they come out in early spring, stay all summer, fall off through
    // the autumn, and the trees are bare all winter.
    const yf = y - yi;
    if (yi % 4 === 0) LEAVES = ease(clamp((yf - 0.05) / 0.4, 0, 1));
    else if (yi % 4 === 1) LEAVES = 1;
    else if (yi % 4 === 2) LEAVES = 1 - ease(clamp((yf - 0.15) / 0.75, 0, 1));
    else LEAVES = 0;
  }
  let LEAVES = 1;

  function mixColors(list, weights) {
    let r = 0;
    let g = 0;
    let b = 0;
    list.forEach((c, i) => {
      const w = weights[i];
      if (!w) return;
      const [cr, cg, cb] = hexRgb(c);
      r += cr * w;
      g += cg * w;
      b += cb * w;
    });
    return `rgb(${Math.round(r)},${Math.round(g)},${Math.round(b)})`;
  }
  function hexRgb(hex) {
    const m = /^rgb\((\d+),(\d+),(\d+)\)$/.exec(hex);
    if (m) return [+m[1], +m[2], +m[3]];
    const n = parseInt(hex.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  const lighten = (hex, k) => mixColors([hex, '#ffffff'], [1 - k, k]);
  const darken = (hex, k) => mixColors([hex, '#000000'], [1 - k, k]);

  /** A tree dressed for the season: leaf color, snow and spring flowers. */
  function seasonTree(t) {
    const c = t.color;
    let color = c;
    if (t.shape === 'pine') {
      color = mixColors([lighten(c, 0.08), c, c, darken(c, 0.15)], SW);
    } else if (t.shape !== 'stump') {
      const fall = FALL_COLORS[(t.seed >>> 3) % FALL_COLORS.length];
      color = mixColors([lighten(c, 0.22), c, mixColors([c, fall], [0.15, 0.85]), mixColors([c, '#e3edf2'], [0.3, 0.7])], SW);
    }
    const leaves = t.shape === 'pine' || t.shape === 'stump' ? 1 : LEAVES;
    return Object.assign({}, t, { color, snow: SW[3], bloom: SW[0], leaves });
  }

  // ---------- trees ----------

  function makeTree(look) {
    return {
      id: nextId++,
      shape: look.shape,
      color: look.color,
      size: look.size,
      x: look.x != null ? look.x : 0.5,
      z: look.z != null ? look.z : Math.random(),
      seed: look.seed || ((Math.random() * 1e9) | 0),
      phase: Math.random() * TAU,
      rustle: 0,
      grow: 1,
      leaving: false,
    };
  }

  const treeH = (t) => {
    const s = sizeOf(TREE_SIZES, t.size);
    return H * (s[t.shape] || s.value);
  };
  const treeX = (t) => t.x * W;
  const treeBase = (t) => groundY + t.z * H * 0.05;
  const treeSway = (t) => Math.sin(clock * 0.7 + t.phase) * 0.012 + t.rustle * Math.sin(clock * 20) * 0.06;
  const liveTrees = () => trees.filter((t) => !t.leaving);
  const treeById = (id) => trees.find((t) => t.id === id && !t.leaving) || null;

  /** Somewhere with room for a new tree. */
  function freeSpot() {
    const live = liveTrees();
    let best = 0.5;
    let bestD = -1;
    for (let i = 0; i < 40; i++) {
      const x = rand(0.06, 0.94);
      let d = Infinity;
      for (const t of live) d = Math.min(d, Math.abs(t.x - x));
      if (d > bestD) {
        bestD = d;
        best = x;
      }
    }
    return best;
  }

  function addTree() {
    if (liveTrees().length >= MAX_TREES) return;
    const t = makeTree(Object.assign({}, state.tree, { x: freeSpot() }));
    t.grow = 0;
    trees.push(t);
    sortTrees();
    afterCountChange();
    Sound.plant();
  }

  function removeTree(t) {
    if (!t || t.leaving) return;
    t.leaving = true;
    afterCountChange();
    Sound.bye();
  }

  function sortTrees() {
    trees.sort((a, b) => a.z - b.z);
  }

  // ---------- mushrooms ----------

  let mushrooms = [];
  const mushSize = (m) => H * sizeOf(MUSH_SIZES, m.size).value;
  const liveMushrooms = () => mushrooms.filter((m) => !m.leaving);
  const groundMY = (m) => groundY + (0.012 + m.gy * 0.07) * H;

  function makeMushroom(look) {
    return {
      id: nextId++,
      kind: look.kind,
      color: look.color || 'natural',
      size: look.size || 'medium',
      where: look.where || 'ground',
      host: null,
      gx: 0.5, gy: 0.5, u: 0.1, side: 1, dx: 0, dy: 0, top: false,
      grow: 1,
      boing: 0,
      leaving: false,
    };
  }

  function hostsFor(where) {
    return liveTrees().filter((t) => (where === 'stump' ? t.shape === 'stump' : !isLow(t)));
  }

  /** Find somewhere for a mushroom to grow. False if there is nowhere (no trees or stumps). */
  function placeMushroom(m) {
    let where = m.where;
    if (m.kind === 'shelf' && where === 'ground') where = hostsFor('tree').length ? 'tree' : 'stump';
    if (where === 'ground') {
      // A spot in the grass, not too close to the other mushrooms.
      let best = null;
      let bestD = -1;
      for (let i = 0; i < 30; i++) {
        const gx = rand(0.03, 0.97);
        const gy = Math.random();
        let d = Infinity;
        for (const o of mushrooms) if (o.host == null && !o.leaving) d = Math.min(d, Math.hypot(o.gx - gx, (o.gy - gy) * 0.08));
        if (d > bestD) {
          bestD = d;
          best = [gx, gy];
        }
      }
      m.host = null;
      [m.gx, m.gy] = best;
      return true;
    }
    const hosts = hostsFor(where);
    if (!hosts.length) return false;
    const count = (t) => mushrooms.filter((o) => o.host === t.id && !o.leaving).length;
    const fewest = Math.min(...hosts.map(count));
    const t = pick(hosts.filter((h) => count(h) === fewest));
    m.host = t.id;
    m.side = Math.random() < 0.5 ? -1 : 1;
    m.top = false;
    if (m.kind === 'shelf') {
      m.u = where === 'stump' ? rand(0.25, 0.6) : rand(0.03, Math.max(0.06, F.TRUNK_CLEAR[t.shape] * 0.75));
    } else if (where === 'stump') {
      m.top = true;
      m.dx = rand(-0.28, 0.28);
      m.dy = rand(-0.04, 0.06);
    } else {
      m.dx = rand(0.1, 0.9);
    }
    return true;
  }

  /** Where a mushroom on a tree sits, in pixels from the tree's base. */
  function hostedLocal(m, t, h, size) {
    if (m.kind === 'shelf') return { x: m.side * (F.coverHalf(t.shape, m.u) * h - size * 0.1), y: -m.u * h };
    if (m.top) return { x: m.dx * h, y: (F.STUMP_TOP.y + m.dy) * h };
    return { x: m.side * (F.TRUNK_HALF[t.shape] * h + size * (0.7 + m.dx)), y: size * 0.1 };
  }

  const growEase = (k) => (k >= 1 ? 1 : 1 + 2.2 * Math.pow(k - 1, 3) + 1.2 * Math.pow(k - 1, 2)); // a little overshoot

  /** Draw a mushroom where it grows. glow > 0 draws the glowing ones lit up (at night). */
  function paintMushroom(m, glow) {
    const size = mushSize(m) * growEase(m.grow);
    if (size < 0.5) return;
    const opts = { side: m.side, squash: Math.sin(m.boing * Math.PI * 4) * m.boing, glow };
    if (m.host == null) {
      F.drawMushroom(ctx, m, m.gx * W, groundMY(m), size, opts);
      return;
    }
    const t = trees.find((tr) => tr.id === m.host);
    if (!t) return;
    const h = treeH(t) * t.grow;
    if (h < 1) return;
    const s = size * t.grow;
    const p = hostedLocal(m, t, h, s);
    ctx.save();
    ctx.translate(treeX(t), treeBase(t));
    ctx.rotate(treeSway(t));
    F.drawMushroom(ctx, m, p.x, p.y, s, opts);
    ctx.restore();
  }

  /** Middle of a mushroom on the screen (world pixels), for tapping. */
  function mushroomCenter(m) {
    const size = mushSize(m);
    if (m.host == null) return { x: m.gx * W, y: groundMY(m) - size * 0.8, r: size };
    const t = treeById(m.host);
    if (!t) return null;
    const h = treeH(t);
    const p = hostedLocal(m, t, h, size);
    const x = treeX(t) + p.x + (m.kind === 'shelf' ? m.side * size * 0.6 : 0);
    return { x, y: treeBase(t) + p.y - size * (m.kind === 'shelf' ? 0.4 : m.kind === 'tall' ? 1.6 : 0.8), r: size };
  }

  function hitMushroom(px, py) {
    let best = null;
    let bestD = Infinity;
    for (const m of mushrooms) {
      if (m.leaving || m.grow < 0.5) continue;
      const c = mushroomCenter(m);
      if (!c) continue;
      const d = Math.hypot(px - c.x, py - c.y);
      if (d < c.r * 1.5 + 8 && d < bestD) {
        bestD = d;
        best = m;
      }
    }
    return best;
  }

  function boing(m) {
    m.boing = 1;
    const c = mushroomCenter(m);
    if (c) spores(c.x, c.y - c.r * 0.3, m.kind === 'glowing');
    Sound.mushroom(m.kind);
  }

  function spores(x, y, glowy) {
    for (let i = 0; i < 9; i++) {
      particles.push({
        type: 'spore',
        x: x + rand(-6, 6),
        y,
        vx: rand(-18, 18),
        vy: -rand(14, 34),
        ph: Math.random() * TAU,
        r: rand(1.4, 2.8),
        color: glowy ? '#c4fff4' : pick(['#fff8e0', '#ffe9a8', '#ffffff']),
        life: rand(1.4, 2.2),
        max: 2.2,
      });
    }
  }

  function addMushroom() {
    if (liveMushrooms().length >= MAX_MUSHROOMS) return;
    const m = makeMushroom(state.mushroom);
    if (!placeMushroom(m)) {
      note(m.where === 'stump' ? 'Plant a stump first! 🪵' : 'Plant a tree first! 🌳');
      return;
    }
    m.grow = 0;
    mushrooms.push(m);
    afterCountChange();
    Sound.mushroom('grow');
  }

  function removeMushroom(m) {
    if (!m || m.leaving) return;
    m.leaving = true;
    afterCountChange();
    Sound.bye();
  }

  function updateMushrooms(dt) {
    for (const m of mushrooms) {
      if (m.leaving) m.grow = Math.max(0, m.grow - dt * 2.5);
      else if (m.grow < 1) m.grow = Math.min(1, m.grow + dt * 0.9);
      m.boing = Math.max(0, m.boing - dt * 1.4);
    }
    mushrooms = mushrooms.filter(
      (m) => !(m.leaving && m.grow <= 0) && (m.host == null || trees.some((t) => t.id === m.host))
    );
  }

  /** A first handful of mushrooms (and a stump to grow some on). */
  function giftMushrooms() {
    if (!trees.some((t) => t.shape === 'stump' && !t.leaving) && liveTrees().length < MAX_TREES) {
      trees.push(makeTree({ shape: 'stump', color: '#52b788', size: 'medium', x: freeSpot(), z: 0.95 }));
      sortTrees();
    }
    const gifts = [
      ['toadstool', 'ground', 'medium'], ['tall', 'ground', 'small'], ['shelf', 'tree', 'medium'],
      ['button', 'stump', 'small'], ['toadstool', 'stump', 'small'], ['glowing', 'ground', 'medium'],
      ['toadstool', 'tree', 'small'],
    ];
    for (const [kind, where, size] of gifts) {
      if (mushrooms.length >= MAX_MUSHROOMS) break;
      const m = makeMushroom({ kind, where, size, color: 'natural' });
      if (placeMushroom(m)) mushrooms.push(m);
    }
  }

  // ---------- snowmen (in winter) ----------

  let snowmen = [];
  const snowmanBase = (sm) => groundY + (0.015 + sm.gy * 0.06) * H;
  const snowmanSize = () => H * 0.13;

  function placeSnowmen() {
    const n = W > 700 ? 3 : 2;
    for (let i = 0; i < n; i++) {
      let best = null;
      let bestD = -1;
      for (let tries = 0; tries < 40; tries++) {
        const gx = rand(0.06, 0.94);
        let d = Infinity;
        for (const t of liveTrees()) d = Math.min(d, Math.abs(t.x - gx) - (isLow(t) ? 0.03 : 0));
        for (const o of snowmen) d = Math.min(d, Math.abs(o.gx - gx) * 0.8);
        for (const m of mushrooms) if (m.host == null) d = Math.min(d, Math.abs(m.gx - gx) * 2);
        if (d > bestD) {
          bestD = d;
          best = gx;
        }
      }
      snowmen.push({
        gx: best, gy: rand(0.3, 0.95), seed: (Math.random() * 1e6) | 0, facing: Math.random() < 0.5 ? -1 : 1,
        build: 0, melt: 0, wiggle: 0, hop: 0, t: 0,
      });
    }
  }

  function updateSnowmen(dt) {
    const k = SW[3];
    if (k <= 0.001) {
      snowmen = [];
      return;
    }
    if (!snowmen.length) placeSnowmen();
    // Built as the snow comes; they melt when spring arrives.
    const melting = state.yr >= 3.5 || state.yr < 1;
    for (const sm of snowmen) {
      sm.build = melting ? 1 : k;
      sm.melt = melting ? 1 - k : 0;
      sm.wiggle = Math.max(0, sm.wiggle - dt * 1.1);
      sm.hop = Math.max(0, sm.hop - dt * 2.2);
      sm.t += dt;
    }
  }

  function drawSnowmanAt(sm) {
    F.drawSnowman(ctx, sm.gx * W, snowmanBase(sm), snowmanSize(), sm);
  }

  function hitSnowman(px, py) {
    const size = snowmanSize();
    for (const sm of snowmen) {
      if (sm.build < 0.6 || sm.melt > 0.5) continue;
      const x = sm.gx * W;
      const base = snowmanBase(sm);
      if (Math.abs(px - x) < size * 0.3 && py < base + 6 && py > base - size * 1.02) return sm;
    }
    return null;
  }

  function tapSnowman(sm) {
    sm.wiggle = 1;
    sm.hop = 1;
    const x = sm.gx * W;
    const y = snowmanBase(sm) - snowmanSize() * 0.95;
    for (let i = 0; i < 10; i++) {
      particles.push({
        type: 'spore', x: x + rand(-8, 8), y, vx: rand(-25, 25), vy: -rand(10, 35),
        ph: Math.random() * TAU, r: rand(1.5, 3), color: '#ffffff', life: rand(1, 1.6), max: 1.6,
      });
    }
    Sound.snowman();
  }

  // ---------- animals ----------

  const kindOf = (a) => F.ANIMALS[a.kind] || F.ANIMALS.fox;
  const animalScale = (a) => H * 0.1 * kindOf(a).scale * sizeOf(ANIMAL_SIZES, a.size).value;

  function makeAnimal(look) {
    const a = {
      id: nextId++,
      kind: look.kind,
      color: look.color || 'natural',
      size: look.size || 'medium',
      t: Math.random() * 10,
      blinkT: rand(1, 4),
      hop: 0,
      leaving: false,
      facing: 1,
      ph: 0,
      x: 0,
      y: 0,
    };
    return a;
  }

  /** A new animal comes in from the side of the screen. */
  function bringIn(a) {
    const dir = Math.random() < 0.5 ? 1 : -1;
    const sc = animalScale(a);
    if (kindOf(a).flies) {
      a.x = dir > 0 ? -sc : W + sc;
      a.y = rand(H * 0.1, H * 0.4);
      flyNext(a);
    } else {
      a.x = dir > 0 ? -sc * 1.2 : W + sc * 1.2;
      a.st = 'run';
      a.dir = dir;
      a.from = null;
      a.target = groundTarget(a, true);
      if (a.target.type === 'away') a.target = { type: 'spot', x: rand(0.2, 0.8) * W };
      a.dir = Math.sign(targetX(a.target) - a.x) || dir;
    }
  }

  function addAnimal() {
    if (animals.filter((a) => !a.leaving && !a.visitor).length >= MAX_ANIMALS) return;
    const a = makeAnimal(state.animal);
    bringIn(a);
    animals.push(a);
    afterCountChange();
    Sound.hello(a.kind);
  }

  function removeAnimal(a) {
    const i = animals.indexOf(a);
    if (i >= 0 && !a.leaving && !a.visitor) {
      a.leaving = true;
      if (kindOf(a).flies) flyAway(a);
      else if (a.st === 'out') animals.splice(i, 1);
      else startRun(a, { type: 'away' });
      Sound.bye();
    }
    afterCountChange();
  }

  // ----- ground animals -----

  /** Can this animal hide behind that tree? (Bushes are only for small ones.) */
  function fits(a, t) {
    if (!isLow(t)) return true;
    return kindOf(a).top * animalScale(a) < treeH(t) * LOW[t.shape].top * 1.05;
  }

  function groundTarget(a, entering) {
    const options = liveTrees().filter((t) => t.id !== a.tree && t.grow >= 1 && fits(a, t));
    if (asleep(a)) {
      // Bedtime: off to a tree to sleep behind, or home out of sight.
      return options.length ? { type: 'tree', id: pick(options).id } : { type: 'away' };
    }
    const r = Math.random();
    if (options.length && r < 0.62) return { type: 'tree', id: pick(options).id };
    if (r < 0.88 || entering) return { type: 'spot', x: rand(0.08, 0.92) * W };
    return { type: 'away' };
  }

  function targetX(tg) {
    if (tg.type === 'tree') {
      const t = treeById(tg.id);
      return t ? treeX(t) : W / 2;
    }
    if (tg.type === 'spot') return tg.x;
    return W / 2;
  }

  /** Where the trunk (or bush) hides things, on side s. */
  function clipEdge(t, s) {
    const h = treeH(t);
    if (isLow(t)) return treeX(t) - s * LOW[t.shape].edge * h;
    return treeX(t) + s * F.TRUNK_HALF[t.shape] * h;
  }

  /** Position for peeking out of side s of tree t, p = 0 (hidden) .. 1 (out). */
  function peekPos(a, t, s, p) {
    const k = kindOf(a);
    const sc = animalScale(a);
    const h = treeH(t);
    if (isLow(t)) {
      const L = LOW[t.shape];
      const base = treeBase(t);
      const clipY = base - h * L.clip;
      const y0 = clipY + k.top * sc + 2;
      const lift = t.shape === 'stump' ? k.head[2] * sc * 0.8 : 0; // chin over the edge
      const y1 = Math.min(base, base - h * L.top - lift - k.head[1] * sc);
      return { x: treeX(t) + a.bushOff * h, y: y0 + (y1 - y0) * ease(p) };
    }
    const up = clamp((-k.head[1] * sc) / h, 0, 1);
    const cover = F.coverHalf(t.shape, up) * h;
    const headLen = (k.front - (k.head[0] - k.head[2])) * sc;
    const nose = treeX(t) + s * (cover + ease(p) * headLen);
    return { x: nose - s * k.front * sc, y: groundY - 1 };
  }

  function startPeek(a, t) {
    a.st = 'peek';
    a.tree = t.id;
    a.side = Math.random() < 0.5 ? -1 : 1;
    if (isLow(t)) {
      a.bushOff = rand(-0.3, 0.3) * (t.shape === 'stump' ? 0.8 : 1);
      a.facing = Math.random() < 0.5 ? -1 : 1;
    } else {
      a.facing = a.side;
    }
    a.p = 0;
    a.pdir = 1;
    a.timer = rand(1.5, 4);
  }

  function startRun(a, target) {
    const t = a.tree != null ? treeById(a.tree) : null;
    const tx = target.type === 'away' ? null : targetX(target);
    let dir;
    if (target.type === 'away') dir = a.x < W / 2 ? -1 : 1;
    else dir = Math.sign(tx - (t ? treeX(t) : a.x)) || 1;
    if (target.type === 'away' && t) dir = Math.random() < 0.5 ? -1 : 1;
    if (t && (a.st === 'hide' || a.st === 'peek')) {
      // Slip out from behind the tree on the side we are heading to.
      if (isLow(t)) {
        a.x = treeX(t);
      } else {
        a.x = peekPos(a, t, dir, 0).x;
      }
      a.from = t.id;
      a.fromSide = dir;
    } else {
      a.from = null;
    }
    a.y = groundY - 1;
    a.st = 'run';
    a.dir = dir;
    a.facing = dir;
    a.target = target;
    a.tree = null;
  }

  function updateGround(a, dt, sp) {
    const k = kindOf(a);
    const sc = animalScale(a);
    switch (a.st) {
      case 'hide': {
        const t = treeById(a.tree);
        if (!t) {
          a.st = 'sit';
          a.timer = 0;
          break;
        }
        a.x = treeX(t);
        if (asleep(a) && !a.leaving) {
          // Sleeping behind the tree.
          a.zT = (a.zT || rand(1, 3)) - dt;
          if (a.zT <= 0) {
            a.zT = rand(2.5, 4.5);
            const h = treeH(t);
            sleepyZ(treeX(t) + rand(-0.05, 0.05) * h, treeBase(t) - h * (isLow(t) ? LOW[t.shape].top * 0.95 : 0.3));
          }
          break;
        }
        a.timer -= dt * sp * (lazy(a) ? 0.4 : 1);
        if (a.timer <= 0) {
          if (a.leaving) startRun(a, { type: 'away' });
          else if (Math.random() < 0.6) startPeek(a, t);
          else startRun(a, groundTarget(a));
        }
        break;
      }
      case 'peek': {
        const t = treeById(a.tree);
        if (!t) {
          a.st = 'sit';
          a.timer = 0.3;
          break;
        }
        if (asleep(a) && !(a.woken > 0) && a.watchTree == null) a.pdir = -1;
        if (a.watchTree != null && a.pdir < 0 && a.p > 0.2) a.pdir = 1;
        if (a.pdir > 0) {
          a.p = Math.min(1, a.p + dt * 1.8 * sp);
          if (a.p >= 1 && a.watchTree != null) {
            if (asleep(a)) {
              a.zT = (a.zT || 1) - dt;
              if (a.zT <= 0) {
                a.zT = rand(2, 3.5);
                const sc = animalScale(a);
                sleepyZ(a.x + a.facing * kindOf(a).head[0] * sc, a.y - kindOf(a).top * sc);
              }
            }
          } else if (a.p >= 1) {
            a.timer -= dt * sp;
            if (a.timer <= 0 || a.leaving) a.pdir = -1;
          }
        } else {
          a.p = Math.max(0, a.p - dt * 1.6 * sp);
          if (a.p <= 0) {
            a.st = 'hide';
            a.timer = rand(1.2, 4.5);
          }
        }
        const pos = peekPos(a, t, a.side, a.p);
        a.x = pos.x;
        a.y = pos.y;
        break;
      }
      case 'run': {
        const v = sc * (k.hops ? 1.7 : 2.1) * sp;
        a.x += a.dir * v * dt;
        a.y = groundY - 1;
        a.ph += dt * (k.hops ? 9 : 13) * sp;
        a.facing = a.dir;
        const backX = a.x + a.dir * k.back * sc;
        // Clear of the tree it came from?
        if (a.from != null) {
          const ft = treeById(a.from);
          if (!ft || (backX - clipEdge(ft, a.dir)) * a.dir > 0) a.from = null;
        }
        const tg = a.target;
        if (tg.type === 'tree') {
          const t = treeById(tg.id);
          if (!t) {
            a.target = { type: 'spot', x: clamp(a.x + a.dir * W * 0.2, W * 0.05, W * 0.95) };
            break;
          }
          // Turn around if the tree was moved behind us.
          if ((treeX(t) - a.x) * a.dir < -treeH(t) * 0.7 && a.from == null) {
            a.dir = -a.dir;
            break;
          }
          const done =
            isLow(t)
              ? (a.x - treeX(t)) * a.dir >= 0
              : (backX - clipEdge(t, -a.dir)) * a.dir > 0;
          if (done) {
            a.st = 'hide';
            a.tree = t.id;
            a.timer = rand(0.8, 3);
          }
        } else if (tg.type === 'spot') {
          if (asleep(a)) {
            a.target = groundTarget(a);
            if (a.target.type !== 'away') a.dir = Math.sign(targetX(a.target) - a.x) || a.dir;
            break;
          }
          if ((a.x - tg.x) * a.dir >= 0) {
            a.st = 'sit';
            a.timer = rand(1.8, 4);
            if (Math.random() < 0.5) a.facing = -a.facing;
          }
        } else if (tg.type === 'away') {
          const off = a.dir > 0 ? backX > W + 4 : backX < -4;
          if (off) {
            a.st = 'out';
            a.timer = rand(2, 6);
          }
        }
        break;
      }
      case 'sit':
        a.y = groundY - 1;
        if (a.watchTree != null) {
          const t = treeById(a.watchTree);
          if (t) a.facing = Math.sign(treeX(t) - a.x) || 1;
          break;
        }
        a.timer -= dt * sp * (asleep(a) ? 10 : 1);
        if (a.timer <= 0) {
          a.tree = null;
          startRun(a, a.leaving ? { type: 'away' } : groundTarget(a));
        }
        break;
      case 'out':
        if (asleep(a) && !a.leaving) break; // asleep at home
        a.timer -= dt * sp;
        if (a.timer <= 0) bringIn(a);
        break;
    }
  }

  // ----- birds -----

  function perchKey(t, i) {
    return t.id + ':' + i;
  }

  function freePerches(a) {
    const taken = new Set();
    for (const b of animals) {
      if (b !== a && b.perch) taken.add(b.perch);
    }
    const list = [];
    for (const t of liveTrees()) {
      if (t.grow < 1) continue;
      F.PERCHES[t.shape].forEach((_, i) => {
        if (!taken.has(perchKey(t, i))) list.push({ tree: t.id, i });
      });
    }
    // Bats like to hang under a branch, not sit on a treetop.
    if (a.kind === 'bat') {
      const branches = list.filter((c) => c.i > 0 && treeById(c.tree).shape !== 'stump');
      if (branches.length) return branches;
    }
    return list;
  }

  function perchPoint(t, i) {
    const [px, py] = F.PERCHES[t.shape][i];
    const h = treeH(t) * t.grow;
    const a = treeSway(t);
    const x = px * h;
    const y = py * h;
    return {
      x: treeX(t) + x * Math.cos(a) - y * Math.sin(a),
      y: treeBase(t) + x * Math.sin(a) + y * Math.cos(a),
    };
  }

  function flyTo(a, tx, ty, then) {
    a.st = 'fly';
    a.fx = a.x;
    a.fy = a.y;
    a.tx = tx;
    a.ty = ty;
    a.ft = 0;
    const dist = Math.hypot(tx - a.x, ty - a.y);
    a.fdur = clamp(dist / (H * (a.kind === 'owl' ? 0.35 : 0.5)), 0.8, 5);
    a.then = then;
    a.facing = tx >= a.x ? 1 : -1;
  }

  function flyNext(a) {
    a.perch = null;
    const free = freePerches(a);
    if (a.visitor && asleep(a)) {
      flyAway(a);
      return;
    }
    if (asleep(a)) {
      // Time to sleep: find a branch, or go home.
      if (free.length && !a.leaving) perchOn(a, pick(free));
      else flyAway(a);
      return;
    }
    if (a.kind === 'bat' && !a.leaving && Math.random() < 0.7) {
      // Bats flit about in the night sky.
      flyTo(a, rand(0.05, 0.95) * W, rand(0.1, 0.55) * H, { type: 'sky' });
      a.fdur *= 0.6;
      return;
    }
    if (a.leaving || !free.length || Math.random() < 0.12) {
      if (a.leaving || Math.random() < 0.5) {
        flyAway(a);
        return;
      }
      // Swoop over to somewhere in the sky, then decide again.
      flyTo(a, rand(0.1, 0.9) * W, rand(0.12, 0.45) * H, { type: 'sky' });
      return;
    }
    perchOn(a, pick(free));
  }

  function perchOn(a, choice) {
    const t = treeById(choice.tree);
    a.perch = perchKey(t, choice.i);
    const p = perchPoint(t, choice.i);
    flyTo(a, p.x, p.y, { type: 'perch', tree: t.id, i: choice.i });
  }

  function flyAway(a) {
    a.perch = null;
    const dir = Math.random() < 0.5 ? -1 : 1;
    flyTo(a, dir > 0 ? W + H * 0.15 : -H * 0.15, rand(0.05, 0.3) * H, { type: 'away' });
  }

  function updateBird(a, dt, sp) {
    const owl = a.kind === 'owl';
    if (a.st === 'perch') {
      const t = treeById(a.tree);
      if (!t) {
        flyNext(a);
        return;
      }
      const p = perchPoint(t, a.perchI);
      a.x = p.x;
      a.y = p.y;
      if (asleep(a) && !a.leaving) {
        if (a.visitor) flyAway(a);
        a.zT = (a.zT || rand(1, 3)) - dt;
        if (a.zT <= 0) {
          a.zT = rand(2.5, 4.5);
          const sc = animalScale(a);
          sleepyZ(a.x + sc * 0.2, a.y + (a.kind === 'bat' ? sc * 0.3 : -sc * 0.8));
        }
        return;
      }
      if (a.watchTree != null) return; // stays put while we watch
      a.timer -= dt * sp;
      a.turnT -= dt * sp;
      if (a.turnT <= 0) {
        a.facing = -a.facing;
        a.turnT = rand(2, 6);
        if (!owl && a.kind !== 'bat') a.hop = Math.max(a.hop, 0.6);
        if (a.kind === 'bird' && Math.random() < 0.35) Sound.chirp();
        if (owl && Math.random() < 0.25) Sound.hoot();
      }
      if (a.timer <= 0 || a.leaving) flyNext(a);
    } else if (a.st === 'fly') {
      const th = a.then;
      // Keep up with a tree that sways or was moved.
      if (th.type === 'perch') {
        const t = treeById(th.tree);
        if (!t) {
          a.x = a.x || 0;
          flyNext(a);
          return;
        }
        const p = perchPoint(t, th.i);
        a.tx = p.x;
        a.ty = p.y;
      }
      a.ft = Math.min(1, a.ft + (dt * sp) / a.fdur);
      const k = ease(a.ft);
      const lift = Math.min(H * 0.25, Math.hypot(a.tx - a.fx, a.ty - a.fy) * 0.3);
      const cx = (a.fx + a.tx) / 2;
      const cy = Math.min(a.fy, a.ty) - lift;
      const u = 1 - k;
      a.x = u * u * a.fx + 2 * u * k * cx + k * k * a.tx;
      a.y = u * u * a.fy + 2 * u * k * cy + k * k * a.ty;
      a.flap = (a.flap || 0) + dt * (owl ? 9 : a.kind === 'bat' ? 24 : 20);
      if (a.ft >= 1) {
        if (th.type === 'perch') {
          a.st = 'perch';
          a.tree = th.tree;
          a.perchI = th.i;
          if (!asleep(a)) {
            if (owl) Sound.hoot();
            else if (a.kind === 'bird') Sound.chirp();
          }
          a.timer = owl ? rand(8, 18) : a.kind === 'bat' ? rand(2, 5) : rand(4, 10);
          a.turnT = rand(1.5, 5);
        } else if (th.type === 'sky') {
          flyNext(a);
        } else {
          a.st = 'out';
          a.timer = rand(3, 8);
        }
      }
    } else if (a.st === 'out') {
      if (a.visitor && asleep(a)) {
        a.gone = true;
        return;
      }
      if (asleep(a) && !a.leaving) return; // asleep at home
      a.timer -= dt * sp;
      if (a.timer <= 0) bringIn(a);
    }
    if (a.st === 'fly' && a.kind === 'bat') a.y += Math.sin(a.flap * 0.35) * H * 0.08 * dt;
  }

  // A couple of bats visit every night, even if none were added.
  let visitorsCame = false;
  function nightVisitors() {
    if (!isNight()) {
      visitorsCame = false;
      return;
    }
    if (visitorsCame) return;
    visitorsCame = true;
    if (animals.some((a) => a.kind === 'bat' && !a.leaving)) return;
    for (let i = 0; i < 2; i++) {
      const a = makeAnimal({ kind: 'bat', color: 'natural', size: i ? 'small' : 'medium' });
      a.visitor = true;
      a.st = 'out';
      a.timer = rand(1, 6);
      animals.push(a);
    }
  }

  function updateAnimal(a, dt) {
    const sp = speedValue();
    a.t += dt;
    a.blinkT -= dt;
    if (a.blinkT < -0.14) a.blinkT = rand(2, 5);
    a.hop = Math.max(0, a.hop - dt * 1.8);
    if (a.woken > 0) a.woken -= dt;
    updateActs(a, dt);
    if (kindOf(a).flies) updateBird(a, dt, sp);
    else updateGround(a, dt, sp);
  }

  // ---------- a little message on the scene ----------

  let noteTimer = 0;
  function note(text, ms) {
    const el = $('note');
    el.textContent = text;
    el.classList.add('show');
    clearTimeout(noteTimer);
    noteTimer = setTimeout(() => el.classList.remove('show'), ms || 2500);
  }

  // ---------- binoculars ----------

  // mode: 'off', 'pick' (waiting for a tree to be tapped), 'on' or 'closing'.
  const look = { mode: 'off', tree: null, e: 0, z: 1, tx: 0, ty: 0 };
  const maskLayer = document.createElement('canvas');

  function viewParams() {
    const e = ease(clamp(look.e, 0, 1));
    return {
      z: 1 + (look.z - 1) * e,
      cx: W / 2 + (look.tx - W / 2) * e,
      cy: H / 2 + (look.ty - H / 2) * e,
    };
  }
  function setView(c) {
    const { z, cx, cy } = viewParams();
    c.setTransform(DPR * z, 0, 0, DPR * z, DPR * (W / 2 - cx * z), DPR * (H / 2 - cy * z));
  }
  function toWorld(px, py) {
    const { z, cx, cy } = viewParams();
    return { x: (px - W / 2) / z + cx, y: (py - H / 2) / z + cy };
  }

  function lensGeom() {
    const r = Math.min(W * 0.36, H * 0.46);
    const ry = r * clamp((H * 0.46) / r, 1, 1.5); // a little taller on tall phones
    const dx = Math.min(r * 0.62, W / 2 - r * 0.92);
    return { r, ry, dx };
  }
  function inLens(px, py) {
    const { r, ry, dx } = lensGeom();
    const d = (x) => Math.hypot((px - x) / r, (py - H / 2) / ry);
    return d(W / 2 - dx) < 1 || d(W / 2 + dx) < 1;
  }

  function buildMask() {
    maskLayer.width = Math.round(W * DPR);
    maskLayer.height = Math.round(H * DPR);
    const g = maskLayer.getContext('2d');
    g.setTransform(DPR, 0, 0, DPR, 0, 0);
    g.fillStyle = 'rgba(18,20,28,0.94)';
    g.fillRect(0, 0, W, H);
    const { r, ry, dx } = lensGeom();
    g.globalCompositeOperation = 'destination-out';
    for (const x of [W / 2 - dx, W / 2 + dx]) {
      g.save();
      g.translate(x, H / 2);
      g.scale(1, ry / r);
      const gr = g.createRadialGradient(0, 0, r * 0.88, 0, 0, r);
      gr.addColorStop(0, 'rgba(0,0,0,1)');
      gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr;
      g.beginPath();
      g.arc(0, 0, r, 0, TAU);
      g.fill();
      g.restore();
    }
    g.globalCompositeOperation = 'source-over';
  }

  function setLookButton() {
    const b = $('binos');
    const on = look.mode === 'on' || look.mode === 'pick';
    b.classList.toggle('on', on);
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
    b.querySelector('.x').hidden = !on;
    b.querySelector('svg').style.display = on ? 'none' : '';
  }

  function startPick() {
    if (!liveTrees().length) {
      note('Plant a tree first! 🌳');
      return;
    }
    look.mode = 'pick';
    note('Tap a tree to look closer 🔍', 3000);
    setLookButton();
  }

  /** Where an animal sits next to the tree while we look (slot 0, 1, 2...). */
  function slotX(a, t) {
    const k = kindOf(a);
    const sc = animalScale(a);
    const h = treeH(t);
    // First seat is on the side toward the middle of the view.
    const inward = look.tx >= treeX(t) ? 1 : -1;
    const side = a.slot % 2 ? -inward : inward;
    const row = Math.floor(a.slot / 2);
    const cover = (isLow(t) ? LOW[t.shape].cover : Math.max(F.coverHalf(t.shape, 0.05), 0.08)) * h;
    const x = treeX(t) + side * (cover + sc * (0.15 + k.front + row * 1.3));
    const half = (W / (2 * look.z)) * 0.8;
    return clamp(x, Math.max(look.tx - half, W * 0.04), Math.min(look.tx + half, W * 0.96));
  }

  /** Point the binoculars at a tree, keeping the view inside the forest. */
  function aimAt(t) {
    const h = treeH(t);
    const z = clamp((lensGeom().ry * 1.75) / h, 1.5, 3.4);
    look.z = z;
    look.tx = treeX(t);
    look.ty = treeBase(t) - h * (isLow(t) ? 0.45 : 0.42);
    clampLook();
  }

  /** Keep the binocular view inside the forest. */
  function clampLook() {
    const hw = W / (2 * look.z);
    const hh = H / (2 * look.z);
    look.tx = clamp(look.tx, hw, W - hw);
    look.ty = clamp(look.ty, hh, H - hh);
  }

  function lookAt(t) {
    look.mode = 'on';
    look.tree = t.id;
    aimAt(t);
    clearTimeout(noteTimer);
    $('note').classList.remove('show');
    setLookButton();
    Sound.look();

    // Who lives here? They come out to say hello and stay while we watch.
    const visitors = [];
    for (const a of animals) {
      if (a.leaving) continue;
      if (kindOf(a).flies) {
        if (a.st === 'perch' && a.tree === t.id) {
          a.watchTree = t.id;
          a.actT = rand(0.5, 1.5);
        }
        continue;
      }
      if ((a.st === 'hide' || a.st === 'peek') && a.tree === t.id) visitors.push(a);
    }
    if (!visitors.length) {
      // Nobody home: the nearest animal that is awake comes over.
      let best = null;
      let bestD = Infinity;
      for (const a of animals) {
        if (kindOf(a).flies || a.leaving || a.st === 'out' || asleep(a) || !fits(a, t)) continue;
        const d = Math.abs(a.x - treeX(t));
        if (d < bestD) {
          bestD = d;
          best = a;
        }
      }
      if (best) visitors.push(best);
    }
    visitors.slice(0, 4).forEach((a, i) => {
      a.watchTree = t.id;
      a.slot = i;
      a.act = null;
      a.actT = rand(1, 2);
      if (asleep(a)) {
        // Too sleepy to come out: a sleepy peek instead.
        if (a.st === 'hide') startPeek(a, t);
        return;
      }
      if (a.st === 'hide' || a.st === 'peek') a.tree = t.id;
      startRun(a, { type: 'spot', x: slotX(a, t) });
    });
  }

  function stopLook() {
    if (look.mode === 'on') Sound.unlook();
    look.mode = look.e > 0 ? 'closing' : 'off';
    for (const a of animals) {
      if (a.watchTree == null) continue;
      a.watchTree = null;
      a.act = null;
      if (a.st === 'sit') a.timer = rand(0.8, 2.5);
      if (a.st === 'perch') a.timer = rand(1, 4);
      if (a.st === 'peek') a.timer = rand(0.3, 1.2);
    }
    setLookButton();
  }

  function updateLook(dt) {
    const want = look.mode === 'on' ? 1 : 0;
    if (look.e < want) look.e = Math.min(1, look.e + dt * 1.6);
    else if (look.e > want) look.e = Math.max(0, look.e - dt * 1.8);
    if (look.mode === 'closing' && look.e <= 0) {
      look.mode = 'off';
      look.tree = null;
    }
    if (look.mode === 'on' && !treeById(look.tree)) stopLook();
  }

  const ACTS = {
    ground: [['lick', 1.3], ['scratch', 1.5], ['yawn', 1.5], ['wag', 1.6], ['hop', 0.7], ['look', 2.2], ['lick', 1.3]],
    sleepy: [['yawn', 1.6]],
    bird: [['preen', 1.4], ['hop', 0.7], ['flutter', 0.8], ['look', 2]],
    owl: [['look', 2.4], ['yawn', 1.6], ['blink', 0.6]],
    bat: [['yawn', 1.6], ['flutter', 0.9], ['lick', 1.3]],
    bear: [['stand', 2.6], ['lick', 1.3], ['scratch', 1.5], ['yawn', 1.6], ['look', 2.2], ['stand', 2.6]],
  };

  /** While we watch, animals do little things now and then. */
  function updateActs(a, dt) {
    const k = kindOf(a);
    const ready =
      a.watchTree != null &&
      (a.st === 'sit' || (a.st === 'perch' && !asleep(a)) || (a.st === 'peek' && a.p >= 1));
    if (!ready) {
      a.act = null;
      return;
    }
    if (a.act) {
      if (a.t - a.act.t0 > a.act.dur) {
        a.act = null;
        a.actT = rand(1, 2.6);
      }
      return;
    }
    a.actT -= dt;
    if (a.actT > 0) return;
    const list = asleep(a) ? ACTS.sleepy : k.flies ? ACTS[a.kind] || ACTS.bird : ACTS[a.kind] || ACTS.ground;
    const [type, dur] = pick(list);
    a.act = { type, t0: a.t, dur };
    if (type === 'hop') a.hop = 1;
  }

  // ---------- particles ----------

  function leavesFrom(t) {
    const h = treeH(t);
    const n = Math.round((t.shape === 'stump' ? 0 : t.shape === 'bush' ? 4 : 7) * (t.shape === 'pine' ? 1 : LEAVES));
    const sc = seasonTree(t).color;
    const color = t.shape === 'blossom' && SW[2] < 0.5 ? F.shade(t.color, 0.5) : sc;
    for (let i = 0; i < n; i++) {
      particles.push({
        type: 'leaf',
        x: treeX(t) + rand(-0.3, 0.3) * h,
        y: treeBase(t) - rand(0.45, 0.9) * h,
        vy: rand(H * 0.05, H * 0.09),
        ph: Math.random() * TAU,
        rot: Math.random() * TAU,
        r: H * rand(0.008, 0.013),
        color: Math.random() < 0.3 ? F.shade(color, 0.25) : color,
        life: 6,
      });
    }
  }

  function sleepyZ(x, y) {
    if (particles.filter((p) => p.type === 'z').length > 14) return;
    particles.push({ type: 'z', x, y, vy: H * 0.03, ph: Math.random() * TAU, r: H * 0.034, life: 2.6 });
  }

  function hearts(x, y) {
    for (let i = 0; i < 3; i++) {
      particles.push({
        type: 'heart',
        x: x + rand(-10, 10),
        y: y - i * 6,
        vy: rand(28, 45),
        ph: Math.random() * TAU,
        r: H * rand(0.014, 0.02),
        life: 1.6 + i * 0.2,
        max: 1.6 + i * 0.2,
      });
    }
  }

  const BUTTERFLY_COLORS = ['#ff70a6', '#ffca3a', '#8ecae6', '#b388eb', '#ff924c', '#ffffff'];
  function butterfly(x, y) {
    if (particles.filter((p) => p.type === 'fly').length > 12) return;
    const dir = Math.random() < 0.5 ? -1 : 1;
    particles.push({
      type: 'fly',
      x,
      y,
      vx: dir * rand(30, 55),
      vy: -rand(18, 35),
      ph: Math.random() * TAU,
      r: H * 0.016,
      color: pick(BUTTERFLY_COLORS),
      life: 9,
    });
  }

  function updateParticles(dt) {
    for (const p of particles) {
      p.life -= dt;
      p.ph += dt * (p.type === 'fly' ? 18 : 2.5);
      if (p.type === 'leaf') {
        if (p.y < groundY + H * 0.03) {
          p.y += p.vy * dt;
          p.x += Math.sin(p.ph) * H * 0.04 * dt;
          p.rot += dt * 1.5;
        }
      } else if (p.type === 'z') {
        p.y -= p.vy * dt;
        p.x += Math.sin(p.ph) * 6 * dt;
      } else if (p.type === 'heart') {
        p.y -= p.vy * dt;
        p.x += Math.sin(p.ph * 2) * 10 * dt;
      } else if (p.type === 'spore') {
        p.vx *= 0.97;
        p.vy *= 0.97;
        p.x += (p.vx + Math.sin(p.ph * 2) * 6) * dt;
        p.y += p.vy * dt;
      } else if (p.type === 'fly') {
        p.x += p.vx * dt;
        p.y += p.vy * dt + Math.sin(p.ph * 0.25) * 30 * dt;
        if (p.x < -40 || p.x > W + 40 || p.y < -40) p.life = 0;
      }
    }
    for (let i = particles.length - 1; i >= 0; i--) if (particles[i].life <= 0) particles.splice(i, 1);
    if (particles.length > 160) particles.splice(0, particles.length - 160);

    for (const f of fireflies) {
      f.ph += dt;
      f.x += Math.sin(f.ph * f.sx) * 14 * dt;
      f.y += Math.cos(f.ph * f.sy) * 10 * dt;
    }
    for (const c of clouds) {
      c.x += c.v * dt * speedValue();
      if (c.x - c.w > W) c.x = -c.w * 1.2;
    }
  }

  function drawZs() {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const p of particles) {
      if (p.type !== 'z') continue;
      const age = 2.6 - p.life;
      ctx.globalAlpha = Math.min(1, p.life / 0.8, age * 3) * 0.85;
      ctx.font = `bold ${Math.round(p.r * (0.7 + age * 0.25))}px system-ui, sans-serif`;
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = 'rgba(40,50,90,0.5)';
      ctx.lineWidth = 2;
      ctx.strokeText('z', p.x, p.y);
      ctx.fillText('z', p.x, p.y);
    }
    ctx.globalAlpha = 1;
  }

  function drawParticles() {
    for (const p of particles) {
      if (p.type === 'leaf') {
        ctx.globalAlpha = Math.min(1, p.life / 1.5);
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.ellipse(0, 0, p.r, p.r * 0.55, 0, 0, TAU);
        ctx.fill();
        ctx.restore();
      } else if (p.type === 'heart') {
        ctx.globalAlpha = Math.min(1, p.life / (p.max * 0.5));
        F.heart(ctx, p.x, p.y, p.r, '#ff5d8f');
      } else if (p.type === 'spore') {
        ctx.globalAlpha = Math.min(1, p.life / (p.max * 0.5)) * 0.9;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, TAU);
        ctx.fill();
      } else if (p.type === 'fly') {
        ctx.globalAlpha = Math.min(1, p.life);
        const w = Math.abs(Math.sin(p.ph)) * 0.8 + 0.2;
        ctx.fillStyle = p.color;
        for (const s of [-1, 1]) {
          ctx.beginPath();
          ctx.ellipse(p.x + s * p.r * 0.55 * w, p.y - p.r * 0.2, p.r * 0.6 * w, p.r * 0.75, s * 0.3, 0, TAU);
          ctx.fill();
          ctx.beginPath();
          ctx.ellipse(p.x + s * p.r * 0.4 * w, p.y + p.r * 0.45, p.r * 0.4 * w, p.r * 0.45, -s * 0.3, 0, TAU);
          ctx.fill();
        }
        ctx.fillStyle = '#3a2a20';
        ctx.fillRect(p.x - 1, p.y - p.r * 0.6, 2, p.r * 1.3);
      }
    }
    ctx.globalAlpha = 1;
  }

  // ---------- weather: snowflakes, spring petals, falling leaves, summer butterflies ----------

  const weather = [];
  function updateWeather(dt) {
    const sp = speedValue();
    const want = (rate) => Math.random() < rate * dt;
    if (SW[3] > 0.05 && weather.length < 160 && want(45 * SW[3] * SW[3] * (W / 900 + 0.4))) {
      weather.push({ type: 'snow', x: rand(-20, W + 20), y: -8, vx: rand(-8, 8), vy: rand(22, 48), r: rand(1.5, 3.6), ph: Math.random() * TAU });
    }
    if (SW[0] > 0.2 && want(1.2 * SW[0])) {
      weather.push({ type: 'petal', x: rand(0, W), y: -8, vx: rand(8, 22), vy: rand(16, 28), r: rand(3, 4.5), ph: Math.random() * TAU, color: pick(['#ffc8dd', '#ffffff', '#ffafcc']) });
    }
    // Lots of leaves come down while the trees are losing them.
    const dropping = LEAVES > 0.02 && LEAVES < 0.98 && SW[0] < 0.5 ? 4 : 0;
    if (SW[2] > 0.2 && want((1.2 + dropping) * SW[2])) {
      weather.push({ type: 'leaf', x: rand(0, W), y: -8, vx: rand(-12, 12), vy: rand(22, 36), r: rand(4, 6), ph: Math.random() * TAU, color: pick(FALL_COLORS) });
    }
    if (SW[1] > 0.5 && sky.dark < 0.3 && want(0.08 * SW[1]) && particles.filter((p) => p.type === 'fly').length < 3) {
      butterfly(rand(0.1, 0.9) * W, groundY - rand(0.05, 0.3) * H);
    }
    for (const w of weather) {
      w.ph += dt * (w.type === 'snow' ? 1.5 : 2.5);
      w.x += (w.vx + Math.sin(w.ph) * (w.type === 'snow' ? 10 : 24)) * dt * sp;
      w.y += w.vy * dt * sp;
    }
    for (let i = weather.length - 1; i >= 0; i--) if (weather[i].y > H + 10) weather.splice(i, 1);
  }

  function drawWeather() {
    if (!weather.length) return;
    const dim = 1 - sky.dark * 0.35;
    for (const w of weather) {
      if (w.type === 'snow') {
        ctx.globalAlpha = 0.9 * dim;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(w.x, w.y, w.r, 0, TAU);
        ctx.fill();
      } else {
        ctx.globalAlpha = 0.95 * dim;
        ctx.save();
        ctx.translate(w.x, w.y);
        ctx.rotate(Math.sin(w.ph) * 1.2);
        ctx.fillStyle = w.color;
        ctx.beginPath();
        ctx.ellipse(0, 0, w.r, w.r * (w.type === 'leaf' ? 0.55 : 0.7), 0, 0, TAU);
        ctx.fill();
        if (w.type === 'leaf') {
          ctx.strokeStyle = 'rgba(90,50,20,0.4)';
          ctx.lineWidth = 0.8;
          ctx.beginPath();
          ctx.moveTo(-w.r, 0);
          ctx.lineTo(w.r, 0);
          ctx.stroke();
        }
        ctx.restore();
      }
    }
    ctx.globalAlpha = 1;
  }

  // ---------- scenery ----------

  function buildScene() {
    const rnd = F.seededRandom(21);
    groundY = H * 0.8;

    worldLayer.width = Math.round(W * DPR);
    worldLayer.height = Math.round(H * DPR);

    // Hills and ground.
    landLayer.width = Math.round(W * DPR);
    landLayer.height = Math.round(H * DPR);
    const lg = landLayer.getContext('2d');
    lg.setTransform(DPR, 0, 0, DPR, 0, 0);
    drawLand(lg);
    landSeasonKey = SW.map((w) => w.toFixed(2)).join();
    buildMask();
    if (look.mode === 'on' && treeById(look.tree)) aimAt(treeById(look.tree));

    // Moving things in the sky.
    buildSkyThings(rnd);
  }

  /** Hills, grass and flowers, in screen pixels (g already transformed). */
  function drawLand(g) {
    const rnd = F.seededRandom(21);
    const hill = (base, amp, color, seed, treesToo) => {
      const r2 = F.seededRandom(seed);
      const pts = [];
      const n = 7;
      for (let i = 0; i <= n; i++) pts.push([(W * i) / n, base - amp * (0.4 + r2() * 0.6)]);
      g.fillStyle = color;
      g.beginPath();
      g.moveTo(0, H);
      g.lineTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) {
        const [x0, y0] = pts[i - 1];
        const [x1, y1] = pts[i];
        g.quadraticCurveTo((x0 + x1) / 2, Math.min(y0, y1) - amp * 0.3, x1, y1);
      }
      g.lineTo(W, H);
      g.closePath();
      g.fill();
      if (treesToo) {
        // Little faraway trees along the hill.
        const count = Math.round(W / 26);
        for (let i = 0; i < count; i++) {
          const x = r2() * W;
          const seg = Math.min(n - 1, Math.floor((x / W) * n));
          const [x0, y0] = pts[seg];
          const [x1, y1] = pts[seg + 1];
          const k = (x - x0) / (x1 - x0);
          const y = y0 + (y1 - y0) * k - amp * 0.3 * Math.sin(k * Math.PI) + 4;
          const h = H * (0.03 + r2() * 0.035);
          g.beginPath();
          g.moveTo(x, y - h);
          g.lineTo(x + h * 0.32, y);
          g.lineTo(x - h * 0.32, y);
          g.closePath();
          g.fill();
        }
      }
    };
    hill(groundY - H * 0.12, H * 0.09, mixColors(['#c4e6b4', '#b9dcb0', '#d8cf9c', '#e6eef3'], SW), 3, true);
    hill(groundY - H * 0.04, H * 0.07, mixColors(['#a3d68f', '#97c98c', '#c9b67c', '#d8e4eb'], SW), 5, true);

    // Grass (or snow).
    const grass = g.createLinearGradient(0, groundY - H * 0.02, 0, H);
    grass.addColorStop(0, mixColors(['#9bdc74', '#8fcf6a', '#c2b25e', '#f2f7fa'], SW));
    grass.addColorStop(1, mixColors(['#66b049', '#5ea544', '#9a8a3e', '#d6e2ea'], SW));
    g.fillStyle = grass;
    g.beginPath();
    g.moveTo(0, H);
    g.lineTo(0, groundY - H * 0.015);
    const bumps = 8;
    for (let i = 1; i <= bumps; i++) {
      const x = (W * i) / bumps;
      g.quadraticCurveTo(x - W / bumps / 2, groundY - H * 0.03, x, groundY - H * 0.015);
    }
    g.lineTo(W, H);
    g.closePath();
    g.fill();
    // Tufts and flowers in the grass.
    g.strokeStyle = mixColors(['#55a83e', '#4f9a3a', '#8a7a30', '#c3d3dc'], SW);
    g.lineWidth = 1.5;
    g.lineCap = 'round';
    for (let i = 0; i < Math.round(W / 9); i++) {
      const x = rnd() * W;
      const y = groundY + rnd() * (H - groundY);
      const h = 3 + rnd() * 5;
      g.beginPath();
      g.moveTo(x - 2, y - h);
      g.lineTo(x, y);
      g.lineTo(x + 2, y - h * 0.9);
      g.stroke();
    }
    const flowerColors = ['#ffffff', '#ffd166', '#ff8fab', '#cdb4db'];
    // Lots of flowers in spring, some in summer, hardly any in fall, none under the snow.
    const flowerAlpha = SW[0] + SW[1] * 0.8 + SW[2] * 0.15;
    g.globalAlpha = flowerAlpha;
    for (let i = 0; i < Math.round(W / 30); i++) {
      const x = rnd() * W;
      const y = groundY + H * 0.02 + rnd() * (H - groundY - H * 0.03);
      const r = 2 + rnd() * 2;
      g.fillStyle = flowerColors[Math.floor(rnd() * flowerColors.length)];
      for (let j = 0; j < 5; j++) {
        const a = (j / 5) * TAU;
        g.beginPath();
        g.arc(x + Math.cos(a) * r, y + Math.sin(a) * r, r * 0.75, 0, TAU);
        g.fill();
      }
      g.fillStyle = '#f4a261';
      g.beginPath();
      g.arc(x, y, r * 0.6, 0, TAU);
      g.fill();
    }
    const r3 = F.seededRandom(97);
    // Spring: tulips and extra little flowers.
    if (SW[0] > 0.01) {
      g.globalAlpha = SW[0];
      for (let i = 0; i < Math.round(W / 40); i++) {
        const x = r3() * W;
        const y = groundY + H * 0.03 + r3() * (H - groundY - H * 0.04);
        const r = 3 + r3() * 2.5;
        const col = ['#ff5d8f', '#ffca3a', '#b388eb', '#ff924c'][Math.floor(r3() * 4)];
        g.strokeStyle = '#4f9a3a';
        g.lineWidth = 1.5;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x, y - r * 2.2);
        g.stroke();
        g.fillStyle = col;
        g.beginPath();
        g.moveTo(x - r, y - r * 3.2);
        g.lineTo(x - r * 0.5, y - r * 2.6);
        g.lineTo(x, y - r * 3.3);
        g.lineTo(x + r * 0.5, y - r * 2.6);
        g.lineTo(x + r, y - r * 3.2);
        g.quadraticCurveTo(x + r, y - r * 1.8, x, y - r * 1.9);
        g.quadraticCurveTo(x - r, y - r * 1.8, x - r, y - r * 3.2);
        g.fill();
      }
    }
    // Fall: leaves on the ground.
    if (SW[2] > 0.01) {
      g.globalAlpha = SW[2];
      for (let i = 0; i < Math.round(W / 14); i++) {
        const x = r3() * W;
        const y = groundY + r3() * (H - groundY);
        g.fillStyle = FALL_COLORS[Math.floor(r3() * FALL_COLORS.length)];
        g.beginPath();
        g.ellipse(x, y, 3 + r3() * 2.5, 1.8 + r3() * 1.2, r3() * TAU, 0, TAU);
        g.fill();
      }
    }
    // Winter: soft snowdrifts and sparkles.
    if (SW[3] > 0.01) {
      g.globalAlpha = SW[3];
      for (let i = 0; i < Math.round(W / 60); i++) {
        const x = r3() * W;
        const y = groundY + H * 0.02 + r3() * (H - groundY - H * 0.04);
        g.fillStyle = '#ffffff';
        g.beginPath();
        g.ellipse(x, y, 14 + r3() * 18, 3 + r3() * 3, 0, Math.PI, TAU);
        g.fill();
      }
      g.fillStyle = '#ffffff';
      for (let i = 0; i < Math.round(W / 8); i++) {
        g.fillRect(r3() * W, groundY + r3() * (H - groundY), 1.5, 1.5);
      }
    }
    g.globalAlpha = 1;
  }

  /** Redraw the ground (when the season changes). */
  let landSeasonKey = '';
  function refreshLand() {
    const key = SW.map((w) => w.toFixed(2)).join();
    if (key === landSeasonKey || !landLayer.width) return;
    landSeasonKey = key;
    const lg = landLayer.getContext('2d');
    lg.setTransform(1, 0, 0, 1, 0, 0);
    lg.clearRect(0, 0, landLayer.width, landLayer.height);
    lg.setTransform(DPR, 0, 0, DPR, 0, 0);
    drawLand(lg);
  }

  function buildSkyThings(rnd) {
    clouds = [];
    const nc = Math.max(3, Math.round(W / 220));
    for (let i = 0; i < nc; i++) {
      clouds.push({ x: rnd() * W, y: H * (0.06 + rnd() * 0.25), w: H * (0.08 + rnd() * 0.06), v: 3 + rnd() * 6 });
    }
    stars = [];
    for (let i = 0; i < Math.round((W * H) / 5000); i++) {
      stars.push({ x: rnd() * W, y: rnd() * groundY * 0.75, r: 0.6 + rnd() * 1.2, ph: rnd() * TAU });
    }
    fireflies = [];
    for (let i = 0; i < Math.max(8, Math.round(W / 45)); i++) {
      fireflies.push({
        x: rnd() * W,
        y: groundY - H * (0.05 + rnd() * 0.45),
        ph: rnd() * 20,
        sx: 0.3 + rnd() * 0.6,
        sy: 0.3 + rnd() * 0.6,
      });
    }
  }

  function drawCloud(c) {
    const [r, g, b, al] = sky.cloud;
    ctx.fillStyle = `rgba(${Math.round(r)},${Math.round(g)},${Math.round(b)},${al.toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(c.x, c.y, c.w, c.w * 0.32, 0, 0, TAU);
    ctx.ellipse(c.x - c.w * 0.4, c.y - c.w * 0.12, c.w * 0.38, c.w * 0.3, 0, 0, TAU);
    ctx.ellipse(c.x + c.w * 0.2, c.y - c.w * 0.2, c.w * 0.45, c.w * 0.36, 0, 0, TAU);
    ctx.fill();
  }

  // ---------- drawing the world ----------

  function drawTree(t) {
    const h = treeH(t) * t.grow;
    if (h < 1) return;
    ctx.save();
    ctx.translate(treeX(t), treeBase(t));
    ctx.rotate(treeSway(t));
    ctx.scale(h, h);
    F.drawTreeUnits(ctx, seasonTree(t));
    ctx.restore();
  }

  function clipHalf(x, keepDir) {
    // Keep only what is on the keepDir side of x.
    const big = W * 4;
    ctx.beginPath();
    if (keepDir > 0) ctx.rect(x, -H, big, H * 3);
    else ctx.rect(x - big, -H, big, H * 3);
    ctx.clip();
  }

  function poseOf(a) {
    const k = kindOf(a);
    const pose = {
      facing: a.facing || 1,
      ph: null,
      blink: a.blinkT < 0 || (asleep(a) && a.st !== 'fly' && !(a.woken > 0 && Math.sin(a.t * 3) > -0.3)),
      tilt: 0,
      t: a.t,
      flap: null,
    };
    if (k.flies) {
      if (a.st === 'fly') pose.flap = a.flap;
      else pose.tilt = Math.sin(a.t * 0.9) * 0.08;
    } else if (a.st === 'run' && !k.hops) {
      pose.ph = a.ph;
    } else if (a.st === 'peek' || a.st === 'sit') {
      pose.tilt = Math.sin(a.t * 1.4) * 0.12;
    }
    if (a.act) {
      const k = (a.t - a.act.t0) / a.act.dur;
      pose.act = { type: a.act.type, k };
      switch (a.act.type) {
        case 'scratch':
          pose.tilt = 0.28 + Math.sin(k * 50) * 0.04;
          break;
        case 'wag':
          pose.t = a.t * 4;
          break;
        case 'look':
          pose.tilt = Math.sin(k * TAU) * 0.3;
          break;
        case 'stand':
          pose.tilt = Math.min(1, Math.sin(k * Math.PI) * 1.8) * 0.55 + Math.sin(a.t * 3) * 0.08;
          break;
        case 'preen':
          pose.tilt = Math.sin(k * Math.PI) * 0.7;
          break;
        case 'flutter':
          pose.flap = a.t * 26;
          break;
        case 'yawn':
        case 'blink':
          pose.blink = true;
          break;
      }
    }
    return pose;
  }

  function drawGroundAnimal(a) {
    if (a.st === 'hide' || a.st === 'out') return;
    const k = kindOf(a);
    const sc = animalScale(a);
    let y = a.y;
    if (a.st === 'run' && k.hops) y -= Math.abs(Math.sin(a.ph)) * sc * 0.28;
    y -= Math.sin(a.hop * Math.PI) * sc * 0.35;
    ctx.save();
    if (a.st === 'peek') {
      const t = treeById(a.tree);
      if (t) {
        if (isLow(t)) {
          ctx.beginPath();
          ctx.rect(-W, -H, W * 3, treeBase(t) - treeH(t) * LOW[t.shape].clip + H);
          ctx.clip();
        } else {
          clipHalf(clipEdge(t, a.side), a.side);
        }
      }
    } else if (a.st === 'run') {
      const from = a.from != null ? treeById(a.from) : null;
      if (from) clipHalf(clipEdge(from, a.dir), a.dir);
      if (a.target.type === 'tree') {
        const t = treeById(a.target.id);
        if (t) clipHalf(clipEdge(t, -a.dir), -a.dir);
      }
    }
    F.drawAnimal(ctx, a, a.x, y, sc, poseOf(a));
    ctx.restore();
  }

  function drawBird(a) {
    if (a.st === 'out') return;
    const sc = animalScale(a);
    const y = a.y - Math.sin(a.hop * Math.PI) * sc * 0.25;
    const pose = poseOf(a);
    if (a.kind === 'bat' && a.st === 'perch') {
      // Bats hang upside down under the branch.
      ctx.save();
      ctx.translate(a.x, a.y + sc * 0.04);
      ctx.scale(1, -1);
      F.drawAnimal(ctx, a, 0, 0, sc, pose);
      ctx.restore();
      return;
    }
    F.drawAnimal(ctx, a, a.x, y + (a.st === 'fly' ? sc * 0.3 : 0), sc, pose);
  }

  // The moon's month: 8 nights from new moon, through full moon, and back.
  const MOON_NAMES = [
    ['🌑', 'New moon'], ['🌒', 'Crescent moon'], ['🌓', 'Half moon'], ['🌔', 'Almost full moon'],
    ['🌕', 'Full moon'], ['🌖', 'Almost full moon'], ['🌗', 'Half moon'], ['🌘', 'Crescent moon'],
  ];
  const moonPhase = () => (((state.moon % 8) + 8) % 8) / 8;
  let moonSpot = null;

  /** Where the sun or moon is, k = 0 (rising on the left) .. 1 (setting on the right). */
  function arcPos(k) {
    const horizon = groundY - H * 0.06;
    return { x: W * (-0.06 + 1.12 * k), y: horizon - Math.sin(k * Math.PI) * (horizon - H * 0.1) };
  }

  function drawSky() {
    const t = state.tod;
    const grad = ctx.createLinearGradient(0, 0, 0, groundY);
    grad.addColorStop(0, sky.top);
    grad.addColorStop(0.55, sky.mid);
    grad.addColorStop(1, sky.bot);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    const starAlpha = clamp((sky.dark - 0.45) / 0.5, 0, 1);
    if (starAlpha > 0) {
      for (const s of stars) {
        ctx.globalAlpha = starAlpha * (0.55 + Math.sin(clock * 1.5 + s.ph) * 0.4);
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, TAU);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    drawShootingStars();
    drawSkySparkles(lastDt);

    // Sun: up from t = -0.03 to 0.57.
    const ks = (((t + 0.03) % 1) + 1) % 1 / 0.6;
    if (ks <= 1) {
      const { x, y } = arcPos(ks);
      const low = 1 - Math.sin(ks * Math.PI);
      const r = H * 0.055;
      const glow = ctx.createRadialGradient(x, y, r * 0.5, x, y, r * 3.2);
      glow.addColorStop(0, `rgba(255,${Math.round(240 - low * 70)},${Math.round(180 - low * 90)},0.7)`);
      glow.addColorStop(1, 'rgba(255,220,160,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(x - r * 3.2, y - r * 3.2, r * 6.4, r * 6.4);
      ctx.fillStyle = mixHex('#ffe066', '#ff9e4f', clamp(low * 1.4 - 0.3, 0, 1));
      ctx.beginPath();
      ctx.arc(x, y, r, 0, TAU);
      ctx.fill();
    }

    // Moon: up from t = 0.55 to 1.03.
    const km = (((t - 0.55) % 1) + 1) % 1 / 0.48;
    if (km <= 1) {
      const { x, y } = arcPos(km);
      const r = H * 0.045;
      const glow = ctx.createRadialGradient(x, y, r * 0.6, x, y, r * 3);
      glow.addColorStop(0, 'rgba(255,250,220,0.35)');
      glow.addColorStop(1, 'rgba(255,250,220,0)');
      const phase = moonPhase();
      const lit = (1 - Math.cos(phase * TAU)) / 2; // 0 new .. 1 full
      ctx.globalAlpha = 0.25 + lit * 0.75;
      ctx.fillStyle = glow;
      ctx.fillRect(x - r * 3, y - r * 3, r * 6, r * 6);
      ctx.globalAlpha = 1;
      // The dark part of the moon, just faintly there.
      ctx.fillStyle = 'rgba(190,200,235,0.16)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, TAU);
      ctx.fill();
      // The lit part: half the moon, plus or minus an oval.
      const k = Math.cos(phase * TAU); // 1 new, 0 half, -1 full
      const side = phase < 0.5 ? 1 : -1; // growing: lit on the right; shrinking: on the left
      ctx.save();
      ctx.beginPath();
      ctx.arc(x, y, r, -Math.PI / 2, Math.PI / 2, side < 0);
      if (k > 0) {
        // A crescent: the half, minus an oval.
        ctx.ellipse(x, y, r * k, r, 0, Math.PI / 2, -Math.PI / 2, side > 0);
      } else {
        // More than half: the half, plus an oval on the other side.
        ctx.ellipse(x, y, r * -k, r, 0, Math.PI / 2, -Math.PI / 2, side < 0);
      }
      ctx.closePath();
      ctx.fillStyle = '#fff6d5';
      ctx.fill();
      ctx.clip();
      ctx.fillStyle = 'rgba(220,210,170,0.6)';
      for (const [dx, dy, rr] of [[-0.3, -0.2, 0.18], [0.25, 0.25, 0.14], [0.1, -0.35, 0.1]]) {
        ctx.beginPath();
        ctx.arc(x + dx * r, y + dy * r, rr * r, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
      moonSpot = { x, y, r };
    } else {
      moonSpot = null;
    }

    for (const cl of clouds) drawCloud(cl);
  }

  function drawWorld() {
    ctx = mainCtx;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    drawSky();

    // The land, trees and animals go on their own layer, so the evening light
    // can tint them without dimming the sky, the moon and the stars.
    ctx = worldCtx;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, worldLayer.width, worldLayer.height);
    if (look.e <= 0) {
      ctx.drawImage(landLayer, 0, 0);
    } else {
      // Zoomed in: draw the ground fresh so it stays crisp (it is quick).
      setView(ctx);
      drawLand(ctx);
    }
    setView(ctx);
    // Ground animals live just behind the trees, so they can hide.
    for (const a of animals) if (!kindOf(a).flies) drawGroundAnimal(a);
    // Trees and mushrooms in the grass, back to front.
    const things = trees.map((t) => ({ y: treeBase(t), t }));
    for (const m of mushrooms) if (m.host == null) things.push({ y: groundMY(m), m });
    for (const sm of snowmen) things.push({ y: snowmanBase(sm), sm });
    things.sort((a, b) => a.y - b.y);
    for (const it of things) {
      if (it.sm) {
        drawSnowmanAt(it.sm);
        continue;
      }
      if (it.m) {
        paintMushroom(it.m, 0);
        continue;
      }
      drawTree(it.t);
      for (const m of mushrooms) if (m.host === it.t.id) paintMushroom(m, 0);
    }
    for (const a of animals) if (kindOf(a).flies) drawBird(a);
    drawParticles();
    const [r, g, b, al] = sky.tint;
    if (al > 0.005) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalCompositeOperation = 'source-atop';
      ctx.fillStyle = `rgba(${Math.round(r)},${Math.round(g)},${Math.round(b)},${al.toFixed(3)})`;
      ctx.fillRect(0, 0, worldLayer.width, worldLayer.height);
      ctx.globalCompositeOperation = 'source-over';
    }

    ctx = mainCtx;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(worldLayer, 0, 0);
    setView(ctx);

    // Fireflies and sleepy z's glow on top.
    const glowAlpha = clamp((sky.dark - 0.5) / 0.4, 0, 1);
    const flyAlpha = glowAlpha * (1 - SW[3]); // fireflies stay home in winter
    if (flyAlpha > 0) {
      for (const f of fireflies) {
        const on = (0.5 + Math.sin(f.ph * 2.2) * 0.5) * flyAlpha;
        const gr = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, 9);
        gr.addColorStop(0, `rgba(255,250,150,${(0.9 * on).toFixed(3)})`);
        gr.addColorStop(1, 'rgba(255,250,150,0)');
        ctx.fillStyle = gr;
        ctx.fillRect(f.x - 9, f.y - 9, 18, 18);
      }
    }
    // Glowing mushrooms light up at night.
    if (glowAlpha > 0) {
      ctx.globalAlpha = glowAlpha;
      for (const m of mushrooms) if (m.kind === 'glowing') paintMushroom(m, glowAlpha);
      ctx.globalAlpha = 1;
    }
    // Snow, petals and leaves drift down over everything (in screen space).
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    drawWeather();
    setView(ctx);
    drawZs();

    // Looking through the binoculars.
    if (look.e > 0) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = ease(clamp(look.e, 0, 1));
      ctx.drawImage(maskLayer, 0, 0);
      ctx.globalAlpha = 1;
    }
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }

  // ---------- main loop ----------

  let last = performance.now();
  let clockSaveT = 10;
  let lastDt = 0;
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    lastDt = dt;
    last = now;
    clock += dt;

    for (const t of trees) {
      t.rustle = Math.max(0, t.rustle - dt * 1.2);
      if (t.leaving) t.grow = Math.max(0, t.grow - dt * 2.2);
      else if (t.grow < 1) t.grow = Math.min(1, t.grow + dt * 1.6);
    }
    trees = trees.filter((t) => !(t.leaving && t.grow <= 0));
    advanceClock(dt);
    advanceSeason(dt);
    refreshLand();
    updateWeather(dt);
    updateLook(dt);
    sky = skyAt(state.tod);
    nightVisitors();
    updateShootingStars(dt);
    for (const a of animals) updateAnimal(a, dt);
    updateMushrooms(dt);
    updateSnowmen(dt);
    animals = animals.filter((a) => !a.gone && !(a.leaving && a.st === 'out'));
    updateParticles(dt);
    if ((clockSaveT -= dt) <= 0) {
      clockSaveT = 10;
      save();
    }

    drawWorld();
    drawPreview();
    requestAnimationFrame(frame);
  }

  // ---------- sizing ----------

  function resize() {
    const rect = canvas.parentElement.getBoundingClientRect();
    const newW = Math.max(1, rect.width);
    const newH = Math.max(1, rect.height);
    DPR = Math.min(2, window.devicePixelRatio || 1);
    if (W && H) {
      const sx = newW / W;
      const sy = newH / H;
      for (const a of animals) {
        a.x *= sx;
        a.y *= sy;
        if (a.fx != null) {
          a.fx *= sx;
          a.fy *= sy;
          a.tx *= sx;
          a.ty *= sy;
        }
        if (a.target && a.target.type === 'spot') a.target.x *= sx;
      }
      for (const p of particles) {
        p.x *= sx;
        p.y *= sy;
      }
    }
    W = newW;
    H = newH;
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    buildScene();
  }

  // ---------- touch ----------

  function hitAnimal(px, py) {
    for (let i = animals.length - 1; i >= 0; i--) {
      const a = animals[i];
      if (a.leaving || a.st === 'hide' || a.st === 'out') continue;
      const k = kindOf(a);
      const sc = animalScale(a);
      const f = a.facing || 1;
      const x0 = Math.min(a.x + f * k.front * sc, a.x + f * k.back * sc) - 8;
      const x1 = Math.max(a.x + f * k.front * sc, a.x + f * k.back * sc) + 8;
      if (px < x0 || px > x1 || py > a.y + 8 || py < a.y - k.top * sc - 8) continue;
      if (a.st === 'peek') {
        const t = treeById(a.tree);
        if (a.p < 0.3 || !t) continue;
        if (!isLow(t) && (px - clipEdge(t, a.side)) * a.side < 0) continue;
      }
      return a;
    }
    return null;
  }

  function hitTree(px, py) {
    for (let i = trees.length - 1; i >= 0; i--) {
      const t = trees[i];
      if (t.leaving) continue;
      const h = treeH(t);
      const base = treeBase(t);
      if (py > base + 6 || py < base - h - 6) continue;
      const up = clamp((base - py) / h, 0, 1);
      const half = Math.max(F.coverHalf(t.shape, up) * h, 14);
      if (Math.abs(px - treeX(t)) <= half + 4) return t;
    }
    return null;
  }

  function hello(a) {
    a.hop = 1;
    if (look.mode === 'on') {
      // Up close: it answers in its own voice, mouth and all.
      Sound.voice(a.kind);
      if (a.watchTree != null) {
        a.act =
          a.kind === 'bear'
            ? { type: 'stand', t0: a.t, dur: 2.4 }
            : { type: 'say', t0: a.t, dur: a.kind === 'owl' ? 1.1 : 0.6 };
        a.hop = 0;
      }
    } else {
      Sound.hello(a.kind);
    }
    const k = kindOf(a);
    hearts(a.x, a.y - k.top * animalScale(a));
    if (a.st === 'peek') a.timer = Math.max(a.timer, 1.5);
  }

  function rustle(t) {
    t.rustle = 1;
    Sound.rustle();
    for (const m of mushrooms) if (m.host === t.id && !m.leaving) m.boing = 0.7;
    leavesFrom(t);
    for (const a of animals) {
      if (a.leaving) continue;
      if (a.st === 'hide' && a.tree === t.id) {
        if (asleep(a)) a.woken = 3; // a sleepy peek
        startPeek(a, t);
      } else if (a.st === 'perch' && a.tree === t.id) {
        if (asleep(a) || a.watchTree != null) a.hop = 1; // just stirs
        else flyNext(a);
      }
    }
  }

  let press = null;
  // ---------- pinch and wheel zoom (binoculars) ----------

  const ZOOM_MIN = 1.3;
  const ZOOM_MAX = 5;
  const touches = new Map(); // pointer id -> {x, y}
  let pinch = null;

  /** Zoom to z, keeping the world point under (sx, sy) in place. */
  function zoomAround(z, sx, sy, w) {
    look.z = clamp(z, ZOOM_MIN, ZOOM_MAX);
    look.tx = w.x - (sx - W / 2) / look.z;
    look.ty = w.y - (sy - H / 2) / look.z;
    clampLook();
  }

  function pinchInfo() {
    const [a, b] = [...touches.values()];
    return { d: Math.max(10, Math.hypot(a.x - b.x, a.y - b.y)), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  }

  canvas.addEventListener(
    'wheel',
    (ev) => {
      if (look.mode !== 'on' || look.e < 1) return;
      ev.preventDefault();
      const r = canvas.getBoundingClientRect();
      const x = ev.clientX - r.left;
      const y = ev.clientY - r.top;
      zoomAround(look.z * Math.exp(-ev.deltaY * 0.0015), x, y, toWorld(x, y));
    },
    { passive: false }
  );

  canvas.addEventListener('pointerdown', (ev) => {
    ev.preventDefault();
    const r = canvas.getBoundingClientRect();
    const x = ev.clientX - r.left;
    const y = ev.clientY - r.top;
    canvas.setPointerCapture(ev.pointerId);
    touches.set(ev.pointerId, { x, y });
    if (touches.size >= 2) {
      // A second finger: pinch to zoom (only with the binoculars up).
      if (press && !press.panning) {
        // The first finger is no longer a tap.
        const t = touches.get(press.id) || press;
        Object.assign(press, { panning: true, lx: t.x, ly: t.y });
      }
      if (look.mode === 'on' && touches.size === 2) {
        const pi = pinchInfo();
        pinch = { d: pi.d, z: look.z, w: toWorld(pi.x, pi.y) };
      }
      return;
    }
    const star = hitShootingStar(x, y);
    if (star) {
      press = { id: ev.pointerId, x, y, star };
      return;
    }
    if (moonSpot && look.mode === 'off' && Math.hypot(x - moonSpot.x, y - moonSpot.y) < moonSpot.r + 14) {
      press = { id: ev.pointerId, x, y, moon: true };
      return;
    }
    const w = toWorld(x, y);
    const a = hitAnimal(w.x, w.y);
    const mush = a ? null : hitMushroom(w.x, w.y);
    const snowman = a || mush ? null : hitSnowman(w.x, w.y);
    const tree = a || mush || snowman ? null : hitTree(w.x, w.y);
    press = { id: ev.pointerId, x, y, wx: w.x, wy: w.y, animal: a, mush, snowman, tree, dragging: false };
  });

  canvas.addEventListener('pointermove', (ev) => {
    const r = canvas.getBoundingClientRect();
    const x = ev.clientX - r.left;
    if (touches.has(ev.pointerId)) touches.set(ev.pointerId, { x, y: ev.clientY - r.top });
    if (pinch) {
      if (look.mode !== 'on' || touches.size < 2) return;
      const pi = pinchInfo();
      zoomAround((pinch.z * pi.d) / pinch.d, pi.x, pi.y, pinch.w);
      return;
    }
    if (!press || ev.pointerId !== press.id || press.star || press.moon) return;
    if (look.mode === 'on') {
      // Dragging while looking through the binoculars moves the view.
      const y = ev.clientY - r.top;
      if (!press.panning && Math.hypot(x - press.x, y - press.y) < 8) return;
      if (!press.panning) {
        press.panning = true;
        press.lx = x;
        press.ly = y;
      }
      look.tx -= (x - press.lx) / look.z;
      look.ty -= (y - press.ly) / look.z;
      press.lx = x;
      press.ly = y;
      clampLook();
      return;
    }
    if (!press.tree || look.mode !== 'off') return;
    if (!press.dragging && Math.abs(x - press.x) < 8) return;
    if (!press.dragging) {
      press.dragging = true;
      press.offset = treeX(press.tree) - press.x;
    }
    press.tree.x = clamp((x + press.offset) / W, 0.03, 0.97);
  });

  function endPress(ev, cancelled) {
    touches.delete(ev.pointerId);
    if (pinch && touches.size < 2) {
      pinch = null;
      // Keep panning with the finger that is still down.
      const [id, t] = [...touches.entries()][0] || [];
      press = id != null ? { id, x: t.x, y: t.y, lx: t.x, ly: t.y, panning: true } : null;
      return;
    }
    if (!press || ev.pointerId !== press.id) return;
    const p = press;
    press = null;
    if (p.dragging) {
      save();
      return;
    }
    if (p.panning) return;
    if (cancelled) return;
    if (p.star) {
      if (shooting.includes(p.star)) makeWish(p.star);
      return;
    }
    if (p.moon) {
      // Tap the moon to see its next shape.
      state.moon++;
      const [icon, name] = MOON_NAMES[Math.round(moonPhase() * 8) % 8];
      note(icon + ' ' + name, 2200);
      Sound.moon();
      save();
      return;
    }
    if (look.mode === 'pick') {
      // Look at the tapped tree, or the nearest one.
      let t = p.tree;
      if (!t) {
        let best = Infinity;
        for (const c of liveTrees()) {
          const d = Math.abs(treeX(c) - p.wx);
          if (d < best) {
            best = d;
            t = c;
          }
        }
      }
      if (t) lookAt(t);
      else stopLook();
      return;
    }
    if (look.mode === 'on' && !inLens(p.x, p.y)) {
      stopLook();
      return;
    }
    if (p.animal) hello(p.animal);
    else if (p.mush) boing(p.mush);
    else if (p.snowman) tapSnowman(p.snowman);
    else if (p.tree) rustle(p.tree);
    else {
      butterfly(p.wx, p.wy);
      Sound.flutter();
    }
  }
  canvas.addEventListener('pointerup', (ev) => endPress(ev, false));
  canvas.addEventListener('pointercancel', (ev) => endPress(ev, true));

  // ---------- controls ----------

  const previewCanvas = $('preview');

  function sizeMini(cv) {
    const r = cv.getBoundingClientRect();
    const w = Math.max(1, Math.round(r.width * DPR));
    const h = Math.max(1, Math.round(r.height * DPR));
    if (cv.width !== w || cv.height !== h) {
      cv.width = w;
      cv.height = h;
    }
    return { w: r.width, h: r.height };
  }

  function miniTree(cv, look, fill) {
    const { w, h } = sizeMini(cv);
    if (w < 2) return;
    const c = cv.getContext('2d');
    c.setTransform(DPR, 0, 0, DPR, 0, 0);
    c.clearRect(0, 0, w, h);
    const th = h * 0.9 * (fill || 1) * (look.shape === 'bush' ? 0.55 : look.shape === 'stump' ? 0.5 : 1);
    c.save();
    c.translate(w / 2, h * 0.95);
    c.rotate(look.sway || 0);
    c.scale(th, th);
    F.drawTreeUnits(c, Object.assign({ seed: 7 }, look));
    c.restore();
  }

  function miniAnimal(cv, look, fill, pose) {
    const { w, h } = sizeMini(cv);
    if (w < 2) return;
    const c = cv.getContext('2d');
    c.setTransform(DPR, 0, 0, DPR, 0, 0);
    c.clearRect(0, 0, w, h);
    const k = F.ANIMALS[look.kind];
    const len = k.front - k.back;
    const s = Math.min((w * 0.9) / len, (h * 0.86) / k.top) * (fill || 1);
    const x = w / 2 - ((k.front + k.back) / 2) * s;
    F.drawAnimal(c, look, x, h * 0.95, s, Object.assign({ facing: 1, t: 0 }, pose));
  }

  /** A mushroom in a little picture: on the ground, on a tree trunk or on a stump. */
  function miniMushroom(cv, look, fill, where, squash) {
    const { w, h } = sizeMini(cv);
    if (w < 2) return;
    const c = cv.getContext('2d');
    c.setTransform(DPR, 0, 0, DPR, 0, 0);
    c.clearRect(0, 0, w, h);
    if (look.kind === 'shelf' && where === 'ground') where = 'tree';
    const f = fill || 1;
    const opts = { side: 1, squash: squash || 0 };
    if (where === 'stump') {
      const th = h * 0.62;
      c.save();
      c.translate(w / 2, h * 0.95);
      c.scale(th, th);
      F.drawTreeUnits(c, { shape: 'stump', color: '#52b788', seed: 3 });
      c.restore();
      if (look.kind === 'shelf') F.drawMushroom(c, look, w / 2 + 0.42 * th, h * 0.95 - 0.45 * th, th * 0.2 * f, opts);
      else F.drawMushroom(c, look, w / 2, h * 0.95 + F.STUMP_TOP.y * th + th * 0.02, th * (look.kind === 'tall' ? 0.14 : 0.22) * f, opts);
    } else if (where === 'tree') {
      const tw = w * 0.16;
      c.fillStyle = '#8b5e3c';
      c.strokeStyle = 'rgba(40,30,20,0.28)';
      c.beginPath();
      c.moveTo(w * 0.35 - tw / 2, h * 0.95);
      c.lineTo(w * 0.35 - tw * 0.4, h * 0.2);
      c.lineTo(w * 0.35 + tw * 0.4, h * 0.2);
      c.lineTo(w * 0.35 + tw / 2, h * 0.95);
      c.closePath();
      c.fill();
      c.stroke();
      c.fillStyle = '#52b788';
      c.beginPath();
      c.arc(w * 0.35, h * 0.08, w * 0.3, 0, TAU);
      c.fill();
      if (look.kind === 'shelf') F.drawMushroom(c, look, w * 0.35 + tw * 0.42, h * 0.62, h * 0.17 * f, opts);
      else F.drawMushroom(c, look, w * 0.35 + tw * 0.5 + h * 0.15 * f, h * 0.95, h * (look.kind === 'tall' ? 0.13 : 0.2) * f, opts);
    } else {
      c.fillStyle = '#8fd17a';
      c.beginPath();
      c.ellipse(w / 2, h * 0.93, w * 0.42, h * 0.07, 0, 0, TAU);
      c.fill();
      F.drawMushroom(c, look, w / 2, h * 0.93, h * (look.kind === 'tall' ? 0.24 : 0.36) * f, opts);
    }
  }

  let previewBlink = 0;
  function drawPreview() {
    if (!state.panelOpen) return;
    if (state.mode === 'trees') {
      const sz = sizeOf(TREE_SIZES, state.tree.size);
      miniTree(previewCanvas, Object.assign({ sway: Math.sin(clock * 0.8) * 0.02 }, state.tree), sz.value / 0.55);
    } else if (state.mode === 'mushrooms') {
      const mu = state.mushroom;
      const k = (clock % 3) / 3;
      miniMushroom(previewCanvas, mu, sizeOf(MUSH_SIZES, mu.size).value / 0.04, mu.where, Math.max(0, 1 - k * 3) * Math.sin(k * 12 * Math.PI) * 0.6);
    } else {
      previewBlink = (clock % 4) > 3.85;
      const sz = sizeOf(ANIMAL_SIZES, state.animal.size);
      miniAnimal(previewCanvas, state.animal, sz.value / 1.25, { t: clock, blink: previewBlink, tilt: Math.sin(clock * 1.2) * 0.08 });
    }
  }

  function swatches(container, colors, key) {
    container.innerHTML = '';
    for (const [hex, name] of colors) {
      const b = document.createElement('button');
      b.className = 'swatch' + (hex === 'natural' ? ' natural' : '');
      if (hex !== 'natural') b.style.setProperty('--c', hex);
      b.setAttribute('aria-label', name);
      b.title = name;
      b.dataset.value = hex;
      b.addEventListener('click', () => {
        Sound.tick();
        state[key].color = hex;
        refreshControls();
        save();
      });
      container.appendChild(b);
    }
  }

  function lookButtons(container, items, key, field) {
    container.innerHTML = '';
    for (const item of items) {
      const b = document.createElement('button');
      b.className = 'look';
      b.dataset.value = item.id;
      b.setAttribute('aria-label', item.label);
      const cv = document.createElement('canvas');
      const label = document.createElement('span');
      label.textContent = item.label;
      b.append(cv, label);
      b.addEventListener('click', () => {
        Sound.tick();
        state[key][field] = item.id;
        refreshControls();
        save();
      });
      container.appendChild(b);
    }
  }

  function iconButtons(container, items, key) {
    container.innerHTML = '';
    for (const s of items) {
      const b = document.createElement('button');
      b.className = 'speed';
      b.dataset.value = s.id;
      b.setAttribute('aria-label', s.label);
      b.title = s.label;
      b.textContent = s.icon;
      b.addEventListener('click', () => {
        Sound.tick();
        state[key] = s.id;
        refreshControls();
        save();
      });
      container.appendChild(b);
    }
  }

  function markSelected(container, value) {
    for (const b of container.children) {
      const on = b.dataset.value === value;
      b.classList.toggle('selected', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    }
  }

  function refreshControls() {
    for (const b of document.querySelectorAll('.mode')) {
      const on = b.dataset.mode === state.mode;
      b.classList.toggle('selected', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    }
    for (const p of document.querySelectorAll('.page')) p.hidden = p.dataset.page !== state.mode;
    markSelected($('times'), state.timeMode);
    markSelected($('seasons'), state.season);
    markSelected($('speeds'), state.speed);
    const soundBtn = $('sound');
    soundBtn.textContent = state.sound ? '🔈 Sound on' : '🔇 Sound off';
    soundBtn.setAttribute('aria-pressed', state.sound ? 'true' : 'false');

    const tr = state.tree;
    const an = state.animal;
    markSelected($('shapes'), tr.shape);
    markSelected($('leafColors'), tr.color);
    markSelected($('treeSizes'), tr.size);
    markSelected($('kinds'), an.kind);
    markSelected($('animalColors'), an.color);
    markSelected($('animalSizes'), an.size);

    const nat = $('animalColors').querySelector('.natural');
    nat.style.setProperty('--c', F.ANIMALS[an.kind].main);
    nat.style.setProperty('--c2', F.ANIMALS[an.kind].light);

    const mu = state.mushroom;
    markSelected($('mushKinds'), mu.kind);
    markSelected($('mushColors'), mu.color);
    markSelected($('mushSizes'), mu.size);
    markSelected($('mushWhere'), mu.where);
    const mnat = $('mushColors').querySelector('.natural');
    mnat.style.setProperty('--c', F.MUSHROOMS[mu.kind].main);
    mnat.style.setProperty('--c2', '#f6ecdc');

    if (state.mode === 'mushrooms') {
      for (const b of $('mushKinds').children) miniMushroom(b.querySelector('canvas'), Object.assign({}, mu, { kind: b.dataset.value }), 1, 'ground');
      for (const b of $('mushSizes').children) {
        miniMushroom(b.querySelector('canvas'), mu, sizeOf(MUSH_SIZES, b.dataset.value).value / 0.04, 'ground');
      }
      for (const b of $('mushWhere').children) miniMushroom(b.querySelector('canvas'), mu, 0.85, b.dataset.value);
    } else if (state.mode === 'trees') {
      for (const b of $('shapes').children) miniTree(b.querySelector('canvas'), Object.assign({}, tr, { shape: b.dataset.value }));
      for (const b of $('treeSizes').children) {
        miniTree(b.querySelector('canvas'), tr, sizeOf(TREE_SIZES, b.dataset.value).value / 0.55);
      }
    } else {
      for (const b of $('kinds').children) miniAnimal(b.querySelector('canvas'), Object.assign({}, an, { kind: b.dataset.value }));
      for (const b of $('animalSizes').children) {
        miniAnimal(b.querySelector('canvas'), an, sizeOf(ANIMAL_SIZES, b.dataset.value).value / 1.25);
      }
    }
    updateCounts();
  }

  // ---------- choosing which one to remove ----------
  // "Remove" opens a list of everything there, grouped by kind ("3 monkeys"),
  // with a little picture of each one. Tap a picture and that one goes.

  let pickerSource = null;
  let pickerBusy = false;

  function openPicker(source) {
    pickerSource = source;
    $('picker').hidden = false;
    fillPicker(-1);
  }

  function closePicker() {
    if (!pickerSource) return;
    pickerSource = null;
    $('picker').hidden = true;
    $('pickerList').innerHTML = '';
    const back = $('remove');
    if (back && !back.disabled) back.focus({ preventScroll: true });
  }

  function fillPicker(focusAt) {
    if (!pickerSource) return;
    const groups = pickerSource.groups().filter((g) => g.items.length);
    if (!groups.length) {
      closePicker();
      return;
    }
    $('pickerTitle').textContent = pickerSource.title;
    const list = $('pickerList');
    list.innerHTML = '';
    const draws = [];
    const buttons = [];
    for (const g of groups) {
      const n = g.items.length;
      const sec = document.createElement('section');
      sec.className = 'pgroup';
      const h = document.createElement('h3');
      h.textContent = n + ' ' + (n === 1 ? g.one : g.many);
      sec.appendChild(h);
      const row = document.createElement('div');
      row.className = 'pitems';
      for (const it of g.items) {
        const b = document.createElement('button');
        b.className = 'pitem';
        b.setAttribute('aria-label', 'Remove this ' + g.one);
        const cv = document.createElement('canvas');
        cv.setAttribute('aria-hidden', 'true');
        const x = document.createElement('span');
        x.className = 'px';
        x.setAttribute('aria-hidden', 'true');
        x.textContent = '✕';
        b.append(cv, x);
        const at = buttons.length;
        b.addEventListener('click', () => {
          if (pickerBusy) return;
          pickerBusy = true;
          it.remove();
          b.classList.add('gone');
          setTimeout(() => {
            pickerBusy = false;
            fillPicker(at);
          }, 260);
        });
        row.appendChild(b);
        buttons.push(b);
        draws.push(() => it.draw(cv));
      }
      sec.appendChild(row);
      list.appendChild(sec);
    }
    for (const d of draws) d();
    const f = focusAt < 0 ? $('pickerDone') : buttons[Math.min(focusAt, buttons.length - 1)];
    if (f) f.focus({ preventScroll: true });
  }

  function setupPicker() {
    $('pickerDone').addEventListener('click', closePicker);
    $('picker').addEventListener('click', (ev) => {
      if (ev.target === ev.currentTarget) closePicker();
    });
    document.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape' && pickerSource) closePicker();
    });
  }

  /** Group things by kind, in the order the kinds are offered, oldest first. */
  function groupBy(things, order, keyOf, names, draw, remove) {
    return order
      .map((k) => {
        const [one, many] = names(k);
        const items = things
          .filter((o) => keyOf(o) === k)
          .sort((a, b) => a.id - b.id)
          .map((o) => ({ draw: (cv) => draw(cv, o), remove: () => remove(o) }));
        return { one, many, items };
      });
  }

  /** "Fox" -> ["fox", "foxes"], with special cases in `irregular`. */
  function namesFrom(label, irregular) {
    const one = label.toLowerCase();
    if (irregular && irregular[one]) return [one, irregular[one]];
    if (/(x|s|sh|ch)$/.test(one)) return [one, one + 'es'];
    if (/[^aeiou]y$/.test(one)) return [one, one.slice(0, -1) + 'ies'];
    return [one, one + 's'];
  }

  const TREE_NAMES = { pine: ['pine tree', 'pine trees'], round: ['round tree', 'round trees'], birch: ['birch tree', 'birch trees'], tall: ['tall tree', 'tall trees'], blossom: ['blossom tree', 'blossom trees'], bush: ['bush', 'bushes'], stump: ['stump', 'stumps'] };
  const ANIMAL_PLURALS = { fox: 'foxes', deer: 'deer' };

  function removeChoices() {
    if (state.mode === 'trees') {
      return {
        title: 'Which tree should go?',
        groups: () => groupBy(liveTrees(), F.TREE_SHAPES.map((sh) => sh.id), (t) => t.shape,
          (k) => TREE_NAMES[k] || namesFrom(k),
          (cv, t) => miniTree(cv, { shape: t.shape, color: t.color, size: t.size, seed: t.seed }, sizeOf(TREE_SIZES, t.size).value / 0.55),
          removeTree),
      };
    }
    if (state.mode === 'mushrooms') {
      return {
        title: 'Which mushroom should go?',
        groups: () => groupBy(liveMushrooms(), Object.keys(F.MUSHROOMS), (m) => m.kind,
          (k) => (k === 'toadstool' ? ['toadstool', 'toadstools'] : namesFrom(F.MUSHROOMS[k].label + ' mushroom')),
          (cv, m) => miniMushroom(cv, { kind: m.kind, color: m.color, size: m.size, where: m.where }, sizeOf(MUSH_SIZES, m.size).value / 0.04, m.where),
          removeMushroom),
      };
    }
    return {
      title: 'Who should go home?',
      groups: () => groupBy(animals.filter((a) => !a.leaving && !a.visitor),
        Object.keys(F.ANIMALS).filter((k) => !F.ANIMALS[k].visitor), (a) => a.kind,
        (k) => namesFrom(F.ANIMALS[k].label, ANIMAL_PLURALS),
        (cv, a) => miniAnimal(cv, { kind: a.kind, color: a.color, size: a.size }, sizeOf(ANIMAL_SIZES, a.size).value / 1.25),
        removeAnimal),
    };
  }

  let lastCount = -1;
  let lastMode = '';
  function updateCounts() {
    const mode = state.mode;
    const n =
      mode === 'trees' ? liveTrees().length
        : mode === 'mushrooms' ? liveMushrooms().length
          : animals.filter((a) => !a.leaving && !a.visitor).length;
    const max = mode === 'trees' ? MAX_TREES : mode === 'mushrooms' ? MAX_MUSHROOMS : MAX_ANIMALS;
    const label =
      mode === 'trees' ? (isLow(state.tree) ? state.tree.shape : 'tree')
        : mode === 'mushrooms' ? 'mushroom'
          : F.ANIMALS[state.animal.kind].label.toLowerCase();
    $('add').textContent = '＋ Add ' + label;
    $('add').setAttribute('aria-label', 'Add a ' + label);
    $('add').disabled = n >= max;
    $('remove').disabled = n === 0;
    const badge = $('count');
    badge.textContent = n;
    badge.setAttribute('aria-label', n + ' ' + mode);
    if (lastCount !== -1 && n !== lastCount && lastMode === state.mode) bump(badge);
    lastCount = n;
    lastMode = state.mode;
  }

  function afterCountChange() {
    updateCounts();
    save();
  }

  function bump(el) {
    el.classList.remove('bump');
    void el.offsetWidth;
    el.classList.add('bump');
  }

  // ---------- resizable divider ----------

  const sideQuery = window.matchMedia('(orientation: landscape) and (max-height: 560px)');
  const isSide = () => sideQuery.matches;

  function clampPanel(px) {
    const total = isSide() ? window.innerWidth : window.innerHeight;
    const minPanel = isSide() ? 200 : 150;
    const minScene = isSide() ? 160 : 140;
    return clamp(px, minPanel, Math.max(minPanel, total - minScene - 22));
  }

  function applyPanelSize() {
    const app = $('app');
    const key = isSide() ? 'side' : 'bottom';
    const frac = state.panelSize[key];
    document.body.classList.toggle('side', isSide());
    if (frac == null) {
      app.style.removeProperty('--panel-size');
      return;
    }
    const total = isSide() ? window.innerWidth : window.innerHeight;
    app.style.setProperty('--panel-size', Math.round(clampPanel(frac * total)) + 'px');
  }

  function setupDivider() {
    const divider = $('divider');
    let dragging = false;
    function moveTo(ev) {
      const side = isSide();
      const total = side ? window.innerWidth : window.innerHeight;
      const pos = side ? ev.clientX : ev.clientY;
      const px = clampPanel(total - pos - 11);
      state.panelSize[side ? 'side' : 'bottom'] = px / total;
      $('app').style.setProperty('--panel-size', Math.round(px) + 'px');
    }
    divider.addEventListener('pointerdown', (ev) => {
      ev.preventDefault();
      dragging = true;
      divider.setPointerCapture(ev.pointerId);
      divider.classList.add('dragging');
      document.body.classList.add('resizing');
    });
    divider.addEventListener('pointermove', (ev) => {
      if (dragging) moveTo(ev);
    });
    const stop = () => {
      if (!dragging) return;
      dragging = false;
      divider.classList.remove('dragging');
      document.body.classList.remove('resizing');
      save();
    };
    divider.addEventListener('pointerup', stop);
    divider.addEventListener('pointercancel', stop);
    divider.addEventListener('dblclick', () => {
      state.panelSize[isSide() ? 'side' : 'bottom'] = null;
      applyPanelSize();
      save();
    });
    window.addEventListener('resize', applyPanelSize);
  }

  function setPanel(open) {
    state.panelOpen = open;
    document.body.classList.toggle('watching', !open);
    resize();
    if (open) refreshControls();
    updateWakeLock();
    save();
  }

  // Keep the screen on while just watching.
  let wakeLock = null;
  async function updateWakeLock() {
    const want = !state.panelOpen && document.visibilityState === 'visible';
    try {
      if (want && !wakeLock && navigator.wakeLock) {
        wakeLock = await navigator.wakeLock.request('screen');
        wakeLock.addEventListener('release', () => {
          wakeLock = null;
        });
      } else if (!want && wakeLock) {
        await wakeLock.release();
        wakeLock = null;
      }
    } catch (e) {
      wakeLock = null;
    }
  }
  document.addEventListener('visibilitychange', updateWakeLock);

  // ---------- start ----------

  function init() {
    advanceSeason(0);
    lookButtons($('shapes'), F.TREE_SHAPES, 'tree', 'shape');
    swatches($('leafColors'), LEAF_COLORS, 'tree');
    lookButtons($('treeSizes'), TREE_SIZES, 'tree', 'size');
    lookButtons(
      $('kinds'),
      Object.entries(F.ANIMALS).map(([id, k]) => ({ id, label: k.label })),
      'animal',
      'kind'
    );
    swatches($('animalColors'), ANIMAL_COLORS, 'animal');
    lookButtons(
      $('mushKinds'),
      Object.entries(F.MUSHROOMS).map(([id, k]) => ({ id, label: k.label })),
      'mushroom',
      'kind'
    );
    swatches($('mushColors'), MUSH_COLORS, 'mushroom');
    lookButtons($('mushSizes'), MUSH_SIZES, 'mushroom', 'size');
    lookButtons($('mushWhere'), MUSH_WHERE, 'mushroom', 'where');
    lookButtons($('animalSizes'), ANIMAL_SIZES, 'animal', 'size');
    iconButtons($('times'), TIMES, 'timeMode');
    iconButtons($('seasons'), SEASONS, 'season');
    iconButtons($('speeds'), SPEEDS, 'speed');

    for (const b of document.querySelectorAll('.mode')) {
      b.addEventListener('click', () => {
        state.mode = b.dataset.mode;
        refreshControls();
        $('panel').scrollTop = 0;
        save();
      });
    }
    $('add').addEventListener('click', (ev) => {
      bump(ev.currentTarget);
      if (state.mode === 'trees') addTree();
      else if (state.mode === 'mushrooms') addMushroom();
      else addAnimal();
    });
    $('remove').addEventListener('click', (ev) => {
      bump(ev.currentTarget);
      openPicker(removeChoices());
    });
    setupPicker();
    document.addEventListener('touchstart', () => {}, { passive: true }); // :active on iPhone

    setupDivider();
    applyPanelSize();
    $('hidePanel').addEventListener('click', () => setPanel(false));
    $('binos').addEventListener('click', (ev) => {
      bump(ev.currentTarget);
      if (look.mode === 'off' || look.mode === 'closing') startPick();
      else stopLook();
    });
    $('sound').addEventListener('click', (ev) => {
      bump(ev.currentTarget);
      state.sound = !state.sound;
      if (state.sound) Sound.chime();
      refreshControls();
      save();
    });
    $('showPanel').addEventListener('click', () => setPanel(true));
    const fsBtn = $('fullscreen');
    if (document.fullscreenEnabled) {
      fsBtn.addEventListener('click', () => {
        if (document.fullscreenElement) document.exitFullscreen();
        else document.documentElement.requestFullscreen().catch(() => {});
      });
    } else {
      fsBtn.hidden = true;
    }
    document.body.classList.toggle('watching', !state.panelOpen);

    resize();
    const treeLooks = Array.isArray(saved.trees) ? saved.trees : STARTER_TREES;
    trees = treeLooks.slice(0, MAX_TREES).map(makeTree);
    const hostIds = trees.map((t) => t.id);
    sortTrees();
    if (Array.isArray(saved.mushrooms)) {
      for (const l of saved.mushrooms.slice(0, MAX_MUSHROOMS)) {
        if (!F.MUSHROOMS[l.kind]) continue;
        const m = makeMushroom(l);
        Object.assign(m, { gx: l.gx, gy: l.gy, u: l.u, side: l.side || 1, dx: l.dx || 0, dy: l.dy || 0, top: !!l.top });
        if (l.host != null) {
          m.host = hostIds[l.host];
          if (m.host == null) continue;
        }
        mushrooms.push(m);
      }
    }
    if (!saved.mush) giftMushrooms();
    let animalLooks = Array.isArray(saved.animals) ? saved.animals : STARTER_ANIMALS;
    // Forests saved before the bears arrived get a bear family once.
    if (Array.isArray(saved.animals) && !saved.bears && !animalLooks.some((l) => l.kind === 'bear')) {
      animalLooks = animalLooks.concat(BEAR_FAMILY).slice(-MAX_ANIMALS);
    }
    animals = animalLooks.slice(0, MAX_ANIMALS).filter((l) => F.ANIMALS[l.kind]).map(makeAnimal);
    // Start everyone somewhere sensible: hiding behind trees, or on a branch.
    for (const a of animals) {
      if (kindOf(a).flies) {
        const free = freePerches(a);
        if (free.length) {
          const c = pick(free);
          const t = treeById(c.tree);
          a.perch = perchKey(t, c.i);
          a.st = 'perch';
          a.tree = t.id;
          a.perchI = c.i;
          a.timer = rand(2, 8);
          a.turnT = rand(1, 4);
          const p = perchPoint(t, c.i);
          a.x = p.x;
          a.y = p.y;
          a.facing = Math.random() < 0.5 ? -1 : 1;
          continue;
        }
        bringIn(a);
      } else {
        const options = liveTrees().filter((t) => fits(a, t));
        if (options.length) {
          const t = pick(options);
          a.st = 'hide';
          a.tree = t.id;
          a.timer = rand(0.3, 4);
          a.x = treeX(t);
          a.y = groundY - 1;
        } else {
          a.st = 'out';
          a.timer = rand(0, 3);
        }
      }
    }
    refreshControls();
    updateWakeLock();

    if (window.ResizeObserver) {
      new ResizeObserver(() => {
        resize();
        if (state.panelOpen) refreshControls();
      }).observe(canvas.parentElement);
    } else {
      window.addEventListener('resize', resize);
    }

    requestAnimationFrame((t) => {
      last = t;
      requestAnimationFrame(frame);
    });
  }

  init();

  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  }
})();
