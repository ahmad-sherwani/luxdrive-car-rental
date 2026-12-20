
const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    password: {
      type: String,
      required: true,
      minlength: 6,
    },

    phone: {
      type: String,
      default: "",
    },

    role: {
      type: String,
      enum: ["user", "admin"],
      default: "user",
    },

    profilePhoto: {
      type: String,
      default: "",
    },

    aadhaarDocument: {
      type: String,
      default: "",
    },

    drivingLicenseDocument: {
      type: String,
      default: "",
    },

    verificationStatus: {
      type: String,
      enum: ["incomplete", "pending", "approved", "rejected"],
      default: "incomplete",
    },

    verificationRejectionReason: {
      type: String,
      default: "",
    },

    verificationSubmittedAt: {
      type: Date,
      default: null,
    },

    verificationReviewedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

const User = mongoose.model("User", userSchema);

module.exports = User;