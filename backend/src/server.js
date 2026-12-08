import { app } from './app.js';
import { env } from './config/env.js';
import { pool } from './config/database.js';
import { runMigrations } from './db/migrate.js';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function connectAndPrepareDatabase() {
  const isOnRailway = Boolean(process.env.RAILWAY_ENVIRONMENT || process.env.RAILWAY_PROJECT_ID);
  const hasExplicitDbConfig = Boolean(
    process.env.DB_HOST ||
      process.env.MYSQLHOST ||
      process.env.MYSQL_URL ||
      process.env.DATABASE_URL ||
      process.env.MYSQL_PUBLIC_URL
  );

  if (isOnRailway && !hasExplicitDbConfig) {
    throw new Error(
      'MySQL environment variables are not configured on this Railway service. Add a MySQL service in Railway and link MYSQL_URL or MYSQLHOST/MYSQLPORT/MYSQLUSER/MYSQLPASSWORD/MYSQLDATABASE in Variables.'
    );
  }

  console.log(`🎸 Connecting to MySQL at ${env.DB_HOST}:${env.DB_PORT} [db=${env.DB_NAME}]...`);

  const maxAttempts = isOnRailway ? 6 : 1;
  let lastError = null;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      if (process.env.RUN_MIGRATIONS_ON_START !== 'false') {
        await runMigrations({ withSeeds: true });
        console.log(`🎸 Database schema migrations & reference seeds verified [${env.DB_NAME}]`);
      }

      await pool.query('SELECT 1 + 1 AS result');
      console.log(`🎸 MySQL database connected successfully [${env.DB_NAME}]`);
      return;
    } catch (error) {
      lastError = error;
      if (attempt < maxAttempts) {
        const waitMs = attempt * 2000;
        console.warn(`MySQL connection attempt ${attempt}/${maxAttempts} failed (${error.message}). Retrying in ${waitMs / 1000}s...`);
        await sleep(waitMs);
      }
    }
  }

  throw lastError;
}

async function startServer() {
  try {
    await connectAndPrepareDatabase();

    app.listen(env.PORT || 5000, '0.0.0.0', () => {
      console.log(`🎸 Jammit Server running on port ${env.PORT} in [${env.NODE_ENV}] mode`);
    });
  } catch (error) {
    console.error('Failed to start server:', error.message);
    process.exit(1);
  }
}

startServer();
