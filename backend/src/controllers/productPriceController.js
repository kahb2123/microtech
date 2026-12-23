const { randomUUID } = require("crypto");
const { query, transaction } = require("../config/db");
const { success, error } = require("../utils/apiResponse");

const methods = new Set([
  "increase_percentage",
  "decrease_percentage",
  "increase_fixed",
  "decrease_fixed",
  "set_price",
]);
const maximumPriceCents = 999999999999999;

const parseMoney = (value, label, allowZero = true) => {
  const normalized = String(value ?? "").trim();
  if (!/^\d+(?:\.\d{1,2})?$/.test(normalized)) {
    return { error: `${label} must be a non-negative number with up to 2 decimal places` };
  }
  const cents = Math.round(Number(normalized) * 100);
  if (!Number.isSafeInteger(cents) || cents > maximumPriceCents || (!allowZero && cents === 0)) {
    return { error: `${label} is outside the supported range` };
  }
  return { cents };
};

const parseAdjustment = (adjustment) => {
  if (!adjustment || !methods.has(adjustment.method)) {
    return { error: "Select a valid price adjustment method" };
  }
  const percentage = adjustment.method.endsWith("_percentage");
  const parsed = parseMoney(adjustment.value, percentage ? "Percentage" : "Adjustment value", adjustment.method === "set_price");
  if (parsed.error) return parsed;
  if (percentage && parsed.cents > 1000000) {
    return { error: "Percentage must not exceed 10000" };
  }
  if (adjustment.method === "decrease_percentage" && parsed.cents > 10000) {
    return { error: "Decrease percentage must not exceed 100" };
  }
  return { method: adjustment.method, cents: parsed.cents };
};

const priceAfterAdjustment = (price, adjustment) => {
  const currentCents = Math.round(Number(price) * 100);
  let newCents;
  switch (adjustment.method) {
    case "increase_percentage":
      newCents = Math.round(currentCents * (10000 + adjustment.cents) / 10000);
      break;
    case "decrease_percentage":
      newCents = Math.round(currentCents * (10000 - adjustment.cents) / 10000);
      break;
    case "increase_fixed":
      newCents = currentCents + adjustment.cents;
      break;
    case "decrease_fixed":
      newCents = currentCents - adjustment.cents;
      break;
    case "set_price":
      newCents = adjustment.cents;
      break;
    default:
      throw Object.assign(new Error("Select a valid price adjustment method"), { statusCode: 400 });
  }
  if (!Number.isSafeInteger(newCents) || newCents < 0 || newCents > maximumPriceCents) {
    throw Object.assign(new Error("The adjustment would produce a price outside the supported range"), { statusCode: 400 });
  }
  return (newCents / 100).toFixed(2);
};

const parseSelection = (selection) => {
  if (!selection || !["all", "category", "brand", "price_range", "individual"].includes(selection.type)) {
    return { error: "Select a valid product selection" };
  }
  if (selection.type === "category" && !/^\d+$/.test(String(selection.categoryId || ""))) {
    return { error: "Select a category" };
  }
  if (selection.type === "brand" && (typeof selection.brand !== "string" || !selection.brand.trim())) {
    return { error: "Select a brand" };
  }
  if (selection.type === "price_range") {
    const min = parseMoney(selection.minPrice, "Minimum price");
    const max = parseMoney(selection.maxPrice, "Maximum price");
    if (min.error || max.error) return { error: min.error || max.error };
    if (min.cents > max.cents) return { error: "Minimum price cannot exceed maximum price" };
  }
  if (selection.type === "individual") {
    if (!Array.isArray(selection.productIds) || !selection.productIds.length) {
      return { error: "Select at least one product" };
    }
    if (selection.productIds.length > 10000) return { error: "Select no more than 10000 products at a time" };
    const ids = selection.productIds.map(Number);
    if (ids.some((id) => !Number.isSafeInteger(id) || id <= 0) || new Set(ids).size !== ids.length) {
      return { error: "Selected product IDs are invalid" };
    }
    return { type: selection.type, productIds: ids };
  }
  return {
    type: selection.type,
    categoryId: selection.categoryId,
    brand: selection.brand,
    minPrice: selection.minPrice,
    maxPrice: selection.maxPrice,
  };
};

const loadSelectedProducts = async (conn, selection, lock = false) => {
  const where = ["p.is_active = 1"];
  const params = [];
  if (selection.type === "category") {
    where.push("p.category_id = ?");
    params.push(selection.categoryId);
  } else if (selection.type === "brand") {
    where.push("p.brand = ?");
    params.push(selection.brand);
  } else if (selection.type === "price_range") {
    where.push("p.selling_price >= ? AND p.selling_price <= ?");
    params.push(selection.minPrice, selection.maxPrice);
  } else if (selection.type === "individual") {
    where.push(`p.id IN (${selection.productIds.map(() => "?").join(",")})`);
    params.push(...selection.productIds);
  }
  const [products] = await conn.query(
    `SELECT p.id, COALESCE(NULLIF(p.name, ''), CONCAT_WS(' ', p.brand, p.model)) AS name,
            p.sku, p.selling_price, p.brand, p.category_id,
            (SELECT pi.image_url FROM product_images pi WHERE pi.product_id = p.id
             ORDER BY pi.is_primary DESC, pi.sort_order ASC, pi.id ASC LIMIT 1) AS image_url
     FROM products p
     WHERE ${where.join(" AND ")}
     ORDER BY p.id ASC${lock ? " FOR UPDATE" : ""}`,
    params
  );
  return products;
};

