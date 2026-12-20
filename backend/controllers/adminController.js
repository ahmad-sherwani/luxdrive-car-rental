
const User = require("../models/User");
const Booking = require("../models/Booking");
const Car = require("../models/Car");
const path = require("path");
const fs = require("fs");

// Get all registered users
const getAllUsers = async (req, res) => {
  try {
    const users = await User.find()
      .select("-password")
      .sort({ createdAt: -1 })
      .lean();

    const safeUsers = users.map(
      ({ aadhaarDocument, drivingLicenseDocument, ...user }) => ({
        ...user,
        hasAadhaarDocument: Boolean(aadhaarDocument),
        hasDrivingLicenseDocument: Boolean(drivingLicenseDocument),
      })
    );

    return res.status(200).json({
      success: true,
      users: safeUsers,
    });
  } catch (error) {
    console.error("Get users error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch users",
    });
  }
};

// Get all bookings
const getAllBookings = async (req, res) => {
  try {
    const bookings = await Booking.find()
      .populate("user", "name email phone")
      .populate("car", "name brand model year pricePerDay")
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
      message: "Failed to fetch bookings.",
    });
  }
};

// Safely update booking status
const updateBookingStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const bookingId = req.params.id;

    const allowedStatuses = [
      "Pending",
      "Confirmed",
      "Cancelled",
      "Completed",
    ];

    if (!/^[0-9a-fA-F]{24}$/.test(bookingId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid booking ID.",
      });
    }

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid booking status.",
      });
    }

    const booking = await Booking.findById(bookingId);

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: "Booking not found.",
      });
    }

    // Cancelled and completed bookings are final
    if (
      booking.status === "Cancelled" ||
      booking.status === "Completed"
    ) {
      return res.status(400).json({
        success: false,
        message: "Cancelled or completed bookings cannot be changed.",
      });
    }

    // Prevent confirmed bookings from reverting to pending
    if (
      booking.status === "Confirmed" &&
      status === "Pending"
    ) {
      return res.status(400).json({
        success: false,
        message: "Confirmed bookings cannot be moved back to Pending.",
      });
    }

    // Support fully paid bookings from the legacy payment system
    const isLegacyFullyPaid =
      booking.paymentStatus === "Paid" &&
      !booking.advanceRazorpayOrderId &&
      !booking.balanceRazorpayOrderId &&
      !booking.advanceRazorpayPaymentId &&
      !booking.balanceRazorpayPaymentId;

    // Verify advance payment
    const advancePaid =
      isLegacyFullyPaid ||
      (
        booking.advancePaymentStatus === "Paid" &&
        ["Partially Paid", "Paid"].includes(booking.paymentStatus)
      );

    // Verify full payment
    const balancePaid =
      isLegacyFullyPaid ||
      (
        booking.balancePaymentStatus === "Paid" &&
        booking.paymentStatus === "Paid"
      );

    if (status === "Confirmed" && !advancePaid) {
      return res.status(400).json({
        success: false,
        message:
          "The ₹500 advance must be paid before confirming this booking.",
      });
    }

    if (status === "Completed") {
      if (booking.status !== "Confirmed") {
        return res.status(400).json({
          success: false,
          message: "Only confirmed bookings can be completed.",
        });
      }

      if (!balancePaid) {
        return res.status(400).json({
          success: false,
          message:
            "The remaining balance must be paid before completing this booking.",
        });
      }
    }

    booking.status = status;

    // Disable unpaid balance payments after cancellation
    if (
      status === "Cancelled" &&
      booking.balancePaymentStatus !== "Paid"
    ) {
      booking.balancePaymentStatus = "Not Applicable";
    }

    await booking.save();

    return res.status(200).json({
      success: true,
      message: "Booking status updated successfully.",
      booking,
    });
  } catch (error) {
    console.error("Update booking status error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update booking status.",
    });
  }
};

