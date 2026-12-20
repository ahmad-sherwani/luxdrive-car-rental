
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Fuel,
  Users,
  Settings,
  Search,
} from "lucide-react";

import api from "../services/api";
import Navbar from "../components/Navbar";
import "./Cars.css";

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

function Cars() {
  const navigate = useNavigate();

  const [cars, setCars] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [fuelFilter, setFuelFilter] = useState("All");
  const [transmissionFilter, setTransmissionFilter] = useState("All");
  const [sortOrder, setSortOrder] = useState("default");

  useEffect(() => {
    const fetchCars = async () => {
      try {
        const response = await api.get("/cars");
        setCars(response.data.cars || []);
      } catch (err) {
        setError(
          err.response?.data?.message ||
            "Unable to load cars. Please try again."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchCars();
  }, []);

  const filteredCars = cars
    .filter((car) => {
      const searchText = search.toLowerCase().trim();

      const matchesSearch =
        car.name?.toLowerCase().includes(searchText) ||
        car.brand?.toLowerCase().includes(searchText) ||
        car.model?.toLowerCase().includes(searchText);

      const matchesFuel =
        fuelFilter === "All" || car.fuelType === fuelFilter;

      const matchesTransmission =
        transmissionFilter === "All" ||
        car.transmission === transmissionFilter;

      return matchesSearch && matchesFuel && matchesTransmission;
    })
    .sort((a, b) => {
      if (sortOrder === "low") {
        return a.pricePerDay - b.pricePerDay;
      }

      if (sortOrder === "high") {
        return b.pricePerDay - a.pricePerDay;
      }

      return 0;
    });

  if (loading) {
    return <div className="cars-message">Loading our collection...</div>;
  }

  if (error) {
    return <div className="cars-message error-message">{error}</div>;
  }

  return (
    <div className="cars-page">
      <Navbar />

      <div className="cars-heading">
        <span className="eyebrow">THE LUXDRIVE COLLECTION</span>
        <h1>
          Find Your Perfect <span>Drive.</span>
        </h1>
        <p>Explore our exclusive collection of premium vehicles.</p>
      </div>

      <div className="cars-filters">
        <div className="cars-search">
          <Search size={19} />

          <input
            type="text"
            placeholder="Search by car name, brand or model..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <select
          value={fuelFilter}
          onChange={(e) => setFuelFilter(e.target.value)}
        >
          <option value="All">All Fuel Types</option>
          <option value="Petrol">Petrol</option>
          <option value="Diesel">Diesel</option>
          <option value="Electric">Electric</option>
          <option value="Hybrid">Hybrid</option>
        </select>

        <select
          value={transmissionFilter}
          onChange={(e) => setTransmissionFilter(e.target.value)}
        >
          <option value="All">All Transmissions</option>
          <option value="Automatic">Automatic</option>
          <option value="Manual">Manual</option>
        </select>

        <select
          value={sortOrder}
          onChange={(e) => setSortOrder(e.target.value)}
        >
          <option value="default">Sort By: Default</option>
          <option value="low">Price: Low to High</option>
          <option value="high">Price: High to Low</option>
        </select>
      </div>

      <p className="cars-result-count">
        Showing {filteredCars.length} of {cars.length} vehicles
      </p>

      {filteredCars.length === 0 ? (
        <div className="cars-message">
          No matching cars found. Try changing your filters.
        </div>
      ) : (
        <div className="cars-grid">
          {filteredCars.map((car) => (
            <article className="database-car-card" key={car._id}>
              <div className="database-car-image">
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

                <span className="available-tag">
                  {car.isAvailable ? "AVAILABLE" : "UNAVAILABLE"}
                </span>
              </div>

              <div className="database-car-info">
                <span className="car-brand">
                  {car.brand} {"\u00B7"} {car.year}
                </span>

                <h2>{car.name}</h2>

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

                <div className="database-car-bottom">
                  <div className="database-car-price">
                    <strong>
                      {"\u20B9"}
                      {car.pricePerDay?.toLocaleString("en-IN")}
                    </strong>
                    <span>/ day</span>
                  </div>

                  <button
                    className="car-explore-button"
                    disabled={!car.isAvailable}
                    onClick={() => navigate(`/cars/${car._id}`)}
                  >
                    Explore <ArrowRight size={17} />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

export default Cars;