import { app } from './app.js';
import { env } from './config/env.js';
import { pool } from './config/database.js';
import { runMigrations } from './db/migrate.js';

async function startServer() {
  try {
    if (process.env.RUN_MIGRATIONS_ON_START !== 'false') {
      await runMigrations({ withSeeds: true });
      console.log(`🎸 Database schema migrations & reference seeds verified [${env.DB_NAME}]`);
    }

    await pool.query('SELECT 1 + 1 AS result');
    console.log(`🎸 MySQL database connected successfully [${env.DB_NAME}]`);

    app.listen(env.PORT || 5000, '0.0.0.0', () => {
      console.log(`🎸 Jammit Server running on port ${env.PORT} in [${env.NODE_ENV}] mode`);
    });
  } catch (error) {
    console.error('Failed to start server:', error.message);
    process.exit(1);
  }
}

startServer();
