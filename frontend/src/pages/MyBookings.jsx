
import { useEffect, useState, useCallback } from "react";
import {
  CalendarDays,
  CarFront,
  XCircle,
  IndianRupee,
  CreditCard,
  CheckCircle,
  Clock,
} from "lucide-react";

import Navbar from "../components/Navbar";
import api from "../services/api";
import "./MyBookings.css";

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

const getCarImageUrl = (image) => {
  if (!image) return "";

  if (image.startsWith("http://") || image.startsWith("https://")) {
    return image;
  }

  const apiUrl = import.meta.env.VITE_API_URL || "http://localhost:5000/api";
  const serverUrl = apiUrl.replace(/\/api\/?$/, "");

  if (image.startsWith("/uploads/")) {
    return `${serverUrl}${image}`;
  }

  return `${serverUrl}/uploads/cars/${image}`;
};

function MyBookings() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cancelLoading, setCancelLoading] = useState("");
  const [paymentLoading, setPaymentLoading] = useState("");
  const [currentTime, setCurrentTime] = useState(Date.now());

  const fetchBookings = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/bookings/my-bookings");
      setBookings(response.data.bookings || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load your bookings."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBookings();
  }, [fetchBookings]);

  // Refresh the availability check periodically.
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTime(Date.now());
    }, 30000);

    return () => clearInterval(interval);
  }, []);

  const handleCancel = async (bookingId) => {
    const confirmed = window.confirm(
      "Are you sure you want to cancel this booking? The ₹500 advance is non-refundable."
    );

    if (!confirmed) return;

    try {
      setCancelLoading(bookingId);

      await api.put(`/bookings/${bookingId}/cancel`);

      await fetchBookings();
    } catch (err) {
      alert(
        err.response?.data?.message ||
          "Unable to cancel this booking."
      );
    } finally {
      setCancelLoading("");
    }
  };

  const handleBalancePayment = async (booking) => {
    try {
      setPaymentLoading(booking._id);

      const scriptLoaded = await loadRazorpayScript();

      if (!scriptLoaded) {
        alert("Unable to load Razorpay. Please check your internet connection.");
        return;
      }

      // Ask the backend to create the remaining balance order.
      const orderResponse = await api.post(
        "/bookings/create-balance-order",
        {
          bookingId: booking._id,
        }
      );

      const order = orderResponse.data;

      const options = {
        key: order.keyId,
        amount: order.amount || Number(booking.balanceAmount) * 100,
        currency: order.currency || "INR",
        name: "LUXDRIVE",
        description: `Remaining rental balance - ${booking.car?.name || "Car Rental"}`,
        order_id: order.orderId,

        theme: {
          color: "#c9a96e",
        },

        handler: async function (paymentResponse) {
          try {
            setPaymentLoading(booking._id);

            const verificationResponse = await api.post(
              "/bookings/verify-balance-payment",
              {
                bookingId: booking._id,
                razorpay_order_id: paymentResponse.razorpay_order_id,
                razorpay_payment_id: paymentResponse.razorpay_payment_id,
                razorpay_signature: paymentResponse.razorpay_signature,
              }
            );

            if (verificationResponse.data.success) {
              alert("Remaining balance paid successfully!");
              await fetchBookings();
            } else {
              alert(
                verificationResponse.data.message ||
                  "Balance payment verification failed."
              );
            }
          } catch (err) {
            alert(
              err.response?.data?.message ||
                "Payment verification failed. Please contact support if money was deducted."
            );
          } finally {
            setPaymentLoading("");
          }
        },

        modal: {
          ondismiss: function () {
            setPaymentLoading("");
          },
        },
      };

      const razorpay = new window.Razorpay(options);

      razorpay.on("payment.failed", function (response) {
        alert(
          response.error?.description ||
            "Payment failed. Please try again."
        );
        setPaymentLoading("");
      });

      razorpay.open();
      setPaymentLoading("");
    } catch (err) {
      alert(
        err.response?.data?.message ||
          "Unable to start balance payment. Please try again."
      );
      setPaymentLoading("");
    }
  };

  const formatDate = (date) => {
    if (!date) return "Not available";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  const formatPrice = (amount) =>
    `₹${Number(amount || 0).toLocaleString("en-IN")}`;

  const getCar = (booking) => booking.car || booking.carId || {};

  const getStatusClass = (status) =>
    status?.toLowerCase().replace(/\s+/g, "-") || "pending";

  const canPayBalance = (booking) => {
    if (
      booking.status !== "Confirmed" ||
      booking.advancePaymentStatus !== "Paid" ||
      booking.balancePaymentStatus === "Paid" ||
      !booking.balancePaymentAvailableAt ||
      !booking.startDate
    ) {
      return false;
    }

    const now = currentTime;
    const availableAt = new Date(
      booking.balancePaymentAvailableAt
    ).getTime();
    const pickupTime = new Date(booking.startDate).getTime();

    return (
      Number.isFinite(availableAt) &&
      Number.isFinite(pickupTime) &&
      now >= availableAt &&
      now <= pickupTime
    );
  };

  return (
    <div className="my-bookings-page">
      <Navbar />

      <div className="my-bookings-container">
        <div className="my-bookings-heading">
          <span className="eyebrow">YOUR LUXDRIVE ACCOUNT</span>
          <h1>
            My <span>Bookings.</span>
          </h1>
          <p>Manage your reservations and rental journeys.</p>
        </div>

        {loading ? (
          <div className="bookings-message">
            Loading your bookings...
          </div>
        ) : error ? (
          <div className="bookings-message error-message">
            {error}
            <button onClick={fetchBookings}>Try Again</button>
          </div>
        ) : bookings.length === 0 ? (
          <div className="empty-bookings">
            <CarFront size={45} />
            <h2>No Bookings Yet</h2>
            <p>Your next luxury journey is waiting for you.</p>
            <a href="/cars">Explore Collection</a>
          </div>
        ) : (
          <div className="my-bookings-list">
            {bookings.map((booking) => {
              const car = getCar(booking);
              const carName =
                car.name || car.brand || "Rental Vehicle";
              const rawImage = car.images?.[0] || car.image;
              const image = getCarImageUrl(rawImage);

              const isCancelled = booking.status === "Cancelled";
              const isCompleted = booking.status === "Completed";
              const isBalancePaid =
                booking.balancePaymentStatus === "Paid";

              const showPayNow = canPayBalance(booking);

              return (
                <article
                  className="my-booking-card"
                  key={booking._id}
                >
                  <div className="my-booking-image">
                    {image ? (
                      <img src={image} alt={carName} />
                    ) : (
                      <div className="booking-image-placeholder">
                        <CarFront size={45} />
                      </div>
                    )}
                  </div>

                  <div className="my-booking-info">
                    <div className="my-booking-top">
                      <div>
                        <span className="booking-label">
                          LUXDRIVE RESERVATION
                        </span>
                        <h2>{carName}</h2>
                      </div>

                      <span
                        className={`booking-status ${getStatusClass(
                          booking.status
                        )}`}
                      >
                        {booking.status || "Pending"}
                      </span>
                    </div>

                    <div className="booking-dates">
                      <div>
                        <CalendarDays size={17} />
                        <span>Pickup</span>
                        <strong>
                          {formatDate(booking.startDate)}
                        </strong>
                      </div>

                      <div>
                        <CalendarDays size={17} />
                        <span>Return</span>
                        <strong>
                          {formatDate(booking.endDate)}
                        </strong>
                      </div>
                    </div>

                    <div className="my-booking-payment-details">
                      <h3>Payment Details</h3>

                      <div className="booking-summary-row">
                        <span>Total Rental Amount</span>
                        <strong>
                          {formatPrice(booking.totalAmount)}
                        </strong>
                      </div>

                      <div className="booking-summary-row">
                        <span>Advance Paid</span>
                        <strong>
                          {formatPrice(booking.advanceAmount)}
                        </strong>
                      </div>

                      <div className="booking-summary-row">
                        <span>Advance Payment Status</span>
                        <strong>
                          {booking.advancePaymentStatus || "Not Applicable"}
                        </strong>
                      </div>

                      <div className="booking-summary-row">
                        <span>Remaining Balance</span>
                        <strong>
                          {formatPrice(booking.balanceAmount)}
                        </strong>
                      </div>

                      <div className="booking-summary-row">
                        <span>Balance Payment Status</span>
                        <strong>
                          {booking.balancePaymentStatus || "Not Applicable"}
                        </strong>
                      </div>

                      <div className="booking-summary-row">
                        <span>Overall Payment Status</span>
                        <strong>{booking.paymentStatus || "Pending"}</strong>
                      </div>
                    </div>

                    {showPayNow && (
                      <div className="booking-balance-payment">
                        <div>
                          <Clock size={18} />
                          <span>
                            Your balance payment window is now open.
                          </span>
                        </div>

                        <button
                          className="pay-balance-button"
                          disabled={paymentLoading === booking._id}
                          onClick={() =>
                            handleBalancePayment(booking)
                          }
                        >
                          <CreditCard size={17} />
                          {paymentLoading === booking._id
                            ? "Processing..."
                            : `Pay Now ${formatPrice(booking.balanceAmount)}`}
                        </button>
                      </div>
                    )}

                    {booking.status === "Confirmed" &&
                      booking.advancePaymentStatus === "Paid" &&
                      !isBalancePaid &&
                      !showPayNow &&
                      !isCancelled && (
                        <div className="booking-payment-waiting">
                          <Clock size={17} />
                          <span>
                            Remaining balance payment will become available
                            during the final 24 hours before pickup.
                          </span>
                        </div>
                      )}

                    {isBalancePaid && (
                      <div className="booking-payment-success">
                        <CheckCircle size={17} />
                        <span>Full rental amount paid successfully.</span>
                      </div>
                    )}

                    <div className="my-booking-bottom">
                      <div className="booking-total">
                        <span>Total Amount</span>
                        <strong>
                          {formatPrice(booking.totalAmount)}
                        </strong>
                      </div>

                      {!isCancelled &&
                        !isCompleted &&
                        booking.status !== "Paid" && (
                          <button
                            className="cancel-booking-button"
                            disabled={cancelLoading === booking._id}
                            onClick={() => handleCancel(booking._id)}
                          >
                            <XCircle size={16} />
                            {cancelLoading === booking._id
                              ? "Cancelling..."
                              : "Cancel Booking"}
                          </button>
                        )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default MyBookings;