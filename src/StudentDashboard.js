import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./StudentDashboard.css";
import { apiJson } from "./utils/api";
import { clearSession, getStoredUser } from "./utils/auth";
import { getPracticeAttempts } from "./utils/practiceHistory";
import { hasSecureBrowserBridge } from "./utils/secureBrowser";

function StudentDashboard() {
  const navigate = useNavigate();
  const [exams, setExams] = useState([]);
  const [practiceCount, setPracticeCount] = useState(0);
  const [launchingExam, setLaunchingExam] = useState("");
  const [submittedExamNames, setSubmittedExamNames] = useState([]);
  const [loadingSubmittedExams, setLoadingSubmittedExams] = useState(true);
  const userEmail = getStoredUser()?.email || localStorage.getItem("userEmail") || "";
  const displayName = userEmail || "Student";

  const normalizeExamName = (value) => String(value || "").trim().toLowerCase();

  const getLocalSubmittedExamNames = () => {
    try {
      const results = JSON.parse(localStorage.getItem("allResults")) || [];
      const submitted = results
        .filter((result) =>
          userEmail ? String(result.email || "").trim().toLowerCase() === String(userEmail).trim().toLowerCase() : true
        )
        .map((result) => normalizeExamName(result.examName))
        .filter(Boolean);

      return [...new Set(submitted)];
    } catch {
      return [];
    }
  };

  const parseExamDateTime = (date, time) => {
    if (!date || !time) return null;

    const [year, month, day] = String(date).split("-").map(Number);
    const [hours, minutes] = String(time).split(":").map(Number);

    if ([year, month, day, hours, minutes].some((value) => Number.isNaN(value))) {
      return null;
    }

    return new Date(year, month - 1, day, hours, minutes, 0, 0);
  };

  const resolveStatus = (exam) => {
    const start = parseExamDateTime(exam.date, exam.startTime);
    const end = parseExamDateTime(exam.date, exam.endTime);
    const now = new Date();

    if (!start || !end) return exam.status || "upcoming";
    if (now < start) return "upcoming";
    if (now > end) return "ended";
    return "live";
  };

  const fetchExams = async () => {
    try {
      const data = await apiJson("/api/exams");
      setExams(data || []);
    } catch (error) {
      console.log(error.message || "Failed to load exams");
      if (error.message?.toLowerCase().includes("token")) {
        clearSession();
        navigate("/");
      }
    }
  };

  const fetchSubmittedExams = async () => {
    const fallbackSubmitted = getLocalSubmittedExamNames();
    setLoadingSubmittedExams(true);

    if (!userEmail) {
      setSubmittedExamNames(fallbackSubmitted);
      setLoadingSubmittedExams(false);
      return;
    }

    try {
      const results = await apiJson(`/api/results/user/${encodeURIComponent(userEmail)}`);
      const submitted = [...new Set((results || []).map((result) => normalizeExamName(result.examName)).filter(Boolean))];
      setSubmittedExamNames(submitted);
    } catch {
      setSubmittedExamNames(fallbackSubmitted);
    } finally {
      setLoadingSubmittedExams(false);
    }
  };

  useEffect(() => {
    const refreshDashboard = () => {
      fetchExams();
      fetchSubmittedExams();
      setPracticeCount(getPracticeAttempts().length);
    };

    refreshDashboard();
    const interval = setInterval(refreshDashboard, 10000);

    return () => clearInterval(interval);
  }, [userEmail]);

  const allSubmittedExamNames = [
    ...new Set([
      ...submittedExamNames,
      ...exams.map((exam) => (exam.attempted ? normalizeExamName(exam.examName) : "")).filter(Boolean),
    ]),
  ];
  const completedCount = allSubmittedExamNames.length;
  const hasSubmittedExam = (examName) => allSubmittedExamNames.includes(normalizeExamName(examName));

  const handleStart = async (exam) => {
    if (resolveStatus(exam) !== "live") return;
    if (hasSubmittedExam(exam.examName)) return;

    localStorage.setItem("currentExam", exam.examName);

    if (hasSecureBrowserBridge()) {
      navigate(`/instructions?examName=${encodeURIComponent(exam.examName)}`, { state: exam });
      return;
    }

    try {
      setLaunchingExam(exam.examName);

      await apiJson("/api/secure-browser/launch", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          examName: exam.examName,
        }),
      });

      window.alert("Secure browser launched. Continue in the Electron window that opened.");
    } catch (error) {
      window.alert(error.message || "Failed to launch secure browser");
    } finally {
      setLaunchingExam("");
    }
  };

  const getStatus = (status) => {
    if (status === "live") return "Live";
    if (status === "upcoming") return "Upcoming";
    if (status === "ended") return "Ended";
    return "Unknown";
  };

  const handleLogout = () => {
    clearSession();
    navigate("/");
  };

  return (
    <div className="dashboard">
      <div className="student-shell">
        <div className="student-header">
          <div>
            <p className="student-eyebrow">Candidate Workspace</p>
            <h2>Student Dashboard</h2>
            <p className="student-subtitle">Welcome, {displayName}</p>
          </div>

          <button className="logout-btn" onClick={handleLogout}>
            Logout
          </button>
        </div>

        <div className="student-stats">
          <div className="student-card">
            <p>Available Exams</p>
            <h2>{exams.length}</h2>
          </div>

          <div className="student-card">
            <p>Completed Exams</p>
            <h2>{completedCount}</h2>
          </div>

          <div className="student-card">
            <p>Session Status</p>
            <h2>Active</h2>
          </div>
        </div>

        <div className="practice">
          <div>
            <h4>AI Practice Lab</h4>
            <p>
              Study any topic with local AI notes and a mini practice exam. No API key needed. Saved practice sets:{" "}
              <strong>{practiceCount}</strong>
            </p>
          </div>

          <button onClick={() => navigate("/practice-lab")}>Start</button>
        </div>

        <div className="exam-section">
          <div className="exam-section-head">
            <div>
              <h3>Available Exams</h3>
              <p>Only live exams that you have not already submitted can be started.</p>
            </div>
          </div>

          {exams.length === 0 && <p className="student-empty">No exams available right now.</p>}

          {exams.map((exam) => (
            <div key={exam._id} className="exam-row">
              {(() => {
                const status = resolveStatus(exam);
                const hasSubmitted = hasSubmittedExam(exam.examName);

                return (
                  <>
                    <div>
                      <h4>{exam.examName}</h4>

                      <p className="exam-type-line">
                        {(exam.type || exam.examType)?.toUpperCase()} • {exam.duration || 60} mins
                      </p>

                      <p className="exam-time-line">
                        {exam.date} | {exam.startTime} - {exam.endTime}
                      </p>

                      <p className={`exam-status ${hasSubmitted ? "exam-status-submitted" : `exam-status-${status}`}`}>
                        {hasSubmitted ? "Submitted" : getStatus(status)}
                      </p>
                    </div>

                    <button
                      disabled={loadingSubmittedExams || hasSubmitted || status !== "live" || launchingExam === exam.examName}
                      onClick={() => handleStart(exam)}
                      style={{
                        backgroundColor: hasSubmitted ? "#64748b" : loadingSubmittedExams ? "#94a3b8" : status === "live" ? "#28a745" : "#ccc",
                        cursor:
                          !loadingSubmittedExams && !hasSubmitted && status === "live" && launchingExam !== exam.examName
                            ? "pointer"
                            : "not-allowed",
                      }}
                      className="exam-action-btn"
                    >
                      {loadingSubmittedExams
                        ? "Checking Attempt..."
                        : hasSubmitted
                        ? "Submitted"
                        : status === "live"
                        ? launchingExam === exam.examName
                          ? "Opening Secure Browser..."
                          : "Start Exam"
                        : status === "upcoming"
                          ? "Not Started"
                          : "Ended"}
                    </button>
                  </>
                );
              })()}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default StudentDashboard;
