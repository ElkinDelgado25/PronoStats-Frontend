import { lazy, Suspense } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import Navbar from "./components/Navbar";
import ProtectedRoute from "./components/ProtectedRoute";
import { useAuth } from "./context/AuthContext";

const Login = lazy(() => import("./pages/Login"));
const Register = lazy(() => import("./pages/Register"));
const ForgotPassword = lazy(() => import("./pages/ForgotPassword"));
const Home = lazy(() => import("./pages/Home"));
const Matches = lazy(() => import("./pages/Matches"));
const MatchDetail = lazy(() => import("./pages/MatchDetail"));
const Favorites = lazy(() => import("./pages/Favorites"));
const CompareTeams = lazy(() => import("./pages/CompareTeams"));
const AnalysisHistory = lazy(() => import("./pages/AnalysisHistory"));
const Dashboard = lazy(() => import("./pages/Dashboard"));
const Admin = lazy(() => import("./pages/Admin"));
const MockData = lazy(() => import("./pages/MockData"));
const Cupon = lazy(() => import("./pages/Cupon"));
const PronosticoPage = lazy(() => import("./pages/PronosticoPage"));
const ConsultaBoleto = lazy(() => import("./pages/ConsultaBoleto"));
const CarteraPage = lazy(() => import("./pages/Cartera"));

const AUTH_ROUTES = ["/login", "/register", "/forgot-password"];

export default function App() {
  const { usuario } = useAuth();
  const location = useLocation();
  const isAuthRoute = AUTH_ROUTES.includes(location.pathname);

  return (
    <div className="app-shell">
      {usuario && !isAuthRoute && <Navbar />}
      <Suspense fallback={<div className="center-note">Cargando...</div>}>
        <Routes>
          <Route path="/login" element={usuario ? <Navigate to="/home" replace /> : <Login />} />
          <Route
            path="/register"
            element={usuario ? <Navigate to="/home" replace /> : <Register />}
          />
          <Route path="/forgot-password" element={<ForgotPassword />} />

          <Route
            path="/home"
            element={
              <ProtectedRoute>
                <Home />
              </ProtectedRoute>
            }
          />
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
            path="/compare"
            element={
              <ProtectedRoute>
                <CompareTeams />
              </ProtectedRoute>
            }
          />
          <Route
            path="/history"
            element={
              <ProtectedRoute>
                <AnalysisHistory />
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
            path="/pronostico/:uuid"
            element={
              <ProtectedRoute>
                <PronosticoPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/consulta-boleto"
            element={
              <ProtectedRoute>
                <ConsultaBoleto />
              </ProtectedRoute>
            }
          />
          <Route
            path="/cartera"
            element={
              <ProtectedRoute>
                <CarteraPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/cupon"
            element={
              <ProtectedRoute>
                <Cupon />
              </ProtectedRoute>
            }
          />
          <Route
            path="/datos-mock"
            element={
              <ProtectedRoute>
                <MockData />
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

          <Route path="*" element={<Navigate to="/home" replace />} />
        </Routes>
      </Suspense>
    </div>
  );
}
