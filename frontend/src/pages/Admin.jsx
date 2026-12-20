
import { useEffect, useState } from "react";
import {
  LayoutDashboard,
  CarFront,
  Users,
  CalendarDays,
  IndianRupee,
  LogOut,
  RefreshCw,
  Menu,
  X,
  Plus,
  Pencil,
  Trash2,
  Save,
  FileCheck,
  Eye,
  CheckCircle,
  XCircle,
  UserCircle,
} from "lucide-react";

import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import api from "../services/api";
import "./Admin.css";

const getServerUrl = () =>
  (import.meta.env.VITE_API_URL || "http://localhost:5000/api")
    .replace(/\/api\/?$/, "");

const getCarImageUrl = (image) => {
  if (!image) return "";

  if (image.startsWith("http://") || image.startsWith("https://")) {
    return image;
  }

  return `${getServerUrl()}${image.startsWith("/") ? "" : "/"}${image}`;
};

const getProfilePhotoUrl = (photo) => {
  if (!photo) return "";

  if (photo.startsWith("http://") || photo.startsWith("https://")) {
    return photo;
  }

  if (photo.startsWith("/uploads/")) {
    return `${getServerUrl()}${photo}`;
  }

  return `${getServerUrl()}/uploads/profiles/${photo}`;
};

