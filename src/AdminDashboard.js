import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./AdminDashboard.css";
import { apiFetch, apiJson } from "./utils/api";
import { clearSession } from "./utils/auth";

function AdminDashboard() {
  const navigate = useNavigate();
  const [examName, setExamName] = useState("");
  const [message, setMessage] = useState("");
  const [date, setDate] = useState("");
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [exams, setExams] = useState([]);
  const [facultyRequests, setFacultyRequests] = useState([]);

  const fetchExams = async () => {
    try {
      const data = await apiJson("/api/exams");
      setExams(data);
    } catch (error) {
      alert(error.message || "Failed to load exams");
    }
  };

  const fetchFacultyRequests = async () => {
    try {
      const data = await apiJson("/api/auth/faculty-requests");
      setFacultyRequests(data || []);
    } catch (error) {
      alert(error.message || "Failed to load faculty approval requests");
    }
  };

  useEffect(() => {
    fetchExams();
    fetchFacultyRequests();
  }, []);

  const handleCreateExam = async (type) => {
    if (!examName.trim()) return alert("Enter exam name");
    if (!date || !startTime || !endTime) return alert("Please set date and time");

    const exists = exams.find((exam) => exam.examName.toLowerCase() === examName.trim().toLowerCase());
    if (exists) return alert("Exam already exists");

    try {
      const response = await apiFetch("/api/exams/create", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          examName: examName.trim(),
          examType: type === "both" ? "mixed" : type,
          description: message,
          createdBy: localStorage.getItem("userEmail") || "admin",
          date,
          startTime,
          endTime,
        }),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.message || "Exam creation failed");
      }

      localStorage.setItem("currentExam", examName.trim());
      setExamName("");
      setMessage("");
      setDate("");
      setStartTime("");
      setEndTime("");
      await fetchExams();

      if (type === "mcq") {
        navigate("/add-mcq");
      } else if (type === "coding") {
        navigate("/add-coding");
      } else {
        navigate("/add-mixed");
      }
    } catch (error) {
      alert(error.message || "Server error");
    }
  };

  const handleOpen = (exam) => {
    localStorage.setItem("currentExam", exam.examName);
    const examType = exam.type || exam.examType;

    if (examType === "mcq") {
      navigate("/add-mcq");
    } else if (examType === "coding") {
      navigate("/add-coding");
    } else {
      navigate("/add-mixed");
    }
  };

  const handleDeleteExam = async (exam) => {
    if (!window.confirm("Delete the exam and all of its questions?")) return;

    try {
      const questionsResponse = await apiFetch(`/api/questions/exam/${encodeURIComponent(exam.examName)}`, {
        method: "DELETE",
      });
      if (!questionsResponse.ok) {
        const data = await questionsResponse.json().catch(() => ({}));
        throw new Error(data.message || "Failed to delete exam questions");
      }

      const examResponse = await apiFetch(`/api/exams/${exam._id}`, {
        method: "DELETE",
      });
      if (!examResponse.ok) {
        const data = await examResponse.json().catch(() => ({}));
        throw new Error(data.message || "Failed to delete exam");
      }

      await fetchExams();
    } catch (error) {
      alert(error.message || "Delete failed");
    }
  };

  const handleLogout = () => {
    clearSession();
    navigate("/");
  };

  const handleFacultyReview = async (requestId, approvalStatus) => {
    try {
      const response = await apiFetch(`/api/auth/faculty-requests/${requestId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          approvalStatus,
        }),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.message || "Failed to update faculty approval");
      }

      await fetchFacultyRequests();
    } catch (error) {
      alert(error.message || "Failed to update faculty approval");
    }
  };

  const total = exams.length;
  const mcq = exams.filter((exam) => (exam.type || exam.examType) === "mcq").length;
  const coding = exams.filter((exam) => (exam.type || exam.examType) === "coding").length;
  const both = exams.filter((exam) => {
    const examType = exam.type || exam.examType;
    return examType === "both" || examType === "mixed";
  }).length;
  const pendingFacultyRequests = facultyRequests.filter(
    (faculty) => (faculty.approvalStatus || "approved") === "pending"
  );

  return (
    <div className="admin-container">
      <div className="admin-shell">
        <div className="admin-header">
          <div>
            <p className="admin-eyebrow">Administration</p>
            <h2>Admin Dashboard</h2>
            <p className="admin-subtitle">
              Create exams, manage schedules, and maintain question banks.
            </p>
          </div>
          <div className="admin-profile">Administrator</div>
        </div>

        <div className="admin-stats">
          <div className="admin-stat-card">
            <span>Total Exams</span>
            <strong>{total}</strong>
          </div>
          <div className="admin-stat-card">
            <span>MCQ Exams</span>
            <strong>{mcq}</strong>
          </div>
          <div className="admin-stat-card">
            <span>Coding Exams</span>
            <strong>{coding}</strong>
          </div>
          <div className="admin-stat-card">
            <span>Mixed Exams</span>
            <strong>{both}</strong>
          </div>
        </div>

        <div className="admin-main">
          <div className="admin-panel">
            <h3>Create Exam</h3>
            <p className="admin-panel-subtitle">
              Configure the exam name, schedule, and type before adding questions.
            </p>

            <input placeholder="Enter exam name..." value={examName} onChange={(event) => setExamName(event.target.value)} />
            <textarea placeholder="Tell about the exam..." value={message} onChange={(event) => setMessage(event.target.value)} />

            <label>Date</label>
            <input type="date" value={date} onChange={(event) => setDate(event.target.value)} />

            <label>Start Time</label>
            <input type="time" value={startTime} onChange={(event) => setStartTime(event.target.value)} />

            <label>End Time</label>
            <input type="time" value={endTime} onChange={(event) => setEndTime(event.target.value)} />

            <div className="admin-btn-group">
              <button className="admin-primary-btn" onClick={() => handleCreateExam("mcq")}>
                Create MCQ Exam
              </button>
              <button className="admin-secondary-btn" onClick={() => handleCreateExam("coding")}>
                Create Coding Exam
              </button>
              <button className="admin-dark-btn" onClick={() => handleCreateExam("both")}>
                Create MCQ + Coding Exam
              </button>
            </div>
          </div>

          <div className="admin-panel">
            <h3>Previous Exams</h3>
            <p className="admin-panel-subtitle">
              Open an existing exam to manage questions or remove unused entries.
            </p>

            {exams.length === 0 && <p className="admin-empty">No exams created yet.</p>}

            {exams.map((exam) => (
              <div key={exam._id} className="admin-exam-row">
                <div className="admin-exam-info">
                  <div className="admin-exam-topline">
                    <strong>{exam.examName}</strong>
                    <span className="admin-tag">{exam.type || exam.examType}</span>
                  </div>

                  <small className="admin-exam-time">
                    {exam.date} | {exam.startTime} - {exam.endTime}
                  </small>
                </div>

                <div className="admin-row-actions">
                  <button className="admin-open-btn" onClick={() => handleOpen(exam)}>
                    Open
                  </button>

                  <button className="admin-open-btn" onClick={() => navigate(`/analytics?examName=${encodeURIComponent(exam.examName)}`)}>
                    Analytics
                  </button>

                  <button className="admin-delete-btn" onClick={() => handleDeleteExam(exam)}>
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="admin-panel admin-approval-panel">
          <h3>Faculty Approval Requests</h3>
          <p className="admin-panel-subtitle">
            Faculty accounts stay pending after OTP signup until an admin approves access.
          </p>

          {facultyRequests.length === 0 && (
            <p className="admin-empty">No faculty signup requests have been submitted yet.</p>
          )}

          {facultyRequests.length > 0 && pendingFacultyRequests.length === 0 && (
            <p className="admin-empty">There are no pending faculty approvals right now.</p>
          )}

          {facultyRequests.map((faculty) => {
            const approvalStatus = faculty.approvalStatus || "approved";
            const isPending = approvalStatus === "pending";

            return (
              <div key={faculty._id} className="admin-faculty-row">
                <div className="admin-faculty-info">
                  <div className="admin-exam-topline">
                    <strong>{faculty.name}</strong>
                    <span className={`admin-tag admin-tag-${approvalStatus}`}>{approvalStatus}</span>
                  </div>

                  <small className="admin-exam-time">{faculty.email}</small>
                </div>

                <div className="admin-row-actions">
                  <button
                    className="admin-primary-btn"
                    disabled={!isPending}
                    onClick={() => handleFacultyReview(faculty._id, "approved")}
                  >
                    Approve
                  </button>

                  <button
                    className="admin-delete-btn"
                    disabled={!isPending}
                    onClick={() => handleFacultyReview(faculty._id, "rejected")}
                  >
                    Reject
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <div className="admin-logout">
          <button className="admin-logout-btn" onClick={handleLogout}>
            Logout
          </button>
        </div>
      </div>
    </div>
  );
}

export default AdminDashboard;
