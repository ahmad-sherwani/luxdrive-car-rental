
const crypto = require("crypto");
const Booking = require("../models/Booking");
const Car = require("../models/Car");
const User = require("../models/User");
const razorpay = require("../config/razorpay");
const { sendEmail } = require("../config/email");

const ADVANCE_AMOUNT = 500;
const PAYMENT_HOLD_MINUTES = 15;
const BALANCE_WINDOW_HOURS = 24;

// Verify Razorpay payment signature
const verifySignature = (orderId, paymentId, signature) => {
  const expectedSignature = crypto
    .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
    .update(`${orderId}|${paymentId}`)
    .digest("hex");

  const expectedBuffer = Buffer.from(expectedSignature);
  const receivedBuffer = Buffer.from(signature);

  return (
    expectedBuffer.length === receivedBuffer.length &&
    crypto.timingSafeEqual(expectedBuffer, receivedBuffer)
  );
};

// Format currency
const formatCurrency = (amount) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(amount);

// Format booking dates
const formatDate = (date) =>
  new Date(date).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

// Escape user-provided values before inserting them into HTML
const escapeHtml = (value) =>
  String(value || "").replace(/[&<>"']/g, (char) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return entities[char];
  });

// Common email details
const getEmailDetails = async (booking) => {
  const [user, car] = await Promise.all([
    User.findById(booking.user).select("name email"),
    Car.findById(booking.car).select("name brand model"),
  ]);

  if (!user || !user.email) {
    console.error("Customer email not found for booking:", booking._id);
    return null;
  }

  return {
    user,
    car,
    customerName: escapeHtml(user.name || "Customer"),
    carName: escapeHtml(
      car?.name ||
      [car?.brand, car?.model].filter(Boolean).join(" ") ||
      "Luxury Car"
    ),
    startDate: formatDate(booking.startDate),
    endDate: formatDate(booking.endDate),
    totalAmount: formatCurrency(booking.totalAmount),
    advanceAmount: formatCurrency(booking.advanceAmount),
    balanceAmount: formatCurrency(booking.balanceAmount),
  };
};

// Send advance payment confirmation email
const sendAdvancePaymentEmail = async (booking) => {
  try {
    const details = await getEmailDetails(booking);
    if (!details) return;

    const { user, customerName, carName } = details;

    await sendEmail({
      to: user.email,
      subject: "LUXDRIVE | Your ₹500 Advance Payment is Confirmed",
      html: `
        <div style="background:#101010;padding:35px 15px;font-family:Arial,sans-serif;color:#eeeeee;">
          <div style="max-width:600px;margin:auto;background:#191919;border:1px solid #3a3328;padding:30px;">
            
            <h1 style="text-align:center;color:#c5a46d;letter-spacing:3px;">
              LUXDRIVE
            </h1>

            <h2 style="color:#ffffff;text-align:center;">
              Booking Confirmed!
            </h2>

            <p>Hello ${customerName},</p>

            <p>
              Your advance payment has been successfully received.
              Your car booking is now confirmed.
            </p>

            <div style="background:#242424;padding:20px;margin:25px 0;">
              <h3 style="color:#c5a46d;margin-top:0;">Payment Receipt</h3>

              <p>Advance Paid:
                <strong style="color:#c5a46d;">₹500</strong>
              </p>

              <p>Total Booking Amount: ${details.totalAmount}</p>
              <p>Remaining Balance: ${details.balanceAmount}</p>
            </div>

            <div style="background:#242424;padding:20px;margin:25px 0;">
              <h3 style="color:#c5a46d;margin-top:0;">Booking Details</h3>
              <p>Car: ${carName}</p>
              <p>Pickup Date: ${details.startDate}</p>
              <p>Return Date: ${details.endDate}</p>
              <p>Booking ID: ${booking._id}</p>
            </div>

            <p>
              Your remaining balance can be paid during the final
              24 hours before your pickup time through your LUXDRIVE account.
            </p>

            <p>Thank you for choosing LUXDRIVE.</p>

            <p style="color:#c5a46d;font-weight:bold;">
              Experience Luxury. Drive Excellence.
            </p>

            <hr style="border:0;border-top:1px solid #444;margin-top:30px;">

            <p style="text-align:center;color:#888;font-size:12px;">
              LUXDRIVE Luxury Car Rentals<br>
              This is an automated payment confirmation email.
            </p>

          </div>
        </div>
      `,
    });

    console.log("Advance payment email processed for:", user.email);
  } catch (error) {
    console.error("Advance payment email error:", error.message);
  }
};

