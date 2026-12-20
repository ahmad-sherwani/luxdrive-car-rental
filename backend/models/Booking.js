
const mongoose = require("mongoose");

const bookingSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    car: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Car",
      required: true,
    },

    startDate: {
      type: Date,
      required: true,
    },

    endDate: {
      type: Date,
      required: true,
    },

    totalDays: {
      type: Number,
      required: true,
    },

    pricePerDay: {
      type: Number,
      required: true,
    },

    totalAmount: {
      type: Number,
      required: true,
    },

    // Booking status
    status: {
      type: String,
      enum: ["Pending", "Confirmed", "Cancelled", "Completed"],
      default: "Pending",
    },

    // Overall payment status
    paymentStatus: {
      type: String,
      enum: ["Pending", "Partially Paid", "Paid", "Failed", "Refunded"],
      default: "Pending",
    },

    // Advance payment: fixed ₹500 for new bookings
    advanceAmount: {
      type: Number,
      default: 0,
    },

    advancePaymentStatus: {
      type: String,
      enum: ["Not Applicable", "Pending", "Paid", "Failed"],
      default: "Not Applicable",
    },

    advanceRazorpayOrderId: {
      type: String,
      default: "",
    },

    advanceRazorpayPaymentId: {
      type: String,
      default: "",
    },

    advanceRazorpaySignature: {
      type: String,
      default: "",
    },

    // Remaining rental balance
    balanceAmount: {
      type: Number,
      default: 0,
    },

    balancePaymentStatus: {
      type: String,
      enum: ["Not Applicable", "Locked", "Pending", "Paid", "Failed"],
      default: "Not Applicable",
    },

    balancePaymentAvailableAt: {
      type: Date,
      default: null,
    },

    balanceRazorpayOrderId: {
      type: String,
      default: "",
    },

    balanceRazorpayPaymentId: {
      type: String,
      default: "",
    },

    balanceRazorpaySignature: {
      type: String,
      default: "",
    },

    // Existing payment fields kept for older bookings
    razorpayOrderId: {
      type: String,
      default: "",
    },

    razorpayPaymentId: {
      type: String,
      default: "",
    },

    razorpaySignature: {
      type: String,
      default: "",
    },

    paymentExpiresAt: {
      type: Date,
      default: null,
    },

    termsAccepted: {
      type: Boolean,
      default: false,
    },

    termsAcceptedAt: {
      type: Date,
      default: null,
    },

    // Legacy refund fields retained for historical records
    refundAmount: {
      type: Number,
      default: 0,
    },

    refundStatus: {
      type: String,
      enum: ["Not Applicable", "Pending", "Processed", "Failed"],
      default: "Not Applicable",
    },

    razorpayRefundId: {
      type: String,
      default: "",
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("Booking", bookingSchema);