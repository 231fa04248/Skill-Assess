import React, { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import "./ExamCoding.css";
import useExamLockdown from "./hooks/useExamLockdown";
import useProctoringMonitor from "./hooks/useProctoringMonitor";
import CodingWorkspace from "./components/CodingWorkspace";
import LockdownStatus from "./components/LockdownStatus";
import ProctorMonitor from "./components/ProctorMonitor";
import { apiFetch, apiJson } from "./utils/api";
import { hasSecureBrowserBridge, setSecureExamMode } from "./utils/secureBrowser";

function ExamCoding() {
  const navigate = useNavigate();
  const location = useLocation();
  const queryExamName = new URLSearchParams(location.search).get("examName") || localStorage.getItem("currentExam") || "";

  const [resolvedExam, setResolvedExam] = useState(location.state || null);
  const [loadingExam, setLoadingExam] = useState(!location.state);
  const [started, setStarted] = useState(false);
  const [questions, setQuestions] = useState([]);
  const [current, setCurrent] = useState(0);
  const [codes, setCodes] = useState({});
  const [outputs, setOutputs] = useState({});
  const [customInputs, setCustomInputs] = useState({});
  const [language, setLanguage] = useState("python");
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [verdicts, setVerdicts] = useState({});

  const exam = resolvedExam;
  const currentQuestion = questions[current];
  const currentCode = currentQuestion ? codes[currentQuestion._id] || "" : "";
  const currentOutput = currentQuestion ? outputs[currentQuestion._id] || "" : "";
  const currentInput = currentQuestion
    ? (customInputs[currentQuestion._id] ?? currentQuestion.sampleCases?.[0]?.input) || ""
    : "";
  const currentVerdict = currentQuestion ? verdicts[currentQuestion._id] || null : null;
  const secureBrowserAvailable = hasSecureBrowserBridge();

  useEffect(() => {
    if (location.state) {
      setResolvedExam(location.state);
      setLoadingExam(false);
      return;
    }

    if (!queryExamName) {
      setResolvedExam(null);
      setLoadingExam(false);
      return;
    }

    setLoadingExam(true);
    apiJson(`/api/exams/${encodeURIComponent(queryExamName)}`)
      .then((data) => {
        setResolvedExam(data);
        setLoadingExam(false);
      })
      .catch(() => {
        setResolvedExam(null);
        setLoadingExam(false);
      });
  }, [location.state, queryExamName]);

  async function handleSubmit() {
    if (submitting) return;
    setSubmitting(true);

    let totalPassed = 0;
    let totalTests = 0;
    const verdictLines = [];
    const codingDetails = [];

    for (const question of questions) {
      const code = codes[question._id];
      if (!code) continue;

      try {
        const response = await apiFetch("/api/submit-code", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            code,
            language,
            hiddenCases: question.hiddenCases,
          }),
        });

        const data = await response.json().catch(() => ({}));
        totalPassed += data.passed || 0;
        totalTests += data.total || 0;
        verdictLines.push(`${question.title}: ${data.passed || 0}/${data.total || 0} passed`);
        codingDetails.push({
          questionId: question._id,
          title: question.title || question.question,
          language,
          passed: data.passed || 0,
          total: data.total || 0,
        });

        if (question._id === currentQuestion?._id) {
          setOutputs((previous) => ({
            ...previous,
            [question._id]: [
              `${data.passed || 0}/${data.total || 0} hidden testcases passed`,
              ...(data.failedCases || [])
                .slice(0, 3)
                .map((testCase) => `Case ${testCase.index}: expected ${testCase.expected}, got ${testCase.received}`),
            ].join("\n"),
          }));
        }
      } catch {
        verdictLines.push(`${question.title}: evaluation failed`);
      }
    }

    if (currentQuestion) {
      setVerdicts((previous) => ({
        ...previous,
        [currentQuestion._id]: {
          label: totalTests > 0 && totalPassed === totalTests ? "Accepted" : "Submitted",
          tone: totalTests > 0 && totalPassed === totalTests ? "success" : "info",
        },
      }));
    }

    const proctoringSummary = proctoring.buildPayload();
    const result = {
      email: localStorage.getItem("userEmail"),
      examName: exam.examName,
      score: totalPassed,
      total: totalTests,
      mcqScore: 0,
      codingScore: totalPassed,
      codingDetails,
      codingSubmissions: questions
        .map((question) => ({
          questionId: question._id,
          title: question.title || question.question || "Coding Question",
          language,
          code: codes[question._id] || "",
        }))
        .filter((submission) => submission.code.trim()),
      warnings: proctoringSummary.warnings,
      isMalpractice: proctoring.isFlagged,
      proctoringSummary,
      date: new Date().toLocaleString(),
    };

    const allResults = JSON.parse(localStorage.getItem("allResults")) || [];
    allResults.push(result);
    localStorage.setItem("allResults", JSON.stringify(allResults));

    let saveWarning = "";

    try {
      await apiJson("/api/results/add", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(result),
      });
    } catch (error) {
      saveWarning = error.message || "Failed to save result on the server";
    }

    window.alert(`Final Score: ${totalPassed}/${totalTests}\n${verdictLines.join("\n")}`);
    await setSecureExamMode(false);
    if (saveWarning) {
      window.alert(`${saveWarning}. Your result is still stored locally on this device.`);
    }
    setSubmitting(false);
    navigate("/result", { state: result });
  }

  const { isLockedDown } = useExamLockdown({
    enabled: started,
  });
  const proctoring = useProctoringMonitor({
    enabled: started,
  });

  const startExam = () => {
    const element = document.documentElement;

    if (element.requestFullscreen) {
      element.requestFullscreen()
        .then(() => setStarted(true))
        .catch(() => window.alert("Fullscreen permission denied"));
    } else {
      setStarted(true);
    }
  };

  useEffect(() => {
    if (!started) {
      setSecureExamMode(false);
      return undefined;
    }

    setSecureExamMode(true);

    return () => {
      setSecureExamMode(false);
    };
  }, [started]);

  useEffect(() => {
    if (!exam || !started) return;

    apiJson(`/api/questions/exam/${encodeURIComponent(exam.examName)}`)
      .then((data) => {
        setQuestions(data.filter((question) => question.type?.toLowerCase() === "coding"));
      })
      .catch((error) => {
        const message = error.message || "Failed to load coding questions";

        if (message.toLowerCase().includes("already submitted")) {
          window.alert(message);
          navigate("/dashboard");
          return;
        }

        window.alert(message);
      });
  }, [exam, started]);

  const handleCodeChange = (value) => {
    if (!currentQuestion) return;
    setCodes((previous) => ({
      ...previous,
      [currentQuestion._id]: value,
    }));
  };

  const handleRun = async () => {
    if (!currentQuestion) return;
    const code = codes[currentQuestion._id];
    if (!code) return window.alert("Write code first");

    try {
      setLoading(true);
      setVerdicts((previous) => ({
        ...previous,
        [currentQuestion._id]: { label: "Running", tone: "info" },
      }));

      const response = await apiFetch("/api/run", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          code,
          language,
          input: (customInputs[currentQuestion._id] ?? currentQuestion.sampleCases?.[0]?.input) || "",
        }),
      });

      const data = await response.json().catch(() => ({}));
      setOutputs((previous) => ({
        ...previous,
        [currentQuestion._id]: data.output || "No Output",
      }));
      setVerdicts((previous) => ({
        ...previous,
        [currentQuestion._id]: {
          label: data.status === "success" ? "Run Completed" : "Runtime Error",
          tone: data.status === "success" ? "success" : "error",
        },
      }));
    } catch {
      setOutputs((previous) => ({
        ...previous,
        [currentQuestion._id]: "Execution failed",
      }));
      setVerdicts((previous) => ({
        ...previous,
        [currentQuestion._id]: { label: "Runtime Error", tone: "error" },
      }));
    } finally {
      setLoading(false);
    }
  };

  if (loadingExam) {
    return <h2>Loading exam...</h2>;
  }

  if (!exam) {
    return <h2>No Exam Selected</h2>;
  }

  if (!started) {
    return (
      <div className="coding-start-screen">
        <div className="coding-start-card">
          <p className="coding-start-kicker">Protected Coding Workspace</p>
          <h2>{exam.examName}</h2>
          <p>
            This exam starts in fullscreen with SEB-style lockdown, blocked copy-paste, and restricted shortcuts.
          </p>
          {!secureBrowserAvailable && (
            <p style={{ background: "#fff4e5", borderRadius: 10, padding: 12, color: "#8a5a00" }}>
              Electron secure browser was not detected, so only the browser-side lockdown will run here.
            </p>
          )}
          <button onClick={startExam}>Start Exam</button>
        </div>
      </div>
    );
  }

  if (!questions.length) return <h2>Loading coding questions...</h2>;

  return (
    <>
      <CodingWorkspace
        contestTitle={exam.examName}
        question={currentQuestion}
        questions={questions}
        currentIndex={current}
        onQuestionSelect={setCurrent}
        language={language}
        onLanguageChange={setLanguage}
        code={currentCode}
        onCodeChange={handleCodeChange}
        onRun={handleRun}
        onSubmit={handleSubmit}
        output={currentOutput}
        loading={loading}
        submitting={submitting}
        lockedDown={isLockedDown}
        sampleInput={currentInput}
        setSampleInput={(value) => {
          if (!currentQuestion) return;
          setCustomInputs((previous) => ({
            ...previous,
            [currentQuestion._id]: value,
          }));
        }}
        verdict={currentVerdict}
        sidebarTopContent={
          <>
            <LockdownStatus locked={isLockedDown} />
            <ProctorMonitor {...proctoring} hideCameraPreview />
          </>
        }
      />
    </>
  );
}

export default ExamCoding;
