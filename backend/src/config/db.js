const mysql = require("mysql2/promise");
const config = require("../config/env");

const pool = mysql.createPool({
  host: config.DB.host,
  port: config.DB.port,
  user: config.DB.user,
  password: config.DB.password,
  database: config.DB.database,
  timezone: config.DB.timezone,
  ssl: config.DB.ssl,
  connectionLimit: 10,
  queueLimit: 0,
  charset: "utf8mb4",
});

const query = async (sql, params = []) => {
  const result = await pool.query(sql, params);
  return result;
};

const transaction = async (callback) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const result = await callback(conn);
    await conn.commit();
    return result;
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
};

module.exports = { pool, query, transaction };
