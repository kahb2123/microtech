const { query, transaction } = require("../config/db");
const { success, error } = require("../utils/apiResponse");
const { adjustOnHand } = require("../services/inventoryService");
const path = require("path");

const MAX_INVENTORY_QUANTITY = 2147483647;
const availableSql = "GREATEST(COALESCE(i.quantity_on_hand, 0) - COALESCE(i.quantity_reserved, 0), 0)";
const productFields = `
  p.id, COALESCE(NULLIF(p.name, ''), CONCAT_WS(' ', p.brand, p.model)) as name,
  p.sku, p.barcode, p.brand, p.model, p.category_id, p.description, p.short_description,
  p.purchase_cost, p.selling_price, p.discount_price, p.supplier_id, p.warranty_period,
  p.condition, p.is_featured, p.is_active, p.rating, p.rating_count, p.created_at, p.updated_at,
  ${availableSql} as available_quantity, c.name as category_name`;

const toFlag = (value) => value === true || value === 1 || value === "1" || value === "true" ? 1 : 0;

const parseProductDecimal = (field, value) => {
  const labels = {
    purchase_cost: "Purchase cost",
    selling_price: "Selling price",
    discount_price: "Discount price",
  };
  const normalized = String(value ?? "").trim();

  if (!normalized) {
    if (field === "selling_price") return { error: "Selling price is required" };
    return { value: field === "discount_price" ? null : 0 };
  }
  if (!/^\d+(?:\.\d{1,2})?$/.test(normalized) || !Number.isFinite(Number(normalized))) {
    return { error: `${labels[field]} must be a non-negative number with up to 2 decimal places` };
  }
  return { value: Number(normalized) };
};

const parseNonNegativeInteger = (label, value) => {
  const normalized = String(value ?? "").trim();
  if (!normalized) return { value: 0 };
  const parsed = Number(normalized);
  if (!/^\d+$/.test(normalized) || !Number.isSafeInteger(parsed) || parsed > MAX_INVENTORY_QUANTITY) {
    return { error: `${label} must be a non-negative whole number` };
  }
  return { value: parsed };
};

const parseSpecifications = (value) => {
  if (value === undefined) return null;
  const parsed = typeof value === "string" ? JSON.parse(value) : value;
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error("Specifications must be an object");
  }
  return parsed;
};

