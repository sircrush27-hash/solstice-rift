/* Solstice Rift — Animated Anime Cutscene Player
 * Brings assets/cutscene/scene-01.jpg through scene-09.jpg (including scene-2a.jpg)
 * to life with real-time camera choreography, anime transitions, and scene-anchored VFX
 * (thrusters, lightning, sparks, plasma beams, smoke, sunbeams, fireflies).
 */
(function () {
  'use strict';

  const VW = 1280;
  const VH = 720;

  // Original 22-bar timeline @ 138 BPM (1 bar = 1.7391s, total = 38.40s; MP3 tail runs to ~40.06s)
  // Scene 2a (vortex) slams right on DROP 1 at 8.70s!
  const SCENES = [
    {
      start: 0.00, end: 3.48, id: 'orbit', file: 'assets/cutscene/scene-01.jpg',
      caption: "Space piracy will some day become an illicitly important cog in Earth's economic machine.",
      trans: 'fade'
    },
    {
      start: 3.48, end: 8.70, id: 'rift', file: 'assets/cutscene/scene-02.jpg',
      caption: 'Any good pirate keeps an AI familiar — and familiar it became with temporal circuits necessary for navigation.',
      trans: 'flash-violet'
    },
    {
      start: 8.70, end: 12.17, id: 'vortex', file: 'assets/cutscene/scene-2a.jpg',
      caption: 'An unstable vortex was generated, and its pull was too great to escape.',
      trans: 'whip-violet'
    },
    {
      start: 12.17, end: 15.65, id: 'crash', file: 'assets/cutscene/scene-03.jpg',
      caption: "Daniel: Brace for warp! Echo, mount up or you'll end up in hyperspace!",
      trans: 'whip-gold'
    },
    {
      start: 15.65, end: 19.13, id: 'wreck', file: 'assets/cutscene/scene-04.jpg',
      caption: "Survival wasn't guaranteed, but the band of thieves seemed mostly unscathed — robot feline undeserving!",
      trans: 'flash-white'
    },
    {
      start: 19.13, end: 22.61, id: 'soot', file: 'assets/cutscene/scene-05.jpg',
      caption: "Survival wasn't guaranteed, but the band of thieves seemed mostly unscathed — robot feline undeserving!",
      trans: 'dissolve'
    },
    {
      start: 22.61, end: 26.09, id: 'check', file: 'assets/cutscene/scene-06.jpg',
      caption: 'Daniel: Everyone still in one piece?',
      trans: 'dissolve'
    },
    {
      start: 26.09, end: 29.57, id: 'scent', file: 'assets/cutscene/scene-07.jpg',
      caption: 'Lyra: Wait... smell that? Woodsmoke. And brass.',
      trans: 'dissolve'
    },
    {
      start: 29.57, end: 33.04, id: 'village', file: 'assets/cutscene/scene-08.jpg',
      caption: 'Hidden high in the canopy...',
      trans: 'dissolve'
    },
    {
      start: 33.04, end: 38.40, id: 'arrival', file: 'assets/cutscene/scene-09.jpg',
      caption: 'A city forged from scrap, steam, and sunlit boughs.',
      trans: 'bloom-gold'
    }
  ];
  const DURATION = 38.40;

  // Dedicated chronological subtitle cues decoupled slightly from hard beat cuts
  // so longer lines stay comfortably readable while visual cuts stay locked to 138 BPM!
  const SUBTITLES = [
    [0.00, 4.35, "Space piracy will some day become an illicitly important cog in Earth's economic machine."],
    [4.35, 8.70, 'Any good pirate keeps an AI familiar — and familiar it became with temporal circuits necessary for navigation.'],
    [8.70, 12.17, 'An unstable vortex was generated, and its pull was too great to escape.'],
    [12.17, 14.00, "There's no telling where it leads..."],
    [14.00, 17.39, "Daniel: Brace for warp! Echo, mount up or you'll end up in hyperspace!"],
    [17.39, 22.61, "Survival wasn't guaranteed, but the band of thieves seemed mostly unscathed — robot feline undeserving!"],
    [22.61, 26.09, 'Daniel: Everyone still in one piece?'],
    [26.09, 29.57, 'Lyra: Wait... smell that? Woodsmoke. And brass.'],
    [29.57, 33.04, 'Hidden high in the canopy...'],
    [33.04, 38.40, 'A city forged from scrap, steam, and sunlit boughs.']
  ];
  function getCaptionAt(t) {
    for (let i = 0; i < SUBTITLES.length; i++) {
      if (t >= SUBTITLES[i][0] && t < SUBTITLES[i][1]) return SUBTITLES[i][2];
    }
    return SUBTITLES[SUBTITLES.length - 1][2];
  }

  // Preload all 10 storyboard frames immediately for seamless 60fps playback
  const IMAGES = {};
  SCENES.forEach(s => {
    const img = new Image();
    img.decoding = 'async';
    img.src = s.file;
    IMAGES[s.id] = img;
  });

  // Math helpers
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  const easeOut = t => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
  const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123; return s - Math.floor(s); };

  // VFX primitives
  function glow(ctx, x, y, r, color, alpha = 1) {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = clamp(alpha, 0, 1);
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(0.38, color.replace(/[\d.]+\)$/, m => (parseFloat(m) * 0.42) + ')'));
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function thrusterJet(ctx, x, y, w, len, angle, t, seed = 0) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.globalCompositeOperation = 'screen';
    const flick = 0.8 + 0.25 * Math.sin(t * 42 + seed) + 0.1 * Math.cos(t * 67 + seed * 2);
    const L = len * flick;
    const g = ctx.createLinearGradient(0, 0, 0, L);
    g.addColorStop(0, 'rgba(255,255,255,0.95)');
    g.addColorStop(0.28, 'rgba(102,232,255,0.82)');
    g.addColorStop(0.65, 'rgba(42,150,255,0.42)');
    g.addColorStop(1, 'rgba(20,90,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-w * 0.5, 0);
    ctx.quadraticCurveTo(-w * 0.28, L * 0.58, 0, L);
    ctx.quadraticCurveTo(w * 0.28, L * 0.58, w * 0.5, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    glow(ctx, x, y + 6, w * 2.1, 'rgba(108,236,255,0.85)', 0.52 * flick);
  }

  function lightningBolt(ctx, x1, y1, x2, y2, segs, amp, seed, coreCol, glowCol, lw = 2.6) {
    const pts = [[x1, y1]];
    const dx = x2 - x1, dy = y2 - y1;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len, ny = dx / len;
    for (let i = 1; i < segs; i++) {
      const f = i / segs;
      const off = (hash(seed + i * 7.13) - 0.5) * 2 * amp * Math.sin(f * Math.PI);
      pts.push([lerp(x1, x2, f) + nx * off, lerp(y1, y2, f) + ny * off]);
    }
    pts.push([x2, y2]);
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.strokeStyle = glowCol;
    ctx.lineWidth = lw * 3.8;
    ctx.globalAlpha = 0.45;
    ctx.stroke();
    ctx.strokeStyle = coreCol;
    ctx.lineWidth = lw;
    ctx.globalAlpha = 0.92;
    ctx.stroke();
    ctx.restore();
  }

  function sparkShower(ctx, cx, cy, count, spread, gravity, t, seed, col = '#ffcf5c', speedScale = 1) {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.lineCap = 'round';
    for (let i = 0; i < count; i++) {
      const life = (t * (0.85 + hash(seed + i * 2.1) * 1.15) * speedScale + hash(seed + i * 6.3)) % 1;
      const ang = (hash(seed + i * 3.7) - 0.5) * Math.PI * 1.7 + Math.PI * 0.15;
      const spd = 40 + hash(seed + i * 9.1) * spread;
      const px = cx + Math.cos(ang) * spd * life;
      const py = cy + Math.sin(ang) * spd * life + gravity * life * life;
      const alpha = (1 - life) * (life < 0.08 ? life / 0.08 : 1);
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = i % 3 === 0 ? '#fff9dc' : col;
      ctx.lineWidth = 1.6 + (1 - life) * 1.8;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px - Math.cos(ang) * 14 * alpha, py - (Math.sin(ang) + life * 1.4) * 12 * alpha);
      ctx.stroke();
    }
    ctx.restore();
  }

  function smokeWisps(ctx, x, y, vx, vy, count, baseR, t, seed, color = 'rgba(235,235,230,0.28)', speed = 0.34) {
    ctx.save();
    for (let i = 0; i < count; i++) {
      const p = (t * speed + i / count + hash(seed + i) * 0.09) % 1;
      const px = x + vx * p * 170 + Math.sin(t * 1.4 + i * 2.2) * (10 + p * 26);
      const py = y + vy * p * 185;
      const r = baseR * (0.42 + p * 1.45);
      const a = (1 - p) * (p < 0.15 ? p / 0.15 : 1);
      ctx.globalAlpha = a;
      const g = ctx.createRadialGradient(px, py, 0, px, py, r);
      g.addColorStop(0, color);
      g.addColorStop(1, color.replace(/[\d.]+\)$/, '0)'));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function beamOverlay(ctx, x1, y1, x2, y2, t, intensity = 1, width = 18) {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const flick = 0.8 + 0.25 * Math.sin(t * 52);
    const w = width * intensity * flick;
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(62,216,255,0.28)';
    ctx.lineWidth = w * 2.6;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    ctx.strokeStyle = 'rgba(130,245,255,0.62)';
    ctx.lineWidth = w * 0.95;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = Math.max(2, w * 0.34);
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    // Moving energy pulse traveling along the beam!
    const pulseP = (t * 2.4) % 1;
    const ppx = lerp(x1, x2, pulseP), ppy = lerp(y1, y2, pulseP);
    glow(ctx, ppx, ppy, w * 2.4, 'rgba(200,252,255,0.9)', 0.65 * (1 - pulseP * 0.5));
    // Muzzle star burst
    glow(ctx, x1, y1, w * 3.4, 'rgba(128,246,255,0.95)', 0.82 * flick);
    for (let i = 0; i < 6; i++) {
      const a = t * 5.2 + i * (Math.PI / 3);
      const len = (18 + (i % 2) * 18) * intensity * flick;
      ctx.strokeStyle = i % 2 === 0 ? '#ffffff' : '#64e8ff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x1 + Math.cos(a) * len, y1 + Math.sin(a) * len);
      ctx.stroke();
    }
    ctx.restore();
  }

  function speedLines(ctx, angle, count, speed, t, col = 'rgba(255,248,220,0.34)') {
    ctx.save();
    ctx.translate(VW / 2, VH / 2);
    ctx.rotate(angle);
    ctx.globalCompositeOperation = 'screen';
    ctx.strokeStyle = col;
    ctx.lineCap = 'round';
    for (let i = 0; i < count; i++) {
      const span = 1800;
      const x = (((hash(i * 4.7) * span) - t * speed * (0.85 + hash(i * 2.3) * 0.5)) % span + span) % span - span / 2;
      const y = (hash(i * 8.1) - 0.5) * 1150;
      const len = 110 + hash(i * 5.5) * 190;
      ctx.lineWidth = 1.2 + hash(i * 3.9) * 2.4;
      ctx.globalAlpha = 0.25 + 0.5 * hash(i * 9.3);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + len, y);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Multi-layered anime flame plume anchored at (x,y), shooting along local +y after rotate(angle)
  function flamePlume(ctx, x, y, width, len, angle, t, seed = 0, intensity = 1, blue = false) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.globalCompositeOperation = 'screen';

    const layers = blue
      ? [
          { w: 1.15, l: 1.08, c0: 'rgba(110,200,255,0.85)', c1: 'rgba(30,105,255,0.48)', c2: 'rgba(10,40,180,0)' },
          { w: 0.72, l: 0.86, c0: 'rgba(215,248,255,0.95)', c1: 'rgba(82,215,255,0.68)', c2: 'rgba(24,130,255,0)' },
          { w: 0.36, l: 0.56, c0: 'rgba(255,255,255,1)',    c1: 'rgba(190,248,255,0.75)', c2: 'rgba(90,210,255,0)' }
        ]
      : [
          { w: 1.24, l: 1.12, c0: 'rgba(255,96,18,0.82)',   c1: 'rgba(220,38,10,0.46)',   c2: 'rgba(110,8,0,0)' },
          { w: 0.86, l: 0.88, c0: 'rgba(255,172,38,0.94)',  c1: 'rgba(255,92,16,0.64)',   c2: 'rgba(180,28,0,0)' },
          { w: 0.48, l: 0.58, c0: 'rgba(255,250,205,0.98)', c1: 'rgba(255,212,88,0.78)',  c2: 'rgba(255,132,20,0)' }
        ];

    const flick = 0.86 + 0.2 * Math.sin(t * 38 + seed) + 0.1 * Math.cos(t * 61 + seed * 1.7);
    const sway1 = Math.sin(t * 27 + seed * 2.1) * width * 0.26;
    const sway2 = Math.cos(t * 34 + seed * 1.3) * width * 0.34;
    const baseL = len * intensity * flick;

    for (let li = 0; li < layers.length; li++) {
      const ly = layers[li];
      const w = width * ly.w * (0.9 + 0.14 * Math.sin(t * 43 + seed + li));
      const L = baseL * ly.l * (0.92 + 0.14 * Math.cos(t * 29 + seed * 2 + li * 1.4));
      const g = ctx.createLinearGradient(0, -w * 0.15, sway2 * 0.5, L);
      g.addColorStop(0, ly.c0);
      g.addColorStop(0.45, ly.c1);
      g.addColorStop(1, ly.c2);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(-w * 0.48, 0);
      ctx.bezierCurveTo(-w * 0.72 + sway1 * 0.35, L * 0.3, -w * 0.32 + sway1, L * 0.68, sway2 * 0.65, L);
      ctx.bezierCurveTo(w * 0.38 + sway1 * 0.6, L * 0.65, w * 0.72 - sway1 * 0.2, L * 0.28, w * 0.48, 0);
      ctx.quadraticCurveTo(0, -w * 0.28, -w * 0.48, 0);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // Sweeping high-velocity slipstream wind ribbons rushing from lower-left to upper-right past the craft
  function windStreaks(ctx, angle, count, speed, t, intensity = 1, edgeBias = 0.55) {
    ctx.save();
    ctx.translate(VW / 2, VH / 2);
    ctx.rotate(angle);
    ctx.globalCompositeOperation = 'screen';
    ctx.lineCap = 'round';
    const span = 2100;
    for (let i = 0; i < count; i++) {
      const h1 = hash(i * 4.17 + 1.3);
      const h2 = hash(i * 7.91 + 2.9);
      const h3 = hash(i * 11.43 + 0.7);
      const h4 = hash(i * 3.31 + 5.1);
      // Travel in +x (up-right along the airflow rushing past the diving ship!)
      const spd = speed * (0.72 + h1 * 0.78) * (0.85 + 0.28 * intensity);
      const x = (((h2 * span) + t * spd) % span) - span / 2;
      // Bias density slightly outside cockpit center so faces remain sharp & readable
      let ry = (h3 - 0.5) * 1080;
      if (Math.abs(ry) < 165 && h4 < edgeBias) {
        ry += (ry >= 0 ? 1 : -1) * (175 + h1 * 180);
      }
      const len = (140 + h4 * 310) * (0.82 + 0.35 * intensity);
      const thick = i % 5 === 0 ? (3.2 + h1 * 3.2) : (1.1 + h2 * 2.2);
      const isWarm = i % 7 === 0;
      const alpha = (i % 5 === 0 ? 0.34 : 0.24 + 0.38 * h1) * clamp(intensity, 0.5, 1.35);

      const g = ctx.createLinearGradient(x - len, ry, x, ry);
      if (isWarm) {
        g.addColorStop(0, 'rgba(255,196,120,0)');
        g.addColorStop(0.55, `rgba(255,222,162,${alpha * 0.6})`);
        g.addColorStop(1, `rgba(255,250,232,${alpha})`);
      } else {
        g.addColorStop(0, 'rgba(205,238,255,0)');
        g.addColorStop(0.6, `rgba(235,248,255,${alpha * 0.65})`);
        g.addColorStop(1, `rgba(255,255,255,${alpha})`);
      }
      ctx.strokeStyle = g;
      ctx.lineWidth = thick;
      ctx.beginPath();
      ctx.moveTo(x - len, ry);
      ctx.quadraticCurveTo(x - len * 0.45, ry + Math.sin(t * 9 + i) * 4.5, x, ry);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Animated air-ripping vapor contrail streaming from a wingtip or nose edge
  function vortexContrail(ctx, x, y, angle, len, width, t, seed = 0, alpha = 0.55) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.globalCompositeOperation = 'screen';
    ctx.lineCap = 'round';
    const g = ctx.createLinearGradient(0, 0, len, 0);
    g.addColorStop(0, `rgba(255,255,255,${alpha})`);
    g.addColorStop(0.35, `rgba(220,242,255,${alpha * 0.62})`);
    g.addColorStop(1, 'rgba(200,235,255,0)');
    ctx.strokeStyle = g;
    ctx.lineWidth = width;
    const w1 = Math.sin(t * 24 + seed) * 5;
    const w2 = Math.cos(t * 19 + seed * 1.6) * 9;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(len * 0.3, w1, len * 0.65, w2, len, w2 * 0.4);
    ctx.stroke();
    // Moving bright streak pulsing down the contrail
    const p = (t * 3.8 + seed) % 1;
    const px = p * len * 0.9;
    ctx.strokeStyle = `rgba(255,255,255,${alpha * (1 - p) * 0.9})`;
    ctx.lineWidth = Math.max(1.2, width * 0.45);
    ctx.beginPath();
    ctx.moveTo(px, Math.sin(t * 24 + seed + p * 2) * 3);
    ctx.lineTo(px + 58, Math.sin(t * 24 + seed + (p + 0.1) * 2) * 4);
    ctx.stroke();
    ctx.restore();
  }

  // Blazing embers & torn sparks whipped rapidly up-right across the entire crash frame
  function windEmbers(ctx, count, angle, speed, t, seed = 0, intensity = 1) {
    ctx.save();
    ctx.translate(VW / 2, VH / 2);
    ctx.rotate(angle);
    ctx.globalCompositeOperation = 'screen';
    ctx.lineCap = 'round';
    const span = 1850;
    for (let i = 0; i < count; i++) {
      const h1 = hash(seed + i * 3.1);
      const h2 = hash(seed + i * 5.7);
      const h3 = hash(seed + i * 8.9);
      const x = (((h1 * span) + t * speed * (0.78 + h2 * 0.72)) % span) - span / 2;
      const y = (h3 - 0.5) * 980 + Math.sin(t * 8 + i * 1.9) * 14;
      const streak = (18 + h2 * 44) * (0.8 + 0.35 * intensity);
      const a = (0.45 + 0.5 * h1) * clamp(intensity, 0.5, 1.25);
      ctx.globalAlpha = a;
      ctx.strokeStyle = i % 3 === 0 ? '#fff6cc' : i % 2 === 0 ? '#ff9d2e' : '#ff5a1a';
      ctx.lineWidth = 1.6 + h2 * 2.2;
      ctx.beginPath();
      ctx.moveTo(x - streak, y);
      ctx.lineTo(x, y);
      ctx.stroke();
    }
    ctx.restore();
  }


  function sunbeams(ctx, x, y, count, len, spread, t, col = 'rgba(255,238,175,0.16)') {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    for (let i = 0; i < count; i++) {
      const a = spread[0] + (spread[1] - spread[0]) * (i / Math.max(1, count - 1)) + Math.sin(t * 0.38 + i * 1.1) * 0.03;
      const bw = 60 + (i % 3) * 42;
      const shimmer = 0.68 + 0.32 * Math.sin(t * 0.8 + i * 1.7);
      const g = ctx.createLinearGradient(x, y, x + Math.cos(a) * len, y + Math.sin(a) * len);
      g.addColorStop(0, col);
      g.addColorStop(1, 'rgba(255,238,175,0)');
      ctx.globalAlpha = shimmer;
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(x - Math.sin(a) * 16, y + Math.cos(a) * 16);
      ctx.lineTo(x + Math.sin(a) * 16, y - Math.cos(a) * 16);
      ctx.lineTo(x + Math.cos(a) * len + Math.sin(a) * bw, y + Math.sin(a) * len - Math.cos(a) * bw);
      ctx.lineTo(x + Math.cos(a) * len - Math.sin(a) * bw, y + Math.sin(a) * len + Math.cos(a) * bw);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  function floatingMotes(ctx, count, t, color, speed = 16, drift = 36, size = 3, soft = false) {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    for (let i = 0; i < count; i++) {
      const fx = (((hash(i * 5.7) * VW) + Math.sin(t * (soft ? 0.36 : 0.72) + i * 1.4) * drift) % VW + VW) % VW;
      const fy = (((hash(i * 3.9) * VH) - t * speed * (0.65 + (i % 4) * 0.22)) % VH + VH) % VH;
      const rawPulse = soft
        ? (0.28 + 0.52 * (0.5 + 0.5 * Math.sin(t * (0.65 + (i % 3) * 0.22) + i * 1.9)))
        : (0.2 + 0.8 * Math.abs(Math.sin(t * (1.8 + (i % 3) * 0.7) + i * 1.9)));
      const r = size * (0.55 + hash(i * 8.3) * 0.85);
      if (soft) {
        // Gentle out-of-focus sunlit pollen/dust bokeh (no harsh blinking dot cores)
        glow(ctx, fx, fy, r * 3.4, color, rawPulse * 0.34);
      } else {
        glow(ctx, fx, fy, r * 4.5, color, rawPulse * 0.55);
        ctx.globalAlpha = rawPulse;
        ctx.fillStyle = '#fff9d8';
        ctx.beginPath();
        ctx.arc(fx, fy, r * 0.7, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  // Tight 138 BPM kick-aligned pulse (0..1)
  function beatPulse(t, bpm = 138, power = 3.0) {
    const phase = ((Math.max(0, t) * (bpm / 60)) % 1 + 1) % 1;
    return Math.pow(1 - phase, power);
  }

  // Expanding plasma/impact shockwave ring aligned to a beam muzzle or breach point
  function shockwaveRing(ctx, x, y, maxR, t, speed, color = 'rgba(130,245,255,0.85)', lineW = 3.2, angle = 0, squash = 1) {
    const p = ((t * speed) % 1 + 1) % 1;
    const r = 10 + easeOut(p) * maxR;
    const a = (1 - p) * (p < 0.08 ? p / 0.08 : 1);
    if (a <= 0.02) return;
    ctx.save();
    ctx.translate(x, y);
    if (angle) ctx.rotate(angle);
    ctx.scale(squash, 1);
    ctx.globalCompositeOperation = 'screen';
    ctx.strokeStyle = color;
    ctx.globalAlpha = a * 0.85;
    ctx.lineWidth = Math.max(1, lineW * (1 - p * 0.68));
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Draws the image with camera zoom/pan/rotation/shake in virtual 1280x720 space,
  // then invokes the scene's anchored VFX callback in the EXACT SAME image coordinate space!
  function drawShot(ctx, img, cam, vfxFn) {
    ctx.save();
    ctx.translate(VW / 2 + (cam.sx || 0), VH / 2 + (cam.sy || 0));
    if (cam.rot) ctx.rotate(cam.rot);
    ctx.scale(cam.zoom || 1, cam.zoom || 1);
    ctx.translate(-VW * (cam.cx ?? 0.5), -VH * (cam.cy ?? 0.5));

    if (img && img.complete && img.naturalWidth > 0) {
      // Fit image strictly covering 1280x720
      const ia = img.naturalWidth / img.naturalHeight;
      const va = VW / VH;
      let dw = VW, dh = VH, dx = 0, dy = 0;
      if (ia > va) { dw = VH * ia; dx = (VW - dw) / 2; }
      else { dh = VW / ia; dy = (VH - dh) / 2; }
      ctx.drawImage(img, dx, dy, dw, dh);
    } else {
      ctx.fillStyle = '#120d0a';
      ctx.fillRect(0, 0, VW, VH);
    }

    if (vfxFn) vfxFn(ctx);
    ctx.restore();
  }

  // ===== SCENE-BY-SCENE ANIME CHOREOGRAPHY & ANCHORED VFX =====

  function renderScene(ctx, scene, lt, t) {
    const img = IMAGES[scene.id];
    const p = clamp(lt / (scene.end - scene.start), 0, 1);

    if (scene.id === 'orbit') {
      // Slow weightless orbital dolly toward windshield & cyber-cat
      const cam = {
        zoom: lerp(1.04, 1.15, smooth(p)),
        cx: lerp(0.49, 0.56, smooth(p)),
        cy: lerp(0.49, 0.46, smooth(p)),
        sy: Math.sin(t * 1.1) * 4,
        rot: Math.sin(t * 0.65) * 0.008
      };
      drawShot(ctx, img, cam, c => {
        // Twinkling satellite specular glints outside
        glow(c, 922, 134, 42, 'rgba(190,238,255,0.9)', 0.35 + 0.55 * Math.pow(Math.sin(t * 2.3), 2));
        glow(c, 260, 118, 28, 'rgba(200,242,255,0.9)', 0.25 + 0.5 * Math.pow(Math.cos(t * 1.9), 2));
        // Subtle atmospheric horizon glow sweeping slowly
        glow(c, lerp(360, 620, p), 330, 260, 'rgba(110,224,255,0.45)', 0.16);
        // Live radar sweep pulse on overhead & main cockpit screens
        const radarA = 0.2 + 0.25 * Math.sin(t * 4.5);
        glow(c, 742, 420, 62, 'rgba(100,242,255,0.75)', radarA);
        glow(c, 480, 128, 44, 'rgba(100,242,255,0.7)', 0.18 + 0.2 * Math.cos(t * 3.8));
        // Cyber-cat paw thrusters flickering live!
        thrusterJet(c, 816, 405, 18, 52, 0.06, t, 1.1);
        thrusterJet(c, 868, 420, 18, 56, 0.08, t, 2.7);
        // Soft breathing neon circuit glow on Lyra's poncho
        glow(c, 1020, 405, 110, 'rgba(110,255,210,0.48)', 0.14 + 0.1 * Math.sin(t * 3.2));
      });
    }

    else if (scene.id === 'rift') {
      // Escalating pre-drop alarm turbulence pulling toward the torn sky rift!
      const build = smooth(p);
      const beat = beatPulse(t, 138, 2.8);
      const turb = 5.0 + build * 5.5 + beat * 4.2 + 2.8 * Math.sin(t * 28);
      const cam = {
        zoom: lerp(1.07, 1.19, build) + beat * 0.016 * (0.55 + 0.45 * build),
        cx: lerp(0.46, 0.54, build),
        cy: lerp(0.48, 0.52, build),
        sx: (hash(t * 43) - 0.5) * turb * 2,
        sy: (hash(t * 59) - 0.5) * turb * 1.6,
        rot: Math.sin(t * 12) * (0.01 + build * 0.008)
      };
      drawShot(ctx, img, cam, c => {
        // Swirling violet/gold Rift vortex pulse + collapsing shockwave rings outside window
        const rPulse = 0.46 + 0.32 * Math.sin(t * 11) + beat * 0.25;
        glow(c, 240, 185, 255, 'rgba(210,96,255,0.88)', Math.min(0.95, rPulse * 0.62));
        glow(c, 240, 185, 148, 'rgba(255,204,96,0.9)', Math.min(0.92, (0.45 + 0.35 * Math.cos(t * 14) + beat * 0.28) * 0.48));
        shockwaveRing(c, 240, 185, 240, t, 2.3, 'rgba(216,120,255,0.82)', 3.6, -0.22, 0.78);
        shockwaveRing(c, 240, 185, 175, t + 0.22, 2.3, 'rgba(255,216,120,0.75)', 2.4, -0.22, 0.78);

        // Heavy multi-branching violet & gold lightning crackling from the Rift!
        const lSeed = Math.floor(t * 17);
        lightningBolt(c, 235, 185, 675, 165, 10, 38 + beat * 12, lSeed * 2.1, '#fff8cc', '#ffb240', 3.2 + beat * 1.2);
        lightningBolt(c, 242, 198, 565, 286, 9, 32 + beat * 10, lSeed * 4.7, '#ffffff', '#c86cff', 2.8 + beat * 0.9);
        if (Math.sin(t * 21) > -0.35 || beat > 0.45) {
          lightningBolt(c, 215, 150, 420, 62, 8, 28, lSeed * 7.3, '#fff6df', '#d078ff', 2.2);
          lightningBolt(c, 520, 140, 680, 340, 7, 24, lSeed * 3.9, '#ffffff', '#ffcb52', 2.0);
        }

        // Fast suction wind streaks rushing toward the torn hull breach as intensity climbs!
        windStreaks(c, -0.18, 22, 1450 + build * 550, t, 0.48 + build * 0.35 + beat * 0.25, 0.85);

        // Cascading golden sparks from overhead conduits + guilty cat's sparking wire!
        sparkShower(c, 582, 54, 24, 195, 240, t, 3.1, '#ffcf5c', 1.55);
        sparkShower(c, 1148, 102, 16, 155, 210, t, 8.4, '#ffda78', 1.4);
        sparkShower(c, 804, 520, 22, 155, 200, t, 12.7, '#ffe066', 1.65);
        glow(c, 804, 520, 58, 'rgba(255,214,96,0.95)', 0.52 + 0.38 * Math.sin(t * 38) + beat * 0.2);

        // Hover-cat thrusters firing harder in panic
        flamePlume(c, 616, 614, 24, 82, 0.14, t, 4.1, 0.92 + beat * 0.25, true);
        flamePlume(c, 686, 618, 24, 86, 0.08, t, 5.9, 0.94 + beat * 0.25, true);

        // Subtle cabin smoke + beat-synced red emergency alarm strobe!
        smokeWisps(c, 560, 115, 0.4, 0.35, 8, 52, t, 9.4, 'rgba(38,32,42,0.32)', 0.45);
        const alarm = 0.35 + 0.35 * Math.sin(t * 14.5) + beat * 0.42;
        glow(c, 505, 50, 190, 'rgba(255,44,44,0.95)', Math.min(0.95, alarm * 0.72));
        glow(c, 1135, 110, 165, 'rgba(255,44,44,0.95)', Math.min(0.92, alarm * 0.66));
        c.fillStyle = `rgba(255,28,42,${Math.min(0.24, alarm * 0.16)})`;
        c.fillRect(0, 0, VW, VH);
      });
    }

    else if (scene.id === 'vortex') {
      // Scene 2a: Exterior shot — ship straining at full thrust as the violet rift pulls it inward!
      const build = smooth(p);
      const preDropDip = p > 0.86 ? (1 - (p - 0.86) / 0.14) : 1;
      const beat = beatPulse(t, 138, 2.6);
      const turb = (4.5 + build * 7.5 + beat * 4.5) * (0.65 + 0.35 * preDropDip);
      const cam = {
        zoom: lerp(1.03, 1.18, build) + beat * 0.018 * (0.5 + 0.5 * build),
        cx: lerp(0.56, 0.43, build),
        cy: lerp(0.50, 0.46, build),
        sx: (hash(t * 53) - 0.5) * turb * 2,
        sy: (hash(t * 67) - 0.5) * turb * 1.6,
        rot: lerp(0.014, -0.024, build) + Math.sin(t * 16) * (0.006 + build * 0.006)
      };

      drawShot(ctx, img, cam, c => {
        const eyeX = 332, eyeY = 269;
        // Swirling violet/magenta/cyan rift eye glow & tightening energy rings
        const vPulse = 0.52 + 0.32 * Math.sin(t * 12) + beat * 0.25;
        glow(c, eyeX, eyeY, 270, 'rgba(186,86,255,0.88)', Math.min(0.95, vPulse * 0.48));
        glow(c, eyeX, eyeY, 150, 'rgba(130,232,255,0.85)', Math.min(0.85, (0.36 + 0.3 * Math.cos(t * 15) + beat * 0.22) * 0.38));

        // Subtle rotating spiral rings being pulled inward toward the eye
        const ringPh1 = 1 - ((t * 1.45) % 1);
        const ringPh2 = 1 - ((t * 1.45 + 0.5) % 1);
        [ringPh1, ringPh2].forEach((rp, ri) => {
          const rx = 38 + rp * 250;
          const a = Math.sin(rp * Math.PI) * (0.32 + 0.25 * build);
          c.save();
          c.translate(eyeX, eyeY);
          c.rotate(t * (ri === 0 ? 1.4 : -1.1) - 0.24);
          c.scale(0.82, 1.0);
          c.globalCompositeOperation = 'screen';
          c.strokeStyle = ri === 0 ? 'rgba(218,128,255,0.85)' : 'rgba(138,226,255,0.72)';
          c.globalAlpha = a;
          c.lineWidth = 2.6 + rp * 2.2;
          c.beginPath();
          c.arc(0, 0, rx, 0, Math.PI * 1.45);
          c.stroke();
          c.restore();
        });

        // Ripping radial vortex dust/streaks sucked toward the eye (332, 269)
        c.save();
        c.globalCompositeOperation = 'screen';
        c.lineCap = 'round';
        for (let i = 0; i < 28; i++) {
          const life = (t * (0.95 + hash(i * 3.1) * 0.9) + hash(i * 7.7)) % 1;
          const inv = 1 - life;
          const ang = hash(i * 5.3) * Math.PI * 2 + life * 1.15;
          const dist = 55 + inv * (460 + build * 140);
          const x1 = eyeX + Math.cos(ang) * dist;
          const y1 = eyeY + Math.sin(ang) * dist * 0.72;
          const x2 = eyeX + Math.cos(ang + 0.14) * (dist - 44 - life * 24);
          const y2 = eyeY + Math.sin(ang + 0.14) * (dist - 44 - life * 24) * 0.72;
          c.globalAlpha = Math.sin(life * Math.PI) * (0.35 + 0.3 * build);
          c.strokeStyle = i % 3 === 0 ? '#ffd8ff' : i % 2 === 0 ? '#a8ecff' : '#d284ff';
          c.lineWidth = 1.3 + hash(i * 2.7) * 2.1;
          c.beginPath();
          c.moveTo(x1, y1);
          c.lineTo(x2, y2);
          c.stroke();
        }
        c.restore();

        // Heavy multi-branching violet & white lightning crackling from the rift across the hull!
        const lSeed = Math.floor(t * 18);
        lightningBolt(c, eyeX, eyeY, 621, 276, 11, 40 + beat * 12, lSeed * 2.3, '#fff6ff', '#c968ff', 3.1 + beat * 1.1);
        lightningBolt(c, eyeX + 8, eyeY + 14, 617, 447, 11, 38 + beat * 12, lSeed * 5.1, '#ffffff', '#b56aff', 2.9 + beat * 1.0);
        if (Math.sin(t * 23) > -0.3 || beat > 0.4) {
          lightningBolt(c, 621, 276, 945, 224, 9, 28, lSeed * 7.7, '#eef8ff', '#a878ff', 2.1);
          lightningBolt(c, 180, 140, eyeX - 18, eyeY - 12, 8, 26, lSeed * 3.9, '#fff9e8', '#e080ff', 2.3);
        }

        // Bow impact spark bursts right where lightning strikes the twin prongs!
        sparkShower(c, 621, 276, 20, 155, 110, t, 4.2, '#ffd062', 1.65);
        sparkShower(c, 617, 447, 20, 155, 115, t, 9.6, '#ffc856', 1.6);
        glow(c, 621, 276, 74, 'rgba(255,194,96,0.92)', 0.5 + 0.3 * Math.sin(t * 32) + beat * 0.22);
        glow(c, 617, 447, 74, 'rgba(255,186,88,0.92)', 0.48 + 0.3 * Math.cos(t * 36) + beat * 0.22);

        // Twin roaring blue-plasma afterburners + warm orange throat glow anchored to the 3 nozzles!
        const thr = 0.96 + build * 0.26 + beat * 0.24;
        // Upper main nozzle (1099, 339 -> angle -1.396)
        flamePlume(c, 1099, 339, 68, 235, -1.39, t, 1.4, thr, true);
        flamePlume(c, 1088, 337, 46, 110, -1.39, t, 2.2, 0.85 + beat * 0.2, false);
        glow(c, 1105, 342, 132, 'rgba(92,216,255,0.88)', 0.42 + beat * 0.22);
        // Center auxiliary nozzle (1015, 404)
        flamePlume(c, 1015, 404, 42, 145, -1.34, t, 3.8, thr * 0.92, true);
        glow(c, 1020, 406, 78, 'rgba(104,226,255,0.8)', 0.36 + beat * 0.18);
        // Lower main nozzle (1013, 502 -> angle -1.296)
        flamePlume(c, 1013, 502, 74, 260, -1.30, t, 5.1, thr * 1.04, true);
        flamePlume(c, 1002, 499, 50, 120, -1.30, t, 6.4, 0.88 + beat * 0.22, false);
        glow(c, 1022, 506, 142, 'rgba(92,216,255,0.9)', 0.46 + beat * 0.24);

        // Subtle cyan cockpit readout glow illuminating Drake, Daniel, Lyra, and Echo inside!
        glow(c, 696, 330, 88, 'rgba(108,238,255,0.68)', 0.24 + 0.14 * Math.sin(t * 9.5));

        // Intense swirling edge pulse during the final A7 pre-drop pull into Crash!
        if (p > 0.72) {
          const pv = smooth((p - 0.72) / 0.28);
          c.save();
          c.globalCompositeOperation = 'screen';
          const vg = c.createRadialGradient(eyeX, eyeY, 60, eyeX, eyeY, 960);
          vg.addColorStop(0, `rgba(255,214,255,${pv * 0.34})`);
          vg.addColorStop(1, `rgba(170,68,255,${pv * 0.22})`);
          c.fillStyle = vg;
          c.fillRect(0, 0, VW, VH);
          c.restore();
        }
      });
    }

    else if (scene.id === 'crash') {
      // Beat-synced 138 BPM crash dive (carries full Drop 1 momentum from Scene 2a vortex!)
      const beat = Math.pow(1 - ((lt * (138 / 60)) % 1), 3.0);
      const hitPulse = ((p > 0.18 && p < 0.44) || (p > 0.58 && p < 0.88) ? 1 : 0.55) + beat * 0.65;
      const shake = 5.5 + hitPulse * 6.8;
      const cam = {
        zoom: lerp(1.15, 1.05, smooth(p)) + beat * 0.022,
        cx: lerp(0.55, 0.46, smooth(p)),
        cy: lerp(0.45, 0.53, smooth(p)),
        sx: (hash(t * 61) - 0.5) * shake * 2,
        sy: (hash(t * 73) - 0.5) * shake * 1.6,
        rot: lerp(-0.026, 0.018, p) + Math.sin(t * 19) * 0.009
      };
      const flowAngle = -0.54; // Slipstream rushing past craft from lower-left -> upper-right

      drawShot(ctx, img, cam, c => {
        // Distant jungle clearing wildfire flickering in upper-left background
        flamePlume(c, 456, 156, 46, 86, -2.55, t, 9.1, 0.88 + beat * 0.2, false);
        glow(c, 458, 150, 96, 'rgba(255,126,24,0.88)', 0.4 + 0.24 * Math.sin(t * 18) + beat * 0.16);
        smokeWisps(c, 470, 148, 0.55, -1.0, 10, 46, t, 6.2, 'rgba(54,48,44,0.38)', 0.42);

        // Twin blazing plasma exhaust jets + tearing orange engine fire between them!
        flamePlume(c, 748, 206, 82, 270, -2.1, t, 1.2, 1.05 + beat * 0.25, true);
        flamePlume(c, 878, 266, 92, 295, -2.1, t, 2.8, 1.08 + beat * 0.28, true);
        flamePlume(c, 834, 214, 98, 250, -2.08, t, 4.4, 1.0 + beat * 0.25, false);
        flamePlume(c, 920, 180, 118, 270, -2.12, t, 5.7, 0.96 + beat * 0.3, false);
        glow(c, 835, 224, 180, 'rgba(80,196,255,0.9)', 0.42 + beat * 0.22);
        glow(c, 910, 178, 165, 'rgba(255,112,24,0.95)', 0.48 + beat * 0.26);

        // Thick billowing crash smoke whipped straight back into the upper-right sky
        smokeWisps(c, 900, 192, 1.25, -0.82, 16, 68, t, 3.3, 'rgba(38,32,32,0.46)', 0.68);

        // Damage flame venting from right engine nacelle behind "07"
        flamePlume(c, 742, 366, 36, 108, -2.06, t, 6.9, 0.92 + beat * 0.28, false);
        glow(c, 742, 366, 74, 'rgba(255,134,26,0.9)', 0.45 + 0.3 * Math.sin(t * 29));

        // Center intake nose jet spitting fire
        flamePlume(c, 428, 446, 30, 82, 1.02, t, 8.2, 0.85 + beat * 0.22, false);
        glow(c, 428, 446, 56, 'rgba(255,168,48,0.88)', 0.4 + beat * 0.18);

        // Roaring branch-shattering fireball explosions on both forward prongs!
        const exp1 = 0.68 + 0.32 * Math.sin(t * 32) + beat * 0.35;
        const exp2 = 0.66 + 0.34 * Math.cos(t * 35) + beat * 0.35;
        // Multi-directional licking flames tearing off left prong impact
        flamePlume(c, 344, 404, 86, 185, -2.05, t, 11.1, 0.92 + beat * 0.28, false);
        flamePlume(c, 326, 408, 66, 132, -2.7, t, 11.8, 0.85 + beat * 0.22, false);
        flamePlume(c, 342, 412, 56, 110, -1.25, t, 12.4, 0.82 + beat * 0.2, false);
        // Right/bottom prong impact fireball + trailing flames
        flamePlume(c, 550, 560, 82, 178, -2.08, t, 13.5, 0.9 + beat * 0.28, false);
        flamePlume(c, 540, 554, 58, 116, -2.95, t, 14.1, 0.82 + beat * 0.2, false);

        glow(c, 336, 404, 152, 'rgba(255,138,24,0.96)', Math.min(0.95, exp1 * 0.68));
        glow(c, 552, 556, 138, 'rgba(255,132,20,0.94)', Math.min(0.92, exp2 * 0.64));
        sparkShower(c, 336, 405, 26, 235, 130, t, 2.2, '#ffab38', 1.65);
        sparkShower(c, 552, 556, 22, 210, 135, t, 7.8, '#ffbe4a', 1.55);

        // Air-ripping wingtip & nose vapor contrails peeling off the diving fuselage
        vortexContrail(c, 982, 366, flowAngle, 340, 5.5, t, 0.3, 0.68);
        vortexContrail(c, 476, 224, flowAngle, 260, 4.2, t, 1.9, 0.56);
        vortexContrail(c, 228, 506, flowAngle, 220, 3.4, t, 3.4, 0.44);
        vortexContrail(c, 364, 608, flowAngle, 250, 3.8, t, 4.7, 0.5);

        // Canopy golden god rays
        sunbeams(c, 160, -40, 4, 980, [0.45, 0.95], t, 'rgba(255,244,185,0.14)');

        // Intense rushing wind streaks & wind-whipped burning embers matching the 138 BPM drop!
        windStreaks(c, flowAngle, 46, 2150, t, 0.98 + beat * 0.38, 0.72);
        windEmbers(c, 36, flowAngle, 1680, t, 5.5, 0.95 + beat * 0.32);

        // Subtle warm beat-synced firelight pulse around the edges to sell the inferno & impact
        const edgeGlow = beat * 0.14;
        if (edgeGlow > 0.01) {
          c.save();
          c.globalCompositeOperation = 'screen';
          const fg = c.createRadialGradient(VW * 0.5, VH * 0.52, VW * 0.24, VW * 0.5, VH * 0.52, VW * 0.68);
          fg.addColorStop(0, 'rgba(255,140,40,0)');
          fg.addColorStop(1, `rgba(255,108,22,${edgeGlow})`);
          c.fillStyle = fg;
          c.fillRect(0, 0, VW, VH);
          c.restore();
        }
      });
    }

    else if (scene.id === 'wreck') {
      // Scene 04: Crash aftermath — Daniel, Lyra, and Drake climbing out of the smoking wreck with Echo hovering!
      const beat = beatPulse(t, 138, 3.0);
      const cam = {
        zoom: lerp(1.12, 1.03, smooth(p)) + beat * 0.01,
        cx: lerp(0.51, 0.49, smooth(p)),
        cy: lerp(0.53, 0.48, smooth(p)),
        sx: (hash(t * 47) - 0.5) * beat * 2.8,
        sy: Math.sin(t * 1.2) * 1.8 + (hash(t * 53) - 0.5) * beat * 2.0
      };
      drawShot(ctx, img, cam, c => {
        // Canopy god rays slanting down from upper-left
        sunbeams(c, 180, -40, 4, 980, [0.48, 0.98], t, 'rgba(255,244,185,0.14)');

        // Distant canopy wildfire burning upper-left
        flamePlume(c, 466, 165, 38, 76, -2.5, t, 8.1, 0.86 + beat * 0.16, false);
        glow(c, 468, 160, 86, 'rgba(255,126,24,0.85)', 0.36 + 0.2 * Math.sin(t * 17));
        smokeWisps(c, 488, 152, 0.48, -1.0, 10, 48, t, 6.2, 'rgba(54,46,42,0.42)', 0.36);

        // Smoking rear engine flame & dark billowing crash plume behind Lyra
        flamePlume(c, 956, 224, 52, 118, -2.62, t, 2.3, 0.92 + beat * 0.22, false);
        glow(c, 956, 218, 102, 'rgba(255,134,26,0.9)', 0.44 + 0.22 * Math.sin(t * 20) + beat * 0.12);
        smokeWisps(c, 962, 200, 0.55, -1.0, 14, 58, t, 3.4, 'rgba(46,38,34,0.46)', 0.4);

        // Subtle steam & smoke venting from open cockpit and scorched nose intake
        smokeWisps(c, 775, 215, 0.26, -1.0, 10, 42, t, 1.9, 'rgba(225,222,216,0.34)', 0.34);
        smokeWisps(c, 535, 315, 0.2, -1.0, 8, 36, t, 5.1, 'rgba(225,222,216,0.28)', 0.28);

        // Wind-drifted warm embers across the clearing
        windEmbers(c, 16, -0.56, 620, t, 3.2, 0.62 + beat * 0.22);

        // Echo's hover paw thrusters flickering live upper-left
        flamePlume(c, 266, 286, 20, 64, 0.08, t, 1.3, 0.88 + beat * 0.16, true);
        flamePlume(c, 314, 294, 20, 66, 0.06, t, 2.6, 0.9 + beat * 0.16, true);
      });
    }

    else if (scene.id === 'soot') {
      // Scene 05: Daniel dusting soot off his arm, Drake grimacing, Lyra holding a broken branch, Echo sparking!
      const cam = {
        zoom: lerp(1.03, 1.11, smooth(p)),
        cx: lerp(0.49, 0.52, smooth(p)),
        cy: lerp(0.50, 0.48, smooth(p)),
        sy: Math.sin(t * 1.1) * 1.4
      };
      drawShot(ctx, img, cam, c => {
        // Warm dappled sunlit canopy streaming from above
        sunbeams(c, 640, -50, 4, 960, [1.1, 2.1], t, 'rgba(255,244,185,0.14)');

        // Soft drifting dust puff near Daniel's sleeve as he brushes soot away
        smokeWisps(c, 378, 430, -0.45, -0.35, 7, 34, t, 2.1, 'rgba(232,216,192,0.26)', 0.36);

        // Echo's playful electric crackle sparks & hover paw thrusters!
        const sSeed = Math.floor(t * 16);
        if (Math.sin(t * 21) > -0.15) {
          lightningBolt(c, 710, 462, 744, 496, 5, 8, sSeed * 2.3, '#e8fbff', '#58e2ff', 1.4);
          lightningBolt(c, 770, 488, 804, 456, 5, 8, sSeed * 3.7, '#ffffff', '#64e8ff', 1.2);
        }
        glow(c, 760, 474, 48, 'rgba(92,232,255,0.72)', 0.24 + 0.18 * Math.sin(t * 24));
        flamePlume(c, 796, 618, 22, 68, 0.04, t, 1.9, 0.88, true);
        flamePlume(c, 846, 622, 22, 70, 0.02, t, 3.2, 0.9, true);

        // Gentle warm sunlit pollen bokeh
        floatingMotes(c, 12, t, 'rgba(255,242,196,0.62)', 10, 24, 2.6, true);
      });
    }

    else if (scene.id === 'check') {
      // Scene 06: Moment of relief — Daniel reassuring Lyra, Echo floating cheerfully, Drake giving thumbs up!
      const cam = {
        zoom: lerp(1.14, 1.04, smooth(p)),
        cx: lerp(0.45, 0.49, smooth(p)),
        cy: lerp(0.47, 0.50, smooth(p)),
        sy: Math.sin(t * 0.9) * 1.2
      };
      drawShot(ctx, img, cam, c => {
        // Warm golden afternoon canopy rays framing the trio
        sunbeams(c, 640, -60, 5, 980, [0.95, 2.25], t, 'rgba(255,244,185,0.16)');
        // Echo's gentle hover paw thrusters
        flamePlume(c, 496, 466, 20, 62, 0.06, t, 1.1, 0.82, true);
        flamePlume(c, 554, 470, 20, 64, 0.04, t, 2.5, 0.84, true);
        // Calm warm bokeh pollen
        floatingMotes(c, 14, t, 'rgba(255,242,196,0.65)', 10, 28, 2.8, true);
      });
    }

    else if (scene.id === 'scent') {
      // Scene 07: Crew pauses, catching woodsmoke and noticing a glowing brass lantern through the trees!
      const cam = {
        zoom: lerp(1.04, 1.16, smooth(p)),
        cx: lerp(0.49, 0.56, smooth(p)),
        cy: lerp(0.50, 0.46, smooth(p))
      };
      drawShot(ctx, img, cam, c => {
        sunbeams(c, 680, -60, 4, 980, [1.05, 2.2], t, 'rgba(255,244,185,0.15)');
        // Distant hanging brass lantern glowing warmly through the foliage
        glow(c, 792, 184, 72, 'rgba(255,208,96,0.92)', 0.42 + 0.2 * Math.sin(t * 2.8));
        // Subtle drifting woodsmoke wafting from the hidden village beyond
        smokeWisps(c, 810, 390, -0.42, -0.65, 8, 52, t, 4.3, 'rgba(232,232,224,0.22)', 0.26);
        // Echo's hover paw thrusters
        flamePlume(c, 528, 434, 20, 60, 0.06, t, 2.1, 0.84, true);
        flamePlume(c, 586, 438, 20, 62, 0.04, t, 3.4, 0.86, true);
        floatingMotes(c, 12, t, 'rgba(255,242,196,0.6)', 11, 24, 2.6, true);
      });
    }

    else if (scene.id === 'village') {
      // Scene 08: Wide reveal of the hidden canopy city forged from scrap, steam, and sunlit boughs
      const cam = {
        zoom: lerp(1.13, 1.03, smooth(p)),
        cx: lerp(0.47, 0.54, smooth(p)),
        cy: lerp(0.55, 0.45, smooth(p))
      };
      drawShot(ctx, img, cam, c => {
        sunbeams(c, 620, -60, 6, 1020, [0.85, 2.28], t, 'rgba(255,244,185,0.16)');
        // Cozy chimney smoke rising from both treehouses
        smokeWisps(c, 492, 232, 0.35, -1.0, 9, 30, t, 1.4, 'rgba(240,242,235,0.36)', 0.28);
        smokeWisps(c, 962, 158, 0.42, -1.0, 9, 34, t, 2.8, 'rgba(240,242,235,0.34)', 0.26);
        // Warm gently breathing lantern halos across the canopy bridges
        [[142, 496], [198, 536], [534, 594], [608, 608], [1072, 574], [1132, 536]].forEach(([lx, ly], i) => {
          glow(c, lx, ly, 46, 'rgba(255,204,92,0.85)', 0.26 + 0.14 * Math.sin(t * 2.1 + i * 1.3));
        });
        // Soft natural sunlit bokeh dust (no blinking glitter dots)
        floatingMotes(c, 12, t, 'rgba(255,242,196,0.65)', 10, 26, 2.8, true);
      });
    }

    else if (scene.id === 'arrival') {
      // Scene 09: Finale from behind Daniel, Drake, Lyra, and Echo overlooking the scrap-steam canopy city!
      const cam = {
        zoom: lerp(1.12, 1.02, smooth(p)),
        cx: lerp(0.53, 0.50, smooth(p)),
        cy: lerp(0.47, 0.50, smooth(p))
      };
      drawShot(ctx, img, cam, c => {
        // Radiant sunlit canopy rays spilling down between the giant trunks
        sunbeams(c, 680, -60, 6, 1020, [0.92, 2.24], t, 'rgba(255,244,185,0.18)');
        glow(c, 640, 180, 260, 'rgba(255,234,158,0.82)', 0.22 + 0.1 * Math.sin(t * 1.5));
        // Cozy chimney smoke rising above both treehouses
        smokeWisps(c, 505, 290, 0.34, -1.0, 9, 30, t, 1.6, 'rgba(240,242,235,0.34)', 0.26);
        smokeWisps(c, 960, 145, 0.42, -1.0, 9, 34, t, 3.1, 'rgba(240,242,235,0.32)', 0.24);
        // Echo hovering cheerfully upper-left with bright cyan paw thrusters
        flamePlume(c, 226, 318, 18, 56, 0.18, t, 1.7, 0.85, true);
        flamePlume(c, 274, 336, 18, 58, 0.16, t, 3.1, 0.88, true);
        // Warm glowing lanterns along the walkways & treehouses
        [[136, 488], [978, 485], [1082, 472], [1138, 444], [1182, 398]].forEach(([lx, ly], i) => {
          glow(c, lx, ly, 46, 'rgba(255,206,92,0.85)', 0.28 + 0.14 * Math.sin(t * 2.0 + i * 1.1));
        });
        // Soft sunlit golden pollen drifting upward into the bloom-out
        floatingMotes(c, 16, t, 'rgba(255,238,162,0.72)', 12, 32, 2.8, true);
      });
    }
  }

  function getSceneAt(t) {
    for (let i = 0; i < SCENES.length; i++) {
      if (t < SCENES[i].end) return { idx: i, scene: SCENES[i], lt: t - SCENES[i].start };
    }
    const last = SCENES[SCENES.length - 1];
    return { idx: SCENES.length - 1, scene: last, lt: last.end - last.start };
  }

  function render(ctx, viewW, viewH, t) {
    const scale = Math.max(viewW / VW, viewH / VH);
    const ox = (viewW - VW * scale) / 2;
    const oy = (viewH - VH * scale) / 2;

    ctx.save();
    ctx.fillStyle = '#0c0806';
    ctx.fillRect(0, 0, viewW, viewH);
    ctx.translate(ox, oy);
    ctx.scale(scale, scale);

    const { idx, scene, lt } = getSceneAt(t);
    renderScene(ctx, scene, lt, t);

    // Smooth cinematic anime transitions between beats!
    const transDur = scene.trans === 'dissolve' ? 0.65 : 0.44;
    if (idx > 0 && lt < transDur) {
      const a = 1 - smooth(lt / transDur);
      const prev = SCENES[idx - 1];
      ctx.save();
      ctx.globalAlpha = a;
      renderScene(ctx, prev, prev.end - prev.start, t);
      ctx.restore();

      // Dramatic anime flash-cuts synchronized to impact beats!
      if (scene.trans === 'flash-violet' || scene.trans === 'whip-violet') {
        ctx.fillStyle = `rgba(218,142,255,${a * (scene.trans === 'whip-violet' ? 0.68 : 0.62)})`;
        ctx.fillRect(0, 0, VW, VH);
        if (scene.trans === 'whip-violet') {
          speedLines(ctx, -0.18, 22, 2350, t, `rgba(242,212,255,${a * 0.72})`);
        }
      } else if (scene.trans === 'whip-gold') {
        ctx.fillStyle = `rgba(255,214,120,${a * 0.56})`;
        ctx.fillRect(0, 0, VW, VH);
        speedLines(ctx, -0.35, 22, 2200, t, `rgba(255,248,215,${a * 0.7})`);
      } else if (scene.trans === 'flash-white') {
        ctx.fillStyle = `rgba(255,248,230,${a * 0.72})`;
        ctx.fillRect(0, 0, VW, VH);
      } else if (scene.trans === 'flash-cyan' || scene.trans === 'whip-cyan') {
        ctx.fillStyle = `rgba(128,242,255,${a * 0.55})`;
        ctx.fillRect(0, 0, VW, VH);
        if (scene.trans === 'whip-cyan') {
          speedLines(ctx, 0, 18, 2400, t, `rgba(200,252,255,${a * 0.65})`);
        }
      } else if (scene.trans === 'bloom-gold') {
        ctx.fillStyle = `rgba(255,232,168,${a * 0.58})`;
        ctx.fillRect(0, 0, VW, VH);
      }
    }

    // Subtle animated film vignette for theater-grade depth
    const vg = ctx.createRadialGradient(VW / 2, VH / 2, VW * 0.30, VW / 2, VH / 2, VW * 0.66);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(10,7,5,0.42)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, VW, VH);

    // Opening fade from ink & radiant golden sunrise bloom into Millhaven!
    if (t < 0.75) {
      ctx.fillStyle = `rgba(12,8,6,${1 - t / 0.75})`;
      ctx.fillRect(0, 0, VW, VH);
    } else if (t > DURATION - 1.2) {
      const p = smooth((t - (DURATION - 1.2)) / 1.2);
      ctx.fillStyle = `rgba(255,234,178,${p * 0.88})`;
      ctx.fillRect(0, 0, VW, VH);
    }

    ctx.restore();
    return getCaptionAt(t);
  }

  window.SolsticeCutscene = {
    DURATION,
    SCENES,
    SUBTITLES,
    getSceneAt,
    getCaptionAt,
    render
  };
})();
