/* Solstice Rift — Animated Anime Cutscene Player
 * Brings assets/cutscene/scene-01.jpg through scene-09.jpg to life
 * with real-time camera choreography, anime transitions, and scene-anchored VFX
 * (thrusters, lightning, sparks, plasma beams, smoke, sunbeams, fireflies).
 */
(function () {
  'use strict';

  const VW = 1280;
  const VH = 720;

  const SCENES = [
    {
      start: 0.0, end: 4.2, id: 'orbit', file: '/assets/cutscene/scene-01.jpg',
      caption: 'High above the old world, the crew drifted past the last quiet orbit.',
      trans: 'fade'
    },
    {
      start: 4.2, end: 8.6, id: 'rift', file: '/assets/cutscene/scene-02.jpg',
      caption: 'Then the sky tore open — and somebody chewed the wrong conduit.',
      trans: 'flash-violet'
    },
    {
      start: 8.6, end: 13.0, id: 'crash', file: '/assets/cutscene/scene-03.jpg',
      caption: 'Brace for impact! Straight through the canopy!',
      trans: 'whip-gold'
    },
    {
      start: 13.0, end: 17.0, id: 'wreck', file: '/assets/cutscene/scene-04.jpg',
      caption: 'Not the landing they planned — but they walked away swinging.',
      trans: 'flash-white'
    },
    {
      start: 17.0, end: 21.4, id: 'village', file: '/assets/cutscene/scene-05.jpg',
      caption: 'Hidden high in the boughs stood a village forged from scrap and sun.',
      trans: 'dissolve'
    },
    {
      start: 21.4, end: 25.6, id: 'forge', file: '/assets/cutscene/scene-06.jpg',
      caption: 'Wait — hold fire! That wasn’t an invasion!',
      trans: 'flash-cyan'
    },
    {
      start: 25.6, end: 29.4, id: 'faceoff', file: '/assets/cutscene/scene-07.jpg',
      caption: 'Sparks flew, blades rose, and every hammer stopped mid-swing.',
      trans: 'whip-cyan'
    },
    {
      start: 29.4, end: 33.4, id: 'standoff', file: '/assets/cutscene/scene-08.jpg',
      caption: 'One spark from a brawl — or the start of an alliance.',
      trans: 'flash-cyan'
    },
    {
      start: 33.4, end: 38.4, id: 'citadel', file: '/assets/cutscene/scene-09.jpg',
      caption: 'Beyond the canopy, the Sunken Bell awaits.',
      trans: 'bloom-gold'
    }
  ];
  const DURATION = 38.4;

  // Preload all 9 storyboard frames immediately for seamless 60fps playback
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

  function floatingMotes(ctx, count, t, color, speed = 16, drift = 36, size = 3) {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    for (let i = 0; i < count; i++) {
      const fx = (((hash(i * 5.7) * VW) + Math.sin(t * 0.72 + i * 1.4) * drift) % VW + VW) % VW;
      const fy = (((hash(i * 3.9) * VH) - t * speed * (0.65 + (i % 4) * 0.22)) % VH + VH) % VH;
      const pulse = 0.2 + 0.8 * Math.abs(Math.sin(t * (1.8 + (i % 3) * 0.7) + i * 1.9));
      const r = size * (0.55 + hash(i * 8.3) * 0.85);
      glow(ctx, fx, fy, r * 4.5, color, pulse * 0.55);
      ctx.globalAlpha = pulse;
      ctx.fillStyle = '#fff9d8';
      ctx.beginPath();
      ctx.arc(fx, fy, r * 0.7, 0, Math.PI * 2);
      ctx.fill();
    }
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
      // Dramatic alarm turbulence shaking the cockpit while pushing toward the rift & guilty cat!
      const turb = 5.5 + 4.5 * Math.sin(t * 26);
      const cam = {
        zoom: lerp(1.07, 1.18, smooth(p)),
        cx: lerp(0.46, 0.54, smooth(p)),
        cy: lerp(0.48, 0.52, smooth(p)),
        sx: (hash(t * 43) - 0.5) * turb * 2,
        sy: (hash(t * 59) - 0.5) * turb * 1.6,
        rot: Math.sin(t * 11) * 0.012
      };
      drawShot(ctx, img, cam, c => {
        // Swirling violet/gold Rift vortex pulse outside window
        const rPulse = 0.4 + 0.35 * Math.sin(t * 9);
        glow(c, 240, 185, 220, 'rgba(210,96,255,0.85)', rPulse * 0.55);
        glow(c, 240, 185, 130, 'rgba(255,198,92,0.85)', (0.4 + 0.35 * Math.cos(t * 12)) * 0.4);
        // Animated branching lightning arcs crackling from the rift!
        const lSeed = Math.floor(t * 15);
        lightningBolt(c, 235, 185, 675, 165, 9, 34, lSeed * 2.1, '#fff8cc', '#ffb240', 3.0);
        if (Math.sin(t * 19) > -0.25) {
          lightningBolt(c, 250, 210, 560, 290, 8, 28, lSeed * 4.7, '#ffffff', '#c068ff', 2.4);
        }
        // Cascading golden sparks from overhead torn conduits + guilty cat's sparking wire!
        sparkShower(c, 582, 54, 18, 175, 240, t, 3.1, '#ffcf5c', 1.35);
        sparkShower(c, 1148, 102, 12, 135, 210, t, 8.4, '#ffda78', 1.25);
        sparkShower(c, 804, 520, 16, 130, 200, t, 12.7, '#ffe066', 1.5);
        glow(c, 804, 520, 46, 'rgba(255,214,96,0.95)', 0.48 + 0.42 * Math.sin(t * 36));
        // Hover-cat thrusters firing harder in panic
        thrusterJet(c, 616, 614, 18, 66, 0.14, t, 4.1);
        thrusterJet(c, 686, 618, 18, 68, 0.08, t, 5.9);
        // Pulsing red emergency alarm wash across ceiling & frame!
        const alarm = 0.5 + 0.5 * Math.sin(t * 13.5);
        glow(c, 505, 50, 170, 'rgba(255,44,44,0.92)', alarm * 0.68);
        glow(c, 1135, 110, 145, 'rgba(255,44,44,0.92)', alarm * 0.62);
        c.fillStyle = `rgba(255,28,42,${alarm * 0.13})`;
        c.fillRect(0, 0, VW, VH);
      });
    }

    else if (scene.id === 'crash') {
      // High-energy diagonal crash dive with speed lines, banking roll & branch explosions!
      const hitPulse = (p > 0.25 && p < 0.48) || (p > 0.62 && p < 0.85) ? 1 : 0.45;
      const shake = 5 + hitPulse * 6.5;
      const cam = {
        zoom: lerp(1.14, 1.05, smooth(p)),
        cx: lerp(0.55, 0.46, smooth(p)),
        cy: lerp(0.45, 0.53, smooth(p)),
        sx: (hash(t * 61) - 0.5) * shake * 2,
        sy: (hash(t * 73) - 0.5) * shake * 1.6,
        rot: lerp(-0.025, 0.018, p) + Math.sin(t * 18) * 0.008
      };
      drawShot(ctx, img, cam, c => {
        // Blazing rocket exhaust flares + billowing smoke behind the ship!
        thrusterJet(c, 815, 224, 58, 175, -2.05, t, 1.4);
        thrusterJet(c, 922, 260, 56, 170, -2.05, t, 2.9);
        smokeWisps(c, 900, 200, 1.15, -0.85, 14, 62, t, 3.3, 'rgba(42,36,36,0.42)', 0.58);
        smokeWisps(c, 480, 160, 0.45, -1.0, 8, 42, t, 6.2, 'rgba(65,58,52,0.32)', 0.36);
        // Fiery branch-shattering explosions on both forward prongs!
        const exp1 = 0.6 + 0.4 * Math.sin(t * 28);
        const exp2 = 0.6 + 0.4 * Math.cos(t * 31);
        glow(c, 336, 405, 118, 'rgba(255,152,32,0.95)', exp1 * 0.68);
        glow(c, 558, 540, 108, 'rgba(255,142,26,0.92)', exp2 * 0.6);
        sparkShower(c, 336, 405, 20, 195, 160, t, 2.2, '#ffab38', 1.45);
        sparkShower(c, 558, 540, 16, 170, 160, t, 7.8, '#ffbe4a', 1.35);
        // Canopy golden god rays
        sunbeams(c, 160, -40, 4, 980, [0.45, 0.95], t, 'rgba(255,244,185,0.16)');
        // High-speed anime streak lines along the dive vector!
        speedLines(c, -0.52, 26, 1550, t, 'rgba(255,246,210,0.42)');
      });
    }

    else if (scene.id === 'wreck') {
      // Dramatic low-angle slow push-up hero arrival reveal!
      const cam = {
        zoom: lerp(1.12, 1.03, smooth(p)),
        cx: lerp(0.51, 0.49, smooth(p)),
        cy: lerp(0.54, 0.47, smooth(p)),
        sy: Math.sin(t * 1.2) * 2
      };
      drawShot(ctx, img, cam, c => {
        // Sunbeams sweeping gently down through canopy clearing
        sunbeams(c, 560, -50, 5, 980, [0.85, 2.25], t, 'rgba(255,244,182,0.19)');
        // Rising smoke & crackling flames from the crashed hull + ground ember fire
        smokeWisps(c, 600, 190, 0.28, -1.0, 12, 54, t, 4.1, 'rgba(54,46,42,0.45)', 0.32);
        glow(c, 565, 202, 72, 'rgba(255,142,32,0.92)', 0.48 + 0.28 * Math.sin(t * 19));
        glow(c, 1080, 558, 86, 'rgba(255,148,38,0.88)', 0.44 + 0.28 * Math.cos(t * 16));
        sparkShower(c, 1080, 558, 10, 90, -140, t, 5.5, '#ffbe48', 0.9);
        // Hover-cat jets flickering live beside Rowan
        thrusterJet(c, 428, 552, 18, 56, 0.05, t, 1.3);
        thrusterJet(c, 480, 578, 18, 60, 0.04, t, 2.6);
        // Lyra's skyward plasma pistol beam blazing with live flare & pulse!
        beamOverlay(c, 1072, 162, 1295, -18, t, 0.95, 16);
        // Floating sunlit jungle dust motes
        floatingMotes(c, 16, t, 'rgba(255,238,162,0.82)', 18, 32, 2.8);
      });
    }

    else if (scene.id === 'village') {
      // Majestic crane rise & gentle drift inside the towering treehouse village
      const cam = {
        zoom: lerp(1.13, 1.03, smooth(p)),
        cx: lerp(0.47, 0.54, smooth(p)),
        cy: lerp(0.55, 0.45, smooth(p))
      };
      drawShot(ctx, img, cam, c => {
        sunbeams(c, 620, -60, 6, 1020, [0.85, 2.28], t, 'rgba(255,244,185,0.21)');
        // Iconic waterfall of golden welder sparks from upper scaffolding!
        glow(c, 742, 166, 62, 'rgba(255,220,108,0.95)', 0.58 + 0.4 * Math.sin(t * 27));
        sparkShower(c, 742, 168, 28, 155, 260, t, 8.9, '#ffd45e', 1.15);
        // Cozy chimney smoke rising from both treehouses
        smokeWisps(c, 492, 232, 0.35, -1.0, 8, 28, t, 1.4, 'rgba(240,242,235,0.34)', 0.28);
        smokeWisps(c, 962, 158, 0.42, -1.0, 8, 32, t, 2.8, 'rgba(240,242,235,0.32)', 0.26);
        // Warm gently breathing lantern halos across the canopy
        [[142, 496], [198, 536], [534, 594], [608, 608], [1072, 574], [1132, 536]].forEach(([lx, ly], i) => {
          glow(c, lx, ly, 46, 'rgba(255,204,92,0.85)', 0.28 + 0.16 * Math.sin(t * 2.4 + i * 1.3));
        });
        floatingMotes(c, 22, t, 'rgba(255,238,158,0.88)', 14, 38, 2.6);
      });
    }

    else if (scene.id === 'forge') {
      // Tense push-in with subtle heavy steam-engine vibration
      const cam = {
        zoom: lerp(1.04, 1.14, smooth(p)),
        cx: lerp(0.50, 0.46, smooth(p)),
        cy: lerp(0.50, 0.47, smooth(p)),
        sx: Math.sin(t * 32) * 1.3,
        sy: Math.cos(t * 27) * 1.1
      };
      drawShot(ctx, img, cam, c => {
        // Chugging white steam plume from brass locomotive smokestack
        smokeWisps(c, 742, 168, 0.22, -1.0, 12, 44, t, 2.5, 'rgba(245,245,240,0.42)', 0.44);
        // Forge hearth & brazier glow + live embers
        glow(c, 616, 252, 86, 'rgba(255,148,40,0.9)', 0.42 + 0.24 * Math.sin(t * 14));
        glow(c, 998, 448, 72, 'rgba(255,148,40,0.88)', 0.42 + 0.24 * Math.cos(t * 16));
        sparkShower(c, 892, 228, 16, 120, 180, t, 6.1, '#ffd05c', 1.25);
        // Lyra's diagonal skyward warning plasma beam!
        beamOverlay(c, 558, 242, 864, -18, t, 1.0, 16);
        // Crackling energy aura along Bram's glowing blue baton
        glow(c, 540, 412, 58, 'rgba(104,234,255,0.85)', 0.36 + 0.22 * Math.sin(t * 24));
        lightningBolt(c, 496, 384, 594, 434, 6, 10, Math.floor(t * 16), '#ffffff', '#68e8ff', 1.5);
      });
    }

    else if (scene.id === 'faceoff') {
      // Dynamic tense drift across the stand-off between crew and mechanics
      const cam = {
        zoom: lerp(1.12, 1.04, smooth(p)),
        cx: lerp(0.41, 0.56, smooth(p)),
        cy: lerp(0.49, 0.51, smooth(p)),
        sx: Math.sin(t * 28) * 1.4,
        sy: Math.cos(t * 23) * 1.2
      };
      drawShot(ctx, img, cam, c => {
        // Hover-cat thrusters high left
        thrusterJet(c, 260, 290, 16, 48, 0.08, t, 3.3);
        thrusterJet(c, 304, 296, 16, 52, 0.06, t, 4.9);
        // Lyra's horizontal plasma muzzle flare pointed straight across the deck
        beamOverlay(c, 578, 326, 735, 326, t, 0.78, 12);
        // Bram's glowing raised energy baton sizzling overhead
        glow(c, 414, 180, 62, 'rgba(102,236,255,0.88)', 0.38 + 0.22 * Math.sin(t * 26));
        lightningBolt(c, 396, 262, 432, 96, 6, 12, Math.floor(t * 18) * 1.9, '#ffffff', '#5ae2ff', 1.6);
        // Steaming forge locomotive + brazier + flying welding sparks
        smokeWisps(c, 875, 195, 0.25, -1.0, 12, 48, t, 7.1, 'rgba(244,244,238,0.44)', 0.42);
        glow(c, 550, 422, 68, 'rgba(255,148,38,0.9)', 0.45 + 0.22 * Math.sin(t * 15));
        sparkShower(c, 964, 444, 16, 118, 190, t, 9.2, '#ffd460', 1.25);
        // Subtle glint sweeping along Rowan's drawn blade
        const sheen = (p * 1.8) % 1;
        glow(c, lerp(165, 345, sheen), lerp(448, 535, sheen), 32, 'rgba(255,255,255,0.9)', Math.sin(sheen * Math.PI) * 0.65);
      });
    }

    else if (scene.id === 'standoff') {
      // Intense anime slow push-in close-up with pulsing cyan gun-glare on the captain!
      const cam = {
        zoom: lerp(1.04, 1.18, smooth(p)),
        cx: lerp(0.50, 0.47, smooth(p)),
        cy: lerp(0.45, 0.41, smooth(p)),
        rot: lerp(0.0, -0.012, smooth(p)),
        sx: Math.sin(t * 19) * 0.9,
        sy: Math.cos(t * 23) * 0.7
      };
      drawShot(ctx, img, cam, c => {
        // Drifting alley steam between the two rivals
        smokeWisps(c, 610, 470, 0.16, -0.75, 8, 66, t, 10.2, 'rgba(235,235,228,0.22)', 0.26);
        // Roaring cyan plasma flare blasting diagonally off Lyra's pistol muzzle!
        beamOverlay(c, 616, 148, 390, -28, t, 1.05, 22);
        sparkShower(c, 616, 148, 14, 160, 120, t, 14.3, '#88f4ff', 1.45);
        // Pulsing cyan weapon-glare reflecting across the Sky-Smith Captain's jaw & cheek!
        glow(c, 430, 265, 118, 'rgba(92,232,255,0.72)', 0.22 + 0.16 * Math.sin(t * 28));
        // Warm lantern flicker in background
        glow(c, 92, 262, 58, 'rgba(255,198,86,0.85)', 0.34 + 0.15 * Math.sin(t * 3.1));
        glow(c, 1205, 240, 58, 'rgba(255,198,86,0.85)', 0.34 + 0.15 * Math.cos(t * 2.8));
      });
    }

    else if (scene.id === 'citadel') {
      // Emotional sunrise finale crane pull-back revealing the golden citadel & valley
      const cam = {
        zoom: lerp(1.14, 1.02, smooth(p)),
        cx: lerp(0.56, 0.50, smooth(p)),
        cy: lerp(0.46, 0.50, smooth(p))
      };
      drawShot(ctx, img, cam, c => {
        // Radiant pulsing sunrise bloom behind the golden citadel spires
        glow(c, 960, 245, 290, 'rgba(255,232,148,0.88)', 0.3 + 0.14 * Math.sin(t * 1.4));
        // Delicate animated river sunlight glints
        for (let i = 0; i < 6; i++) {
          const gy = 345 + i * 32;
          const gx = 910 - i * 24 + Math.sin(t * 1.7 + i) * 14;
          glow(c, gx, gy, 24, 'rgba(255,244,190,0.85)', 0.18 + 0.28 * Math.pow(Math.sin(t * 2.1 + i * 1.3), 2));
        }
        // Hover-cat paw jets flickering playfully beside the party
        thrusterJet(c, 386, 266, 16, 46, 0.32, t, 1.7);
        thrusterJet(c, 456, 298, 16, 48, 0.26, t, 3.1);
        // Warm glowing lanterns hanging left & right
        glow(c, 198, 166, 62, 'rgba(255,208,96,0.9)', 0.36 + 0.16 * Math.sin(t * 2.2));
        glow(c, 1166, 118, 62, 'rgba(255,208,96,0.9)', 0.36 + 0.16 * Math.cos(t * 1.9));
        // Enchanting golden fireflies drifting across the balcony & forest valley!
        floatingMotes(c, 30, t, 'rgba(255,232,132,0.95)', 16, 48, 3.2);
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
      if (scene.trans === 'flash-violet') {
        ctx.fillStyle = `rgba(218,142,255,${a * 0.62})`;
        ctx.fillRect(0, 0, VW, VH);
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
    return scene.caption;
  }

  window.SolsticeCutscene = {
    DURATION,
    SCENES,
    getSceneAt,
    render
  };
})();
