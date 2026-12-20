/* SFL: ¡QUE NO NOS ALCANCE LUZU! — utilidades compartidas */
window.SFL = {};
(function (S) {
  'use strict';
  const T = THREE;

  S.rand = (a, b) => a + Math.random() * (b - a);
  S.randi = (a, b) => Math.floor(S.rand(a, b + 1));
  S.pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  S.clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  S.lerp = (a, b, t) => a + (b - a) * t;
  S.damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
  S.PI = Math.PI;

  // ---------- Geometrías unitarias compartidas ----------
  S.geo = {
    box: new T.BoxGeometry(1, 1, 1),
    cyl: new T.CylinderGeometry(0.5, 0.5, 1, 14, 1),
    cyl6: new T.CylinderGeometry(0.5, 0.5, 1, 6, 1),
    cone: new T.CylinderGeometry(0, 0.5, 1, 14, 1),
    sph: new T.SphereGeometry(0.5, 16, 12),
    sph8: new T.SphereGeometry(0.5, 10, 8),
    arc: new T.TorusGeometry(1, 0.12, 6, 18, Math.PI), // medio anillo, radio 1
    ring: new T.TorusGeometry(1, 0.06, 6, 24)
  };

  // ---------- Materiales ----------
  const gm = new T.DataTexture(new Uint8Array([120, 185, 255]), 3, 1, T.LuminanceFormat);
  gm.minFilter = gm.magFilter = T.NearestFilter;
  gm.needsUpdate = true;
  S.mats = {
    toon: new T.MeshToonMaterial({ vertexColors: true, gradientMap: gm }),
    glow: new T.MeshBasicMaterial({ vertexColors: true }),
    outline: new T.MeshBasicMaterial({ color: 0x0a2230, side: T.BackSide })
  };

  // ---------- Batch: junta muchas piezas en una sola malla con colores por vértice ----------
  const _m = new T.Matrix4(), _p = new T.Vector3(), _q = new T.Quaternion(), _e = new T.Euler(),
    _s = new T.Vector3(), _v = new T.Vector3(), _n3 = new T.Matrix3(), _c = new T.Color();
  const niCache = new Map();
  function ni(g) {
    let r = niCache.get(g);
    if (!r) { r = g.index ? g.toNonIndexed() : g; niCache.set(g, r); }
    return r;
  }

  function Batch() {
    this.L = { p: [], n: [], c: [] };
    this.G = { p: [], n: [], c: [] };
  }
  Batch.prototype.add = function (g, x, y, z, sx, sy, sz, color, o) {
    o = o || {};
    const t = o.glow ? this.G : this.L;
    _p.set(x, y, z); _e.set(o.rx || 0, o.ry || 0, o.rz || 0); _q.setFromEuler(_e); _s.set(sx, sy, sz);
    _m.compose(_p, _q, _s); _n3.getNormalMatrix(_m);
    _c.set(color);
    const G = ni(g), pa = G.attributes.position.array, na = G.attributes.normal.array;
    for (let i = 0; i < pa.length; i += 3) {
      _v.set(pa[i], pa[i + 1], pa[i + 2]).applyMatrix4(_m);
      t.p.push(_v.x, _v.y, _v.z);
      _v.set(na[i], na[i + 1], na[i + 2]).applyMatrix3(_n3).normalize();
      t.n.push(_v.x, _v.y, _v.z);
      t.c.push(_c.r, _c.g, _c.b);
    }
    return this;
  };
  Batch.prototype.box = function (x, y, z, w, h, d, c, o) { return this.add(S.geo.box, x, y, z, w, h, d, c, o); };
  Batch.prototype.cyl = function (x, y, z, w, h, d, c, o) { return this.add(S.geo.cyl, x, y, z, w, h, d, c, o); };
  Batch.prototype.cyl6 = function (x, y, z, w, h, d, c, o) { return this.add(S.geo.cyl6, x, y, z, w, h, d, c, o); };
  Batch.prototype.cone = function (x, y, z, w, h, d, c, o) { return this.add(S.geo.cone, x, y, z, w, h, d, c, o); };
  Batch.prototype.sph = function (x, y, z, w, h, d, c, o) { return this.add(S.geo.sph, x, y, z, w, h, d, c, o); };
  Batch.prototype.sph8 = function (x, y, z, w, h, d, c, o) { return this.add(S.geo.sph8, x, y, z, w, h, d, c, o); };
  Batch.prototype.arc = function (x, y, z, r, c, o) { return this.add(S.geo.arc, x, y, z, r, r, r, c, o); };

  function mkGeo(t) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(t.p, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(t.n, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(t.c, 3));
    g.computeBoundingSphere();
    return g;
  }
  // opts.outline: escala del contorno (ej 1.06). opts.noCull: frustumCulled=false
  Batch.prototype.build = function (opts) {
    opts = opts || {};
    const grp = new T.Group();
    if (this.L.p.length) {
      const g = mkGeo(this.L);
      const m = new T.Mesh(g, S.mats.toon);
      m.frustumCulled = false;
      grp.add(m);
      if (opts.outline) {
        const om = new T.Mesh(g, S.mats.outline);
        om.scale.setScalar(opts.outline);
        om.frustumCulled = false;
        grp.add(om);
      }
    }
    if (this.G.p.length) {
      const m2 = new T.Mesh(mkGeo(this.G), S.mats.glow);
      m2.frustumCulled = false;
      grp.add(m2);
    }
    return grp;
  };
  S.Batch = Batch;

  // ---------- Texturas de texto (carteles) ----------
  const texCache = {};
  S.textTex = function (text, o) {
    o = o || {};
    const key = text + '|' + (o.bg || '') + '|' + (o.fg || '') + '|' + (o.w || 256) + '|' + (o.h || 128);
    if (texCache[key]) return texCache[key];
    const w = o.w || 256, h = o.h || 128;
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const x = cv.getContext('2d');
    if (o.bg) {
      x.fillStyle = o.bg;
      const r = o.round === undefined ? 18 : o.round;
      x.beginPath();
      x.moveTo(r, 0); x.lineTo(w - r, 0); x.quadraticCurveTo(w, 0, w, r); x.lineTo(w, h - r);
      x.quadraticCurveTo(w, h, w - r, h); x.lineTo(r, h); x.quadraticCurveTo(0, h, 0, h - r);
      x.lineTo(0, r); x.quadraticCurveTo(0, 0, r, 0); x.fill();
    }
    if (o.border) { x.lineWidth = o.borderW || 8; x.strokeStyle = o.border; x.stroke(); }
    x.fillStyle = o.fg || '#ffffff';
    x.font = '900 ' + (o.size || Math.floor(h * 0.62)) + 'px "Arial Rounded MT Bold", "Fredoka", "Nunito", system-ui, sans-serif';
    x.textAlign = 'center'; x.textBaseline = 'middle';
    const lines = String(text).split('\n');
    const lh = (o.size || h * 0.62) * 1.05;
    lines.forEach((ln, i) => x.fillText(ln, w / 2, h / 2 + (i - (lines.length - 1) / 2) * lh));
    const t = new T.CanvasTexture(cv);
    t.anisotropy = 4;
    texCache[key] = t;
    return t;
  };
  S.signMesh = function (text, w, h, o) {
    o = o || {};
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({
      map: S.textTex(text, Object.assign({ w: 256, h: Math.round(256 * h / w) }, o)),
      transparent: true, side: o.double ? T.DoubleSide : T.FrontSide
    }));
    m.userData.ownMat = true;
    return m;
  };

  S.dispose = function (root) {
    root.traverse(o => {
      if (!o.isMesh) return;
      if (!o.userData.shared && o.geometry) o.geometry.dispose();
      if (o.userData.ownMat && o.material) o.material.dispose();
    });
  };

  // ---------- Partículas con InstancedMesh ----------
  function Particles(scene, max) {
    this.max = max;
    const geo = new T.PlaneGeometry(1, 1);
    this.mesh = new T.InstancedMesh(geo, new T.MeshBasicMaterial({ side: T.DoubleSide, transparent: true }), max);
    this.mesh.frustumCulled = false;
    this.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    scene.add(this.mesh);
    this.p = [];
    for (let i = 0; i < max; i++) this.p.push({ life: 0, max: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, s: 1, g: 0, r: 0, vr: 0, c: new T.Color(), fade: true, drag: 0 });
    this.idx = 0;
    this._d = new T.Object3D();
    const zero = new T.Matrix4().makeScale(0, 0, 0);
    for (let i = 0; i < max; i++) { this.mesh.setMatrixAt(i, zero); this.mesh.setColorAt(i, new T.Color(1, 1, 1)); }
  }
  Particles.prototype.emit = function (n, x, y, z, o) {
    o = o || {};
    const cols = o.colors || [0xffffff];
    for (let i = 0; i < n; i++) {
      const i0 = this.idx;
      const p = this.p[i0]; this.idx = (this.idx + 1) % this.max;
      p.life = p.max = S.rand(o.life ? o.life[0] : 0.6, o.life ? o.life[1] : 1.1);
      p.x = x + S.rand(-(o.spread || 0), (o.spread || 0));
      p.y = y + S.rand(-(o.spread || 0), (o.spread || 0)) * 0.5;
      p.z = z + S.rand(-(o.spread || 0), (o.spread || 0));
      const sp = o.speed || 4;
      p.vx = S.rand(-sp, sp) + (o.vx || 0);
      p.vy = S.rand(-sp * 0.3, sp) + (o.vy || 0);
      p.vz = S.rand(-sp, sp) + (o.vz || 0);
      p.s = S.rand(o.size ? o.size[0] : 0.12, o.size ? o.size[1] : 0.25);
      p.g = o.gravity === undefined ? 9 : o.gravity;
      p.r = S.rand(0, 6); p.vr = S.rand(-8, 8);
      p.drag = o.drag || 0;
      p.c.set(S.pick(cols));
      this.mesh.setColorAt(i0, p.c);
    }
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  };
  const _tmp = new T.Object3D();
  Particles.prototype.update = function (dt, camQuat) {
    const zero = new T.Matrix4().makeScale(0, 0, 0);
    for (let i = 0; i < this.max; i++) {
      const p = this.p[i];
      if (p.life <= 0) { if (p.life > -1) { this.mesh.setMatrixAt(i, zero); p.life = -2; } continue; }
      p.life -= dt;
      if (p.drag) { const k = Math.max(0, 1 - p.drag * dt); p.vx *= k; p.vy *= k; p.vz *= k; }
      p.vy -= p.g * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      p.r += p.vr * dt;
      if (p.y < 0.02 && p.g > 0) { p.y = 0.02; p.vy *= -0.3; p.vx *= 0.7; p.vz *= 0.7; }
      const k = Math.max(0, p.life / p.max);
      _tmp.position.set(p.x, p.y, p.z);
      if (camQuat) _tmp.quaternion.copy(camQuat);
      _tmp.rotateZ(p.r);
      _tmp.scale.setScalar(p.s * (k < 0.25 ? k * 4 : 1));
      _tmp.updateMatrix();
      this.mesh.setMatrixAt(i, _tmp.matrix);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  };
  Particles.prototype.clear = function () { this.p.forEach(p => { p.life = 0; }); };
  S.Particles = Particles;
})(window.SFL);
