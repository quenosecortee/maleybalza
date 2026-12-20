// Lógica del ranking mundial (pura, sin dependencias): se usa desde la función de Netlify y en las pruebas.
export const MAX_ENTRIES = 2000;
export const TOP_N = 10;

export function cleanName(name) {
  return String(name == null ? '' : name)
    .replace(/[\u0000-\u001f\u007f<>&"'`\\]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 16);
}

export function validate(body) {
  if (!body || typeof body !== 'object') return { ok: false, error: 'cuerpo inválido' };
  const id = String(body.id || '');
  if (!/^[A-Za-z0-9_-]{12,64}$/.test(id)) return { ok: false, error: 'id inválido' };
  // El nombre es opcional: sin nombre se muestra como "Anónimo".
  let name = cleanName(body.name);
  if (name.length < 2) name = 'Anónimo';
  const score = Math.floor(Number(body.score));
  const secs = Number(body.secs);
  if (!Number.isFinite(score) || score < 0 || score > 5000000) return { ok: false, error: 'puntaje inválido' };
  if (!Number.isFinite(secs) || secs < 0) return { ok: false, error: 'tiempo inválido' };
  // Control básico: el puntaje no puede ser mayor a lo que se puede juntar en ese tiempo.
  if (score > secs * 160 + 300) return { ok: false, error: 'puntaje imposible para ese tiempo' };
  const char = body.char === 'balza' ? 'balza' : 'male';
  return { ok: true, entry: { id, name, score, char } };
}

export function applyScore(board, entry, now = Date.now()) {
  const list = Array.isArray(board) ? board.slice() : [];
  const i = list.findIndex((e) => e.id === entry.id);
  let improved = false;
  if (i >= 0) {
    const old = list[i];
    list[i] = { ...old, name: entry.name, total: (Number(old.total) || Number(old.score) || 0) + entry.score, games: (Number(old.games) || 1) + 1 };
    if (entry.score > old.score) { list[i].score = entry.score; list[i].char = entry.char; list[i].t = now; improved = true; }
  } else {
    list.push({ id: entry.id, name: entry.name, score: entry.score, total: entry.score, games: 1, char: entry.char, t: now });
    improved = true;
  }
  let out = list;
  if (out.length > MAX_ENTRIES) out = out.slice().sort((a, b) => (b.total || b.score) - (a.total || a.score)).slice(0, MAX_ENTRIES);
  out.sort((a, b) => b.score - a.score || a.t - b.t);
  return { board: out, improved };
}

export function view(board, id) {
  const list = Array.isArray(board) ? board : [];
  const tot = (e) => Number(e.total) || Number(e.score) || 0;
  const byTotal = list.slice().sort((a, b) => tot(b) - tot(a) || a.t - b.t);
  const top = list.slice(0, TOP_N).map((e, i) => ({ rank: i + 1, name: e.name, score: e.score, total: tot(e), char: e.char, me: !!id && e.id === id }));
  const topTotal = byTotal.slice(0, TOP_N).map((e, i) => ({ rank: i + 1, name: e.name, score: e.score, total: tot(e), games: e.games || 1, char: e.char, me: !!id && e.id === id }));
  const idx = id ? list.findIndex((e) => e.id === id) : -1;
  const idxT = id ? byTotal.findIndex((e) => e.id === id) : -1;
  const me = idx >= 0 ? { rank: idx + 1, rankTotal: idxT + 1, name: list[idx].name, score: list[idx].score, total: tot(list[idx]), games: list[idx].games || 1, char: list[idx].char } : null;
  return { top, topTotal, me, total: list.length };
}

const HEAD = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' };
const reply = (obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: HEAD });

// store: objeto con get(key,{type}) y setJSON(key,valor) (Netlify Blobs o uno en memoria para pruebas)
export async function handle(req, store) {
  const url = new URL(req.url);
  if (req.method === 'GET') {
    const board = (await store.get('board', { type: 'json' })) || [];
    return reply(view(board, url.searchParams.get('id') || ''));
  }
  if (req.method === 'POST') {
    let body;
    try { body = await req.json(); } catch (e) { return reply({ error: 'JSON inválido' }, 400); }
    const v = validate(body);
    if (!v.ok) return reply({ error: v.error }, 400);
    let board = (await store.get('board', { type: 'json' })) || [];
    const r = applyScore(board, v.entry);
    await store.setJSON('board', r.board);
    return reply({ ...view(r.board, v.entry.id), improved: r.improved });
  }
  return reply({ error: 'método no permitido' }, 405);
}