const validateExpectedPrices = (products, expectedPrices) => {
  if (!Array.isArray(expectedPrices) || expectedPrices.length !== products.length ||
      expectedPrices.some((item) => !item || !Number.isSafeInteger(Number(item.productId)) || item.productId === undefined)) {
    throw Object.assign(new Error("Products changed since preview. Preview the changes again."), { statusCode: 409 });
  }
  const expected = new Map(expectedPrices.map((item) => [Number(item.productId), Number(item.currentPrice)]));
  if (expected.size !== products.length || products.some((product) => expected.get(Number(product.id)) !== Number(product.selling_price))) {
    throw Object.assign(new Error("Products changed since preview. Preview the changes again."), { statusCode: 409 });
  }
};

const productPriceOptions = async (req, res, next) => {
  try {
    const [brands] = await query(
      "SELECT DISTINCT brand FROM products WHERE is_active = 1 AND brand IS NOT NULL AND brand <> '' ORDER BY brand ASC"
    );
    return success(res, { brands: brands.map((row) => row.brand) });
  } catch (err) { next(err); }
};

const productPriceCandidates = async (req, res, next) => {
  try {
    const search = String(req.query.search || "").trim();
    const page = Math.max(1, Math.min(100000, parseInt(req.query.page, 10) || 1));
    const offset = (page - 1) * 100;
    const pattern = `%${search}%`;
    const [products] = await query(
      `SELECT p.id, COALESCE(NULLIF(p.name, ''), CONCAT_WS(' ', p.brand, p.model)) AS name,
              p.sku, p.selling_price, p.brand,
              (SELECT pi.image_url FROM product_images pi WHERE pi.product_id = p.id
               ORDER BY pi.is_primary DESC, pi.sort_order ASC, pi.id ASC LIMIT 1) AS image_url
       FROM products p
       WHERE p.is_active = 1 AND (
         ? = '' OR COALESCE(NULLIF(p.name, ''), CONCAT_WS(' ', p.brand, p.model)) LIKE ?
         OR p.sku LIKE ? OR p.brand LIKE ?
       )
       ORDER BY p.name ASC, p.id ASC
       LIMIT 101 OFFSET ?`,
      [search, pattern, pattern, pattern, offset]
    );
    return success(res, { products: products.slice(0, 100), page, hasMore: products.length > 100 });
  } catch (err) { next(err); }
};

const productPricePreview = async (req, res, next) => {
  try {
    const selection = parseSelection(req.body.selection);
    if (selection.error) return error(res, selection.error, 400);
    const adjustment = parseAdjustment(req.body.adjustment);
    if (adjustment.error) return error(res, adjustment.error, 400);

    const products = await loadSelectedProducts({ query }, selection);
    if (!products.length) return error(res, "No active products match this selection", 404);
    const rows = products.map((product) => ({
      ...product,
      new_price: priceAfterAdjustment(product.selling_price, adjustment),
    }));
    return success(res, rows);
  } catch (err) { next(err); }
};

