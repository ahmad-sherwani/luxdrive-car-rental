
import { Routes, Route, Navigate } from "react-router-dom";

import Home from "./pages/Home.jsx";
import Cars from "./pages/Cars.jsx";
import CarDetails from "./pages/CarDetails.jsx";
import Login from "./pages/Login.jsx";
import Register from "./pages/Register.jsx";
import Admin from "./pages/Admin.jsx";
import MyBookings from "./pages/MyBookings.jsx";
import MyProfile from "./pages/MyProfile.jsx";
import { useAuth } from "./context/AuthContext";

function AdminRoute() {
  const { user, loading } = useAuth();

  if (loading) return <div>Checking administrator access...</div>;

  if (!user) return <Navigate to="/login" replace />;

  if (user.role !== "admin") return <Navigate to="/" replace />;

  return <Admin />;
}

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();

  if (loading) return <div>Checking your account...</div>;

  if (!user) return <Navigate to="/login" replace />;

  return children;
}

function NotFound() {
  return <h1>404 - Page Not Found</h1>;
}

function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />

      <Route path="/cars" element={<Cars />} />

      <Route path="/cars/:id" element={<CarDetails />} />

      <Route path="/login" element={<Login />} />

      <Route path="/register" element={<Register />} />

      <Route
        path="/my-bookings"
        element={
          <ProtectedRoute>
            <MyBookings />
          </ProtectedRoute>
        }
      />

      <Route
        path="/my-profile"
        element={
          <ProtectedRoute>
            <MyProfile />
          </ProtectedRoute>
        }
      />

      <Route path="/admin" element={<AdminRoute />} />

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}

export default App;