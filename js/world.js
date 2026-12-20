/* Mundo 3D: escenarios, obstáculos, coleccionables y generador de filas sin combinaciones imposibles. */
(function (S) {
  'use strict';
  const T = THREE, PI = Math.PI;
  const LANE = 2.2, TILE = 24, NT = 11, BACK = 3;
  const rand = S.rand, pick = S.pick;

  const ZONES = [
    { id: 0, name: 'LA ESTACIÓN', start: 0, sky: 0x9fe7ea, fog: 0xbdeff0, hemiS: 0xffffff, hemiG: 0xb9d6d6, dir: 0xfff3dd, sunC: 0xffc9a0, sunO: 1, near: 30, far: 170 },
    { id: 1, name: 'EL ESTUDIO', start: 800, sky: 0x16324f, fog: 0x1b3f63, hemiS: 0xb8e6ff, hemiG: 0x1d3552, dir: 0xe0f3ff, sunC: 0x19d3da, sunO: 0, near: 24, far: 150 },
    { id: 2, name: 'LA CIUDAD', start: 1900, sky: 0x9ad8ff, fog: 0xffdcbf, hemiS: 0xfff4e4, hemiG: 0xd9b99a, dir: 0xfff0d0, sunC: 0xffb36b, sunO: 1, near: 30, far: 175 },
    { id: 3, name: 'LA GRAN ESCAPADA', start: 3200, sky: 0x3a2a6b, fog: 0x7a3f8f, hemiS: 0xe0c4ff, hemiG: 0x3a2060, dir: 0xffc7f0, sunC: 0xff5fd0, sunO: 1, near: 26, far: 160 }
  ];
  function zoneAt(s) { let z = 0; for (let i = 0; i < ZONES.length; i++) if (s >= ZONES[i].start) z = i; return z; }
  function diffAt(s) { return S.clamp(s / 4200, 0, 1); }

  // ---------- Texturas de suelo ----------
  function groundTex(zi) {
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 512;
    const x = cv.getContext('2d');
    const W = 512, ux = (u) => (u + 3.8) / 7.6 * W;
    const noise = (n, col, a) => { x.fillStyle = col; x.globalAlpha = a; for (let i = 0; i < n; i++) x.fillRect(Math.random() * W, Math.random() * W, 2 + Math.random() * 3, 2 + Math.random() * 3); x.globalAlpha = 1; };
    if (zi === 0) {
      x.fillStyle = '#8fa8ae'; x.fillRect(0, 0, W, W);
      noise(900, '#6f8991', 0.6); noise(500, '#b6c9cd', 0.6);
      [-1, 0, 1].forEach(l => {
        const c = l * LANE;
        for (let y = 0; y < W; y += 51) { x.fillStyle = '#8a6a4a'; x.fillRect(ux(c - 0.95), y + 10, ux(c + 0.95) - ux(c - 0.95), 15); x.fillStyle = '#6e5238'; x.fillRect(ux(c - 0.95), y + 22, ux(c + 0.95) - ux(c - 0.95), 3); }
        x.fillStyle = '#dfe7ea'; x.fillRect(ux(c - 0.62), 0, 9, W); x.fillRect(ux(c + 0.62) - 9, 0, 9, W);
        x.fillStyle = '#9aa7ad'; x.fillRect(ux(c - 0.62) + 9, 0, 3, W); x.fillRect(ux(c + 0.62) - 12, 0, 3, W);
      });
    } else if (zi === 1) {
      x.fillStyle = '#12294a'; x.fillRect(0, 0, W, W);
      x.strokeStyle = 'rgba(25,211,218,0.28)'; x.lineWidth = 2;
      for (let i = 0; i <= 8; i++) { x.beginPath(); x.moveTo(0, i * 64); x.lineTo(W, i * 64); x.stroke(); }
      for (let i = 0; i <= 8; i++) { x.beginPath(); x.moveTo(i * 64, 0); x.lineTo(i * 64, W); x.stroke(); }
      [-1.1, 1.1].forEach(b => { x.fillStyle = '#19d3da'; x.fillRect(ux(b) - 5, 0, 10, W); x.fillStyle = 'rgba(25,211,218,0.25)'; x.fillRect(ux(b) - 14, 0, 28, W); });
      x.fillStyle = 'rgba(255,111,181,0.5)';
      for (let y = 0; y < W; y += 128) { x.fillRect(ux(-LANE) - 25, y + 40, 50, 8); x.fillRect(ux(0) - 25, y + 104, 50, 8); x.fillRect(ux(LANE) - 25, y + 40, 50, 8); }
    } else if (zi === 2) {
      x.fillStyle = '#4b5666'; x.fillRect(0, 0, W, W);
      noise(1400, '#3c4654', 0.7); noise(700, '#667385', 0.5);
      [-1.1, 1.1].forEach(b => { for (let y = 0; y < W; y += 128) { x.fillStyle = '#fff0d6'; x.fillRect(ux(b) - 4, y + 20, 8, 70); } });
      x.fillStyle = 'rgba(255,240,214,0.25)';
      for (let y = 0; y < W; y += 128) [-1, 0, 1].forEach(l => { x.fillRect(ux(l * LANE) - 3, y + 60, 6, 6); });
    } else {
      x.fillStyle = '#1a1038'; x.fillRect(0, 0, W, W);
      noise(500, '#2c1b5a', 0.8);
      [-1.1, 1.1].forEach((b, i) => { x.fillStyle = i ? '#ff4fd8' : '#19e6ff'; x.fillRect(ux(b) - 5, 0, 10, W); x.globalAlpha = 0.25; x.fillRect(ux(b) - 16, 0, 32, W); x.globalAlpha = 1; });
      x.strokeStyle = 'rgba(255,230,90,0.7)'; x.lineWidth = 6;
      [-1, 0, 1].forEach(l => { for (let y = 0; y < W; y += 128) { const c = ux(l * LANE); x.beginPath(); x.moveTo(c - 22, y + 70); x.lineTo(c, y + 40); x.lineTo(c + 22, y + 70); x.stroke(); } });
    }
    const t = new T.CanvasTexture(cv);
    t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(1, TILE / 8); t.anisotropy = 4;
    return t;
  }

  // ---------- Decorado lateral de cada tile (por escenario) ----------
  const PASTEL = [0xff9f80, 0x7fe0d8, 0xffd9a8, 0xa8e6cf, 0xfff1c9, 0x8ec5ff, 0xffb3c7];
  function windows(b, x, sd, z, w, h, rows, cols, lit, litColor) {
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const on = Math.random() < lit;
      b.box(x, 2.2 + r * 1.8, z - w / 2 + (c + 0.5) * (w / cols), 0.08, 0.9, Math.min(0.9, w / cols - 0.4), on ? litColor : 0x35506e, { glow: on });
    }
  }
  const decor = {
    0(b, ex) {
      [-1, 1].forEach(sd => {
        b.box(sd * 6.3, 0.35, 0, 4.8, 0.7, TILE, 0xf2e4cc);
        b.box(sd * 3.95, 0.36, 0, 0.3, 0.74, TILE, 0x2ec4b6);
        b.box(sd * 4.25, 0.71, 0, 0.18, 0.03, TILE, 0xffd34d);
        [-6, 6].forEach(z => b.cyl(sd * 4.8, 2.6, z, 0.34, 4.6, 0.34, 0x2ec4b6));
        b.box(sd * 6.6, 5.0, 0, 4.7, 0.22, TILE, 0xffb98a);
        b.box(sd * 4.3, 4.8, 0, 0.2, 0.45, TILE, 0x2ec4b6);
        [-6, 6].forEach(z => b.sph(sd * 5.0, 4.7, z, 0.5, 0.18, 0.5, 0xfff4c8, { glow: true }));
        if (Math.random() < 0.6) { const z = rand(-8, 8); b.box(sd * 5.5, 1.0, z, 0.7, 0.1, 2.0, 0xa97c50); b.box(sd * 5.5, 0.85, z, 0.6, 0.3, 1.9, 0x7a5535); b.box(sd * 5.8, 1.35, z, 0.1, 0.6, 2.0, 0xa97c50); }
        // señal ferroviaria
        if (Math.random() < 0.5) { const z = rand(-8, 8); b.cyl(sd * 3.78, 2.3, z, 0.12, 3.2, 0.12, 0x555e68); b.box(sd * 3.78, 3.6, z, 0.34, 0.85, 0.3, 0x1b1f26); const g = Math.random() < 0.5; b.sph(sd * 3.78, 3.85, z + 0.17, 0.2, 0.2, 0.1, g ? 0x2f4a36 : 0xff3b3b, { glow: !g }); b.sph(sd * 3.78, 3.4, z + 0.17, 0.2, 0.2, 0.1, g ? 0x38ff7a : 0x4a2f2f, { glow: g }); }
        // edificios lejanos
        for (let i = 0; i < 2; i++) {
          const w = rand(4, 6), d = rand(5, 8), h = rand(5, 10), z = -6 + i * 12 + rand(-1.5, 1.5), x = sd * (11 + d / 2);
          b.box(x, h / 2, z, d, h, w, pick(PASTEL));
          b.box(x, h + 0.2, z, d + 0.3, 0.4, w + 0.3, 0x2d6a6a);
          windows(b, sd * 11 - sd * 0.0, sd, z, w, h, Math.min(4, Math.floor((h - 2) / 1.8)), 2, 0.4, 0xfff2a8);
        }
      });
    },
    1(b, ex) {
      const c = pick([0x19d3da, 0xff6fb5, 0xffd166, 0x7cf29c]);
      [-1, 1].forEach(sd => {
        b.box(sd * 7.6, 3.5, 0, 0.4, 7, TILE, 0x0d1f38);
        for (let i = 0; i < 3; i++) b.box(sd * 7.32, 1.3 + i * 1.7, 0, 0.1, 0.35, TILE - 1, i === 1 ? 0xff6fb5 : c, { glow: true });
        b.box(sd * 5.9, 0.15, 0, 4.2, 0.3, TILE, 0x1b3350);
        b.box(sd * 3.95, 0.16, 0, 0.2, 0.32, TILE, 0x19d3da, { glow: true });
        if (Math.random() < 0.65) { const z = rand(-8, 8); b.cyl(sd * 5.4, 1.25, z, 0.1, 2.5, 0.1, 0x8a96a3); b.box(sd * 5.4, 2.85, z, 0.2, 1.9, 1.5, 0xfff1d0, { glow: true }); b.box(sd * 5.5, 2.85, z, 0.1, 2.0, 1.6, 0x20262e); }
        if (Math.random() < 0.55) { const z = rand(-8, 8); for (let k = 0; k < 3; k++) { const a = k * 2.1; b.box(sd * 5.6 + Math.cos(a) * 0.2, 0.75, z + Math.sin(a) * 0.2, 0.05, 1.6, 0.05, 0x20262e, { rx: Math.sin(a) * 0.3, rz: -Math.cos(a) * 0.3 }); } b.box(sd * 5.6, 1.7, z, 0.5, 0.45, 0.8, 0x20262e); b.cyl(sd * 5.6, 1.7, z + 0.55, 0.3, 0.4, 0.3, 0x2ec4b6, { rx: PI / 2 }); b.sph(sd * 5.6, 1.98, z + 0.2, 0.08, 0.08, 0.08, 0xff3b3b, { glow: true }); }
        if (Math.random() < 0.45) { const z = rand(-8, 8); ex.push({ sign: 'ON AIR', w: 1.8, h: 0.7, x: sd * 7.1, y: 4.6, z, ry: -sd * PI / 2, opt: { bg: '#d62f3a', fg: '#ffffff', w: 256, h: 100 } }); }
      });
      b.box(0, 6.4, 0, 14, 0.3, 0.35, 0xb8c4d0);
      [-7, 7].forEach(x => b.cyl(x, 3.2, 0, 0.3, 6.4, 0.3, 0xb8c4d0));
      [-4.5, -1.5, 1.5, 4.5].forEach((x, i) => { b.cone(x, 6.0, 0, 0.55, 0.5, 0.55, 0x15191f, { rx: PI }); b.sph(x, 5.72, 0, 0.36, 0.14, 0.36, [0xfff1d0, 0xff6fb5, 0x19d3da, 0xffd166][i], { glow: true }); });
      ex.push({ beam: true, x: -3, color: 0xff6fb5 }); ex.push({ beam: true, x: 3, color: 0x19d3da });
    },
    2(b, ex) {
      [-1, 1].forEach(sd => {
        b.box(sd * 5.7, 0.12, 0, 3.8, 0.24, TILE, 0xe9dcc6);
        b.box(sd * 3.85, 0.14, 0, 0.3, 0.28, TILE, 0xcfc1a8);
        for (let i = 0; i < 2; i++) {
          const w = rand(4.2, 6), d = rand(5, 7), h = rand(6, 14), z = -6 + i * 12 + rand(-1.2, 1.2), x = sd * (8.4 + d / 2);
          b.box(x, h / 2, z, d, h, w, pick(PASTEL));
          b.box(x, h + 0.15, z, d + 0.3, 0.3, w + 0.3, 0xffffff);
          windows(b, sd * 8.4, sd, z, w, h, Math.min(5, Math.floor((h - 2.5) / 1.8)), 3, 0.5, 0xfff2a8);
          for (let k = 0; k < 5; k++) b.box(sd * 7.8, 2.45, z - w / 2 + (k + 0.5) * (w / 5), 1.3, 0.15, w / 5 - 0.02, k % 2 ? 0xffffff : 0x2ec4b6, { rz: -sd * 0.2 });
        }
        b.cyl(sd * 4.3, 2.3, 6, 0.12, 4.6, 0.12, 0x35495e); b.box(sd * 4.0, 4.55, 6, 0.8, 0.1, 0.1, 0x35495e); b.sph(sd * 3.7, 4.45, 6, 0.4, 0.2, 0.4, 0xfff0c0, { glow: true });
        const tz = rand(-9, -1); b.cyl(sd * 5.2, 0.9, tz, 0.25, 1.8, 0.25, 0x7a5535); b.sph(sd * 5.2, 2.5, tz, 1.5, 1.4, 1.5, 0x5fcf7a); b.sph(sd * 5.4, 3.3, tz + 0.2, 1.0, 0.9, 1.0, 0x7fe08f);
        if (Math.random() < 0.3) { const z = rand(-8, 8); b.cyl(sd * 5.0, 2.0, z, 0.15, 4, 0.15, 0x35495e); ex.push({ sign: 'SFL', w: 3.2, h: 1.6, x: sd * 5.0, y: 4.6, z, ry: -sd * 0.4, opt: { bg: '#2ec4b6', fg: '#fff0d6', w: 256, h: 128, double: true }, double: true }); }
      });
    },
    3(b, ex) {
      const neon = [0x19e6ff, 0xff4fd8, 0xffe65a];
      [-1, 1].forEach(sd => {
        b.box(sd * 6.3, 0.05, 0, 4.8, 0.1, TILE, 0x1a1040);
        b.box(sd * 3.95, 0.2, 0, 0.14, 0.14, TILE, sd > 0 ? 0xff4fd8 : 0x19e6ff, { glow: true });
        for (let i = 0; i < 2; i++) {
          const w = rand(4, 6), d = rand(5, 8), h = rand(7, 16), z = -6 + i * 12 + rand(-1.2, 1.2), x = sd * (9.5 + d / 2), c = pick(neon);
          b.box(x, h / 2, z, d, h, w, 0x20164a);
          b.box(sd * 9.45, h / 2, z - w / 2, 0.1, h, 0.12, c, { glow: true }); b.box(sd * 9.45, h / 2, z + w / 2, 0.1, h, 0.12, c, { glow: true });
          b.box(sd * 9.45, h, z, 0.12, 0.12, w, c, { glow: true });
          windows(b, sd * 9.4, sd, z, w, h, Math.min(5, Math.floor((h - 2) / 1.8)), 2, 0.35, c);
        }
        const bx = sd * rand(5, 12), bz = rand(-10, 10);
        b.box(bx, rand(6, 14), bz, 0.12, rand(4, 9), 0.12, pick(neon), { glow: true });
        b.sph(sd * rand(5, 9), rand(5, 9), rand(-10, 10), 0.5, 0.5, 0.5, pick(neon), { glow: true });
      });
    }
  };

  // ---------- Obstáculos ----------
  const STRIPE = [0xffffff, 0xff7a2f];
  function mkTrain(zi) {
    const b = new S.Batch(), L = Math.round(rand(9, 15)), ex = [];
    let pal = pick([[0x2ec4b6, 0xfff0d6], [0xff9f80, 0xfff0d6], [0x4aa3df, 0xfff0d6], [0xffd166, 0x2ec4b6], [0xa8e6cf, 0x2d6a6a]]);
    if (zi === 3) pal = pick([[0x2a1f5c, 0x19e6ff], [0x3d1a5e, 0xff4fd8]]);
    if (zi === 1) pal = pick([[0x1f3a5f, 0xff6fb5], [0x2d4a6b, 0x19d3da]]);
    const dark = zi >= 1 && zi !== 2;
    b.box(0, 1.75, 0, 1.9, 2.7, L, pal[0]);
    b.box(0, 0.85, 0, 1.94, 0.3, L + 0.02, pal[1]);
    b.box(0, 3.17, 0, 2.0, 0.16, L + 0.1, pal[1]);
    b.box(0, 0.28, 0, 1.6, 0.5, L - 0.6, 0x2b3440);
    for (let z = -L / 2 + 1.6; z < L / 2 - 1; z += 2.4) {
      const lit = dark && Math.random() < 0.6;
      b.box(0.96, 2.3, z, 0.05, 0.85, 1.5, lit ? 0xfff2a8 : 0x1b4a6b, { glow: lit });
      b.box(-0.96, 2.3, z, 0.05, 0.85, 1.5, lit ? 0xfff2a8 : 0x1b4a6b, { glow: lit });
    }
    b.box(0, 2.3, L / 2 + 0.01, 1.5, 0.9, 0.05, 0x17394f);
    b.sph(0.65, 1.1, L / 2 + 0.04, 0.3, 0.3, 0.16, 0xfff7b0, { glow: true });
    b.sph(-0.65, 1.1, L / 2 + 0.04, 0.3, 0.3, 0.16, 0xfff7b0, { glow: true });
    b.box(0, 0.55, L / 2 + 0.08, 1.7, 0.2, 0.2, 0x2b3440);
    const g = b.build({ outline: 1.025 });
    const s1 = S.signMesh('SFL', 1.4, 0.55, { bg: '#fff0d6', fg: '#1aa6a0', w: 256, h: 100 });
    s1.position.set(0.972, 1.5, 0); s1.rotation.y = PI / 2; g.add(s1);
    const s2 = s1.clone(); s2.position.x = -0.972; s2.rotation.y = -PI / 2; g.add(s2);
    const s3 = S.signMesh('SFL', 0.8, 0.28, { bg: '#111820', fg: '#19d3da', w: 256, h: 90 });
    s3.position.set(0, 2.98, L / 2 + 0.05); g.add(s3);
    return { g, hard: true, boxes: [{ cx: 0, cz: 0, hw: 0.95, hl: L / 2, y0: 0, y1: 3.25 }], L };
  }
  function mkBarrier() {
    const b = new S.Batch();
    b.box(-0.8, 0.45, 0, 0.14, 0.9, 0.16, 0x555e68); b.box(0.8, 0.45, 0, 0.14, 0.9, 0.16, 0x555e68);
    for (let i = 0; i < 6; i++) { const x = -0.77 + i * 0.31 + 0.15; b.box(x, 0.78, 0, 0.31, 0.24, 0.14, STRIPE[i % 2]); b.box(x, 0.45, 0, 0.31, 0.24, 0.14, STRIPE[(i + 1) % 2]); }
    b.sph(0, 1.0, 0, 0.2, 0.2, 0.2, 0xffa31a, { glow: true });
    return { g: b.build({ outline: 1.04 }), boxes: [{ cx: 0, cz: 0, hw: 1.0, hl: 0.25, y0: 0, y1: 0.95 }], pass: 'jump', L: 0.6 };
  }
  function mkFence() {
    const b = new S.Batch();
    b.box(-0.95, 0.5, 0, 0.12, 1.0, 0.12, 0x8a96a3); b.box(0.95, 0.5, 0, 0.12, 1.0, 0.12, 0x8a96a3);
    b.box(0, 0.85, 0, 1.9, 0.08, 0.08, 0x2ec4b6); b.box(0, 0.2, 0, 1.9, 0.08, 0.08, 0x2ec4b6);
    for (let i = 0; i < 9; i++) b.box(-0.8 + i * 0.2, 0.5, 0, 0.06, 0.78, 0.06, i % 2 ? 0xfff0d6 : 0x2ec4b6);
    return { g: b.build({ outline: 1.04 }), boxes: [{ cx: 0, cz: 0, hw: 1.0, hl: 0.2, y0: 0, y1: 0.95 }], pass: 'jump', L: 0.4 };
  }
  function mkCrate(stack) {
    const b = new S.Batch(), cols = [0x2ec4b6, 0xff9f80, 0xff6fb5, 0xffd166];
    b.box(0, 0.5, 0, 1.3, 1.0, 1.2, 0x233a5e);
    [[-0.63, -0.58], [0.63, -0.58], [-0.63, 0.58], [0.63, 0.58]].forEach(p => b.box(p[0], 0.5, p[1], 0.1, 1.02, 0.1, 0xb8c4d0));
    b.box(0, 0.95, 0.61, 1.3, 0.1, 0.03, 0xb8c4d0); b.box(0, 0.05, 0.61, 1.3, 0.1, 0.03, 0xb8c4d0);
    b.box(-0.35, 0.55, 0.62, 0.3, 0.3, 0.02, pick(cols)); b.box(0.3, 0.4, 0.62, 0.25, 0.25, 0.02, pick(cols));
    let y1 = 1.05;
    if (stack) { b.box(0.05, 1.45, 0, 1.15, 0.9, 1.1, 0xff9f80); b.box(0.05, 1.45, 0.56, 0.9, 0.5, 0.02, 0xfff0d6); b.box(0.05, 1.93, 0, 1.2, 0.06, 1.15, 0xb8c4d0); y1 = 2.1; }
    const g = b.build({ outline: 1.04 });
    const sg = S.signMesh('SFL', 0.7, 0.28, { bg: '#fff0d6', fg: '#1aa6a0', w: 256, h: 100 });
    sg.position.set(0, stack ? 1.5 : 0.6, stack ? 0.575 : 0.625); g.add(sg);
    return { g, boxes: [{ cx: 0, cz: 0, hw: 0.67, hl: 0.62, y0: 0, y1 }], hard: !!stack, pass: stack ? null : 'jump', L: 1.3 };
  }
  function mkOverhead(zi) {
    const b = new S.Batch(), ex = [];
    const style = zi === 1 ? 'boom' : zi === 2 ? 'banner' : zi === 3 ? 'neon' : 'gantry';
    const postC = style === 'neon' ? 0x2a1f5c : 0x8a96a3;
    b.cyl(-1.12, 1.7, 0, 0.22, 3.4, 0.22, postC); b.cyl(1.12, 1.7, 0, 0.22, 3.4, 0.22, postC);
    let label = '¡AGACHATE!', lbg = '#d62f3a';
    if (style === 'gantry') { b.box(0, 1.45, 0, 2.3, 0.7, 0.35, 0xe85d4a); for (let i = 0; i < 5; i++) b.box(-0.9 + i * 0.45, 1.45, 0.18, 0.18, 0.7, 0.02, 0xffffff, { rz: 0.5 }); }
    else if (style === 'boom') { b.cyl(0, 1.45, 0, 0.1, 2.4, 0.1, 0x20262e, { rz: PI / 2 }); b.sph(0, 1.45, 0, 0.9, 0.55, 0.55, 0x586069); b.sph(0.6, 1.45, 0.1, 0.12, 0.12, 0.12, 0xff3b3b, { glow: true }); label = null; b.box(0, 1.45, 0, 2.3, 0.1, 0.1, 0x20262e); }
    else if (style === 'banner') { b.box(0, 1.5, 0, 2.3, 0.75, 0.08, 0x2ec4b6); b.box(0, 1.9, 0, 2.3, 0.06, 0.1, 0xfff0d6); b.box(0, 1.1, 0, 2.3, 0.06, 0.1, 0xfff0d6); label = 'SFL ♥'; lbg = null; }
    else { b.box(0, 1.45, 0, 2.3, 0.4, 0.3, 0xff4fd8, { glow: true }); b.box(0, 1.45, 0, 2.2, 0.6, 0.2, 0x2a1f5c); label = '¡AGACHATE!'; lbg = null; }
    const g = b.build({ outline: 1.03 });
    if (label) {
      const sg = S.signMesh(label, 2.0, 0.5, { bg: lbg, fg: '#ffffff', w: 256, h: 64, size: 40 });
      sg.position.set(0, style === 'banner' ? 1.5 : 1.45, 0.2); g.add(sg);
    }
    return { g, boxes: [{ cx: 0, cz: 0, hw: 1.1, hl: 0.25, y0: 1.0, y1: 1.95 }], pass: 'slide', L: 0.5 };
  }
  function mkLightstand() {
    const b = new S.Batch();
    for (let k = 0; k < 3; k++) { const a = k * 2.1 + 0.4; b.box(Math.cos(a) * 0.3, 0.55, Math.sin(a) * 0.3, 0.06, 1.2, 0.06, 0x20262e, { rx: Math.sin(a) * 0.45, rz: -Math.cos(a) * 0.45 }); }
    b.cyl(0, 1.5, 0, 0.1, 2.0, 0.1, 0x8a96a3);
    b.box(0, 2.2, 0, 1.1, 0.8, 0.14, 0xfff1d0, { glow: true }); b.box(0, 2.2, -0.09, 1.2, 0.9, 0.08, 0x20262e);
    b.box(0, 1.6, 0.0, 0.7, 0.4, 0.12, 0xffd9a8, { glow: true });
    return { g: b.build({ outline: 1.04 }), boxes: [{ cx: 0, cz: 0, hw: 0.6, hl: 0.4, y0: 0, y1: 2.7 }], hard: true, L: 0.8 };
  }
  function mkCamera() {
    const b = new S.Batch();
    for (let k = 0; k < 3; k++) { const a = k * 2.1 + 0.2; b.box(Math.cos(a) * 0.35, 0.6, Math.sin(a) * 0.35, 0.07, 1.3, 0.07, 0x20262e, { rx: Math.sin(a) * 0.4, rz: -Math.cos(a) * 0.4 }); }
    b.box(0, 1.75, 0, 0.7, 0.55, 1.0, 0x2a3038);
    b.cyl(0, 1.75, 0.7, 0.36, 0.5, 0.36, 0x2ec4b6, { rx: PI / 2 }); b.cyl(0, 1.75, 0.98, 0.42, 0.1, 0.42, 0x15191f, { rx: PI / 2 });
    b.box(0, 2.15, -0.2, 0.3, 0.25, 0.4, 0x15191f); b.sph(0, 2.05, 0.45, 0.1, 0.1, 0.1, 0xff3b3b, { glow: true });
    return { g: b.build({ outline: 1.04 }), boxes: [{ cx: 0, cz: 0.1, hw: 0.7, hl: 0.65, y0: 0, y1: 2.4 }], hard: true, L: 1.3 };
  }
  function mkRack() {
    const b = new S.Batch();
    b.box(0, 1.0, 0, 1.3, 2.0, 0.9, 0x15191f);
    for (let i = 0; i < 5; i++) { b.box(0, 0.35 + i * 0.36, 0.46, 1.1, 0.26, 0.04, 0x2a3038); for (let k = 0; k < 4; k++) b.box(-0.4 + k * 0.26, 0.35 + i * 0.36, 0.49, 0.1, 0.08, 0.03, pick([0x38ff7a, 0x19d3da, 0xff6fb5, 0xffd166]), { glow: true }); }
    b.box(0.7, 1.3, 0.2, 0.06, 0.9, 0.06, 0xffd166);
    return { g: b.build({ outline: 1.04 }), boxes: [{ cx: 0, cz: 0, hw: 0.68, hl: 0.48, y0: 0, y1: 2.05 }], hard: true, L: 0.9 };
  }
  function mkCable() {
    const b = new S.Batch();
    b.cyl(0, 0.17, -0.18, 0.34, 2.3, 0.34, 0xffc400, { rz: PI / 2 }); b.cyl(0, 0.17, 0.2, 0.3, 2.3, 0.3, 0x2b3440, { rz: PI / 2 });
    for (let k = -2; k <= 2; k++) b.cyl(k * 0.45, 0.17, -0.18, 0.37, 0.08, 0.37, 0x20262e, { rz: PI / 2 });
    b.box(0, 0.02, 0, 2.4, 0.03, 0.9, 0x20262e);
    return { g: b.build({ outline: 1.05 }), boxes: [{ cx: 0, cz: 0, hw: 1.15, hl: 0.4, y0: 0, y1: 0.42 }], pass: 'jump', L: 0.9 };
  }
  function mkCart() {
    const b = new S.Batch();
    b.box(0, 0.7, 0, 1.4, 0.8, 1.6, 0xff9f80); b.box(0, 1.15, 0, 1.5, 0.1, 1.7, 0xfff0d6);
    [[-0.65, -0.75], [0.65, -0.75], [-0.65, 0.75], [0.65, 0.75]].forEach(p => b.cyl(p[0], 1.55, p[1], 0.06, 0.8, 0.06, 0x8a96a3));
    for (let i = 0; i < 5; i++) b.box(-0.6 + 0.3 * i, 2.0, 0, 0.3, 0.07, 1.8, i % 2 ? 0xffffff : 0x2ec4b6, { rx: 0.12 });
    b.cyl(-0.4, 1.0, 0.8, 0.34, 0.25, 0.34, 0x20262e, { rx: PI / 2 }); b.cyl(0.4, 1.0, 0.8, 0.34, 0.25, 0.34, 0x20262e, { rx: PI / 2 });
    b.cyl(0.4, 1.5, 0.1, 0.2, 0.55, 0.2, 0x8a96a3); b.sph(-0.4, 1.4, 0.2, 0.3, 0.3, 0.3, 0x7bc96f);
    const g = b.build({ outline: 1.04 });
    const sg = S.signMesh('MATES', 1.1, 0.4, { bg: '#2d6a6a', fg: '#fff0d6', w: 256, h: 92 });
    sg.position.set(0, 0.7, 0.81); g.add(sg);
    return { g, boxes: [{ cx: 0, cz: 0, hw: 0.78, hl: 0.9, y0: 0, y1: 2.1 }], hard: true, L: 1.7 };
  }
  const BUILD = { train: mkTrain, barrier: mkBarrier, fence: mkFence, crate: () => mkCrate(false), cratestack: () => mkCrate(true), overhead: mkOverhead, lightstand: mkLightstand, camera: mkCamera, rack: mkRack, cable: mkCable, cart: mkCart };
  const WEIGHTS = [
    { train: 4, barrier: 2, fence: 2, crate: 1.2, overhead: 1.2 },
    { lightstand: 2, camera: 1.6, rack: 1.4, crate: 1.2, cable: 1.6, overhead: 1.6, barrier: 0.6, train: 0.5 },
    { train: 2, cart: 1.4, barrier: 2, fence: 1.5, crate: 1.3, overhead: 1.3 },
    { train: 2.4, barrier: 1, fence: 0.8, crate: 0.8, lightstand: 0.9, camera: 0.7, overhead: 1.6, cable: 0.8, rack: 0.8, cart: 0.8 }
  ];
  const PASSABLE = { barrier: 1, fence: 1, crate: 1, overhead: 1, cable: 1 };
  function pickType(zi, diff, passOnly) {
    const w = WEIGHTS[zi]; let tot = 0; const ent = [];
    for (const k in w) { if (passOnly && !PASSABLE[k]) continue; ent.push([k, w[k]]); tot += w[k]; }
    if (!ent.length) return 'barrier';
    let r = Math.random() * tot;
    for (const e of ent) { r -= e[1]; if (r <= 0) return e[0]; }
    return ent[0][0];
  }

  // ---------- Coleccionables ----------
  const itemT = {};
  function buildItems() {
    let b = new S.Batch();
    b.cyl(0, -0.12, 0, 0.16, 0.5, 0.16, 0x20262e); b.sph(0, 0.22, 0, 0.34, 0.34, 0.34, 0xb8c4d0); b.cyl(0, 0.0, 0, 0.2, 0.05, 0.2, 0xe6c36a); b.box(0, 0.22, 0, 0.2, 0.05, 0.36, 0x20262e);
    itemT.mic = b.build({ outline: 1.08 });
    b = new S.Batch();
    b.box(0, 0, 0, 0.55, 0.36, 0.3, 0x2ec4b6); b.cyl(0, 0, 0.22, 0.26, 0.2, 0.26, 0x20262e, { rx: PI / 2 }); b.cyl(0, 0, 0.34, 0.18, 0.05, 0.18, 0x6ec7ff, { rx: PI / 2, glow: true }); b.sph(-0.18, 0.22, 0.1, 0.08, 0.08, 0.08, 0xff3b3b, { glow: true }); b.box(0.15, 0.22, 0, 0.16, 0.08, 0.1, 0xfff0d6);
    itemT.cam = b.build({ outline: 1.08 });
    b = new S.Batch();
    b.sph(0, -0.05, 0, 0.42, 0.46, 0.42, 0x7bc96f); b.cyl(0, 0.2, 0, 0.3, 0.1, 0.3, 0xb98a56); b.cyl(0.1, 0.38, 0, 0.04, 0.5, 0.04, 0xcfd6dd, { rz: -0.35 }); b.box(0, -0.05, 0.2, 0.3, 0.06, 0.04, 0xb98a56);
    itemT.mate = b.build({ outline: 1.08 });
    const hs = new T.Shape();
    hs.moveTo(0.25, 0.25); hs.bezierCurveTo(0.25, 0.25, 0.2, 0, 0, 0); hs.bezierCurveTo(-0.3, 0, -0.3, 0.35, -0.3, 0.35);
    hs.bezierCurveTo(-0.3, 0.55, -0.1, 0.77, 0.25, 0.95); hs.bezierCurveTo(0.6, 0.77, 0.8, 0.55, 0.8, 0.35);
    hs.bezierCurveTo(0.8, 0.35, 0.8, 0, 0.5, 0); hs.bezierCurveTo(0.35, 0, 0.25, 0.25, 0.25, 0.25);
    const hg = new T.ExtrudeGeometry(hs, { depth: 0.3, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.05, bevelSegments: 2, curveSegments: 10 });
    hg.translate(-0.25, -0.475, -0.15); hg.computeVertexNormals();
    b = new S.Batch(); b.add(hg, 0, 0, 0, 0.8, 0.8, 0.8, 0xff3b6b, { glow: true });
    itemT.heart = b.build({ outline: 1.0 });
    const ss = new T.Shape();
    for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.2 : 0.5, a = i * PI / 5 + PI / 2; if (i) ss.lineTo(Math.cos(a) * r, Math.sin(a) * r); else ss.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
    ss.closePath();
    const sgeo = new T.ExtrudeGeometry(ss, { depth: 0.16, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 1 });
    sgeo.translate(0, 0, -0.08); sgeo.computeVertexNormals();
    b = new S.Batch(); b.add(sgeo, 0, 0, 0, 1.1, 1.1, 1.1, 0xffd23f, { glow: true });
    itemT.star = b.build({ outline: 1.0 });
    const stk = new T.Group();
    const disc = new T.Mesh(new T.CylinderGeometry(0.34, 0.34, 0.05, 24), new T.MeshBasicMaterial({ color: 0x19c6c0 }));
    disc.rotation.x = PI / 2; stk.add(disc);
    const face = new T.Mesh(new T.CircleGeometry(0.31, 24), new T.MeshBasicMaterial({ map: S.textTex('SFL', { bg: '#19c6c0', fg: '#fff0d6', w: 128, h: 128, round: 64, size: 62 }), transparent: true }));
    face.position.z = 0.03; stk.add(face);
    const face2 = face.clone(); face2.rotation.y = PI; face2.position.z = -0.03; stk.add(face2);
    itemT.sticker = stk;
    const ps = new T.Shape(); ps.moveTo(0, 0.3); ps.bezierCurveTo(0.32, 0.3, 0.3, -0.05, 0, -0.32); ps.bezierCurveTo(-0.3, -0.05, -0.32, 0.3, 0, 0.3);
    const pg = new T.ExtrudeGeometry(ps, { depth: 0.04, bevelEnabled: false }); pg.translate(0, 0, -0.02);
    b = new S.Batch(); b.add(pg, 0, 0, 0, 1.1, 1.1, 1.1, 0xf5a742, { glow: true });
    itemT.pua = b.build({ outline: 1.0 });
  }
  const ITEM_INFO = {
    mic: { pts: 10, charge: 4 }, cam: { pts: 20, charge: 6 }, mate: { pts: 15, charge: 6 },
    sticker: { pts: 20, charge: 5 }, star: { pts: 50, charge: 15 }, heart: { pts: 25, charge: 8 }, pua: { pts: 5, charge: 0 }
  };

  // ---------- Mundo ----------
  const World = {
    LANE, TILE, ZONES, ITEM_INFO, zoneAt, diffAt,
    obstacles: [], items: [], guides: [], tiles: [],
    vision: false
  };
  let scene, group, groundMats = [], sideMats = [], hemi, dirL, sun, clouds = [];
  const env = { sky: new T.Color(ZONES[0].sky), fog: new T.Color(ZONES[0].fog), hemiS: new T.Color(ZONES[0].hemiS), hemiG: new T.Color(ZONES[0].hemiG), dir: new T.Color(ZONES[0].dir), sunC: new T.Color(ZONES[0].sunC), sunO: 1, near: 30, far: 170 };
  const _tc = new T.Color();
  const warnMat = new T.MeshBasicMaterial({ color: 0xff3b3b, transparent: true, opacity: 0.35, depthWrite: false, blending: T.AdditiveBlending });
  const guideMat = new T.MeshBasicMaterial({ color: 0x38ff7a, transparent: true, opacity: 0.8, depthWrite: false, side: T.DoubleSide });
  let guideGeo, beamGeo, spawn = { nextS: 70, prevSafe: 0, lastEnd: 20, speedHint: 16 };

  World.init = function (sc) {
    scene = sc;
    group = new T.Group(); scene.add(group); World.group = group;
    scene.background = new T.Color(ZONES[0].sky);
    scene.fog = new T.Fog(ZONES[0].fog, 30, 170);
    hemi = new T.HemisphereLight(0xffffff, 0xb9d6d6, 0.95); scene.add(hemi);
    dirL = new T.DirectionalLight(0xfff3dd, 0.7); dirL.position.set(-4, 10, 6); scene.add(dirL);
    for (let i = 0; i < 4; i++) {
      groundMats.push(new T.MeshLambertMaterial({ map: groundTex(i) }));
    }
    sideMats = [0xcfe3e3, 0x0d1f38, 0xd8cdb8, 0x1a1040].map(c => new T.MeshLambertMaterial({ color: c }));
    // sol / luna y nubes (no se mueven con el mundo)
    sun = new T.Mesh(new T.CircleGeometry(16, 40), new T.MeshBasicMaterial({ color: 0xffc9a0, transparent: true, fog: false, depthWrite: false }));
    sun.position.set(-18, 34, -210); scene.add(sun);
    for (let i = 0; i < 6; i++) {
      const c = new T.Group();
      for (let k = 0; k < 4; k++) { const s = new T.Mesh(new T.SphereGeometry(rand(4, 7), 10, 8), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, fog: false })); s.position.set(k * 6 - 9, rand(-1, 1), rand(-1, 1)); s.scale.y = 0.6; c.add(s); }
      c.position.set(rand(-90, 90), rand(38, 62), rand(-230, -150)); scene.add(c); clouds.push(c);
    }
    const gs = new T.Shape(); gs.moveTo(0, 0.5); gs.lineTo(0.7, -0.4); gs.lineTo(0.3, -0.4); gs.lineTo(0, 0.05); gs.lineTo(-0.3, -0.4); gs.lineTo(-0.7, -0.4); gs.closePath();
    guideGeo = new T.ShapeGeometry(gs); guideGeo.rotateX(-PI / 2);
    beamGeo = new T.ConeGeometry(1.3, 6.2, 16, 1, true);
    buildItems();
    for (let i = 0; i < NT; i++) {
      const t = { group: new T.Group(), k: null, deco: null };
      t.ground = new T.Mesh(new T.PlaneGeometry(7.6, TILE), groundMats[0]); t.ground.rotation.x = -PI / 2; t.ground.position.y = 0;
      t.sideL = new T.Mesh(new T.PlaneGeometry(14, TILE), sideMats[0]); t.sideL.rotation.x = -PI / 2; t.sideL.position.set(-11.4, -0.02, 0);
      t.sideR = t.sideL.clone(); t.sideR.position.x = 11.4;
      t.group.add(t.ground, t.sideL, t.sideR); group.add(t.group); World.tiles.push(t);
    }
    World.reset(0);
  };

  function buildTile(t, k, dist) {
    t.k = k;
    const sc = (k + 0.5) * TILE;
    t.group.position.z = -sc;
    const zi = zoneAt(sc);
    t.zi = zi;
    t.ground.material = groundMats[zi]; t.sideL.material = t.sideR.material = sideMats[zi];
    if (t.deco) { t.group.remove(t.deco); S.dispose(t.deco); t.deco = null; }
    const b = new S.Batch(), ex = [];
    decor[zi](b, ex);
    const bg = b.build({ outline: 0 });
    // arco de transición al entrar a un nuevo escenario
    const s0 = k * TILE, s1 = (k + 1) * TILE;
    for (let i = 1; i < ZONES.length; i++) {
      const bs = ZONES[i].start;
      if (bs >= s0 && bs < s1) {
        const lz = sc - bs; // z local = sc - s
        const ab = new S.Batch();
        ab.box(-4.3, 3.2, lz, 0.5, 6.4, 0.5, 0x15323f); ab.box(4.3, 3.2, lz, 0.5, 6.4, 0.5, 0x15323f);
        ab.box(0, 6.1, lz, 9.4, 1.4, 0.5, 0x15323f); ab.box(0, 6.1, lz + 0.26, 9.0, 1.1, 0.04, 0x19c6c0, { glow: true });
        const ag = ab.build({ outline: 1.0 }); bg.add(ag);
        const sg = S.signMesh(ZONES[i].name, 8.6, 1.0, { fg: '#fff0d6', w: 1024, h: 120, size: 78 });
        sg.position.set(0, 6.1, lz + 0.3); bg.add(sg);
      }
    }
    ex.forEach(e => {
      if (e.sign) { const m = S.signMesh(e.sign, e.w, e.h, e.opt); m.position.set(e.x, e.y, e.z); m.rotation.y = e.ry || 0; bg.add(m); }
      else if (e.beam) { const m = new T.Mesh(beamGeo, new T.MeshBasicMaterial({ color: e.color, transparent: true, opacity: 0.1, depthWrite: false, blending: T.AdditiveBlending })); m.position.set(e.x, 3.1, 0); m.userData.shared = true; m.userData.ownMat = true; bg.add(m); }
    });
    t.deco = bg; t.group.add(bg);
  }

  function ensureTiles(dist) {
    const kMin = Math.floor((dist - BACK * TILE) / TILE);
    const need = {}; for (let i = 0; i < NT; i++) need[kMin + i] = true;
    const free = [];
    World.tiles.forEach(t => { if (t.k !== null && need[t.k]) delete need[t.k]; else free.push(t); });
    const missing = Object.keys(need).map(Number);
    free.forEach((t, i) => { if (missing[i] !== undefined) buildTile(t, missing[i], dist); });
  }

  World.reset = function (dist) {
    World.obstacles.forEach(o => { group.remove(o.g); S.dispose(o.g); }); World.obstacles.length = 0;
    World.items.forEach(i => group.remove(i.obj)); World.items.length = 0;
    World.guides.forEach(g => group.remove(g.m)); World.guides.length = 0;
    World.tiles.forEach(t => { t.k = null; });
    spawn.nextS = dist + 70; spawn.prevSafe = 0; spawn.lastEnd = dist + 20; spawn.speedHint = 16;
    World.dist = dist;
    group.position.z = dist;
    ensureTiles(dist);
    env.sky.set(ZONES[0].sky); env.fog.set(ZONES[0].fog); env.hemiS.set(ZONES[0].hemiS); env.hemiG.set(ZONES[0].hemiG); env.dir.set(ZONES[0].dir); env.sunC.set(ZONES[0].sunC); env.sunO = 1;
    World.applyEnv(true);
  };

  World.setVision = function (v) {
    World.vision = v;
    World.obstacles.forEach(o => { o.warn.visible = v && !o.dead; });
    World.guides.forEach(g => { g.m.visible = v; });
  };

  World.applyEnv = function (instant, dt) {
    const target = ZONES[World.envZone || 0];
    const k = instant ? 1 : 1 - Math.exp(-1.1 * (dt || 0.016));
    env.sky.lerp(_tc.set(target.sky), k); env.fog.lerp(_tc.set(target.fog), k);
    env.hemiS.lerp(_tc.set(target.hemiS), k); env.hemiG.lerp(_tc.set(target.hemiG), k); env.dir.lerp(_tc.set(target.dir), k);
    env.sunC.lerp(_tc.set(target.sunC), k); env.sunO += (target.sunO - env.sunO) * k;
    env.near += (target.near - env.near) * k; env.far += (target.far - env.far) * k;
    scene.background.copy(env.sky); scene.fog.color.copy(env.fog); scene.fog.near = env.near; scene.fog.far = env.far;
    hemi.color.copy(env.hemiS); hemi.groundColor.copy(env.hemiG); dirL.color.copy(env.dir);
    sun.material.color.copy(env.sunC); sun.material.opacity = env.sunO; sun.visible = env.sunO > 0.02;
    clouds.forEach(c => { c.visible = env.sunO > 0.4; });
  };

  // ---------- Generación de filas ----------
  function addObstacle(type, lane, sStart, zi) {
    const def = BUILD[type](zi);
    const L = def.L;
    const sC = sStart + L / 2;
    def.g.position.set(lane * LANE, 0, -sC);
    group.add(def.g);
    const warn = new T.Group();
    def.boxes.forEach(bx => {
      const m = new T.Mesh(S.geo.box, warnMat); m.userData.shared = true;
      m.scale.set(bx.hw * 2 + 0.1, bx.y1 - bx.y0 + 0.1, bx.hl * 2 + 0.1);
      m.position.set(bx.cx, (bx.y0 + bx.y1) / 2, bx.cz); warn.add(m);
    });
    warn.visible = World.vision; def.g.add(warn);
    const o = { type, lane, sC, s0: sStart, s1: sStart + L, g: def.g, boxes: def.boxes, hard: !!def.hard, pass: def.pass || null, dead: false, deadT: 0, warn };
    World.obstacles.push(o);
    return o;
  }
  function addItem(kind, lane, x, s, y) {
    const obj = itemT[kind].clone();
    const px = x !== undefined ? x : lane * LANE;
    obj.position.set(px, y, -s);
    group.add(obj);
    World.items.push({ obj, kind, s, x: px, y, taken: false, ph: Math.random() * 6 });
  }
  function itemKind() {
    const r = Math.random();
    if (r < 0.34) return 'mic'; if (r < 0.52) return 'mate'; if (r < 0.68) return 'cam'; return 'sticker';
  }
  const smooth = (t) => t * t * (3 - 2 * t);

  function makeRow() {
    const s0 = spawn.nextS, diff = diffAt(s0), zi = zoneAt(s0);
    const prev = spawn.prevSafe;
    const cand = [-1, 0, 1].filter(l => Math.abs(l - prev) <= 1);
    const safe = pick(cand);
    const lanes = [-1, 0, 1];
    const row = []; // {lane,type}
    const roll = Math.random();
    if (diff > 0.15 && roll < 0.1) {
      lanes.forEach(l => row.push({ lane: l, type: pick(['barrier', 'fence', 'crate', 'cable'].filter(t => zi !== 1 || t !== 'fence')) }));
    } else if (diff > 0.2 && roll < 0.18) {
      lanes.forEach(l => row.push({ lane: l, type: 'overhead' }));
    } else {
      const p = S.lerp(0.5, 0.95, diff);
      let others = lanes.filter(l => l !== safe), blockedCount = 0;
      others.forEach(l => {
        if (diff < 0.12 && blockedCount >= 1) return;
        if (Math.random() < p) { blockedCount++; row.push({ lane: l, type: pickType(zi, diff, false) }); }
      });
      if (Math.random() < S.lerp(0.4, 0.6, diff)) row.push({ lane: safe, type: pickType(zi, diff, true) });
      if (!row.length) row.push({ lane: pick(others), type: pickType(zi, diff, false) });
    }
    // crear obstáculos
    let end = s0, safeObs = null;
    row.forEach(r => {
      let type = r.type;
      if (type === 'crate' && r.lane !== safe && diff > 0.25 && Math.random() < 0.4) type = 'cratestack';
      const off = (type === 'train') ? 0 : rand(0, 2.2);
      const o = addObstacle(type, r.lane, s0 + off, zi);
      if (o.s1 > end) end = o.s1;
      if (r.lane === safe) safeObs = o;
    });
    // guías de visión en el carril seguro
    for (let i = 0; i < 3; i++) {
      const m = new T.Mesh(guideGeo, guideMat); m.position.set(safe * LANE, 0.06, -(s0 - 4 - i * 3.2)); m.visible = World.vision; group.add(m);
      World.guides.push({ m, s: s0 - 4 - i * 3.2 });
    }
    // coleccionables: camino entre la fila anterior y esta
    const a = spawn.lastEnd + 3, bEnd = s0 - 3;
    const len = bEnd - a;
    if (len > 6) {
      const n = Math.min(9, Math.floor(len / 2.4));
      const kind = itemKind();
      const special = Math.random();
      for (let i = 0; i < n; i++) {
        const t = n === 1 ? 0 : i / (n - 1);
        const x = S.lerp(prev * LANE, safe * LANE, smooth(Math.min(1, t * 1.4)));
        let k = kind;
        if (i === Math.floor(n / 2)) { if (special < 0.1) k = 'heart'; else if (special < 0.2) k = 'star'; else if (special < 0.27) k = 'pua'; }
        addItem(k, 0, x, a + i * (len / Math.max(1, n - 1)), 0.95);
      }
    }
    if (safeObs && safeObs.pass === 'jump') {
      const kind = Math.random() < 0.3 ? 'star' : itemKind();
      for (let i = 0; i < 5; i++) { const t = i / 4; addItem(kind === 'star' && i !== 2 ? 'mic' : kind, safe, undefined, safeObs.sC - 3.2 + t * 6.4, 0.8 + 1.25 * Math.sin(PI * t)); }
    }
    spawn.prevSafe = safe;
    spawn.lastEnd = end;
    const gapT = S.lerp(0.9, 0.7, diff);
    spawn.nextS = end + spawn.speedHint * gapT + 11 + rand(0, 5);
  }

  World.update = function (dt, dist, speedHint, spawnOn) {
    World.dist = dist;
    group.position.z = dist;
    spawn.speedHint = speedHint || 16;
    ensureTiles(dist);
    if (spawnOn) while (spawn.nextS < dist + 185) makeRow();
    // zona del entorno: según lo que viene en ~50 unidades
    World.envZone = zoneAt(dist + 40);
    World.applyEnv(false, dt);
    // limpieza + animaciones
    for (let i = World.obstacles.length - 1; i >= 0; i--) {
      const o = World.obstacles[i];
      if (o.dead) {
        o.deadT += dt;
        o.g.visible = Math.floor(o.deadT * 22) % 2 === 0;
        if (o.deadT > 0.4) { group.remove(o.g); S.dispose(o.g); World.obstacles.splice(i, 1); continue; }
      }
      if (o.s1 < dist - 16) { group.remove(o.g); S.dispose(o.g); World.obstacles.splice(i, 1); }
    }
    for (let i = World.items.length - 1; i >= 0; i--) {
      const it = World.items[i];
      if (it.taken || it.s < dist - 16) { group.remove(it.obj); World.items.splice(i, 1); continue; }
      it.ph += dt * 3;
      it.obj.rotation.y = it.ph;
      it.obj.position.y = it.y + Math.sin(it.ph * 1.3) * 0.08;
    }
    for (let i = World.guides.length - 1; i >= 0; i--) if (World.guides[i].s < dist - 16) { group.remove(World.guides[i].m); World.guides.splice(i, 1); }
    if (World.vision) warnMat.opacity = 0.3 + Math.sin(performance.now() * 0.012) * 0.12;
    clouds.forEach(c => { c.position.x += dt * 1.2; if (c.position.x > 110) c.position.x = -110; });
  };

  // Colisiones: devuelve lista de {o, side}
  World.collide = function (px, py, h, dist, prev) {
    const hits = [];
    const a = Math.min(dist, prev) - 0.32, b = Math.max(dist, prev) + 0.32;
    const pa = prev - 0.32, pb = prev + 0.32;
    for (let i = 0; i < World.obstacles.length; i++) {
      const o = World.obstacles[i];
      if (o.dead || o.s1 < a - 1 || o.s0 > b + 1) continue;
      const ox = o.lane * LANE;
      for (let j = 0; j < o.boxes.length; j++) {
        const bx = o.boxes[j];
        const bs0 = o.sC - bx.cz - bx.hl, bs1 = o.sC - bx.cz + bx.hl;
        if (bs1 < a || bs0 > b) continue;
        if (px + 0.3 < ox + bx.cx - bx.hw || px - 0.3 > ox + bx.cx + bx.hw) continue;
        if (py + h <= bx.y0 + 0.02 || py >= bx.y1 - 0.02) continue;
        const wasIn = (pb > bs0 && pa < bs1);
        hits.push({ o, side: wasIn });
        break;
      }
    }
    return hits;
  };
  World.collect = function (px, py, h, dist, prev) {
    const out = [];
    const a = Math.min(dist, prev) - 0.9, b = Math.max(dist, prev) + 0.9;
    const cy = py + h / 2;
    for (let i = 0; i < World.items.length; i++) {
      const it = World.items[i];
      if (it.taken || it.s < a || it.s > b) continue;
      if (Math.abs(it.x - px) > 0.9) continue;
      if (Math.abs(it.y - cy) > h / 2 + 0.55) continue;
      it.taken = true; it.obj.visible = false; out.push(it);
    }
    return out;
  };
  World.kill = function (o) { o.dead = true; o.deadT = 0; o.warn.visible = false; };
  World.itemTemplate = itemT;
  S.World = World;
})(window.SFL);
