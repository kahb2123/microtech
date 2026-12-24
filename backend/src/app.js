const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const path = require("path");
const { errorHandler } = require("./middleware/errorHandler");
const config = require("./config/env");

const authRoutes = require("./routes/authRoutes");
const dashboardRoutes = require("./routes/dashboardRoutes");
const productRoutes = require("./routes/productRoutes");
const categoryRoutes = require("./routes/categoryRoutes");
const orderRoutes = require("./routes/orderRoutes");
const inventoryRoutes = require("./routes/inventoryRoutes");
const purchaseRoutes = require("./routes/purchaseRoutes");
const saleRoutes = require("./routes/saleRoutes");
const customerRoutes = require("./routes/customerRoutes");
const supplierRoutes = require("./routes/supplierRoutes");
const financeRoutes = require("./routes/financeRoutes");
const reportRoutes = require("./routes/reportRoutes");
const contactRoutes = require("./routes/contactRoutes");
const serviceRequestRoutes = require("./routes/serviceRequestRoutes");
const staffRoutes = require("./routes/staffRoutes");
const roleRoutes = require("./routes/roleRoutes");
const notificationRoutes = require("./routes/notificationRoutes");
const auditLogRoutes = require("./routes/auditLogRoutes");
const homepageRoutes = require("./routes/homepageRoutes");
const posRoutes = require("./routes/posRoutes");

const app = express();
const uploadDirectory = path.resolve(__dirname, "..", config.UPLOAD_DIR);
const missingImagePlaceholder = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 480"><rect width="640" height="480" fill="#f1f5f9"/><g fill="none" stroke="#94a3b8" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"><rect x="176" y="130" width="288" height="190" rx="14"/><path d="M136 365h368l-28-45H164z"/></g><text x="320" y="425" text-anchor="middle" fill="#64748b" font-family="Arial,sans-serif" font-size="24">Image unavailable</text></svg>`;
const uploadAllowedOrigins = new Set([
  ...config.CORS_ORIGINS,
  "https://microtech-phi.vercel.app",
]);
const normalizeOrigin = (origin) => {
  try {
    return new URL(origin).origin;
  } catch {
    return "";
  }
};

app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" },
}));
app.use(cors({
  origin: (origin, callback) => {
    const normalizedOrigin = origin ? normalizeOrigin(origin) : "";
    if (origin && !normalizedOrigin) return callback(null, false);
    const allowed = !origin ||
      config.CORS_ORIGINS.includes("*") ||
      config.CORS_ORIGINS.includes(normalizedOrigin);
    callback(null, allowed);
  },
  credentials: true,
}));
app.use(morgan("dev"));
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

app.use("/uploads", (req, res, next) => {
  res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
  const origin = req.get("Origin");
  const normalizedOrigin = origin ? normalizeOrigin(origin) : "";
  if (!origin) {
    res.setHeader("Access-Control-Allow-Origin", "*");
  } else if (normalizedOrigin &&
      (uploadAllowedOrigins.has("*") || uploadAllowedOrigins.has(normalizedOrigin))) {
    res.setHeader("Access-Control-Allow-Origin", normalizedOrigin);
    res.vary("Origin");
  }
  next();
});
app.use("/uploads", express.static(uploadDirectory, { maxAge: "1y", immutable: true }));
app.use("/uploads", (req, res, next) => {
  if (req.method !== "GET" && req.method !== "HEAD") return next();
  if (!/\.(?:avif|gif|jpe?g|png|svg|webp)$/i.test(req.path)) return next();
  return res.type("image/svg+xml").send(missingImagePlaceholder);
});

app.get("/health", (req, res) => res.json({ status: "ok" }));

app.use("/api/auth", authRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/products", productRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/inventory", inventoryRoutes);
app.use("/api/purchases", purchaseRoutes);
app.use("/api/sales", saleRoutes);
app.use("/api/customers", customerRoutes);
app.use("/api/suppliers", supplierRoutes);
app.use("/api/finance", financeRoutes);
app.use("/api/reports", reportRoutes);
app.use("/api/contacts", contactRoutes);
app.use("/api/service-requests", serviceRequestRoutes);
app.use("/api/staff", staffRoutes);
app.use("/api/roles", roleRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/audit-logs", auditLogRoutes);
app.use("/api/homepage", homepageRoutes);
app.use("/api/pos", posRoutes);

app.use((req, res) => res.status(404).json({ success: false, message: "Route not found" }));
app.use(errorHandler);

module.exports = app;
