// src/App.jsx (Manager App)
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import ManagerLogin from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Conversations from "./pages/Conversations";
import Operators from "./pages/Operators";
import Managers from "./pages/Managers";
import Reports from "./pages/Reports";
import BlockedProfiles from "./pages/BlockedProfiles";
import MessageAnalytics from "./pages/MessageAnalytics";
import QueueDashboard from "./pages/QueueDashboard"; // ✅ ADD THIS
import SecurityAlerts from "./pages/SecurityAlerts"; // ✅ ADD THIS
import ProfileReview from "./pages/ProfileReview";
import QueueControl from "./pages/QueueControl";
import ManagerAccess from "./pages/ManagerAccess";
import StaffChat from "./pages/StaffChat";
import OwnerOverview from "./pages/OwnerOverview";
import OwnerStaff from "./pages/OwnerStaff";
import { useStaffHeartbeat } from "./lib/heartbeat";

// Protected route wrapper
function ProtectedRoute({ children }) {
  const manager = localStorage.getItem("manager");
  if (!manager) {
    return <Navigate to="/manager/login" replace />;
  }
  return children;
}

// Mounted once for the whole app: pings /manager/heartbeat while signed in
function StaffHeartbeat() {
  const { pathname } = useLocation();
  const signedIn =
    Boolean(localStorage.getItem("manager")) && !pathname.startsWith("/manager/login");
  useStaffHeartbeat(signedIn);
  return null;
}

export default function App() {
  return (
    <BrowserRouter>
      <StaffHeartbeat />
      <Routes>
        <Route path="/manager/login" element={<ManagerLogin />} />
        <Route
          path="/manager/dashboard"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/manager/conversations"
          element={
            <ProtectedRoute>
              <Conversations />
            </ProtectedRoute>
          }
        />
        <Route
          path="/manager/message-analytics"
          element={
            <ProtectedRoute>
              {" "}
              <MessageAnalytics />
            </ProtectedRoute>
          }
        />
        {/* ✅ ADD NEW ROUTE */}
        <Route
          path="/manager/queue-dashboard"
          element={
            <ProtectedRoute>
              <QueueDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/manager/operators"
          element={
            <ProtectedRoute>
              <Operators />
            </ProtectedRoute>
          }
        />
        <Route
          path="/manager/managers"
          element={
            <ProtectedRoute>
              <Managers />
            </ProtectedRoute>
          }
        />

        <Route
          path="/manager/reports"
          element={
            <ProtectedRoute>
              <Reports />
            </ProtectedRoute>
          }
        />
        <Route
          path="/manager/blocked-profiles"
          element={
            <ProtectedRoute>
              <BlockedProfiles />
            </ProtectedRoute>
          }
        />
        {/* ✅ ADD NEW ROUTE */}
        <Route
          path="/manager/security-alerts"
          element={
            <ProtectedRoute>
              <SecurityAlerts />
            </ProtectedRoute>
          }
        />
        <Route
          path="/manager/profile-review"
          element={
            <ProtectedRoute>
              <ProfileReview />
            </ProtectedRoute>
          }
        />
        <Route
          path="/manager/queue-control"
          element={
            <ProtectedRoute>
              <QueueControl />
            </ProtectedRoute>
          }
        />
        <Route
          path="/manager/manager-access"
          element={
            <ProtectedRoute>
              <ManagerAccess />
            </ProtectedRoute>
          }
        />
        <Route
          path="/manager/staff-chat"
          element={
            <ProtectedRoute>
              <StaffChat />
            </ProtectedRoute>
          }
        />
        <Route
          path="/manager/owner"
          element={
            <ProtectedRoute>
              <OwnerOverview />
            </ProtectedRoute>
          }
        />
        <Route
          path="/manager/owner/staff"
          element={
            <ProtectedRoute>
              <OwnerStaff />
            </ProtectedRoute>
          }
        />
        {/* Redirect any unknown routes to dashboard */}
        <Route path="/manager" element={<Navigate to="/manager/dashboard" />} />
        <Route path="*" element={<Navigate to="/manager" />} />
      </Routes>
    </BrowserRouter>
  );
}