const listProducts = async (req, res, next, publicOnly) => {
  try {
    const {
      page = 1, limit = 20, search, category, brand, minPrice, maxPrice,
      availability, sort = "created_at", order = "DESC", featured, active,
    } = req.query;
    const currentPage = Math.max(1, parseInt(page, 10) || 1);
    const take = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
    const offset = (currentPage - 1) * take;
    const where = [];
    const params = [];

    if (publicOnly) where.push("p.is_active = 1");
    if (search) {
      where.push("(COALESCE(NULLIF(p.name, ''), CONCAT_WS(' ', p.brand, p.model)) LIKE ? OR p.brand LIKE ? OR p.sku LIKE ? OR p.barcode LIKE ?)");
      params.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`);
    }
    if (category) { where.push("p.category_id = ?"); params.push(category); }
    if (brand) { where.push("p.brand = ?"); params.push(brand); }
    if (minPrice !== undefined) { where.push("p.selling_price >= ?"); params.push(minPrice); }
    if (maxPrice !== undefined) { where.push("p.selling_price <= ?"); params.push(maxPrice); }
    if (availability === "in_stock") where.push(`${availableSql} > 0`);
    if (availability === "out_of_stock") where.push(`${availableSql} <= 0`);
    if (featured !== undefined) { where.push("p.is_featured = ?"); params.push(toFlag(featured)); }
    if (!publicOnly && active !== undefined) { where.push("p.is_active = ?"); params.push(toFlag(active)); }

    const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";
    const sortColumns = {
      name: "p.name",
      price: "p.selling_price",
      selling_price: "p.selling_price",
      created_at: "p.created_at",
      available_quantity: availableSql,
      brand: "p.brand",
    };
    const sortColumn = sortColumns[sort] || "p.created_at";
    const sortDirection = order === "ASC" ? "ASC" : "DESC";
    const fromSql = "FROM products p LEFT JOIN inventory i ON i.product_id = p.id LEFT JOIN categories c ON c.id = p.category_id";
    const [rows] = await query(
      `SELECT ${productFields} ${fromSql} ${whereSql} ORDER BY ${sortColumn} ${sortDirection} LIMIT ? OFFSET ?`,
      [...params, take, offset]
    );
    const [[{ count }]] = await query(`SELECT COUNT(*) as count ${fromSql} ${whereSql}`, params);

    const ids = rows.map((row) => row.id);
    const imagesByProduct = {};
    if (ids.length) {
      const [images] = await query(
        `SELECT * FROM product_images WHERE product_id IN (${ids.map(() => "?").join(",")}) ORDER BY sort_order ASC, is_primary DESC`,
        ids
      );
      for (const image of images) {
        if (!imagesByProduct[image.product_id]) imagesByProduct[image.product_id] = [];
        imagesByProduct[image.product_id].push(image);
      }
    }
    const data = rows.map((row) => ({ ...row, images: imagesByProduct[row.id] || [] }));
    return success(res, { data, total: Number(count), page: currentPage, limit: take });
  } catch (err) { next(err); }
};

const productList = (req, res, next) => listProducts(req, res, next, false);
const productPublicList = (req, res, next) => listProducts(req, res, next, true);

const productGet = async (req, res, next) => {
  try {
    const [rows] = await query(
      `SELECT ${productFields}
       FROM products p
       LEFT JOIN inventory i ON i.product_id = p.id
       LEFT JOIN categories c ON c.id = p.category_id
       WHERE p.id = ?`,
      [req.params.id]
    );
    if (!rows.length) return error(res, "Product not found", 404);
    const product = rows[0];
    const [[images], [specs]] = await Promise.all([
      query("SELECT * FROM product_images WHERE product_id = ? ORDER BY sort_order ASC, is_primary DESC", [product.id]),
      query("SELECT * FROM product_specifications WHERE product_id = ? ORDER BY id ASC", [product.id]),
    ]);
    return success(res, { ...product, images, specifications: specs });
  } catch (err) { next(err); }
};

const productCreate = async (req, res, next) => {
  try {
    const {
      name, sku, barcode, brand, model, category_id, description, short_description,
      purchase_cost, selling_price, discount_price, supplier_id, warranty_period,
      condition = "New", is_featured, is_active, opening_quantity, min_stock_level
    } = req.body;
    if (!name || !brand || !model || !category_id) {
      return error(res, "Name, brand, model, and category are required", 400);
    }
    const categoryId = parseNonNegativeInteger("Category", category_id);
    if (categoryId.error || categoryId.value === 0) {
      return error(res, "Select a valid product category", 400);
    }
    const supplierId = supplier_id
      ? parseNonNegativeInteger("Supplier", supplier_id)
      : { value: null };
    if (supplierId.error || supplierId.value === 0) {
      return error(res, "Select a valid supplier", 400);
    }
    const normalizedSku = String(sku || "").trim() || null;

    const decimalValues = {
      purchase_cost: parseProductDecimal("purchase_cost", purchase_cost),
      selling_price: parseProductDecimal("selling_price", selling_price),
      discount_price: parseProductDecimal("discount_price", discount_price),
    };
    const decimalError = Object.values(decimalValues).find((result) => result.error);
    if (decimalError) return error(res, decimalError.error, 400);

    const openingQuantity = parseNonNegativeInteger("Opening quantity", opening_quantity);
    if (openingQuantity.error) return error(res, openingQuantity.error, 400);
    const minimumStock = parseNonNegativeInteger("Minimum stock level", min_stock_level);
    if (minimumStock.error) return error(res, minimumStock.error, 400);
    if (openingQuantity.value > 0 && decimalValues.purchase_cost.value <= 0) {
      return error(res, "Purchase cost must be greater than zero when opening stock is entered", 400);
    }

    const specifications = parseSpecifications(req.body.specifications) || {};
    let productId;
    await transaction(async (conn) => {
      const [result] = await conn.query(
        `INSERT INTO products
          (name, sku, barcode, brand, model, category_id, description, short_description,
           purchase_cost, selling_price, discount_price, supplier_id, warranty_period,
           condition, is_featured, is_active)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          name.trim(), normalizedSku, barcode || null, brand.trim(), model.trim(), categoryId.value,
          description || null, short_description || null, decimalValues.purchase_cost.value,
          decimalValues.selling_price.value, decimalValues.discount_price.value,
          supplierId.value, warranty_period || null, condition,
          toFlag(is_featured), is_active === undefined ? 1 : toFlag(is_active),
        ]
      );
      productId = result.insertId;
      await conn.query(
        "INSERT INTO inventory (product_id, quantity_on_hand, quantity_reserved, cost_value, min_stock_level) VALUES (?, 0, 0, 0, ?)",
        [productId, minimumStock.value]
      );
      if (openingQuantity.value > 0) {
        await adjustOnHand(conn, {
          productId,
          delta: openingQuantity.value,
          movementType: "Manual Adjustment",
          reason: "Opening stock recorded during product creation",
          referenceType: "product",
          referenceId: productId,
          userId: req.user.id,
          unitCost: decimalValues.purchase_cost.value,
          sourceType: "OPENING",
        });
      }

      for (let i = 0; i < (req.files || []).length; i++) {
        await conn.query(
          "INSERT INTO product_images (product_id, image_url, is_primary, sort_order) VALUES (?, ?, ?, ?)",
          [productId, `/uploads/${path.basename(req.files[i].path)}`, i === 0 ? 1 : 0, i]
        );
      }

      for (const [key, value] of Object.entries(specifications)) {
        await conn.query(
          "INSERT INTO product_specifications (product_id, spec_key, spec_value) VALUES (?, ?, ?)",
          [productId, key, String(value)]
        );
      }
      await conn.query(
        "INSERT INTO audit_logs (user_id, action, entity_type, entity_id, new_values, ip_address) VALUES (?, ?, ?, ?, ?, ?)",
        [req.user.id, "create", "products", productId, JSON.stringify(req.body), req.ip]
      );
    });

    return success(res, { id: productId }, "Product created", 201);
  } catch (err) { next(err); }
};

