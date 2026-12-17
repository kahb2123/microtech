const app = require("./app");
const { pool } = require("./config/db");
const config = require("./config/env");

pool.getConnection()
  .then((conn) => {
    console.log("[db] connected to TiDB/MySQL");
    conn.release();
    app.listen(config.PORT, () => {
      console.log(`[server] running on port ${config.PORT} (${config.NODE_ENV})`);
    });
  })
  .catch((err) => {
    console.error("[db] connection failed:", err.message);
    process.exit(1);
  });
