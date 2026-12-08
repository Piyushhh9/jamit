import { app } from './app.js';
import { env } from './config/env.js';
import { pool } from './config/database.js';

async function startServer() {
  try {
    // Verify database connection
    await pool.query('SELECT 1 + 1 AS result');
    console.log(`🎸 MySQL database connected successfully [${env.DB_NAME}]`);

    app.listen(env.PORT || 5000, "0.0.0.0", () => {
      console.log(`🎸 Jammit Backend running on port ${env.PORT} in [${env.NODE_ENV}] mode`);
      console.log(`🎸 API Base URL: http://localhost:${env.PORT}/api`);
    });
  } catch (error) {
    console.error('Failed to start server:', error.message);
    process.exit(1);
  }
}

startServer();
