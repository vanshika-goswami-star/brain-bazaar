const http = require('http');
const fs = require('fs');
const path = require('path');
const db = require('./db');

const PORT = process.env.PORT || 3000;
const TEACHER_PIN = process.env.TEACHER_PIN || '';
const SUBJECTS = ['maths', 'english', 'science', 'life'];
const pages = { '/': 'index.html', '/teacher': 'teacher.html' };

function send(res, code, body, type = 'application/json') {
  res.writeHead(code, { 'Content-Type': type + '; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(typeof body === 'string' ? body : JSON.stringify(body));
}
function readBody(req) {
  return new Promise((resolve, reject) => {
    let d = '';
    req.on('data', (c) => { d += c; if (d.length > 50000) { reject(new Error('too big')); req.destroy(); } });
    req.on('end', () => { try { resolve(d ? JSON.parse(d) : {}); } catch (e) { reject(e); } });
  });
}
const teacherOk = (req) => TEACHER_PIN && req.headers['x-teacher-pin'] === TEACHER_PIN;

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  try {
    if (pages[url.pathname] && req.method === 'GET') return send(res, 200, fs.readFileSync(path.join(__dirname, pages[url.pathname]), 'utf8'), 'text/html');
    if (url.pathname === '/api/health') return send(res, 200, { ok: true, db: db.mode() });
    if (url.pathname === '/api/deck' && req.method === 'GET') return send(res, 200, await db.getDeck());
    if (url.pathname === '/api/games' && req.method === 'GET') return send(res, 200, await db.recentGames());
    if (url.pathname === '/api/games' && req.method === 'POST') {
      const g = await readBody(req);
      const players = (Array.isArray(g.players) ? g.players : []).slice(0, 6).map((p) => ({
        name: String(p.name || '').slice(0, 30), coins: Number(p.coins) || 0, tokens: Number(p.tokens) || 0 }));
      if (!players.length) return send(res, 400, { error: 'no players' });
      await db.saveGame({ winner: String(g.winner || '').slice(0, 30), players, turns: Number(g.turns) || 0 });
      return send(res, 201, { ok: true });
    }
    if (url.pathname === '/api/cards' && req.method === 'POST') {
      if (!teacherOk(req)) return send(res, 401, { error: 'Wrong or missing teacher PIN.' });
      const b = await readBody(req);
      const stars = Math.min(3, Math.max(1, parseInt(b.stars, 10) || 1));
      if (!SUBJECTS.includes(b.subject) || !String(b.question || '').trim() || !String(b.answer || '').trim())
        return send(res, 400, { error: 'Need subject, question and answer.' });
      const row = await db.addCard({ subject: b.subject, question: String(b.question).slice(0, 500), answer: String(b.answer).slice(0, 500), stars, boss: !!b.boss });
      return send(res, 201, row);
    }
    const m = url.pathname.match(/^\/api\/cards\/(\d+)$/);
    if (m && req.method === 'DELETE') {
      if (!teacherOk(req)) return send(res, 401, { error: 'Wrong or missing teacher PIN.' });
      await db.deleteCard(parseInt(m[1], 10));
      return send(res, 200, { ok: true });
    }
    send(res, 404, { error: 'Not found' });
  } catch (e) {
    console.error(e);
    send(res, 500, { error: 'Server error' });
  }
});

db.init().then(() => server.listen(PORT, () => console.log('Brain Bazaar on port ' + PORT + ' (db: ' + db.mode() + ')')))
  .catch((e) => { console.error('Database start failed', e.message); process.exit(1); });
