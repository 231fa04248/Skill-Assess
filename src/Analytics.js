import React, { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { Line } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
} from "chart.js";
import "./App.css";
import { apiJson } from "./utils/api";
import { getStoredRole } from "./utils/auth";

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend
);

const prettyLabel = (value) =>
  String(value || "unknown")
    .replace(/-/g, " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());

function Analytics() {
  const location = useLocation();
  const role = getStoredRole();
  const initialExamName = new URLSearchParams(location.search).get("examName") || "all";

  const [results, setResults] = useState([]);
  const [insights, setInsights] = useState(null);
  const [selectedExam, setSelectedExam] = useState(initialExamName);
  const [userFilter, setUserFilter] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadingInsights, setLoadingInsights] = useState(false);

  useEffect(() => {
    if (!["admin", "faculty"].includes(role)) {
      setError("Risk analytics is available only for faculty and admin accounts.");
      setLoading(false);
      return;
    }

    setError("");
    setLoading(true);
    apiJson("/api/results")
      .then((data) => {
        setResults(data || []);
        setLoading(false);
      })
      .catch((requestError) => {
        setError(requestError.message || "Failed to load results");
        setLoading(false);
      });
  }, [role]);

  useEffect(() => {
    if (!selectedExam || selectedExam === "all") {
      setInsights(null);
      setLoadingInsights(false);
      return;
    }

    setError("");
    setLoadingInsights(true);
    apiJson(`/api/results/insights/${encodeURIComponent(selectedExam)}`)
      .then((data) => {
        setInsights(data);
        setLoadingInsights(false);
      })
      .catch((requestError) => {
        setError(requestError.message || "Failed to load exam insights");
        setLoadingInsights(false);
      });
  }, [selectedExam]);

  const examNames = [...new Set(results.map((result) => result.examName).filter(Boolean))].sort();

  useEffect(() => {
    if (selectedExam === "all") return;
    if (!examNames.includes(selectedExam)) {
      setSelectedExam(examNames[0] || "all");
    }
  }, [examNames, selectedExam]);

  const loweredFilter = userFilter.trim().toLowerCase();
  const filtered = results.filter((result) => {
    const matchesExam = selectedExam === "all" || result.examName === selectedExam;
    const matchesUser = !loweredFilter || result.email?.toLowerCase().includes(loweredFilter);
    return matchesExam && matchesUser;
  });

  const totalAttempts = filtered.length;
  const highest = totalAttempts ? Math.max(...filtered.map((result) => result.score || 0)) : 0;
  const averageScore = totalAttempts
    ? Number(
        (
          filtered.reduce((total, result) => total + Number(result.score || 0), 0) / totalAttempts
        ).toFixed(2)
      )
    : 0;
  const averageRiskScore = totalAttempts
    ? Number(
        (
          filtered.reduce(
            (total, result) => total + Number(result.proctoringSummary?.riskScore || 0),
            0
          ) / totalAttempts
        ).toFixed(2)
      )
    : 0;
  const flaggedAttempts = filtered.filter((result) => {
    const risk = Number(result.proctoringSummary?.riskScore || 0);
    return result.isMalpractice || risk >= 60;
  }).length;
  const summaryCards = {
    totalAttempts,
    highest,
    averageScore,
    averageRiskScore,
    flaggedAttempts,
    plagiarismPairs: insights?.summary?.plagiarismPairs || 0,
  };

  const chartData = {
    labels: filtered.map((result, index) => {
      const emailPrefix = String(result.email || `Attempt ${index + 1}`).split("@")[0];
      return `${emailPrefix} ${index + 1}`;
    }),
    datasets: [
      {
        label: "Score",
        data: filtered.map((result) => Number(result.score || 0)),
        borderColor: "#2563eb",
        backgroundColor: "rgba(37, 99, 235, 0.18)",
        tension: 0.28,
      },
      {
        label: "Risk Score",
        data: filtered.map((result) => Number(result.proctoringSummary?.riskScore || 0)),
        borderColor: "#dc2626",
        backgroundColor: "rgba(220, 38, 38, 0.18)",
        tension: 0.28,
      },
    ],
  };

  const eventTotals = insights?.eventTotals
    ? Object.entries(insights.eventTotals).sort((left, right) => right[1] - left[1])
    : [];

  if (loading) {
    return <div className="container exam-classic-shell"><h2>Loading analytics...</h2></div>;
  }

  if (error) {
    return (
      <div className="container exam-classic-shell">
        <h2>Analytics</h2>
        <p>{error}</p>
      </div>
    );
  }

  return (
    <div className="container exam-classic-shell" style={{ maxWidth: 1200 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 20, flexWrap: "wrap" }}>
        <div>
          <h2>Risk and Plagiarism Analytics</h2>
          <p style={{ color: "#64748b", marginTop: 4 }}>
            Review suspicious activity, compare coding submissions, and monitor candidate integrity.
          </p>
        </div>
        {loadingInsights && <strong style={{ color: "#b45309" }}>Refreshing exam insights...</strong>}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "minmax(220px, 280px) minmax(220px, 280px)", gap: 14, marginTop: 18 }}>
        <div>
          <label>Exam</label>
          <select value={selectedExam} onChange={(event) => setSelectedExam(event.target.value)}>
            <option value="all">All Exams</option>
            {examNames.map((examName) => (
              <option key={examName} value={examName}>
                {examName}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label>Candidate</label>
          <input
            placeholder="Search by email..."
            value={userFilter}
            onChange={(event) => setUserFilter(event.target.value)}
          />
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 14, marginTop: 18 }}>
        {[
          ["Attempts", summaryCards.totalAttempts],
          ["Average Score", summaryCards.averageScore],
          ["Highest Score", summaryCards.highest],
          ["Average Risk", summaryCards.averageRiskScore],
          ["Flagged Attempts", summaryCards.flaggedAttempts],
          ["Plagiarism Pairs", summaryCards.plagiarismPairs],
        ].map(([label, value]) => (
          <div
            key={label}
            style={{
              background: "#fffaf0",
              border: "1px solid #f1ddbc",
              borderRadius: 16,
              padding: 16,
            }}
          >
            <div style={{ color: "#9a3412", fontSize: 12, textTransform: "uppercase", letterSpacing: "0.08em" }}>
              {label}
            </div>
            <strong style={{ display: "block", fontSize: 26, marginTop: 8 }}>{value}</strong>
          </div>
        ))}
      </div>

      <div style={{ marginTop: 22, background: "#ffffff", borderRadius: 18, padding: 18, border: "1px solid #e5e7eb" }}>
        <h3>Score vs Risk Trend</h3>
        {filtered.length > 0 ? <Line data={chartData} /> : <p>No result data available for the current filters.</p>}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1.4fr) minmax(320px, 0.9fr)", gap: 18, marginTop: 22 }}>
        <div style={{ background: "#ffffff", borderRadius: 18, padding: 18, border: "1px solid #e5e7eb" }}>
          <h3>Potential Plagiarism Matches</h3>
          <p style={{ color: "#64748b", marginTop: 4 }}>
            Matches are calculated from normalized coding submissions for the selected exam.
          </p>

          {!selectedExam || selectedExam === "all" ? (
            <p>Select a specific exam to compare coding submissions.</p>
          ) : (insights?.plagiarismMatches || []).length === 0 ? (
            <p>No meaningful similarity matches found yet.</p>
          ) : (
            insights.plagiarismMatches.map((match, index) => (
              <div
                key={`${match.leftResultId}-${match.rightResultId}-${index}`}
                style={{
                  marginTop: 14,
                  padding: 14,
                  borderRadius: 14,
                  background: match.flagged ? "#fef2f2" : "#f8fafc",
                  border: `1px solid ${match.flagged ? "#fecaca" : "#e2e8f0"}`,
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
                  <strong>
                    {match.studentA.email} vs {match.studentB.email}
                  </strong>
                  <span style={{ color: match.flagged ? "#b91c1c" : "#1d4ed8", fontWeight: 700 }}>
                    Similarity {Math.round((match.similarity || 0) * 100)}%
                  </span>
                </div>

                <div style={{ marginTop: 8, color: "#475569", fontSize: 14 }}>
                  Shared coding questions: {match.sharedQuestions} | Highest question match:{" "}
                  {Math.round((match.highestQuestionSimilarity || 0) * 100)}%
                </div>

                <div style={{ marginTop: 10, display: "flex", flexWrap: "wrap", gap: 8 }}>
                  {match.questionBreakdown.map((item) => (
                    <span
                      key={`${item.questionId}-${item.title}`}
                      style={{
                        background: "#fff",
                        border: "1px solid #e2e8f0",
                        borderRadius: 999,
                        padding: "6px 10px",
                        fontSize: 12,
                      }}
                    >
                      {item.title}: {Math.round((item.similarity || 0) * 100)}%
                    </span>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>

        <div style={{ background: "#ffffff", borderRadius: 18, padding: 18, border: "1px solid #e5e7eb" }}>
          <h3>Event Totals</h3>
          {!selectedExam || selectedExam === "all" ? (
            <p>Select an exam to inspect proctoring events.</p>
          ) : eventTotals.length === 0 ? (
            <p>No proctoring incidents have been recorded for this exam.</p>
          ) : (
            <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
              {eventTotals.map(([eventName, count]) => (
                <div
                  key={eventName}
                  style={{
                    background: "#eff6ff",
                    color: "#1d4ed8",
                    padding: "8px 12px",
                    borderRadius: 999,
                    fontWeight: 600,
                    fontSize: 13,
                  }}
                >
                  {prettyLabel(eventName)} x{count}
                </div>
              ))}
            </div>
          )}

          <h3 style={{ marginTop: 22 }}>Highest Risk Attempts</h3>
          {!selectedExam || selectedExam === "all" ? (
            <p>Select an exam to review top-risk attempts.</p>
          ) : (insights?.topRiskAttempts || []).length === 0 ? (
            <p>No attempts recorded yet.</p>
          ) : (
            insights.topRiskAttempts.map((attempt) => (
              <div
                key={attempt.id}
                style={{
                  marginTop: 12,
                  padding: 12,
                  borderRadius: 14,
                  background: "#f8fafc",
                  border: "1px solid #e2e8f0",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
                  <strong>{attempt.email}</strong>
                  <span style={{ color: "#b91c1c", fontWeight: 700 }}>Risk {attempt.riskScore}</span>
                </div>
                <div style={{ marginTop: 6, color: "#475569", fontSize: 14 }}>
                  Score {attempt.score}/{attempt.total} | Camera {prettyLabel(attempt.cameraStatus)} | Face{" "}
                  {prettyLabel(attempt.faceStatus)} | Phone {prettyLabel(attempt.phoneStatus)}
                </div>
                {(attempt.incidents || []).length > 0 && (
                  <div style={{ marginTop: 8, display: "flex", flexWrap: "wrap", gap: 8 }}>
                    {attempt.incidents.map((incident, index) => (
                      <span
                        key={`${attempt.id}-${incident.type}-${index}`}
                        style={{
                          background: "#fff7ed",
                          color: "#9a3412",
                          borderRadius: 999,
                          padding: "5px 9px",
                          fontSize: 12,
                        }}
                      >
                        {prettyLabel(incident.type)}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>

      <div style={{ marginTop: 22, background: "#ffffff", borderRadius: 18, padding: 18, border: "1px solid #e5e7eb" }}>
        <h3>Attempt Log</h3>
        {filtered.length === 0 ? (
          <p>No attempts match the current filters.</p>
        ) : (
          <div style={{ display: "grid", gap: 10 }}>
            {filtered.map((result) => {
              const risk = Number(result.proctoringSummary?.riskScore || 0);
              return (
                <div
                  key={result._id}
                  style={{
                    display: "grid",
                    gridTemplateColumns: "minmax(180px, 1.4fr) minmax(110px, 0.7fr) minmax(110px, 0.8fr) minmax(140px, 1fr)",
                    gap: 14,
                    padding: 14,
                    borderRadius: 14,
                    background: "#f8fafc",
                    border: "1px solid #e2e8f0",
                    alignItems: "center",
                  }}
                >
                  <div>
                    <strong>{result.email}</strong>
                    <div style={{ color: "#64748b", fontSize: 13 }}>{result.examName}</div>
                  </div>
                  <div>
                    <strong>{result.score}/{result.total}</strong>
                    <div style={{ color: "#64748b", fontSize: 13 }}>Score</div>
                  </div>
                  <div>
                    <strong>{risk}</strong>
                    <div style={{ color: "#64748b", fontSize: 13 }}>
                      {prettyLabel(result.proctoringSummary?.riskLevel || "low")}
                    </div>
                  </div>
                  <div style={{ fontSize: 13, color: "#475569" }}>
                    Camera {prettyLabel(result.proctoringSummary?.cameraStatus || "unknown")} | Face{" "}
                    {prettyLabel(result.proctoringSummary?.faceStatus || "unavailable")} | Phone{" "}
                    {prettyLabel(result.proctoringSummary?.phoneStatus || "unavailable")}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default Analytics;
