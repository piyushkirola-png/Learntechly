const db = require("../config/db");

const VideoAccess = {
  async grantFirstVideoForCourse(userId, courseId, orderId, conn = null) {
    const runner = conn || db;
    await runner.query(
      `INSERT IGNORE INTO video_access (user_id, video_id, source_order_id)
       SELECT ?, cv.id, ?
         FROM course_videos cv
        WHERE cv.course_id = ?
          AND cv.is_published = 1
        ORDER BY cv.sort_order ASC, cv.id ASC
        LIMIT 1`,
      [userId, orderId || null, courseId],
    );
  },
  
  async grantVideo(userId, videoId, orderId, conn = null) {
    const runner = conn || db;
    await runner.query(
      `INSERT IGNORE INTO video_access (user_id, video_id, source_order_id)
       VALUES (?, ?, ?)`,
      [userId, videoId, orderId || null],
    );
  },

  async grantVideoToAllBuyers(courseId, videoId, conn = null) {
    const runner = conn || db;
    await runner.query(
      `INSERT IGNORE INTO video_access (user_id, video_id, source_order_id)
       SELECT e.user_id, ?, NULL
         FROM enrollments e
        WHERE e.course_id = ?`,
      [videoId, courseId],
    );
  },

  async findAccess(userId, videoId) {
    const [rows] = await db.query(
      `SELECT * FROM video_access
        WHERE user_id = ? AND video_id = ? AND revoked_at IS NULL
        LIMIT 1`,
      [userId, videoId],
    );
    return rows.length ? VideoAccess._row(rows[0]) : null;
  },

  async hasAccess(userId, videoId) {
    return (await VideoAccess.findAccess(userId, videoId)) !== null;
  },

  async listAccessibleForCourse(userId, courseId) {
    const [rows] = await db.query(
      `SELECT cv.id, cv.title, cv.sort_order
         FROM course_videos cv
         JOIN video_access va ON va.video_id = cv.id
        WHERE va.user_id = ?
          AND va.revoked_at IS NULL
          AND cv.course_id = ?
          AND cv.is_published = 1
        ORDER BY cv.sort_order ASC, cv.id ASC`,
      [userId, courseId],
    );
    return rows.map((r) => ({
      id: r.id,
      title: r.title,
      sortOrder: r.sort_order,
    }));
  },

  async listLearningForCourse(userId, courseId) {
    const [rows] = await db.query(
      `SELECT cv.id, cv.title, cv.sort_order, cv.duration_seconds,
              va.last_position_seconds, va.completed_at
         FROM course_videos cv
         JOIN video_access va ON va.video_id = cv.id
        WHERE va.user_id = ?
          AND va.revoked_at IS NULL
          AND cv.course_id = ?
          AND cv.is_published = 1
        ORDER BY cv.sort_order ASC, cv.id ASC`,
      [userId, courseId],
    );
    return rows.map((r) => ({
      id: r.id,
      title: r.title,
      sortOrder: r.sort_order,
      durationSeconds: r.duration_seconds,
      lastPositionSeconds: r.last_position_seconds,
      completedAt: r.completed_at,
    }));
  },

  async updateProgress(userId, videoId, position, durationSeconds) {
    const pos = Math.max(0, Math.floor(Number(position) || 0));
    const completed =
      durationSeconds && pos >= Math.max(0, Number(durationSeconds) - 5);
    await db.query(
      `UPDATE video_access
          SET last_position_seconds = ?,
              completed_at = CASE
                WHEN ? = 1 AND completed_at IS NULL THEN NOW()
                ELSE completed_at
              END
        WHERE user_id = ? AND video_id = ? AND revoked_at IS NULL`,
      [pos, completed ? 1 : 0, userId, videoId],
    );
    return VideoAccess.findAccess(userId, videoId);
  },

  async revoke(userId, videoId) {
    await db.query(
      `UPDATE video_access SET revoked_at = NOW()
        WHERE user_id = ? AND video_id = ? AND revoked_at IS NULL`,
      [userId, videoId],
    );
  },

  _row(r) {
    return {
      id: r.id,
      userId: r.user_id,
      videoId: r.video_id,
      sourceOrderId: r.source_order_id,
      lastPositionSeconds: r.last_position_seconds,
      completedAt: r.completed_at,
      grantedAt: r.granted_at,
      revokedAt: r.revoked_at,
    };
  },
};

module.exports = VideoAccess;
