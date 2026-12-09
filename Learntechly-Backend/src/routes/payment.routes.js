const express = require("express");
const auth = require("../middlewares/auth.middleware");
const validate = require("../middlewares/validate.middleware");
const {
  createRazorpayOrder,
  verifyRazorpayPayment,
  createLessonOrder,
  verifyLessonPayment,
} = require("../controllers/payment.controller");
const {
  createOrderSchema,
  verifyPaymentSchema,
} = require("../validators/payment.validator");

const router = express.Router();

router.use(auth);

router.post(
  "/razorpay/create",
  validate(createOrderSchema),
  createRazorpayOrder,
);
router.post(
  "/razorpay/verify",
  validate(verifyPaymentSchema),
  verifyRazorpayPayment,
);

router.post("/razorpay/create-lesson", createLessonOrder);
router.post("/razorpay/verify-lesson", verifyLessonPayment);

module.exports = router;
