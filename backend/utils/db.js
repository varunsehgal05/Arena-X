const { Pool } = require('pg');

let pool;

if (process.env.DATABASE_URL) {
  pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    // Add SSL support for production Neon databases if needed
    ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
  });

  pool.on('error', (err) => {
    console.error('Unexpected error on idle pg client', err);
  });
} else {
  console.warn('DATABASE_URL is not set. PostgreSQL queries will not work.');
}

module.exports = {
  query: (text, params) => {
    if (!pool) {
      console.warn('PostgreSQL pool is not initialized.');
      return Promise.resolve({ rows: [] });
    }
    return pool.query(text, params);
  },
  pool
};
