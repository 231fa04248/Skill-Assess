import React from "react";
import { Navigate } from "react-router-dom";

function ProtectedRoute({ children, roleRequired }) {
  const token = localStorage.getItem("token");
  const role = localStorage.getItem("role");

  // Require both pieces of session state for protected pages
  if (!token || !role) {
    return <Navigate to="/" />;
  }

  // Block users from entering routes meant for a different role
  if (roleRequired && role !== roleRequired) {
    if (role === "admin") return <Navigate to="/admin-dashboard" />;
    if (role === "faculty") return <Navigate to="/faculty-dashboard" />;
    return <Navigate to="/dashboard" />;
  }

  return children;
}

export default ProtectedRoute;
