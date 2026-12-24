const router = require("express").Router();
const { authenticate, authorizePermission } = require("../middleware/auth");
const { upload, memoryUpload } = require("../middleware/upload");
const {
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
} = require("../controllers/homepageController");

// ============ PUBLIC ============
router.get("/public", homepagePublic);
router.get("/public/hero-banner", homepageHeroBanner);

// ============ ADMIN: Settings ============
router.get("/settings", authenticate, authorizePermission("manage_homepage"), settingsList);
router.put("/settings/:key", authenticate, authorizePermission("manage_homepage"), settingsUpdate);

// ============ ADMIN: Sections ============
router.get("/sections", authenticate, authorizePermission("manage_homepage"), sectionsList);
router.put("/sections/:id", authenticate, authorizePermission("manage_homepage"), sectionUpdate);
router.put("/sections/reorder", authenticate, authorizePermission("manage_homepage"), sectionsReorder);

// ============ ADMIN: Section Items ============
router.get("/sections/:sectionId/items", authenticate, authorizePermission("manage_homepage"), sectionItemsList);
router.post("/sections/:sectionId/items", authenticate, authorizePermission("manage_homepage"), sectionItemCreate);
router.put("/sections/items/:id", authenticate, authorizePermission("manage_homepage"), sectionItemUpdate);
router.delete("/sections/items/:id", authenticate, authorizePermission("manage_homepage"), sectionItemDelete);

// ============ ADMIN: Banners ============
router.get("/banners", authenticate, authorizePermission("manage_homepage"), bannersList);
router.post("/banners", authenticate, authorizePermission("manage_homepage"), upload.single("image"), bannerCreate);
router.put("/banners/:id", authenticate, authorizePermission("manage_homepage"), bannerUpdate);
router.delete("/banners/:id", authenticate, authorizePermission("manage_homepage"), bannerDelete);

// ============ ADMIN: Testimonials ============
router.get("/testimonials", authenticate, authorizePermission("manage_homepage"), testimonialsList);
router.post("/testimonials", authenticate, authorizePermission("manage_homepage"), testimonialCreate);
router.put("/testimonials/:id", authenticate, authorizePermission("manage_homepage"), testimonialUpdate);
router.delete("/testimonials/:id", authenticate, authorizePermission("manage_homepage"), testimonialDelete);

// ============ ADMIN: Trust Items ============
router.get("/trust-items", authenticate, authorizePermission("manage_homepage"), trustItemsList);
router.put("/trust-items/:id", authenticate, authorizePermission("manage_homepage"), trustItemUpdate);

// ============ ADMIN: Media ============
router.get("/media", authenticate, authorizePermission("manage_homepage"), mediaList);
router.post("/media", authenticate, authorizePermission("manage_homepage"), memoryUpload.single("image"), mediaUpload);
router.delete("/media/:id", authenticate, authorizePermission("manage_homepage"), mediaDelete);

// ============ ADMIN: Publication ============
router.get("/publication", authenticate, authorizePermission("manage_homepage"), publicationStatus);
router.post("/publish", authenticate, authorizePermission("manage_homepage"), publishChanges);
router.post("/draft", authenticate, authorizePermission("manage_homepage"), saveDraft);

module.exports = router;
