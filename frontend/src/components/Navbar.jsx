import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import {
  LogOut,
  UserCircle,
  Menu,
  X,
  CalendarDays,
  UserRound,
  ChevronDown,
} from "lucide-react";
import { useState, useEffect, useRef } from "react";
import "./Navbar.css";

const getProfilePhotoUrl = (photo) => {
  if (!photo) return "";

  if (photo.startsWith("http://") || photo.startsWith("https://")) {
    return photo;
  }

  const apiUrl = import.meta.env.VITE_API_URL || "http://localhost:5000/api";
  const serverUrl = apiUrl.replace(/\/api\/?$/, "");

  if (photo.startsWith("/uploads/")) {
    return `${serverUrl}${photo}`;
  }

  return `${serverUrl}/uploads/profiles/${photo}`;
};

function Navbar() {
  const { user, logout, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [menuOpen, setMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const menuRef = useRef(null);
  const profileRef = useRef(null);

  const profilePhotoUrl = getProfilePhotoUrl(user?.profilePhoto);

  // Close menus when clicking outside or pressing Escape
  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setMenuOpen(false);
      }

      if (
        profileRef.current &&
        !profileRef.current.contains(event.target)
      ) {
        setProfileOpen(false);
      }
    };

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
        setProfileOpen(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("touchstart", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("touchstart", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  const closeMenus = () => {
    setMenuOpen(false);
    setProfileOpen(false);
  };

  const handleLogout = () => {
    logout();
    closeMenus();
    navigate("/");
  };

  const scrollToSection = (sectionId) => {
    closeMenus();

    if (window.location.pathname !== "/") {
      navigate("/");

      setTimeout(() => {
        document.getElementById(sectionId)?.scrollIntoView({
          behavior: "smooth",
        });
      }, 300);
    } else {
      document.getElementById(sectionId)?.scrollIntoView({
        behavior: "smooth",
      });
    }
  };

  return (
    <nav className="site-navbar">
      <Link to="/" className="site-logo" onClick={closeMenus}>
        LUX<span>DRIVE</span>
      </Link>

      <div
        ref={menuRef}
        className={`nav-menu-wrapper ${menuOpen ? "active" : ""}`}
      >
        <div className="site-nav-links">
          <Link to="/" onClick={closeMenus}>
            Home
          </Link>

          <button onClick={() => scrollToSection("cars")}>
            Our Cars
          </button>

          <button onClick={() => scrollToSection("about")}>
            About Us
          </button>

          <button onClick={() => scrollToSection("contact")}>
            Contact
          </button>
        </div>

        <div className="site-nav-actions">
          {isAuthenticated ? (
            <div className="nav-profile-wrapper" ref={profileRef}>
              <button
                className="nav-user"
                onClick={() => setProfileOpen(!profileOpen)}
                aria-expanded={profileOpen}
                aria-label="Open profile menu"
              >
                {profilePhotoUrl ? (
                  <img
                    src={profilePhotoUrl}
                    alt="Profile"
                    className="nav-profile-photo"
                    onError={(e) => {
                      e.currentTarget.style.display = "none";
                    }}
                  />
                ) : (
                  <UserCircle size={20} />
                )}

                <span>{user?.name}</span>
                <ChevronDown size={15} />
              </button>

              {profileOpen && (
                <div className="nav-profile-dropdown">
                  <div className="nav-profile-header">
                    {profilePhotoUrl ? (
                      <img
                        src={profilePhotoUrl}
                        alt="Profile"
                        className="nav-dropdown-photo"
                        onError={(e) => {
                          e.currentTarget.style.display = "none";
                        }}
                      />
                    ) : (
                      <UserCircle size={35} />
                    )}

                    <div>
                      <strong>{user?.name}</strong>
                      <span>{user?.email}</span>
                    </div>
                  </div>

                  <div className="nav-profile-divider" />

                  <Link to="/my-bookings" onClick={closeMenus}>
                    <CalendarDays size={17} />
                    My Bookings
                  </Link>

                  <button
                    onClick={() => {
                      closeMenus();
                      navigate("/my-profile");
                    }}
                  >
                    <UserRound size={17} />
                    My Profile
                  </button>

                  <div className="nav-profile-divider" />

                  <button
                    className="dropdown-logout"
                    onClick={handleLogout}
                  >
                    <LogOut size={17} />
                    Logout
                  </button>
                </div>
              )}
            </div>
          ) : (
            <>
              <Link to="/login" className="nav-login" onClick={closeMenus}>
                Login
              </Link>

              <Link
                to="/register"
                className="nav-register"
                onClick={closeMenus}
              >
                Get Started
              </Link>
            </>
          )}
        </div>
      </div>

      <button
        className="nav-mobile-button"
        aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
        aria-expanded={menuOpen}
        onClick={() => {
          setMenuOpen(!menuOpen);
          setProfileOpen(false);
        }}
      >
        {menuOpen ? <X size={25} /> : <Menu size={25} />}
      </button>
    </nav>
  );
}

export default Navbar;