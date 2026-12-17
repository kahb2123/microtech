const { query } = require("../config/db");
const { success, error } = require("../utils/apiResponse");

const categoryList = async (req, res, next) => {
  try {
    const [rows] = await query("SELECT * FROM categories ORDER BY name ASC");
    return success(res, rows);
  } catch (err) { next(err); }
};

const categoryCreate = async (req, res, next) => {
  try {
    const { name, description, slug, is_active } = req.body;
    const [result] = await query("INSERT INTO categories (name, description, slug, is_active) VALUES (?, ?, ?, ?)",
      [name, description, slug, is_active === "true" ? 1 : 0]);
    return success(res, { id: result.insertId }, "Category created", 201);
  } catch (err) { next(err); }
};

const categoryUpdate = async (req, res, next) => {
  try {
    const fields = {};
    for (const f of ["name","description","slug","is_active"]) {
      if (req.body[f] !== undefined) fields[f] = f === "is_active" ? (req.body[f] === "true" ? 1 : 0) : req.body[f];
    }
    if (Object.keys(fields).length) {
      const set = Object.keys(fields).map(k => `${k} = ?`).join(", ");
      await query(`UPDATE categories SET ${set} WHERE id = ?`, [...Object.values(fields), req.params.id]);
    }
    return success(res, null, "Category updated");
  } catch (err) { next(err); }
};

const categoryDelete = async (req, res, next) => {
  try {
    const [refs] = await query("SELECT COUNT(*) as c FROM products WHERE category_id = ?", [req.params.id]);
    if (parseInt(refs[0].c) > 0) return error(res, "Category has products", 400);
    await query("DELETE FROM categories WHERE id = ?", [req.params.id]);
    return success(res, null, "Category deleted");
  } catch (err) { next(err); }
};

module.exports = { categoryList, categoryCreate, categoryUpdate, categoryDelete };
