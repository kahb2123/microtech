const bcrypt = require("bcryptjs");
const { pool } = require("../../config/db");

const staffUsers = [
  { role: "Administrator", first_name: "Tigist", last_name: "Hailu", email: "tigist@microtech.com", phone: "0912345678", password: "staff123", address: "Bole, Addis Ababa", is_active: 1 },
  { role: "Sales Manager", first_name: "Yared", last_name: "Mesfin", email: "yared@microtech.com", phone: "0923456789", password: "staff123", address: "Kirkos, Addis Ababa", is_active: 1 },
  { role: "Inventory Manager", first_name: "Betty", last_name: "Alemu", email: "betty@microtech.com", phone: "0934567890", password: "staff123", address: "Piassa, Addis Ababa", is_active: 1 },
  { role: "Accountant", first_name: "Nathan", last_name: "Teka", email: "nathan@microtech.com", phone: "0945678901", password: "staff123", address: "Sar Bet, Addis Ababa", is_active: 1 },
];

const categories = [
  { name: "Laptops", description: "Laptop computers and notebooks", slug: "laptops" },
  { name: "Desktop Computers", description: "Desktop PCs and workstations", slug: "desktop-computers" },
  { name: "Computer Accessories", description: "General computer accessories", slug: "computer-accessories" },
  { name: "Monitors", description: "Computer monitors and displays", slug: "monitors" },
  { name: "Keyboards and Mice", description: "Keyboards, mice and input devices", slug: "keyboards-and-mice" },
  { name: "Storage Devices", description: "SSD, HDD and external storage", slug: "storage-devices" },
  { name: "Computer Components", description: "Internal computer components", slug: "computer-components" },
  { name: "Other Accessories", description: "Other technology accessories", slug: "other-accessories" },
];

const seed = async () => {
  const client = await pool.getConnection();

  try {
    await client.beginTransaction();

    const [roleRows] = await client.query("SELECT id, name FROM roles");
    const roleMap = {};
    for (const role of roleRows) roleMap[role.name] = role.id;

    for (const user of staffUsers) {
      const passwordHash = await bcrypt.hash(user.password, 10);
      await client.query(
        "INSERT INTO users (role_id, first_name, last_name, email, phone, password_hash, address, is_active) VALUES (?,?,?,?,?,?,?,?)",
        [roleMap[user.role], user.first_name, user.last_name, user.email, user.phone, passwordHash, user.address, user.is_active]
      );
    }

    for (const category of categories) {
      await client.query(
        "INSERT INTO categories (name, description, slug) VALUES (?,?,?) ON DUPLICATE KEY UPDATE id=LAST_INSERT_ID(id)",
        [category.name, category.description, category.slug]
      );
    }

    await client.commit();
    console.log("[mock] seeded staff users and categories");
  } catch (error) {
    await client.rollback();
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
};

seed().catch((error) => {
  console.error("[mock] error:", error);
  process.exitCode = 1;
});
