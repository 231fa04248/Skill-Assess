import React from "react";
import { HashRouter as Router, Routes, Route } from "react-router-dom";

// ===== AUTH =====
import Login from "./Login";
import Register from "./Register";

// ===== DASHBOARDS =====
import StudentDashboard from "./StudentDashboard";
import AdminDashboard from "./AdminDashboard";
import FacultyDashboard from "./FacultyDashboard";
import PracticeLab from "./PracticeLab";

// ===== EXAM FLOW =====
import Exam from "./Exam"; // MCQ
import Result from "./Result";
import Analytics from "./Analytics";
import Instructions from "./Instructions";

// ===== CODING EXAM =====
import ExamCoding from "./ExamCoding";

// ===== ADMIN =====
import Admin from "./Admin";
import AddCodingQuestion from "./AddCodingQuestion";
import AddMcqQuestion from "./AddMcqQuestion";
import AddMixedQuestions from "./AddMixedQuestions"; // ✅ MIXED PAGE

// ===== SECURITY =====
import ProtectedRoute from "./ProtectedRoute.jsx";

function App() {
  return (
    <Router>
      <Routes>

        {/* ================= PUBLIC ================= */}
        <Route path="/" element={<Login />} />
        <Route path="/register" element={<Register />} />

        {/* ================= STUDENT ================= */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute roleRequired="student">
              <StudentDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/practice-lab"
          element={
            <ProtectedRoute roleRequired="student">
              <PracticeLab />
            </ProtectedRoute>
          }
        />

        {/* ================= ADMIN ================= */}
        <Route
          path="/admin-dashboard"
          element={
            <ProtectedRoute roleRequired="admin">
              <AdminDashboard />
            </ProtectedRoute>
          }
        />

        {/* ================= FACULTY ================= */}
        <Route
          path="/faculty-dashboard"
          element={
            <ProtectedRoute roleRequired="faculty">
              <FacultyDashboard />
            </ProtectedRoute>
          }
        />

        {/* ================= EXAM FLOW ================= */}

        <Route
          path="/instructions"
          element={<ProtectedRoute><Instructions /></ProtectedRoute>}
        />

        <Route
          path="/exam"
          element={<ProtectedRoute><Exam /></ProtectedRoute>}
        />

        <Route
          path="/coding"
          element={<ProtectedRoute><ExamCoding /></ProtectedRoute>}
        />

        <Route
          path="/result"
          element={<ProtectedRoute><Result /></ProtectedRoute>}
        />

        <Route
          path="/analytics"
          element={<ProtectedRoute><Analytics /></ProtectedRoute>}
        />

        {/* ================= ADMIN PANELS ================= */}

        {/* OLD MCQ ADMIN */}
        <Route
          path="/admin"
          element={
            <ProtectedRoute roleRequired="admin">
              <Admin />
            </ProtectedRoute>
          }
        />

        {/* MCQ QUESTIONS */}
        <Route
          path="/add-mcq"
          element={
            <ProtectedRoute roleRequired="admin">
              <AddMcqQuestion />
            </ProtectedRoute>
          }
        />

        {/* CODING QUESTIONS */}
        <Route
          path="/add-coding"
          element={
            <ProtectedRoute roleRequired="admin">
              <AddCodingQuestion />
            </ProtectedRoute>
          }
        />

        {/* 🔥 MIXED (MCQ + CODING) */}
        <Route
          path="/add-mixed"
          element={
            <ProtectedRoute roleRequired="admin">
              <AddMixedQuestions />
            </ProtectedRoute>
          }
        />

        {/* ================= FALLBACK ================= */}
        <Route path="*" element={<h2>Page Not Found</h2>} />

      </Routes>
    </Router>
  );
}

export default App;
