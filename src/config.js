'use strict';

function loadConfig(env = process.env) {
  return {
    port: Number(env.PORT) || 3000,
    databaseUrl: env.DATABASE_URL || 'postgres://app:app@localhost:5432/app',
  };
}

module.exports = { loadConfig };
