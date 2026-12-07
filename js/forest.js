/*
 * Forest drawing: trees and animals.
 *
 * Trees are drawn in "tree units": the tree is 1 unit tall with its base at
 * (0, 0) and y growing downwards, so the top of a tree is near y = -1.
 *
 * Animals are drawn in "animal units": feet on the ground at (0, 0), facing
 * right, about 1 unit tall. The app scales and flips them.
 */
(function (global) {
  'use strict';

  const TAU = Math.PI * 2;

  // ---------- helpers ----------

  function hexToRgb(hex) {
    const m = /^rgb\((\d+),(\d+),(\d+)\)$/.exec(String(hex).replace(/\s/g, ''));
    if (m) return [+m[1], +m[2], +m[3]];
    let h = String(hex).replace('#', '');
    if (h.length === 3) h = h.split('').map((c) => c + c).join('');
    const n = parseInt(h, 16) || 0;
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  /** Lighter (amt > 0) or darker (amt < 0) version of a color. */
  function shade(hex, amt) {
    const [r, g, b] = hexToRgb(hex);
    const f = (c) => Math.round(amt < 0 ? c * (1 + amt) : c + (255 - c) * amt);
    return `rgb(${f(r)},${f(g)},${f(b)})`;
  }

  function seededRandom(seed) {
    let a = seed | 0;
    return function () {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function ell(ctx, x, y, rx, ry, rot, fill, line) {
    ctx.beginPath();
    ctx.ellipse(x, y, Math.abs(rx), Math.abs(ry), rot || 0, 0, TAU);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (line) {
      ctx.strokeStyle = line;
      ctx.stroke();
    }
  }

  function circ(ctx, x, y, r, fill, line) {
    ell(ctx, x, y, r, r, 0, fill, line);
  }

  function poly(ctx, pts, fill, line) {
    ctx.beginPath();
    ctx.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
    ctx.closePath();
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (line) {
      ctx.strokeStyle = line;
      ctx.stroke();
    }
  }

  function heart(ctx, x, y, r, color) {
    ctx.beginPath();
    ctx.moveTo(x, y + r * 0.9);
    ctx.bezierCurveTo(x - r * 1.6, y - r * 0.2, x - r * 0.6, y - r * 1.4, x, y - r * 0.5);
    ctx.bezierCurveTo(x + r * 0.6, y - r * 1.4, x + r * 1.6, y - r * 0.2, x, y + r * 0.9);
    ctx.fillStyle = color;
    ctx.fill();
  }

  // ---------- trees ----------

  const TREE_SHAPES = [
    { id: 'pine', label: 'Pine' },
    { id: 'round', label: 'Round' },
    { id: 'birch', label: 'Birch' },
    { id: 'tall', label: 'Tall' },
    { id: 'blossom', label: 'Blossom' },
    { id: 'bush', label: 'Bush' },
    { id: 'stump', label: 'Stump' },
  ];

  const TRUNK = '#8b5e3c';
  const TREE_LINE = 'rgba(40,30,20,0.28)';

  // How wide the trunk is at its narrowest (animals can hide behind this).
  const TRUNK_HALF = { pine: 0.05, round: 0.045, birch: 0.033, tall: 0.035, blossom: 0.045, bush: 0.12, stump: 0.44 };

  // Up to this height (0..1) the trunk shows below the leaves; shelf mushrooms grow there.
  const TRUNK_CLEAR = { pine: 0.1, round: 0.38, birch: 0.58, tall: 0.07, blossom: 0.38, bush: 0, stump: 0.8 };

  // The flat top of a stump, in tree units.
  const STUMP_TOP = { y: -0.84, rx: 0.42, ry: 0.12 };

  // Places a bird can sit, in tree units.
  const PERCHES = {
    pine: [[0, -1.0], [0.27, -0.3], [-0.2, -0.49]],
    round: [[0, -0.97], [0.21, -0.44]],
    birch: [[0, -1.02], [-0.16, -0.47]],
    tall: [[0, -1.0]],
    blossom: [[0, -0.95], [-0.21, -0.43]],
    bush: [[0.02, -0.97], [-0.4, -0.65]],
    stump: [[-0.18, -0.84], [0.2, -0.85]],
  };

  const PINE_TIERS = [0, 1, 2, 3].map((i) => ({ b: 0.1 + i * 0.19, t: 0.1 + i * 0.19 + 0.36, w: 0.36 - i * 0.075 }));
  const ROUND_BLOBS = [
    [0, -0.7, 0.27],
    [-0.2, -0.58, 0.19],
    [0.2, -0.58, 0.19],
    [-0.13, -0.83, 0.17],
    [0.14, -0.83, 0.17],
  ];

  /** Half-width of what the tree hides, at a height (0 = ground, 1 = top). */
  function coverHalf(shape, up) {
    const fromCircles = (blobs) => {
      let best = 0;
      for (const [cx, cy, r] of blobs) {
        const dy = -cy - up;
        if (Math.abs(dy) < r) best = Math.max(best, Math.abs(cx) + Math.sqrt(r * r - dy * dy));
      }
      return best;
    };
    switch (shape) {
      case 'pine': {
        let best = up < 0.14 ? 0.05 : 0;
        for (const t of PINE_TIERS) {
          if (up >= t.b - 0.02 && up <= t.t) best = Math.max(best, (t.w * (t.t - up)) / (t.t - t.b));
        }
        return best;
      }
      case 'round':
      case 'blossom': {
        const trunk = up < 0.46 ? 0.07 - (0.025 * up) / 0.45 : 0;
        return Math.max(trunk, fromCircles(ROUND_BLOBS));
      }
      case 'birch': {
        const trunk = up < 0.66 ? 0.04 - (0.01 * up) / 0.66 : 0;
        const dy = (up - 0.74) / 0.3;
        return Math.max(trunk, Math.abs(dy) < 1 ? 0.25 * Math.sqrt(1 - dy * dy) : 0);
      }
      case 'tall': {
        if (up < 0.08) return 0.035;
        const k = (up - 0.06) / 0.94;
        return k > 0 && k < 1 ? 0.17 * Math.pow(Math.sin(Math.PI * Math.pow(k, 0.85)), 0.8) : 0;
      }
      case 'stump': {
        if (up < 0.12) return 0.44 + (0.12 - up) * 1.2; // roots
        return up < 0.86 ? 0.44 : 0;
      }
      case 'bush': {
        if (up < 0.35) return 0.72;
        const dy = (up - 0.35) / 0.65;
        return dy < 1 ? 0.72 * Math.sqrt(1 - dy * dy) : 0;
      }
      default:
        return 0.05;
    }
  }

  function leafDots(ctx, rnd, n, x, y, rx, ry, color, r) {
    ctx.fillStyle = color;
    for (let i = 0; i < n; i++) {
      const a = rnd() * TAU;
      const d = Math.sqrt(rnd());
      ctx.beginPath();
      ctx.ellipse(x + Math.cos(a) * d * rx, y + Math.sin(a) * d * ry, r, r * 0.65, rnd() * TAU, 0, TAU);
      ctx.fill();
    }
  }

  function blobs(ctx, list, fill, grow, dy) {
    ctx.beginPath();
    for (const [x, y, r] of list) {
      ctx.moveTo(x + r + grow, y + (dy || 0));
      ctx.arc(x, y + (dy || 0), r + grow, 0, TAU);
    }
    ctx.fillStyle = fill;
    ctx.fill();
  }

  function trunkPath(ctx, bottomHalf, topHalf, top, bend) {
    ctx.beginPath();
    ctx.moveTo(-bottomHalf - 0.03, 0);
    ctx.quadraticCurveTo(-bottomHalf, -0.03, -bottomHalf + 0.005, -0.08);
    ctx.quadraticCurveTo(-topHalf + bend, top * 0.6, -topHalf + bend, top);
    ctx.lineTo(topHalf + bend, top);
    ctx.quadraticCurveTo(topHalf + bend, top * 0.6, bottomHalf - 0.005, -0.08);
    ctx.quadraticCurveTo(bottomHalf, -0.03, bottomHalf + 0.03, 0);
    ctx.closePath();
  }

  function barkLines(ctx, rnd, top, half) {
    ctx.strokeStyle = 'rgba(60,35,20,0.35)';
    ctx.lineWidth = 0.008;
    for (let i = 0; i < 4; i++) {
      const x = (rnd() - 0.5) * half * 1.2;
      const y0 = -0.05 - rnd() * (-top - 0.1);
      ctx.beginPath();
      ctx.moveTo(x, y0);
      ctx.quadraticCurveTo(x + 0.008, y0 - 0.04, x - 0.004, y0 - 0.08);
      ctx.stroke();
    }
  }

  function roundCanopy(ctx, tree, rnd) {
    const c = tree.color;
    blobs(ctx, ROUND_BLOBS, shade(c, -0.3), 0.012, 0.015);
    blobs(ctx, ROUND_BLOBS, c, 0);
    // A soft light side.
    ctx.save();
    blobs(ctx, ROUND_BLOBS, 'rgba(0,0,0,0)', 0);
    ctx.clip();
    ctx.fillStyle = shade(c, 0.18);
    ctx.beginPath();
    ctx.arc(-0.12, -0.86, 0.22, 0, TAU);
    ctx.fill();
    ctx.fillStyle = shade(c, -0.12);
    ctx.beginPath();
    ctx.arc(0.16, -0.42, 0.24, 0, TAU);
    ctx.fill();
    leafDots(ctx, rnd, 26, 0, -0.68, 0.36, 0.28, shade(c, 0.28), 0.018);
    leafDots(ctx, rnd, 18, 0.04, -0.62, 0.36, 0.26, shade(c, -0.22), 0.016);
    ctx.restore();
  }

  function flower(ctx, x, y, r, petal, middle) {
    ctx.fillStyle = petal;
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU;
      ctx.beginPath();
      ctx.arc(x + Math.cos(a) * r * 0.6, y + Math.sin(a) * r * 0.6, r * 0.5, 0, TAU);
      ctx.fill();
    }
    ctx.fillStyle = middle;
    ctx.beginPath();
    ctx.arc(x, y, r * 0.35, 0, TAU);
    ctx.fill();
  }

  /** Draw a tree with its base at (0, 0), 1 unit tall. */
  // ----- seasons: snow on the leaves, spring flowers -----

  const SNOW = '#f7fbff';
  const SNOW_LINE = 'rgba(120,150,180,0.4)';

  function topOfBlobs(list, x) {
    let best = Infinity;
    for (const [cx, cy, r] of list) {
      const dx = x - cx;
      if (Math.abs(dx) < r) best = Math.min(best, cy - Math.sqrt(r * r - dx * dx));
    }
    return best;
  }

  /** A soft layer of snow along the top of a bumpy canopy. */
  function snowOnBlobs(ctx, list, amt) {
    if (amt <= 0.01) return;
    let x0 = Infinity;
    let x1 = -Infinity;
    for (const [cx, , r] of list) {
      x0 = Math.min(x0, cx - r);
      x1 = Math.max(x1, cx + r);
    }
    const n = 48;
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const x = x0 + ((x1 - x0) * i) / n;
      const y = topOfBlobs(list, x);
      if (isFinite(y)) pts.push([x, y]);
    }
    if (pts.length < 3) return;
    ctx.save();
    ctx.globalAlpha *= amt;
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y - 0.006) : ctx.moveTo(x, y - 0.006)));
    for (let i = pts.length - 1; i >= 0; i--) {
      const [x, y] = pts[i];
      const a = pts[Math.max(0, i - 1)];
      const b = pts[Math.min(pts.length - 1, i + 1)];
      const slope = Math.abs((b[1] - a[1]) / (b[0] - a[0] || 1));
      const depth = 0.065 * (1 + 0.35 * Math.sin(x * 55)) * Math.max(0, 1 - slope * 0.55);
      ctx.lineTo(x, y + depth);
    }
    ctx.closePath();
    ctx.fillStyle = SNOW;
    ctx.fill();
    ctx.strokeStyle = SNOW_LINE;
    ctx.lineWidth = 0.008;
    ctx.stroke();
    ctx.restore();
  }

  function bloomOnBlobs(ctx, list, amt, seed, n) {
    if (amt <= 0.01) return;
    const rnd = seededRandom(seed + 77);
    ctx.save();
    ctx.globalAlpha *= amt;
    for (let i = 0; i < n; i++) {
      const [cx, cy, r] = list[Math.floor(rnd() * list.length)];
      const a = rnd() * TAU;
      const d = Math.sqrt(rnd()) * r * 0.8;
      flower(ctx, cx + Math.cos(a) * d, cy + Math.sin(a) * d, 0.024, rnd() < 0.5 ? '#ffffff' : '#ffc8dd', '#ffd166');
    }
    ctx.restore();
  }

  // ----- bare branches (fall and winter) -----

  /**
   * Draw bare branches growing from (x, y) and return the twig tips.
   * b: { x, y, angles, len, w, depth, spread, color }
   */
  function bareBranches(ctx, tree, b, snow) {
    const rnd = seededRandom((tree.seed || 1) + 11);
    const tips = [];
    ctx.lineCap = 'round';
    const seg = (x, y, a, len, w, d) => {
      const bend = (rnd() - 0.5) * 0.5;
      const ex = x + Math.sin(a) * len;
      const ey = y - Math.cos(a) * len;
      const cx = x + Math.sin(a + bend) * len * 0.5;
      const cy = y - Math.cos(a + bend) * len * 0.5;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(cx, cy, ex, ey);
      ctx.strokeStyle = b.color;
      ctx.lineWidth = w;
      ctx.stroke();
      if (snow > 0.01 && Math.abs(Math.sin(a)) > 0.2) {
        // A little line of snow on top of the more level branches.
        ctx.save();
        ctx.globalAlpha *= snow;
        ctx.translate(0, -w * 0.5);
        ctx.strokeStyle = SNOW;
        ctx.lineWidth = Math.max(w * 0.85, 0.012);
        ctx.stroke();
        ctx.restore();
      }
      if (d > 1) {
        const n = 2 + (rnd() < 0.4 ? 1 : 0);
        for (let k = 0; k < n; k++) {
          const na = a + (k - (n - 1) / 2) * b.spread + (rnd() - 0.5) * 0.25;
          seg(ex, ey, na, len * (0.62 + rnd() * 0.15), w * 0.62, d - 1);
        }
      } else {
        tips.push([ex, ey]);
      }
    };
    for (const a of b.angles) seg(b.x, b.y, a + (rnd() - 0.5) * 0.15, b.len * (0.9 + rnd() * 0.2), b.w, b.depth);
    ctx.lineWidth = 0.012;
    return tips;
  }

  /** Little blossoms on the bare twigs at the start of spring. */
  function tipBlooms(ctx, tree, tips, amt) {
    if (amt <= 0.01 || !tips.length) return;
    const rnd = seededRandom((tree.seed || 1) + 13);
    ctx.save();
    ctx.globalAlpha *= amt;
    for (const [x, y] of tips) {
      if (rnd() < 0.3) continue;
      flower(ctx, x, y, 0.022, rnd() < 0.5 ? '#ffffff' : '#ffc8dd', '#ffd166');
    }
    ctx.restore();
  }

  /**
   * Draw the leaves (fn) with only some of them left: leaves 1 = all, 0 = none.
   * They go in patches, so the branches show through as they fall.
   */
  function withLeaves(ctx, tree, list, leaves, fn) {
    if (leaves >= 0.999) return fn();
    if (leaves <= 0.001) return;
    const rnd = seededRandom((tree.seed || 1) + 31);
    let x0 = Infinity;
    let x1 = -Infinity;
    let y0 = Infinity;
    let y1 = -Infinity;
    for (const [cx, cy, r] of list) {
      x0 = Math.min(x0, cx - r);
      x1 = Math.max(x1, cx + r);
      y0 = Math.min(y0, cy - r);
      y1 = Math.max(y1, cy + r);
    }
    const inside = (x, y) => list.some(([cx, cy, r]) => (x - cx) ** 2 + (y - cy) ** 2 < r * r);
    const N = 36;
    const r = Math.max(0.07, Math.sqrt(((x1 - x0) * (y1 - y0)) / N) * 0.62);
    const pts = [];
    for (let tries = 0; pts.length < N && tries < 600; tries++) {
      const x = x0 + rnd() * (x1 - x0);
      const y = y0 + rnd() * (y1 - y0);
      if (inside(x, y)) pts.push([x, y]);
    }
    // The leaves that are left, in soft round clumps.
    const n = leaves * pts.length;
    const clumps = [];
    for (let i = 0; i < Math.ceil(n); i++) {
      const k = i < Math.floor(n) ? 1 : n - Math.floor(n);
      clumps.push([pts[i][0], pts[i][1], r * 0.8 * (0.5 + 0.5 * k)]);
    }
    if (!clumps.length) return;
    const c = tree.color;
    blobs(ctx, clumps, shade(c, -0.3), 0.012, 0.012);
    blobs(ctx, clumps, c, 0);
    const dots = seededRandom((tree.seed || 1) + 41);
    for (const [x, y, cr] of clumps) {
      circ(ctx, x - cr * 0.3, y - cr * 0.3, cr * 0.35, shade(c, 0.2));
      if (dots() < 0.7) circ(ctx, x + cr * 0.25, y + cr * 0.2, cr * 0.12, shade(c, -0.18));
      if (tree.shape === 'blossom') flower(ctx, x, y - cr * 0.1, 0.028, shade(c, 0.55), '#ffd166');
    }
    snowOnBlobs(ctx, clumps, tree.snow || 0);
  }

  const TALL_BLOBS = [[0, -0.2, 0.13], [0, -0.38, 0.17], [0, -0.58, 0.17], [0, -0.76, 0.13], [0, -0.9, 0.08]];

  function drawTreeUnits(ctx, tree) {
    const snow = tree.snow || 0;
    const bloom = tree.bloom || 0;
    const leaves = tree.leaves == null ? 1 : tree.leaves;
    const rnd = seededRandom(tree.seed || 1);
    const c = tree.color;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.lineWidth = 0.012;

    switch (tree.shape) {
      case 'pine': {
        ctx.fillStyle = TRUNK;
        trunkPath(ctx, 0.055, 0.05, -0.16, 0);
        ctx.fill();
        ctx.strokeStyle = TREE_LINE;
        ctx.stroke();
        for (const t of PINE_TIERS) {
          const yb = -t.b;
          const yt = -t.t;
          const path = () => {
            ctx.beginPath();
            ctx.moveTo(0, yt);
            ctx.quadraticCurveTo(t.w * 0.35, yt + (yb - yt) * 0.55, t.w, yb);
            // Soft scalloped bottom edge.
            const n = 4;
            for (let i = 0; i < n; i++) {
              const x0 = t.w - (2 * t.w * i) / n;
              const x1 = t.w - (2 * t.w * (i + 1)) / n;
              ctx.quadraticCurveTo((x0 + x1) / 2, yb + 0.045, x1, yb);
            }
            ctx.quadraticCurveTo(-t.w * 0.35, yt + (yb - yt) * 0.55, 0, yt);
            ctx.closePath();
          };
          path();
          const g = ctx.createLinearGradient(-t.w, 0, t.w, 0);
          g.addColorStop(0, shade(c, 0.15));
          g.addColorStop(0.55, c);
          g.addColorStop(1, shade(c, -0.25));
          ctx.fillStyle = g;
          ctx.fill();
          ctx.strokeStyle = TREE_LINE;
          ctx.stroke();
          // Little needle strokes.
          ctx.save();
          path();
          ctx.clip();
          ctx.strokeStyle = shade(c, -0.3);
          ctx.lineWidth = 0.008;
          for (let i = 0; i < 7; i++) {
            const x = (rnd() - 0.5) * t.w * 1.4;
            const y = yb - rnd() * (yb - yt) * 0.5;
            ctx.beginPath();
            ctx.moveTo(x, y - 0.04);
            ctx.lineTo(x + 0.012, y);
            ctx.stroke();
          }
          ctx.restore();
        }
        if (snow > 0.01) {
          ctx.save();
          ctx.globalAlpha *= snow;
          for (const t of PINE_TIERS) {
            const yb = -t.b;
            const yt = -t.t;
            const q = (s) => [
              2 * (1 - s) * s * t.w * 0.35 + s * s * t.w,
              (1 - s) * (1 - s) * yt + 2 * (1 - s) * s * (yt + (yb - yt) * 0.55) + s * s * yb,
            ];
            const [rx, ry] = q(0.5);
            ctx.beginPath();
            ctx.moveTo(0, yt - 0.008);
            ctx.quadraticCurveTo(t.w * 0.2, yt + (ry - yt) * 0.5, rx + 0.01, ry);
            const n = 3;
            for (let i = 0; i < n; i++) {
              const x0 = rx - (2 * rx * i) / n;
              const x1 = rx - (2 * rx * (i + 1)) / n;
              ctx.quadraticCurveTo((x0 + x1) / 2, ry + 0.04, x1, ry - (i % 2 ? 0 : 0.008));
            }
            ctx.quadraticCurveTo(-t.w * 0.2, yt + (ry - yt) * 0.5, 0, yt - 0.008);
            ctx.closePath();
            ctx.fillStyle = SNOW;
            ctx.fill();
            ctx.strokeStyle = SNOW_LINE;
            ctx.lineWidth = 0.008;
            ctx.stroke();
          }
          ctx.restore();
        }
        break;
      }

      case 'round':
      case 'blossom': {
        const blossom = tree.shape === 'blossom';
        ctx.fillStyle = blossom ? '#7a5240' : TRUNK;
        trunkPath(ctx, 0.07, 0.045, -0.6, blossom ? 0.015 : 0);
        ctx.fill();
        ctx.strokeStyle = TREE_LINE;
        ctx.stroke();
        barkLines(ctx, rnd, -0.45, 0.1);
        // A branch for birds to sit on.
        const bx = blossom ? -1 : 1;
        ctx.strokeStyle = blossom ? '#7a5240' : TRUNK;
        ctx.lineWidth = 0.03;
        ctx.beginPath();
        ctx.moveTo(0.02 * bx, -0.36);
        ctx.quadraticCurveTo(0.12 * bx, -0.4, 0.24 * bx, -0.435);
        ctx.stroke();
        if (leaves > 0.3) circ(ctx, 0.25 * bx, -0.45, 0.03, c);
        ctx.lineWidth = 0.012;
        const tips =
          leaves < 0.999
            ? bareBranches(ctx, tree, { x: 0, y: -0.4, angles: [-0.8, -0.3, 0.2, 0.7], len: 0.24, w: 0.042, depth: 4, spread: 0.5, color: blossom ? '#7a5240' : TRUNK }, snow)
            : [];
        withLeaves(ctx, tree, ROUND_BLOBS, leaves, () => {
        roundCanopy(ctx, tree, rnd);
        if (!blossom) bloomOnBlobs(ctx, ROUND_BLOBS, bloom, tree.seed || 1, 16);
        if (blossom) {
          const petal = shade(c, 0.55);
          for (let i = 0; i < 26; i++) {
            const a = rnd() * TAU;
            const d = Math.sqrt(rnd());
            flower(ctx, Math.cos(a) * d * 0.33, -0.68 + Math.sin(a) * d * 0.26, 0.03, petal, '#ffd166');
          }
          bloomOnBlobs(ctx, ROUND_BLOBS, bloom, tree.seed || 1, 12);
        }
        snowOnBlobs(ctx, ROUND_BLOBS, snow);
        });
        tipBlooms(ctx, tree, tips, bloom * (1 - leaves));
        break;
      }

      case 'birch': {
        // White trunk with dark marks.
        ctx.fillStyle = '#f4f1ea';
        trunkPath(ctx, 0.045, 0.032, -0.82, 0);
        ctx.fill();
        ctx.strokeStyle = 'rgba(60,50,40,0.35)';
        ctx.stroke();
        ctx.fillStyle = '#3d3a36';
        for (let i = 0; i < 9; i++) {
          const y = -0.06 - rnd() * 0.6;
          const x = (rnd() - 0.5) * 0.05;
          ctx.beginPath();
          ctx.ellipse(x, y, 0.012 + rnd() * 0.012, 0.0045, 0, 0, TAU);
          ctx.fill();
        }
        ctx.strokeStyle = '#d9d2c4';
        ctx.lineWidth = 0.018;
        ctx.beginPath();
        ctx.moveTo(-0.01, -0.42);
        ctx.quadraticCurveTo(-0.09, -0.45, -0.17, -0.46);
        ctx.stroke();
        ctx.lineWidth = 0.012;
        const tips =
          leaves < 0.999
            ? bareBranches(ctx, tree, { x: 0, y: -0.6, angles: [-0.75, -0.3, 0.1, 0.5, 0.85], len: 0.16, w: 0.024, depth: 4, spread: 0.45, color: '#d9d2c4' }, snow)
            : [];
        // Light, airy leaves.
        const blobList = [];
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * TAU + rnd() * 0.3;
          blobList.push([Math.cos(a) * 0.15, -0.74 + Math.sin(a) * 0.19, 0.09 + rnd() * 0.03]);
        }
        blobList.push([0, -0.74, 0.17]);
        withLeaves(ctx, tree, blobList, leaves, () => {
        blobs(ctx, blobList, shade(c, -0.25), 0.01, 0.012);
        blobs(ctx, blobList, c, 0);
        ctx.save();
        blobs(ctx, blobList, 'rgba(0,0,0,0)', 0);
        ctx.clip();
        leafDots(ctx, rnd, 30, 0, -0.74, 0.26, 0.31, shade(c, 0.3), 0.02);
        leafDots(ctx, rnd, 16, 0.05, -0.7, 0.26, 0.3, shade(c, -0.2), 0.018);
        ctx.restore();
        bloomOnBlobs(ctx, blobList, bloom, tree.seed || 1, 14);
        snowOnBlobs(ctx, blobList, snow);
        });
        tipBlooms(ctx, tree, tips, bloom * (1 - leaves));
        break;
      }

      case 'tall': {
        ctx.fillStyle = TRUNK;
        trunkPath(ctx, 0.04, 0.035, -0.12, 0);
        ctx.fill();
        ctx.strokeStyle = TREE_LINE;
        ctx.stroke();
        const tips =
          leaves < 0.999
            ? bareBranches(ctx, tree, { x: 0, y: -0.1, angles: [-0.1, 0.02, 0.12], len: 0.3, w: 0.03, depth: 3, spread: 0.22, color: TRUNK }, snow)
            : [];
        withLeaves(ctx, tree, TALL_BLOBS, leaves, () => {
        const path = () => {
          ctx.beginPath();
          ctx.moveTo(0, -1);
          ctx.bezierCurveTo(0.1, -0.85, 0.2, -0.55, 0.17, -0.3);
          ctx.bezierCurveTo(0.15, -0.12, 0.06, -0.06, 0, -0.06);
          ctx.bezierCurveTo(-0.06, -0.06, -0.15, -0.12, -0.17, -0.3);
          ctx.bezierCurveTo(-0.2, -0.55, -0.1, -0.85, 0, -1);
          ctx.closePath();
        };
        path();
        const g = ctx.createLinearGradient(-0.17, 0, 0.17, 0);
        g.addColorStop(0, shade(c, 0.18));
        g.addColorStop(0.5, c);
        g.addColorStop(1, shade(c, -0.28));
        ctx.fillStyle = g;
        ctx.fill();
        ctx.strokeStyle = TREE_LINE;
        ctx.stroke();
        ctx.save();
        path();
        ctx.clip();
        ctx.strokeStyle = shade(c, -0.25);
        ctx.lineWidth = 0.01;
        for (let i = 0; i < 9; i++) {
          const y = -0.15 - i * 0.085;
          ctx.beginPath();
          ctx.moveTo(-0.12, y);
          ctx.quadraticCurveTo(0, y + 0.04, 0.12, y);
          ctx.stroke();
        }
        if (bloom > 0.01) {
          const r2 = seededRandom((tree.seed || 1) + 77);
          ctx.globalAlpha *= bloom;
          for (let i = 0; i < 12; i++) {
            const y = -0.2 - r2() * 0.7;
            const half = 0.15 * Math.sin(Math.PI * ((-y - 0.06) / 0.94));
            flower(ctx, (r2() - 0.5) * 1.6 * half, y, 0.022, r2() < 0.5 ? '#ffffff' : '#ffc8dd', '#ffd166');
          }
          ctx.globalAlpha /= bloom;
        }
        if (snow > 0.01) {
          ctx.globalAlpha *= snow;
          ctx.beginPath();
          ctx.moveTo(-0.3, -1.1);
          ctx.lineTo(0.3, -1.1);
          ctx.lineTo(0.3, -0.74);
          for (let i = 0; i < 4; i++) ctx.quadraticCurveTo(0.225 - i * 0.15, -0.68 - (i % 2) * 0.05, 0.15 - i * 0.15, -0.73);
          ctx.closePath();
          ctx.fillStyle = SNOW;
          ctx.fill();
          ctx.globalAlpha /= snow;
        }
        ctx.restore();
        });
        tipBlooms(ctx, tree, tips, bloom * (1 - leaves));
        break;
      }

      case 'stump': {
        const T = STUMP_TOP;
        // Roots.
        ctx.fillStyle = shade(TRUNK, -0.08);
        ctx.strokeStyle = TREE_LINE;
        for (const sx of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(sx * 0.3, -0.3);
          ctx.quadraticCurveTo(sx * 0.48, -0.08, sx * 0.64, 0.01);
          ctx.lineTo(sx * 0.3, 0.02);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
        // Body: a short, wide piece of trunk.
        ctx.beginPath();
        ctx.moveTo(-0.46, 0.02);
        ctx.quadraticCurveTo(-0.4, -0.4, -T.rx, T.y);
        ctx.lineTo(T.rx, T.y);
        ctx.quadraticCurveTo(0.4, -0.4, 0.46, 0.02);
        ctx.closePath();
        const g = ctx.createLinearGradient(-0.46, 0, 0.46, 0);
        g.addColorStop(0, shade(TRUNK, 0.12));
        g.addColorStop(0.6, TRUNK);
        g.addColorStop(1, shade(TRUNK, -0.3));
        ctx.fillStyle = g;
        ctx.fill();
        ctx.stroke();
        // Bark lines.
        ctx.strokeStyle = shade(TRUNK, -0.35);
        ctx.lineWidth = 0.018;
        for (let i = 0; i < 6; i++) {
          const x = -0.33 + i * 0.13 + (rnd() - 0.5) * 0.04;
          const y0 = -0.1 - rnd() * 0.15;
          ctx.beginPath();
          ctx.moveTo(x, y0);
          ctx.quadraticCurveTo(x + (rnd() - 0.5) * 0.06, y0 - 0.3, x + (rnd() - 0.5) * 0.04, y0 - 0.45 - rnd() * 0.12);
          ctx.stroke();
        }
        ctx.lineWidth = 0.012;
        // The cut top, with its rings.
        ell(ctx, 0, T.y, T.rx, T.ry, 0, '#e8c497', TREE_LINE);
        ctx.strokeStyle = 'rgba(150,100,60,0.55)';
        for (const k of [0.75, 0.5, 0.26]) {
          ctx.beginPath();
          ctx.ellipse(0.02, T.y, T.rx * k, T.ry * k, 0, 0, TAU);
          ctx.stroke();
        }
        circ(ctx, 0.02, T.y, 0.02, 'rgba(150,100,60,0.6)');
        // Moss, in the chosen leaf color.
        for (const [x, y, r] of [[-0.4, -0.04, 0.11], [-0.24, 0.0, 0.08], [0.44, -0.01, 0.08], [-0.3, -0.83, 0.08]]) {
          ell(ctx, x, y, r * 1.3, r * 0.6, 0, c, TREE_LINE);
          ell(ctx, x - r * 0.3, y - r * 0.2, r * 0.5, r * 0.22, 0, shade(c, 0.3));
        }
        if (snow > 0.01) {
          ctx.save();
          ctx.globalAlpha *= snow;
          ctx.beginPath();
          ctx.ellipse(0, T.y - 0.03, T.rx + 0.03, T.ry + 0.04, 0, Math.PI, TAU);
          ctx.bezierCurveTo(T.rx, T.y + 0.12, T.rx * 0.4, T.y + 0.06, 0, T.y + T.ry + 0.02);
          ctx.bezierCurveTo(-T.rx * 0.5, T.y + 0.16, -T.rx, T.y + 0.07, -T.rx - 0.03, T.y - 0.03);
          ctx.closePath();
          ctx.fillStyle = SNOW;
          ctx.fill();
          ctx.strokeStyle = SNOW_LINE;
          ctx.lineWidth = 0.008;
          ctx.stroke();
          ctx.restore();
        }
        break;
      }

      case 'bush': {
        const list = [
          [-0.42, -0.3, 0.3],
          [0.42, -0.3, 0.3],
          [-0.22, -0.52, 0.34],
          [0.2, -0.55, 0.36],
          [0, -0.3, 0.32],
        ];
        const tips =
          leaves < 0.999
            ? bareBranches(ctx, tree, { x: 0, y: 0, angles: [-1.1, -0.65, -0.2, 0.2, 0.65, 1.1], len: 0.4, w: 0.05, depth: 3, spread: 0.5, color: '#6b4a33' }, snow)
            : [];
        withLeaves(ctx, tree, list, leaves, () => {
        blobs(ctx, list, shade(c, -0.3), 0.012, 0.012);
        blobs(ctx, list, c, 0);
        ctx.save();
        blobs(ctx, list, 'rgba(0,0,0,0)', 0);
        ctx.clip();
        ctx.fillStyle = shade(c, -0.15);
        ctx.fillRect(-1, -0.14, 2, 0.2);
        leafDots(ctx, rnd, 30, 0, -0.45, 0.65, 0.4, shade(c, 0.28), 0.035);
        ctx.restore();
        // Berries.
        for (let i = 0; i < 9; i++) {
          const x = (rnd() - 0.5) * 1.1;
          const y = -0.2 - rnd() * 0.55;
          if (coverHalf('bush', -y) < Math.abs(x) + 0.05) continue;
          circ(ctx, x, y, 0.04, '#e63946');
          circ(ctx, x - 0.012, y - 0.012, 0.012, 'rgba(255,255,255,0.7)');
        }
        bloomOnBlobs(ctx, list, bloom, tree.seed || 1, 10);
        snowOnBlobs(ctx, list, snow);
        });
        tipBlooms(ctx, tree, tips, bloom * (1 - leaves));
        break;
      }
    }
  }

  // ---------- mushrooms ----------

  const MUSHROOMS = {
    toadstool: { label: 'Toadstool', main: '#e63946' },
    button: { label: 'Button', main: '#c9a27e' },
    tall: { label: 'Tall', main: '#d6a35c' },
    shelf: { label: 'Shelf', main: '#e0913f' },
    glowing: { label: 'Glowing', main: '#5fd8c8', glows: true },
  };
  const STEM = '#f6ecdc';
  const MLINE = 'rgba(70,40,30,0.35)';

  /** One mushroom cap on a stem, standing at (0,0), in units of the cap radius. */
  function capAndStem(ctx, col, stemH, stemW, capW, capH, spots, bell) {
    // Stem.
    ctx.beginPath();
    ctx.moveTo(-stemW * 0.55, 0);
    ctx.quadraticCurveTo(-stemW * 0.4, -stemH * 0.5, -stemW * 0.5, -stemH);
    ctx.lineTo(stemW * 0.5, -stemH);
    ctx.quadraticCurveTo(stemW * 0.4, -stemH * 0.5, stemW * 0.55, 0);
    ctx.closePath();
    ctx.fillStyle = STEM;
    ctx.fill();
    ctx.strokeStyle = MLINE;
    ctx.stroke();
    // Underside.
    ell(ctx, 0, -stemH, capW * 0.9, capH * 0.18, 0, shade(col, -0.35));
    // Cap.
    ctx.beginPath();
    ctx.moveTo(-capW, -stemH);
    if (bell) {
      ctx.quadraticCurveTo(-capW * 0.9, -stemH - capH * 0.9, 0, -stemH - capH);
      ctx.quadraticCurveTo(capW * 0.9, -stemH - capH * 0.9, capW, -stemH);
    } else {
      ctx.bezierCurveTo(-capW, -stemH - capH * 1.33, capW, -stemH - capH * 1.33, capW, -stemH);
    }
    ctx.quadraticCurveTo(0, -stemH + capH * 0.18, -capW, -stemH);
    ctx.closePath();
    const g = ctx.createLinearGradient(-capW, -stemH - capH, capW, -stemH);
    g.addColorStop(0, shade(col, 0.25));
    g.addColorStop(1, shade(col, -0.15));
    ctx.fillStyle = g;
    ctx.fill();
    ctx.stroke();
    if (spots) {
      for (const [x, y, r] of spots) circ(ctx, x * capW, -stemH - y * capH, r * capW, 'rgba(255,255,255,0.92)');
    }
    // Shine.
    ell(ctx, -capW * 0.38, -stemH - capH * 0.62, capW * 0.2, capH * 0.12, -0.5, 'rgba(255,255,255,0.35)');
  }

  /**
   * Draw a mushroom standing at (x, y), cap radius `size` pixels.
   * opts: side (shelf grows out to that side), squash (0..1 boing), glow (0..1 for glowing ones at night).
   */
  function drawMushroom(ctx, m, x, y, size, opts) {
    const o = opts || {};
    const k = MUSHROOMS[m.kind] || MUSHROOMS.toadstool;
    const col = m.color && m.color !== 'natural' ? m.color : k.main;
    ctx.save();
    ctx.translate(x, y);
    const sq = o.squash || 0;
    ctx.scale(size * (1 + sq * 0.18), size * (1 - sq * 0.22));
    ctx.lineWidth = 0.08;
    ctx.lineJoin = 'round';
    switch (m.kind) {
      case 'button':
        capAndStem(ctx, col, 0.55, 0.5, 0.85, 0.62, [[-0.3, 0.55, 0.07], [0.25, 0.7, 0.06], [0.45, 0.35, 0.05]].map(([a, b, r]) => [a, b, r]), false);
        break;
      case 'tall':
        ctx.save();
        ctx.rotate(-0.08);
        capAndStem(ctx, col, 1.9, 0.3, 0.62, 0.75, null, true);
        ctx.restore();
        break;
      case 'shelf': {
        // Brackets growing out of a trunk, sticking out to one side.
        const s = o.side || 1;
        ctx.scale(s, 1);
        for (const [dy, w, h] of [[0.85, 0.95, 0.55], [0, 1.3, 0.7]]) {
          const shelf = () => {
            ctx.beginPath();
            ctx.moveTo(0, -dy - h);
            ctx.ellipse(0, -dy, w, h, 0, -Math.PI / 2, 0);
            ctx.ellipse(0, -dy, w, h * 0.3, 0, 0, Math.PI / 2);
            ctx.closePath();
          };
          shelf();
          const g = ctx.createLinearGradient(0, -dy - h, 0, -dy + h * 0.3);
          g.addColorStop(0, shade(col, 0.2));
          g.addColorStop(1, shade(col, -0.2));
          ctx.fillStyle = g;
          ctx.fill();
          ctx.strokeStyle = MLINE;
          ctx.stroke();
          // Growth rings and a pale rim.
          ctx.save();
          shelf();
          ctx.clip();
          ctx.strokeStyle = shade(col, -0.25);
          ctx.lineWidth = 0.05;
          for (const k of [0.45, 0.72]) {
            ctx.beginPath();
            ctx.ellipse(0, -dy, w * k, h * k, 0, -Math.PI / 2, 0);
            ctx.stroke();
          }
          ctx.restore();
          ctx.beginPath();
          ctx.ellipse(0, -dy, w * 0.97, h * 0.25, 0, 0, Math.PI / 2);
          ctx.strokeStyle = shade(col, 0.55);
          ctx.lineWidth = 0.1;
          ctx.stroke();
          ctx.lineWidth = 0.08;
        }
        break;
      }
      case 'glowing': {
        // A little cluster of three.
        const glow = o.glow || 0;
        const parts = [[-0.55, 0.8, -0.18], [0.5, 0.65, 0.2], [0, 1, 0]];
        if (glow > 0) {
          const gr = ctx.createRadialGradient(0, -1.2, 0.2, 0, -1.2, 2.6);
          gr.addColorStop(0, `rgba(170,255,240,${(0.55 * glow).toFixed(3)})`);
          gr.addColorStop(1, 'rgba(170,255,240,0)');
          ctx.fillStyle = gr;
          ctx.fillRect(-2.6, -3.8, 5.2, 5.2);
        }
        for (const [dx, sc, rot] of parts) {
          ctx.save();
          ctx.translate(dx, 0);
          ctx.rotate(rot);
          ctx.scale(sc, sc);
          capAndStem(ctx, glow > 0 ? shade(col, 0.35 * glow) : col, 1.2, 0.32, 0.6, 0.6, [[-0.2, 0.55, 0.1], [0.3, 0.4, 0.08]], true);
          ctx.restore();
        }
        break;
      }
      default:
        capAndStem(ctx, col, 0.9, 0.62, 1, 0.8, [[-0.45, 0.5, 0.13], [0.1, 0.78, 0.15], [0.55, 0.42, 0.1], [-0.1, 0.35, 0.08]], false);
    }
    ctx.restore();
  }

  // ---------- snowmen ----------

  const SCARVES = ['#e63946', '#4d96ff', '#2a9d8f', '#ff70a6', '#ffb703', '#8e7dbe'];

  /**
   * A snowman standing at (x, y), `size` pixels tall.
   * o: seed (looks), build (0..1: balls are rolled one by one, then dressed),
   *    melt (0..1), wiggle (0..1), hop (0..1, the hat hops), facing (1 or -1).
   */
  function drawSnowman(ctx, x, y, size, o) {
    const rnd = seededRandom(o.seed || 1);
    const scarf = SCARVES[Math.floor(rnd() * SCARVES.length)];
    const topHat = rnd() < 0.5;
    const hatColor = SCARVES[Math.floor(rnd() * SCARVES.length)];
    const build = o.build == null ? 1 : o.build;
    const melt = o.melt || 0;
    const ball = (k) => Math.max(0, Math.min(1, build * 3.3 - k));
    const dressed = Math.max(0, Math.min(1, (build - 0.9) * 10)) * (1 - Math.min(1, melt * 2.5));
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size * (o.facing || 1), size);
    // A puddle of snow (bigger as it melts).
    ell(ctx, 0, 0, 0.26 + melt * 0.18, 0.05 + melt * 0.02, 0, 'rgba(235,243,250,0.95)');
    ctx.rotate(Math.sin((o.t || 0) * 16) * (o.wiggle || 0) * 0.12);
    ctx.scale(1 + melt * 0.3, 1 - melt * 0.8);
    ctx.lineWidth = 0.012;
    const snowBall = (cy, r, k) => {
      if (k <= 0) return;
      const rr = r * (0.3 + 0.7 * k);
      const g = ctx.createRadialGradient(-rr * 0.35, cy - rr * 0.4, rr * 0.1, 0, cy, rr);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(1, '#d9e6f0');
      ell(ctx, 0, cy + (r - rr), rr, rr * 0.96, 0, g, 'rgba(110,140,170,0.45)');
    };
    snowBall(-0.2, 0.21, ball(0));
    // Stick arms go in before the middle ball covers their ends.
    if (dressed > 0) {
      ctx.save();
      ctx.globalAlpha *= dressed;
      ctx.strokeStyle = '#6b4a33';
      ctx.lineCap = 'round';
      ctx.lineWidth = 0.022;
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(s * 0.08, -0.55);
        ctx.lineTo(s * 0.3, -0.68 + (o.wiggle || 0) * Math.sin((o.t || 0) * 20) * 0.04 * s);
        ctx.moveTo(s * 0.24, -0.645);
        ctx.lineTo(s * 0.29, -0.6);
        ctx.moveTo(s * 0.24, -0.645);
        ctx.lineTo(s * 0.27, -0.71);
        ctx.stroke();
      }
      ctx.restore();
    }
    snowBall(-0.53, 0.16, ball(1));
    snowBall(-0.78, 0.12, ball(2));
    if (dressed > 0) {
      ctx.save();
      ctx.globalAlpha *= dressed;
      // Buttons.
      for (const by of [-0.46, -0.54, -0.62]) circ(ctx, 0, by, 0.016, '#3a3a40');
      // Scarf.
      ctx.fillStyle = scarf;
      ctx.beginPath();
      ctx.ellipse(0, -0.67, 0.12, 0.035, 0, 0, TAU);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-0.06, -0.67);
      ctx.lineTo(-0.1, -0.52);
      ctx.lineTo(-0.04, -0.52);
      ctx.lineTo(-0.01, -0.66);
      ctx.fill();
      ctx.strokeStyle = shade(scarf, -0.3);
      ctx.lineWidth = 0.008;
      for (const sx of [-0.09, -0.07, -0.05]) {
        ctx.beginPath();
        ctx.moveTo(sx, -0.53);
        ctx.lineTo(sx + 0.003, -0.5);
        ctx.stroke();
      }
      // Face: coal eyes and smile, carrot nose.
      circ(ctx, -0.04, -0.81, 0.016, '#2b2b30');
      circ(ctx, 0.045, -0.81, 0.016, '#2b2b30');
      for (let i = 0; i < 5; i++) {
        const a = Math.PI * (0.25 + i * 0.125);
        circ(ctx, Math.cos(a) * 0.06, -0.77 + Math.sin(a) * 0.04, 0.009, '#2b2b30');
      }
      ctx.fillStyle = '#f77f00';
      ctx.beginPath();
      ctx.moveTo(0.005, -0.79);
      ctx.lineTo(0.13, -0.775);
      ctx.lineTo(0.005, -0.765);
      ctx.closePath();
      ctx.fill();
      // Hat (it hops when tapped).
      ctx.translate(0, -(o.hop || 0) * 0.1);
      ctx.rotate(-0.12 + (o.hop || 0) * 0.15);
      if (topHat) {
        ctx.fillStyle = '#2b2b30';
        ctx.fillRect(-0.12, -0.89, 0.24, 0.025);
        ctx.fillRect(-0.075, -1.03, 0.15, 0.15);
        ctx.fillStyle = hatColor;
        ctx.fillRect(-0.075, -0.92, 0.15, 0.025);
      } else {
        ctx.fillStyle = hatColor;
        ctx.beginPath();
        ctx.ellipse(0, -0.87, 0.115, 0.1, 0, Math.PI, TAU);
        ctx.fill();
        ctx.fillStyle = shade(hatColor, 0.45);
        ctx.fillRect(-0.12, -0.885, 0.24, 0.035);
        circ(ctx, 0, -0.985, 0.035, '#ffffff');
      }
      ctx.restore();
    }
    ctx.restore();
  }

  // ---------- animals ----------

  const OUT = 'rgba(40,25,20,0.35)';

  // Metrics in animal units: nose (front), tail end (back), top, head centre.
  // active: when the animal is up and about ('day', 'night' or 'both').
  const ANIMALS = {
    fox: { label: 'Fox', main: '#e8833a', light: '#fff3e0', front: 0.62, back: -0.86, top: 1.0, head: [0.3, -0.6, 0.19], scale: 1, active: 'both', nose: [0.59, -0.575] },
    bunny: { label: 'Bunny', main: '#c8a98a', light: '#fff8ef', front: 0.37, back: -0.36, top: 1.0, head: [0.18, -0.5, 0.17], scale: 0.8, hops: true, active: 'day', nose: [0.34, -0.48] },
    deer: { label: 'Deer', main: '#b0703a', light: '#fff2df', front: 0.52, back: -0.4, top: 1.1, head: [0.31, -0.92, 0.13], scale: 1.25, active: 'day', nose: [0.5, -0.895] },
    squirrel: { label: 'Squirrel', main: '#c0632b', light: '#fbe3c8', front: 0.29, back: -0.5, top: 0.88, head: [0.12, -0.5, 0.14], scale: 0.75, hops: true, active: 'day', nose: [0.26, -0.48] },
    hedgehog: { label: 'Hedgehog', main: '#7a5a42', light: '#f2d6b3', front: 0.42, back: -0.4, top: 0.44, head: [0.24, -0.17, 0.13], scale: 0.75, active: 'night', nose: [0.42, -0.145] },
    raccoon: { label: 'Raccoon', main: '#8d8f96', light: '#eeeef0', front: 0.5, back: -0.66, top: 0.8, head: [0.25, -0.55, 0.18], scale: 0.95, active: 'night', nose: [0.46, -0.51] },
    bear: { label: 'Bear', main: '#8b5a3c', light: '#e8c7a0', front: 0.53, back: -0.4, top: 0.87, head: [0.25, -0.6, 0.2], scale: 1.1, active: 'day', nose: [0.48, -0.58] },
    bird: { label: 'Bird', main: '#4d96ff', light: '#ffc89a', front: 0.38, back: -0.5, top: 0.66, head: [0.15, -0.5, 0.15], scale: 0.55, flies: true, active: 'day', nose: [0.38, -0.5] },
    owl: { label: 'Owl', main: '#9c7a5b', light: '#f1e3cf', front: 0.32, back: -0.32, top: 0.92, head: [0, -0.62, 0.2], scale: 0.72, flies: true, active: 'night', nose: [0, -0.53] },
    bat: { label: 'Bat', main: '#6b5a7e', light: '#d7c7e6', front: 0.55, back: -0.55, top: 0.82, head: [0, -0.55, 0.15], scale: 0.62, flies: true, active: 'night', nose: [0, -0.515] },
  };

  function colorsOf(a) {
    const k = ANIMALS[a.kind] || ANIMALS.fox;
    const main = a.color && a.color !== 'natural' ? a.color : k.main;
    const light = a.color && a.color !== 'natural' ? shade(main, 0.72) : k.light;
    return { main, light, dark: shade(main, -0.55), mid: shade(main, -0.2) };
  }

  function eye(ctx, x, y, r, blink) {
    if (blink) {
      ctx.beginPath();
      ctx.arc(x, y - r * 0.2, r, 0.2, Math.PI - 0.2);
      ctx.strokeStyle = '#2b1d16';
      ctx.lineWidth = r * 0.45;
      ctx.stroke();
      return;
    }
    circ(ctx, x, y, r, '#2b1d16');
    circ(ctx, x + r * 0.3, y - r * 0.35, r * 0.38, '#ffffff');
  }

  function blush(ctx, x, y, r) {
    ell(ctx, x, y, r, r * 0.6, 0, 'rgba(255,120,140,0.35)');
  }

  function leg(ctx, x, y, len, ang, w, color) {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.sin(ang) * len, y + Math.cos(ang) * len);
    ctx.strokeStyle = color;
    ctx.lineWidth = w;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.lineWidth = 0.02;
  }

  /** Swing angles for front and back legs. */
  function swing(p) {
    if (p.ph == null) return [0, 0, 0, 0];
    const s = Math.sin(p.ph);
    return [s * 0.65, -s * 0.65, -s * 0.6, s * 0.6];
  }

  function withHead(ctx, k, p, fn) {
    ctx.save();
    const [hx, hy] = k.head;
    ctx.translate(hx - 0.08, hy + 0.12);
    ctx.rotate(p.tilt || 0);
    ctx.translate(-(hx - 0.08), -(hy + 0.12));
    fn();
    ctx.restore();
  }

  const DRAW = {
    fox(ctx, c, p, k) {
      const [f1, f2, b1, b2] = swing(p);
      // Tail.
      ctx.save();
      ctx.translate(-0.3, -0.36);
      ctx.rotate(Math.sin((p.t || 0) * 2.2) * 0.12 + (p.ph != null ? 0.25 : 0));
      ell(ctx, -0.24, -0.1, 0.28, 0.13, 0.45, c.main, OUT);
      ell(ctx, -0.45, -0.2, 0.1, 0.08, 0.45, c.light);
      ctx.restore();
      leg(ctx, -0.22, -0.22, 0.2, b1, 0.075, c.dark);
      leg(ctx, 0.12, -0.22, 0.2, f1, 0.075, c.dark);
      ell(ctx, -0.05, -0.34, 0.31, 0.17, 0, c.main, OUT);
      leg(ctx, -0.14, -0.22, 0.2, b2, 0.08, shade(c.main, -0.45));
      leg(ctx, 0.2, -0.22, 0.2, f2, 0.08, shade(c.main, -0.45));
      ell(ctx, 0.18, -0.36, 0.1, 0.12, 0, c.light);
      withHead(ctx, k, p, () => {
        poly(ctx, [0.18, -0.74, 0.16, -0.98, 0.31, -0.79], c.main, OUT);
        poly(ctx, [0.33, -0.77, 0.4, -0.99, 0.46, -0.74], c.main, OUT);
        poly(ctx, [0.2, -0.77, 0.185, -0.9, 0.27, -0.79], c.dark);
        poly(ctx, [0.37, -0.78, 0.405, -0.9, 0.43, -0.76], c.dark);
        circ(ctx, 0.3, -0.6, 0.19, c.main, OUT);
        ctx.beginPath();
        ctx.moveTo(0.33, -0.66);
        ctx.quadraticCurveTo(0.5, -0.64, 0.6, -0.57);
        ctx.quadraticCurveTo(0.5, -0.47, 0.3, -0.48);
        ctx.closePath();
        ctx.fillStyle = c.light;
        ctx.fill();
        circ(ctx, 0.59, -0.575, 0.035, '#2b1d16');
        eye(ctx, 0.37, -0.65, 0.035, p.blink);
        blush(ctx, 0.3, -0.54, 0.05);
      });
    },

    bunny(ctx, c, p, k) {
      circ(ctx, -0.26, -0.3, 0.085, c.light, OUT);
      ell(ctx, -0.1, -0.05, 0.15, 0.055, 0, c.main, OUT);
      ell(ctx, -0.04, -0.25, 0.24, 0.2, 0, c.main, OUT);
      ell(ctx, 0.06, -0.2, 0.1, 0.12, 0, c.light);
      ell(ctx, 0.13, -0.05, 0.07, 0.045, 0, c.main, OUT);
      withHead(ctx, k, p, () => {
        const wig = Math.sin((p.t || 0) * 3) * 0.05;
        ell(ctx, 0.09, -0.8, 0.055, 0.19, -0.25 + wig, c.main, OUT);
        ell(ctx, 0.09, -0.79, 0.025, 0.13, -0.25 + wig, '#ffc2d1');
        ell(ctx, 0.21, -0.81, 0.055, 0.19, 0.15 - wig, c.main, OUT);
        ell(ctx, 0.21, -0.8, 0.025, 0.13, 0.15 - wig, '#ffc2d1');
        circ(ctx, 0.18, -0.5, 0.17, c.main, OUT);
        ell(ctx, 0.29, -0.45, 0.07, 0.05, 0, c.light);
        circ(ctx, 0.34, -0.48, 0.024, '#ff8fab');
        eye(ctx, 0.24, -0.54, 0.033, p.blink);
        blush(ctx, 0.17, -0.45, 0.045);
      });
    },

    deer(ctx, c, p, k) {
      const [f1, f2, b1, b2] = swing(p);
      const far = shade(c.main, -0.3);
      leg(ctx, -0.2, -0.5, 0.48, b1 * 0.7, 0.055, far);
      leg(ctx, 0.15, -0.5, 0.48, f1 * 0.7, 0.055, far);
      ell(ctx, -0.36, -0.62, 0.05, 0.075, -0.6, c.light, OUT);
      ell(ctx, -0.05, -0.56, 0.31, 0.15, 0, c.main, OUT);
      for (const [x, y] of [[-0.2, -0.62], [-0.07, -0.65], [0.06, -0.62], [-0.14, -0.54], [0.0, -0.55], [-0.26, -0.55]]) {
        circ(ctx, x, y, 0.024, c.light);
      }
      leg(ctx, -0.13, -0.5, 0.48, b2 * 0.7, 0.06, c.mid);
      leg(ctx, 0.21, -0.5, 0.48, f2 * 0.7, 0.06, c.mid);
      withHead(ctx, k, p, () => {
        poly(ctx, [0.08, -0.6, 0.22, -0.92, 0.36, -0.86, 0.25, -0.55], c.main);
        ell(ctx, 0.2, -1.0, 0.1, 0.04, -0.5, c.main, OUT);
        ell(ctx, 0.2, -1.0, 0.06, 0.02, -0.5, c.light);
        ell(ctx, 0.36, -1.04, 0.1, 0.04, -1.25, c.main, OUT);
        ell(ctx, 0.36, -1.04, 0.06, 0.02, -1.25, c.light);
        ell(ctx, 0.31, -0.92, 0.13, 0.11, 0, c.main, OUT);
        ell(ctx, 0.42, -0.88, 0.085, 0.06, 0.1, shade(c.main, 0.25));
        circ(ctx, 0.5, -0.895, 0.026, '#2b1d16');
        eye(ctx, 0.34, -0.95, 0.03, p.blink);
        blush(ctx, 0.31, -0.87, 0.04);
      });
    },

    squirrel(ctx, c, p, k) {
      ctx.save();
      ctx.translate(-0.15, -0.15);
      ctx.rotate(Math.sin((p.t || 0) * 2.5) * 0.08);
      ctx.translate(0.15, 0.15);
      ctx.lineWidth = 0.02;
      ell(ctx, -0.27, -0.33, 0.14, 0.22, 0.35, c.main, OUT);
      ell(ctx, -0.33, -0.6, 0.17, 0.17, 0, c.main, OUT);
      ell(ctx, -0.2, -0.75, 0.12, 0.1, 0.3, c.main);
      ell(ctx, -0.31, -0.58, 0.09, 0.1, 0, shade(c.main, 0.2));
      ctx.restore();
      ell(ctx, -0.02, -0.04, 0.13, 0.045, 0, c.main, OUT);
      ell(ctx, 0.0, -0.25, 0.16, 0.2, 0, c.main, OUT);
      ell(ctx, 0.06, -0.23, 0.08, 0.14, 0, c.light);
      // Acorn.
      circ(ctx, 0.17, -0.27, 0.05, '#b5835a', OUT);
      ell(ctx, 0.17, -0.31, 0.055, 0.025, 0, '#6b4a2b');
      ell(ctx, 0.12, -0.27, 0.04, 0.03, 0, c.main);
      withHead(ctx, k, p, () => {
        poly(ctx, [0.04, -0.6, 0.03, -0.75, 0.13, -0.63], c.main, OUT);
        circ(ctx, 0.12, -0.5, 0.14, c.main, OUT);
        ell(ctx, 0.21, -0.46, 0.07, 0.05, 0, c.light);
        circ(ctx, 0.26, -0.48, 0.02, '#2b1d16');
        eye(ctx, 0.17, -0.53, 0.03, p.blink);
        blush(ctx, 0.12, -0.45, 0.04);
      });
    },

    hedgehog(ctx, c, p, k) {
      const [f1, , b1] = swing(p);
      leg(ctx, -0.16, -0.06, 0.06, b1, 0.06, c.dark);
      leg(ctx, 0.14, -0.06, 0.06, f1, 0.06, c.dark);
      // Spiky back.
      ctx.beginPath();
      const n = 13;
      for (let i = 0; i <= n; i++) {
        const a = Math.PI + (i / n) * (Math.PI - 0.5);
        const r = i % 2 ? 0.37 : 0.3;
        const x = -0.06 + Math.cos(a) * r;
        const y = -0.1 + Math.sin(a) * r * 0.85;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.lineTo(0.15, -0.04);
      ctx.lineTo(-0.36, -0.04);
      ctx.closePath();
      ctx.fillStyle = c.main;
      ctx.fill();
      ctx.strokeStyle = OUT;
      ctx.stroke();
      ctx.strokeStyle = shade(c.main, -0.35);
      ctx.lineWidth = 0.012;
      for (let i = 0; i < 6; i++) {
        const a = Math.PI + 0.3 + i * 0.35;
        ctx.beginPath();
        ctx.moveTo(-0.06 + Math.cos(a) * 0.12, -0.1 + Math.sin(a) * 0.1);
        ctx.lineTo(-0.06 + Math.cos(a) * 0.26, -0.1 + Math.sin(a) * 0.22);
        ctx.stroke();
      }
      ctx.lineWidth = 0.02;
      withHead(ctx, k, p, () => {
        ctx.beginPath();
        ctx.moveTo(0.1, -0.3);
        ctx.quadraticCurveTo(0.3, -0.27, 0.42, -0.14);
        ctx.quadraticCurveTo(0.3, -0.03, 0.1, -0.04);
        ctx.closePath();
        ctx.fillStyle = c.light;
        ctx.fill();
        ctx.strokeStyle = OUT;
        ctx.stroke();
        circ(ctx, 0.42, -0.145, 0.03, '#2b1d16');
        eye(ctx, 0.26, -0.19, 0.028, p.blink);
        blush(ctx, 0.23, -0.12, 0.035);
      });
    },

    raccoon(ctx, c, p, k) {
      const [f1, f2, b1, b2] = swing(p);
      // Ringed tail.
      ctx.save();
      ctx.translate(-0.28, -0.36);
      ctx.rotate(Math.sin((p.t || 0) * 2) * 0.1);
      ell(ctx, -0.18, -0.08, 0.22, 0.085, 0.4, c.main, OUT);
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(-0.18, -0.08, 0.22, 0.085, 0.4, 0, TAU);
      ctx.clip();
      ctx.rotate(0.4);
      ctx.fillStyle = c.dark;
      for (const x of [-0.1, -0.22, -0.34]) ctx.fillRect(x, -0.3, 0.045, 0.6);
      ctx.restore();
      ctx.restore();
      leg(ctx, -0.2, -0.22, 0.2, b1, 0.075, c.dark);
      leg(ctx, 0.13, -0.22, 0.2, f1, 0.075, c.dark);
      ell(ctx, -0.04, -0.33, 0.29, 0.17, 0, c.main, OUT);
      leg(ctx, -0.12, -0.22, 0.2, b2, 0.08, c.dark);
      leg(ctx, 0.2, -0.22, 0.2, f2, 0.08, c.dark);
      withHead(ctx, k, p, () => {
        circ(ctx, 0.15, -0.7, 0.055, c.main, OUT);
        circ(ctx, 0.15, -0.7, 0.03, c.light);
        circ(ctx, 0.29, -0.72, 0.055, c.main, OUT);
        circ(ctx, 0.29, -0.72, 0.03, c.light);
        circ(ctx, 0.25, -0.55, 0.18, c.main, OUT);
        ell(ctx, 0.31, -0.62, 0.11, 0.03, 0, c.light);
        ell(ctx, 0.31, -0.565, 0.13, 0.05, 0, c.dark);
        ell(ctx, 0.38, -0.49, 0.09, 0.06, 0, c.light);
        circ(ctx, 0.46, -0.51, 0.028, '#2b1d16');
        circ(ctx, 0.33, -0.57, 0.04, '#ffffff');
        eye(ctx, 0.34, -0.57, 0.03, p.blink);
        blush(ctx, 0.25, -0.47, 0.04);
      });
    },

    bear(ctx, c, p, k) {
      const [f1, f2, b1, b2] = swing(p);
      // Standing up on the back legs to have a look around.
      const act = p.act;
      const st = act && act.type === 'stand' ? Math.min(1, Math.sin(Math.min(1, Math.max(0, act.k)) * Math.PI) * 1.8) : 0;
      if (st) {
        leg(ctx, -0.2, -0.22, 0.18, 0, 0.11, c.dark);
        leg(ctx, -0.12, -0.22, 0.18, 0, 0.12, c.mid);
        ctx.save();
        ctx.translate(-0.16, -0.22);
        ctx.rotate(-st * 1.05);
        ctx.translate(0.16, 0.22);
      }
      circ(ctx, -0.34, -0.4, 0.05, c.main, OUT);
      if (!st) leg(ctx, -0.2, -0.22, 0.18, b1, 0.11, c.dark);
      leg(ctx, 0.14, -0.22, st ? 0.15 : 0.18, st ? -0.7 * st : f1, 0.11, c.dark);
      ell(ctx, -0.04, -0.35, 0.31, 0.22, 0, c.main, OUT);
      if (st) ell(ctx, 0.0, -0.3, 0.2, 0.13, 0, c.light); // tummy
      if (!st) leg(ctx, -0.12, -0.22, 0.18, b2, 0.12, c.mid);
      leg(ctx, 0.22, -0.22, st ? 0.15 : 0.18, st ? -0.45 * st : f2, 0.12, c.mid);
      withHead(ctx, k, p, () => {
        circ(ctx, 0.12, -0.77, 0.07, c.main, OUT);
        circ(ctx, 0.12, -0.77, 0.04, c.light);
        circ(ctx, 0.31, -0.8, 0.07, c.main, OUT);
        circ(ctx, 0.31, -0.8, 0.04, c.light);
        circ(ctx, 0.25, -0.6, 0.2, c.main, OUT);
        ell(ctx, 0.4, -0.55, 0.1, 0.075, 0, c.light);
        ell(ctx, 0.48, -0.58, 0.04, 0.03, 0, '#2b1d16');
        eye(ctx, 0.31, -0.66, 0.033, p.blink);
        blush(ctx, 0.27, -0.53, 0.045);
      });
      if (st) ctx.restore();
    },

    bird(ctx, c, p, k) {
      const flying = p.flap != null;
      if (!flying) {
        leg(ctx, -0.02, -0.14, 0.13, 0, 0.025, '#e09040');
        leg(ctx, 0.06, -0.14, 0.13, 0, 0.025, '#e09040');
      }
      poly(ctx, [-0.2, -0.3, -0.5, -0.22, -0.46, -0.36], shade(c.main, -0.2), OUT);
      ell(ctx, -0.02, -0.33, 0.25, 0.2, 0, c.main, OUT);
      ell(ctx, 0.07, -0.27, 0.14, 0.12, 0, c.light);
      withHead(ctx, k, p, () => {
        circ(ctx, 0.15, -0.5, 0.15, c.main, OUT);
        poly(ctx, [0.27, -0.54, 0.39, -0.5, 0.27, -0.46], '#f4a261', OUT);
        eye(ctx, 0.2, -0.54, 0.032, p.blink);
        blush(ctx, 0.17, -0.45, 0.035);
      });
      // Wing.
      ctx.save();
      ctx.translate(0.0, -0.38);
      ctx.rotate(flying ? -Math.sin(p.flap) * 1.1 - 0.2 : -0.15);
      ell(ctx, -0.12, 0.0, 0.17, 0.09, 0, shade(c.main, -0.15), OUT);
      ctx.restore();
    },

    owl(ctx, c, p, k) {
      const flying = p.flap != null;
      // Wings.
      for (const s of [-1, 1]) {
        ctx.save();
        ctx.translate(s * 0.2, -0.55);
        ctx.rotate(flying ? s * (Math.sin(p.flap) * 0.9 + 0.6) : s * 0.12);
        ell(ctx, s * 0.04, 0.17, 0.08, 0.22, 0, shade(c.main, -0.2), OUT);
        ctx.restore();
      }
      if (!flying) {
        for (const x of [-0.08, 0.08]) circ(ctx, x, -0.03, 0.04, '#e09040');
      }
      ell(ctx, 0, -0.42, 0.27, 0.36, 0, c.main, OUT);
      ell(ctx, 0, -0.33, 0.17, 0.24, 0, c.light);
      ctx.strokeStyle = shade(c.main, -0.1);
      ctx.lineWidth = 0.015;
      for (const [x, y] of [[-0.06, -0.38], [0.06, -0.38], [0, -0.3], [-0.07, -0.22], [0.07, -0.22]]) {
        ctx.beginPath();
        ctx.moveTo(x - 0.025, y - 0.015);
        ctx.lineTo(x, y + 0.01);
        ctx.lineTo(x + 0.025, y - 0.015);
        ctx.stroke();
      }
      ctx.lineWidth = 0.02;
      withHead(ctx, k, p, () => {
        poly(ctx, [-0.22, -0.68, -0.25, -0.9, -0.08, -0.76], c.main, OUT);
        poly(ctx, [0.22, -0.68, 0.25, -0.9, 0.08, -0.76], c.main, OUT);
        circ(ctx, 0, -0.62, 0.23, c.main);
        circ(ctx, -0.1, -0.63, 0.105, c.light, OUT);
        circ(ctx, 0.1, -0.63, 0.105, c.light, OUT);
        eye(ctx, -0.095, -0.63, 0.06, p.blink);
        eye(ctx, 0.105, -0.63, 0.06, p.blink);
        poly(ctx, [-0.03, -0.56, 0.03, -0.56, 0, -0.5], '#f4a261');
      });
    },
  };

  DRAW.bat = function (ctx, c, p, k) {
    const flying = p.flap != null;
    for (const s of [-1, 1]) {
      if (flying) {
        const lift = -Math.sin(p.flap) * 0.28;
        const tipX = s * 0.56;
        const tipY = -0.5 + lift;
        ctx.beginPath();
        ctx.moveTo(s * 0.08, -0.44);
        ctx.quadraticCurveTo(s * 0.3, -0.62 + lift, tipX, tipY);
        // Scalloped lower edge, back to the body.
        const n = 3;
        for (let i = 1; i <= n; i++) {
          const x = tipX + ((s * 0.1 - tipX) * i) / n;
          const y = tipY + ((-0.24 - tipY) * i) / n;
          const mx = tipX + ((s * 0.1 - tipX) * (i - 0.5)) / n;
          const my = tipY + ((-0.24 - tipY) * (i - 0.5)) / n;
          ctx.quadraticCurveTo(mx, my - 0.07, x, y);
        }
        ctx.closePath();
        ctx.fillStyle = c.mid;
        ctx.fill();
        ctx.strokeStyle = OUT;
        ctx.stroke();
      } else {
        ell(ctx, s * 0.12, -0.33, 0.075, 0.19, s * 0.15, c.mid, OUT);
      }
    }
    ell(ctx, 0, -0.33, 0.13, 0.17, 0, c.main, OUT);
    ell(ctx, 0, -0.3, 0.07, 0.11, 0, c.light);
    if (!flying) {
      leg(ctx, -0.04, -0.17, 0.15, 0, 0.025, c.dark);
      leg(ctx, 0.04, -0.17, 0.15, 0, 0.025, c.dark);
    }
    withHead(ctx, k, p, () => {
      poly(ctx, [-0.13, -0.6, -0.18, -0.82, -0.03, -0.67], c.main, OUT);
      poly(ctx, [0.13, -0.6, 0.18, -0.82, 0.03, -0.67], c.main, OUT);
      poly(ctx, [-0.12, -0.64, -0.15, -0.76, -0.06, -0.67], c.light);
      poly(ctx, [0.12, -0.64, 0.15, -0.76, 0.06, -0.67], c.light);
      circ(ctx, 0, -0.55, 0.15, c.main, OUT);
      ell(ctx, 0, -0.5, 0.075, 0.05, 0, c.light);
      eye(ctx, -0.055, -0.57, 0.032, p.blink);
      eye(ctx, 0.055, -0.57, 0.032, p.blink);
      circ(ctx, 0, -0.515, 0.014, '#2b1d16');
      poly(ctx, [-0.025, -0.48, -0.015, -0.45, -0.005, -0.48], '#ffffff');
      poly(ctx, [0.025, -0.48, 0.015, -0.45, 0.005, -0.48], '#ffffff');
      blush(ctx, -0.09, -0.5, 0.03);
      blush(ctx, 0.09, -0.5, 0.03);
    });
  };

  // ---------- little things animals do while you watch ----------

  // A hind paw reaching up to scratch behind the ear (drawn behind the body).
  function scratchLeg(ctx, c, p, k, t) {
    // A back paw comes up behind the ear and scratches quickly.
    const [hx, hy, hr] = k.head;
    const w = Math.sin(t * 70);
    const paw = [hx - hr * 0.75 + w * 0.025, hy + hr * 0.25 + Math.cos(t * 70) * 0.018];
    const hip = [hx - hr * 1.5, Math.min(-0.08, hy + hr * 1.9)];
    const knee = [hx - hr * 1.65, (hip[1] + paw[1]) / 2];
    ctx.lineCap = 'round';
    for (const [col, lw] of [[c.mid, 0.055], [c.main, 0.038]]) {
      ctx.beginPath();
      ctx.moveTo(hip[0], hip[1]);
      ctx.quadraticCurveTo(knee[0], knee[1], paw[0], paw[1]);
      ctx.strokeStyle = col;
      ctx.lineWidth = lw;
      ctx.stroke();
    }
    ell(ctx, paw[0], paw[1], 0.034, 0.027, 0.6, c.main, c.mid);
    ctx.lineWidth = 0.02;
  }

  function drawAct(ctx, c, p, k, act) {
    const e = Math.sin(Math.min(1, Math.max(0, act.k)) * Math.PI); // 0 -> 1 -> 0
    const [nx, ny] = k.nose || [k.front, k.head[1]];
    const front = k.head[0] === 0; // owl and bat face us
    if (act.type === 'scratch' && !k.flies) scratchLeg(ctx, c, p, k, act.k);
    withHead(ctx, k, p, () => {
      if (act.type === 'lick') {
        // Tongue curls up to lick the nose, twice.
        const lick = Math.abs(Math.sin(act.k * Math.PI * 2));
        const tx = front ? nx : nx - 0.04;
        const ty = ny + 0.05 - lick * 0.035;
        ell(ctx, tx, ty, 0.03 * (0.4 + lick * 0.6) + 0.008, 0.022, front ? 0 : -0.5, '#ff7d9c', 'rgba(150,40,70,0.4)');
      } else if (act.type === 'yawn' || act.type === 'say') {
        // Talking opens and closes the mouth a few times; a yawn opens it once.
        const e2 = act.type === 'say' ? Math.abs(Math.sin(act.k * Math.PI * 3)) * 0.75 : e;
        const mx = front ? nx : nx - 0.07;
        const my = ny + 0.055;
        ell(ctx, mx, my, 0.05 * e2 + 0.005, 0.05 * e2 + 0.004, 0, '#5a2a35');
        ell(ctx, mx, my + 0.025 * e2, 0.03 * e2, 0.018 * e2, 0, '#ff8fab');
      }
    });
  }

  /**
   * Draw an animal with its feet at (x, y). size = pixels per animal unit.
   * pose: { facing: 1 | -1, ph: leg phase or null, blink, tilt, flap, t }
   */
  function drawAnimal(ctx, a, x, y, size, pose) {
    const k = ANIMALS[a.kind] || ANIMALS.fox;
    const p = pose || {};
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size * (p.facing || 1), size);
    ctx.lineWidth = 0.02;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    const c = colorsOf(a);
    const act = p.act;
    DRAW[a.kind] ? DRAW[a.kind](ctx, c, p, k) : DRAW.fox(ctx, c, p, k);
    if (act) drawAct(ctx, c, p, k, act);
    ctx.restore();
  }

  global.Forest = {
    TREE_SHAPES,
    TRUNK_HALF,
    TRUNK_CLEAR,
    STUMP_TOP,
    MUSHROOMS,
    drawMushroom,
    drawSnowman,
    PERCHES,
    ANIMALS,
    coverHalf,
    drawTreeUnits,
    drawAnimal,
    heart,
    shade,
    seededRandom,
  };
})(window);
