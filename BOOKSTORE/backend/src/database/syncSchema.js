import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import { env } from '../config/env.js';
import { logger } from '../utils/logger.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SCHEMA_PATH = path.join(__dirname, 'schema.sql');

let lastSyncedHash = null;
let isSyncing = false;

export async function syncSchema({ force = false } = {}) {
  if (!env.DATABASE_URL) {
    logger.warn('DATABASE_URL not set; skipping automatic schema.sql sync.');
    return false;
  }
  if (isSyncing) return false;

  const sql = fs.readFileSync(SCHEMA_PATH, 'utf8');
  const hash = crypto.createHash('sha256').update(sql).digest('hex');

  if (!force && hash === lastSyncedHash) {
    return false;
  }

  isSyncing = true;
  const client = new pg.Client({
    connectionString: env.DATABASE_URL,
    ssl: { rejectUnauthorized: false },
  });

  try {
    await client.connect();
    await client.query(sql);
    lastSyncedHash = hash;
    logger.info('Database schema synced from src/database/schema.sql');
    return true;
  } catch (err) {
    if (err.code === 'ENETUNREACH') {
      logger.warn(
        'Direct DB schema sync skipped (IPv6 unreachable from host). Use Supabase Session Pooler URL in DATABASE_URL to enable IPv4 sync.'
      );
    } else {
      logger.error(`Database schema sync failed: ${err.message}`);
    }
    return false;
  } finally {
    isSyncing = false;
    await client.end().catch(() => {});
  }
}

export function watchSchema() {
  if (!env.DATABASE_URL || env.NODE_ENV !== 'development') return null;

  let timer = null;
  const watcher = fs.watch(SCHEMA_PATH, () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      logger.info('Detected change in schema.sql — syncing to Supabase...');
      syncSchema();
    }, 400);
  });

  logger.info('Watching src/database/schema.sql for automatic DB updates');
  return watcher;
}

// Allow running directly via `npm run db:sync`
if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  syncSchema({ force: true }).then((ok) => {
    process.exit(ok ? 0 : 1);
  });
}
