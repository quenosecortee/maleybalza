/* Lógica principal: menú, partida, controles, HUD, captura y fin de partida. */
(function (S) {
  'use strict';
  const T = THREE, PI = Math.PI;
  const $ = (id) => document.getElementById(id);
  const World = S.World, A = S.Audio, LANE = World.LANE;

  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  };

  // ---------- Renderer ----------
  let renderer;
  try {
    renderer = new T.WebGLRenderer({ canvas: $('gl'), antialias: true, powerPreference: 'high-performance' });
  } catch (e) { $('nogl').classList.remove('hidden'); return; }
  let pr = Math.min(window.devicePixelRatio || 1, 2);
  renderer.setPixelRatio(pr);
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(62, 1, 0.1, 260);
  const particles = new S.Particles(scene, 320);
  World.init(scene);

  function resize() {
    const w = window.innerWidth, h = window.innerHeight, asp = w / h;
    renderer.setPixelRatio(pr);
    renderer.setSize(w, h, false);
    camera.aspect = asp;
    camera.userData.baseFov = asp < 1 ? S.clamp(2 * Math.atan(Math.tan(24 * PI / 180) / asp) * 180 / PI, 62, 84) : 60;
    camera.fov = camera.userData.baseFov;
    camera.updateProjectionMatrix();
    document.body.classList.toggle('land', asp > 1);
  }
  window.addEventListener('resize', resize);
  window.addEventListener('orientationchange', () => setTimeout(resize, 150));
  resize();

  // ---------- Personajes ----------
  const rigs = { male: S.Chars.get('male'), balza: S.Chars.get('balza'), luzu: S.Chars.get('luzu') };
  Object.keys(rigs).forEach(k => { scene.add(rigs[k].root); rigs[k].root.visible = false; });
  const luz = rigs.luzu;
  const INFO = S.Chars.info;

  // escudo de Male
  const shieldMesh = new T.Mesh(new T.SphereGeometry(1.25, 18, 14), new T.MeshBasicMaterial({ color: 0xff7fb5, transparent: true, opacity: 0.28, blending: T.AdditiveBlending, depthWrite: false }));
  shieldMesh.position.y = 1.0; shieldMesh.visible = false;
  // aro de Balza (visión)
  const eagleRing = new T.Mesh(new T.TorusGeometry(1.1, 0.05, 8, 32), new T.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0.8 }));
  eagleRing.rotation.x = PI / 2; eagleRing.position.y = 0.1; eagleRing.visible = false;

  // ---------- Estado ----------
  const G = {
    state: 'menu', char: store.get('sfl_char', 'male'), best: parseInt(store.get('sfl_best', '0'), 10) || 0,
    unlocked: store.get('sfl_unlock', '0') === '1',
    outfit: { male: store.get('sfl_outfit_male', 'a'), balza: store.get('sfl_outfit_balza', 'a') },
    menuDist: 0, menuT: 0, presentT: 0
  };
  if (!INFO[G.char]) G.char = 'male';
  const MILESTONES = [1000, 2500, 5000, 8000, 12000, 20000];
  let player = null, camPos = new T.Vector3(0, 2.4, 8), camLook = new T.Vector3(0, 1.2, 0), camBlend = 1;
  const camP = new T.Vector3(), camL = new T.Vector3();
  const QUIPS = {
    male: ['Male nunca mete púa… pero la tele siempre te alcanza.', 'SIEMPRE SIEMPRE SIEMPRE… te atrapó la tele.', 'Se Fue Larga… pero no tanto 😜', 'La tele de Luzu te abrazó. Muy fuerte.'],
    balza: ['¡Abrí los ojos, Balza!', 'Con los ojos cerrados es difícil esquivar…', 'Se Fue Larga… pero no tanto 😜', 'La tele de Luzu te abrazó. Muy fuerte.']
  };

  // ---------- Helpers UI ----------
  let toastT = 0;
  function toast(msg) { const t = $('toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2200); }
  function callout(text, cls) {
    const c = $('callout'); c.className = ''; c.innerHTML = text.replace(/\n/g, '<br>');
    void c.offsetWidth; c.className = 'show ' + (cls || '');
  }
  function floater(text, color) {
    const f = $('floaters'); if (f.children.length > 7) f.removeChild(f.firstChild);
    const e = document.createElement('div'); e.className = 'floater'; e.textContent = text;
    e.style.marginLeft = ((Math.random() - 0.5) * 120) + 'px'; if (color) e.style.color = color;
    f.appendChild(e); setTimeout(() => e.remove(), 1150);
  }
  function show(id, on) { $(id).classList.toggle('hidden', !on); }
  function setBodyMuted() { document.body.classList.toggle('muted', !A.isOn()); }
  setBodyMuted();
  function toggleSound() { A.toggle(); setBodyMuted(); A.tap(); }
  $('soundBtn').addEventListener('click', toggleSound);
  $('soundBtn2').addEventListener('click', toggleSound);

  // ---------- Confeti 2D ----------
  const cf = $('confetti'), cx = cf.getContext('2d'); let confetti = [], cfOn = false;
  function cfResize() { cf.width = window.innerWidth; cf.height = window.innerHeight; }
  window.addEventListener('resize', cfResize); cfResize();
  function burstConfetti(n, big) {
    const cols = ['#19c6c0', '#ffb98a', '#fff3dc', '#ff6fa5', '#ffd84d', '#7fe0c3', '#8fdcf5'];
    for (let i = 0; i < n; i++) confetti.push({ x: Math.random() * cf.width, y: -20 - Math.random() * cf.height * 0.4, vx: (Math.random() - 0.5) * 160, vy: 120 + Math.random() * 260, r: Math.random() * 6, vr: (Math.random() - 0.5) * 10, w: 6 + Math.random() * 8, h: 10 + Math.random() * 10, c: cols[i % cols.length], life: 4 });
    if (!cfOn) { cfOn = true; cfLoop(); }
  }
  let cfLast = 0;
  function cfLoop(now) {
    if (!cfOn) return;
    now = now || performance.now(); const dt = Math.min(0.05, (now - (cfLast || now)) / 1000); cfLast = now;
    cx.clearRect(0, 0, cf.width, cf.height);
    confetti = confetti.filter(p => p.life > 0 && p.y < cf.height + 30);
    confetti.forEach(p => { p.x += p.vx * dt; p.y += p.vy * dt; p.vx += Math.sin(p.y * 0.02) * 4; p.r += p.vr * dt; p.life -= dt; cx.save(); cx.translate(p.x, p.y); cx.rotate(p.r); cx.fillStyle = p.c; cx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); cx.restore(); });
    if (!confetti.length) { cfOn = false; cfLast = 0; cx.clearRect(0, 0, cf.width, cf.height); return; }
    requestAnimationFrame(cfLoop);
  }

  // =====================================================================
  //  MENÚ
  // =====================================================================
  function applyOutfits() {
    ['male', 'balza'].forEach(k => {
      const o = (G.unlocked && G.outfit[k] === 'b') ? 'b' : 'a';
      rigs[k].setOutfit(o);
    });
    const o = G.unlocked && G.outfit[G.char] === 'b' ? 'b' : 'a';
    $('outfitName').textContent = INFO[G.char].outfits[o];
    $('outfitBtn').classList.toggle('locked', !G.unlocked);
  }
  function selectChar(id, user) {
    G.char = id; store.set('sfl_char', id);
    $('cardMale').classList.toggle('sel', id === 'male');
    $('cardBalza').classList.toggle('sel', id === 'balza');
    const inf = INFO[id];
    $('bubbleName').textContent = inf.name; $('bubbleText').textContent = inf.phrase; $('bubbleSkill').textContent = 'Habilidad: ' + inf.skill;
    const b = $('bubble'); b.classList.remove('hidden'); b.style.animation = 'none'; void b.offsetWidth; b.style.animation = '';
    G.presentT = 2.6;
    applyOutfits();
    if (user) { A.say(inf.phrase.replace(/[¡!]/g, '').toLowerCase(), id === 'male' ? 1.45 : 0.9, 1.0); A.tap(); }
    // Balza abre los ojos un instante cuando lo elegís (chiste recurrente)
    if (id === 'balza') { rigs.balza.setEyes('open'); G.balzaEyes = 1.4; }
  }
  function enterMenu() {
    G.state = 'menu'; G.menuT = 0;
    show('menu', true); show('hud', false); show('over', false); show('pause', false); show('how', false);
    $('vignette').classList.remove('on'); $('tint').className = '';
    World.setVision(false); World.reset(0); G.menuDist = 0;
    particles.clear();
    [shieldMesh, eagleRing].forEach(m => { if (m.parent) m.parent.remove(m); });
    ['male', 'balza'].forEach(k => { const r = rigs[k]; r.root.visible = true; r.root.rotation.y = 0; r.root.scale.setScalar(1); r.root.position.set(k === 'male' ? -1.3 : 1.3, 0, 0); r.model.rotation.set(0, 0, 0); r.shadow.position.y = 0.03; r.shadow.scale.setScalar(1); });
    luz.root.visible = true; luz.root.rotation.y = 0; luz.root.scale.setScalar(1.9); luz.root.position.set(0, 0, -6.4);
    rigs.balza.setEyes('closed'); rigs.male.setEyes('open');
    $('menuBest').textContent = G.best;
    camPos.set(0, 2.5, 8.6); camLook.set(0, 1.35, 0); camBlend = 1;
    camera.position.copy(camPos); camera.lookAt(camLook);
    selectChar(G.char, false);
    G.presentT = 0;
    updateNameUI();
    if (!S.Net.getName() && !S.Net.asked()) openName();
  }
  function updateMenu(dt) {
    G.menuT += dt;
    G.menuDist -= 9 * dt;
    World.update(dt, G.menuDist, 14, false);
    if (G.presentT > 0) G.presentT -= dt;
    if (G.balzaEyes > 0) { G.balzaEyes -= dt; if (G.balzaEyes <= 0) rigs.balza.setEyes('closed'); }
    ['male', 'balza'].forEach(k => {
      const r = rigs[k], sel = G.char === k;
      const mode = (sel && G.presentT > 0) ? 'present' : 'run';
      r.update(dt, { mode, speed: 9 });
      const sc = S.damp(r.root.scale.x, sel ? 1.18 : 0.94, 8, dt); r.root.scale.setScalar(sc);
      const tz = sel ? 0.7 : -0.2; r.root.position.z = S.damp(r.root.position.z, tz, 6, dt);
      r.root.position.y = 0;
      if (!sel || G.presentT <= 0) r.model.rotation.y = S.damp(r.model.rotation.y, Math.sin(G.menuT * 1.3 + (k === 'male' ? 0 : 2)) * 0.25, 5, dt);
    });
    luz.update(dt, { mode: 'chase', speed: 9 });
    luz.root.position.x = Math.sin(G.menuT * 0.9) * 1.1;
    luz.root.position.z = -6.4 + Math.sin(G.menuT * 1.7) * 0.5;
    luz.root.position.y = 0;
    updateCamera(dt);
    particles.update(dt, camera.quaternion);
  }

  // =====================================================================
  //  PARTIDA
  // =====================================================================
  function startGame() {
    A.init(); A.startMusic();
    G.state = 'play';
    player = rigs[G.char];
    const other = rigs[G.char === 'male' ? 'balza' : 'male'];
    other.root.visible = false;
    show('menu', false); show('over', false); show('pause', false); show('hud', true);
    World.setVision(false); World.reset(0);
    particles.clear();
    $('vignette').classList.remove('on'); $('tint').className = '';
    Object.assign(G, {
      dist: 0, score: 0, bonus: 0, items: 0, speed: 8, time: 0,
      lane: 0, tLane: 0, prevLane: 0, x: 0, y: 0, vy: 0, onGround: true, sliding: false, slideT: 0, jumpBuf: 0, slideBuf: 0, h: 1.75,
      d: 0.22, gap: 13, lx: 0, gapS: 13, invuln: 0, hitT: 0, shake: 0, charge: 30, abilityT: 0, abilityDur: 0,
      combo: 0, comboT: 0, msIdx: 0, winT: 0, zone: 0, dustT: 0, nearFlag: false, eyesT: 0, glance: 2, glanceT: 0, record: false, unlockedNow: false, crashes: 0
    });
    const o = G.unlocked && G.outfit[G.char] === 'b' ? 'b' : 'a';
    player.setOutfit(o);
    player.root.visible = true; player.root.rotation.y = PI; player.root.scale.setScalar(1); player.root.position.set(0, 0, 0);
    player.model.rotation.set(0, 0, 0); player.spin = 0;
    player.setEyes(G.char === 'balza' ? 'closed' : 'open');
    player.root.add(shieldMesh); player.root.add(eagleRing); shieldMesh.visible = false; eagleRing.visible = false;
    luz.root.visible = true; luz.root.rotation.y = PI; luz.root.scale.setScalar(1.1); luz.root.position.set(0, 0, 13);
    A.setMood(0, 118);
    const ab = $('abilityBtn'); ab.className = ''; $('abilityLbl').textContent = 'HABILIDAD';
    $('padBtn').classList.toggle('off', !padOn); $('pad').classList.toggle('on', padOn);
    $('score').textContent = '0'; $('items').textContent = '0'; $('luzuFill').style.width = '22%';
    camPos.set(0, 6.0, 11.8); camLook.set(0, 1.2, -9); camBlend = 0.001;
    callout('¡CORRÉ!', 'gold');
    banner(World.ZONES[0].name);
  }
  function banner(name) {
    const b = $('zoneBanner'); b.textContent = name; b.className = ''; void b.offsetWidth; b.className = 'show';
  }

  // ---- acciones del jugador ----
  function moveLane(d) {
    if (G.state !== 'play') return;
    const n = S.clamp(G.tLane + d, -1, 1);
    if (n === G.tLane) return;
    G.prevLane = G.tLane; G.tLane = n; A.lane();
  }
  function doJump() {
    if (G.state !== 'play') return;
    if (G.onGround) {
      G.vy = 10.4; G.onGround = false; G.sliding = false; G.slideT = 0; G.h = 1.75; A.jump();
      puff(6);
    } else G.jumpBuf = 0.18;
  }
  function doSlide() {
    if (G.state !== 'play') return;
    if (!G.onGround) { G.vy = Math.min(G.vy, -20); G.slideBuf = 0.35; }
    else if (!G.sliding) startSlide();
  }
  function startSlide() { G.sliding = true; G.slideT = 0.65; G.h = 0.85; A.slide(); }
  function useAbility() {
    if (G.state !== 'play' || G.abilityT > 0 || G.charge < 100) return;
    G.charge = 0;
    if (G.char === 'male') {
      G.abilityDur = G.abilityT = 5.0; G.d = Math.max(0.05, G.d - 0.25);
      callout('¡SIEMPRE<br>SIEMPRE SIEMPRE!', 'pink'); A.ability('male'); A.say('Siempre, siempre, siempre', 1.5, 1.1);
      $('tint').className = 'shield';
    } else {
      G.abilityDur = G.abilityT = 6.0;
      callout('¡VISIÓN DE ÁGUILA!', 'gold'); A.ability('eagle'); A.say('Abrí los ojos', 0.85, 1.05);
      World.setVision(true); player.setEyes('eagle'); $('tint').className = 'eagle';
    }
  }
  function endAbility() {
    G.abilityT = 0; A.abilityEnd();
    World.setVision(false); $('tint').className = '';
    if (G.char === 'balza') player.setEyes(G.eyesT > 0 ? 'open' : 'closed');
  }
  function puff(n) {
    particles.emit(n, G.x, G.y + 0.1, 0.2, { colors: [0xffffff, 0xdfe9ea, 0xfff3dc], size: [0.18, 0.34], speed: 1.4, vy: 1.2, vz: G.speed, gravity: -1, life: [0.35, 0.6] });
  }

  function crash(hits) {
    G.crashes++;
    G.d += 0.34; G.invuln = 1.35; G.hitT = 0.55; G.shake = 0.6; G.combo = 0;
    hits.forEach(h => World.kill(h.o));
    A.hit();
    particles.emit(22, G.x, G.y + 1, 0, { colors: [0xffd23f, 0xff6fa5, 0xffffff, 0xff7a2f], speed: 5, vy: 3, vz: G.speed * 0.5, size: [0.12, 0.3], life: [0.4, 0.9] });
    flash();
    const msg = G.char === 'balza' ? ['¡ABRÍ LOS OJOS!', '¡ABRÍ LOS OJOS!', '¡AUCH!'] : ['¡AUCH!', '¡CUIDADO!', '¡MALE, ATENTA!'];
    callout(S.pick(msg), 'pink');
    if (G.char === 'balza') { G.eyesT = 1.2; player.setEyes('open'); }
    if (G.d >= 1) startCaught();
  }
  function sideBump(hits) {
    G.d += 0.16; G.invuln = 0.8; G.hitT = 0.3; G.shake = 0.35;
    G.tLane = G.prevLane; G.prevLane = G.tLane;
    A.hit(); flash();
    particles.emit(10, G.x, G.y + 1, 0, { colors: [0xffffff, 0xffd23f], speed: 3, vy: 2, vz: G.speed * 0.5, life: [0.3, 0.6] });
    if (G.d >= 1) startCaught();
  }
  function flash() {
    const v = $('vignette'); v.classList.add('on'); clearTimeout(flash.t);
    flash.t = setTimeout(() => { if (G.d < 0.72) v.classList.remove('on'); }, 260);
  }

  function updatePlay(dt) {
    G.time += dt;
    const diff = World.diffAt(G.dist);
    // --- velocidad ---
    let target = 13 + 15 * Math.pow(diff, 0.8);
    const boosting = G.abilityT > 0 && G.char === 'male';
    if (boosting) target *= 1.3;
    if (G.hitT > 0) { G.hitT -= dt; target *= 0.55; }
    target = S.lerp(8, target, Math.min(1, G.time / 1.6));
    G.speed = S.damp(G.speed, target, 3.2, dt);
    const prev = G.dist; G.dist += G.speed * dt;

    // --- carril ---
    G.x = S.damp(G.x, G.tLane * LANE, 17, dt);
    // --- vertical ---
    if (!G.onGround) {
      G.vy -= 32 * dt; G.y += G.vy * dt;
      if (G.y <= 0) {
        G.y = 0; G.vy = 0; G.onGround = true; A.land(); puff(5);
        if (G.slideBuf > 0) { G.slideBuf = 0; startSlide(); }
        else if (G.jumpBuf > 0) { G.jumpBuf = 0; doJump(); }
      }
      G.jumpBuf -= dt; G.slideBuf -= dt;
    }
    if (G.sliding) { G.slideT -= dt; if (G.slideT <= 0) { G.sliding = false; G.h = 1.75; } }
    if (G.invuln > 0) G.invuln -= dt;
    if (G.eyesT > 0) { G.eyesT -= dt; if (G.eyesT <= 0 && G.char === 'balza' && G.abilityT <= 0) player.setEyes('closed'); }
    // --- habilidad ---
    if (G.abilityT > 0) {
      G.abilityT -= dt;
      if (G.abilityT <= 0) endAbility();
    } else { G.charge = Math.min(100, G.charge + dt * 1.4); }
    const shielded = G.abilityT > 0 && G.char === 'male';

    // --- mundo ---
    World.update(dt, G.dist, G.speed, true);

    // --- colisiones ---
    const hits = World.collide(G.x, G.y, G.h, G.dist, prev);
    if (hits.length) {
      if (shielded || G.winT > 0) {
        hits.forEach(h => { World.kill(h.o); G.bonus += 5; });
        A.smash();
        particles.emit(16, G.x, G.y + 1, -1, { colors: [0xff7fb5, 0xffd23f, 0xffffff], speed: 5, vy: 3, vz: G.speed * 0.4, life: [0.3, 0.7] });
        G.shake = Math.max(G.shake, 0.25);
      } else if (G.invuln <= 0) {
        const front = hits.some(h => !h.side);
        if (front) crash(hits); else sideBump(hits);
      }
    }
    if (G.state !== 'play') return;
    // --- coleccionables ---
    const got = World.collect(G.x, G.y, G.h, G.dist, prev);
    got.forEach(it => {
      const info = World.ITEM_INFO[it.kind];
      G.combo++; G.comboT = 0.7;
      G.bonus += info.pts; G.items++; G.charge = Math.min(100, G.charge + info.charge);
      floater('+' + info.pts, it.kind === 'star' ? '#ffd84d' : it.kind === 'heart' ? '#ff9fc4' : '#fff');
      particles.emit(8, it.x, it.y, 0, { colors: [0xffd23f, 0xffffff, 0x19c6c0], speed: 2.6, vy: 2, vz: G.speed * 0.6, size: [0.08, 0.2], life: [0.3, 0.6], gravity: 6 });
      if (it.kind === 'star' || it.kind === 'heart') { A.special(); } else A.coin(G.combo);
      if (it.kind === 'heart') { G.d = Math.max(0, G.d - 0.3); callout('¡LA TELE SE ALEJA!', 'pink'); }
      if (it.kind === 'star') callout('¡ESTRELLA!', 'gold');
      if (it.kind === 'pua') {
        const m = G.char === 'male' ? 'Male nunca mete púa 😇' : '¡Una púa! Male nunca mete púa';
        floater(m, '#ffd84d'); toast(m);
      }
      if (it.kind === 'mate' && G.char === 'balza' && G.abilityT <= 0) { G.eyesT = 1.1; player.setEyes('open'); }
    });
    if (G.comboT > 0) { G.comboT -= dt; if (G.comboT <= 0) G.combo = 0; }

    // --- Luzu TV (la tele que persigue) ---
    const floor = 0.14 + 0.12 * diff;
    if (G.hitT <= 0 && G.invuln < 0.5) G.d = Math.max(floor, G.d - dt * 0.02);
    const tg = S.lerp(7.4, 2.6, Math.min(1, G.d));
    G.gapS = S.damp(G.gapS, tg, G.gapS > tg ? 6 : 2.4, dt);
    G.lx = S.damp(G.lx, G.x, 2.8, dt);
    luz.root.position.set(G.lx, 0, G.gapS);
    G.glanceT -= dt; if (G.glanceT <= 0) { G.glance = G.glance > 0.5 ? 0 : 1; G.glanceT = G.glance ? 0.7 : S.rand(2, 4.5); }
    G.headY = S.damp(G.headY || 0, G.glance ? PI * 0.82 : 0, 8, dt);
    luz.update(dt, { mode: 'chase', speed: G.speed, headY: G.headY });
    luz.shadow.position.y = 0.04;

    // --- zona / dificultad / música ---
    const z = World.zoneAt(G.dist);
    if (z !== G.zone) { G.zone = z; banner(World.ZONES[z].name); A.setMood(z, 118 + z * 9); A.special(); }
    A.setTempo(Math.round(112 + 40 * diff));
    // --- puntaje ---
    G.score = Math.floor(G.dist * 0.5) + G.bonus;
    if (G.msIdx < MILESTONES.length && G.score >= MILESTONES[G.msIdx]) {
      const m = MILESTONES[G.msIdx++];
      G.winT = 1.4; G.invuln = Math.max(G.invuln, 1.4);
      callout('¡META! ' + m, 'gold'); A.win(); burstConfetti(70);
      G.d = Math.max(0.1, G.d - 0.15);
      if (!G.unlocked && m >= 1000) { G.unlocked = true; G.unlockedNow = true; store.set('sfl_unlock', '1'); toast('¡Desbloqueaste el vestuario alternativo!'); }
    }
    if (G.winT > 0) G.winT -= dt;

    // --- animación del jugador ---
    let mode = 'run';
    if (G.winT > 0 && G.onGround && !G.sliding) mode = 'victory';
    else if (!G.onGround) mode = 'jump';
    else if (G.sliding) mode = 'slide';
    else if (G.hitT > 0.2) mode = 'stumble';
    player.update(dt, { mode, speed: G.speed, snap: true, lean: S.clamp((G.tLane * LANE - G.x) * -0.16, -0.5, 0.5) });
    player.root.position.set(G.x, G.y, 0);
    player.shadow.position.y = 0.04 - G.y; player.shadow.scale.setScalar(Math.max(0.4, 1 - G.y * 0.25));
    // parpadeo de invulnerabilidad
    player.root.visible = !(G.invuln > 0 && G.winT <= 0 && !shielded && Math.floor(G.invuln * 18) % 2 === 0);
    // efectos de habilidad
    shieldMesh.visible = shielded; eagleRing.visible = G.abilityT > 0 && G.char === 'balza';
    if (shielded) {
      const k = G.abilityT < 1 ? (Math.floor(G.abilityT * 10) % 2 ? 0.1 : 0.35) : 0.28 + Math.sin(G.time * 10) * 0.06;
      shieldMesh.material.opacity = k; shieldMesh.scale.setScalar(1 + Math.sin(G.time * 8) * 0.04);
      if (Math.random() < 0.6) particles.emit(1, G.x + S.rand(-0.5, 0.5), G.y + S.rand(0.2, 1.8), S.rand(0, 1.2), { colors: [0xff7fb5, 0xffd23f, 0xffffff], speed: 0.4, vz: G.speed * 1.2, gravity: 0, size: [0.08, 0.18], life: [0.25, 0.5] });
    }
    if (eagleRing.visible) { eagleRing.rotation.z += dt * 3; eagleRing.scale.setScalar(1 + Math.sin(G.time * 6) * 0.08); }
    // polvo
    G.dustT -= dt;
    if (G.onGround && G.dustT <= 0) { G.dustT = 0.09; particles.emit(1, G.x + S.rand(-0.2, 0.2), 0.08, 0.4, { colors: [0xffffff, 0xe4eef0], speed: 0.5, vy: 0.5, vz: G.speed, gravity: -0.5, size: [0.1, 0.22], life: [0.3, 0.5] }); }

    // --- HUD ---
    const sc = String(G.score); if ($('score').textContent !== sc) $('score').textContent = sc;
    $('items').textContent = G.items;
    $('luzuFill').style.width = Math.min(100, G.d * 100) + '%';
    const near = G.d >= 0.72;
    if (near !== G.nearFlag) { G.nearFlag = near; $('vignette').classList.toggle('on', near); if (near) A.near(); }
    updateAbilityHud();
    G.shake = Math.max(0, G.shake - dt * 2.2);
    updateCamera(dt);
    particles.update(dt, camera.quaternion);
  }

  let abState = '';
  function updateAbilityHud() {
    const b = $('abilityBtn');
    let st, p;
    if (G.abilityT > 0) { st = 'active'; p = G.abilityT / G.abilityDur * 100; }
    else if (G.charge >= 100) { st = 'ready'; p = 100; }
    else { st = ''; p = G.charge; }
    b.style.setProperty('--p', p.toFixed(1));
    if (st !== abState) {
      abState = st; b.className = st;
      const lbl = $('abilityLbl');
      lbl.textContent = st === 'ready' ? (G.char === 'male' ? 'SIEMPRE ×3' : 'ÁGUILA') : st === 'active' ? '¡YA!' : 'HABILIDAD';
      if (st === 'ready') A.ready();
    }
  }

  // ---- cámara ----
  function updateCamera(dt) {
    let tp, tl, fov = camera.userData.baseFov;
    if (G.state === 'menu') {
      tp = camP.set(0, 2.5, 8.6); tl = camL.set(0, 1.45, 0);
      camera.fov = fov + 0;
    } else if (G.state === 'caught' || G.state === 'over') {
      const k = Math.min(1, G.capT / 0.8);
      tp = camP.set(S.lerp(G.x * 0.55, G.lx * 0.4 + 0.9, k), S.lerp(6.0, 2.9, k), S.lerp(11.8, 6.6, k));
      tl = camL.set(S.lerp(G.x * 0.35, G.lx * 0.5, k), S.lerp(1.2, 1.5, k), S.lerp(-9, 0.8, k));
    } else {
      tp = camP.set(G.x * 0.55, 6.0 + G.y * 0.25, 11.8);
      tl = camL.set(G.x * 0.35, 1.2 + G.y * 0.2, -9);
      fov += S.clamp((G.speed - 13) * 0.22, 0, 5) + (G.abilityT > 0 && G.char === 'male' ? 4 : 0);
    }
    camBlend = Math.min(1, camBlend + dt * 1.6);
    const k = G.state === 'menu' ? 1 : (camBlend < 1 ? 1 - Math.exp(-camBlend * 7) * 0 : 1 - Math.exp(-9 * dt));
    if (camBlend < 1) { camPos.lerp(tp, 1 - Math.exp(-5 * dt)); camLook.lerp(tl, 1 - Math.exp(-5 * dt)); }
    else { camPos.lerp(tp, 1 - Math.exp(-(G.state === 'play' ? 12 : 6) * dt)); camLook.lerp(tl, 1 - Math.exp(-(G.state === 'play' ? 12 : 6) * dt)); }
    camera.position.copy(camPos);
    if (G.shake > 0) camera.position.add(new T.Vector3((Math.random() - 0.5) * G.shake * 0.5, (Math.random() - 0.5) * G.shake * 0.5, 0));
    camera.lookAt(camLook);
    if (Math.abs(camera.fov - fov) > 0.05) { camera.fov = S.damp(camera.fov, fov, 5, dt); camera.updateProjectionMatrix(); }
  }

  // =====================================================================
  //  CAPTURA Y FIN
  // =====================================================================
  function startCaught() {
    if (G.state === 'caught') return;
    G.state = 'caught'; G.capT = 0; G.caughtSpeed = G.speed;
    if (G.abilityT > 0) endAbility();
    shieldMesh.visible = false; eagleRing.visible = false;
    show('hud', false); $('vignette').classList.remove('on'); $('callout').className = '';
    G.score = Math.floor(G.dist * 0.5) + G.bonus;
    player.root.visible = true;
    A.grab(); G.capFrom = G.gapS;
  }
  function updateCaught(dt) {
    G.capT += dt; const t = G.capT;
    G.speed = S.damp(G.speed, 0, 3.5, dt);
    G.dist += G.speed * dt;
    World.update(dt, G.dist, 10, false);
    G.lx = S.damp(G.lx, G.x, 4, dt);
    if (t < 0.55) {
      const k = t / 0.55;
      luz.root.position.set(G.lx, Math.sin(k * PI) * 1.1, S.lerp(G.capFrom, 1.0, k * k));
      luz.update(dt, { mode: 'chase', speed: 30 });
      player.update(dt, { mode: 'stumble', speed: 10 });
      player.root.position.set(G.x, 0, 0);
    } else {
      if (!G.hugged) {
        G.hugged = true; A.boing(); burstConfetti(40);
        particles.emit(40, G.lx, 1.6, 1.4, { colors: [0xff6fa5, 0xffa6c9, 0xffd23f, 0xffffff], speed: 4, vy: 4, gravity: 3, size: [0.12, 0.3], life: [0.8, 1.5] });
      }
      const kt = Math.min(1, (t - 0.55) / 0.45);
      luz.root.rotation.y = S.lerp(PI, 0, kt * kt * (3 - 2 * kt));
      luz.root.position.set(G.lx, Math.abs(Math.sin(t * 7)) * 0.18, 1.0);
      luz.update(dt, { mode: 'hug', speed: 5 });
      player.root.rotation.y = S.lerp(PI, 0, kt);
      player.root.position.set(G.lx, 1.15 + Math.sin(t * 6) * 0.1, 1.75);
      player.shadow.position.y = 0.04 - player.root.position.y;
      player.update(dt, { mode: 'carried', speed: 5 });
    }
    if (t > 0.4) {
      // la cámara de updateCamera ya se acerca
    }
    updateCamera(dt);
    particles.update(dt, camera.quaternion);
    if (t >= 2.2) showOver();
  }
  function showOver() {
    G.state = 'over';
    const rec = G.score > G.best;
    if (rec) { G.best = G.score; store.set('sfl_best', String(G.best)); G.record = true; }
    $('overTitle').textContent = rec ? '¡RÉCORD, CAMPEÓN!' : '¡TE ATRAPÓ LUZU TV!';
    show('recordBanner', rec);
    $('overScore').textContent = G.score; $('overBest').textContent = G.best;
    $('overChar').textContent = INFO[G.char].short; $('overItems').textContent = G.items;
    $('overQuip').textContent = S.pick(QUIPS[G.char]);
    show('unlockMsg', G.unlockedNow);
    show('over', true);
    submitScore();
    if (rec) { A.record(); burstConfetti(160, true); } else A.lose();
  }
  function updateOver(dt) {
    G.capT += dt; const t = G.capT;
    G.lx = S.damp(G.lx, G.x, 4, dt);
    luz.root.position.set(G.lx, Math.abs(Math.sin(t * 7)) * 0.18, 1.0);
    luz.update(dt, { mode: 'hug', speed: 5 });
    player.root.position.set(G.lx, 1.15 + Math.sin(t * 6) * 0.1, 1.75);
    player.update(dt, { mode: G.record ? 'victory' : 'carried', speed: 5 });
    World.update(dt, G.dist, 10, false);
    updateCamera(dt);
    particles.update(dt, camera.quaternion);
  }

  // =====================================================================
  //  PAUSA
  // =====================================================================
  function pause() { if (G.state !== 'play') return; G.state = 'paused'; show('pause', true); A.stopMusic(); }
  function resume() { if (G.state !== 'paused') return; G.state = 'play'; show('pause', false); A.startMusic(); last = performance.now(); }
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  window.addEventListener('blur', () => { if (G.state === 'play') pause(); });

  // =====================================================================
  //  ENTRADA
  // =====================================================================
  let padOn = store.get('sfl_pad', (window.matchMedia && matchMedia('(pointer:coarse)').matches) ? '1' : '0') === '1';
  $('padBtn').addEventListener('click', () => { padOn = !padOn; store.set('sfl_pad', padOn ? '1' : '0'); $('pad').classList.toggle('on', padOn); $('padBtn').classList.toggle('off', !padOn); A.tap(); });
  $('pauseBtn').addEventListener('click', pause);
  $('resumeBtn').addEventListener('click', resume);
  $('pauseMenuBtn').addEventListener('click', () => { show('pause', false); A.startMusic(); cleanupPlay(); enterMenu(); });

  const ACT = { left: () => moveLane(-1), right: () => moveLane(1), jump: doJump, slide: doSlide };
  document.querySelectorAll('.pbtn').forEach(b => {
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); b.classList.add('down'); ACT[b.dataset.act](); });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => b.addEventListener(ev, () => b.classList.remove('down')));
  });
  $('abilityBtn').addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); useAbility(); });

  window.addEventListener('keydown', (e) => {
    if (e.target && e.target.tagName === 'INPUT') return;
    A.init();
    const k = e.key;
    if (G.state === 'play') {
      if (e.repeat) { e.preventDefault(); return; }
      if (k === 'ArrowLeft' || k === 'a' || k === 'A') { moveLane(-1); e.preventDefault(); }
      else if (k === 'ArrowRight' || k === 'd' || k === 'D') { moveLane(1); e.preventDefault(); }
      else if (k === 'ArrowUp' || k === 'w' || k === 'W' || k === ' ') { doJump(); e.preventDefault(); }
      else if (k === 'ArrowDown' || k === 's' || k === 'S') { doSlide(); e.preventDefault(); }
      else if (k === 'Shift' || k === 'e' || k === 'E' || k === 'Enter') { useAbility(); e.preventDefault(); }
      else if (k === 'p' || k === 'P' || k === 'Escape') pause();
    } else if (G.state === 'paused') {
      if (k === 'p' || k === 'P' || k === 'Escape' || k === ' ' || k === 'Enter') resume();
    } else if (G.state === 'menu') {
      if (modalOpen()) { if (k === 'Escape' || k === 'Enter') { show('how', false); show('rank', false); } return; }
      if (k === 'ArrowLeft') selectChar('male', true);
      else if (k === 'ArrowRight') selectChar('balza', true);
      else if (k === 'Enter' || k === ' ') { tryStart(); e.preventDefault(); }
    } else if (G.state === 'over') {
      if (k === 'Enter' || k === ' ') { cleanupPlay(); startGame(); e.preventDefault(); }
    }
  });

  // gestos táctiles / mouse
  let sw = null;
  const THR = () => Math.max(22, Math.min(40, window.innerWidth * 0.06));
  window.addEventListener('pointerdown', (e) => {
    A.init();
    if (G.state !== 'play') return;
    if (e.target.closest && e.target.closest('button')) return;
    sw = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now() };
  }, { passive: false });
  window.addEventListener('pointermove', (e) => {
    if (!sw || sw.done || sw.id !== e.pointerId || G.state !== 'play') return;
    const dx = e.clientX - sw.x, dy = e.clientY - sw.y, th = THR();
    if (Math.abs(dx) < th && Math.abs(dy) < th) return;
    if (Math.abs(dx) > Math.abs(dy)) moveLane(dx > 0 ? 1 : -1);
    else if (dy < 0) doJump(); else doSlide();
    sw.done = true; // un deslizamiento = una sola acción (un carril a la vez)
  }, { passive: false });
  const swEnd = (e) => { if (sw && sw.id === e.pointerId) sw = null; };
  window.addEventListener('pointerup', swEnd); window.addEventListener('pointercancel', swEnd);
  document.addEventListener('touchmove', (e) => { e.preventDefault(); }, { passive: false });
  document.addEventListener('contextmenu', (e) => e.preventDefault());

  // ---------- nombre y ranking mundial ----------
  const Net = S.Net;
  function modalOpen() { return ['how', 'rank', 'nameScreen'].some(id => !$(id).classList.contains('hidden')); }
  function updateNameUI() { $('playerName').textContent = Net.getName() || 'Anónimo'; }
  function openName() {
    $('nameErr').textContent = ''; $('nameInput').value = Net.getName();
    show('nameScreen', true);
    setTimeout(() => { try { $('nameInput').focus(); } catch (e) {} }, 120);
  }
  function tryStart() { if (modalOpen()) return; startGame(); }
  $('nameForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const n = Net.cleanName($('nameInput').value);
    if (n.length === 1) { $('nameErr').textContent = 'Escribí al menos 2 letras (o dejalo vacío).'; return; }
    Net.setName(n); Net.markAsked(); updateNameUI(); show('nameScreen', false); A.init(); A.tap();
    toast(n ? '¡Hola, ' + n + '!' : 'Jugás como Anónimo');
  });
  $('nameSkip').addEventListener('click', () => {
    Net.setName(''); Net.markAsked(); updateNameUI(); show('nameScreen', false); A.init(); A.tap();
  });
  $('nameChip').addEventListener('click', () => { A.init(); A.tap(); openName(); });
  function fmt(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
  let rankMode = 'best', rankData = null;
  function renderRank(d) {
    if (d) rankData = d; else d = rankData; if (!d) return;
    const total = rankMode === 'total';
    const rows = total ? (d.topTotal || []) : d.top;
    const ol = $('rankList'); ol.textContent = '';
    rows.forEach(e => {
      const li = document.createElement('li'); if (e.me) li.className = 'me';
      const a = document.createElement('b'); a.className = 'pos'; a.textContent = '#' + e.rank;
      const b = document.createElement('span'); b.className = 'nm'; b.textContent = e.name;
      const c = document.createElement('span'); c.className = 'pt'; c.textContent = fmt(total ? e.total : e.score);
      li.append(a, b, c); ol.appendChild(li);
    });
    $('tabBest').className = total ? '' : 'on'; $('tabTotal').className = total ? 'on' : '';
    $('rankMe').textContent = d.me
      ? (total ? 'Tu posición: #' + d.me.rankTotal + ' de ' + d.total + ' · ' + fmt(d.me.total) + ' pts en ' + d.me.games + ' partidas'
               : 'Tu posición: #' + d.me.rank + ' de ' + d.total + ' · ' + fmt(d.me.score) + ' pts')
      : (d.total ? 'Todavía no estás en el ranking. ¡Jugá una partida!' : '');
    $('rankStatus').textContent = d.total ? '' : 'Todavía no hay puntajes. ¡Sé el primero!';
  }
  function openRank() {
    show('rank', true); $('rankList').textContent = ''; $('rankMe').textContent = ''; $('rankStatus').textContent = 'Cargando…';
    Net.fetchBoard().then(d => renderRank(d)).catch(() => { $('rankStatus').textContent = 'No se pudo conectar al ranking mundial. Revisá tu conexión.'; });
  }
  $('tabBest').addEventListener('click', () => { A.tap(); rankMode = 'best'; renderRank(); });
  $('tabTotal').addEventListener('click', () => { A.tap(); rankMode = 'total'; renderRank(); });
  $('rankBtn').addEventListener('click', () => { A.init(); A.tap(); openRank(); });
  $('overRank').addEventListener('click', () => { A.tap(); openRank(); });
  $('rankClose').addEventListener('click', () => { A.tap(); show('rank', false); });
  function submitScore() {
    const b = $('overRank');
    if (G.score <= 0) { b.textContent = 'Ver ranking mundial'; return; }
    b.textContent = 'Enviando al ranking mundial…';
    Net.submit(G.score, G.time, G.char).then(d => {
      b.textContent = d.me ? 'Ranking mundial: puesto #' + d.me.rank + ' de ' + d.total + (d.improved ? ' · ¡mejoraste tu marca!' : '') + ' · total ' + fmt(d.me.total) + ' (ver)' : 'Ver ranking mundial';
    }).catch(() => { b.textContent = 'Ranking mundial no disponible (ver)'; });
  }

  // menú
  $('cardMale').addEventListener('click', () => { A.init(); A.startMusic(); selectChar('male', true); });
  $('cardBalza').addEventListener('click', () => { A.init(); A.startMusic(); selectChar('balza', true); });
  $('outfitBtn').addEventListener('click', () => {
    A.init(); A.tap();
    if (!G.unlocked) { toast('Superá los 1000 puntos en una partida para desbloquearlo'); return; }
    G.outfit[G.char] = G.outfit[G.char] === 'b' ? 'a' : 'b';
    store.set('sfl_outfit_' + G.char, G.outfit[G.char]);
    applyOutfits(); G.presentT = 1.8;
  });
  $('playBtn').addEventListener('click', () => { A.init(); A.tap(); tryStart(); });
  $('howBtn').addEventListener('click', () => { A.init(); A.tap(); show('how', true); });
  $('howClose').addEventListener('click', () => { A.tap(); show('how', false); });
  $('againBtn').addEventListener('click', () => { cleanupPlay(); startGame(); });
  $('overMenuBtn').addEventListener('click', () => { cleanupPlay(); enterMenu(); });

  function cleanupPlay() {
    G.hugged = false; G.headY = 0; G.record = false; G.unlockedNow = false;
    if (player) { player.root.rotation.y = 0; player.spin = 0; }
    $('abilityBtn').className = ''; abState = '';
    World.setVision(false);
    $('vignette').classList.remove('on'); $('tint').className = '';
  }

  // =====================================================================
  //  BUCLE
  // =====================================================================
  let last = performance.now(), fpsAcc = 0, fpsN = 0, adapt = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    let dt = (now - last) / 1000; last = now;
    if (!(dt > 0)) dt = 0.016; if (dt > 0.05) dt = 0.05;
    // resolución adaptativa
    fpsAcc += dt; fpsN++;
    if (fpsAcc > 2.5) {
      const fps = fpsN / fpsAcc; fpsAcc = 0; fpsN = 0;
      if (fps < 40 && pr > 1 && adapt < 3) { pr = Math.max(1, pr - 0.4); adapt++; resize(); }
    }
    switch (G.state) {
      case 'menu': updateMenu(dt); break;
      case 'play': updatePlay(dt); break;
      case 'caught': updateCaught(dt); break;
      case 'over': updateOver(dt); break;
      default: break;
    }
    renderer.render(scene, camera);
  }

  // iniciar
  $('menuBest').textContent = G.best;
  enterMenu();
  requestAnimationFrame(frame);

  // acceso para pruebas
  S.game = { G, rigs, World, camera, startGame, enterMenu, moveLane, doJump, doSlide, useAbility, startCaught, tick: (dt) => { if (G.state === 'play') updatePlay(dt); else if (G.state === 'caught') updateCaught(dt); else if (G.state === 'over') updateOver(dt); } };
})(window.SFL);
