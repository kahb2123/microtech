const { query, transaction } = require("../../config/db");
const bcrypt = require("bcryptjs");

const mock = async () => {
  const conn = require("../../config/db").pool;
  const client = await conn.getConnection();
  try {
    await client.beginTransaction();

    // ------------------------------------------------------------------
    // 1. Suppliers
    // ------------------------------------------------------------------
    const suppliers = [
      { name: "TechDistribute PLC", contact_person: "Samuel Tesfaye", phone: "0911223344", email: "sales@techdistribute.com.et", address: "Bole Sub City, Addis Ababa", notes: "Authorized Dell & HP distributor", total_purchased: 450000, outstanding_balance: 0, is_active: 1 },
      { name: "CompuHub Ethiopia", contact_person: "Meron Getahun", phone: "0922334455", email: "orders@compuhub.com.et", address: "Piassa, Addis Ababa", notes: "Laptop & accessory wholesaler", total_purchased: 320000, outstanding_balance: 45000, is_active: 1 },
      { name: "Digital World Import", contact_person: "Yonas Ayele", phone: "0933445566", email: "info@digitalworldimport.com", address: "Mexico Square, Addis Ababa", notes: "Gaming & components importer", total_purchased: 280000, outstanding_balance: 0, is_active: 1 },
      { name: "OfficeTech Solutions", contact_person: "Hana Worku", phone: "0944556677", email: "procurement@officetech.com.et", address: "Kirkos, Addis Ababa", notes: "Printer & consumables supplier", total_purchased: 150000, outstanding_balance: 12000, is_active: 1 },
      { name: "Global Hardware", contact_person: "Bereket Tadesse", phone: "0955667788", email: "sales@globalhardware.com", address: "Sar Bet, Addis Ababa", notes: "Server & networking hardware", total_purchased: 620000, outstanding_balance: 85000, is_active: 1 },
    ];

    const supplierIds = [];
    for (const s of suppliers) {
      const [res] = await client.query(
        "INSERT INTO suppliers (name, contact_person, phone, email, address, notes, total_purchased, outstanding_balance, is_active) VALUES (?,?,?,?,?,?,?,?,?)",
        [s.name, s.contact_person, s.phone, s.email, s.address, s.notes, s.total_purchased, s.outstanding_balance, s.is_active]
      );
      supplierIds.push(res.insertId);
    }

    // ------------------------------------------------------------------
    // 2. Customers
    // ------------------------------------------------------------------
    const customers = [
      { first_name: "Alemayehu", last_name: "Bekele", phone: "0911111111", email: "alemayehu.bekele@gmail.com", address: "Kefetegna 12, Arada", city: "Addis Ababa", total_spent: 185000, outstanding_balance: 0, notes: "Regular corporate client" },
      { first_name: "Hawi", last_name: "Tesfaye", phone: "0922222222", email: "hawi.t@yahoo.com", address: "Bole Medhanealem", city: "Addis Ababa", total_spent: 95000, outstanding_balance: 0, notes: "Prefers laptops" },
      { first_name: "Dawit", last_name: "Assefa", phone: "0933333333", email: "dawit.a@outlook.com", address: "Sar Bet 45", city: "Addis Ababa", total_spent: 240000, outstanding_balance: 15000, notes: "Gaming PC enthusiast" },
      { first_name: "Selam", last_name: "Gebremichael", phone: "0944444444", email: "selam.g@gmail.com", address: "CMC 20", city: "Addis Ababa", total_spent: 62000, outstanding_balance: 0, notes: "Small business owner" },
      { first_name: "Mekonnen", last_name: "Zewdie", phone: "0955555555", email: "mekonnen.z@corp.com", address: "Adama 15", city: "Adama", total_spent: 310000, outstanding_balance: 30000, notes: "IT company" },
      { first_name: "Fitsum", last_name: "Abebe", phone: "0966666666", email: "fitsum.a@gmail.com", address: "Bahir Dar Center", city: "Bahir Dar", total_spent: 48000, outstanding_balance: 0, notes: "" },
      { first_name: "Eden", last_name: "Workneh", phone: "0977777777", email: "eden.w@hotmail.com", address: "Dire Dawa Main", city: "Dire Dawa", total_spent: 125000, outstanding_balance: 5000, notes: "" },
      { first_name: "Biruk", last_name: "Lemma", phone: "0988888888", email: "biruk.l@gmail.com", address: "Gondar 10", city: "Gondar", total_spent: 78000, outstanding_balance: 0, notes: "" },
    ];

    const customerIds = [];
    for (const c of customers) {
      const [res] = await client.query(
        "INSERT INTO customers (first_name, last_name, phone, email, address, city, total_spent, outstanding_balance, notes) VALUES (?,?,?,?,?,?,?,?,?)",
        [c.first_name, c.last_name, c.phone, c.email, c.address, c.city, c.total_spent, c.outstanding_balance, c.notes]
      );
      customerIds.push(res.insertId);
    }

    // ------------------------------------------------------------------
    // 3. Roles & Users (add a few staff users)
    // ------------------------------------------------------------------
    const [roleRows] = await client.query("SELECT id, name FROM roles");
    const roleMap = {};
    for (const r of roleRows) roleMap[r.name] = r.id;

    const staffUsers = [
      { role_id: roleMap["Administrator"], first_name: "Tigist", last_name: "Hailu", email: "tigist@microtech.com", phone: "0912345678", password: "staff123", address: "Bole, Addis Ababa", is_active: 1 },
      { role_id: roleMap["Sales Manager"], first_name: "Yared", last_name: "Mesfin", email: "yared@microtech.com", phone: "0923456789", password: "staff123", address: "Kirkos, Addis Ababa", is_active: 1 },
      { role_id: roleMap["Inventory Manager"], first_name: "Betty", last_name: "Alemu", email: "betty@microtech.com", phone: "0934567890", password: "staff123", address: "Piassa, Addis Ababa", is_active: 1 },
      { role_id: roleMap["Accountant"], first_name: "Nathan", last_name: "Teka", email: "nathan@microtech.com", phone: "0945678901", password: "staff123", address: "Sar Bet, Addis Ababa", is_active: 1 },
    ];

    const staffUserIds = [];
    for (const u of staffUsers) {
      const hash = await bcrypt.hash(u.password, 10);
      const [res] = await client.query(
        "INSERT INTO users (role_id, first_name, last_name, email, phone, password_hash, address, is_active) VALUES (?,?,?,?,?,?,?,?)",
        [u.role_id, u.first_name, u.last_name, u.email, u.phone, hash, u.address, u.is_active]
      );
      staffUserIds.push(res.insertId);
    }

    // ------------------------------------------------------------------
    // 4. Categories (ensure all exist)
    // ------------------------------------------------------------------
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

    const categoryIds = [];
    for (const c of categories) {
      const [res] = await client.query(
        "INSERT INTO categories (name, description, slug) VALUES (?,?,?) ON DUPLICATE KEY UPDATE id=LAST_INSERT_ID(id)",
        [c.name, c.description, c.slug]
      );
      categoryIds.push(res.insertId);
    }

    // ------------------------------------------------------------------
    // 5. Products with images, specs, inventory
    // ------------------------------------------------------------------
    const products = [
      {
        sku: "LT-DELL-XPS13-001", barcode: "884116354452", brand: "Dell", model: "XPS 13 9315", category: "Laptops",
        description: "Premium 13.4-inch ultrabook with 11th Gen Intel Core i7, 16GB RAM, 512GB SSD",
        short_description: "Dell XPS 13 Ultrabook - 13.4 inch, i7, 16GB RAM, 512GB SSD",
        purchase_cost: 45000, selling_price: 62000, discount_price: 59500, stock_quantity: 8, min_stock_level: 2,
        supplier: "TechDistribute PLC", warranty: "1 Year", condition: "New", featured: 1, rating: 4.8, rating_count: 12,
        images: [{ url: "/uploads/laptop-dell-xps-1.jpg", primary: 1 }, { url: "/uploads/laptop-dell-xps-2.jpg", primary: 0 }],
        specs: { Processor: "Intel Core i7-1165G7", RAM: "16GB LPDDR4x", Storage: "512GB NVMe SSD", Display: "13.4\" FHD+ InfinityEdge", Graphics: "Intel Iris Xe", Weight: "1.2 kg" },
        cost_value: 45000 * 8
      },
      {
        sku: "LT-HP-ENVY-002", barcode: "195296345521", brand: "HP", model: "Envy x360 15", category: "Laptops",
        description: "Convertible 2-in-1 laptop with AMD Ryzen 7, 16GB RAM, 1TB SSD, touchscreen",
        short_description: "HP Envy x360 15 Convertible - Ryzen 7, 16GB RAM, 1TB SSD",
        purchase_cost: 48000, selling_price: 68000, discount_price: null, stock_quantity: 5, min_stock_level: 1,
        supplier: "CompuHub Ethiopia", warranty: "1 Year", condition: "New", featured: 1, rating: 4.6, rating_count: 8,
        images: [{ url: "/uploads/laptop-hp-envy-1.jpg", primary: 1 }],
        specs: { Processor: "AMD Ryzen 7 5800U", RAM: "16GB DDR4", Storage: "1TB NVMe SSD", Display: "15.6\" FHD Touch", Graphics: "AMD Radeon", Weight: "1.9 kg" },
        cost_value: 48000 * 5
      },
      {
        sku: "LT-LENOVO-IDEAPAD-003", barcode: "193952645512", brand: "Lenovo", model: "IdeaPad 3 15", category: "Laptops",
        description: "Budget-friendly 15.6-inch laptop with Intel Core i5, 8GB RAM, 256GB SSD",
        short_description: "Lenovo IdeaPad 3 - 15.6 inch, i5, 8GB RAM, 256GB SSD",
        purchase_cost: 28000, selling_price: 38500, discount_price: 36500, stock_quantity: 12, min_stock_level: 3,
        supplier: "TechDistribute PLC", warranty: "1 Year", condition: "New", featured: 0, rating: 4.2, rating_count: 15,
        images: [{ url: "/uploads/laptop-lenovo-ideapad-1.jpg", primary: 1 }],
        specs: { Processor: "Intel Core i5-1135G7", RAM: "8GB DDR4", Storage: "256GB NVMe SSD", Display: "15.6\" HD", Graphics: "Intel UHD", Weight: "1.7 kg" },
        cost_value: 28000 * 12
      },
      {
        sku: "DT-ASUS-PROART-004", barcode: "192837465513", brand: "ASUS", model: "ProArt PA90", category: "Desktop Computers",
        description: "Creator workstation with Intel Core i9, 32GB RAM, RTX 4070, 2TB SSD",
        short_description: "ASUS ProArt Desktop - i9, 32GB RAM, RTX 4070, 2TB SSD",
        purchase_cost: 95000, selling_price: 145000, discount_price: null, stock_quantity: 3, min_stock_level: 1,
        supplier: "Digital World Import", warranty: "2 Years", condition: "New", featured: 1, rating: 4.9, rating_count: 5,
        images: [{ url: "/uploads/desktop-asus-proart-1.jpg", primary: 1 }],
        specs: { Processor: "Intel Core i9-12900K", RAM: "32GB DDR5", Storage: "2TB NVMe SSD", Graphics: "NVIDIA RTX 4070 8GB", Display: "None", Weight: "12 kg" },
        cost_value: 95000 * 3
      },
      {
        sku: "DT-DELL-OPTIPLEX-005", barcode: "193847565514", brand: "Dell", model: "OptiPlex 7090", category: "Desktop Computers",
        description: "Business desktop with Intel Core i5, 16GB RAM, 512GB SSD",
        short_description: "Dell OptiPlex 7090 Business Desktop - i5, 16GB RAM, 512GB SSD",
        purchase_cost: 35000, selling_price: 48000, discount_price: null, stock_quantity: 6, min_stock_level: 2,
        supplier: "TechDistribute PLC", warranty: "3 Years", condition: "New", featured: 0, rating: 4.4, rating_count: 10,
        images: [{ url: "/uploads/desktop-dell-optiplex-1.jpg", primary: 1 }],
        specs: { Processor: "Intel Core i5-10500", RAM: "16GB DDR4", Storage: "512GB NVMe SSD", Graphics: "Intel UHD 630", Display: "None", Weight: "7 kg" },
        cost_value: 35000 * 6
      },
      {
        sku: "MN-LG-ULTRAWIDE-006", barcode: "194837565515", brand: "LG", model: "34WN80C-B", category: "Monitors",
        description: "34-inch curved ultrawide monitor, WQHD, USB-C, HDR10",
        short_description: "LG 34\" Curved Ultrawide Monitor - WQHD, USB-C",
        purchase_cost: 22000, selling_price: 32000, discount_price: null, stock_quantity: 10, min_stock_level: 2,
        supplier: "CompuHub Ethiopia", warranty: "1 Year", condition: "New", featured: 1, rating: 4.7, rating_count: 9,
        images: [{ url: "/uploads/monitor-lg-ultrawide-1.jpg", primary: 1 }],
        specs: { ScreenSize: "34 inch", Resolution: "3440 x 1440", Panel: "IPS", RefreshRate: "60Hz", Ports: "HDMI, DisplayPort, USB-C", Weight: "7.2 kg" },
        cost_value: 22000 * 10
      },
      {
        sku: "MN-DELL-27-007", barcode: "195837565516", brand: "Dell", model: "S2721DGF", category: "Monitors",
        description: "27-inch QHD gaming monitor, 165Hz, NVIDIA G-Sync",
        short_description: "Dell 27\" QHD Gaming Monitor - 165Hz, G-Sync",
        purchase_cost: 18000, selling_price: 26000, discount_price: 24500, stock_quantity: 7, min_stock_level: 2,
        supplier: "TechDistribute PLC", warranty: "1 Year", condition: "New", featured: 0, rating: 4.5, rating_count: 11,
        images: [{ url: "/uploads/monitor-dell-27-1.jpg", primary: 1 }],
        specs: { ScreenSize: "27 inch", Resolution: "2560 x 1440", Panel: "IPS", RefreshRate: "165Hz", Ports: "HDMI, DisplayPort, USB", Weight: "6.1 kg" },
        cost_value: 18000 * 7
      },
      {
        sku: "KB-LOGITECH-MX-008", barcode: "196837565517", brand: "Logitech", model: "MX Keys", category: "Keyboards and Mice",
        description: "Wireless backlit keyboard with smart illumination",
        short_description: "Logitech MX Keys Wireless Keyboard",
        purchase_cost: 4500, selling_price: 7500, discount_price: null, stock_quantity: 20, min_stock_level: 5,
        supplier: "CompuHub Ethiopia", warranty: "1 Year", condition: "New", featured: 0, rating: 4.6, rating_count: 22,
        images: [{ url: "/uploads/keyboard-logitech-mx-1.jpg", primary: 1 }],
        specs: { Connectivity: "Bluetooth / USB Unifying", Keys: "Backlit", Battery: "10 days", Layout: "Full", Weight: "0.8 kg" },
        cost_value: 4500 * 20
      },
      {
        sku: "MS-LOGITECH-MX-009", barcode: "197837565518", brand: "Logitech", model: "MX Master 3S", category: "Keyboards and Mice",
        description: "Wireless ergonomic mouse with MagSpeed scrolling",
        short_description: "Logitech MX Master 3S Wireless Mouse",
        purchase_cost: 5500, selling_price: 9000, discount_price: null, stock_quantity: 18, min_stock_level: 5,
        supplier: "Digital World Import", warranty: "1 Year", condition: "New", featured: 0, rating: 4.7, rating_count: 19,
        images: [{ url: "/uploads/mouse-logitech-mx-1.jpg", primary: 1 }],
        specs: { Connectivity: "Bluetooth / USB", DPI: "8000", Buttons: "7", Battery: "70 days", Weight: "0.14 kg" },
        cost_value: 5500 * 18
      },
      {
        sku: "SS-SAMSUNG-980-010", barcode: "198837565519", brand: "Samsung", model: "980 Pro 1TB", category: "Storage Devices",
        description: "1TB NVMe M.2 SSD with PCIe 4.0, up to 7000MB/s",
        short_description: "Samsung 980 Pro 1TB NVMe SSD",
        purchase_cost: 7500, selling_price: 11500, discount_price: null, stock_quantity: 25, min_stock_level: 5,
        supplier: "Digital World Import", warranty: "5 Years", condition: "New", featured: 0, rating: 4.8, rating_count: 30,
        images: [{ url: "/uploads/ssd-samsung-980-1.jpg", primary: 1 }],
        specs: { Capacity: "1TB", Interface: "NVMe M.2 PCIe 4.0", ReadSpeed: "7000 MB/s", WriteSpeed: "5000 MB/s", FormFactor: "M.2 2280", Weight: "0.01 kg" },
        cost_value: 7500 * 25
      },
      {
        sku: "SS-WD-EXT-011", barcode: "199837565520", brand: "Western Digital", model: "My Passport 4TB", category: "Storage Devices",
        description: "4TB portable external hard drive with USB 3.0",
        short_description: "WD My Passport 4TB External HDD",
        purchase_cost: 6500, selling_price: 9500, discount_price: 8900, stock_quantity: 15, min_stock_level: 4,
        supplier: "CompuHub Ethiopia", warranty: "2 Years", condition: "New", featured: 0, rating: 4.4, rating_count: 25,
        images: [{ url: "/uploads/hdd-wd-passport-1.jpg", primary: 1 }],
        specs: { Capacity: "4TB", Interface: "USB 3.0", Type: "External HDD", FormFactor: "2.5 inch", Weight: "0.22 kg" },
        cost_value: 6500 * 15
      },
      {
        sku: "GP-NVIDIA-RTX4070-012", barcode: "200837565521", brand: "NVIDIA", model: "RTX 4070 12G", category: "Computer Components",
        description: "NVIDIA GeForce RTX 4070 graphics card with 12GB GDDR6X",
        short_description: "NVIDIA RTX 4070 12GB GDDR6X Graphics Card",
        purchase_cost: 38000, selling_price: 52000, discount_price: null, stock_quantity: 4, min_stock_level: 1,
        supplier: "Global Hardware", warranty: "2 Years", condition: "New", featured: 0, rating: 4.8, rating_count: 7,
        images: [{ url: "/uploads/gpu-nvidia-rtx4070-1.jpg", primary: 1 }],
        specs: { Chipset: "NVIDIA RTX 4070", VRAM: "12GB GDDR6X", Interface: "PCIe 4.0 x16", Power: "200W", Outputs: "HDMI, DisplayPort", Weight: "1.1 kg" },
        cost_value: 38000 * 4
      },
      {
        sku: "PS-CORSAIR-750W-013", barcode: "201837565522", brand: "Corsair", model: "RM750x", category: "Computer Components",
        description: "750W 80+ Gold certified modular power supply",
        short_description: "Corsair RM750x 750W 80+ Gold PSU",
        purchase_cost: 6500, selling_price: 9500, discount_price: null, stock_quantity: 10, min_stock_level: 3,
        supplier: "Digital World Import", warranty: "10 Years", condition: "New", featured: 0, rating: 4.7, rating_count: 18,
        images: [{ url: "/uploads/psu-corsair-750-1.jpg", primary: 1 }],
        specs: { Wattage: "750W", Efficiency: "80+ Gold", Modular: "Fully Modular", Fan: "135mm", Weight: "1.8 kg" },
        cost_value: 6500 * 10
      },
      {
        sku: "AC-USB-C-HUB-014", barcode: "202837565523", brand: "Anker", model: "7-in-1 Hub", category: "Computer Accessories",
        description: "7-in-1 USB-C hub with HDMI, USB-A, SD, microSD, PD",
        short_description: "Anker 7-in-1 USB-C Multiport Hub",
        purchase_cost: 2200, selling_price: 3800, discount_price: null, stock_quantity: 30, min_stock_level: 8,
        supplier: "CompuHub Ethiopia", warranty: "18 Months", condition: "New", featured: 0, rating: 4.5, rating_count: 28,
        images: [{ url: "/uploads/hub-anker-7in1-1.jpg", primary: 1 }],
        specs: { Ports: "7", Interface: "USB-C", HDMI: "4K@30Hz", USBPorts: "2x USB-A 3.0", CardReader: "SD/microSD", Weight: "0.15 kg" },
        cost_value: 2200 * 30
      },
      {
        sku: "AC-BACKPACK-015", barcode: "203837565524", brand: "Targus", model: "Cyberpunk Backpack", category: "Computer Accessories",
        description: "15.6-inch laptop backpack with water-resistant fabric",
        short_description: "Targus 15.6\" Laptop Backpack - Water Resistant",
        purchase_cost: 3500, selling_price: 5500, discount_price: null, stock_quantity: 14, min_stock_level: 4,
        supplier: "OfficeTech Solutions", warranty: "Limited Lifetime", condition: "New", featured: 0, rating: 4.3, rating_count: 16,
        images: [{ url: "/uploads/backpack-targus-1.jpg", primary: 1 }],
        specs: { Capacity: "15.6 inch", Material: "Polyester", WaterResistant: "Yes", Compartments: "3", Weight: "0.85 kg" },
        cost_value: 3500 * 14
      },
    ];

    const productIds = [];
    for (const p of products) {
      const categoryId = categoryIds.find((cid, idx) => categories[idx].name === p.category);
      const supplierId = supplierIds.find((sid, idx) => suppliers[idx].name === p.supplier);

      const [res] = await client.query(
        `INSERT INTO products (name, sku, barcode, brand, model, category_id, description, short_description, purchase_cost, selling_price, discount_price, supplier_id, warranty_period, condition, is_featured, is_active, rating, rating_count)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,1,?,?)`,
        [`${p.brand} ${p.model}`, p.sku, p.barcode, p.brand, p.model, categoryId, p.description, p.short_description, p.purchase_cost, p.selling_price, p.discount_price, supplierId, p.warranty, p.condition, p.featured, p.rating, p.rating_count]
      );
      const productId = res.insertId;
      productIds.push(productId);

      // Images
      for (const img of p.images) {
        await client.query(
          "INSERT INTO product_images (product_id, image_url, is_primary, sort_order) VALUES (?,?,?,?)",
          [productId, img.url, img.primary ? 1 : 0, img.primary ? 0 : 1]
        );
      }

      // Specifications
      for (const [key, value] of Object.entries(p.specs)) {
        await client.query(
          "INSERT INTO product_specifications (product_id, spec_key, spec_value) VALUES (?,?,?)",
          [productId, key, String(value)]
        );
      }

      // Inventory
      await client.query(
        "INSERT INTO inventory (product_id, quantity_on_hand, quantity_reserved, cost_value, min_stock_level) VALUES (?,?,0,?,?)",
        [productId, p.stock_quantity, p.cost_value, p.min_stock_level]
      );
    }

    // ------------------------------------------------------------------
    // 6. Purchases with items
    // ------------------------------------------------------------------
    const purchases = [
      { supplier: "TechDistribute PLC", purchase_date: "2026-11-01", status: "Received", payment_status: "Paid", items: [
        { product: "LT-DELL-XPS13-001", quantity: 5, unit_cost: 45000 },
        { product: "DT-DELL-OPTIPLEX-005", quantity: 4, unit_cost: 35000 },
      ] },
      { supplier: "CompuHub Ethiopia", purchase_date: "2026-11-10", status: "Received", payment_status: "Partially Paid", items: [
        { product: "LT-HP-ENVY-002", quantity: 4, unit_cost: 48000 },
        { product: "MN-LG-ULTRAWIDE-006", quantity: 6, unit_cost: 22000 },
      ] },
      { supplier: "Digital World Import", purchase_date: "2026-11-15", status: "Partially Received", payment_status: "Unpaid", items: [
        { product: "DT-ASUS-PROART-004", quantity: 2, unit_cost: 95000 },
        { product: "SS-SAMSUNG-980-010", quantity: 15, unit_cost: 7500 },
      ] },
      { supplier: "Global Hardware", purchase_date: "2026-11-20", status: "Ordered", payment_status: "Unpaid", items: [
        { product: "GP-NVIDIA-RTX4070-012", quantity: 3, unit_cost: 38000 },
        { product: "PS-CORSAIR-750W-013", quantity: 6, unit_cost: 6500 },
      ] },
    ];

    const purchaseIds = [];
    let poNum = 1001;
    for (const pur of purchases) {
      const supplierId = supplierIds.find((sid, idx) => suppliers[idx].name === pur.supplier);
      const totalAmount = pur.items.reduce((sum, i) => sum + (i.quantity * i.unit_cost), 0);

      const [res] = await client.query(
        `INSERT INTO purchases (purchase_number, supplier_id, purchase_date, status, payment_status, payment_method, total_amount, additional_costs, notes, received_at, created_by)
         VALUES (?,?,?,?,?,'Bank Transfer',?,0,?,NULL,?)`,
        [`PO-${poNum++}`, supplierId, pur.purchase_date, pur.status, pur.payment_status, totalAmount, "Quarterly restock", staffUserIds[0]]
      );
      const purchaseId = res.insertId;
      purchaseIds.push(purchaseId);

      for (const item of pur.items) {
        const productId = productIds.find((pid, idx) => products[idx].sku === item.product);
        const totalCost = item.quantity * item.unit_cost;
        await client.query(
          "INSERT INTO purchase_items (purchase_id, product_id, quantity, unit_cost, total_cost, received_quantity) VALUES (?,?,?,?,?,?)",
          [purchaseId, productId, item.quantity, item.unit_cost, totalCost, item.quantity]
        );
      }
    }

    // ------------------------------------------------------------------
    // 7. Orders with items + Sales
    // ------------------------------------------------------------------
    const orders = [
      { customer: "Alemayehu Bekele", items: [
        { product: "LT-LENOVO-IDEAPAD-003", quantity: 1, unit_price: 38500 },
        { product: "MS-LOGITECH-MX-009", quantity: 1, unit_price: 9000 },
      ], delivery_fee: 500, discount: 0, status: "Completed", payment_status: "Paid", payment_method: "Bank Transfer" },
      { customer: "Hawi Tesfaye", items: [
        { product: "LT-HP-ENVY-002", quantity: 1, unit_price: 68000 },
        { product: "AC-USB-C-HUB-014", quantity: 1, unit_price: 3800 },
      ], delivery_fee: 0, discount: 0, status: "Completed", payment_status: "Paid", payment_method: "Cash" },
      { customer: "Dawit Assefa", items: [
        { product: "DT-ASUS-PROART-004", quantity: 1, unit_price: 145000 },
        { product: "GP-NVIDIA-RTX4070-012", quantity: 1, unit_price: 52000 },
      ], delivery_fee: 1000, discount: 5000, status: "Out for Delivery", payment_status: "Partially Paid", payment_method: "Bank Transfer" },
      { customer: "Selam Gebremichael", items: [
        { product: "MN-DELL-27-007", quantity: 1, unit_price: 24500 },
        { product: "KB-LOGITECH-MX-008", quantity: 1, unit_price: 7500 },
        { product: "AC-BACKPACK-015", quantity: 1, unit_price: 5500 },
      ], delivery_fee: 300, discount: 1000, status: "Confirmed", payment_status: "Paid", payment_method: "Cash" },
      { customer: "Mekonnen Zewdie", items: [
        { product: "DT-DELL-OPTIPLEX-005", quantity: 3, unit_price: 48000 },
        { product: "MN-LG-ULTRAWIDE-006", quantity: 2, unit_price: 32000 },
      ], delivery_fee: 1500, discount: 0, status: "Processing", payment_status: "Unpaid", payment_method: "Bank Transfer" },
      { customer: "Fitsum Abebe", items: [
        { product: "SS-WD-EXT-011", quantity: 1, unit_price: 8900 },
        { product: "PS-CORSAIR-750W-013", quantity: 1, unit_price: 9500 },
      ], delivery_fee: 0, discount: 0, status: "Completed", payment_status: "Paid", payment_method: "Cash" },
      { customer: "Eden Workneh", items: [
        { product: "LT-DELL-XPS13-001", quantity: 1, unit_price: 59500 },
      ], delivery_fee: 800, discount: 0, status: "Ready for Pickup", payment_status: "Paid", payment_method: "Bank Transfer" },
      { customer: "Biruk Lemma", items: [
        { product: "SS-SAMSUNG-980-010", quantity: 2, unit_price: 11500 },
        { product: "GP-NVIDIA-RTX4070-012", quantity: 1, unit_price: 52000 },
      ], delivery_fee: 0, discount: 2000, status: "Pending", payment_status: "Unpaid", payment_method: "Cash on Delivery" },
    ];

    let orderNum = 5001;
    let saleNum = 8001;
    const today = new Date();
    for (let i = 0; i < orders.length; i++) {
      const ord = orders[i];
      const customerRow = customers.find(c => c.first_name + " " + c.last_name === ord.customer);
      const customerId = customerIds.find((cid, idx) => customers[idx].first_name + " " + customers[idx].last_name === ord.customer);

      const subtotal = ord.items.reduce((sum, it) => sum + it.quantity * it.unit_price, 0);
      const totalAmount = subtotal + ord.delivery_fee - ord.discount;

      const orderDate = new Date(today);
      orderDate.setDate(orderDate.getDate() - (orders.length - i));
      const orderDateStr = orderDate.toISOString().split("T")[0];

      const [orderRes] = await client.query(
        `INSERT INTO orders (order_number, customer_id, customer_name, customer_phone, customer_email, delivery_address, city, subtotal, delivery_fee, discount, total_amount, payment_method, payment_status, status, sales_id, created_at)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
        [`ORD-${orderNum++}`, customerId, ord.customer, customerRow.phone, customerRow.email, customerRow.address, customerRow.city,
         subtotal, ord.delivery_fee, ord.discount, totalAmount, ord.payment_method, ord.payment_status, ord.status, null, orderDateStr]
      );
      const orderId = orderRes.insertId;

      for (const item of ord.items) {
        const productId = productIds.find((pid, idx) => products[idx].sku === item.product);
        const totalPrice = item.quantity * item.unit_price;
        await client.query(
          "INSERT INTO order_items (order_id, product_id, quantity, unit_price, total_price) VALUES (?,?,?,?,?)",
          [orderId, productId, item.quantity, item.unit_price, totalPrice]
        );
      }

      // Create matching sale
      const cogs = ord.items.reduce((sum, it) => {
        const p = products.find(pr => pr.sku === it.product);
        return sum + (p ? p.purchase_cost * it.quantity : 0);
      }, 0);
      const taxAmount = Math.round(subtotal * 0.15);
      const amountPaid = ord.payment_status === "Paid" ? totalAmount : ord.payment_status === "Partially Paid" ? Math.round(totalAmount * 0.6) : 0;

      const [saleRes] = await client.query(
        `INSERT INTO sales (sale_number, order_id, customer_id, sale_date, subtotal, discount, delivery_fee, tax_amount, total_amount, cogs, payment_method, payment_status, amount_paid, remaining_balance, created_by)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
        [`SL-${saleNum++}`, orderId, customerId, orderDateStr, subtotal, ord.discount, ord.delivery_fee, taxAmount, totalAmount, cogs, ord.payment_method, ord.payment_status, amountPaid, totalAmount - amountPaid, staffUserIds[1]]
      );
      const saleId = saleRes.insertId;

      for (const item of ord.items) {
        const productId = productIds.find((pid, idx) => products[idx].sku === item.product);
        const totalPrice = item.quantity * item.unit_price;
        const p = products.find(pr => pr.sku === item.product);
        const costPrice = p ? p.purchase_cost : 0;
        const totalCost = costPrice * item.quantity;
        await client.query(
          "INSERT INTO sale_items (sale_id, product_id, quantity, unit_price, total_price, cost_price, total_cost) VALUES (?,?,?,?,?,?,?)",
          [saleId, productId, item.quantity, item.unit_price, totalPrice, costPrice, totalCost]
        );
      }

      // Update order with sales_id
      await client.query("UPDATE orders SET sales_id = ? WHERE id = ?", [saleId, orderId]);

      // Income record
      await client.query(
        "INSERT INTO income_records (reference_type, reference_id, category, description, amount, income_date, payment_method, customer_id, notes, recorded_by) VALUES (?, ?, 'Product Sales', ?, ?, ?, ?, ?, ?, ?)",
        ['sale', saleId, `Sale ${ord.customer}`, totalAmount, orderDateStr, ord.payment_method, customerId, "Product sale", staffUserIds[1]]
      );
    }

    // ------------------------------------------------------------------
    // 8. Finance - Expenses
    // ------------------------------------------------------------------
    const [expenseCatRows] = await client.query("SELECT id, name FROM expense_categories");
    const expenseCatMap = {};
    for (const ec of expenseCatRows) expenseCatMap[ec.name] = ec.id;

    const expenses = [
      { category: "Rent", title: "Shop Rent - November 2026", amount: 45000, date: "2026-11-01", method: "Bank Transfer" },
      { category: "Electricity", title: "Electricity Bill - October", amount: 8500, date: "2026-11-05", method: "Bank Transfer" },
      { category: "Internet", title: "Internet Subscription", amount: 2500, date: "2026-11-03", method: "Bank Transfer" },
      { category: "Employee Salaries", title: "Staff Salaries - November", amount: 65000, date: "2026-11-28", method: "Bank Transfer" },
      { category: "Transportation", title: "Delivery Fuel", amount: 3000, date: "2026-11-15", method: "Cash" },
      { category: "Maintenance", title: "AC Service", amount: 4500, date: "2026-11-10", method: "Cash" },
      { category: "Office Supplies", title: "Printer Paper & Toner", amount: 2800, date: "2026-11-12", method: "Cash" },
      { category: "Marketing", title: "Facebook Ads Boost", amount: 5000, date: "2026-11-20", method: "Bank Transfer" },
    ];

    for (const exp of expenses) {
      await client.query(
        "INSERT INTO expenses (expense_category_id, title, description, amount, expense_date, payment_method, receipt_attachment, recorded_by) VALUES (?,?,?,?,?,?,NULL,?)",
        [expenseCatMap[exp.category], exp.title, `Monthly ${exp.category.toLowerCase()}`, exp.amount, exp.date, exp.method, staffUserIds[3]]
      );
    }

    // ------------------------------------------------------------------
    // 9. Accounts & Financial Transactions
    // ------------------------------------------------------------------
    await client.query(
      "INSERT INTO accounts (name, type, opening_balance, balance, currency, is_active) VALUES ('Cash Register','Cash',50000,85000,'ETB',1) ON DUPLICATE KEY UPDATE id=LAST_INSERT_ID(id)"
    );
    const [cashAcct] = await client.query("SELECT id FROM accounts WHERE type='Cash' LIMIT 1");
    await client.query(
      "INSERT INTO accounts (name, type, opening_balance, balance, currency, is_active) VALUES ('Business Bank','Bank',500000,620000,'ETB',1) ON DUPLICATE KEY UPDATE id=LAST_INSERT_ID(id)"
    );

    // ------------------------------------------------------------------
    // 10. Service Requests
    // ------------------------------------------------------------------
    const serviceRequests = [
      { customer: "Alemayehu Bekele", phone: "0911111111", type: "Laptop Repair", desc: "Screen replacement for Dell XPS 13", status: "Completed", priority: "High" },
      { customer: "Hawi Tesfaye", phone: "0922222222", type: "Computer Maintenance", desc: "Dust cleaning and thermal paste replacement", status: "Completed", priority: "Medium" },
      { customer: "Dawit Assefa", phone: "0933333333", type: "Hardware Installation", desc: "RAM and SSD upgrade for custom desktop", status: "In Progress", priority: "Medium" },
      { customer: "Selam Gebremichael", phone: "0944444444", type: "Software Installation", desc: "Windows 11 and driver setup", status: "Pending", priority: "Low" },
      { customer: "Mekonnen Zewdie", phone: "0955555555", type: "Networking Setup", desc: "Office LAN configuration for 10 workstations", status: "Pending", priority: "Urgent" },
    ];

    for (const sr of serviceRequests) {
      const customerRow = customers.find(c => c.first_name + " " + c.last_name === sr.customer);
      await client.query(
        "INSERT INTO service_requests (customer_id, customer_name, customer_phone, service_type, description, status, priority, notes) VALUES (?,?,?,?,?,?,?,?)",
        [customerRow ? customerIds.find((cid, idx) => customers[idx].first_name + " " + customers[idx].last_name === sr.customer) : null, sr.customer, sr.phone, sr.type, sr.desc, sr.status, sr.priority, "Walk-in customer"]
      );
    }

    // ------------------------------------------------------------------
    // 11. Contact Messages
    // ------------------------------------------------------------------
    const contacts = [
      { name: "Yonas Ayele", phone: "0933445566", email: "yonas.a@gmail.com", subject: "Product Inquiry", msg: "Do you have Dell XPS 15 in stock? What is the price?", status: "New" },
      { name: "Meron Getahun", phone: "0922334455", email: "meron.g@corp.com", subject: "Bulk Order", msg: "We need 20 laptops for our office. Can you give a corporate discount?", status: "Read" },
      { name: "Tadesse Lemma", phone: "0911223344", email: "tadesse.l@hotmail.com", subject: "Repair Service", msg: "My laptop keyboard is not working. How much for repair?", status: "Replied" },
      { name: "Hana Worku", phone: "0944556677", email: "hana.w@gmail.com", subject: "Warranty Claim", msg: "Monitor purchased 2 months ago has a dead pixel. Warranty?", status: "New" },
      { name: "Bereket Tadesse", phone: "0955667788", email: "bereket@globalhardware.com", subject: "Supplier Partnership", msg: "Interested in becoming a regional distributor.", status: "New" },
    ];

    for (const ct of contacts) {
      await client.query(
        "INSERT INTO contact_messages (name, phone, email, subject, message, status) VALUES (?,?,?,?,?,?)",
        [ct.name, ct.phone, ct.email, ct.subject, ct.msg, ct.status]
      );
    }

    await client.commit();
    console.log("[mock] seeded successfully");
    console.log("[mock] suppliers:", suppliers.length);
    console.log("[mock] customers:", customers.length);
    console.log("[mock] staff users:", staffUsers.length);
    console.log("[mock] products:", products.length);
    console.log("[mock] purchases:", purchases.length);
    console.log("[mock] orders:", orders.length);
    console.log("[mock] sales:", orders.length);
    console.log("[mock] expenses:", expenses.length);
    console.log("[mock] service requests:", serviceRequests.length);
    console.log("[mock] contact messages:", contacts.length);
  } catch (err) {
    await client.rollback();
    console.error("[mock] error:", err);
    process.exit(1);
  } finally {
    client.release();
    process.exit(0);
  }
};

mock().catch((err) => {
  console.error("[mock] fatal:", err);
  process.exit(1);
});
