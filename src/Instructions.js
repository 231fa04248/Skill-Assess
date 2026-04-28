import React, { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { hasSecureBrowserBridge, setSecureExamMode } from "./utils/secureBrowser";
import { apiJson } from "./utils/api";
import { getStoredUser } from "./utils/auth";

function Instructions() {
  const navigate = useNavigate();
  const location = useLocation();
  const [resolvedExam, setResolvedExam] = useState(location.state || null);
  const [loadingExam, setLoadingExam] = useState(!location.state);
  const [checkingAttempt, setCheckingAttempt] = useState(Boolean(location.state));
  const [alreadySubmitted, setAlreadySubmitted] = useState(false);
  const secureBrowserAvailable = hasSecureBrowserBridge();
  const examName = useMemo(() => new URLSearchParams(location.search).get("examName") || "", [location.search]);
  const userEmail = getStoredUser()?.email || localStorage.getItem("userEmail") || "";
  const serverAttemptFound = Boolean(location.state?.attempted || resolvedExam?.attempted);

  const normalizeExamName = (value) => String(value || "").trim().toLowerCase();

  const getLocalAttemptStatus = () => {
    try {
      const results = JSON.parse(localStorage.getItem("allResults")) || [];
      return results.some(
        (result) =>
          normalizeExamName(result.examName) === normalizeExamName(examName) &&
          (!userEmail || String(result.email || "").trim().toLowerCase() === String(userEmail).trim().toLowerCase())
      );
    } catch {
      return false;
    }
  };

  useEffect(() => {
    if (location.state) {
      setResolvedExam(location.state);
      setLoadingExam(false);
      return;
    }

    if (!examName) {
      setResolvedExam(null);
      setLoadingExam(false);
      return;
    }

    setLoadingExam(true);
    apiJson(`/api/exams/${encodeURIComponent(examName)}`)
      .then((data) => {
        setResolvedExam(data);
        setLoadingExam(false);
      })
      .catch(() => {
        setResolvedExam(null);
        setLoadingExam(false);
      });
  }, [examName, location.state]);

  useEffect(() => {
    if (!examName) {
      setAlreadySubmitted(false);
      setCheckingAttempt(false);
      return undefined;
    }

    const localAttemptFound = getLocalAttemptStatus() || serverAttemptFound;
    setAlreadySubmitted(localAttemptFound);
    setCheckingAttempt(Boolean(userEmail));

    if (!userEmail) {
      setCheckingAttempt(false);
      return undefined;
    }

    let cancelled = false;

    apiJson(`/api/results/user/${encodeURIComponent(userEmail)}`)
      .then((results) => {
        if (cancelled) return;

        const hasAttempt = serverAttemptFound || (results || []).some(
          (result) => normalizeExamName(result.examName) === normalizeExamName(examName)
        );
        setAlreadySubmitted(hasAttempt);
      })
      .catch(() => {
        if (cancelled) return;
        setAlreadySubmitted(localAttemptFound);
      })
      .finally(() => {
        if (!cancelled) {
          setCheckingAttempt(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [examName, serverAttemptFound, userEmail]);

  const exam = resolvedExam;

  if (loadingExam) {
    return (
      <div style={{ padding: 30, textAlign: "center" }}>
        <h2>Loading Exam...</h2>
      </div>
    );
  }

  if (!exam) {
    return (
      <div style={{ padding: 30, textAlign: "center" }}>
        <h2>No Exam Selected</h2>
        <button onClick={() => navigate("/dashboard")}>Go Back</button>
      </div>
    );
  }

  const handleStart = () => {
    localStorage.setItem("currentExam", exam.examName);

    const examType = (exam.type || exam.examType || "").toLowerCase();
    const nextPath =
      examType === "coding"
        ? `/coding?examName=${encodeURIComponent(exam.examName)}`
        : `/exam?examName=${encodeURIComponent(exam.examName)}`;

    navigate(nextPath, { state: exam });
  };

  return (
    <div style={{ padding: 30, maxWidth: 700, margin: "auto" }}>
      <h2>Exam Instructions</h2>
      <h3>{exam.examName}</h3>

      <div
        style={{
          background: "#f5f5f5",
          padding: 20,
          borderRadius: 10,
          marginTop: 20,
        }}
      >
        <ul style={{ lineHeight: "1.8" }}>
          <li>Duration: {exam.duration || 60} minutes</li>
          <li>Do not refresh the page during the exam</li>
          <li>Keep fullscreen enabled throughout the exam</li>
          <li>Ensure stable internet connection</li>
          <li>Submit only when you are finished</li>
        </ul>
      </div>

      {!secureBrowserAvailable && (
        <div
          style={{
            marginTop: 20,
            padding: 15,
            background: "#fff4e5",
            borderRadius: 8,
            border: "1px solid #ffd08a",
          }}
        >
          <strong>Secure browser not detected.</strong>
          <p style={{ marginBottom: 0 }}>
            Open this exam from the student dashboard so it launches in the Electron secure browser with lockdown
            protections enabled.
          </p>
        </div>
      )}

      {alreadySubmitted && (
        <div
          style={{
            marginTop: 20,
            padding: 15,
            background: "#eff6ff",
            borderRadius: 8,
            border: "1px solid #bfdbfe",
          }}
        >
          <strong>Exam already submitted.</strong>
          <p style={{ marginBottom: 0 }}>
            This exam has already been completed for your account, so it cannot be started again.
          </p>
        </div>
      )}

      {exam.message && (
        <div
          style={{
            marginTop: 20,
            padding: 15,
            background: "#e8f0ff",
            borderRadius: 8,
          }}
        >
          <strong>Note:</strong>
          <p>{exam.message}</p>
        </div>
      )}

      <div style={{ marginTop: 30, textAlign: "center" }}>
        <button
          disabled={!secureBrowserAvailable || alreadySubmitted || checkingAttempt}
          onClick={async () => {
            if (!secureBrowserAvailable || alreadySubmitted || checkingAttempt) return;
            await setSecureExamMode(false);
            handleStart();
          }}
          style={{
            padding: "12px 25px",
            backgroundColor: secureBrowserAvailable && !alreadySubmitted && !checkingAttempt ? "green" : "#94a3b8",
            color: "white",
            border: "none",
            borderRadius: 6,
            cursor: secureBrowserAvailable && !alreadySubmitted && !checkingAttempt ? "pointer" : "not-allowed",
            fontSize: 16,
          }}
        >
          {alreadySubmitted
            ? "Already Submitted"
            : checkingAttempt
              ? "Checking Attempt..."
              : secureBrowserAvailable
                ? "Start Exam"
                : "Open From Secure Browser"}
        </button>
      </div>
    </div>
  );
}

export default Instructions;
