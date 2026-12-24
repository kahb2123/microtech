const { query, transaction } = require("../config/db");
const { success, error } = require("../utils/apiResponse");
const config = require("../config/env");
const { uploadImage, deleteImage } = require("../utils/cloudinary");
const { uploadDir } = require("../middleware/upload");
const fs = require("fs");
const path = require("path");

// Helper: normalize API response data shape
const normalize = (res) => res.data?.data?.data || res.data?.data || res.data || [];

// ============ PUBLIC: Get all published homepage content ============
const homepagePublic = async (req, res, next) => {
  try {
    const [settings] = await query(
      "SELECT setting_key, setting_value, setting_type, group_name, is_public FROM homepage_settings WHERE is_public = 1"
    );
    const settingsMap = {};
    settings.forEach((s) => { settingsMap[s.setting_key] = s; });

    const [sections] = await query(
      "SELECT * FROM homepage_sections WHERE is_visible = 1 AND is_enabled = 1 ORDER BY sort_order ASC, id ASC"
    );

    // Get items for each visible section
    const sectionIds = sections.map((s) => s.id);
    let itemsBySection = {};
    if (sectionIds.length) {
      const placeholders = sectionIds.map(() => "?").join(",");
      const [items] = await query(
        `SELECT * FROM homepage_section_items WHERE section_id IN (${placeholders}) AND is_visible = 1 ORDER BY section_id, sort_order ASC, id ASC`,
        sectionIds
      );
      items.forEach((it) => {
        if (!itemsBySection[it.section_id]) itemsBySection[it.section_id] = [];
        itemsBySection[it.section_id].push(it);
      });
    }

    // Enrich items with related data
    for (const section of sections) {
      const items = itemsBySection[section.id] || [];
      for (const item of items) {
        if (item.item_type === "product" && item.reference_id) {
          const [prod] = await query(
            `SELECT p.id, p.name, p.brand, p.model, p.selling_price, p.discount_price, p.available_quantity, p.stock_quantity,
                    p.is_active, p.category_id, c.name as category_name
             FROM products p LEFT JOIN categories c ON c.id = p.category_id WHERE p.id = ?`,
            [item.reference_id]
          );
          if (prod.length) {
            item.product = prod[0];
            const [imgs] = await query("SELECT image_url FROM product_images WHERE product_id = ? ORDER BY is_primary DESC, sort_order ASC LIMIT 1", [item.reference_id]);
            if (imgs.length) item.product.main_image = imgs[0].image_url;
          }
        } else if (item.item_type === "category" && item.reference_id) {
          const [cat] = await query("SELECT id, name, slug, description, image_url FROM categories WHERE id = ?", [item.reference_id]);
          if (cat.length) item.category = cat[0];
        } else if (item.item_type === "service" && item.reference_id) {
          const [svc] = await query("SELECT id, name, description FROM service_requests WHERE id = ? LIMIT 1", [item.reference_id]);
          if (svc.length) item.service = svc[0];
        }
      }
      section.items = items;
    }

    // Banners (active, not expired)
    const now = new Date().toISOString().slice(0, 19).replace("T", " ");
    const [banners] = await query(
      "SELECT * FROM homepage_banners WHERE is_active = 1 AND (start_date IS NULL OR start_date <= ?) AND (end_date IS NULL OR end_date >= ?) ORDER BY sort_order ASC, id ASC",
      [now, now]
    );

    // Testimonials (approved only)
    const [testimonials] = await query(
      "SELECT * FROM homepage_testimonials WHERE is_approved = 1 ORDER BY sort_order ASC, id ASC"
    );

    // Trust items (visible)
    const [trustItems] = await query(
      "SELECT * FROM homepage_trust_items WHERE is_visible = 1 ORDER BY sort_order ASC, id ASC"
    );

    // Footer settings
    const footerKeys = ["site_name","site_tagline","site_description","site_logo","site_phone","site_address","site_telegram","site_tiktok","site_copyright"];
    const footer = {};
    footerKeys.forEach((k) => { if (settingsMap[k]) footer[k] = settingsMap[k].setting_value; });

    return success(res, {
      settings: settingsMap,
      sections,
      banners,
      testimonials,
      trust_items: trustItems,
      footer,
    });
  } catch (err) { next(err); }
};

