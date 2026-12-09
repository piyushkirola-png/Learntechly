const db = require("../config/db");

const CourseVideo = {
  async listByCourse(courseId, { onlyPublished = true } = {}) {
    const where = ["course_id = ?"];
    if (onlyPublished) where.push("is_published = 1");
    const [rows] = await db.query(
      `SELECT * FROM course_videos WHERE ${where.join(" AND ")} ORDER BY sort_order ASC, id ASC`,
      [courseId],
    );
    return rows.map(CourseVideo._row);
  },

  async findById(id) {
    const [rows] = await db.query(
      "SELECT * FROM course_videos WHERE id = ? LIMIT 1",
      [id],
    );
    return rows.length ? CourseVideo._row(rows[0]) : null;
  },

  async findFirstForCourse(courseId) {
    const [rows] = await db.query(
      `SELECT * FROM course_videos
        WHERE course_id = ? AND is_published = 1
        ORDER BY sort_order ASC, id ASC
        LIMIT 1`,
      [courseId],
    );
    return rows.length ? CourseVideo._row(rows[0]) : null;
  },

  async create({ courseId, title, cloudinaryPublicId, durationSeconds, sortOrder, isPublished, price }) {
    const [res] = await db.query(
      `INSERT INTO course_videos
        (course_id, title, cloudinary_public_id, duration_seconds, sort_order, is_published, price)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        courseId,
        title,
        cloudinaryPublicId,
        durationSeconds || null,
        Number(sortOrder) || 0,
        isPublished === false ? 0 : 1,
        Number(price) || 0,
      ],
    );
    return CourseVideo.findById(res.insertId);
  },

  async update(id, patch) {
    const fields = [];
    const values = [];
    const map = {
      title: "title",
      cloudinaryPublicId: "cloudinary_public_id",
      durationSeconds: "duration_seconds",
      sortOrder: "sort_order",
      isPublished: "is_published",
      price: "price",
    };
    for (const [key, col] of Object.entries(map)) {
      if (patch[key] !== undefined) {
        fields.push(`${col} = ?`);
        if (key === "isPublished") values.push(patch[key] ? 1 : 0);
        else if (key === "price") values.push(Number(patch[key]) || 0);
        else values.push(patch[key]);
      }
    }
    if (!fields.length) return CourseVideo.findById(id);
    values.push(id);
    await db.query(
      `UPDATE course_videos SET ${fields.join(", ")} WHERE id = ?`,
      values,
    );
    return CourseVideo.findById(id);
  },

  async remove(id) {
    const [res] = await db.query("DELETE FROM course_videos WHERE id = ?", [id]);
    return res.affectedRows > 0;
  },

  _row(r) {
    return {
      id: r.id,
      courseId: r.course_id,
      title: r.title,
      cloudinaryPublicId: r.cloudinary_public_id,
      durationSeconds: r.duration_seconds,
      sortOrder: r.sort_order,
      isPublished: !!r.is_published,
      price: Number(r.price) || 0,
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    };
  },
};

module.exports = CourseVideo;