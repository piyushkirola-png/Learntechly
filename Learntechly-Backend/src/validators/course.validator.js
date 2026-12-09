const ApiError = require("../utils/ApiError");

const ALLOWED_STATUS = ["draft", "live", "paused"];

function validateCreateCourse(body) {
  if (!body || typeof body !== "object")
    throw new ApiError(400, "Invalid body");
  if (!body.title || !String(body.title).trim())
    throw new ApiError(400, "Title is required");
  if (!body.categoryId) throw new ApiError(400, "Category is required");
  if (body.status && !ALLOWED_STATUS.includes(body.status))
    throw new ApiError(400, "Invalid status");
  if (body.videoUrl != null && typeof body.videoUrl !== "string")
    throw new ApiError(400, "videoUrl must be a string");
}

function validateUpdateCourse(body) {
  if (!body || typeof body !== "object")
    throw new ApiError(400, "Invalid body");
  if (body.status && !ALLOWED_STATUS.includes(body.status))
    throw new ApiError(400, "Invalid status");
  if (body.videoUrl != null && typeof body.videoUrl !== "string")
    throw new ApiError(400, "videoUrl must be a string");
}

module.exports = { validateCreateCourse, validateUpdateCourse };