function Admin() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState("dashboard");
  const [stats, setStats] = useState({});
  const [cars, setCars] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [users, setUsers] = useState([]);
  const [verifications, setVerifications] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);

  const [carFormOpen, setCarFormOpen] = useState(false);
  const [editingCarId, setEditingCarId] = useState(null);
  const [carSaving, setCarSaving] = useState(false);
  const [carImage, setCarImage] = useState(null);
  const [carImagePreview, setCarImagePreview] = useState("");

  const [reviewingId, setReviewingId] = useState(null);
  const [preview, setPreview] = useState(null);
  const [previewLoading, setPreviewLoading] = useState(false);

  const emptyCarForm = {
    name: "",
    brand: "",
    model: "",
    year: new Date().getFullYear(),
    pricePerDay: "",
    fuelType: "Petrol",
    transmission: "Automatic",
    seats: 5,
    images: "",
    description: "",
    isAvailable: true,
  };

  const [carForm, setCarForm] = useState(emptyCarForm);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      setError("");

      const [
        statsRes,
        carsRes,
        bookingsRes,
        usersRes,
        verificationsRes,
      ] = await Promise.all([
        api.get("/admin/dashboard-stats"),
        api.get("/cars"),
        api.get("/admin/bookings"),
        api.get("/admin/users"),
        api.get("/admin/verifications"),
      ]);

      setStats(statsRes.data.stats || {});
      setCars(carsRes.data.cars || []);
      setBookings(bookingsRes.data.bookings || []);
      setUsers(usersRes.data.users || []);
      setVerifications(verificationsRes.data.users || []);
    } catch (err) {
      console.error("Admin dashboard error:", err);
      setError(
        err.response?.data?.message ||
          "Unable to load admin dashboard."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  useEffect(() => {
    return () => {
      if (preview?.isObjectUrl && preview.url) {
        URL.revokeObjectURL(preview.url);
      }
    };
  }, [preview]);

  useEffect(() => {
    return () => {
      if (carImagePreview.startsWith("blob:")) {
        URL.revokeObjectURL(carImagePreview);
      }
    };
  }, [carImagePreview]);

  const handleStatusChange = async (bookingId, status) => {
    try {
      await api.put(`/admin/bookings/${bookingId}`, { status });
      await fetchDashboardData();
    } catch (err) {
      alert(
        err.response?.data?.message ||
          "Unable to update booking status."
      );
    }
  };

  const handleCarInputChange = (e) => {
    const { name, value, type, checked } = e.target;

    setCarForm((previous) => ({
      ...previous,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleCarImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

    if (!allowedTypes.includes(file.type)) {
      alert("Only JPG, PNG and WEBP images are allowed.");
      e.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      alert("Image size must not exceed 5 MB.");
      e.target.value = "";
      return;
    }

    setCarImage(file);
    setCarImagePreview(URL.createObjectURL(file));
  };

  const openAddCarForm = () => {
    setEditingCarId(null);
    setCarForm({ ...emptyCarForm });
    setCarImage(null);
    setCarImagePreview("");
    setCarFormOpen(true);
  };

  const openEditCarForm = (car) => {
    setEditingCarId(car._id);

    setCarForm({
      name: car.name || "",
      brand: car.brand || "",
      model: car.model || "",
      year: car.year || new Date().getFullYear(),
      pricePerDay: car.pricePerDay || "",
      fuelType: car.fuelType || "Petrol",
      transmission: car.transmission || "Automatic",
      seats: car.seats || 5,
      images: "",
      description: car.description || "",
      isAvailable: car.isAvailable ?? true,
    });

    setCarImage(null);
    setCarImagePreview(
      car.images?.[0] ? getCarImageUrl(car.images[0]) : ""
    );

    setCarFormOpen(true);
  };

  const handleCarSubmit = async (e) => {
    e.preventDefault();

    if (!editingCarId && !carImage) {
      alert("Please select a car image.");
      return;
    }

    try {
      setCarSaving(true);

      const formData = new FormData();

      formData.append("name", carForm.name);
      formData.append("brand", carForm.brand);
      formData.append("model", carForm.model);
      formData.append("year", Number(carForm.year));
      formData.append("pricePerDay", Number(carForm.pricePerDay));
      formData.append("fuelType", carForm.fuelType);
      formData.append("transmission", carForm.transmission);
      formData.append("seats", Number(carForm.seats));
      formData.append("description", carForm.description);
      formData.append("isAvailable", String(carForm.isAvailable));

      if (carImage) {
        formData.append("carImage", carImage);
      }

      if (editingCarId) {
        await api.put(`/cars/${editingCarId}`, formData);
      } else {
        await api.post("/cars", formData);
      }

      const wasEditing = Boolean(editingCarId);

      setCarFormOpen(false);
      setEditingCarId(null);
      setCarForm({ ...emptyCarForm });
      setCarImage(null);
      setCarImagePreview("");

      await fetchDashboardData();

      alert(
        wasEditing
          ? "Car updated successfully!"
          : "Car added successfully!"
      );
    } catch (err) {
      alert(
        err.response?.data?.message ||
          "Unable to save car."
      );
    } finally {
      setCarSaving(false);
    }
  };

  const handleDeleteCar = async (carId) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this car?"
    );

    if (!confirmed) return;

    try {
      await api.delete(`/cars/${carId}`);
      await fetchDashboardData();
      alert("Car deleted successfully!");
    } catch (err) {
      alert(
        err.response?.data?.message ||
          "Unable to delete car."
      );
    }
  };

  // Open a customer's profile photo in a large preview.
  const handleProfilePhotoPreview = (customer) => {
    const photoUrl = getProfilePhotoUrl(customer.profilePhoto);

    if (!photoUrl) {
      alert("This customer has not uploaded a profile photo.");
      return;
    }

    setPreview({
      url: photoUrl,
      type: "image/profile",
      title: "Customer Profile Photo",
      customerName: customer.name,
      isObjectUrl: false,
    });
  };

  // Open private Aadhaar or driving licence document.
  const handleDocumentPreview = async (customer, documentType) => {
    try {
      setPreviewLoading(true);

      const response = await api.get(
        `/admin/verifications/${customer._id}/documents/${documentType}`,
        { responseType: "blob" }
      );

      const url = URL.createObjectURL(response.data);

      setPreview({
        url,
        type: response.data.type,
        title:
          documentType === "aadhaarDocument"
            ? "Aadhaar Document"
            : "Driving Licence",
        customerName: customer.name,
        isObjectUrl: true,
      });
    } catch (err) {
      alert(
        err.response?.data?.message ||
          "Unable to open this document."
      );
    } finally {
      setPreviewLoading(false);
    }
  };

  const closePreview = () => {
    setPreview(null);
  };

  const handleVerificationReview = async (customerId, status) => {
    let rejectionReason = "";

    if (status === "rejected") {
      rejectionReason = window.prompt(
        "Enter the reason for rejecting this verification:"
      );

      if (rejectionReason === null) return;

      rejectionReason = rejectionReason.trim();

      if (!rejectionReason) {
        alert("Please enter a rejection reason.");
        return;
      }
    }

    const confirmed = window.confirm(
      status === "approved"
        ? "Approve this customer's verification?"
        : "Reject this customer's verification?"
    );

    if (!confirmed) return;

    try {
      setReviewingId(customerId);

      await api.put(`/admin/verifications/${customerId}`, {
        status,
        ...(status === "rejected" && { rejectionReason }),
      });

      alert(
        status === "approved"
          ? "Customer verification approved!"
          : "Customer verification rejected."
      );

      await fetchDashboardData();
    } catch (err) {
      alert(
        err.response?.data?.message ||
          "Unable to update verification."
      );
    } finally {
      setReviewingId(null);
    }
  };

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const advanceCollected = bookings.reduce(
    (total, booking) =>
      total +
      (booking.advancePaymentStatus === "Paid"
        ? Number(booking.advanceAmount || 0)
        : 0),
    0
  );

  const balanceCollected = bookings.reduce(
    (total, booking) =>
      total +
      (booking.balancePaymentStatus === "Paid"
        ? Number(booking.balanceAmount || 0)
        : 0),
    0
  );

  const navigation = [
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { id: "cars", label: "Manage Cars", icon: CarFront },
    { id: "bookings", label: "Bookings", icon: CalendarDays },
    { id: "users", label: "Customers", icon: Users },
    { id: "verification", label: "Verification", icon: FileCheck },
  ];

  return (
    <div className="admin-layout">
      <aside className={`admin-sidebar ${menuOpen ? "open" : ""}`}>
        <div className="admin-logo">
          LUX<span>DRIVE</span>
          <small>ADMIN PANEL</small>
        </div>

        <nav className="admin-navigation">
          {navigation.map((item) => {
            const Icon = item.icon;

            return (
              <button
                key={item.id}
                className={activeTab === item.id ? "active" : ""}
                onClick={() => {
                  setActiveTab(item.id);
                  setMenuOpen(false);
                }}
              >
                <Icon size={19} />
                {item.label}

                {item.id === "verification" &&
                  verifications.length > 0 && (
                    <span className="verification-count">
                      {verifications.length}
                    </span>
                  )}
              </button>
            );
          })}
        </nav>

        <button className="admin-logout" onClick={handleLogout}>
          <LogOut size={18} />
          Logout
        </button>
      </aside>

      <main className="admin-main">
        <header className="admin-header">
          <button
            className="admin-menu-toggle"
            onClick={() => setMenuOpen(!menuOpen)}
          >
            {menuOpen ? <X /> : <Menu />}
          </button>

          <div>
            <span className="admin-header-label">
              LUXDRIVE MANAGEMENT
            </span>
            <h1>
              {navigation.find((item) => item.id === activeTab)?.label}
            </h1>
          </div>

          <div className="admin-profile">
            <span>{user?.name || "Administrator"}</span>
            <div className="admin-avatar">
              {user?.name?.charAt(0) || "A"}
            </div>
          </div>
        </header>

        <section className="admin-content">
          {error && (
            <div className="admin-error">
              {error}
              <button onClick={fetchDashboardData}>Retry</button>
            </div>
          )}

          {loading ? (
            <div className="admin-loading">Loading dashboard...</div>
          ) : (
            <>
              {activeTab === "dashboard" && (
                <>
                  <div className="admin-welcome">
                    <div>
                      <span>WELCOME BACK</span>
                      <h2>Good to see you, {user?.name}.</h2>
                      <p>Here's what's happening with your business.</p>
                    </div>

                    <button className="admin-refresh" onClick={fetchDashboardData}>
                      <RefreshCw size={16} />
                      Refresh
                    </button>
                  </div>

                  <div className="admin-stats-grid">
                    <StatCard
                      title="Total Revenue"
                      value={`₹${Number(stats.totalRevenue || 0).toLocaleString("en-IN")}`}
                      icon={IndianRupee}
                    />
                    <StatCard
                      title="Advance Collected"
                      value={`₹${advanceCollected.toLocaleString("en-IN")}`}
                      icon={IndianRupee}
                    />
                    <StatCard
                      title="Balance Collected"
                      value={`₹${balanceCollected.toLocaleString("en-IN")}`}
                      icon={IndianRupee}
                    />
                    <StatCard
                      title="Total Bookings"
                      value={stats.totalBookings || 0}
                      icon={CalendarDays}
                    />
                    <StatCard
                      title="Total Cars"
                      value={stats.totalCars || 0}
                      icon={CarFront}
                    />
                    <StatCard
                      title="Total Customers"
                      value={stats.totalUsers || 0}
                      icon={Users}
                    />
                  </div>

                  <div className="admin-section">
                    <h2>Booking Overview</h2>
                    <div className="booking-overview-grid">
                      <div>
                        <span>Pending</span>
                        <strong>{stats.pendingBookings || 0}</strong>
                      </div>
                      <div>
                        <span>Confirmed</span>
                        <strong>{stats.confirmedBookings || 0}</strong>
                      </div>
                      <div>
                        <span>Cancelled</span>
                        <strong>{stats.cancelledBookings || 0}</strong>
                      </div>
                    </div>
                  </div>

                  <div className="admin-section">
                    <h2>Recent Bookings</h2>
                    <BookingTable
                      bookings={bookings.slice(0, 5)}
                      onStatusChange={handleStatusChange}
                    />
                  </div>
                </>
              )}

              {activeTab === "cars" && (
                <div className="admin-section">
                  <div className="admin-section-heading">
                    <div>
                      <h2>Vehicle Collection</h2>
                      <p>{cars.length} vehicles in your collection</p>
                    </div>

                    <button className="admin-primary-btn" onClick={openAddCarForm}>
                      <Plus size={17} />
                      Add New Car
                    </button>
                  </div>

                  {carFormOpen && (
                    <form className="car-form" onSubmit={handleCarSubmit}>
                      <h2>{editingCarId ? "Edit Car Details" : "Add New Car"}</h2>

                      <div className="car-form-grid">
                        <input name="name" placeholder="Car Name" value={carForm.name} onChange={handleCarInputChange} required />
                        <input name="brand" placeholder="Brand" value={carForm.brand} onChange={handleCarInputChange} required />
                        <input name="model" placeholder="Model" value={carForm.model} onChange={handleCarInputChange} required />
                        <input name="year" type="number" placeholder="Year" value={carForm.year} onChange={handleCarInputChange} required />
                        <input name="pricePerDay" type="number" min="1" placeholder="Price per day (₹)" value={carForm.pricePerDay} onChange={handleCarInputChange} required />
                        <input name="seats" type="number" min="1" placeholder="Seats" value={carForm.seats} onChange={handleCarInputChange} required />

                        <select name="fuelType" value={carForm.fuelType} onChange={handleCarInputChange}>
                          <option value="Petrol">Petrol</option>
                          <option value="Diesel">Diesel</option>
                          <option value="Electric">Electric</option>
                          <option value="Hybrid">Hybrid</option>
                        </select>

                        <select name="transmission" value={carForm.transmission} onChange={handleCarInputChange}>
                          <option value="Automatic">Automatic</option>
                          <option value="Manual">Manual</option>
                        </select>
                      </div>

                      <div className="car-image-upload car-form-full">
                        <label htmlFor="carImage">Upload Car Image</label>
                        <input
                          id="carImage"
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          onChange={handleCarImageChange}
                          required={!editingCarId}
                        />
                        <small>JPG, PNG or WEBP. Maximum size: 5 MB.</small>

                        {carImagePreview && (
                          <div className="car-image-preview">
                            <img src={carImagePreview} alt="Car preview" />
                          </div>
                        )}
                      </div>

                      <textarea
                        className="car-form-full"
                        name="description"
                        placeholder="Car Description"
                        value={carForm.description}
                        onChange={handleCarInputChange}
                        rows="4"
                      />

                      <label className="car-availability">
                        <input
                          type="checkbox"
                          name="isAvailable"
                          checked={carForm.isAvailable}
                          onChange={handleCarInputChange}
                        />
                        Car is available for booking
                      </label>

                      <div className="car-form-actions">
                        <button type="submit" disabled={carSaving} className="admin-primary-btn">
                          <Save size={17} />
                          {carSaving ? "Saving..." : editingCarId ? "Update Car" : "Save Car"}
                        </button>

                        <button
                          type="button"
                          className="admin-cancel-btn"
                          onClick={() => {
                            setCarFormOpen(false);
                            setCarImage(null);
                            setCarImagePreview("");
                          }}
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  )}

                  <div className="admin-table-wrapper">
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th>Car</th>
                          <th>Brand</th>
                          <th>Year</th>
                          <th>Price / Day</th>
                          <th>Availability</th>
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {cars.map((car) => (
                          <tr key={car._id}>
                            <td>{car.name}</td>
                            <td>{car.brand}</td>
                            <td>{car.year}</td>
                            <td>₹{car.pricePerDay?.toLocaleString("en-IN")}</td>
                            <td>
                              <span className={`status-badge ${car.isAvailable ? "confirmed" : "cancelled"}`}>
                                {car.isAvailable ? "Available" : "Unavailable"}
                              </span>
                            </td>
                            <td>
                              <div className="car-actions">
                                <button type="button" title="Edit Car" onClick={() => openEditCarForm(car)}>
                                  <Pencil size={16} />
                                </button>
                                <button type="button" title="Delete Car" onClick={() => handleDeleteCar(car._id)}>
                                  <Trash2 size={16} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}

                        {cars.length === 0 && (
                          <tr>
                            <td colSpan="6">No cars found. Add your first car.</td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {activeTab === "bookings" && (
                <div className="admin-section">
                  <h2>All Bookings</h2>
                  <p>Manage customer reservations and payment collection.</p>
                  <BookingTable bookings={bookings} onStatusChange={handleStatusChange} />
                </div>
              )}

              {activeTab === "users" && (
                <div className="admin-section">
                  <h2>Registered Customers</h2>
                  <p>{users.length} registered accounts</p>

                  <div className="admin-table-wrapper">
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th>Photo</th>
                          <th>Name</th>
                          <th>Email</th>
                          <th>Phone</th>
                          <th>Role</th>
                          <th>Documents</th>
                          <th>Joined</th>
                        </tr>
                      </thead>

                      <tbody>
                        {users.map((customer) => (
                          <tr key={customer._id}>
                            <td>
                              <CustomerPhoto
                                customer={customer}
                                onClick={() => handleProfilePhotoPreview(customer)}
                              />
                            </td>

                            <td>{customer.name}</td>
                            <td>{customer.email}</td>
                            <td>{customer.phone || "—"}</td>
                            <td>{customer.role}</td>

                            <td>
                              <div className="verification-doc-actions">
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleDocumentPreview(customer, "aadhaarDocument")
                                  }
                                  disabled={previewLoading || !customer.hasAadhaarDocument}
                                >
                                  <Eye size={15} />
                                  View Aadhaar
                                </button>

                                <button
                                  type="button"
                                  onClick={() =>
                                    handleDocumentPreview(customer, "drivingLicenseDocument")
                                  }
                                  disabled={
                                    previewLoading || !customer.hasDrivingLicenseDocument
                                  }
                                >
                                  <Eye size={15} />
                                  View Licence
                                </button>
                              </div>
                            </td>

                            <td>
                              {customer.createdAt
                                ? new Date(customer.createdAt).toLocaleDateString("en-IN")
                                : "—"}
                            </td>
                          </tr>
                        ))}

                        {users.length === 0 && (
                          <tr>
                            <td colSpan="7">No customers found.</td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {activeTab === "verification" && (
                <div className="admin-section">
                  <div className="admin-section-heading">
                    <div>
                      <h2>Pending Verifications</h2>
                      <p>Review customer identity documents before allowing bookings.</p>
                    </div>

                    <button className="admin-refresh" onClick={fetchDashboardData}>
                      <RefreshCw size={16} />
                      Refresh
                    </button>
                  </div>

                  {verifications.length === 0 ? (
                    <div className="admin-empty">
                      <CheckCircle size={30} />
                      <p>No pending customer verifications.</p>
                    </div>
                  ) : (
                    <div className="admin-table-wrapper">
                      <table className="admin-table">
                        <thead>
                          <tr>
                            <th>Customer</th>
                            <th>Profile Photo</th>
                            <th>Phone</th>
                            <th>Submitted</th>
                            <th>Documents</th>
                            <th>Actions</th>
                          </tr>
                        </thead>

                        <tbody>
                          {verifications.map((customer) => (
                            <tr key={customer._id}>
                              <td>
                                <strong>{customer.name}</strong>
                                <small>{customer.email}</small>
                              </td>

                              <td>
                                <CustomerPhoto
                                  customer={customer}
                                  onClick={() => handleProfilePhotoPreview(customer)}
                                />
                              </td>

                              <td>{customer.phone || "—"}</td>

                              <td>
                                {customer.submittedAt
                                  ? new Date(customer.submittedAt).toLocaleDateString("en-IN")
                                  : customer.verificationSubmittedAt
                                    ? new Date(customer.verificationSubmittedAt).toLocaleDateString("en-IN")
                                    : "—"}
                              </td>

                              <td>
                                <div className="verification-doc-actions">
                                  <button
                                    type="button"
                                    onClick={() => handleDocumentPreview(customer, "aadhaarDocument")}
                                    disabled={previewLoading}
                                  >
                                    <Eye size={15} />
                                    Aadhaar
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => handleDocumentPreview(customer, "drivingLicenseDocument")}
                                    disabled={previewLoading}
                                  >
                                    <Eye size={15} />
                                    Licence
                                  </button>
                                </div>
                              </td>

                              <td>
                                <div className="verification-review-actions">
                                  <button
                                    type="button"
                                    title="Approve"
                                    disabled={reviewingId === customer._id}
                                    onClick={() => handleVerificationReview(customer._id, "approved")}
                                  >
                                    <CheckCircle size={17} />
                                    Approve
                                  </button>

                                  <button
                                    type="button"
                                    title="Reject"
                                    disabled={reviewingId === customer._id}
                                    onClick={() => handleVerificationReview(customer._id, "rejected")}
                                  >
                                    <XCircle size={17} />
                                    Reject
                                  </button>
                                </div>

                                {reviewingId === customer._id && <small>Updating...</small>}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </section>
      </main>

      {preview && (
        <div className="verification-preview-overlay" onClick={closePreview}>
          <div
            className={`verification-preview-modal ${preview.type === "image/profile" ? "profile-photo-preview-modal" : ""}`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="verification-preview-header">
              <div>
                <h2>{preview.title}</h2>
                <p>{preview.customerName}</p>
              </div>

              <button
                type="button"
                onClick={closePreview}
                aria-label="Close preview"
              >
                <X />
              </button>
            </div>

            <div className="verification-preview-content">
              {preview.type === "application/pdf" ? (
                <iframe src={preview.url} title={preview.title} />
              ) : preview.type?.startsWith("image/") ? (
                <img src={preview.url} alt={preview.title} />
              ) : (
                <p>This document format cannot be previewed.</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function CustomerPhoto({ customer, onClick }) {
  const [imageError, setImageError] = useState(false);
  const photoUrl = getProfilePhotoUrl(customer.profilePhoto);

  if (!photoUrl || imageError) {
    return (
      <div className="admin-customer-photo-placeholder">
        <UserCircle size={30} />
        <span>No photo</span>
      </div>
    );
  }

  return (
    <button
      type="button"
      className="admin-customer-photo-button"
      onClick={onClick}
      title={`View ${customer.name}'s profile photo`}
    >
      <img
        src={photoUrl}
        alt={`${customer.name}'s profile`}
        className="admin-customer-photo"
        onError={() => setImageError(true)}
      />
      <span>View</span>
    </button>
  );
}

function StatCard({ title, value, icon: Icon }) {
  return (
    <div className="admin-stat-card">
      <div className="admin-stat-icon">
        <Icon size={21} />
      </div>
      <span>{title}</span>
      <strong>{value}</strong>
    </div>
  );
}

function BookingTable({ bookings, onStatusChange }) {
  if (!bookings.length) {
    return <p className="admin-empty">No bookings found.</p>;
  }

  const formatPrice = (amount) =>
    `₹${Number(amount || 0).toLocaleString("en-IN")}`;

  const getPaymentClass = (status) => {
    if (status === "Paid") return "confirmed";
    if (status === "Failed") return "cancelled";
    return "pending";
  };

  return (
    <div className="admin-table-wrapper">
      <table className="admin-table">
        <thead>
          <tr>
            <th>Customer</th>
            <th>Vehicle</th>
            <th>Total Amount</th>
            <th>Advance (₹500)</th>
            <th>Remaining Balance</th>
            <th>Booking Status</th>
            <th>Payment Status</th>
            <th>Update Status</th>
          </tr>
        </thead>

        <tbody>
          {bookings.map((booking) => (
            <tr key={booking._id}>
              <td>
                {booking.user?.name || "Unknown"}
                <small>{booking.user?.email}</small>
              </td>
              <td>{booking.car?.name || "Car unavailable"}</td>
              <td>{formatPrice(booking.totalAmount)}</td>
              <td>
                <strong>{formatPrice(booking.advanceAmount)}</strong>
                <small>{booking.advancePaymentStatus || "Not Applicable"}</small>
              </td>
              <td>
                <strong>{formatPrice(booking.balanceAmount)}</strong>
                <small>{booking.balancePaymentStatus || "Not Applicable"}</small>
              </td>
              <td>
                <span className={`status-badge ${booking.status?.toLowerCase()}`}>
                  {booking.status}
                </span>
              </td>
              <td>
                <span className={`status-badge ${getPaymentClass(booking.paymentStatus)}`}>
                  {booking.paymentStatus || "Unknown"}
                </span>
              </td>
              <td>
                <select
                  value={booking.status}
                  onChange={(e) => onStatusChange(booking._id, e.target.value)}
                >
                  <option value="Pending">Pending</option>
                  <option value="Confirmed">Confirmed</option>
                  <option value="Cancelled">Cancelled</option>
                  <option value="Completed">Completed</option>
                </select>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default Admin;
