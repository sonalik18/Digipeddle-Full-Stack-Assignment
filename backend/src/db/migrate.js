require('dotenv').config();
const fs = require('fs');
const path = require('path');
const pool = require('./pool');
(async () => {
  const sql = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
  const statements = sql.split(';').map(s => s.trim()).filter(Boolean);
  const conn = await pool.getConnection();
  try {
    for (const statement of statements) await conn.query(statement);
    console.log('Database migration completed.');
  } finally { conn.release(); await pool.end(); }
})().catch(err => { console.error(err); process.exit(1); });
