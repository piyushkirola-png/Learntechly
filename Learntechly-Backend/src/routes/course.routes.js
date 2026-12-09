const express = require("express");
const auth = require("../middlewares/auth.middleware");
const authorize = require("../middlewares/role.middleware");
const upload = require("../middlewares/upload.middleware");
const {
  publicUrl,
  uploadVideoFile,
  uploadImageFile,
} = require("../services/upload.service");
const ApiResponse = require("../utils/ApiResponse");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");
const CourseVideo = require("../models/CourseVideo");
const courseService = require("../services/course.service");
const {
  listCourses,
  getCourse,
  createCourse,
  updateCourse,
  deleteCourse,
} = require("../controllers/course.controller");
const VideoAccess = require("../models/VideoAccess");

const router = express.Router();

const optionalAuth = (req, res, next) => {
  if (req.headers.authorization) return auth(req, res, next);
  next();
};

router.get("/", optionalAuth, listCourses);
router.get("/:id", getCourse);

router.post(
  "/upload-image",
  auth,
  authorize("admin"),
  upload.single("image"),
  asyncHandler(async (req, res) => {
    if (!req.file) throw new ApiError(400, "No file");
    const result = await uploadImageFile(req.file.path);
    return res
      .status(200)
      .json(new ApiResponse(200, { imageUrl: result.secureUrl }, "Uploaded"));
  }),
);

router.post(
  "/upload-video",
  auth,
  authorize("admin"),
  upload.videoUpload.single("video"),
  (req, res) => {
    if (!req.file)
      return res.status(400).json({ success: false, message: "No file" });
    res
      .status(200)
      .json(
        new ApiResponse(
          200,
          { videoUrl: publicUrl(req.file.filename) },
          "Uploaded",
        ),
      );
  },
);

router.post(
  "/:courseId/videos/upload",
  auth,
  authorize("admin"),
  upload.videoUpload.single("video"),
  asyncHandler(async (req, res) => {
    const courseId = Number(req.params.courseId);
    if (!courseId) throw new ApiError(400, "courseId required");
    if (!req.file) throw new ApiError(400, "No file");
    const title = (req.body.title || "").trim() || req.file.originalname;
    const result = await uploadVideoFile(req.file.path, { title });
    console.log("[upload] cloudinary result =", JSON.stringify(result));
    console.log("[upload] full result =", JSON.stringify(result, null, 2));
    return res.status(200).json(
      new ApiResponse(
        200,
        {
          cloudinaryPublicId: result.publicId,
          durationSeconds: result.durationSeconds,
          title,
        },
        "Uploaded to Cloudinary",
      ),
    );
  }),
);

router.get(
  "/:courseId/videos",
  auth,
  authorize("admin"),
  asyncHandler(async (req, res) => {
    const courseId = Number(req.params.courseId);
    await courseService.getCourse(courseId);
    const videos = await CourseVideo.listByCourse(courseId, {
      onlyPublished: false,
    });
    return res.json(new ApiResponse(200, { videos }, "Course videos fetched"));
  }),
);

router.post(
  "/:courseId/videos",
  auth,
  authorize("admin"),
  asyncHandler(async (req, res) => {
    const courseId = Number(req.params.courseId);
    await courseService.getCourse(courseId);
    const {
      title,
      cloudinaryPublicId,
      durationSeconds,
      sortOrder,
      isPublished,
      price,
    } = req.body;
    if (!title || !title.trim()) throw new ApiError(400, "title required");
    if (!cloudinaryPublicId)
      throw new ApiError(400, "cloudinaryPublicId required");
    const video = await CourseVideo.create({
      courseId,
      title: title.trim(),
      cloudinaryPublicId,
      durationSeconds,
      sortOrder,
      isPublished,
      price,
    });

    return res
      .status(201)
      .json(new ApiResponse(201, { video }, "Course video created"));
  }),
);

router.patch(
  "/videos/:videoId",
  auth,
  authorize("admin"),
  asyncHandler(async (req, res) => {
    const videoId = Number(req.params.videoId);
    const video = await CourseVideo.update(videoId, req.body);
    if (!video) throw new ApiError(404, "Video not found");
    return res.json(new ApiResponse(200, { video }, "Course video updated"));
  }),
);

router.delete(
  "/videos/:videoId",
  auth,
  authorize("admin"),
  asyncHandler(async (req, res) => {
    const videoId = Number(req.params.videoId);
    const ok = await CourseVideo.remove(videoId);
    if (!ok) throw new ApiError(404, "Video not found");
    return res.json(new ApiResponse(200, {}, "Course video deleted"));
  }),
);

router.post("/", auth, authorize("admin"), createCourse);
router.patch("/:id", auth, authorize("admin"), updateCourse);
router.delete("/:id", auth, authorize("admin"), deleteCourse);

module.exports = router;
