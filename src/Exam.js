import React, { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import "./App.css";
import useExamLockdown from "./hooks/useExamLockdown";
import useProctoringMonitor from "./hooks/useProctoringMonitor";
import CodingWorkspace from "./components/CodingWorkspace";
import LockdownStatus from "./components/LockdownStatus";
import ProctorMonitor from "./components/ProctorMonitor";
import { apiFetch, apiJson } from "./utils/api";
import { setSecureExamMode } from "./utils/secureBrowser";

const normalizeMcqText = (value) =>
  String(value ?? "")
    .trim()
    .replace(/\s+/g, " ")
    .toLowerCase();

const getCorrectOptionIndex = (item) => {
  if (!Array.isArray(item?.options)) return -1;

  const answer = normalizeMcqText(item.answer);
  return item.options.findIndex((option) => normalizeMcqText(option) === answer);
};

const getSelectedOptionIndex = (item, selectedValue) => {
  if (typeof selectedValue === "number") return selectedValue;
  if (!Array.isArray(item?.options)) return -1;

  const selected = normalizeMcqText(selectedValue);
  return item.options.findIndex((option) => normalizeMcqText(option) === selected);
};

function Exam() {
  const navigate = useNavigate();
  const location = useLocation();
  const queryExamName = new URLSearchParams(location.search).get("examName") || localStorage.getItem("currentExam") || "";

  const [resolvedExam, setResolvedExam] = useState(location.state || null);
  const [loadingExam, setLoadingExam] = useState(!location.state);
  const [questions, setQuestions] = useState([]);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [timeLeft, setTimeLeft] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState({});
  const [language, setLanguage] = useState("python");
  const [outputs, setOutputs] = useState({});
  const [customInputs, setCustomInputs] = useState({});
  const [loadingRun, setLoadingRun] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [verdicts, setVerdicts] = useState({});

  const exam = resolvedExam;
  const question = questions[currentQuestion];

  const enterFullscreen = async () => {
    try {
      const element = document.documentElement;
      if (!document.fullscreenElement) {
        await element.requestFullscreen();
      }
    } catch {}
  };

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

  const calculateMCQScore = () => {
    let score = 0;

    questions.forEach((item) => {
      if (item.type?.toLowerCase() === "mcq") {
        const selectedIndex = getSelectedOptionIndex(item, selectedAnswers[item._id]);
        const correctIndex = getCorrectOptionIndex(item);
        const hasSelection = selectedIndex >= 0;

        if (selectedIndex === correctIndex && correctIndex >= 0) {
          score += item.marks || 1;
        } else if (hasSelection) {
          score -= item.negativeMarks ?? 0.25;
        }
      }
    });

    return score;
  };

  async function finishExam() {
    if (submitting) return;
    setSubmitting(true);

    let codingScore = 0;
    let totalCoding = 0;
    const codingDetails = [];

    for (const item of questions) {
      if (item.type !== "coding") continue;
      const code = selectedAnswers[item._id];
      if (!code) continue;

      try {
        const response = await apiFetch("/api/submit-code", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            code,
            language,
            hiddenCases: item.hiddenCases,
          }),
        });

        const data = await response.json().catch(() => ({}));
        codingScore += data.passed || 0;
        totalCoding += data.total || 0;
        codingDetails.push({
          questionId: item._id,
          title: item.title || item.question,
          language,
          passed: data.passed || 0,
          total: data.total || 0,
        });
      } catch {}
    }

    const mcqScore = calculateMCQScore();
    const totalMCQ = questions.filter((item) => item.type === "mcq").length;
    const proctoringSummary = proctoring.buildPayload();

    const result = {
      email: localStorage.getItem("userEmail"),
      examName: exam.examName,
      score: mcqScore + codingScore,
      total: totalMCQ + totalCoding,
      mcqScore,
      codingScore,
      codingDetails,
      codingSubmissions: questions
        .filter((item) => item.type === "coding")
        .map((item) => ({
          questionId: item._id,
          title: item.title || item.question || "Coding Question",
          language,
          code: selectedAnswers[item._id] || "",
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

    await setSecureExamMode(false);

    if (saveWarning) {
      window.alert(`${saveWarning}. Your result is still stored locally on this device.`);
    }

    navigate("/result", { state: result });
  }

  const { isLockedDown } = useExamLockdown({
    enabled: Boolean(exam),
  });
  const proctoring = useProctoringMonitor({
    enabled: Boolean(exam),
  });

  useEffect(() => {
    if (!exam) return undefined;

    setSecureExamMode(true);

    return () => {
      setSecureExamMode(false);
    };
  }, [exam]);

  useEffect(() => {
    const handleFirstClick = () => {
      enterFullscreen();
      document.removeEventListener("click", handleFirstClick);
    };

    document.addEventListener("click", handleFirstClick);
    return () => document.removeEventListener("click", handleFirstClick);
  }, []);

  const getRemainingTime = () => {
    const now = new Date();
    const examEnd = new Date(`${exam.date}T${exam.endTime}`);
    const durationSeconds = (exam.duration || 60) * 60;
    const remainingTillEnd = Math.floor((examEnd - now) / 1000);
    return Math.max(0, Math.min(durationSeconds, remainingTillEnd));
  };

  useEffect(() => {
    if (!exam) return;

    apiJson(`/api/questions/exam/${encodeURIComponent(exam.examName)}`)
      .then((data) => {
        setQuestions(data);
        const remainingTime = getRemainingTime();
        if (remainingTime <= 0) {
          window.alert("Exam time is over");
          navigate("/dashboard");
        } else {
          setTimeLeft(remainingTime);
        }
      })
      .catch((error) => {
        const message = error.message || "Failed to load questions";

        if (message.toLowerCase().includes("already submitted")) {
          window.alert(message);
          navigate("/dashboard");
          return;
        }

        window.alert(message);
      });
  }, [exam, navigate]);

  useEffect(() => {
    if (!questions.length) return;
    if (timeLeft <= 0) {
      finishExam();
      return;
    }

    const timer = setTimeout(() => {
      setTimeLeft((previous) => previous - 1);
    }, 1000);

    return () => clearTimeout(timer);
  }, [timeLeft, questions]);

  const handleAnswer = (value) => {
    if (!question) return;

    setSelectedAnswers((previous) => ({
      ...previous,
      [question._id]: value,
    }));
  };

  const runCode = async () => {
    if (!question) return;
    const code = selectedAnswers[question._id];
    if (!code) return window.alert("Write code first");

    try {
      setLoadingRun(true);
      setVerdicts((previous) => ({
        ...previous,
        [question._id]: { label: "Running", tone: "info" },
      }));

      const response = await apiFetch("/api/run", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          code,
          language,
          input: (customInputs[question._id] ?? question.sampleCases?.[0]?.input) || "",
        }),
      });

      const data = await response.json().catch(() => ({}));

      setOutputs((previous) => ({
        ...previous,
        [question._id]: data.output || "No Output",
      }));
      setVerdicts((previous) => ({
        ...previous,
        [question._id]: {
          label: data.status === "success" ? "Run Completed" : "Runtime Error",
          tone: data.status === "success" ? "success" : "error",
        },
      }));
    } catch {
      setOutputs((previous) => ({
        ...previous,
        [question._id]: "Execution Failed",
      }));
      setVerdicts((previous) => ({
        ...previous,
        [question._id]: { label: "Runtime Error", tone: "error" },
      }));
    } finally {
      setLoadingRun(false);
    }
  };

  const formatTime = (seconds) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds < 10 ? "0" : ""}${remainingSeconds}`;
  };

  if (loadingExam) return <h2>Loading exam...</h2>;
  if (!exam) return <h2>No Exam Selected</h2>;

  if (!questions.length) return <h2>Loading...</h2>;

  if (question.type === "coding") {
    const codingQuestions = questions.filter((item) => item.type === "coding");
    const codingIndex = codingQuestions.findIndex((item) => item._id === question._id);

    return (
      <>
        <div style={{ position: "fixed", top: 12, left: 12, zIndex: 9999, width: "min(360px, calc(100vw - 24px))" }}>
          <LockdownStatus locked={isLockedDown} />
        </div>

        <div style={{ position: "fixed", top: 12, right: 12, zIndex: 9999 }}>
          <ProctorMonitor {...proctoring} hideCameraPreview />
        </div>

        <CodingWorkspace
          contestTitle={exam.examName}
          question={question}
          questions={codingQuestions}
          currentIndex={codingIndex}
          onQuestionSelect={(nextCodingIndex) => {
            const selectedCodingQuestion = codingQuestions[nextCodingIndex];
            const originalIndex = questions.findIndex((item) => item._id === selectedCodingQuestion._id);
            setCurrentQuestion(originalIndex);
          }}
          language={language}
          onLanguageChange={setLanguage}
          code={selectedAnswers[question._id] || ""}
          onCodeChange={handleAnswer}
          onRun={runCode}
          onSubmit={finishExam}
          output={outputs[question._id] || ""}
          loading={loadingRun}
          submitting={submitting}
          lockedDown={isLockedDown}
          timerText={`Time Left ${formatTime(timeLeft)}`}
          sampleInput={(customInputs[question._id] ?? question.sampleCases?.[0]?.input) || ""}
          setSampleInput={(value) => {
            setCustomInputs((previous) => ({
              ...previous,
              [question._id]: value,
            }));
          }}
          verdict={verdicts[question._id]}
        />
      </>
    );
  }

  return (
    <div className="container exam-classic-shell">
      <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr) minmax(300px, 340px)", gap: 20, alignItems: "start" }}>
        <div>
          <LockdownStatus locked={isLockedDown} />

          <h2>{exam.examName}</h2>
          <h3>Time Left: {formatTime(timeLeft)}</h3>

          <div>
            {questions.map((item, index) => (
              <button key={index} onClick={() => setCurrentQuestion(index)}>
                {index + 1}
              </button>
            ))}
          </div>

          <div>
            <h3>{question.question}</h3>
            {(question.options || []).map((option, index) => {
              const isSelected = getSelectedOptionIndex(question, selectedAnswers[question._id]) === index;

              return (
                <label
                  key={index}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 12,
                    marginTop: "10px",
                    padding: "12px 14px",
                    borderRadius: 12,
                    border: `1px solid ${isSelected ? "#1cc88a" : "#cbd5e1"}`,
                    backgroundColor: isSelected ? "#dcfce7" : "#f8fafc",
                    cursor: "pointer",
                  }}
                >
                  <input
                    type="radio"
                    name={`mcq-${question._id}`}
                    checked={isSelected}
                    onChange={() => handleAnswer(index)}
                  />
                  <span>{option}</span>
                </label>
              );
            })}
          </div>

          <br />

          <button disabled={currentQuestion === 0} onClick={() => setCurrentQuestion(currentQuestion - 1)}>
            Prev
          </button>
          <button disabled={currentQuestion === questions.length - 1} onClick={() => setCurrentQuestion(currentQuestion + 1)}>
            Next
          </button>

          <br />
          <br />

          <button onClick={finishExam} disabled={submitting}>
            {submitting ? "Submitting..." : "Submit"}
          </button>
        </div>

        <div>
          <ProctorMonitor {...proctoring} />
        </div>
      </div>
    </div>
  );
}

export default Exam;
