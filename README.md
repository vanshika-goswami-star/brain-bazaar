# Brain Bazaar

A board game where knowledge is money. Designed for Class 8 students: travel a bazaar, earn Brain Coins by solving maths, English, science and life-skills challenges, then pay the four Gurus for Mastery Tokens. First player with all four tokens becomes the Bazaar Badshah.

This repo is the web app version, played on one shared screen (phone, tablet or laptop) with 2 to 6 players.

## What it does

- 24-space board, dice, Kismat luck cards, Grand Mela showdowns and Power Cut
- Challenge cards by subject with a 60 second timer and answer reveal
- Guru boss challenges (90 seconds) that give Mastery Tokens
- Finished games are saved to the database
- `/teacher` page: add and delete cards, see recent games (protected by a teacher PIN)

## Run it

```
npm install
npm start
```

Without a database it runs in practice mode with the starter cards held in memory.

## Neon database

1. Create a free Neon project and copy its connection string.
2. Set environment variables: `DATABASE_URL` (the Neon string) and `TEACHER_PIN` (any PIN you choose).
3. Start the app. It creates the tables from `schema.sql` and loads the starter cards from `seed.json` on first start.

Tables: `cards`, `kismat`, `mela`, `games`.

## Files

- `index.html` the game
- `teacher.html` the card editor
- `server.js` small Node server and API
- `db.js` database layer (Neon Postgres, or memory if no `DATABASE_URL`)
- `schema.sql`, `seed.json`, `seed.js` database setup
