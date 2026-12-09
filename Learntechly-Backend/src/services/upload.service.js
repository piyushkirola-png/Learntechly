const fs = require("fs/promises");
const env = require("../config/env");
const cloudinaryService = require("./cloudinary.service");

const publicUrl = (filename) => `/${env.UPLOAD_DIR}/${filename}`;

async function safeUnlink(p) {
  if (!p) return;
  try {
    await fs.unlink(p);
  } catch {
  }
}

async function uploadVideoFile(localPath, { title } = {}) {
  try {
    return await cloudinaryService.uploadLargeVideo(localPath, { title });
  } finally {
    await safeUnlink(localPath);
  }
}

async function uploadImageFile(localPath) {
  try {
    return await cloudinaryService.uploadImage(localPath);
  } finally {
    await safeUnlink(localPath);
  }
}

module.exports = { publicUrl, uploadVideoFile, uploadImageFile };