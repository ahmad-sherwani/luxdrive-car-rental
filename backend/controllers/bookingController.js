
const Booking = require("../models/Booking");

// @desc Get logged-in user's bookings
// @route GET /api/bookings/my-bookings
const getMyBookings = async (req, res) => {
  try {
    const bookings = await Booking.find({ user: req.user._id })
      .populate("car", "name brand model year pricePerDay images")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: bookings.length,
      bookings,
    });
  } catch (error) {
    console.error("Get bookings error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch bookings.",
    });
  }
};

// @desc Cancel a booking without processing refunds
// @route PUT /api/bookings/:id/cancel
const cancelBooking = async (req, res) => {
  try {
    const booking = await Booking.findOne({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: "Booking not found.",
      });
    }

    if (booking.status === "Cancelled") {
      return res.status(400).json({
        success: false,
        message: "Booking is already cancelled.",
      });
    }

    if (booking.status === "Completed") {
      return res.status(400).json({
        success: false,
        message: "Completed bookings cannot be cancelled.",
      });
    }

    // Cancel the booking. Any paid ₹500 advance remains non-refundable.
    // The remaining balance is never collected after cancellation.
    booking.status = "Cancelled";

    // Prevent any further balance payment.
    if (booking.balancePaymentStatus !== "Paid") {
      booking.balancePaymentStatus = "Not Applicable";
    }

    // No refund is initiated under the new advance-payment policy.
    // Preserve existing historical refund records if already present.
    if (!booking.razorpayRefundId && booking.refundStatus !== "Processed") {
      booking.refundAmount = 0;
      booking.refundStatus = "Not Applicable";
    }

    await booking.save();

    return res.status(200).json({
      success: true,
      message:
        booking.advancePaymentStatus === "Paid"
          ? "Booking cancelled. Your ₹500 advance is non-refundable."
          : "Booking cancelled successfully. No payment was collected.",
      booking,
    });
  } catch (error) {
    console.error("Booking cancellation error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to cancel booking. Please try again.",
    });
  }
};

module.exports = {
  getMyBookings,
  cancelBooking,
};