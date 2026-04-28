import React from "react";
import { Navigate } from "react-router-dom";
import { getStoredRole, isAuthenticated } from "./utils/auth";

export default function ProtectedRoute({ children, roleRequired }) {
  const role = getStoredRole();

  if (!isAuthenticated()) {
    return <Navigate to="/" replace />;
  }

  if (roleRequired && role !== roleRequired) {
    return <Navigate to="/" replace />;
  }

  return children;
}
