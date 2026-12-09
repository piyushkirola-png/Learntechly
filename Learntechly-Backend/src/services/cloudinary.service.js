const cloudinary = require("cloudinary").v2;
const env = require("../config/env");
const ApiError = require("../utils/ApiError");

cloudinary.config({
  cloud_name: env.CLOUDINARY.CLOUD_NAME,
  api_key: env.CLOUDINARY.API_KEY,
  api_secret: env.CLOUDINARY.API_SECRET,
  secure: true,
});

const VIDEO_FOLDER = "learntechly/videos";
const IMAGE_FOLDER = "learntechly/images";

async function uploadLargeVideo(localPath, { title } = {}) {
  return new Promise((resolve, reject) => {
    cloudinary.uploader.upload_large(
      localPath,
      {
        resource_type: "video",
        type: "authenticated",
        folder: VIDEO_FOLDER,
        chunk_size: 6 * 1024 * 1024,
        context: title ? `title=${title}` : undefined,
      },
      (error, result) => {
        if (error) {
          console.error("[cloudinary] upload error =", error);
          return reject(
            new ApiError(502, `Cloudinary upload failed: ${error.message}`),
          );
        }
        console.log("[cloudinary] upload result =", result.public_id);
        resolve({
          publicId: result.public_id,
          durationSeconds: result.duration ? Math.round(result.duration) : null,
          bytes: result.bytes,
          format: result.format,
        });
      },
    );
  });
}

async function uploadImage(localPath) {
  try {
    const res = await cloudinary.uploader.upload(localPath, {
      resource_type: "image",
      type: "upload",
      folder: IMAGE_FOLDER,
    });
    return {
      publicId: res.public_id,
      secureUrl: res.secure_url,
      bytes: res.bytes,
    };
  } catch (err) {
    throw new ApiError(502, `Cloudinary image upload failed: ${err.message}`);
  }
}

function getSignedVideoUrl(publicId, { expiresInSeconds = 7200 } = {}) {
  if (!publicId) throw new ApiError(400, "Video public id missing");
  const expiresAt = Math.floor(Date.now() / 1000) + expiresInSeconds;
  return cloudinary.url(publicId, {
    resource_type: "video",
    type: "authenticated",
    sign_url: true,
    expires_at: expiresAt,
    secure: true,
  });
}

async function destroyVideo(publicId) {
  try {
    await cloudinary.uploader.destroy(publicId, {
      resource_type: "video",
      type: "authenticated",
      invalidate: true,
    });
  } catch (err) {
    console.error("[cloudinary] destroy error =", err);
  }
}

module.exports = {
  uploadLargeVideo,
  uploadImage,
  getSignedVideoUrl,
  destroyVideo,
};
