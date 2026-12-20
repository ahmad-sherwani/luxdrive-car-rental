
import { useState } from "react";
import {
  X,
  ShieldCheck,
  Clock,
  AlertCircle,
  Car,
  IndianRupee,
  FileText,
  ArrowLeft,
  CheckCircle,
} from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import api from "../services/api";
import "./BookingModal.css";

const ADVANCE_AMOUNT = 500;

const loadRazorpayScript = () => {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }

    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);

    document.body.appendChild(script);
  });
};

function BookingModal({ car, onClose }) {
  const { isAuthenticated, user } = useAuth();

  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [booking, setBooking] = useState(null);
  const [showSummary, setShowSummary] = useState(false);
  const [showTerms, setShowTerms] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  const today = new Date().toLocaleDateString("en-CA");

  const isAdmin = user?.role === "admin";
  const isApproved = user?.verificationStatus === "approved";
  const canBook = isAuthenticated && (isAdmin || isApproved);

  const totalDays =
    startDate && endDate && endDate > startDate
      ? Math.round(
          (Date.parse(`${endDate}T00:00:00Z`) -
            Date.parse(`${startDate}T00:00:00Z`)) /
            86400000
        )
      : 0;

  const pricePerDay = Number(car.pricePerDay) || 0;
  const totalAmount = totalDays * pricePerDay;
  const remainingBalance = Math.max(totalAmount - ADVANCE_AMOUNT, 0);

  const formatDate = (date) =>
    new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });

  const formatPrice = (amount) =>
    `₹${Number(amount || 0).toLocaleString("en-IN")}`;

  const handleReview = (e) => {
    e.preventDefault();
    setError("");

    if (!isAuthenticated) {
      setError("Please login before booking a car.");
      return;
    }

    if (!canBook) {
      setError("Your account must be approved before booking.");
      return;
    }

    if (!startDate || !endDate || endDate <= startDate) {
      setError("Please select valid pickup and return dates.");
      return;
    }

    if (totalAmount <= ADVANCE_AMOUNT) {
      setError("The rental amount must be greater than ₹500.");
      return;
    }

    setShowSummary(true);
  };

  const handleContinueToTerms = () => {
    setError("");
    setAcceptedTerms(false);
    setShowTerms(true);
  };

  const handleBooking = async () => {
    setError("");

    if (!acceptedTerms) {
      setError("Please accept the Terms & Conditions to continue.");
      return;
    }

    try {
      setLoading(true);

      const scriptLoaded = await loadRazorpayScript();

      if (!scriptLoaded) {
        setError("Unable to load Razorpay. Please check your internet connection.");
        setLoading(false);
        return;
      }

      // Create booking and ₹500 advance payment order
      const orderResponse = await api.post("/bookings/create-order", {
        carId: car._id,
        startDate,
        endDate,
        termsAccepted: true,
      });

      const order = orderResponse.data;

      const options = {
        key: order.keyId,
        amount: order.amount || ADVANCE_AMOUNT * 100,
        currency: order.currency || "INR",
        name: "LUXDRIVE",
        description: `Non-refundable booking advance - ${car.name}`,
        order_id: order.orderId,

        prefill: {
          name: user?.name || "",
          email: user?.email || "",
          contact: user?.phone || "",
        },

        theme: {
          color: "#c9a96e",
        },

        handler: async function (paymentResponse) {
          try {
            setLoading(true);
            setError("");

            const verificationResponse = await api.post(
              "/bookings/verify-payment",
              {
                bookingId: order.bookingId,
                razorpay_order_id: paymentResponse.razorpay_order_id,
                razorpay_payment_id: paymentResponse.razorpay_payment_id,
                razorpay_signature: paymentResponse.razorpay_signature,
              }
            );

            if (verificationResponse.data.success) {
              setBooking(verificationResponse.data.booking);
            } else {
              setError(
                verificationResponse.data.message ||
                  "Payment verification failed."
              );
            }
          } catch (err) {
            setError(
              err.response?.data?.message ||
                "Payment verification failed. If money was deducted, please contact support."
            );
          } finally {
            setLoading(false);
          }
        },

        modal: {
          ondismiss: function () {
            setError(
              "Payment was cancelled or checkout was closed. You can try again."
            );
          },
        },
      };

      const razorpay = new window.Razorpay(options);

      razorpay.on("payment.failed", function (response) {
        setError(
          response.error?.description || "Payment failed. Please try again."
        );
      });

      razorpay.open();
      setLoading(false);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to start payment. Please try again."
      );
      setLoading(false);
    }
  };

  return (
    <div className="booking-modal-overlay" onClick={onClose}>
      <div
        className="booking-modal"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          className="booking-close"
          onClick={onClose}
          aria-label="Close booking"
        >
          <X size={22} />
        </button>

        {booking ? (
          <div className="booking-success">
            <CheckCircle size={42} color="#c9a96e" />
            <h2>Booking Confirmed!</h2>
            <p>Your ₹500 advance payment has been verified successfully.</p>

            <p>
              Booking status: <strong>{booking.status}</strong>
            </p>

            <p>
              Payment status: <strong>{booking.paymentStatus}</strong>
            </p>

            <p>
              Advance paid:{" "}
              <strong>{formatPrice(booking.advanceAmount || ADVANCE_AMOUNT)}</strong>
            </p>

            <p>
              Remaining balance:{" "}
              <strong>{formatPrice(booking.balanceAmount)}</strong>
            </p>

            <p>
              Booking ID: <strong>{booking._id}</strong>
            </p>

            <button onClick={onClose} className="booking-submit">
              Done
            </button>
          </div>
        ) : (
          <>
            <span className="eyebrow">RESERVE YOUR EXPERIENCE</span>

            <h2>
              Book Your <span>{car.name}</span>
            </h2>

            <p className="booking-price">
              {formatPrice(pricePerDay)} / day
            </p>

            {!isAuthenticated && (
              <p className="booking-login-message">
                Please <Link to="/login">login</Link> before booking.
              </p>
            )}

            {isAuthenticated && !canBook && (
              <div className="booking-verification-message">
                {user?.verificationStatus === "pending" ? (
                  <>
                    <Clock size={22} />
                    <h3>Verification Under Review</h3>
                    <p>Your documents are awaiting admin approval.</p>
                  </>
                ) : user?.verificationStatus === "rejected" ? (
                  <>
                    <AlertCircle size={22} />
                    <h3>Verification Rejected</h3>
                    <p>
                      Please review the rejection reason and resubmit your
                      documents.
                    </p>
                    {user?.verificationRejectionReason && (
                      <p>
                        <strong>Reason:</strong>{" "}
                        {user.verificationRejectionReason}
                      </p>
                    )}
                    <Link to="/my-profile" onClick={onClose}>
                      Update Documents
                    </Link>
                  </>
                ) : (
                  <>
                    <ShieldCheck size={22} />
                    <h3>Verification Required</h3>
                    <p>
                      Complete your profile and submit your Aadhaar and driving
                      licence documents.
                    </p>
                    <Link to="/my-profile" onClick={onClose}>
                      Complete Verification
                    </Link>
                  </>
                )}
              </div>
            )}

            {canBook && !showSummary && (
              <form onSubmit={handleReview}>
                <label>Pickup Date</label>
                <input
                  type="date"
                  min={today}
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  required
                />

                <label>Return Date</label>
                <input
                  type="date"
                  min={startDate || today}
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  required
                />

                {error && <p className="booking-error">{error}</p>}

                <button type="submit" className="booking-submit">
                  Review Booking
                </button>
              </form>
            )}

            {canBook && showSummary && !showTerms && (
              <div className="booking-summary">
                <div className="booking-summary-heading">
                  <Car size={21} />
                  <h3>Booking Summary</h3>
                </div>

                <div className="booking-summary-row">
                  <span>Car</span>
                  <strong>{car.name}</strong>
                </div>

                <div className="booking-summary-row">
                  <span>Pickup Date</span>
                  <strong>{formatDate(startDate)}</strong>
                </div>

                <div className="booking-summary-row">
                  <span>Return Date</span>
                  <strong>{formatDate(endDate)}</strong>
                </div>

                <div className="booking-summary-row">
                  <span>Total Rental Days</span>
                  <strong>{totalDays} days</strong>
                </div>

                <div className="booking-summary-row">
                  <span>Price Per Day</span>
                  <strong>{formatPrice(pricePerDay)}</strong>
                </div>

                <div className="booking-summary-total">
                  <span>
                    <IndianRupee size={18} />
                    Total Rental Amount
                  </span>
                  <strong>{formatPrice(totalAmount)}</strong>
                </div>

                <div className="booking-summary-row">
                  <span>Non-refundable advance (pay now)</span>
                  <strong>{formatPrice(ADVANCE_AMOUNT)}</strong>
                </div>

                <div className="booking-summary-row">
                  <span>Remaining balance (pay at pickup)</span>
                  <strong>{formatPrice(remainingBalance)}</strong>
                </div>

                <p className="booking-summary-note">
                  Pay ₹500 now to confirm your booking. The remaining balance
                  can be paid online only during the final 24 hours before
                  pickup.
                </p>

                {error && <p className="booking-error">{error}</p>}

                <button
                  className="booking-submit"
                  onClick={handleContinueToTerms}
                >
                  Continue to Terms & Conditions
                </button>

                <button
                  type="button"
                  className="booking-back-button"
                  onClick={() => {
                    setShowSummary(false);
                    setError("");
                  }}
                >
                  Change Dates
                </button>
              </div>
            )}

            {canBook && showTerms && (
              <div className="booking-terms">
                <div className="booking-summary-heading">
                  <FileText size={21} />
                  <h3>Terms & Conditions</h3>
                </div>

                <p>
                  Please read and accept the following booking conditions
                  before proceeding.
                </p>

                <h3>1. Booking and Payment Policy</h3>
                <ul className="booking-terms-list">
                  <li>
                    A fixed advance payment of ₹500 is required to confirm
                    your booking.
                  </li>
                  <li>
                    The ₹500 advance payment is strictly non-refundable,
                    including in case of cancellation.
                  </li>
                  <li>
                    The remaining rental balance must be paid on the pickup
                    date.
                  </li>
                  <li>
                    Online payment of the remaining balance is available only
                    during the final 24 hours before pickup.
                  </li>
                  <li>
                    Your booking and rental amount are subject to
                    server-side verification.
                  </li>
                </ul>

                <h3>2. Cancellation Policy</h3>
                <ul className="booking-terms-list">
                  <li>
                    If you cancel your booking, the ₹500 advance payment will
                    not be refunded.
                  </li>
                  <li>
                    Any remaining unpaid rental balance will not be charged
                    after cancellation.
                  </li>
                </ul>

                <h3>3. Customer Verification</h3>
                <ul className="booking-terms-list">
                  <li>
                    You must have an approved customer verification profile
                    before renting a vehicle.
                  </li>
                  <li>
                    You are responsible for providing accurate booking
                    information and valid documents.
                  </li>
                </ul>

                <h3>4. Vehicle Responsibility</h3>
                <ul className="booking-terms-list">
                  <li>
                    The customer must return the vehicle in the agreed
                    condition.
                  </li>
                  <li>
                    Any damage, penalties or additional charges may be
                    recovered according to the rental agreement.
                  </li>
                </ul>

                <label className="booking-terms-accept">
                  <input
                    type="checkbox"
                    checked={acceptedTerms}
                    onChange={(e) => {
                      setAcceptedTerms(e.target.checked);
                      setError("");
                    }}
                  />
                  <span>
                    I have read and agree to the Booking Terms & Conditions
                    and Cancellation Policy.
                  </span>
                </label>

                {error && <p className="booking-error">{error}</p>}

                <div className="booking-terms-actions">
                  <button
                    type="button"
                    className="booking-back"
                    onClick={() => {
                      setShowTerms(false);
                      setAcceptedTerms(false);
                      setError("");
                    }}
                  >
                    <ArrowLeft size={15} /> Back
                  </button>

                  <button
                    type="button"
                    className="booking-submit"
                    onClick={handleBooking}
                    disabled={!acceptedTerms || loading}
                  >
                    {loading ? "Processing..." : "Accept & Pay ₹500"}
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export default BookingModal;