const productUpdate = async (req, res, next) => {
  try {
    const fields = {};
    const decimalFields = ["purchase_cost", "selling_price", "discount_price"];
    const allowed = [
      "name", "sku", "barcode", "brand", "model", "category_id", "description",
      "short_description", "purchase_cost", "selling_price", "discount_price",
      "supplier_id", "warranty_period", "condition", "is_featured", "is_active",
    ];
    for (const field of allowed) {
      if (req.body[field] !== undefined) {
        if (decimalFields.includes(field)) {
          const parsed = parseProductDecimal(field, req.body[field]);
          if (parsed.error) return error(res, parsed.error, 400);
          fields[field] = parsed.value;
        } else if (field === "category_id") {
          const parsed = parseNonNegativeInteger("Category", req.body[field]);
          if (parsed.error || parsed.value === 0) {
            return error(res, "Select a valid product category", 400);
          }
          fields[field] = parsed.value;
        } else if (field === "supplier_id") {
          if (req.body[field] === "" || req.body[field] === null) {
            fields[field] = null;
          } else {
            const parsed = parseNonNegativeInteger("Supplier", req.body[field]);
            if (parsed.error || parsed.value === 0) {
              return error(res, "Select a valid supplier", 400);
            }
            fields[field] = parsed.value;
          }
        } else {
          fields[field] = field === "is_featured" || field === "is_active"
            ? toFlag(req.body[field])
            : field === "sku"
              ? String(req.body[field] || "").trim() || null
              : req.body[field];
        }
      }
    }
    const specifications = parseSpecifications(req.body.specifications);

    await transaction(async (conn) => {
      const [products] = await conn.query("SELECT id FROM products WHERE id = ? FOR UPDATE", [req.params.id]);
      if (!products.length) throw Object.assign(new Error("Product not found"), { statusCode: 404 });

      if (Object.keys(fields).length) {
        const set = Object.keys(fields).map((field) => `${field} = ?`).join(", ");
        await conn.query(`UPDATE products SET ${set} WHERE id = ?`, [...Object.values(fields), req.params.id]);
      }

      if (req.files && req.files.length) {
        const [existing] = await conn.query(
          "SELECT COALESCE(MAX(sort_order), -1) as max_order, COUNT(*) as image_count FROM product_images WHERE product_id = ?",
          [req.params.id]
        );
        for (let i = 0; i < req.files.length; i++) {
          await conn.query(
            "INSERT INTO product_images (product_id, image_url, is_primary, sort_order) VALUES (?, ?, ?, ?)",
            [req.params.id, `/uploads/${path.basename(req.files[i].path)}`, existing[0].image_count === 0 && i === 0 ? 1 : 0, Number(existing[0].max_order) + i + 1]
          );
        }
      }

      if (specifications !== null) {
        await conn.query("DELETE FROM product_specifications WHERE product_id = ?", [req.params.id]);
        for (const [key, value] of Object.entries(specifications)) {
          await conn.query(
            "INSERT INTO product_specifications (product_id, spec_key, spec_value) VALUES (?, ?, ?)",
            [req.params.id, key, String(value)]
          );
        }
      }
      await conn.query(
        "INSERT INTO audit_logs (user_id, action, entity_type, entity_id, new_values, ip_address) VALUES (?, ?, ?, ?, ?, ?)",
        [req.user.id, "update", "products", req.params.id, JSON.stringify(req.body), req.ip]
      );
    });

    return success(res, null, "Product updated");
  } catch (err) { next(err); }
};

