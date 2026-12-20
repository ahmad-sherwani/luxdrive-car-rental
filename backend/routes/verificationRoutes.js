
const express = require("express");
const router = express.Router();

const { protect } = require("../middleware/authMiddleware");

const {
  verificationUpload,
  profilePhotoUpload,
} = require("../middleware/uploadMiddleware");

const {
  submitVerification,
  uploadProfilePhoto,
} = require("../controllers/verificationController");

// Submit Aadhaar, driving licence and initial profile photo
router.post(
  "/submit",
  protect,
  verificationUpload,
  submitVerification
);

// Update profile photo independently
router.post(
  "/profile-photo",
  protect,
  profilePhotoUpload,
  uploadProfilePhoto
);

module.exports = router;