// Send full payment confirmation email
const sendFullPaymentEmail = async (booking) => {
  try {
    const details = await getEmailDetails(booking);
    if (!details) return;

    const { user, customerName, carName } = details;

    await sendEmail({
      to: user.email,
      subject: "LUXDRIVE | Full Payment Received - Thank You!",
      html: `
        <div style="background:#101010;padding:35px 15px;font-family:Arial,sans-serif;color:#eeeeee;">
          <div style="max-width:600px;margin:auto;background:#191919;border:1px solid #3a3328;padding:30px;">

            <h1 style="text-align:center;color:#c5a46d;letter-spacing:3px;">
              LUXDRIVE
            </h1>

            <h2 style="text-align:center;color:#ffffff;">
              Full Payment Successful!
            </h2>

            <p>Hello ${customerName},</p>

            <p>
              Great news! We have successfully received your remaining
              balance payment. Your booking is now fully paid.
            </p>

            <div style="background:#242424;padding:20px;margin:25px 0;">
              <h3 style="color:#c5a46d;margin-top:0;">Final Payment Receipt</h3>

              <p>Advance Previously Paid: ${details.advanceAmount}</p>
              <p>Remaining Balance Paid: ${details.balanceAmount}</p>

              <hr style="border:0;border-top:1px solid #555;">

              <p style="font-size:18px;">
                Total Amount Paid:
                <strong style="color:#c5a46d;">
                  ${details.totalAmount}
                </strong>
              </p>

              <p style="color:#c5a46d;font-weight:bold;">
                Payment Status: FULLY PAID
              </p>
            </div>

            <div style="background:#242424;padding:20px;margin:25px 0;">
              <h3 style="color:#c5a46d;margin-top:0;">Booking Details</h3>
              <p>Car: ${carName}</p>
              <p>Pickup Date: ${details.startDate}</p>
              <p>Return Date: ${details.endDate}</p>
              <p>Booking ID: ${booking._id}</p>
            </div>

            <h3 style="color:#c5a46d;text-align:center;">
              Thank You for Choosing LUXDRIVE!
            </h3>

            <p style="text-align:center;">
              We truly appreciate your trust in us.
              Get ready to enjoy a premium driving experience.
              We look forward to serving you!
            </p>

            <p style="color:#c5a46d;font-weight:bold;text-align:center;">
              Experience Luxury. Drive Excellence.
            </p>

            <hr style="border:0;border-top:1px solid #444;margin-top:30px;">

            <p style="text-align:center;color:#888;font-size:12px;">
              LUXDRIVE Luxury Car Rentals<br>
              This is an automated payment confirmation email.
            </p>

          </div>
        </div>
      `,
    });

    console.log("Full payment email processed for:", user.email);
  } catch (error) {
    console.error("Full payment email error:", error.message);
  }
};

