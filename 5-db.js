// Data layer. Uses Neon Postgres when DATABASE_URL is set, otherwise an in-memory copy of seed.json (for local tries).
const seed = require('./seed.json');
let pool = null;
if (process.env.DATABASE_URL) {
  const { Pool } = require('pg');
  pool = new Pool({ connectionString: process.env.DATABASE_URL, ssl: { rejectUnauthorized: false }, max: 5 });
}
const mem = {
  cards: seed.cards.map((c, i) => ({ id: i + 1, ...c })),
  kismat: seed.kismat.map((k, i) => ({ id: i + 1, ...k })),
  mela: seed.mela.map((t, i) => ({ id: i + 1, text: t })),
  games: [],
};
const mode = () => (pool ? 'neon' : 'memory');

async function getDeck() {
  if (!pool) return { cards: mem.cards, kismat: mem.kismat, mela: mem.mela };
  const [c, k, m] = await Promise.all([
    pool.query('SELECT id, subject, question, answer, stars, boss FROM cards ORDER BY id'),
    pool.query('SELECT id, text, effect FROM kismat ORDER BY id'),
    pool.query('SELECT id, text FROM mela ORDER BY id'),
  ]);
  return { cards: c.rows, kismat: k.rows, mela: m.rows.map((r) => ({ id: r.id, text: r.text })) };
}
async function addCard(c) {
  if (!pool) { const row = { id: mem.cards.length + 1, ...c }; mem.cards.push(row); return row; }
  const r = await pool.query(
    'INSERT INTO cards (subject, question, answer, stars, boss) VALUES ($1,$2,$3,$4,$5) RETURNING id, subject, question, answer, stars, boss',
    [c.subject, c.question, c.answer, c.stars, c.boss]);
  return r.rows[0];
}
async function deleteCard(id) {
  if (!pool) { mem.cards = mem.cards.filter((c) => c.id !== id); return; }
  await pool.query('DELETE FROM cards WHERE id = $1', [id]);
}
async function saveGame(g) {
  if (!pool) { mem.games.unshift({ id: mem.games.length + 1, ...g, finished_at: new Date().toISOString() }); return; }
  await pool.query('INSERT INTO games (winner, players, turns) VALUES ($1,$2,$3)', [g.winner, JSON.stringify(g.players), g.turns]);
}
async function recentGames() {
  if (!pool) return mem.games.slice(0, 20);
  const r = await pool.query('SELECT id, winner, players, turns, finished_at FROM games ORDER BY id DESC LIMIT 20');
  return r.rows;
}
async function init() {
  if (!pool) return;
  await pool.query(require('fs').readFileSync(__dirname + '/schema.sql', 'utf8'));
  const n = (await pool.query('SELECT count(*)::int AS n FROM cards')).rows[0].n;
  if (n === 0) await seedDb();
}
async function seedDb() {
  for (const c of seed.cards) await pool.query('INSERT INTO cards (subject, question, answer, stars, boss) VALUES ($1,$2,$3,$4,$5)', [c.subject, c.question, c.answer, c.stars, c.boss]);
  for (const k of seed.kismat) await pool.query('INSERT INTO kismat (text, effect) VALUES ($1,$2)', [k.text, k.effect]);
  for (const t of seed.mela) await pool.query('INSERT INTO mela (text) VALUES ($1)', [t]);
}
module.exports = { mode, getDeck, addCard, deleteCard, saveGame, recentGames, init, seedDb };
