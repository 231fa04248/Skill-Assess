import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./App.css";

function Dashboard() {
  const navigate = useNavigate();

  const role = localStorage.getItem("role");
  const token = localStorage.getItem("token");

  const [examList, setExamList] = useState([]);

  // ================= LOGOUT =================
  const handleLogout = () => {
    localStorage.clear();
    navigate("/");
  };

  // ================= PROTECT =================
  useEffect(() => {
    if (!token) {
      navigate("/");
    }
  }, [token, navigate]);

  // ================= FETCH EXAMS =================
  useEffect(() => {
    fetch("http://localhost:5000/api/exams") // ✅ FIXED
      .then((res) => res.json())
      .then((data) => {
        setExamList(data); // now full exam objects
      })
      .catch(() => alert("Failed to load exams"));
  }, []);

  // ================= START EXAM =================
  const handleStart = (exam) => {
    localStorage.setItem("currentExam", exam.examName);

    if (exam.type === "mcq") {
      navigate("/exam");
    } 
    else if (exam.type === "coding") {
      navigate("/coding");
    } 
    else if (exam.type === "both") {
      navigate("/instructions"); // 🔥 OR custom mixed page
    }
  };

  // ================= UI =================
  return (
    <div style={{ padding: "20px" }}>
      <h1>Dashboard</h1>
      <h3>Welcome, {role}</h3>

      {/* ================= STUDENT ================= */}
      {role === "student" && (
        <div>
          <h2 style={{ marginTop: "20px" }}>Available Exams</h2>

          <div className="exam-grid">
            {examList.map((exam, index) => (
              <div key={index} className="exam-card">
                <div>
                  <h3>{exam.examName}</h3>

                  <p style={{ fontSize: "13px", color: "#6b7280" }}>
                    {exam.type === "mcq" && "MCQ Exam"}
                    {exam.type === "coding" && "Coding Exam"}
                    {exam.type === "both" && "MCQ + Coding Exam"}
                  </p>

                  <small>
                    📅 {exam.date} | ⏰ {exam.startTime} - {exam.endTime}
                  </small>
                </div>

                <button
                  className="btn"
                  onClick={() => handleStart(exam)}
                >
                  Start Exam
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ================= LOGOUT ================= */}
      <div style={{ marginTop: "30px" }}>
        <button className="btn secondary" onClick={handleLogout}>
          Logout
        </button>
      </div>
    </div>
  );
}

export default Dashboard;