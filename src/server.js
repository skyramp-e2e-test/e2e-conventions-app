'use strict';

const { loadConfig } = require('./config');
const { createPool, waitForDatabase, migrate } = require('./db');
const { createApp } = require('./app');

async function main() {
  const config = loadConfig();
  const pool = createPool(config.databaseUrl);
  await waitForDatabase(pool);
  await migrate(pool);

  const app = createApp({ pool });
  app.listen(config.port, () => {
    console.log(`Server listening on http://localhost:${config.port}`);
  });
}

main().catch((err) => {
  console.error('Fatal startup error:', err.message);
  process.exit(1);
});
