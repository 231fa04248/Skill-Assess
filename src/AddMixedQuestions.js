import React from "react";
import { useNavigate } from "react-router-dom";

function AddMixedQuestions() {
  const navigate = useNavigate();
  const examName = localStorage.getItem("currentExam")?.trim();

  return (
    <div style={{ padding: 30, textAlign: "center" }}>
      <h2>📘 MCQ + Coding Exam</h2>

      <h3 style={{ color: examName ? "green" : "red" }}>
        Exam: {examName || "❌ Not Selected"}
      </h3>

      <p>Select what you want to add:</p>

      <div style={{ display: "flex", justifyContent: "center", gap: 20 }}>
        
        {/* MCQ BUTTON */}
        <button
          style={{ padding: "15px 25px", fontSize: "16px" }}
          onClick={() => navigate("/admin")}
        >
          ➕ Add MCQ Questions
        </button>

        {/* CODING BUTTON */}
        <button
          style={{ padding: "15px 25px", fontSize: "16px" }}
          onClick={() => navigate("/add-coding")}
        >
          ➕ Add Coding Questions
        </button>

      </div>
    </div>
  );
}

export default AddMixedQuestions;