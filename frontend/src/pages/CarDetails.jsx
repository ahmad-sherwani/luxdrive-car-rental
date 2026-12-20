
import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Fuel,
  Settings,
  Users,
  CalendarDays,
  ShieldCheck,
} from "lucide-react";

import api from "../services/api";
import Navbar from "../components/Navbar";
import BookingModal from "../components/BookingModal";
import "./CarDetails.css";

// Convert stored image paths into complete backend URLs
const getCarImageUrl = (image) => {
  if (!image) return "";

  if (image.startsWith("http://") || image.startsWith("https://")) {
    return image;
  }

  const serverUrl = (
    import.meta.env.VITE_API_URL || "http://localhost:5000/api"
  ).replace(/\/api\/?$/, "");

  return `${serverUrl}${image.startsWith("/") ? "" : "/"}${image}`;
};

function CarDetails() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [car, setCar] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedImage, setSelectedImage] = useState(0);
  const [bookingOpen, setBookingOpen] = useState(false);

  useEffect(() => {
    const fetchCar = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await api.get(`/cars/${id}`);

        setCar(response.data.car || response.data);
        setSelectedImage(0);
      } catch (err) {
        setError(
          err.response?.data?.message || "Unable to load car details."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchCar();
  }, [id]);

  if (loading) {
    return (
      <div className="details-message">
        Loading car details...
      </div>
    );
  }

  if (error || !car) {
    return (
      <div className="details-message">
        <p>{error || "Car not found."}</p>

        <button onClick={() => navigate("/cars")}>
          Back to Collection
        </button>
      </div>
    );
  }

  const images = car.images?.filter(Boolean) || [];

  return (
    <div className="car-details-page">
      <Navbar />

      <div className="details-container">
        <button
          className="details-back-button"
          onClick={() => navigate("/cars")}
        >
          <ArrowLeft size={17} />
          Back to Collection
        </button>

        <div className="details-layout">
          {/* CAR IMAGE GALLERY */}
          <div className="details-gallery">
            <div className="details-main-image">
              {images.length > 0 ? (
                <img
                  src={getCarImageUrl(images[selectedImage])}
                  alt={car.name}
                />
              ) : (
                <div className="details-placeholder">
                  {car.brand}
                </div>
              )}

              <span
                className={`details-availability ${
                  car.isAvailable ? "available" : "unavailable"
                }`}
              >
                {car.isAvailable ? "AVAILABLE" : "UNAVAILABLE"}
              </span>
            </div>

            {/* IMAGE THUMBNAILS */}
            {images.length > 1 && (
              <div className="details-thumbnails">
                {images.map((image, index) => (
                  <button
                    key={index}
                    className={
                      selectedImage === index ? "selected" : ""
                    }
                    onClick={() => setSelectedImage(index)}
                  >
                    <img
                      src={getCarImageUrl(image)}
                      alt={`${car.name} ${index + 1}`}
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* CAR INFORMATION */}
          <div className="details-information">
            <span className="eyebrow">
              {car.brand} · {car.year}
            </span>

            <h1>{car.name}</h1>

            <p className="details-model">
              {car.model}
            </p>

            <div className="details-price">
              <strong>
                ₹{car.pricePerDay?.toLocaleString("en-IN")}
              </strong>
              <span>/ day</span>
            </div>

            <p className="details-description">
              {car.description ||
                "Experience premium comfort and performance with this luxury vehicle."}
            </p>

            {/* SPECIFICATIONS */}
            <div className="details-specifications">
              <div>
                <Fuel />
                <span>Fuel Type</span>
                <strong>{car.fuelType}</strong>
              </div>

              <div>
                <Settings />
                <span>Transmission</span>
                <strong>{car.transmission}</strong>
              </div>

              <div>
                <Users />
                <span>Seating</span>
                <strong>{car.seats} Seats</strong>
              </div>

              <div>
                <CalendarDays />
                <span>Model Year</span>
                <strong>{car.year}</strong>
              </div>
            </div>

            <div className="details-assurance">
              <ShieldCheck size={19} />
              Premium rental experience with LUXDRIVE.
            </div>

            {/* BOOKING BUTTON */}
            <button
              className="details-book-button"
              disabled={!car.isAvailable}
              onClick={() => setBookingOpen(true)}
            >
              {car.isAvailable
                ? "Book This Car"
                : "Currently Unavailable"}

              <ArrowRight size={18} />
            </button>
          </div>
        </div>
      </div>

      {/* BOOKING MODAL */}
      {bookingOpen && (
        <BookingModal
          car={car}
          onClose={() => setBookingOpen(false)}
        />
      )}
    </div>
  );
}

export default CarDetails;