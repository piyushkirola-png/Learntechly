const express = require("express");
const controller = require("../controllers/enrollment.controller");
const auth = require("../middlewares/auth.middleware");

const router = express.Router();

router.get("/mine", auth, controller.listMine);
router.get("/stats", auth, controller.stats);
router.post("/", auth, controller.create);
router.patch("/:courseId/progress", auth, controller.updateProgress);
router.get("/:courseId/videos", auth, controller.listCourseVideos);
router.get("/:courseId/learning", auth, controller.getLearning);
router.get("/videos/:videoId/url", auth, controller.getVideoUrl);
router.patch("/videos/:videoId/progress", auth, controller.updateVideoProgress);

module.exports = router;
