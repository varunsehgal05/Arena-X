const { Pool } = require('pg');

let pool;

if (process.env.DATABASE_URL && process.env.NODE_ENV !== 'test') {
  pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    // Add SSL support for production Neon databases if needed
    ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
  });

  pool.on('error', (err) => {
    console.error('Unexpected error on idle pg client', err);
  });
} else {
  if (process.env.NODE_ENV !== 'test') {
    console.warn('DATABASE_URL is not set. PostgreSQL queries will not work.');
  }
}

module.exports = {
  query: (text, params) => {
    if (!pool) {
      return Promise.resolve({ rows: [] });
    }
    return pool.query(text, params);
  },
  pool
};