const homepageHeroBanner = async (req, res, next) => {
  try {
    const now = new Date().toISOString().slice(0, 19).replace("T", " ");
    const [[settings], [heroItems], [banners]] = await Promise.all([
      query(
        `SELECT setting_key, setting_value
         FROM homepage_settings
         WHERE is_public = 1 AND setting_key IN ('hero_image_url', 'hero_mobile_image_url')`
      ),
      query(
        `SELECT item.custom_image_url
         FROM homepage_section_items item
         JOIN homepage_sections section ON section.id = item.section_id
         WHERE section.section_key = 'hero'
           AND section.is_visible = 1 AND section.is_enabled = 1
           AND item.item_type = 'banner' AND item.is_visible = 1
           AND item.custom_image_url IS NOT NULL AND item.custom_image_url <> ''
         ORDER BY item.sort_order ASC, item.id ASC
         LIMIT 1`
      ),
      query(
        `SELECT desktop_image_url, mobile_image_url
         FROM homepage_banners
         WHERE is_active = 1
           AND (start_date IS NULL OR start_date <= ?)
           AND (end_date IS NULL OR end_date >= ?)
         ORDER BY sort_order ASC, id ASC
         LIMIT 1`,
        [now, now]
      ),
    ]);
    const settingsMap = Object.fromEntries(settings.map((setting) => [setting.setting_key, setting.setting_value]));

    const promotionalBanner = banners[0] || {};
    const configuredImage = heroItems[0]?.custom_image_url || settingsMap.hero_image_url || "";
    const desktopImage = promotionalBanner.desktop_image_url || configuredImage || promotionalBanner.mobile_image_url || "";
    const mobileImage = promotionalBanner.mobile_image_url || settingsMap.hero_mobile_image_url || desktopImage;

    res.set("Cache-Control", "public, max-age=30, stale-while-revalidate=120");
    return success(res, { desktop_image_url: desktopImage, mobile_image_url: mobileImage });
  } catch (err) { next(err); }
};

// ============ ADMIN: Settings ============
const settingsList = async (req, res, next) => {
  try {
    const [rows] = await query("SELECT * FROM homepage_settings ORDER BY group_name, setting_key");
    return success(res, rows);
  } catch (err) { next(err); }
};

const settingsUpdate = async (req, res, next) => {
  try {
    const { key } = req.params;
    const { setting_value, setting_type, is_public } = req.body;
    const [existing] = await query("SELECT id FROM homepage_settings WHERE setting_key = ?", [key]);
    if (!existing.length) return error(res, "Setting not found", 404);
    await query(
      "UPDATE homepage_settings SET setting_value = ?, setting_type = COALESCE(?, setting_type), is_public = COALESCE(?, is_public), updated_at = CURRENT_TIMESTAMP, updated_by = ? WHERE setting_key = ?",
      [setting_value, setting_type, is_public, req.user.id, key]
    );
    return success(res, null, "Setting updated");
  } catch (err) { next(err); }
};

// ============ ADMIN: Sections ============
const sectionsList = async (req, res, next) => {
  try {
    const [rows] = await query("SELECT * FROM homepage_sections ORDER BY sort_order ASC, id ASC");
    // Include item counts
    for (const s of rows) {
      const [cnt] = await query("SELECT COUNT(*) as c FROM homepage_section_items WHERE section_id = ?", [s.id]);
      s.item_count = cnt[0].c;
    }
    return success(res, rows);
  } catch (err) { next(err); }
};

const sectionUpdate = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { section_name, section_title, section_subtitle, sort_order, is_visible, is_enabled, display_limit } = req.body;
    await query(
      "UPDATE homepage_sections SET section_name = COALESCE(?, section_name), section_title = COALESCE(?, section_title), section_subtitle = COALESCE(?, section_subtitle), sort_order = COALESCE(?, sort_order), is_visible = COALESCE(?, is_visible), is_enabled = COALESCE(?, is_enabled), display_limit = COALESCE(?, display_limit), updated_at = CURRENT_TIMESTAMP, updated_by = ? WHERE id = ?",
      [section_name, section_title, section_subtitle, sort_order, is_visible, is_enabled, display_limit, req.user.id, id]
    );
    return success(res, null, "Section updated");
  } catch (err) { next(err); }
};

