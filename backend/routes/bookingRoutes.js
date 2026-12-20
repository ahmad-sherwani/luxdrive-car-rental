
const express = require("express");
const router = express.Router();

const {
  getMyBookings,
  cancelBooking,
} = require("../controllers/bookingController");

const {
  createPaymentOrder,
  verifyPayment,
  createBalancePaymentOrder,
  verifyBalancePayment,
} = require("../controllers/paymentController");

const { protect } = require("../middleware/authMiddleware");

// Customer bookings
router.get("/my-bookings", protect, getMyBookings);
router.put("/:id/cancel", protect, cancelBooking);

// ₹500 advance payment
router.post("/create-order", protect, createPaymentOrder);
router.post("/verify-payment", protect, verifyPayment);

// Remaining balance payment
router.post("/create-balance-order", protect, createBalancePaymentOrder);
router.post("/verify-balance-payment", protect, verifyBalancePayment);

module.exports = router;