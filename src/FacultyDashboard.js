import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./FacultyDashboard.css";
import { apiJson } from "./utils/api";
import { clearSession } from "./utils/auth";

function FacultyDashboard() {
  const navigate = useNavigate();
  const [students, setStudents] = useState([]);
  const [exams, setExams] = useState([]);
  const [activeView, setActiveView] = useState("students");
  const [studentSearch, setStudentSearch] = useState("");
  const [examSearch, setExamSearch] = useState("");
  const [selectedExamName, setSelectedExamName] = useState("");
  const [selectedExamResults, setSelectedExamResults] = useState([]);
  const [loadingDashboard, setLoadingDashboard] = useState(true);
  const [loadingExamResults, setLoadingExamResults] = useState(false);

  const loadDashboardData = async () => {
    try {
      setLoadingDashboard(true);
      const [studentsData, examsData] = await Promise.all([
        apiJson("/api/auth/students"),
        apiJson("/api/exams"),
      ]);

      setStudents(studentsData || []);
      setExams(examsData || []);
    } catch (error) {
      alert(error.message || "Failed to load faculty dashboard");
    } finally {
      setLoadingDashboard(false);
    }
  };

  useEffect(() => {
    loadDashboardData();
  }, []);

  const openExamResults = async (exam) => {
    try {
      setSelectedExamName(exam.examName);
      setLoadingExamResults(true);
      const results = await apiJson(`/api/results/exam/${encodeURIComponent(exam.examName)}`);
      setSelectedExamResults(results || []);
      setActiveView("exams");
    } catch (error) {
      alert(error.message || "Failed to load exam results");
    } finally {
      setLoadingExamResults(false);
    }
  };

  const handleLogout = () => {
    clearSession();
    navigate("/");
  };

  const filteredStudents = students.filter((student) => {
    const query = studentSearch.trim().toLowerCase();
    if (!query) return true;

    return [student.name, student.email, student.branch, student.year]
      .some((value) => String(value || "").toLowerCase().includes(query));
  });

  const filteredExams = exams.filter((exam) =>
    String(exam.examName || "").toLowerCase().includes(examSearch.trim().toLowerCase())
  );

  const selectedExam = exams.find((exam) => exam.examName === selectedExamName) || null;
  const selectedAttemptCount = selectedExamResults.length;

  return (
    <div className="faculty-page">
      <div className="faculty-shell">
        <div className="faculty-hero">
          <div>
            <p className="faculty-eyebrow">Faculty Workspace</p>
            <h2>Faculty Dashboard</h2>
            <p className="faculty-subtitle">
              Review student accounts, open an exam, and inspect the results submitted for that exam.
            </p>
          </div>

          <button className="faculty-logout-btn" onClick={handleLogout}>
            Logout
          </button>
        </div>

        <div className="faculty-stats">
          <div className="faculty-stat-card">
            <span>Students</span>
            <strong>{students.length}</strong>
          </div>

          <div className="faculty-stat-card">
            <span>Exams</span>
            <strong>{exams.length}</strong>
          </div>

          <div className="faculty-stat-card">
            <span>Selected Exam Attempts</span>
            <strong>{selectedAttemptCount}</strong>
          </div>
        </div>

        <div className="faculty-switcher">
          <button
            className={`faculty-switch-btn ${activeView === "students" ? "faculty-switch-btn-active" : ""}`}
            onClick={() => setActiveView("students")}
          >
            Students
          </button>

          <button
            className={`faculty-switch-btn ${activeView === "exams" ? "faculty-switch-btn-active" : ""}`}
            onClick={() => setActiveView("exams")}
          >
            Exams
          </button>
        </div>

        {loadingDashboard ? (
          <div className="faculty-panel">
            <p className="faculty-empty">Loading faculty dashboard...</p>
          </div>
        ) : activeView === "students" ? (
          <div className="faculty-panel">
            <div className="faculty-panel-head">
              <div>
                <h3>Students</h3>
                <p>All registered student accounts available for your review.</p>
              </div>

              <input
                className="faculty-search"
                placeholder="Search by name, email, branch, or year"
                value={studentSearch}
                onChange={(event) => setStudentSearch(event.target.value)}
              />
            </div>

            {filteredStudents.length === 0 ? (
              <p className="faculty-empty">No student accounts matched your search.</p>
            ) : (
              <div className="faculty-table">
                <div className="faculty-table-header">
                  <span>Name</span>
                  <span>Email</span>
                  <span>Branch</span>
                  <span>Year</span>
                </div>

                {filteredStudents.map((student) => (
                  <div key={student._id} className="faculty-table-row">
                    <span>{student.name || "Student"}</span>
                    <span>{student.email}</span>
                    <span>{student.branch || "-"}</span>
                    <span>{student.year || "-"}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="faculty-exam-layout">
            <div className="faculty-panel">
              <div className="faculty-panel-head faculty-panel-head-stack">
                <div>
                  <h3>Exams</h3>
                  <p>Select an exam to see every student email and result submitted for it.</p>
                </div>

                <input
                  className="faculty-search"
                  placeholder="Search exams by name"
                  value={examSearch}
                  onChange={(event) => setExamSearch(event.target.value)}
                />
              </div>

              {filteredExams.length === 0 ? (
                <p className="faculty-empty">No exams matched your search.</p>
              ) : (
                filteredExams.map((exam) => (
                  <button
                    key={exam._id}
                    className={`faculty-exam-row ${selectedExamName === exam.examName ? "faculty-exam-row-active" : ""}`}
                    onClick={() => openExamResults(exam)}
                  >
                    <div className="faculty-exam-copy">
                      <strong>{exam.examName}</strong>
                      <span>
                        {(exam.type || exam.examType || "exam").toUpperCase()} | {exam.date} | {exam.startTime} - {exam.endTime}
                      </span>
                    </div>

                    <span className="faculty-exam-action">Open</span>
                  </button>
                ))
              )}
            </div>

            <div className="faculty-panel">
              <div className="faculty-panel-head faculty-panel-head-stack">
                <div>
                  <h3>{selectedExam ? selectedExam.examName : "Exam Results"}</h3>
                  <p>
                    {selectedExam
                      ? `Students who wrote ${selectedExam.examName}.`
                      : "Choose an exam from the left panel to load results."}
                  </p>
                </div>

                {selectedExam && (
                  <button
                    className="faculty-analytics-btn"
                    onClick={() => navigate(`/analytics?examName=${encodeURIComponent(selectedExam.examName)}`)}
                  >
                    Open Analytics
                  </button>
                )}
              </div>

              {!selectedExam ? (
                <p className="faculty-empty">Select an exam to see its results.</p>
              ) : loadingExamResults ? (
                <p className="faculty-empty">Loading exam results...</p>
              ) : selectedExamResults.length === 0 ? (
                <p className="faculty-empty">No student has submitted this exam yet.</p>
              ) : (
                <div className="faculty-table">
                  <div className="faculty-table-header faculty-results-header">
                    <span>Email</span>
                    <span>Score</span>
                    <span>Percentage</span>
                    <span>Date</span>
                  </div>

                  {selectedExamResults.map((result) => {
                    const percentage =
                      typeof result.percentage === "number"
                        ? result.percentage
                        : result.total > 0
                          ? Number(((result.score / result.total) * 100).toFixed(2))
                          : 0;

                    return (
                      <div key={result._id} className="faculty-table-row faculty-results-row">
                        <span>{result.email}</span>
                        <span>{result.score}/{result.total}</span>
                        <span>{percentage}%</span>
                        <span>{result.date || new Date(result.submittedAt).toLocaleString()}</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default FacultyDashboard;
