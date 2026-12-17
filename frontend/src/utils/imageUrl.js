export const getImageUrl = (imageUrl) => {
  if (typeof imageUrl !== "string" || !imageUrl.trim()) return "";

  const normalized = imageUrl.trim().replace(/\\/g, "/");
  if (/^https?:\/\//i.test(normalized)) return normalized;

  const uploadsIndex = normalized.lastIndexOf("/uploads/");
  if (uploadsIndex >= 0) return normalized.slice(uploadsIndex);
  if (normalized.startsWith("uploads/")) return `/${normalized}`;

  return normalized.startsWith("/") ? normalized : `/${normalized}`;
};
