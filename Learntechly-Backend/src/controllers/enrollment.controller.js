const asyncHandler = require("../utils/asyncHandler");
const ApiResponse = require("../utils/ApiResponse");
const ApiError = require("../utils/ApiError");
const Enrollment = require("../models/Enrollment");
const CourseVideo = require("../models/CourseVideo");
const VideoAccess = require("../models/VideoAccess");
const courseService = require("../services/course.service");
const cloudinaryService = require("../services/cloudinary.service");

exports.listMine = asyncHandler(async (req, res) => {
  const rows = await Enrollment.findByUser(req.user.id);
  return res.json(
    new ApiResponse(200, { enrollments: rows }, "Enrollments fetched"),
  );
});

exports.stats = asyncHandler(async (req, res) => {
  const s = await Enrollment.statsForUser(req.user.id);
  return res.json(new ApiResponse(200, { stats: s }, "Stats fetched"));
});

exports.create = asyncHandler(async (req, res) => {
  const courseId = Number(req.body.courseId);
  if (!courseId) throw new ApiError(400, "courseId required");
  const existing = await Enrollment.findOne(req.user.id, courseId);
  if (existing)
    return res.json(
      new ApiResponse(200, { enrollment: existing }, "Already enrolled"),
    );
  const row = await Enrollment.create({ userId: req.user.id, courseId });
  return res
    .status(201)
    .json(new ApiResponse(201, { enrollment: row }, "Enrolled"));
});

exports.updateProgress = asyncHandler(async (req, res) => {
  const courseId = Number(req.params.courseId);
  if (!courseId) throw new ApiError(400, "courseId required");
  const { progress, lastLesson } = req.body;
  const row = await Enrollment.updateProgress(req.user.id, courseId, {
    progress,
    lastLesson,
  });
  if (!row) throw new ApiError(404, "Enrollment not found");
  return res.json(
    new ApiResponse(200, { enrollment: row }, "Progress updated"),
  );
});

exports.listCourseVideos = asyncHandler(async (req, res) => {
  const courseId = Number(req.params.courseId);
  if (!courseId) throw new ApiError(400, "courseId required");

  const enrollment = await Enrollment.findOne(req.user.id, courseId);
  if (!enrollment)
    throw new ApiError(403, "You have not purchased this course");

  const videos = await VideoAccess.listAccessibleForCourse(
    req.user.id,
    courseId,
  );
  return res.json(
    new ApiResponse(200, { videos }, "Accessible videos fetched"),
  );
});

exports.getLearning = asyncHandler(async (req, res) => {
  const courseId = Number(req.params.courseId);
  if (!courseId) throw new ApiError(400, "courseId required");

  const enrollment = await Enrollment.findOne(req.user.id, courseId);
  if (!enrollment)
    throw new ApiError(403, "You have not purchased this course");

  const course = await courseService.getCourse(courseId);

  // All published videos for the course
  const allVideos = await CourseVideo.listByCourse(courseId, {
    onlyPublished: true,
  });

  // Which of those the user has access to
  const accessible = await VideoAccess.listLearningForCourse(
    req.user.id,
    courseId,
  );
  const accessibleIds = new Set(accessible.map((v) => v.id));

  const videos = allVideos.map((v) => {
    const acc = accessible.find((a) => a.id === v.id);
    return {
      id: v.id,
      title: v.title,
      sortOrder: v.sortOrder,
      durationSeconds: v.durationSeconds,
      price: Number(v.price) || 0,
      locked: !accessibleIds.has(v.id),
      lastPositionSeconds: acc ? acc.lastPositionSeconds : 0,
      completedAt: acc ? acc.completedAt : null,
    };
  });

  return res.json(
    new ApiResponse(200, { course, enrollment, videos }, "Learning data"),
  );
});

exports.updateVideoProgress = asyncHandler(async (req, res) => {
  const videoId = Number(req.params.videoId);
  if (!videoId) throw new ApiError(400, "videoId required");
  const position = Number(req.body.position);
  if (!Number.isFinite(position) || position < 0)
    throw new ApiError(400, "position must be a positive number");

  const access = await VideoAccess.findAccess(req.user.id, videoId);
  if (!access) throw new ApiError(403, "You do not have access to this video");

  const video = await CourseVideo.findById(videoId);
  if (!video) throw new ApiError(404, "Video not found");

  const updated = await VideoAccess.updateProgress(
    req.user.id,
    videoId,
    position,
    video.durationSeconds,
  );
  return res.json(new ApiResponse(200, { access: updated }, "Progress saved"));
});

exports.getVideoUrl = asyncHandler(async (req, res) => {
  const videoId = Number(req.params.videoId);
  if (!videoId) throw new ApiError(400, "videoId required");

  const access = await VideoAccess.findAccess(req.user.id, videoId);
  if (!access) throw new ApiError(403, "You do not have access to this video");

  const video = await CourseVideo.findById(videoId);
  if (!video || !video.isPublished) throw new ApiError(404, "Video not found");

  const url = cloudinaryService.getSignedVideoUrl(video.cloudinaryPublicId, {
    expiresInSeconds: 7200,
  });
  return res.json(
    new ApiResponse(200, { url, expiresInSeconds: 7200 }, "Playback URL"),
  );
});