const applyBulkPriceChanges = async (req, res, next) => {
  try {
    const productIds = req.body.productIds;
    if (!Array.isArray(productIds) || !productIds.length || productIds.length > 10000) {
      return error(res, "Preview and select valid products before applying changes", 400);
    }
    const ids = productIds.map(Number);
    if (ids.some((id) => !Number.isSafeInteger(id) || id <= 0) || new Set(ids).size !== ids.length) {
      return error(res, "Selected product IDs are invalid", 400);
    }
    const adjustment = parseAdjustment(req.body.adjustment);
    if (adjustment.error) return error(res, adjustment.error, 400);

    const batchRef = randomUUID();
    await transaction(async (conn) => {
      const placeholders = ids.map(() => "?").join(",");
      const [products] = await conn.query(
        `SELECT id, selling_price FROM products WHERE id IN (${placeholders}) AND is_active = 1 ORDER BY id ASC FOR UPDATE`,
        ids
      );
      if (products.length !== ids.length) {
        throw Object.assign(new Error("One or more selected products are no longer active. Preview the changes again."), { statusCode: 409 });
      }
      validateExpectedPrices(products, req.body.expectedPrices);

      for (const product of products) {
        const previousPrice = Number(product.selling_price).toFixed(2);
        const newPrice = priceAfterAdjustment(previousPrice, adjustment);
        await conn.query("UPDATE products SET selling_price = ? WHERE id = ?", [newPrice, product.id]);
        await conn.query(
          `INSERT INTO product_price_history
             (batch_ref, product_id, previous_price, new_price, adjustment_method, adjustment_value, user_id)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [batchRef, product.id, previousPrice, newPrice, adjustment.method, (adjustment.cents / 100).toFixed(2), req.user.id]
        );
      }
      await conn.query(
        "INSERT INTO audit_logs (user_id, action, entity_type, entity_id, new_values, ip_address) VALUES (?, ?, ?, ?, ?, ?)",
        [req.user.id, "bulk_price_update", "products", null, JSON.stringify({ batch_ref: batchRef, count: products.length, method: adjustment.method, value: (adjustment.cents / 100).toFixed(2) }), req.ip]
      );
    });

    return success(res, { batch_ref: batchRef, count: ids.length }, "Bulk prices updated");
  } catch (err) { next(err); }
};

const productPriceHistory = async (req, res, next) => {
  try {
    const [rows] = await query(
      `SELECT h.id, h.batch_ref, h.rollback_of_batch_ref, h.product_id,
              COALESCE(NULLIF(p.name, ''), CONCAT_WS(' ', p.brand, p.model)) AS product_name,
              p.sku, h.previous_price, h.new_price, h.adjustment_method, h.adjustment_value,
              h.user_id, CONCAT_WS(' ', u.first_name, u.last_name) AS administrator,
              h.created_at,
              EXISTS (SELECT 1 FROM product_price_history rb
                      WHERE rb.rollback_of_batch_ref = h.batch_ref) AS is_rolled_back
       FROM product_price_history h
       LEFT JOIN products p ON p.id = h.product_id
       LEFT JOIN users u ON u.id = h.user_id
       ORDER BY h.created_at DESC, h.id DESC
       LIMIT 500`
    );
    return success(res, rows);
  } catch (err) { next(err); }
};

const rollbackBulkPriceBatch = async (req, res, next) => {
  try {
    const batchRef = String(req.params.batchRef || "");
    if (!/^[0-9a-f-]{36}$/i.test(batchRef)) return error(res, "Invalid batch reference", 400);
    const rollbackBatchRef = randomUUID();

    await transaction(async (conn) => {
      const [existingRollback] = await conn.query(
        "SELECT id FROM product_price_history WHERE rollback_of_batch_ref = ? LIMIT 1 FOR UPDATE",
        [batchRef]
      );
      if (existingRollback.length) {
        throw Object.assign(new Error("This batch has already been rolled back"), { statusCode: 409 });
      }
      const [history] = await conn.query(
        `SELECT id, product_id, previous_price, new_price, adjustment_method, adjustment_value
         FROM product_price_history WHERE batch_ref = ? ORDER BY product_id ASC FOR UPDATE`,
        [batchRef]
      );
      if (!history.length || history.some((row) => row.adjustment_method === "rollback")) {
        throw Object.assign(new Error("This batch cannot be rolled back"), { statusCode: 400 });
      }
      const ids = history.map((row) => row.product_id);
      const [products] = await conn.query(
        `SELECT id, selling_price FROM products WHERE id IN (${ids.map(() => "?").join(",")}) ORDER BY id ASC FOR UPDATE`,
        ids
      );
      const currentById = new Map(products.map((product) => [Number(product.id), Number(product.selling_price)]));
      if (products.length !== history.length || history.some((row) => currentById.get(Number(row.product_id)) !== Number(row.new_price))) {
        throw Object.assign(new Error("Prices have changed since this batch. It cannot be rolled back safely."), { statusCode: 409 });
      }

      for (const row of history) {
        await conn.query("UPDATE products SET selling_price = ? WHERE id = ?", [row.previous_price, row.product_id]);
        await conn.query(
          `INSERT INTO product_price_history
             (batch_ref, rollback_of_batch_ref, product_id, previous_price, new_price,
              adjustment_method, adjustment_value, user_id)
           VALUES (?, ?, ?, ?, ?, 'rollback', 0, ?)`,
          [rollbackBatchRef, batchRef, row.product_id, row.new_price, row.previous_price, req.user.id]
        );
      }
      await conn.query(
        "INSERT INTO audit_logs (user_id, action, entity_type, entity_id, new_values, ip_address) VALUES (?, ?, ?, ?, ?, ?)",
        [req.user.id, "bulk_price_rollback", "products", null, JSON.stringify({ batch_ref: batchRef, rollback_batch_ref: rollbackBatchRef, count: history.length }), req.ip]
      );
    });

    return success(res, { batch_ref: rollbackBatchRef, rollback_of_batch_ref: batchRef }, "Bulk price changes rolled back");
  } catch (err) { next(err); }
};

module.exports = {
  productPriceOptions,
  productPriceCandidates,
  productPricePreview,
  applyBulkPriceChanges,
  productPriceHistory,
  rollbackBulkPriceBatch,
};