const productRemoveImage = async (req, res, next) => {
  try {
    await query("DELETE FROM product_images WHERE id = ? AND product_id = ?", [req.params.imageId, req.params.id]);
    return success(res, null, "Image removed");
  } catch (err) { next(err); }
};

const productDelete = async (req, res, next) => {
  try {
    const [refs] = await query(
      `SELECT
        (SELECT COUNT(*) FROM order_items WHERE product_id = ?) +
        (SELECT COUNT(*) FROM sale_items WHERE product_id = ?) +
        (SELECT COUNT(*) FROM purchase_items WHERE product_id = ?) +
        (SELECT COUNT(*) FROM inventory_movements WHERE product_id = ?) as count`,
      [req.params.id, req.params.id, req.params.id, req.params.id]
    );
    if (Number(refs[0].count) > 0) return error(res, "Product has stock or transaction history. Archive it instead.", 409);
    await query("DELETE FROM products WHERE id = ?", [req.params.id]);
    await query("INSERT INTO audit_logs (user_id, action, entity_type, entity_id, ip_address) VALUES (?, ?, ?, ?, ?)", [req.user.id, "delete", "products", req.params.id, req.ip]);
    return success(res, null, "Product deleted");
  } catch (err) { next(err); }
};

const productToggleStatus = async (req, res, next) => {
  try {
    const isActive = req.body.is_active ?? req.query.is_active;
    if (isActive === undefined) return error(res, "is_active is required", 400);
    await query("UPDATE products SET is_active = ? WHERE id = ?", [toFlag(isActive), req.params.id]);
    return success(res, null, "Status updated");
  } catch (err) { next(err); }
};

module.exports = {
  productList, productPublicList, productGet, productCreate, productUpdate,
  productRemoveImage, productDelete, productToggleStatus
};
