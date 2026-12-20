/* Personajes 3D caricaturizados (Balza, Male y Luzu) construidos con primitivas.
 *
 * REEMPLAZO POR MODELOS PROPIOS:
 *   Cada personaje es un "rig" con la misma estructura: root > model > hips > torso > {head, armL, armR}, hips > {legL, legR}.
 *   Para usar un modelo .glb propio basta con construir una función que devuelva un objeto con esas mismas
 *   propiedades y registrarla en SFL.Chars.builders (ver al final de este archivo).
 */
(function (S) {
  'use strict';
  const T = THREE;
  const PI = Math.PI;

  function part(fn, outline) {
    const b = new S.Batch(); fn(b);
    return b.build({ outline: outline === undefined ? 1.045 : outline });
  }

  const POSE_KEYS = ['aLx', 'aRx', 'aLz', 'aRz', 'lLx', 'lRx', 'tx', 'tz', 'hx', 'hz', 'hy', 'mx', 'mz', 'my', 'hipY', 'mY'];

  function base(o) {
    o = o || {};
    const root = new T.Group(), model = new T.Group(); root.add(model);
    const hips = new T.Group(); hips.position.y = 0.64; model.add(hips);
    const torso = new T.Group(); hips.add(torso);
    const head = new T.Group(); head.position.set(0, o.neck || 0.78, 0); torso.add(head);
    const sx = o.shoulder || 0.44;
    const armL = new T.Group(); armL.position.set(sx, 0.62, 0); torso.add(armL);
    const armR = new T.Group(); armR.position.set(-sx, 0.62, 0); torso.add(armR);
    const lx = o.legX || 0.18;
    const legL = new T.Group(); legL.position.set(lx, 0, 0); hips.add(legL);
    const legR = new T.Group(); legR.position.set(-lx, 0, 0); hips.add(legR);

    const shadow = new T.Mesh(new T.CircleGeometry(0.62, 20),
      new T.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.28, depthWrite: false }));
    shadow.rotation.x = -PI / 2; shadow.position.y = 0.03; root.add(shadow);

    const rig = {
      root, model, hips, torso, head, armL, armR, legL, legR, shadow,
      outfits: { a: [], b: [] }, eyes: {}, phase: 0, mode: 'idle', modeT: 0, hipBase: 0.64,
      pose: {}, spin: 0
    };
    POSE_KEYS.forEach(k => { rig.pose[k] = 0; });
    rig.pose.hipY = 0.64;

    rig.addOutfit = function (k, parent, obj) { parent.add(obj); rig.outfits[k].push(obj); obj.visible = (k === 'a'); };
    rig.setOutfit = function (k) {
      rig.outfit = k;
      rig.outfits.a.forEach(o => { o.visible = (k === 'a'); });
      rig.outfits.b.forEach(o => { o.visible = (k === 'b'); });
    };
    rig.setEyes = function (m) {
      for (const key in rig.eyes) rig.eyes[key].visible = (key === m);
      rig.eyeMode = m;
    };

    rig.update = function (dt, st) {
      st = st || {};
      const mode = st.mode || 'idle';
      if (mode !== rig.mode) { rig.mode = mode; rig.modeT = 0; }
      rig.modeT += dt;
      const t = rig.modeT;
      const sp = st.speed || 0;
      rig.phase += dt * (7 + sp * 0.3);
      const ph = rig.phase, s = Math.sin(ph);
      const g = {}; POSE_KEYS.forEach(k => { g[k] = 0; });
      g.hipY = 0.64;
      switch (mode) {
        case 'run':
          g.lLx = s * 1.0; g.lRx = -s * 1.0;
          g.aLx = -s * 0.85; g.aRx = s * 0.85; g.aLz = 0.14; g.aRz = -0.14;
          g.tx = 0.17; g.tz = s * 0.06; g.hy = -s * 0.08; g.hx = -0.1;
          g.hipY = 0.62 + Math.abs(Math.sin(ph)) * 0.09;
          break;
        case 'chase':
          g.lLx = s * 1.1; g.lRx = -s * 1.1;
          g.aLx = -1.4 - s * 0.35; g.aRx = -1.4 + s * 0.35; g.aLz = 0.35; g.aRz = -0.35;
          g.tx = 0.28; g.tz = s * 0.08; g.hy = -s * 0.1; g.hx = -0.12;
          g.hipY = 0.6 + Math.abs(Math.sin(ph)) * 0.12;
          break;
        case 'jump':
          g.lLx = -0.9; g.lRx = 0.5; g.aLx = -2.5; g.aRx = -2.2; g.aLz = 0.5; g.aRz = -0.5;
          g.tx = 0.1; g.hx = -0.15; g.hipY = 0.7;
          break;
        case 'slide':
          g.lLx = -1.35; g.lRx = -1.15; g.aLx = -1.1; g.aRx = -0.9; g.aLz = 0.35; g.aRz = -0.35;
          g.tx = -0.95; g.hx = 0.5; g.hipY = 0.3;
          break;
        case 'stumble':
          g.tx = 0.6; g.aLx = -1.2; g.aRx = -0.4; g.aLz = 0.9; g.aRz = -0.9; g.hx = 0.3;
          g.lLx = 0.3; g.lRx = -0.7; g.mz = Math.sin(t * 34) * 0.12; g.hipY = 0.56;
          break;
        case 'present':
          g.aRx = -2.8 + Math.sin(t * 9) * 0.35; g.aRz = -0.55 + Math.sin(t * 9) * 0.2;
          g.aLz = 0.95; g.aLx = 0.1; g.hz = Math.sin(t * 3) * 0.14; g.my = Math.sin(t * 2.2) * 0.22;
          g.hipY = 0.64 + Math.abs(Math.sin(t * 4)) * 0.06; g.lLx = Math.sin(t * 4) * 0.12; g.lRx = -Math.sin(t * 4) * 0.12;
          break;
        case 'victory':
          g.aLx = -3.0 + Math.sin(t * 14) * 0.3; g.aRx = -3.0 - Math.sin(t * 14) * 0.3;
          g.aLz = 0.4; g.aRz = -0.4; g.lLx = Math.sin(t * 10) * 0.6; g.lRx = -Math.sin(t * 10) * 0.6;
          g.hipY = 0.64 + Math.abs(Math.sin(t * 6)) * 0.25; g.hx = -0.15; g.hz = Math.sin(t * 5) * 0.15;
          break;
        case 'carried':
          g.aLx = -2.7 + Math.sin(t * 8) * 0.3; g.aRx = -2.7 - Math.sin(t * 8) * 0.3; g.aLz = 0.5; g.aRz = -0.5;
          g.lLx = Math.sin(t * 6) * 0.6; g.lRx = -Math.sin(t * 6) * 0.6; g.tz = Math.sin(t * 5) * 0.18;
          g.mz = Math.sin(t * 4) * 0.12; g.hx = 0.1; g.hipY = 0.64;
          break;
        case 'hug':
          g.aLx = -1.95; g.aRx = -1.95; g.aLz = -0.35; g.aRz = 0.35; g.tx = -0.18;
          g.lLx = Math.sin(t * 6) * 0.25; g.lRx = -Math.sin(t * 6) * 0.25;
          g.hipY = 0.64 + Math.abs(Math.sin(t * 5)) * 0.07; g.hz = Math.sin(t * 3) * 0.1;
          break;
        case 'clap':
          g.aLx = -1.3 + Math.sin(t * 16) * 0.3; g.aRx = -1.3 + Math.sin(t * 16) * 0.3; g.aLz = -0.25 + Math.sin(t * 16) * 0.2; g.aRz = 0.25 - Math.sin(t * 16) * 0.2;
          g.hipY = 0.64 + Math.abs(Math.sin(t * 6)) * 0.12; g.hz = Math.sin(t * 4) * 0.12;
          break;
        default: // idle
          g.hipY = 0.64 + Math.sin(t * 2) * 0.012; g.aLz = 0.1; g.aRz = -0.1; g.hx = Math.sin(t * 1.3) * 0.04;
      }
      const k = 1 - Math.exp(-(st.snap ? 40 : 20) * dt);
      const p = rig.pose;
      POSE_KEYS.forEach(key => { p[key] += (g[key] - p[key]) * k; });
      rig.legL.rotation.x = p.lLx; rig.legR.rotation.x = p.lRx;
      rig.armL.rotation.set(p.aLx, 0, p.aLz); rig.armR.rotation.set(p.aRx, 0, p.aRz);
      rig.torso.rotation.set(p.tx, 0, p.tz);
      rig.head.rotation.set(p.hx, p.hy + (st.headY || 0), p.hz);
      rig.hips.position.y = p.hipY;
      rig.model.rotation.set(p.mx, p.my + rig.spin, p.mz + (st.lean || 0));
    };
    return rig;
  }

  // ======================= BALZA =======================
  function buildBalza() {
    const r = base();
    const skin = 0xe3a67c, skin2 = 0xd18c63, hair = 0x2a1c15, beard = 0x3a2417;
    // Cabeza
    r.head.add(part(b => {
      b.sph(0, 0.5, 0.04, 0.92, 0.96, 0.92, skin);
      b.sph(0, 0.3, 0.1, 0.7, 0.5, 0.62, skin);
      b.sph(0, 0.72, -0.07, 0.98, 0.78, 1.0, hair);
      b.sph(0, 0.5, -0.14, 0.96, 0.72, 0.9, hair);
      b.box(0, 1.1, 0.1, 0.55, 0.14, 0.4, hair, { rx: -0.25 });
      b.sph(0.47, 0.5, 0, 0.16, 0.2, 0.12, skin); b.sph(-0.47, 0.5, 0, 0.16, 0.2, 0.12, skin);
      b.sph(0, 0.49, 0.47, 0.14, 0.16, 0.14, skin2);
      b.sph(0, 0.3, 0.09, 0.96, 0.56, 0.9, beard);
      b.box(0, 0.415, 0.5, 0.32, 0.07, 0.1, beard);
      b.arc(0, 0.325, 0.548, 0.12, 0x5a1d1d, { rz: PI });
      b.box(0.17, 0.745, 0.445, 0.2, 0.045, 0.06, hair, { rz: 0.12 });
      b.box(-0.17, 0.745, 0.445, 0.2, 0.045, 0.06, hair, { rz: -0.12 });
      b.sph(-0.53, 0.5, 0.02, 0.1, 0.1, 0.1, 0x20c997, { glow: true });
      b.box(-0.5, 0.2, -0.02, 0.015, 0.55, 0.015, 0x1aa57c);
      b.cyl(0, -0.02, 0, 0.26, 0.16, 0.24, skin);
    }, 1.04));
    const eC = part(b => { b.arc(0.17, 0.6, 0.5, 0.075, 0x1a1210, { rz: PI }); b.arc(-0.17, 0.6, 0.5, 0.075, 0x1a1210, { rz: PI }); }, 0);
    const eO = part(b => {
      [0.17, -0.17].forEach(x => {
        b.sph(x, 0.6, 0.475, 0.17, 0.2, 0.08, 0xffffff);
        b.sph(x, 0.6, 0.508, 0.09, 0.11, 0.04, 0x2a1a10);
        b.sph(x - 0.025, 0.63, 0.525, 0.035, 0.035, 0.02, 0xffffff, { glow: true });
      });
    }, 0);
    const eE = part(b => {
      [0.17, -0.17].forEach(x => {
        b.sph(x, 0.6, 0.475, 0.22, 0.25, 0.08, 0xffffff);
        b.sph(x, 0.6, 0.51, 0.13, 0.15, 0.04, 0xffc400, { glow: true });
        b.sph(x, 0.6, 0.53, 0.06, 0.07, 0.02, 0x201000, { glow: true });
      });
    }, 0);
    r.head.add(eC); r.head.add(eO); r.head.add(eE);
    r.eyes = { closed: eC, open: eO, eagle: eE };
    r.setEyes('closed');

    // Outfit A: traje azul oscuro
    const navy = 0x1d2d57, navyD = 0x131f3f, blk = 0x18181d;
    r.addOutfit('a', r.torso, part(b => {
      b.box(0, 0.36, 0, 0.74, 0.74, 0.42, navy);
      b.sph(0.37, 0.66, 0, 0.26, 0.26, 0.3, navy); b.sph(-0.37, 0.66, 0, 0.26, 0.26, 0.3, navy);
      b.box(0, 0.45, 0.215, 0.2, 0.55, 0.02, blk);
      b.box(0, 0.68, 0.215, 0.14, 0.1, 0.02, skin);
      b.box(0.17, 0.5, 0.218, 0.1, 0.42, 0.02, navyD, { rz: -0.28 });
      b.box(-0.17, 0.5, 0.218, 0.1, 0.42, 0.02, navyD, { rz: 0.28 });
      b.box(0, 0.02, 0, 0.76, 0.1, 0.44, blk);
      b.box(0, 0.02, 0.225, 0.12, 0.07, 0.02, 0xcfd6dd);
      b.box(0.045, 0.56, 0.226, 0.012, 0.2, 0.008, 0xd9dfe6, { rz: -0.25 });
      b.box(-0.045, 0.56, 0.226, 0.012, 0.2, 0.008, 0xd9dfe6, { rz: 0.25 });
      b.sph(0, 0.46, 0.23, 0.05, 0.05, 0.03, 0xd9dfe6);
      b.box(0, 0.3, -0.212, 0.02, 0.5, 0.01, navyD);
    }));
    [r.armL, r.armR].forEach(a => r.addOutfit('a', a, part(b => {
      b.cyl(0, -0.3, 0, 0.23, 0.6, 0.23, navy);
      b.sph(0, -0.64, 0, 0.18, 0.18, 0.18, skin);
    })));
    [r.legL, r.legR].forEach(l => r.addOutfit('a', l, part(b => {
      b.cyl(0, -0.3, 0, 0.27, 0.6, 0.27, navy);
      b.box(0, -0.58, 0.06, 0.27, 0.14, 0.42, 0x111115);
    })));
    // Outfit B: campera negra
    r.addOutfit('b', r.torso, part(b => {
      const bk = 0x17171b;
      b.box(0, 0.36, 0, 0.8, 0.72, 0.46, bk);
      b.sph(0.4, 0.66, 0, 0.28, 0.28, 0.32, bk); b.sph(-0.4, 0.66, 0, 0.28, 0.28, 0.32, bk);
      b.box(0, 0.76, 0, 0.5, 0.1, 0.46, 0x25252c);
      b.box(0, 0.03, 0, 0.82, 0.1, 0.48, 0x25252c);
      b.box(0, 0.4, 0.235, 0.02, 0.7, 0.01, 0xb8c0c8);
      b.box(0.22, 0.2, 0.235, 0.2, 0.16, 0.02, 0x101014); b.box(-0.22, 0.2, 0.235, 0.2, 0.16, 0.02, 0x101014);
      b.box(0, 0.64, 0.232, 0.16, 0.14, 0.01, 0x0d0d10);
      b.box(0.045, 0.58, 0.238, 0.012, 0.2, 0.008, 0xd9dfe6, { rz: -0.25 });
      b.box(-0.045, 0.58, 0.238, 0.012, 0.2, 0.008, 0xd9dfe6, { rz: 0.25 });
    }));
    r.addOutfit('b', r.armL, part(b => {
      b.cyl(0, -0.3, 0, 0.27, 0.6, 0.27, 0x17171b); b.cyl(0, -0.57, 0, 0.25, 0.1, 0.25, 0x25252c);
      b.sph(0, -0.66, 0, 0.18, 0.18, 0.18, skin);
    }));
    r.addOutfit('b', r.armR, part(b => {
      b.cyl(0, -0.3, 0, 0.27, 0.6, 0.27, 0x17171b); b.cyl(0, -0.57, 0, 0.25, 0.1, 0.25, 0x25252c);
      b.sph(0, -0.66, 0, 0.18, 0.18, 0.18, skin);
      b.cyl(0, -0.72, 0.1, 0.06, 0.24, 0.06, 0x222228, { rx: 0.5 }); b.sph(0, -0.6, 0.17, 0.13, 0.13, 0.13, 0x333339);
    }));
    [r.legL, r.legR].forEach(l => r.addOutfit('b', l, part(b => {
      b.cyl(0, -0.3, 0, 0.27, 0.6, 0.27, 0x2a2420);
      b.box(0, -0.58, 0.06, 0.28, 0.14, 0.42, 0x3a3a40);
    })));
    r.setOutfit('a');
    return r;
  }

  // ======================= MALE =======================
  function buildMale() {
    const r = base();
    const skin = 0xf3c9a9, hair = 0x3a281f, blonde = 0xeccb80, blk = 0x15151a;
    // Cabeza simple: carita lisa, pelo ondulado oscuro con mechones rubios al frente
    r.head.add(part(b => {
      b.sph(0, 0.5, 0.04, 0.9, 0.94, 0.9, skin);
      b.sph(0, 0.3, 0.1, 0.62, 0.46, 0.6, skin);
      b.sph(0, 0.72, -0.08, 1.0, 0.8, 1.0, hair);
      b.sph(0, 0.36, -0.18, 1.04, 0.92, 0.82, hair);
      b.sph(0.46, 0.32, 0.03, 0.26, 0.6, 0.5, hair); b.sph(-0.46, 0.32, 0.03, 0.26, 0.6, 0.5, hair);
      b.sph(0.46, 0.06, 0.05, 0.3, 0.22, 0.5, hair); b.sph(-0.46, 0.06, 0.05, 0.3, 0.22, 0.5, hair);
      b.sph(0, 0.9, 0.3, 0.82, 0.34, 0.5, hair);
      b.sph(0.34, 0.58, 0.41, 0.13, 0.42, 0.12, blonde, { rz: -0.2 }); b.sph(-0.34, 0.58, 0.41, 0.13, 0.42, 0.12, blonde, { rz: 0.2 });
      b.arc(0, 0.34, 0.458, 0.08, 0xb5474f, { rz: PI });
      b.cyl(0, -0.02, 0, 0.22, 0.16, 0.2, skin);
    }, 1.04));
    const eO = part(b => { [0.17, -0.17].forEach(x => { b.sph(x, 0.6, 0.47, 0.13, 0.17, 0.08, 0x1a1210); b.sph(x - 0.02, 0.64, 0.51, 0.04, 0.04, 0.02, 0xffffff, { glow: true }); }); }, 0);
    const eC = part(b => { b.arc(0.17, 0.6, 0.5, 0.075, 0x1a1210, { rz: PI }); b.arc(-0.17, 0.6, 0.5, 0.075, 0x1a1210, { rz: PI }); }, 0);
    r.head.add(eO); r.head.add(eC);
    r.eyes = { open: eO, closed: eC };
    r.setEyes('open');

    // Outfit A: blazer negro oversize + top negro + pantalón de encaje acampanado
    const bz = 0x141418, bzD = 0x0c0c0f, lace = 0x1d1d23, laceL = 0x33333c;
    r.addOutfit('a', r.torso, part(b => {
      b.box(0, 0.32, 0, 0.86, 0.9, 0.5, bz);
      b.sph(0.43, 0.68, 0, 0.32, 0.3, 0.34, bz); b.sph(-0.43, 0.68, 0, 0.32, 0.3, 0.34, bz);
      b.box(0, 0.7, 0.14, 0.34, 0.2, 0.2, 0x26262d);
      b.box(0.2, 0.46, 0.256, 0.12, 0.62, 0.02, bzD, { rz: -0.2 }); b.box(-0.2, 0.46, 0.256, 0.12, 0.62, 0.02, bzD, { rz: 0.2 });
      b.box(0, 0.3, 0.262, 0.1, 0.04, 0.02, 0xcfd6dd);
      b.box(0, -0.12, 0, 0.9, 0.08, 0.54, bzD);
    }));
    [r.armL, r.armR].forEach(a => r.addOutfit('a', a, part(b => {
      b.cyl(0, -0.3, 0, 0.3, 0.62, 0.3, bz); b.cyl(0, -0.58, 0, 0.33, 0.08, 0.33, bzD);
      b.sph(0, -0.66, 0.02, 0.15, 0.15, 0.15, skin);
    })));
    [r.legL, r.legR].forEach(l => r.addOutfit('a', l, part(b => {
      b.cyl(0, -0.22, 0, 0.27, 0.44, 0.27, lace);
      b.cyl(0, -0.48, 0, 0.38, 0.24, 0.38, lace);
      for (let i = 0; i < 4; i++) { b.box(0, -0.12 - i * 0.13, 0.14, 0.06, 0.06, 0.02, laceL, { rz: PI / 4 }); }
      b.box(0, -0.6, 0.07, 0.3, 0.14, 0.44, 0x0e0e12);
    })));

    // Outfit B: traje de mariachi
    const sil = 0xd8dde3, gold = 0xd9b24a, black = 0x17171c;
    r.addOutfit('b', r.torso, part(b => {
      b.box(0, 0.36, 0, 0.76, 0.72, 0.46, black);
      b.sph(0.38, 0.66, 0, 0.28, 0.28, 0.32, black); b.sph(-0.38, 0.66, 0, 0.28, 0.28, 0.32, black);
      b.box(0, 0.38, 0.236, 0.04, 0.7, 0.01, sil); b.box(0, 0.03, 0, 0.78, 0.06, 0.48, sil);
      for (let i = 0; i < 4; i++) b.sph(0.1, 0.12 + i * 0.14, 0.24, 0.05, 0.05, 0.03, sil);
      b.box(0, 0.64, 0.236, 0.18, 0.16, 0.01, 0xffffff);
      b.box(0.07, 0.7, 0.25, 0.1, 0.07, 0.04, 0xd62f3a, { rz: 0.35 }); b.box(-0.07, 0.7, 0.25, 0.1, 0.07, 0.04, 0xd62f3a, { rz: -0.35 });
      b.sph(0, 0.7, 0.255, 0.05, 0.05, 0.05, 0xb01f2a);
      b.box(0, 0.45, -0.236, 0.3, 0.3, 0.01, gold, { rz: PI / 4 }); b.box(0, 0.45, -0.24, 0.16, 0.16, 0.01, black, { rz: PI / 4 });
    }));
    [[r.armL, 1], [r.armR, -1]].forEach(([a, sd]) => r.addOutfit('b', a, part(b => {
      b.cyl(0, -0.3, 0, 0.25, 0.6, 0.25, black); b.cyl(0, -0.55, 0, 0.27, 0.07, 0.27, sil);
      for (let i = 0; i < 4; i++) b.sph(sd * 0.125, -0.08 - i * 0.12, 0, 0.05, 0.05, 0.05, sil);
      b.sph(0, -0.63, 0.02, 0.15, 0.15, 0.15, skin);
    })));
    [[r.legL, 1], [r.legR, -1]].forEach(([l, sd]) => r.addOutfit('b', l, part(b => {
      b.cyl(0, -0.3, 0, 0.27, 0.6, 0.27, black); b.box(sd * 0.135, -0.3, 0, 0.02, 0.6, 0.08, sil);
      b.box(0, -0.58, 0.06, 0.28, 0.16, 0.44, 0x101014); b.box(0, -0.58, 0.28, 0.2, 0.1, 0.06, sil);
    })));
    r.addOutfit('b', r.head, part(b => {
      b.cyl(0, 1.04, 0, 1.9, 0.06, 1.9, 0x24242a); b.cyl(0, 1.04, 0, 1.96, 0.03, 1.96, gold);
      b.cyl(0, 1.2, 0, 0.7, 0.3, 0.7, 0x24242a); b.cyl(0, 1.42, 0, 0.5, 0.2, 0.5, 0x24242a); b.cyl(0, 1.56, 0, 0.32, 0.1, 0.32, 0x24242a);
      b.cyl(0, 1.12, 0, 0.74, 0.08, 0.74, gold); b.sph(0, 1.64, 0, 0.1, 0.1, 0.1, 0xd62f3a);
    }, 1.03));
    r.setOutfit('a');
    return r;
  }

  // ======================= LUZU TV (una tele con el logo del canal) =======================
  function logoTexture() {
    const W = 512, H = 384, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const x = cv.getContext('2d');
    x.fillStyle = '#121214'; x.fillRect(0, 0, W, H);
    const letters = [['L', '#3ed3c5'], ['U', '#fbc318'], ['Z', '#f9d3ee'], ['U', '#e8173f'], ['!', '#3ed3c5']];
    x.font = '900 170px "Arial Black", Impact, "Arial Rounded MT Bold", sans-serif';
    x.textBaseline = 'alphabetic';
    let total = 0; const ws = letters.map(l => { const w = x.measureText(l[0]).width + 6; total += w; return w; });
    let px = (W - total) / 2, py = H / 2 + 58;
    letters.forEach((l, i) => { x.fillStyle = l[1]; x.fillText(l[0], px, py); px += ws[i]; });
    x.fillStyle = '#ffffff'; x.font = '900 40px "Arial Black", Impact, sans-serif';
    x.fillText('TV', W - 118, py + 52);
    const t = new T.CanvasTexture(cv); t.anisotropy = 4; return t;
  }
  function buildLuzu() {
    const r = base({ shoulder: 1.02, legX: 0.4, neck: 1.3 });
    const casing = 0x3ed3c5, casingD = 0x25a89c, dark = 0x1c1f29, red = 0xe8173f, yel = 0xfbc318;
    r.addOutfit('a', r.torso, part(b => {
      b.box(0, 0.62, 0, 1.8, 1.35, 0.9, casing);
      b.box(0, 0.62, 0, 1.84, 1.2, 0.8, casingD);
      b.box(0, 0.62, 0.44, 1.56, 1.1, 0.06, 0x0b0b0e); b.box(0, 0.62, -0.44, 1.56, 1.1, 0.06, 0x0b0b0e);
      b.box(0.62, 1.31, 0, 0.5, 0.06, 0.6, yel); b.box(-0.62, 1.31, 0, 0.5, 0.06, 0.6, red);
    }, 1.035));
    const tex = logoTexture();
    const mkScreen = (z, ry) => {
      const m = new T.Mesh(new T.PlaneGeometry(1.46, 1.04), new T.MeshBasicMaterial({ map: tex }));
      m.position.set(0, 0.62, z); m.rotation.y = ry; return m;
    };
    r.addOutfit('a', r.torso, mkScreen(0.475, 0));
    r.addOutfit('a', r.torso, mkScreen(-0.475, PI));
    r.addOutfit('a', r.head, part(b => {
      b.cyl(-0.3, 0.3, 0, 0.05, 0.62, 0.05, 0x8a96a3, { rz: 0.4 }); b.sph(-0.42, 0.6, 0, 0.18, 0.18, 0.18, red);
      b.cyl(0.3, 0.3, 0, 0.05, 0.62, 0.05, 0x8a96a3, { rz: -0.4 }); b.sph(0.42, 0.6, 0, 0.18, 0.18, 0.18, yel);
    }));
    [r.armL, r.armR].forEach(a => r.addOutfit('a', a, part(b => {
      b.cyl(0, -0.3, 0, 0.16, 0.6, 0.16, dark);
      b.sph(0, -0.68, 0, 0.34, 0.3, 0.3, 0xffffff);
    })));
    [r.legL, r.legR].forEach(l => r.addOutfit('a', l, part(b => {
      b.cyl(0, -0.2, 0, 0.2, 0.4, 0.2, dark);
      b.box(0, -0.52, 0.1, 0.4, 0.2, 0.6, red); b.box(0, -0.6, 0.1, 0.42, 0.05, 0.62, 0xffffff);
    })));
    r.shadow.scale.setScalar(1.7);
    r.setOutfit('a');
    r.eyes = {};
    return r;
  }

  const builders = { balza: buildBalza, male: buildMale, luzu: buildLuzu };
  const cache = {};
  S.Chars = {
    builders,
    get(id) { if (!cache[id]) cache[id] = builders[id](); return cache[id]; },
    info: {
      male: {
        id: 'male', name: 'MALE RONDINA', short: 'MALE', phrase: '¡SIEMPRE SIEMPRE SIEMPRE!',
        skill: 'SIEMPRE SIEMPRE SIEMPRE', skillDesc: 'Escudo + impulso de velocidad', eagle: false,
        outfits: { a: 'Blazer negro', b: 'Traje de mariachi' }
      },
      balza: {
        id: 'balza', name: 'AGUS BALZA', short: 'BALZA', phrase: '¡ABRÍ LOS OJOS!',
        skill: 'VISIÓN DE ÁGUILA', skillDesc: 'Anticipa los obstáculos', eagle: true,
        outfits: { a: 'Traje azul', b: 'Campera negra' }
      }
    }
  };
})(window.SFL);