const sectionsReorder = async (req, res, next) => {
  try {
    const { order } = req.body; // array of { id, sort_order }
    if (!Array.isArray(order)) return error(res, "Order array required", 400);
    await transaction(async (conn) => {
      for (const o of order) {
        await conn.query("UPDATE homepage_sections SET sort_order = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?", [o.sort_order, o.id]);
      }
    });
    return success(res, null, "Sections reordered");
  } catch (err) {
    next(err);
  }
};

// ============ ADMIN: Section Items ============
const sectionItemsList = async (req, res, next) => {
  try {
    const { sectionId } = req.params;
    const [rows] = await query("SELECT * FROM homepage_section_items WHERE section_id = ? ORDER BY sort_order ASC, id ASC", [sectionId]);
    return success(res, rows);
  } catch (err) { next(err); }
};

const sectionItemCreate = async (req, res, next) => {
  try {
    const { sectionId } = req.params;
    const { item_type, reference_id, custom_title, custom_description, custom_image_url, custom_url, custom_button_text, sort_order, is_visible } = req.body;
    if (!item_type) return error(res, "item_type is required", 400);
    const [result] = await query(
      "INSERT INTO homepage_section_items (section_id, item_type, reference_id, custom_title, custom_description, custom_image_url, custom_url, custom_button_text, sort_order, is_visible) VALUES (?,?,?,?,?,?,?,?,?,?)",
      [sectionId, item_type, reference_id || null, custom_title || null, custom_description || null, custom_image_url || null, custom_url || null, custom_button_text || null, sort_order || 0, is_visible !== undefined ? is_visible : 1]
    );
    return success(res, { id: result.insertId }, "Item added", 201);
  } catch (err) { next(err); }
};

const sectionItemUpdate = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { item_type, reference_id, custom_title, custom_description, custom_image_url, custom_url, custom_button_text, sort_order, is_visible } = req.body;
    await query(
      "UPDATE homepage_section_items SET item_type = COALESCE(?, item_type), reference_id = COALESCE(?, reference_id), custom_title = COALESCE(?, custom_title), custom_description = COALESCE(?, custom_description), custom_image_url = COALESCE(?, custom_image_url), custom_url = COALESCE(?, custom_url), custom_button_text = COALESCE(?, custom_button_text), sort_order = COALESCE(?, sort_order), is_visible = COALESCE(?, is_visible), updated_at = CURRENT_TIMESTAMP WHERE id = ?",
      [item_type, reference_id, custom_title, custom_description, custom_image_url, custom_url, custom_button_text, sort_order, is_visible, id]
    );
    return success(res, null, "Item updated");
  } catch (err) { next(err); }
};

const sectionItemDelete = async (req, res, next) => {
  try {
    const { id } = req.params;
    await query("DELETE FROM homepage_section_items WHERE id = ?", [id]);
    return success(res, null, "Item deleted");
  } catch (err) { next(err); }
};

// ============ ADMIN: Banners ============
const bannersList = async (req, res, next) => {
  try {
    const [rows] = await query("SELECT * FROM homepage_banners ORDER BY sort_order ASC, id ASC");
    return success(res, rows);
  } catch (err) { next(err); }
};

const bannerCreate = async (req, res, next) => {
  try {
    const { banner_title, banner_subtitle, button_text, button_url, desktop_image_url, mobile_image_url, start_date, end_date, sort_order, is_active } = req.body;
    if (!banner_title) return error(res, "Banner title is required", 400);
    const [result] = await query(
      "INSERT INTO homepage_banners (banner_title, banner_subtitle, button_text, button_url, desktop_image_url, mobile_image_url, start_date, end_date, sort_order, is_active, created_by, updated_by) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)",
      [banner_title, banner_subtitle || null, button_text || null, button_url || null, desktop_image_url || null, mobile_image_url || null, start_date || null, end_date || null, sort_order || 0, is_active !== undefined ? is_active : 1, req.user.id, req.user.id]
    );
    return success(res, { id: result.insertId }, "Banner created", 201);
  } catch (err) { next(err); }
};

