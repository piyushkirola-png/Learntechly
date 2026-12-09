const asyncHandler = require("../utils/asyncHandler");
const ApiResponse = require("../utils/ApiResponse");
const ApiError = require("../utils/ApiError");
const env = require("../config/env");
const pool = require("../config/db");
const Cart = require("../services/cart.service");
const Order = require("../models/Order");
const CourseVideo = require("../models/CourseVideo");
const VideoAccess = require("../models/VideoAccess");
const { getProvider } = require("../services/payment/payment.factory");

const createRazorpayOrder = asyncHandler(async (req, res) => {
  const { name, email, phone, country } = req.body;
  const userId = req.user.id;

  const items = await Cart.listCart(userId);
  if (!items.length) throw new ApiError(400, "Your cart is empty");

  const subtotal = items.reduce((s, it) => s + Number(it.price), 0);
  if (subtotal <= 0) throw new ApiError(400, "Invalid cart total");

  const order = await Order.create({
    userId,
    items: items.map((it) => ({
      courseId: it.courseId,
      title: it.title,
      price: Number(it.price),
    })),
    subtotal,
    discount: 0,
    total: subtotal,
    status: "pending",
    paymentMethod: "razorpay",
    country: country || "India",
  });

  const provider = getProvider("razorpay");
  const rzpOrder = await provider.createOrder({
    amountInPaise: Math.round(subtotal * 100),
    receipt: order.orderCode,
    notes: {
      orderId: String(order.id),
      userId: String(userId),
      customerName: name,
      customerEmail: email,
      customerPhone: phone,
    },
  });

  await Order.attachRazorpayOrderId(order.id, rzpOrder.id);

  return res.status(201).json(
    new ApiResponse(
      201,
      {
        orderId: order.id,
        orderCode: order.orderCode,
        razorpayOrderId: rzpOrder.id,
        amount: rzpOrder.amount,
        currency: rzpOrder.currency,
        key: env.RAZORPAY.KEY_ID,
        prefill: { name, email, contact: phone },
        notes: rzpOrder.notes,
      },
      "Razorpay order created",
    ),
  );
});

const verifyRazorpayPayment = asyncHandler(async (req, res) => {
  const {
    orderId,
    razorpay_order_id,
    razorpay_payment_id,
    razorpay_signature,
  } = req.body;
  const userId = req.user.id;

  const order = await Order.findByIdForUser(orderId, userId);
  if (!order) throw new ApiError(404, "Order not found");
  if (order.status === "paid") {
    return res
      .status(200)
      .json(
        new ApiResponse(
          200,
          { orderId: order.id, status: "paid", alreadyPaid: true },
          "Already paid",
        ),
      );
  }
  if (order.status !== "pending") {
    throw new ApiError(400, `Order is not payable (status: ${order.status})`);
  }
  if (
    order.razorpay_order_id &&
    order.razorpay_order_id !== razorpay_order_id
  ) {
    throw new ApiError(400, "Razorpay order mismatch");
  }

  const provider = getProvider("razorpay");
  const ok = provider.verifySignature({
    razorpayOrderId: razorpay_order_id,
    razorpayPaymentId: razorpay_payment_id,
    razorpaySignature: razorpay_signature,
  });
  if (!ok) throw new ApiError(400, "Payment signature verification failed");

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    await Order.markPaid(
      {
        orderId: order.id,
        razorpayPaymentId: razorpay_payment_id,
        razorpaySignature: razorpay_signature,
        paymentMethod: "razorpay",
      },
      conn,
    );

    const [items] = await conn.query(
      "SELECT course_id FROM order_items WHERE order_id = ?",
      [order.id],
    );
    for (const it of items) {
      await conn.query(
        `INSERT IGNORE INTO enrollments (user_id, course_id) VALUES (?, ?)`,
        [userId, it.course_id],
      );
      await VideoAccess.grantFirstVideoForCourse(
        userId,
        it.course_id,
        order.id,
        conn,
      );
    }

    await Cart.clearCart(userId, conn);

    await conn.commit();
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        orderId: order.id,
        orderCode: order.order_code,
        status: "paid",
        total: Number(order.total),
      },
      "Payment verified",
    ),
  );
});

