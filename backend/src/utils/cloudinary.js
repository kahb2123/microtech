const crypto = require("crypto");
const https = require("https");
const config = require("../config/env");

const getSignature = (params) => {
  const signedParams = Object.keys(params)
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join("&");
  return crypto.createHash("sha1")
    .update(`${signedParams}${config.CLOUDINARY_API_SECRET}`)
    .digest("hex");
};

const post = (action, params) => new Promise((resolve, reject) => {
  const body = new URLSearchParams(params).toString();
  const request = https.request({
    hostname: "api.cloudinary.com",
    path: `/v1_1/${encodeURIComponent(config.CLOUDINARY_CLOUD_NAME)}/image/${action}`,
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      "Content-Length": Buffer.byteLength(body),
    },
  }, (response) => {
    let responseBody = "";
    response.setEncoding("utf8");
    response.on("data", (chunk) => { responseBody += chunk; });
    response.on("end", () => {
      let result;
      try {
        result = JSON.parse(responseBody);
      } catch {
        return reject(new Error(`Cloudinary returned an invalid response (${response.statusCode})`));
      }

      if (response.statusCode < 200 || response.statusCode >= 300) {
        return reject(new Error(result.error?.message || `Cloudinary request failed (${response.statusCode})`));
      }
      resolve(result);
    });
  });

  request.setTimeout(30000, () => request.destroy(new Error("Cloudinary request timed out")));
  request.on("error", reject);
  request.end(body);
});

const ensureConfigured = () => {
  if (!config.CLOUDINARY_CLOUD_NAME || !config.CLOUDINARY_API_KEY || !config.CLOUDINARY_API_SECRET) {
    throw new Error("Cloudinary image storage is not configured");
  }
};

const uploadImage = async (file) => {
  ensureConfigured();
  const timestamp = Math.floor(Date.now() / 1000);
  const signedParams = { folder: "microtech/homepage", timestamp };
  const result = await post("upload", {
    ...signedParams,
    api_key: config.CLOUDINARY_API_KEY,
    signature: getSignature(signedParams),
    file: `data:${file.mimetype};base64,${file.buffer.toString("base64")}`,
  });

  if (!result.secure_url || !result.public_id) {
    throw new Error("Cloudinary did not return an image URL");
  }
  return result;
};

const deleteImage = async (publicId) => {
  ensureConfigured();
  const timestamp = Math.floor(Date.now() / 1000);
  const signedParams = { public_id: publicId, timestamp };
  return post("destroy", {
    ...signedParams,
    api_key: config.CLOUDINARY_API_KEY,
    signature: getSignature(signedParams),
  });
};

module.exports = { uploadImage, deleteImage };