// Get dashboard statistics
const getDashboardStats = async (req, res) => {
  try {
    const [
      totalUsers,
      totalCars,
      totalBookings,
      pendingBookings,
      confirmedBookings,
      cancelledBookings,
      revenueResult,
    ] = await Promise.all([
      User.countDocuments(),
      Car.countDocuments(),
      Booking.countDocuments(),
      Booking.countDocuments({ status: "Pending" }),
      Booking.countDocuments({ status: "Confirmed" }),
      Booking.countDocuments({ status: "Cancelled" }),

      Booking.aggregate([
        {
          $project: {
            collectedAmount: {
              $add: [
                {
                  $cond: [
                    { $eq: ["$advancePaymentStatus", "Paid"] },
                    { $ifNull: ["$advanceAmount", 0] },
                    0,
                  ],
                },
                {
                  $cond: [
                    { $eq: ["$balancePaymentStatus", "Paid"] },
                    { $ifNull: ["$balanceAmount", 0] },
                    0,
                  ],
                },
                {
                  $cond: [
                    {
                      $and: [
                        { $eq: ["$paymentStatus", "Paid"] },
                        {
                          $or: [
                            { $eq: ["$advancePaymentStatus", null] },
                            {
                              $eq: [
                                "$advancePaymentStatus",
                                "Not Applicable",
                              ],
                            },
                          ],
                        },
                        {
                          $or: [
                            { $eq: ["$balancePaymentStatus", null] },
                            {
                              $eq: [
                                "$balancePaymentStatus",
                                "Not Applicable",
                              ],
                            },
                          ],
                        },
                      ],
                    },
                    { $ifNull: ["$totalAmount", 0] },
                    0,
                  ],
                },
              ],
            },
          },
        },
        {
          $group: {
            _id: null,
            totalRevenue: {
              $sum: "$collectedAmount",
            },
          },
        },
      ]),
    ]);

    return res.status(200).json({
      success: true,
      stats: {
        totalUsers,
        totalCars,
        totalBookings,
        pendingBookings,
        confirmedBookings,
        cancelledBookings,
        totalRevenue: revenueResult[0]?.totalRevenue || 0,
      },
    });
  } catch (error) {
    console.error("Dashboard stats error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch dashboard statistics.",
    });
  }
};

// Get customers waiting for verification
const getPendingVerifications = async (req, res) => {
  try {
    const users = await User.find({
      verificationStatus: "pending",
    })
      .select("name email phone verificationStatus verificationSubmittedAt")
      .sort({ verificationSubmittedAt: -1 });

    return res.status(200).json({
      success: true,
      count: users.length,
      users,
    });
  } catch (error) {
    console.error("Pending verifications error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch pending verifications.",
    });
  }
};

// Approve or reject customer verification
const reviewVerification = async (req, res) => {
  try {
    const { status, rejectionReason } = req.body;

    if (!["approved", "rejected"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid verification status.",
      });
    }

    if (
      status === "rejected" &&
      (typeof rejectionReason !== "string" ||
        !rejectionReason.trim())
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide a rejection reason.",
      });
    }

    if (!/^[0-9a-fA-F]{24}$/.test(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid customer ID.",
      });
    }

    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "Customer not found.",
      });
    }

    if (
      !user.profilePhoto ||
      !user.aadhaarDocument ||
      !user.drivingLicenseDocument
    ) {
      return res.status(400).json({
        success: false,
        message: "Customer has not submitted all required documents.",
      });
    }

    user.verificationStatus = status;
    user.verificationRejectionReason =
      status === "rejected" ? rejectionReason.trim() : "";
    user.verificationReviewedAt = new Date();

    await user.save();

    return res.status(200).json({
      success: true,
      message: `Customer verification ${status}.`,
      verificationStatus: user.verificationStatus,
    });
  } catch (error) {
    console.error("Review verification error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to review customer verification.",
    });
  }
};

// View customer's private identity document
const getVerificationDocument = async (req, res) => {
  try {
    const { id, documentType } = req.params;

    const allowedDocuments = [
      "aadhaarDocument",
      "drivingLicenseDocument",
    ];

    if (!allowedDocuments.includes(documentType)) {
      return res.status(400).json({
        success: false,
        message: "Invalid document type.",
      });
    }

    if (!/^[0-9a-fA-F]{24}$/.test(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid customer ID.",
      });
    }

    const user = await User.findById(id).select(
      "aadhaarDocument drivingLicenseDocument"
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "Customer not found.",
      });
    }

    const filename = user[documentType];

    if (!filename || path.basename(filename) !== filename) {
      return res.status(404).json({
        success: false,
        message: "Document not found.",
      });
    }

    const filePath = path.join(
      __dirname,
      "../private_uploads/identity",
      filename
    );

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({
        success: false,
        message: "Document file is missing.",
      });
    }

    res.setHeader("Cache-Control", "private, no-store");
    res.setHeader("X-Content-Type-Options", "nosniff");

    return res.sendFile(filePath);
  } catch (error) {
    console.error("Document viewing error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to view document.",
    });
  }
};

module.exports = {
  getAllUsers,
  getAllBookings,
  updateBookingStatus,
  getDashboardStats,
  getPendingVerifications,
  reviewVerification,
  getVerificationDocument,
};
