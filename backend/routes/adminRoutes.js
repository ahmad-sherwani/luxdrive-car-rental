
const express = require("express");
const router = express.Router();

const {
  getAllUsers,
  getAllBookings,
  updateBookingStatus,
  getDashboardStats,
  getPendingVerifications,
  reviewVerification,
  getVerificationDocument,
} = require("../controllers/adminController");

const { protect } = require("../middleware/authMiddleware");
const { admin } = require("../middleware/adminMiddleware");

// User management
router.get("/users", protect, admin, getAllUsers);

// Booking management
router.get("/bookings", protect, admin, getAllBookings);
router.put("/bookings/:id", protect, admin, updateBookingStatus);

// Dashboard statistics
router.get("/dashboard-stats", protect, admin, getDashboardStats);

// Customer verification
router.get("/verifications", protect, admin, getPendingVerifications);
router.put("/verifications/:id", protect, admin, reviewVerification);

// Private identity document viewing
router.get(
  "/verifications/:id/documents/:documentType",
  protect,
  admin,
  getVerificationDocument
);

module.exports = router;