require("dotenv").config();

const normalizeOrigin = (value) => {
  const origin = String(value || "").trim();
  if (!origin || origin === "*") return origin;
  try {
    return new URL(origin).origin;
  } catch {
    return origin.replace(/\/+$/, "");
  }
};

const configuredCorsOrigins = [
  ...(process.env.CORS_ORIGINS || "").split(","),
  process.env.FRONTEND_URL,
  process.env.CORS_ORIGIN,
].map(normalizeOrigin).filter(Boolean);

const required = ["DB_HOST", "DB_PORT", "DB_USER", "DB_PASSWORD", "DB_NAME", "JWT_SECRET"];
for (const key of required) {
  if (!process.env[key]) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
}

module.exports = {
  PORT: parseInt(process.env.PORT, 10) || 5000,
  NODE_ENV: process.env.NODE_ENV || "development",
  JWT_SECRET: process.env.JWT_SECRET,
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || "7d",
  BCRYPT_SALT_ROUNDS: parseInt(process.env.BCRYPT_SALT_ROUNDS, 10) || 10,
  DB: {
    host: process.env.DB_HOST,
    port: parseInt(process.env.DB_PORT, 10) || 3306,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    timezone: "+03:00",
    ssl: process.env.DB_SSL === "true" ? { rejectUnauthorized: false } : false,
  },
  CORS_ORIGINS: configuredCorsOrigins.length ? configuredCorsOrigins : ["*"],
  UPLOAD_DIR: process.env.UPLOAD_DIR || "uploads",
  MAX_FILE_SIZE: parseInt(process.env.MAX_FILE_SIZE, 10) || 5 * 1024 * 1024,
  CLOUDINARY_CLOUD_NAME: process.env.CLOUDINARY_CLOUD_NAME,
  CLOUDINARY_API_KEY: process.env.CLOUDINARY_API_KEY,
  CLOUDINARY_API_SECRET: process.env.CLOUDINARY_API_SECRET,
  BUSINESS: {
    name: "MicroTech Computers",
    description: "Computer sales, computer accessories sales, computer maintenance, repair, and technical support.",
    address: "Megenagna, Metebaber Building, 2nd Floor, Addis Ababa, Ethiopia.",
    phone: "0921778272",
    tiktok: "micro_tech_computers",
    telegram: "https://t.me/microtech22",
    currency: "ETB",
    currencySymbol: "Br",
    timezone: "Africa/Addis_Ababa",
  },
};
