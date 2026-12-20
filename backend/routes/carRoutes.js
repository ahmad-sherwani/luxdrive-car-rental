
const express = require("express");
const router = express.Router();

const {
  getCars,
  getCarById,
  createCar,
  updateCar,
  deleteCar,
} = require("../controllers/carController");

const { protect } = require("../middleware/authMiddleware");
const { admin } = require("../middleware/adminMiddleware");
const { carImageUpload } = require("../middleware/uploadMiddleware");

// Public routes
router.get("/", getCars);
router.get("/:id", getCarById);

// Admin-only routes
router.post("/", protect, admin, carImageUpload, createCar);
router.put("/:id", protect, admin, carImageUpload, updateCar);
router.delete("/:id", protect, admin, deleteCar);

module.exports = router;