import { API_ROOT_URL } from "../services/api";

export const getImageUrl = (imageUrl) => {
  if (typeof imageUrl !== "string" || !imageUrl.trim()) return "";

  const normalized = imageUrl.trim().replace(/\\/g, "/");
  if (/^(?:https?:|blob:|data:)/i.test(normalized)) return normalized;

  const uploadsIndex = normalized.lastIndexOf("/uploads/");
  if (uploadsIndex >= 0) return `${API_ROOT_URL}${normalized.slice(uploadsIndex)}`;

  const uploadPath = normalized.replace(/^\/?uploads(?=\/|$)/i, "/uploads");
  if (/^\/uploads(?:\/|$)/i.test(uploadPath)) return `${API_ROOT_URL}${uploadPath}`;

  return normalized.startsWith("/") ? normalized : `/${normalized}`;
};