// Create ₹500 advance payment order and pending booking
const createPaymentOrder = async (req, res) => {
  let booking;

  try {
    if (
      req.user.role !== "admin" &&
      req.user.verificationStatus !== "approved"
    ) {
      return res.status(403).json({
        success: false,
        message: "Your account must be approved before booking.",
        verificationStatus: req.user.verificationStatus || "incomplete",
      });
    }

    const { carId, startDate, endDate, termsAccepted } = req.body;

    if (!carId || !startDate || !endDate) {
      return res.status(400).json({
        success: false,
        message: "Please provide the car and booking dates.",
      });
    }

    if (termsAccepted !== true) {
      return res.status(400).json({
        success: false,
        message: "You must accept the Terms and Conditions.",
      });
    }

    const start = new Date(startDate);
    const end = new Date(endDate);

    if (
      Number.isNaN(start.getTime()) ||
      Number.isNaN(end.getTime()) ||
      end <= start ||
      start <= new Date()
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide valid future booking dates.",
      });
    }

    const car = await Car.findById(carId);

    if (!car || !car.isAvailable) {
      return res.status(404).json({
        success: false,
        message: "Car not found or unavailable.",
      });
    }

    const now = new Date();

    const existingBooking = await Booking.findOne({
      car: carId,
      startDate: { $lt: end },
      endDate: { $gt: start },
      $or: [
        { status: "Confirmed" },
        { status: "Pending", paymentStatus: "Paid" },
        { status: "Pending", paymentStatus: "Partially Paid" },
        {
          status: "Pending",
          paymentStatus: "Pending",
          paymentExpiresAt: { $gt: now },
        },
      ],
    });

    if (existingBooking) {
      return res.status(400).json({
        success: false,
        message:
          "Car is already booked or temporarily reserved for these dates.",
      });
    }

    const totalDays = Math.ceil(
      (end - start) / (1000 * 60 * 60 * 24)
    );

    const totalAmount = totalDays * car.pricePerDay;
    const balanceAmount = totalAmount - ADVANCE_AMOUNT;

    if (
      !Number.isSafeInteger(Math.round(totalAmount * 100)) ||
      totalAmount <= ADVANCE_AMOUNT
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid booking amount.",
      });
    }

    const paymentExpiresAt = new Date(
      Date.now() + PAYMENT_HOLD_MINUTES * 60 * 1000
    );

    const balancePaymentAvailableAt = new Date(
      start.getTime() - BALANCE_WINDOW_HOURS * 60 * 60 * 1000
    );

    booking = await Booking.create({
      user: req.user._id,
      car: carId,
      startDate: start,
      endDate: end,
      totalDays,
      pricePerDay: car.pricePerDay,
      totalAmount,

      status: "Pending",
      paymentStatus: "Pending",

      advanceAmount: ADVANCE_AMOUNT,
      advancePaymentStatus: "Pending",

      balanceAmount,
      balancePaymentStatus: "Locked",
      balancePaymentAvailableAt,

      paymentExpiresAt,
      termsAccepted: true,
      termsAcceptedAt: new Date(),

      refundAmount: 0,
      refundStatus: "Not Applicable",
    });

    const order = await razorpay.orders.create({
      amount: ADVANCE_AMOUNT * 100,
      currency: "INR",
      receipt: `adv_${booking._id.toString()}`,
      notes: {
        bookingId: booking._id.toString(),
        paymentType: "advance",
      },
    });

    booking.advanceRazorpayOrderId = order.id;
    await booking.save();

    return res.status(201).json({
      success: true,
      message: "Advance payment order created successfully.",
      bookingId: booking._id,
      amount: order.amount,
      currency: order.currency,
      orderId: order.id,
      keyId: process.env.RAZORPAY_KEY_ID,
      carName: car.name || car.brand,
      totalDays,
      totalAmount,
      advanceAmount: ADVANCE_AMOUNT,
      balanceAmount,
      balancePaymentAvailableAt,
      paymentExpiresAt,
    });
  } catch (error) {
    if (booking) {
      await Booking.findByIdAndDelete(booking._id).catch(() => {});
    }

    console.error("Create advance order error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to create advance payment order. Please try again.",
    });
  }
};

