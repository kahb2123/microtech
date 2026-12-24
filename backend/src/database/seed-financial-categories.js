const { query } = require("../config/db");

(async () => {
  const categories = [
    { name: "Product Sales", type: "income" },
    { name: "Computer Maintenance", type: "income" },
    { name: "Repair Services", type: "income" },
    { name: "Installation Services", type: "income" },
    { name: "Other Services", type: "income" },
    { name: "Other Income", type: "income" },
    { name: "Rent", type: "expense" },
    { name: "Electricity and Water", type: "expense" },
    { name: "Internet and Telephone", type: "expense" },
    { name: "Employee Salaries", type: "expense" },
    { name: "Transportation", type: "expense" },
    { name: "Office Supplies", type: "expense" },
    { name: "Marketing and Advertising", type: "expense" },
    { name: "Equipment and Maintenance", type: "expense" },
    { name: "Bank Charges", type: "expense" },
    { name: "Taxes and Government Fees", type: "expense" },
    { name: "Other Expenses", type: "expense" },
  ];
  for (const c of categories) {
    await query(
      `INSERT IGNORE INTO financial_categories (name, type) VALUES (?, ?)`,
      [c.name, c.type]
    );
  }
  console.log("Financial categories seeded");
  process.exit(0);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
