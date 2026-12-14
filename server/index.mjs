import { createApp } from './app.mjs';

const port = Number(process.env.PORT || 3001);
const dbPath = process.env.DATABASE_PATH || './data/hamotaghi.sqlite';
const jwtSecret = process.env.JWT_SECRET || 'dev-only-hamotaghi-secret';

const { app } = createApp({ dbPath, jwtSecret });

app.listen(port, () => {
  console.log(`Hamotaghi API listening on http://localhost:${port}`);
});
