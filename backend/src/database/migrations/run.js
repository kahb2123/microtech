const fs = require("fs");
const path = require("path");
const { query } = require("../../config/db");

const migrationsDir = path.join(__dirname);

const runMigrations = async () => {
  await query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      migration_name VARCHAR(255) PRIMARY KEY,
      applied_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);

  const files = fs
    .readdirSync(migrationsDir)
    .filter((f) => f.endsWith(".sql"))
    .sort();

  for (const file of files) {
    const [applied] = await query("SELECT migration_name FROM schema_migrations WHERE migration_name = ?", [file]);
    if (applied.length) continue;

    if (file === "010_reserve_existing_orders.sql") {
      const [legacySales] = await query(
        `SELECT o.id
         FROM orders o
         JOIN inventory_movements im ON im.reference_type = 'order'
           AND im.reference_number = o.order_number
           AND im.movement_type = 'Sale'
         WHERE o.status IN ('Confirmed', 'Processing', 'Ready for Pickup', 'Out for Delivery')
         LIMIT 1`
      );
      if (legacySales.length) {
        throw new Error("Cannot backfill active order reservations while legacy order-sale movements need reconciliation");
      }

      const [shortages] = await query(
        `SELECT demand.product_id
         FROM (
           SELECT oi.product_id, SUM(oi.quantity) AS quantity
           FROM orders o
           JOIN order_items oi ON oi.order_id = o.id
           WHERE o.status IN ('Confirmed', 'Processing', 'Ready for Pickup', 'Out for Delivery')
           GROUP BY oi.product_id
         ) demand
         JOIN inventory i ON i.product_id = demand.product_id
         WHERE demand.quantity > i.quantity_on_hand - i.quantity_reserved
         LIMIT 1`
      );
      if (shortages.length) {
        throw new Error(`Cannot reserve existing orders: insufficient available stock for product ${shortages[0].product_id}`);
      }
    }

    const sql = fs.readFileSync(path.join(migrationsDir, file), "utf8");
    const statements = sql
      .replace(/^\s*--.*$/gm, "")
      .split(";")
      .map((s) => s.trim())
      .filter((s) => s.length > 0);

    for (const stmt of statements) {
      await query(stmt);
    }
    await query("INSERT INTO schema_migrations (migration_name) VALUES (?)", [file]);
    console.log(`[migration] applied: ${file}`);
  }

  console.log("[migration] all migrations applied");
  process.exit(0);
};

runMigrations().catch((err) => {
  console.error("[migration] error:", err);
  process.exit(1);
});
