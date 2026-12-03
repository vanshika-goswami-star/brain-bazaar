// Run once to fill an empty Neon database: DATABASE_URL=... node seed.js
// (The server also does this automatically on first start when the cards table is empty.)
require('./db').init().then(() => { console.log('Database ready.'); process.exit(0); }).catch((e) => { console.error(e); process.exit(1); });
