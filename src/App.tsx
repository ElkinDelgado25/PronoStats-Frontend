import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import Navbar from "./components/Navbar";
import ProtectedRoute from "./components/ProtectedRoute";
import { useAuth } from "./context/AuthContext";
import Login from "./pages/Login";
import Register from "./pages/Register";
import ForgotPassword from "./pages/ForgotPassword";
import Matches from "./pages/Matches";
import MatchDetail from "./pages/MatchDetail";
import Favorites from "./pages/Favorites";
import Dashboard from "./pages/Dashboard";
import Admin from "./pages/Admin";

const AUTH_ROUTES = ["/login", "/register", "/forgot-password"];

export default function App() {
  const { usuario } = useAuth();
  const location = useLocation();
  const isAuthRoute = AUTH_ROUTES.includes(location.pathname);

  return (
    <div className="app-shell">
      {usuario && !isAuthRoute && <Navbar />}
      <Routes>
        <Route path="/login" element={usuario ? <Navigate to="/matches" replace /> : <Login />} />
        <Route
          path="/register"
          element={usuario ? <Navigate to="/matches" replace /> : <Register />}
        />
        <Route path="/forgot-password" element={<ForgotPassword />} />

        <Route
          path="/matches"
          element={
            <ProtectedRoute>
              <Matches />
            </ProtectedRoute>
          }
        />
        <Route
          path="/matches/:id"
          element={
            <ProtectedRoute>
              <MatchDetail />
            </ProtectedRoute>
          }
        />
        <Route
          path="/favorites"
          element={
            <ProtectedRoute>
              <Favorites />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin"
          element={
            <ProtectedRoute adminOnly>
              <Admin />
            </ProtectedRoute>
          }
        />

        <Route path="*" element={<Navigate to="/matches" replace />} />
      </Routes>
    </div>
  );
}