// Verify ₹500 advance payment
const verifyPayment = async (req, res) => {
  try {
    const {
      bookingId,
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
    } = req.body;

    if (
      !bookingId ||
      !razorpay_order_id ||
      !razorpay_payment_id ||
      !razorpay_signature
    ) {
      return res.status(400).json({
        success: false,
        message: "Payment verification details are incomplete.",
      });
    }

    const booking = await Booking.findOne({
      _id: bookingId,
      user: req.user._id,
    });

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: "Booking not found.",
      });
    }

    if (booking.advancePaymentStatus === "Paid") {
      return res.status(200).json({
        success: true,
        message: "Advance payment has already been verified.",
        booking,
      });
    }

    if (booking.advanceRazorpayOrderId !== razorpay_order_id) {
      return res.status(400).json({
        success: false,
        message: "Advance payment order does not match this booking.",
      });
    }

    if (
      !verifySignature(
        razorpay_order_id,
        razorpay_payment_id,
        razorpay_signature
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Payment signature verification failed.",
      });
    }

    const payment = await razorpay.payments.fetch(razorpay_payment_id);

    if (
      payment.order_id !== razorpay_order_id ||
      payment.amount !== ADVANCE_AMOUNT * 100 ||
      payment.currency !== "INR" ||
      payment.status !== "captured"
    ) {
      return res.status(400).json({
        success: false,
        message: "Advance payment details do not match.",
      });
    }

    if (
      booking.paymentExpiresAt &&
      booking.paymentExpiresAt < new Date()
    ) {
      return res.status(409).json({
        success: false,
        message:
          "The booking hold has expired. Please contact support regarding your payment.",
        paymentCaptured: true,
        bookingId: booking._id,
      });
    }

    booking.advanceRazorpayPaymentId = razorpay_payment_id;
    booking.advanceRazorpaySignature = razorpay_signature;

    booking.advancePaymentStatus = "Paid";
    booking.paymentStatus = "Partially Paid";
    booking.status = "Confirmed";

    await booking.save();

    // Send receipt only after successful payment verification and save
    await sendAdvancePaymentEmail(booking);

    return res.status(200).json({
      success: true,
      message: "₹500 advance received. Your booking is confirmed.",
      booking,
    });
  } catch (error) {
    console.error("Advance verification error:", error);

    return res.status(500).json({
      success: false,
      message:
        "Unable to verify advance payment. Please contact support if money was deducted.",
    });
  }
};

// Create remaining balance payment order
const createBalancePaymentOrder = async (req, res) => {
  try {
    const { bookingId } = req.body;

    if (!bookingId) {
      return res.status(400).json({
        success: false,
        message: "Booking ID is required.",
      });
    }

    const booking = await Booking.findOne({
      _id: bookingId,
      user: req.user._id,
    });

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: "Booking not found.",
      });
    }

    if (
      booking.status !== "Confirmed" ||
      booking.advancePaymentStatus !== "Paid"
    ) {
      return res.status(400).json({
        success: false,
        message: "This booking is not eligible for balance payment.",
      });
    }

    if (booking.balancePaymentStatus === "Paid") {
      return res.status(400).json({
        success: false,
        message: "The remaining balance has already been paid.",
      });
    }

    const now = new Date();
    const paymentWindowStart = new Date(
      booking.balancePaymentAvailableAt
    );
    const pickupTime = new Date(booking.startDate);

    if (now < paymentWindowStart) {
      return res.status(403).json({
        success: false,
        message:
          "Balance payment is available only during the final 24 hours before pickup.",
        availableAt: booking.balancePaymentAvailableAt,
      });
    }

    if (now > pickupTime) {
      return res.status(403).json({
        success: false,
        message:
          "The balance payment window has expired because the pickup time has passed.",
      });
    }

    if (
      booking.status === "Cancelled" ||
      booking.status === "Completed"
    ) {
      return res.status(400).json({
        success: false,
        message: "This booking is no longer eligible for payment.",
      });
    }

    if (
      !Number.isSafeInteger(Math.round(booking.balanceAmount * 100)) ||
      booking.balanceAmount <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid remaining balance.",
      });
    }

    // Reuse existing pending order
    if (booking.balanceRazorpayOrderId) {
      try {
        const existingOrder = await razorpay.orders.fetch(
          booking.balanceRazorpayOrderId
        );

        if (
          existingOrder.status === "created" &&
          existingOrder.amount ===
            Math.round(booking.balanceAmount * 100)
        ) {
          return res.status(200).json({
            success: true,
            message: "Existing balance payment order retrieved.",
            bookingId: booking._id,
            amount: existingOrder.amount,
            currency: existingOrder.currency,
            orderId: existingOrder.id,
            keyId: process.env.RAZORPAY_KEY_ID,
            balanceAmount: booking.balanceAmount,
          });
        }
      } catch (error) {
        console.log(
          "Previous balance order unavailable; creating a new one."
        );
      }
    }

    const order = await razorpay.orders.create({
      amount: Math.round(booking.balanceAmount * 100),
      currency: "INR",
      receipt: `bal_${booking._id.toString()}`,
      notes: {
        bookingId: booking._id.toString(),
        paymentType: "balance",
      },
    });

    booking.balanceRazorpayOrderId = order.id;
    booking.balancePaymentStatus = "Pending";
    await booking.save();

    return res.status(201).json({
      success: true,
      message: "Balance payment order created successfully.",
      bookingId: booking._id,
      amount: order.amount,
      currency: order.currency,
      orderId: order.id,
      keyId: process.env.RAZORPAY_KEY_ID,
      balanceAmount: booking.balanceAmount,
    });
  } catch (error) {
    console.error("Create balance order error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to create balance payment order. Please try again.",
    });
  }
};

