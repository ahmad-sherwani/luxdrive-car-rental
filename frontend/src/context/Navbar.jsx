import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { LogOut, UserCircle, Menu } from "lucide-react";
import "./Navbar.css";

function Navbar() {
  const { user, logout, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  return (
    <nav className="site-navbar">
      <Link to="/" className="site-logo">
        LUX<span>DRIVE</span>
      </Link>

      <div className="site-nav-links">
        <Link to="/">Home</Link>
        <Link to="/cars">Our Cars</Link>
        <a href="/#about">About Us</a>
        <a href="/#contact">Contact</a>
      </div>

      <div className="site-nav-actions">
        {isAuthenticated ? (
          <>
            <span className="nav-user">
              <UserCircle size={18} />
              {user?.name}
            </span>

            <button onClick={handleLogout} className="nav-logout">
              <LogOut size={16} />
              Logout
            </button>
          </>
        ) : (
          <>
            <Link to="/login" className="nav-login">Login</Link>
            <Link to="/register" className="nav-register">
              Get Started
            </Link>
          </>
        )}
      </div>

      <button className="nav-mobile-button" aria-label="Menu">
        <Menu size={24} />
      </button>
    </nav>
  );
}

export default Navbar;