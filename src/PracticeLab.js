import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import "./PracticeLab.css";
import { apiJson } from "./utils/api";
import { clearSession, getStoredUser } from "./utils/auth";
import { getPracticeAttempts, savePracticeAttempt } from "./utils/practiceHistory";

const TOPIC_SUGGESTIONS = [
  "Photosynthesis",
  "Binary search",
  "Indian Constitution fundamentals",
  "Java inheritance",
];

const DIFFICULTY_LABELS = {
  beginner: "Beginner friendly",
  intermediate: "Intermediate stretch",
  advanced: "Advanced revision",
};

const buildScoreLabel = (score, total) => `${score}/${total}`;

function PracticeLab() {
  const navigate = useNavigate();
  const learner = getStoredUser();
  const [topic, setTopic] = useState("");
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [practiceAttempts, setPracticeAttempts] = useState(() => getPracticeAttempts());

  const lastAttempt = practiceAttempts[0] || null;
  const submittedCount = useMemo(
    () => sessions.filter((session) => session.submitted).length,
    [sessions]
  );

  const handleLogout = () => {
    clearSession();
    navigate("/");
  };

  const handleGenerate = async (nextTopic) => {
    const trimmedTopic = String(nextTopic || topic).trim();

    if (trimmedTopic.length < 3) {
      setError("Type a clear topic before starting AI practice.");
      return;
    }

    try {
      setLoading(true);
      setError("");

      const practiceSession = await apiJson("/api/practice/generate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          topic: trimmedTopic,
        }),
      });

      setSessions((previousSessions) => [
        ...previousSessions,
        {
          ...practiceSession,
          requestTopic: trimmedTopic,
          answers: {},
          submitted: false,
          score: null,
          submittedAt: "",
        },
      ]);
      setTopic("");
    } catch (requestError) {
      if (requestError.message?.toLowerCase().includes("token")) {
        clearSession();
        navigate("/");
        return;
      }

      setError(requestError.message || "Unable to generate AI practice right now.");
    } finally {
      setLoading(false);
    }
  };

  const handleTopicSubmit = async (event) => {
    event.preventDefault();
    await handleGenerate(topic);
  };

  const handleAnswerChange = (sessionId, questionId, answerIndex) => {
    setSessions((previousSessions) =>
      previousSessions.map((session) =>
        session.sessionId !== sessionId || session.submitted
          ? session
          : {
              ...session,
              answers: {
                ...session.answers,
                [questionId]: answerIndex,
              },
            }
      )
    );
  };

  const handlePracticeSubmit = (sessionId) => {
    const activeSession = sessions.find((session) => session.sessionId === sessionId);

    if (!activeSession || activeSession.submitted) {
      return;
    }

    const answeredCount = activeSession.practiceQuestions.filter((question) =>
      Number.isInteger(activeSession.answers[question.id])
    ).length;

    if (answeredCount !== activeSession.practiceQuestions.length) {
      setError("Answer every practice question before submitting.");
      return;
    }

    setError("");

    const score = activeSession.practiceQuestions.reduce((total, question) => {
      return total + (activeSession.answers[question.id] === question.answerIndex ? 1 : 0);
    }, 0);
    const submittedAt = new Date().toISOString();

    setSessions((previousSessions) =>
      previousSessions.map((session) =>
        session.sessionId !== sessionId
          ? session
          : {
              ...session,
              submitted: true,
              score,
              submittedAt,
            }
      )
    );

    const updatedAttempts = savePracticeAttempt({
      id: sessionId,
      topic: activeSession.topicTitle,
      prompt: activeSession.requestTopic,
      score,
      total: activeSession.practiceQuestions.length,
      scoreLabel: buildScoreLabel(score, activeSession.practiceQuestions.length),
      submittedAt,
    });

    setPracticeAttempts(updatedAttempts);
  };

  return (
    <div className="practice-lab">
      <div className="practice-lab-shell">
        <div className="practice-topbar">
          <div>
            <p className="practice-eyebrow">AI Revision Coach</p>
            <h1>Practice Lab</h1>
            <p className="practice-subtitle">
              Ask for any topic and get instant study notes plus a mini practice exam from your local AI.
            </p>
          </div>

          <div className="practice-topbar-actions">
            <button className="practice-secondary-btn" onClick={() => navigate("/dashboard")}>
              Back to Dashboard
            </button>
            <button className="logout-btn" onClick={handleLogout}>
              Logout
            </button>
          </div>
        </div>

        <div className="practice-hero">
          <div className="practice-hero-copy">
            <h2>{learner?.name || learner?.email || "Student"}, start a guided revision round.</h2>
            <p>
              This space is for practice only. It uses your local Ollama setup, so it does not need
              an API key and it does not affect official exams, scores, or result records.
            </p>
          </div>

          <div className="practice-hero-stats">
            <div className="practice-mini-stat">
              <span>Saved Practice Sets</span>
              <strong>{practiceAttempts.length}</strong>
            </div>
            <div className="practice-mini-stat">
              <span>Submitted Here</span>
              <strong>{submittedCount}</strong>
            </div>
            <div className="practice-mini-stat">
              <span>Latest Score</span>
              <strong>{lastAttempt ? lastAttempt.scoreLabel : "Not yet"}</strong>
            </div>
          </div>
        </div>

        <div className="practice-composer-card">
          <div className="practice-composer-head">
            <div>
              <h3>Ask The AI Tutor</h3>
              <p>Type a topic, chapter, or concept. The AI will explain it and create practice questions.</p>
            </div>
            <span className="practice-chip practice-chip-warm">Practice only</span>
          </div>

          <form className="practice-composer-form" onSubmit={handleTopicSubmit}>
            <textarea
              value={topic}
              onChange={(event) => setTopic(event.target.value)}
              placeholder="Example: Explain recursion in C with simple examples and a small practice quiz"
              rows={4}
              disabled={loading}
            />

            <div className="practice-composer-footer">
              <div className="practice-suggestions">
                {TOPIC_SUGGESTIONS.map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    className="practice-suggestion-btn"
                    disabled={loading}
                    onClick={() => handleGenerate(suggestion)}
                  >
                    {suggestion}
                  </button>
                ))}
              </div>

              <button type="submit" className="practice-primary-btn" disabled={loading}>
                {loading ? "Generating Practice..." : "Generate Practice"}
              </button>
            </div>
          </form>

          {error ? <p className="practice-error">{error}</p> : null}
        </div>

        {sessions.length === 0 ? (
          <div className="practice-empty-state">
            <h3>Your practice conversation will appear here</h3>
            <p>
              Start with a topic above and the AI will build notes, key takeaways, and a quiz you
              can submit like a mini exam.
            </p>
          </div>
        ) : (
          <div className="practice-thread-list">
            {sessions.map((session, sessionIndex) => {
              const answeredCount = session.practiceQuestions.filter((question) =>
                Number.isInteger(session.answers[question.id])
              ).length;

              return (
                <div key={session.sessionId} className="practice-thread">
                  <div className="practice-user-bubble">
                    <span>Topic request {sessionIndex + 1}</span>
                    <p>{session.requestTopic}</p>
                  </div>

                  <div className="practice-ai-card">
                    <div className="practice-ai-card-head">
                      <div>
                        <p className="practice-assistant-label">AI Practice Coach</p>
                        <h3>{session.topicTitle}</h3>
                      </div>

                      <div className="practice-ai-badges">
                        <span className="practice-chip">
                          {DIFFICULTY_LABELS[session.difficulty] || "Guided practice"}
                        </span>
                        <span className="practice-chip">{session.estimatedMinutes} min focus</span>
                      </div>
                    </div>

                    <p className="practice-overview">{session.overview}</p>

                    <div className="practice-guide-grid">
                      {session.studyGuide.map((section) => (
                        <article key={`${session.sessionId}-${section.heading}`} className="practice-guide-card">
                          <h4>{section.heading}</h4>
                          <p>{section.content}</p>
                        </article>
                      ))}
                    </div>

                    <div className="practice-takeaways">
                      <div className="practice-section-head">
                        <h4>Key Takeaways</h4>
                        <p>Use these points for quick revision before attempting the quiz.</p>
                      </div>

                      <div className="practice-takeaway-list">
                        {session.keyTakeaways.map((takeaway) => (
                          <div key={`${session.sessionId}-${takeaway}`} className="practice-takeaway-item">
                            {takeaway}
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="practice-quiz">
                      <div className="practice-section-head">
                        <div>
                          <h4>Mini Practice Exam</h4>
                          <p>Submission is only for practice. It does not count as an official test.</p>
                        </div>

                        <div className="practice-quiz-progress">
                          {session.submitted
                            ? `Score ${buildScoreLabel(
                                session.score,
                                session.practiceQuestions.length
                              )}`
                            : `${answeredCount}/${session.practiceQuestions.length} answered`}
                        </div>
                      </div>

                      <div className="practice-question-list">
                        {session.practiceQuestions.map((question, questionIndex) => (
                          <div key={question.id} className="practice-question-card">
                            <p className="practice-question-title">
                              {questionIndex + 1}. {question.question}
                            </p>

                            <div className="practice-options">
                              {question.options.map((option, optionIndex) => {
                                const inputId = `${session.sessionId}-${question.id}-${optionIndex}`;
                                const isSelected = session.answers[question.id] === optionIndex;
                                const isCorrect = question.answerIndex === optionIndex;
                                const isWrongChoice =
                                  session.submitted && isSelected && question.answerIndex !== optionIndex;

                                return (
                                  <label
                                    key={inputId}
                                    htmlFor={inputId}
                                    className={[
                                      "practice-option",
                                      isSelected ? "practice-option-selected" : "",
                                      session.submitted && isCorrect ? "practice-option-correct" : "",
                                      isWrongChoice ? "practice-option-wrong" : "",
                                    ]
                                      .filter(Boolean)
                                      .join(" ")}
                                  >
                                    <input
                                      id={inputId}
                                      type="radio"
                                      name={`${session.sessionId}-${question.id}`}
                                      checked={isSelected}
                                      disabled={session.submitted}
                                      onChange={() =>
                                        handleAnswerChange(
                                          session.sessionId,
                                          question.id,
                                          optionIndex
                                        )
                                      }
                                    />
                                    <span>{option}</span>
                                  </label>
                                );
                              })}
                            </div>

                            {session.submitted ? (
                              <p className="practice-explanation">
                                <strong>Explanation:</strong> {question.explanation}
                              </p>
                            ) : null}
                          </div>
                        ))}
                      </div>

                      <div className="practice-submit-row">
                        <div>
                          <strong>Submit when ready</strong>
                          <p>Once submitted, we will mark the answers here without creating an exam result.</p>
                        </div>

                        <button
                          type="button"
                          className="practice-primary-btn"
                          disabled={session.submitted}
                          onClick={() => handlePracticeSubmit(session.sessionId)}
                        >
                          {session.submitted ? "Practice Submitted" : "Submit Practice"}
                        </button>
                      </div>
                    </div>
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

export default PracticeLab;
