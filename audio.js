/* Audio 100% sintetizado con WebAudio: música original + efectos. Sin archivos externos ni canciones protegidas. */
(function (S) {
  'use strict';
  let ctx = null, master = null, musicG = null, sfxG = null;
  let on = true;
  try { on = localStorage.getItem('sfl_snd') !== '0'; } catch (e) {}
  let timer = null, nextT = 0, step = 0, tempo = 120, mood = 0, musicOn = false, noiseBuf = null;

  const mtof = (n) => 440 * Math.pow(2, (n - 69) / 12);

  function ensure() {
    if (!ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return false;
        ctx = new AC();
        master = ctx.createGain(); master.gain.value = on ? 1 : 0; master.connect(ctx.destination);
        musicG = ctx.createGain(); musicG.gain.value = 0.2; musicG.connect(master);
        sfxG = ctx.createGain(); sfxG.gain.value = 0.7; sfxG.connect(master);
        const len = ctx.sampleRate * 0.5;
        noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
        const d = noiseBuf.getChannelData(0);
        for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      } catch (e) { ctx = null; return false; }
    }
    if (ctx.state === 'suspended') ctx.resume();
    return true;
  }

  function tone(f, t0, d, type, vol, glide, dest) {
    if (!ctx) return;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(f, t0);
    if (glide) o.frequency.exponentialRampToValueAtTime(Math.max(20, glide), t0 + d);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
    o.connect(g); g.connect(dest || sfxG);
    o.start(t0); o.stop(t0 + d + 0.05);
  }
  function noise(t0, d, vol, fc, dest, hp) {
    if (!ctx) return;
    const s = ctx.createBufferSource(); s.buffer = noiseBuf;
    const f = ctx.createBiquadFilter(); f.type = hp ? 'highpass' : 'lowpass'; f.frequency.value = fc || 2000;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
    s.connect(f); f.connect(g); g.connect(dest || sfxG);
    s.start(t0); s.stop(t0 + d + 0.05);
  }

  // ---------- Música ----------
  // Progresión alegre I - V - vi - IV (Do mayor), con variación de "mood" por escenario.
  const CHORDS = [[48, 52, 55], [43, 47, 50], [45, 48, 52], [41, 45, 48]];
  const SCALE = [60, 62, 64, 67, 69, 72, 74, 76];
  const melody = [];
  for (let b = 0; b < 4; b++) {
    const m = [];
    for (let i = 0; i < 16; i++) m.push(i % 2 === 0 && Math.random() < 0.55 ? SCALE[Math.floor(Math.random() * SCALE.length)] : null);
    m[0] = SCALE[b * 2 % SCALE.length];
    melody.push(m);
  }
  const BASSP = [1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 0];
  const ARP = [0, 2, 1, 2, 0, 2, 1, 2, 0, 2, 1, 2, 1, 2, 0, 2];

  function playStep(s, t) {
    const bar = Math.floor(s / 16) % 4, st = s % 16;
    const ch = CHORDS[bar];
    const sd = 60 / tempo / 4;
    // Bajo
    if (BASSP[st]) tone(mtof(ch[0] - 12 + (st === 11 ? 12 : 0)), t, sd * 1.8, 'triangle', 0.5, null, musicG);
    // Arpegio
    if (st % 2 === 0) tone(mtof(ch[ARP[st]] + 12), t, sd * 1.4, 'square', 0.07 + mood * 0.02, null, musicG);
    // Melodía
    const mn = melody[bar][st];
    if (mn) tone(mtof(mn + (mood >= 2 ? 0 : 0)), t, sd * 2.2, 'sawtooth', 0.075, null, musicG);
    // Percusión
    if (st % 4 === 0) { tone(150, t, 0.13, 'sine', 0.9, 45, musicG); }
    if (st === 4 || st === 12) noise(t, 0.12, 0.28, 1800, musicG, true);
    if (st % 2 === 0) noise(t, 0.04, 0.12, 7000, musicG, true);
    if (mood >= 2 && (st === 10 || st === 15)) tone(150, t, 0.1, 'sine', 0.6, 45, musicG);
  }
  function sched() {
    if (!ctx) return;
    while (nextT < ctx.currentTime + 0.25) {
      playStep(step, nextT);
      nextT += 60 / tempo / 4;
      step++;
    }
  }

  S.Audio = {
    isOn: () => on,
    init: ensure,
    toggle() {
      on = !on;
      try { localStorage.setItem('sfl_snd', on ? '1' : '0'); } catch (e) {}
      ensure();
      if (master) master.gain.value = on ? 1 : 0;
      if (!on && window.speechSynthesis) { try { speechSynthesis.cancel(); } catch (e) {} }
      return on;
    },
    startMusic() {
      if (!ensure() || musicOn) return;
      musicOn = true; nextT = ctx.currentTime + 0.1; step = 0;
      timer = setInterval(sched, 60);
    },
    stopMusic() { musicOn = false; if (timer) { clearInterval(timer); timer = null; } },
    setMood(m, tp) { mood = m; tempo = tp || 120; },
    setTempo(tp) { tempo = tp; },
    say(text, pitch, rate) {
      if (!on || !('speechSynthesis' in window)) return;
      try {
        speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(text);
        u.lang = 'es-AR'; u.pitch = pitch || 1.2; u.rate = rate || 1.05; u.volume = 1;
        speechSynthesis.speak(u);
      } catch (e) {}
    },
    // ---- efectos ----
    tap() { if (!ensure()) return; const t = ctx.currentTime; tone(660, t, 0.08, 'triangle', 0.3); tone(880, t + 0.05, 0.09, 'triangle', 0.25); },
    coin(combo) {
      if (!ensure()) return; const t = ctx.currentTime;
      const base = 880 * Math.pow(1.0595, Math.min(combo || 0, 12));
      tone(base, t, 0.09, 'square', 0.18); tone(base * 1.5, t + 0.06, 0.16, 'square', 0.16);
    },
    special() { if (!ensure()) return; const t = ctx.currentTime; [784, 988, 1175, 1568].forEach((f, i) => tone(f, t + i * 0.06, 0.18, 'triangle', 0.3)); },
    jump() { if (!ensure()) return; const t = ctx.currentTime; tone(300, t, 0.22, 'square', 0.18, 760); },
    land() { if (!ensure()) return; const t = ctx.currentTime; noise(t, 0.08, 0.2, 500); },
    slide() { if (!ensure()) return; const t = ctx.currentTime; noise(t, 0.28, 0.25, 1400, null, true); },
    lane() { if (!ensure()) return; const t = ctx.currentTime; noise(t, 0.07, 0.12, 2500, null, true); },
    hit() {
      if (!ensure()) return; const t = ctx.currentTime;
      noise(t, 0.3, 0.6, 900); tone(160, t, 0.3, 'sawtooth', 0.4, 50);
    },
    smash() { if (!ensure()) return; const t = ctx.currentTime; noise(t, 0.18, 0.35, 1800); tone(500, t, 0.12, 'square', 0.2, 200); },
    ability(kind) {
      if (!ensure()) return; const t = ctx.currentTime;
      if (kind === 'eagle') { [440, 660, 880, 1320, 1760].forEach((f, i) => tone(f, t + i * 0.05, 0.3, 'sine', 0.3)); }
      else { [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, t + i * 0.06, 0.25, 'sawtooth', 0.22)); noise(t, 0.4, 0.2, 3000, null, true); }
    },
    abilityEnd() { if (!ensure()) return; const t = ctx.currentTime; tone(600, t, 0.25, 'triangle', 0.25, 250); },
    ready() { if (!ensure()) return; const t = ctx.currentTime; tone(988, t, 0.1, 'triangle', 0.3); tone(1319, t + 0.08, 0.2, 'triangle', 0.3); },
    win() { if (!ensure()) return; const t = ctx.currentTime; [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(f, t + i * 0.09, 0.2, 'square', 0.2)); },
    record() {
      if (!ensure()) return; const t = ctx.currentTime;
      [523, 659, 784, 1047, 1319, 1047, 1319, 1568].forEach((f, i) => tone(f, t + i * 0.11, 0.28, 'triangle', 0.32));
      noise(t + 0.5, 0.6, 0.2, 5000, null, true);
    },
    lose() { if (!ensure()) return; const t = ctx.currentTime; [392, 349, 330, 262].forEach((f, i) => tone(f, t + i * 0.18, 0.35, 'sawtooth', 0.22, f * 0.95)); },
    grab() { if (!ensure()) return; const t = ctx.currentTime; tone(200, t, 0.3, 'sawtooth', 0.3, 700); noise(t, 0.2, 0.25, 800); },
    boing() { if (!ensure()) return; const t = ctx.currentTime; tone(200, t, 0.4, 'sine', 0.4, 600); tone(600, t + 0.2, 0.3, 'sine', 0.3, 200); },
    near() { if (!ensure()) return; const t = ctx.currentTime; tone(110, t, 0.18, 'square', 0.25); tone(110, t + 0.22, 0.18, 'square', 0.25); }
  };
})(window.SFL);
