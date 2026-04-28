import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./App.css";

function ExamList() {
  const [exams, setExams] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    fetch("http://localhost:5000/api/questions")
      .then(res => res.json())
      .then(data => {
        const uniqueExams = [...new Set(data.map(q => q.examName))];
        setExams(uniqueExams);
      })
      .catch(() => alert("Failed to load exams"));
  }, []);

  const handleSelectExam = (examName) => {
    navigate("/instructions", { state: { examName } });
  };

  return (
    <div className="container">
      <h2>Available Exams</h2>

      {exams.map((exam, index) => (
        <div
          key={index}
          style={{
            border: "1px solid #ddd",
            padding: "15px",
            marginBottom: "10px",
            borderRadius: "8px"
          }}
        >
          <h3>{exam}</h3>
          <button
            className="btn"
            onClick={() => handleSelectExam(exam)}
          >
            Select Exam
          </button>
        </div>
      ))}
    </div>
  );
}

export default ExamList;
