const { query, transaction } = require("../config/db");

const BaseModel = {
  findAll: (table, where = {}, params = []) => {
    let sql = `SELECT * FROM ${table}`;
    const values = [...params];
    if (Object.keys(where).length > 0) {
      const conditions = Object.keys(where)
        .map((key) => `${key} = ?`)
        .join(" AND ");
      sql += ` WHERE ${conditions}`;
      values.push(...Object.values(where));
    }
    return query(sql, values);
  },

  findById: (table, id, idColumn = "id") =>
    query(`SELECT * FROM ${table} WHERE ${idColumn} = ?`, [id]),

  findOne: (table, where) => {
    const conditions = Object.keys(where)
      .map((key) => `${key} = ?`)
      .join(" AND ");
    const values = Object.values(where);
    return query(`SELECT * FROM ${table} WHERE ${conditions} LIMIT 1`, values);
  },

  create: (table, data) => {
    const columns = Object.keys(data).join(", ");
    const placeholders = Object.keys(data).map(() => "?").join(", ");
    const values = Object.values(data);
    return query(`INSERT INTO ${table} (${columns}) VALUES (${placeholders})`, values);
  },

  update: (table, data, where) => {
    const set = Object.keys(data)
      .map((key) => `${key} = ?`)
      .join(", ");
    const whereConditions = Object.keys(where)
      .map((key) => `${key} = ?`)
      .join(" AND ");
    const values = [...Object.values(data), ...Object.values(where)];
    return query(
      `UPDATE ${table} SET ${set} WHERE ${whereConditions}`,
      values
    );
  },

  delete: (table, where) => {
    const conditions = Object.keys(where)
      .map((key) => `${key} = ?`)
      .join(" AND ");
    const values = Object.values(where);
    return query(`DELETE FROM ${table} WHERE ${conditions}`, values);
  },

  count: (table, where = {}) => {
    let sql = `SELECT COUNT(*) as count FROM ${table}`;
    const values = [];
    if (Object.keys(where).length > 0) {
      const conditions = Object.keys(where)
        .map((key) => `${key} = ?`)
        .join(" AND ");
      sql += ` WHERE ${conditions}`;
      values.push(...Object.values(where));
    }
    return query(sql, values).then((rows) => rows[0].count);
  },

  sum: (table, column, where = {}) => {
    let sql = `SELECT COALESCE(SUM(${column}), 0) as total FROM ${table}`;
    const values = [];
    if (Object.keys(where).length > 0) {
      const conditions = Object.keys(where)
        .map((key) => `${key} = ?`)
        .join(" AND ");
      sql += ` WHERE ${conditions}`;
      values.push(...Object.values(where));
    }
    return query(sql, values).then((rows) => rows[0].total);
  },
};

module.exports = { BaseModel, query, transaction };
