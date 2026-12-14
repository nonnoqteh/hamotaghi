import { resolve } from 'node:path';
import { createApp } from './app.mjs';

const port = Number(process.env.PORT || 3001);
const dbPath = process.env.DATABASE_PATH || './data/hamotaghi.sqlite';
const jwtSecret = process.env.JWT_SECRET || 'dev-only-hamotaghi-secret';
const nodeEnv = process.env.NODE_ENV || 'development';
const staticDir = nodeEnv === 'production' ? resolve('dist') : null;

const { app } = createApp({ dbPath, jwtSecret, nodeEnv, staticDir });

app.listen(port, () => {
  console.log(`Hamotaghi API (${nodeEnv}) listening on http://localhost:${port}`);
});