const bannerUpdate = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { banner_title, banner_subtitle, button_text, button_url, desktop_image_url, mobile_image_url, start_date, end_date, sort_order, is_active } = req.body;
    await query(
      "UPDATE homepage_banners SET banner_title = COALESCE(?, banner_title), banner_subtitle = COALESCE(?, banner_subtitle), button_text = COALESCE(?, button_text), button_url = COALESCE(?, button_url), desktop_image_url = COALESCE(?, desktop_image_url), mobile_image_url = COALESCE(?, mobile_image_url), start_date = COALESCE(?, start_date), end_date = COALESCE(?, end_date), sort_order = COALESCE(?, sort_order), is_active = COALESCE(?, is_active), updated_at = CURRENT_TIMESTAMP, updated_by = ? WHERE id = ?",
      [banner_title, banner_subtitle, button_text, button_url, desktop_image_url, mobile_image_url, start_date, end_date, sort_order, is_active, req.user.id, id]
    );
    return success(res, null, "Banner updated");
  } catch (err) { next(err); }
};

const bannerDelete = async (req, res, next) => {
  try {
    const { id } = req.params;
    await query("DELETE FROM homepage_banners WHERE id = ?", [id]);
    return success(res, null, "Banner deleted");
  } catch (err) { next(err); }
};

// ============ ADMIN: Testimonials ============
const testimonialsList = async (req, res, next) => {
  try {
    const [rows] = await query("SELECT * FROM homepage_testimonials ORDER BY sort_order ASC, id ASC");
    return success(res, rows);
  } catch (err) { next(err); }
};

const testimonialCreate = async (req, res, next) => {
  try {
    const { customer_name, customer_title, customer_image_url, rating, testimonial, is_approved, sort_order } = req.body;
    if (!customer_name || !testimonial) return error(res, "Customer name and testimonial are required", 400);
    const [result] = await query(
      "INSERT INTO homepage_testimonials (customer_name, customer_title, customer_image_url, rating, testimonial, is_approved, sort_order, created_by, updated_by) VALUES (?,?,?,?,?,?,?,?,?)",
      [customer_name, customer_title || null, customer_image_url || null, rating || 5, testimonial, is_approved !== undefined ? is_approved : 0, sort_order || 0, req.user.id, req.user.id]
    );
    return success(res, { id: result.insertId }, "Testimonial created", 201);
  } catch (err) { next(err); }
};

const testimonialUpdate = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { customer_name, customer_title, customer_image_url, rating, testimonial, is_approved, sort_order } = req.body;
    await query(
      "UPDATE homepage_testimonials SET customer_name = COALESCE(?, customer_name), customer_title = COALESCE(?, customer_title), customer_image_url = COALESCE(?, customer_image_url), rating = COALESCE(?, rating), testimonial = COALESCE(?, testimonial), is_approved = COALESCE(?, is_approved), sort_order = COALESCE(?, sort_order), updated_at = CURRENT_TIMESTAMP, updated_by = ? WHERE id = ?",
      [customer_name, customer_title, customer_image_url, rating, testimonial, is_approved, sort_order, req.user.id, id]
    );
    return success(res, null, "Testimonial updated");
  } catch (err) { next(err); }
};

const testimonialDelete = async (req, res, next) => {
  try {
    const { id } = req.params;
    await query("DELETE FROM homepage_testimonials WHERE id = ?", [id]);
    return success(res, null, "Testimonial deleted");
  } catch (err) { next(err); }
};

// ============ ADMIN: Trust Items ============
const trustItemsList = async (req, res, next) => {
  try {
    const [rows] = await query("SELECT * FROM homepage_trust_items ORDER BY sort_order ASC, id ASC");
    return success(res, rows);
  } catch (err) { next(err); }
};

const trustItemUpdate = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { icon_name, icon_image_url, title, description, sort_order, is_visible } = req.body;
    await query(
      "UPDATE homepage_trust_items SET icon_name = COALESCE(?, icon_name), icon_image_url = COALESCE(?, icon_image_url), title = COALESCE(?, title), description = COALESCE(?, description), sort_order = COALESCE(?, sort_order), is_visible = COALESCE(?, is_visible), updated_at = CURRENT_TIMESTAMP, updated_by = ? WHERE id = ?",
      [icon_name, icon_image_url, title, description, sort_order, is_visible, req.user.id, id]
    );
    return success(res, null, "Trust item updated");
  } catch (err) { next(err); }
};

// ============ ADMIN: Media Library ============
const mediaList = async (req, res, next) => {
  try {
    const [rows] = await query("SELECT * FROM homepage_media ORDER BY created_at DESC");
    return success(res, rows);
  } catch (err) { next(err); }
};

