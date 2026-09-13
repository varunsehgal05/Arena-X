// utils/db.js — PostgreSQL stub
// No real PostgreSQL database is used. This module exists to prevent
// import errors in legacy code that still references it.

module.exports = {
  query: () => Promise.resolve({ rows: [] }),
  pool: null
};