// Verify remaining balance payment
const verifyBalancePayment = async (req, res) => {
  try {
    const {
      bookingId,
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
    } = req.body;

    if (
      !bookingId ||
      !razorpay_order_id ||
      !razorpay_payment_id ||
      !razorpay_signature
    ) {
      return res.status(400).json({
        success: false,
        message: "Balance payment verification details are incomplete.",
      });
    }

    const booking = await Booking.findOne({
      _id: bookingId,
      user: req.user._id,
    });

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: "Booking not found.",
      });
    }

    if (booking.balancePaymentStatus === "Paid") {
      return res.status(200).json({
        success: true,
        message: "Balance payment has already been verified.",
        booking,
      });
    }

    if (booking.status !== "Confirmed") {
      return res.status(400).json({
        success: false,
        message: "Only confirmed bookings can receive balance payments.",
      });
    }

    // Verify that the balance payment is currently allowed
    const now = new Date();
    const availableAt = booking.balancePaymentAvailableAt;
    const pickupTime = booking.startDate;

    if (!availableAt) {
      return res.status(403).json({
        success: false,
        message: "Balance payment availability is not configured.",
      });
    }

    if (now < availableAt) {
      return res.status(403).json({
        success: false,
        message: "Balance payment is not available yet.",
      });
    }

    if (now > pickupTime) {
      return res.status(403).json({
        success: false,
        message: "The balance payment window has expired.",
      });
    }

    if (booking.balancePaymentStatus !== "Pending") {
      return res.status(400).json({
        success: false,
        message: "This booking is not awaiting balance payment.",
      });
    }

    if (booking.balanceRazorpayOrderId !== razorpay_order_id) {
      return res.status(400).json({
        success: false,
        message: "Balance payment order does not match this booking.",
      });
    }

    if (
      !verifySignature(
        razorpay_order_id,
        razorpay_payment_id,
        razorpay_signature
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Balance payment signature verification failed.",
      });
    }

    const payment = await razorpay.payments.fetch(razorpay_payment_id);

    if (
      payment.order_id !== razorpay_order_id ||
      payment.amount !== Math.round(booking.balanceAmount * 100) ||
      payment.currency !== "INR" ||
      payment.status !== "captured"
    ) {
      return res.status(400).json({
        success: false,
        message: "Balance payment details do not match.",
      });
    }

    booking.balanceRazorpayPaymentId = razorpay_payment_id;
    booking.balanceRazorpaySignature = razorpay_signature;

    booking.balancePaymentStatus = "Paid";
    booking.paymentStatus = "Paid";

    await booking.save();

    // Send final receipt only after successful payment verification and save
    await sendFullPaymentEmail(booking);

    return res.status(200).json({
      success: true,
      message:
        "Remaining balance paid successfully. Your booking is fully paid.",
      booking,
    });
  } catch (error) {
    console.error("Balance verification error:", error);

    return res.status(500).json({
      success: false,
      message:
        "Unable to verify balance payment. Please contact support if money was deducted.",
    });
  }
};

module.exports = {
  createPaymentOrder,
  verifyPayment,
  createBalancePaymentOrder,
  verifyBalancePayment,
};