const mediaUpload = async (req, res, next) => {
  let uploadedImage;
  try {
    if (!req.file) return error(res, "No file uploaded", 400);
    if (!config.CLOUDINARY_CLOUD_NAME || !config.CLOUDINARY_API_KEY || !config.CLOUDINARY_API_SECRET) {
      return error(res, "Cloudinary image storage is not configured", 503);
    }

    const { alt_text } = req.body;
    uploadedImage = await uploadImage(req.file);

    const [result] = await query(
      "INSERT INTO homepage_media (file_name, original_name, file_url, file_type, file_size, alt_text, uploaded_by, usage_count) VALUES (?,?,?,?,?,?,?,0)",
      [uploadedImage.public_id, req.file.originalname, uploadedImage.secure_url, req.file.mimetype, req.file.size, alt_text || null, req.user.id]
    );
    return success(res, { id: result.insertId, file_url: uploadedImage.secure_url }, "Media uploaded", 201);
  } catch (err) {
    if (uploadedImage?.public_id) {
      try {
        await deleteImage(uploadedImage.public_id);
      } catch (cleanupError) {
        console.error("Failed to clean up uploaded homepage image", cleanupError);
      }
    }
    next(err);
  }
};

const mediaDelete = async (req, res, next) => {
  try {
    const { id } = req.params;
    const [media] = await query("SELECT file_name, file_url FROM homepage_media WHERE id = ?", [id]);
    if (!media.length) return error(res, "Media not found", 404);
    // Check usage
    const [usage] = await query(
      `SELECT
         (SELECT COUNT(*) FROM homepage_section_items WHERE custom_image_url = ? OR custom_image_url LIKE ?) +
         (SELECT COUNT(*) FROM homepage_banners WHERE desktop_image_url = ? OR mobile_image_url = ?) AS c`,
      [media[0].file_url, `%${media[0].file_url}%`, media[0].file_url, media[0].file_url]
    );
    if (usage[0].c > 0) return error(res, "Cannot delete media currently in use", 400);
    if (/^https:\/\/res\.cloudinary\.com\//i.test(media[0].file_url)) {
      await deleteImage(media[0].file_name);
    } else {
      try { fs.unlinkSync(path.join(uploadDir, path.basename(media[0].file_url))); } catch (e) {}
    }
    await query("DELETE FROM homepage_media WHERE id = ?", [id]);
    return success(res, null, "Media deleted");
  } catch (err) { next(err); }
};

// ============ ADMIN: Publication / Draft ============
const publicationStatus = async (req, res, next) => {
  try {
    const [rows] = await query("SELECT * FROM homepage_publications ORDER BY created_at DESC LIMIT 1");
    return success(res, rows[0] || { status: "draft" });
  } catch (err) { next(err); }
};

const publishChanges = async (req, res, next) => {
  try {
    const { change_summary } = req.body;
    let result;
    await transaction(async (conn) => {
      await conn.query("UPDATE homepage_publications SET status = 'draft'");
      [result] = await conn.query(
        "INSERT INTO homepage_publications (status, published_at, published_by, change_summary) VALUES ('published', CURRENT_TIMESTAMP, ?, ?)",
        [req.user.id, change_summary || null]
      );
    });
    return success(res, { id: result.insertId }, "Homepage published successfully");
  } catch (err) {
    next(err);
  }
};

const saveDraft = async (req, res, next) => {
  try {
    const { change_summary } = req.body;
    const [result] = await query(
      "INSERT INTO homepage_publications (status, change_summary) VALUES ('draft', ?)",
      [change_summary || null]
    );
    return success(res, { id: result.insertId }, "Draft saved");
  } catch (err) { next(err); }
};

module.exports = {
  // Public
  homepagePublic,
  homepageHeroBanner,
  // Settings
  settingsList, settingsUpdate,
  // Sections
  sectionsList, sectionUpdate, sectionsReorder,
  // Section items
  sectionItemsList, sectionItemCreate, sectionItemUpdate, sectionItemDelete,
  // Banners
  bannersList, bannerCreate, bannerUpdate, bannerDelete,
  // Testimonials
  testimonialsList, testimonialCreate, testimonialUpdate, testimonialDelete,
  // Trust items
  trustItemsList, trustItemUpdate,
  // Media
  mediaList, mediaUpload, mediaDelete,
  // Publication
  publicationStatus, publishChanges, saveDraft,
};
