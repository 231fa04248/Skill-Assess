import React from "react";
import "./CodingWorkspace.css";

function CodingWorkspace({
  contestTitle,
  question,
  questions = [],
  currentIndex = 0,
  onQuestionSelect,
  language,
  onLanguageChange,
  code,
  onCodeChange,
  onRun,
  onSubmit,
  output,
  loading,
  submitting,
  lockedDown = false,
  timerText,
  sampleInput,
  setSampleInput,
  verdict,
  sidebarTopContent,
}) {
  const sampleCases = question?.sampleCases || [];
  const totalQuestions = questions.length || 1;

  return (
    <div className="cc-shell">
      <div className="cc-topbar">
        <div>
          <p className="cc-kicker">Contest Workspace</p>
          <h2>{contestTitle || question?.title || question?.question || "Coding Challenge"}</h2>
        </div>

        <div className="cc-topbar-meta">
          {timerText && <span className="cc-chip">{timerText}</span>}
          <span className={`cc-chip ${lockedDown ? "lock" : ""}`}>
            {lockedDown ? "SEB Lockdown Active" : "Standard Mode"}
          </span>
        </div>
      </div>

      <div className="cc-body">
        <aside className="cc-problem-panel">
          {sidebarTopContent ? <div className="cc-sidebar-stack">{sidebarTopContent}</div> : null}

          <div className="cc-panel-card">
            <div className="cc-problem-head">
              <span className="cc-problem-badge">
                Problem {currentIndex + 1} / {totalQuestions}
              </span>
              <span className="cc-difficulty">{question?.difficulty || "medium"}</span>
            </div>

            <h3>{question?.title || question?.question}</h3>
            {question?.description && <p className="cc-description">{question.description}</p>}

            {question?.inputFormat && (
              <section className="cc-statement-block">
                <h4>Input Format</h4>
                <pre>{question.inputFormat}</pre>
              </section>
            )}

            {question?.outputFormat && (
              <section className="cc-statement-block">
                <h4>Output Format</h4>
                <pre>{question.outputFormat}</pre>
              </section>
            )}

            {question?.constraints && (
              <section className="cc-statement-block">
                <h4>Constraints</h4>
                <pre>{question.constraints}</pre>
              </section>
            )}

            {sampleCases.length > 0 && (
              <section className="cc-statement-block">
                <h4>Sample Testcases</h4>
                <div className="cc-samples">
                  {sampleCases.map((testCase, index) => (
                    <div className="cc-sample-card" key={index}>
                      <strong>Sample {index + 1}</strong>
                      <label>Input</label>
                      <pre>{testCase.input || " "}</pre>
                      <label>Output</label>
                      <pre>{testCase.output || " "}</pre>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>

          {questions.length > 1 && (
            <div className="cc-panel-card">
              <h4>Problem Navigator</h4>
              <div className="cc-question-grid">
                {questions.map((item, index) => (
                  <button
                    key={item._id || index}
                    className={index === currentIndex ? "active" : ""}
                    onClick={() => onQuestionSelect?.(index)}
                  >
                    {index + 1}
                  </button>
                ))}
              </div>
            </div>
          )}
        </aside>

        <section className="cc-editor-panel">
          <div className="cc-editor-toolbar">
            <div className="cc-toolbar-left">
              <span className="cc-editor-label">Solution</span>
              <select value={language} onChange={(event) => onLanguageChange(event.target.value)}>
                <option value="python">Python</option>
                <option value="cpp">C++</option>
                <option value="java">Java</option>
                <option value="javascript">JavaScript</option>
              </select>
            </div>

            <div className="cc-toolbar-actions">
              <button className="ghost" onClick={onRun} disabled={loading}>
                {loading ? "Running..." : "Run Code"}
              </button>
              <button className="primary" onClick={onSubmit} disabled={submitting}>
                {submitting ? "Submitting..." : "Submit"}
              </button>
            </div>
          </div>

          <textarea
            className="cc-editor"
            spellCheck="false"
            value={code}
            onChange={(event) => onCodeChange(event.target.value)}
            placeholder="Write your solution here..."
          />

          <div className="cc-bottom-panels">
            <div className="cc-console-card">
              <div className="cc-console-head">
                <h4>Custom Input</h4>
                <span>Run your own sample before submission</span>
              </div>
              <textarea
                className="cc-console-input"
                value={sampleInput}
                onChange={(event) => setSampleInput(event.target.value)}
                placeholder="Enter custom input..."
              />
            </div>

            <div className="cc-console-card">
              <div className="cc-console-head">
                <h4>Execution Result</h4>
                {verdict?.label && <span className={`cc-verdict ${verdict.tone || "neutral"}`}>{verdict.label}</span>}
              </div>
              <pre className="cc-output">{output || "Run the code to inspect output and verdicts."}</pre>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

export default CodingWorkspace;
