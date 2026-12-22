const { query } = require("../config/db");
const { success, error } = require("../utils/apiResponse");
const path = require("path");

const toFlag = (value) => value === true || value === 1 || value === "1" || value === "true" ? 1 : 0;
const getUploadedImageUrl = (file) => file ? `/uploads/${path.basename(file.filename)}` : null;

const categoryList = async (req, res, next) => {
  try {
    const [rows] = await query("SELECT * FROM categories ORDER BY name ASC");
    return success(res, rows);
  } catch (err) { next(err); }
};

const categoryCreate = async (req, res, next) => {
  try {
    const { name, description, slug, is_active } = req.body;
    if (!name || !slug) return error(res, "Name and slug are required", 400);
    const [result] = await query(
      "INSERT INTO categories (name, description, slug, image_url, is_active) VALUES (?, ?, ?, ?, ?)",
      [name.trim(), description || null, slug.trim(), getUploadedImageUrl(req.file), toFlag(is_active === undefined ? true : is_active)]
    );
    return success(res, { id: result.insertId }, "Category created", 201);
  } catch (err) { next(err); }
};

const categoryUpdate = async (req, res, next) => {
  try {
    const fields = {};
    for (const field of ["name", "description", "slug", "is_active"]) {
      if (req.body[field] !== undefined) {
        fields[field] = field === "is_active" ? toFlag(req.body[field]) : req.body[field];
      }
    }
    if (req.file) fields.image_url = getUploadedImageUrl(req.file);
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
