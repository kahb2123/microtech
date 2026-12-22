const { query, transaction } = require("../../config/db");

const roles = [
  { name: "Super Admin", description: "Full system access" },
  { name: "Administrator", description: "Administrative access to most modules" },
  { name: "Inventory Manager", description: "Manages products, inventory, purchases" },
  { name: "Sales Manager", description: "Manages sales, orders, customers" },
  { name: "Accountant", description: "Manages finance, expenses, income, reports" },
];

const permissions = [
  { name: "view_dashboard", description: "View dashboard", module: "Dashboard" },
  { name: "manage_products", description: "Manage products", module: "Products" },
  { name: "manage_categories", description: "Manage categories", module: "Categories" },
  { name: "manage_inventory", description: "Manage inventory", module: "Inventory" },
  { name: "manage_purchases", description: "Manage purchases", module: "Purchases" },
  { name: "manage_suppliers", description: "Manage suppliers", module: "Suppliers" },
  { name: "manage_sales", description: "Manage sales", module: "Sales" },
  { name: "manage_orders", description: "Manage orders", module: "Orders" },
  { name: "manage_customers", description: "Manage customers", module: "Customers" },
  { name: "manage_users", description: "Manage users and roles", module: "Users" },
  { name: "manage_finance", description: "Manage finance and accounting", module: "Finance" },
  { name: "view_reports", description: "View reports", module: "Reports" },
  { name: "manage_contacts", description: "Manage contact messages", module: "Contacts" },
  { name: "manage_notifications", description: "Manage notifications", module: "Notifications" },
];

const rolePermissions = {
  "Super Admin": permissions.map((p) => p.name),
  "Administrator": [
    "view_dashboard","manage_products","manage_categories","manage_inventory",
    "manage_purchases","manage_suppliers","manage_sales","manage_orders",
    "manage_customers","view_reports","manage_contacts","manage_notifications",
    "manage_homepage","view_homepage_preview","pos_sale","pos_discount","view_own_sales"
  ],
  "Inventory Manager": [
    "view_dashboard","manage_products","manage_categories","manage_inventory",
    "manage_purchases","manage_suppliers","pos_sale","view_own_sales"
  ],
  "Sales Manager": [
    "view_dashboard","manage_products","manage_sales","manage_orders","manage_customers",
    "pos_sale","pos_discount","view_own_sales"
  ],
  "Accountant": [
    "view_dashboard","manage_purchases","manage_sales","manage_finance","view_reports"
  ],
};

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

const expenseCategories = [
  { name: "Rent", description: "Shop/office rent" },
  { name: "Electricity", description: "Electricity bills" },
  { name: "Internet", description: "Internet connectivity" },
  { name: "Employee Salaries", description: "Staff salaries" },
  { name: "Transportation", description: "Transport and delivery" },
  { name: "Maintenance", description: "Shop maintenance" },
  { name: "Office Supplies", description: "Office consumables" },
  { name: "Marketing", description: "Marketing and advertising" },
  { name: "Taxes and Fees", description: "Government taxes and fees" },
  { name: "Other Expenses", description: "Miscellaneous expenses" },
];

const seed = async () => {
    const conn = await require("../../config/db").pool.getConnection();
  try {
    await conn.beginTransaction();

    for (const r of roles) {
      await conn.query(
        "INSERT INTO roles (name, description) VALUES (?, ?) ON DUPLICATE KEY UPDATE description=VALUES(description)",
        [r.name, r.description]
      );
    }

    const [roleRows] = await conn.query("SELECT id, name FROM roles");
    const roleMap = {};
    for (const r of roleRows) roleMap[r.name] = r.id;

    for (const p of permissions) {
      await conn.query(
        "INSERT INTO permissions (name, description, module) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE description=VALUES(description), module=VALUES(module)",
        [p.name, p.description, p.module]
      );
    }

    const [permRows] = await conn.query("SELECT id, name FROM permissions");
    const permMap = {};
    for (const p of permRows) permMap[p.name] = p.id;

    for (const [roleName, permNames] of Object.entries(rolePermissions)) {
      const roleId = roleMap[roleName];
      for (const permName of permNames) {
        await conn.query(
          "INSERT IGNORE INTO role_permissions (role_id, permission_id) VALUES (?, ?)",
          [roleId, permMap[permName]]
        );
      }
    }

    // Default Super Admin user
    const bcrypt = require("bcryptjs");
    const passwordHash = await bcrypt.hash("admin123", 10);
    await conn.query(
      `INSERT INTO users (role_id, first_name, last_name, email, phone, password_hash, address)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE email=VALUES(email)`,
      [roleMap["Super Admin"], "Admin", "User", "admin@microtech.com", "0921778272", passwordHash, "Addis Ababa, Ethiopia"]
    );

    for (const c of categories) {
      await conn.query(
        "INSERT INTO categories (name, description, slug) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE name=VALUES(name), description=VALUES(description)",
        [c.name, c.description, c.slug]
      );
    }

    for (const ec of expenseCategories) {
      await conn.query(
        "INSERT INTO expense_categories (name, description) VALUES (?, ?) ON DUPLICATE KEY UPDATE name=VALUES(name), description=VALUES(description)",
        [ec.name, ec.description]
      );
    }

    await conn.commit();
    console.log("[seed] seeded successfully");
    console.log("[seed] default admin: admin@microtech.com / admin123");
  } catch (err) {
    await conn.rollback();
    console.error("[seed] error:", err);
    process.exit(1);
  } finally {
    conn.release();
    process.exit(0);
  }
};

seed();