const createLessonOrder = asyncHandler(async (req, res) => {
  const { videoId } = req.body;
  const userId = req.user.id;
  if (!videoId) throw new ApiError(400, "videoId required");

  const video = await CourseVideo.findById(Number(videoId));
  if (!video || !video.isPublished) throw new ApiError(404, "Video not found");
  if (!video.price || Number(video.price) <= 0)
    throw new ApiError(400, "This lesson is not purchasable");
  if (await VideoAccess.hasAccess(userId, video.id))
    throw new ApiError(400, "You already have access to this lesson");

  const subtotal = Number(video.price);

  const order = await Order.create({
    userId,
    items: [
      {
        courseId: video.courseId,
        videoId: video.id,
        title: video.title,
        price: subtotal,
      },
    ],
    subtotal,
    discount: 0,
    total: subtotal,
    status: "pending",
    paymentMethod: "razorpay",
  });

  const provider = getProvider("razorpay");
  const rzpOrder = await provider.createOrder({
    amountInPaise: Math.round(subtotal * 100),
    receipt: order.orderCode,
    notes: {
      orderId: String(order.id),
      userId: String(userId),
      videoId: String(video.id),
      purpose: "lesson_purchase",
    },
  });
  await Order.attachRazorpayOrderId(order.id, rzpOrder.id);

  return res.status(201).json(
    new ApiResponse(
      201,
      {
        orderId: order.id,
        orderCode: order.orderCode,
        razorpayOrderId: rzpOrder.id,
        amount: rzpOrder.amount,
        currency: rzpOrder.currency,
        key: env.RAZORPAY.KEY_ID,
        notes: rzpOrder.notes,
      },
      "Lesson order created",
    ),
  );
});

const verifyLessonPayment = asyncHandler(async (req, res) => {
  const {
    orderId,
    razorpay_order_id,
    razorpay_payment_id,
    razorpay_signature,
  } = req.body;
  const userId = req.user.id;

  const order = await Order.findByIdForUser(orderId, userId);
  if (!order) throw new ApiError(404, "Order not found");
  if (order.status === "paid") {
    return res
      .status(200)
      .json(
        new ApiResponse(
          200,
          { orderId: order.id, status: "paid", alreadyPaid: true },
          "Already paid",
        ),
      );
  }
  if (order.status !== "pending")
    throw new ApiError(400, `Order is not payable (status: ${order.status})`);
  if (order.razorpay_order_id && order.razorpay_order_id !== razorpay_order_id)
    throw new ApiError(400, "Razorpay order mismatch");

  const provider = getProvider("razorpay");
  const ok = provider.verifySignature({
    razorpayOrderId: razorpay_order_id,
    razorpayPaymentId: razorpay_payment_id,
    razorpaySignature: razorpay_signature,
  });
  if (!ok) throw new ApiError(400, "Payment signature verification failed");

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    await Order.markPaid(
      {
        orderId: order.id,
        razorpayPaymentId: razorpay_payment_id,
        razorpaySignature: razorpay_signature,
        paymentMethod: "razorpay",
      },
      conn,
    );

    // Grant access for each video in this order
    const [items] = await conn.query(
      "SELECT video_id FROM order_items WHERE order_id = ? AND video_id IS NOT NULL",
      [order.id],
    );
    for (const it of items) {
      await VideoAccess.grantVideo(userId, it.video_id, order.id, conn);
    }

    await conn.commit();
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }

  return res
    .status(200)
    .json(
      new ApiResponse(
        200,
        { orderId: order.id, status: "paid", total: Number(order.total) },
        "Lesson payment verified",
      ),
    );
});

module.exports = {
  createRazorpayOrder,
  verifyRazorpayPayment,
  createLessonOrder,
  verifyLessonPayment,
};
