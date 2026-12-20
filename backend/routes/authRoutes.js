
const express = require("express");
const router = express.Router();

const {
  registerUser,
  loginUser,
  getMe,
} = require("../controllers/userController");

const { protect } = require("../middleware/authMiddleware");

const {
  loginLimiter,
  registerLimiter,
} = require("../middleware/authRateLimit");

// Registration with rate limiting
router.post("/register", registerLimiter, registerUser);

// Login with rate limiting
router.post("/login", loginLimiter, loginUser);

// Protected profile route
router.get("/me", protect, getMe);

module.exports = router;