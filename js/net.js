/* Ranking mundial: nombre del jugador y comunicación con /api/scores (función de Netlify). */
(function (S) {
  'use strict';
  const ls = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  };
  let memId = null;
  function playerId() {
    let v = ls.get('sfl_pid');
    if (v && /^[A-Za-z0-9_-]{12,64}$/.test(v)) return v;
    if (memId) return memId;
    let r = '';
    try { const a = new Uint8Array(18); crypto.getRandomValues(a); r = Array.from(a, (b) => b.toString(36).padStart(2, '0')).join(''); }
    catch (e) { for (let i = 0; i < 24; i++) r += Math.floor(Math.random() * 36).toString(36); }
    v = ('p' + r).slice(0, 30);
    memId = v; ls.set('sfl_pid', v);
    return v;
  }
  function cleanName(n) {
    return String(n == null ? '' : n).replace(/[\u0000-\u001f\u007f<>&"'`\\]/g, '').replace(/\s+/g, ' ').trim().slice(0, 16);
  }
  async function request(path, opts) {
    const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const to = setTimeout(() => { if (ctl) ctl.abort(); }, 7000);
    try {
      const res = await fetch(path, Object.assign({ cache: 'no-store', signal: ctl ? ctl.signal : undefined }, opts || {}));
      if (!res.ok) throw new Error('http ' + res.status);
      const ct = res.headers.get('content-type') || '';
      if (ct.indexOf('json') < 0) throw new Error('respuesta no válida');
      return await res.json();
    } finally { clearTimeout(to); }
  }
  S.Net = {
    cleanName,
    getName() { return cleanName(ls.get('sfl_name') || ''); },
    setName(n) { ls.set('sfl_name', cleanName(n)); },
    asked() { return ls.get('sfl_asked') === '1'; },
    markAsked() { ls.set('sfl_asked', '1'); },
    fetchBoard() { return request('/api/scores?id=' + encodeURIComponent(playerId())); },
    submit(score, secs, char) {
      return request('/api/scores', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ id: playerId(), name: S.Net.getName(), score: Math.floor(score), secs: Math.round(secs * 10) / 10, char })
      });
    }
  };
})(window.SFL);
