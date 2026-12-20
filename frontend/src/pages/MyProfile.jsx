
import { useEffect, useState } from "react";
import {
  UserCircle,
  Mail,
  ShieldCheck,
  CalendarDays,
  ArrowRight,
  Upload,
  FileCheck,
  Clock,
  AlertCircle,
  Camera,
} from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import api from "../services/api";
import Navbar from "../components/Navbar";
import "./MyProfile.css";

const getProfilePhotoUrl = (photo) => {
  if (!photo) return "";

  if (photo.startsWith("http://") || photo.startsWith("https://")) {
    return photo;
  }

  const serverUrl = (
    import.meta.env.VITE_API_URL || "http://localhost:5000/api"
  ).replace(/\/api\/?$/, "");

  const imagePath = photo.startsWith("/uploads/")
    ? photo
    : `/uploads/profiles/${photo}`;

  return `${serverUrl}${imagePath}`;
};

function MyProfile() {
  const { user, refreshUser } = useAuth();

  const [profilePhoto, setProfilePhoto] = useState(null);
  const [photoPreview, setPhotoPreview] = useState("");
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [photoMessage, setPhotoMessage] = useState("");
  const [photoError, setPhotoError] = useState("");

  const [aadhaarDocument, setAadhaarDocument] = useState(null);
  const [drivingLicenseDocument, setDrivingLicenseDocument] = useState(null);

  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const status = user?.verificationStatus || "incomplete";

  const currentPhoto = photoPreview || getProfilePhotoUrl(user?.profilePhoto);

  useEffect(() => {
    return () => {
      if (photoPreview.startsWith("blob:")) {
        URL.revokeObjectURL(photoPreview);
      }
    };
  }, [photoPreview]);

  const handlePhotoChange = (e) => {
    const file = e.target.files?.[0];

    setPhotoMessage("");
    setPhotoError("");

    if (!file) return;

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

    if (!allowedTypes.includes(file.type)) {
      setPhotoError("Please select a JPG, PNG or WEBP image.");
      e.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setPhotoError("Profile photo must be smaller than 5 MB.");
      e.target.value = "";
      return;
    }

    setProfilePhoto(file);
    setPhotoPreview(URL.createObjectURL(file));
  };

  const handlePhotoUpload = async () => {
    if (!profilePhoto) {
      setPhotoError("Please select a profile photo first.");
      return;
    }

    setUploadingPhoto(true);
    setPhotoError("");
    setPhotoMessage("");

    const formData = new FormData();
    formData.append("profilePhoto", profilePhoto);

    try {
      const response = await api.post(
        "/verification/profile-photo",
        formData
      );

      await refreshUser();

      setProfilePhoto(null);
      setPhotoPreview("");
      setPhotoMessage(
        response.data.message || "Profile photo updated successfully."
      );
    } catch (err) {
      setPhotoError(
        err.response?.data?.message || "Unable to update profile photo."
      );
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setMessage("");
    setError("");

    if (!profilePhoto || !aadhaarDocument || !drivingLicenseDocument) {
      setError("Please select all three required documents.");
      return;
    }

    const formData = new FormData();

    formData.append("profilePhoto", profilePhoto);
    formData.append("aadhaarDocument", aadhaarDocument);
    formData.append("drivingLicenseDocument", drivingLicenseDocument);

    try {
      setSubmitting(true);

      const response = await api.post("/verification/submit", formData);

      await refreshUser();

      setMessage(response.data.message);
      setProfilePhoto(null);
      setPhotoPreview("");
      setAadhaarDocument(null);
      setDrivingLicenseDocument(null);

      e.target.reset();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to submit documents. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const getStatusLabel = () => {
    if (status === "approved") return "Verified";
    if (status === "pending") return "Under Review";
    if (status === "rejected") return "Rejected";
    return "Verification Required";
  };

  return (
    <div className="my-profile-page">
      <Navbar />

      <div className="my-profile-container">
        <div className="my-profile-heading">
          <span>YOUR LUXDRIVE ACCOUNT</span>
          <h1>
            My <strong>Profile.</strong>
          </h1>
          <p>Manage your account and customer verification.</p>
        </div>

        <div className="profile-card">
          <div className="profile-avatar">
            {currentPhoto ? (
              <img
                src={currentPhoto}
                alt="Profile"
                onError={(e) => {
                  e.currentTarget.style.display = "none";
                }}
              />
            ) : (
              <UserCircle size={65} />
            )}
          </div>

          <h2>{user?.name || "User"}</h2>

          <span className="profile-role">
            {user?.role === "admin" ? "Administrator" : "LUXDRIVE Member"}
          </span>

          <div className="profile-photo-controls">
            <label htmlFor="updateProfilePhoto" className="photo-select-button">
              <Camera size={17} />
              Choose Profile Photo
            </label>

            <input
              id="updateProfilePhoto"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handlePhotoChange}
              hidden
            />

            {profilePhoto && (
              <button
                type="button"
                className="verification-submit"
                onClick={handlePhotoUpload}
                disabled={uploadingPhoto}
              >
                <Upload size={17} />
                {uploadingPhoto ? "Updating..." : "Save New Photo"}
              </button>
            )}

            <small>JPG, PNG or WEBP. Maximum 5 MB.</small>

            {photoError && (
              <p className="form-error">{photoError}</p>
            )}

            {photoMessage && (
              <p className="form-success">{photoMessage}</p>
            )}
          </div>

          <div className="profile-details">
            <div className="profile-detail-row">
              <Mail size={19} />
              <div>
                <span>Email Address</span>
                <strong>{user?.email || "Not available"}</strong>
              </div>
            </div>

            <div className="profile-detail-row">
              <ShieldCheck size={19} />
              <div>
                <span>Account Type</span>
                <strong>{user?.role || "User"}</strong>
              </div>
            </div>
          </div>

          <Link to="/my-bookings" className="profile-bookings-link">
            <CalendarDays size={18} />
            View My Bookings
            <ArrowRight size={17} />
          </Link>
        </div>

        {user?.role !== "admin" && (
          <section className="verification-section">
            <div className="verification-heading">
              <span>CUSTOMER SECURITY</span>
              <h2>
                Identity <strong>Verification.</strong>
              </h2>
              <p>
                Complete identity verification to unlock car bookings on
                LUXDRIVE.
              </p>
            </div>

            <div className={`verification-status status-${status}`}>
              {status === "approved" ? (
                <ShieldCheck size={22} />
              ) : status === "pending" ? (
                <Clock size={22} />
              ) : status === "rejected" ? (
                <AlertCircle size={22} />
              ) : (
                <FileCheck size={22} />
              )}

              <div>
                <span>Verification Status</span>
                <strong>{getStatusLabel()}</strong>
              </div>
            </div>

            {status === "approved" && (
              <p className="verification-message success-message">
                Your identity has been verified. You can now book cars.
              </p>
            )}

            {status === "pending" && (
              <p className="verification-message">
                Your documents have been submitted. Please wait for admin
                approval before booking.
              </p>
            )}

            {status === "rejected" && (
              <div className="verification-rejection">
                <strong>Reason for rejection</strong>
                <p>
                  {user?.verificationRejectionReason ||
                    "Please submit your documents again."}
                </p>
              </div>
            )}

            {(status === "incomplete" || status === "rejected") && (
              <form className="verification-form" onSubmit={handleSubmit}>
                <h3>
                  {status === "rejected"
                    ? "Resubmit Your Documents"
                    : "Submit Your Documents"}
                </h3>

                <p className="verification-form-note">
                  Accepted formats: JPG, PNG, WEBP or PDF. Maximum file size:
                  5 MB per file. Upload clear, readable documents.
                </p>

                <div className="upload-field">
                  <label htmlFor="verificationProfilePhoto">
                    Profile Photograph
                  </label>
                  <input
                    id="verificationProfilePhoto"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => setProfilePhoto(e.target.files[0])}
                  />
                </div>

                <div className="upload-field">
                  <label htmlFor="aadhaarDocument">
                    Aadhaar Document
                  </label>
                  <input
                    id="aadhaarDocument"
                    type="file"
                    accept="image/jpeg,image/png,image/webp,application/pdf"
                    onChange={(e) => setAadhaarDocument(e.target.files[0])}
                  />
                </div>

                <div className="upload-field">
                  <label htmlFor="drivingLicenseDocument">
                    Driving Licence
                  </label>
                  <input
                    id="drivingLicenseDocument"
                    type="file"
                    accept="image/jpeg,image/png,image/webp,application/pdf"
                    onChange={(e) =>
                      setDrivingLicenseDocument(e.target.files[0])
                    }
                  />
                </div>

                {error && <p className="form-error">{error}</p>}
                {message && <p className="form-success">{message}</p>}

                <button
                  type="submit"
                  className="verification-submit"
                  disabled={submitting}
                >
                  <Upload size={17} />
                  {submitting ? "Submitting..." : "Submit for Verification"}
                </button>
              </form>
            )}
          </section>
        )}
      </div>
    </div>
  );
}

export default MyProfile;