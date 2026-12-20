
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import {
  ArrowRight,
  CarFront,
  ShieldCheck,
  Headphones,
  Gauge,
  Fuel,
  Users,
  Settings,
} from "lucide-react";

import Navbar from "../components/Navbar";
import api from "../services/api";
import "../App.css";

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

function Home() {
  const navigate = useNavigate();

  const [cars, setCars] = useState([]);
  const [loadingCars, setLoadingCars] = useState(true);

  useEffect(() => {
    const fetchCars = async () => {
      try {
        const response = await api.get("/cars");
        setCars(response.data.cars || []);
      } catch (error) {
        console.error("Error fetching cars:", error);
      } finally {
        setLoadingCars(false);
      }
    };

    fetchCars();
  }, []);

  return (
    <div className="website">
      <Navbar />

      <main>
        {/* HERO SECTION */}
        <section className="hero">
          <div className="hero-overlay"></div>

          <div className="hero-content">
            <span className="eyebrow">
              THE ART OF LUXURY DRIVING
            </span>

            <h1>
              Drive Beyond
              <br />
              The <span>Ordinary.</span>
            </h1>

            <p>
              Experience extraordinary journeys with our exclusive
              collection of premium luxury vehicles.
            </p>

            <div className="hero-buttons">
              <Link to="/cars" className="primary-button">
                Explore Collection <ArrowRight size={18} />
              </Link>

              <a href="#about" className="secondary-button">
                Discover More
              </a>
            </div>
          </div>

          <div className="hero-bottom">
            <span>01 — PREMIUM COLLECTION</span>
            <span>EXPERIENCE THE DIFFERENCE</span>
          </div>
        </section>

        {/* FEATURES SECTION */}
        <section className="features" id="about">
          <div className="feature">
            <CarFront />
            <div>
              <h3>Premium Fleet</h3>
              <p>Exceptional luxury vehicles</p>
            </div>
          </div>

          <div className="feature">
            <ShieldCheck />
            <div>
              <h3>Safe & Secure</h3>
              <p>Reliable booking experience</p>
            </div>
          </div>

          <div className="feature">
            <Headphones />
            <div>
              <h3>24/7 Support</h3>
              <p>Always here to assist you</p>
            </div>
          </div>

          <div className="feature">
            <Gauge />
            <div>
              <h3>Unmatched Comfort</h3>
              <p>Travel in complete luxury</p>
            </div>
          </div>
        </section>

        {/* EXCLUSIVE COLLECTION */}
        <section className="collection" id="cars">
          <div className="section-heading">
            <div>
              <span className="eyebrow">CURATED FOR YOU</span>
              <h2>Our Exclusive Collection</h2>
              <p>
                Find the perfect car for your next extraordinary journey.
              </p>
            </div>

            <Link to="/cars" className="view-all">
              Explore Collection <ArrowRight size={17} />
            </Link>
          </div>

          {loadingCars ? (
            <div className="cars-message">
              Loading our exclusive collection...
            </div>
          ) : cars.length === 0 ? (
            <div className="cars-message">
              No cars available right now.
            </div>
          ) : (
            <div className="car-grid">
              {cars.map((car) => (
                <article className="car-card" key={car._id}>
                  <div className="car-image">
                    {car.images?.[0] ? (
                      <img
                        src={getCarImageUrl(car.images[0])}
                        alt={car.name}
                      />
                    ) : (
                      <div className="car-image-placeholder">
                        {car.brand}
                      </div>
                    )}

                    <span className="car-category">
                      {car.brand}
                    </span>
                  </div>

                  <div className="car-info">
                    <span className="car-brand">
                      {car.brand} · {car.year}
                    </span>

                    <h3>{car.name}</h3>

                    <div className="database-car-details">
                      <span>
                        <Fuel size={16} /> {car.fuelType}
                      </span>

                      <span>
                        <Settings size={16} /> {car.transmission}
                      </span>

                      <span>
                        <Users size={16} /> {car.seats} Seats
                      </span>
                    </div>

                    <div className="car-price">
                      <div>
                        <strong>
                          ₹{car.pricePerDay?.toLocaleString("en-IN")}
                        </strong>
                        <span> / day</span>
                      </div>

                      <button
                        className="book-car-button"
                        disabled={!car.isAvailable}
                        onClick={() => navigate(`/cars/${car._id}`)}
                      >
                        {car.isAvailable ? "Explore" : "Unavailable"}
                        <ArrowRight size={17} />
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* CONTACT / CTA SECTION */}
        <section className="cta-section" id="contact">
          <span className="eyebrow">YOUR JOURNEY STARTS HERE</span>

          <h2>
            Make Every Drive
            <br />
            An <span>Experience.</span>
          </h2>

          <Link to="/cars" className="primary-button">
            Find Your Perfect Car <ArrowRight size={18} />
          </Link>
        </section>
      </main>

      {/* FOOTER */}
      <footer className="footer">
        <a href="/" className="logo">
          LUX<span>DRIVE</span>
        </a>

        <p>© 2026 LUXDRIVE. All rights reserved.</p>
      </footer>
    </div>
  );
}

export default Home;