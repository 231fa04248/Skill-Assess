import React from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { getStoredRole } from "./utils/auth";

function Result() {
  const location = useLocation();
  const navigate = useNavigate();
  const role = getStoredRole();

  const result = location.state;

  if (!result) {
    return <h2>No Result Found</h2>;
  }

  const percentage =
    result.total > 0
      ? ((result.score / result.total) * 100).toFixed(2)
      : 0;

  return (
    <div style={{ padding: 30, textAlign: "center" }}>
      <h2>Exam Result</h2>

      <h3>{result.examName}</h3>

      <div
        style={{
          border: "1px solid #ccc",
          padding: 20,
          marginTop: 20,
        }}
      >
        <h2>Score: {result.score} / {result.total}</h2>
        <h3>Percentage: {percentage}%</h3>
        <p>Date: {result.date}</p>
        {result.proctoringSummary && (
          <p>
            Proctoring Risk: {result.proctoringSummary.riskScore || 0} ({result.proctoringSummary.riskLevel || "low"})
          </p>
        )}
      </div>

      <div style={{ marginTop: 20 }}>
        {percentage >= 80 && <h3 style={{ color: "green" }}>Excellent</h3>}
        {percentage >= 50 && percentage < 80 && (
          <h3 style={{ color: "orange" }}>Good</h3>
        )}
        {percentage < 50 && (
          <h3 style={{ color: "red" }}>Need Improvement</h3>
        )}
      </div>

      <br />

      <button
        onClick={() => navigate("/dashboard")}
        style={{ marginRight: 10 }}
      >
        Back to Dashboard
      </button>

      {["admin", "faculty"].includes(role) && (
        <button onClick={() => navigate(`/analytics?examName=${encodeURIComponent(result.examName)}`)}>
          View Analytics
        </button>
      )}
    </div>
  );
}

export default Result;
