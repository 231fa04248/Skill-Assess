import React, { useState } from "react";

function AddBothQuestions() {
  const [examName, setExamName] = useState("");

  const [mcqs, setMcqs] = useState([]);
  const [codings, setCodings] = useState([]);

  // ================= ADD MCQ =================
  const addMCQ = () => {
    setMcqs([
      ...mcqs,
      {
        question: "",
        options: ["", "", "", ""],
        answer: "",
      },
    ]);
  };

  const handleMCQChange = (index, field, value) => {
    const updated = [...mcqs];
    updated[index][field] = value;
    setMcqs(updated);
  };

  const handleOptionChange = (qIndex, optIndex, value) => {
    const updated = [...mcqs];
    updated[qIndex].options[optIndex] = value;
    setMcqs(updated);
  };

  // ================= ADD CODING =================
  const addCoding = () => {
    setCodings([
      ...codings,
      {
        title: "",
        description: "",
        inputFormat: "",
        outputFormat: "",
        sampleCases: [{ input: "", output: "" }],
        hiddenCases: [{ input: "", output: "" }],
      },
    ]);
  };

  const handleCodingChange = (index, field, value) => {
    const updated = [...codings];
    updated[index][field] = value;
    setCodings(updated);
  };

  const handleTestCaseChange = (qIndex, type, tIndex, field, value) => {
    const updated = [...codings];
    updated[qIndex][type][tIndex][field] = value;
    setCodings(updated);
  };

  // ================= SUBMIT =================
  const handleSubmit = async () => {
    if (!examName) return alert("Enter exam name");

    try {
      const res = await fetch(
        "http://localhost:5000/api/questions/add-both",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            examName,
            mcqs,
            codings,
          }),
        }
      );

      const data = await res.json();

      alert("✅ Questions Added Successfully");
      console.log(data);

      setExamName("");
      setMcqs([]);
      setCodings([]);
    } catch {
      alert("❌ Failed to add questions");
    }
  };

  return (
    <div style={{ padding: "20px" }}>
      <h2>Add Both MCQ + Coding Questions</h2>

      {/* EXAM NAME */}
      <input
        type="text"
        placeholder="Enter Exam Name"
        value={examName}
        onChange={(e) => setExamName(e.target.value)}
      />

      <hr />

      {/* ================= MCQ SECTION ================= */}
      <h3>MCQ Questions</h3>
      <button onClick={addMCQ}>➕ Add MCQ</button>

      {mcqs.map((q, i) => (
        <div key={i} style={{ marginTop: "20px", border: "1px solid #ccc", padding: "10px" }}>
          <input
            placeholder="Question"
            value={q.question}
            onChange={(e) => handleMCQChange(i, "question", e.target.value)}
          />

          <div>
            {q.options.map((opt, j) => (
              <input
                key={j}
                placeholder={`Option ${j + 1}`}
                value={opt}
                onChange={(e) =>
                  handleOptionChange(i, j, e.target.value)
                }
              />
            ))}
          </div>

          <input
            placeholder="Correct Answer"
            value={q.answer}
            onChange={(e) => handleMCQChange(i, "answer", e.target.value)}
          />
        </div>
      ))}

      <hr />

      {/* ================= CODING SECTION ================= */}
      <h3>Coding Questions</h3>
      <button onClick={addCoding}>➕ Add Coding</button>

      {codings.map((q, i) => (
        <div key={i} style={{ marginTop: "20px", border: "1px solid #ccc", padding: "10px" }}>
          <input
            placeholder="Title"
            value={q.title}
            onChange={(e) => handleCodingChange(i, "title", e.target.value)}
          />

          <textarea
            placeholder="Description"
            value={q.description}
            onChange={(e) => handleCodingChange(i, "description", e.target.value)}
          />

          <input
            placeholder="Input Format"
            value={q.inputFormat}
            onChange={(e) => handleCodingChange(i, "inputFormat", e.target.value)}
          />

          <input
            placeholder="Output Format"
            value={q.outputFormat}
            onChange={(e) => handleCodingChange(i, "outputFormat", e.target.value)}
          />

          {/* SAMPLE CASES */}
          <h4>Sample Cases</h4>
          {q.sampleCases.map((tc, j) => (
            <div key={j}>
              <input
                placeholder="Input"
                value={tc.input}
                onChange={(e) =>
                  handleTestCaseChange(i, "sampleCases", j, "input", e.target.value)
                }
              />
              <input
                placeholder="Output"
                value={tc.output}
                onChange={(e) =>
                  handleTestCaseChange(i, "sampleCases", j, "output", e.target.value)
                }
              />
            </div>
          ))}

          {/* HIDDEN CASES */}
          <h4>Hidden Cases</h4>
          {q.hiddenCases.map((tc, j) => (
            <div key={j}>
              <input
                placeholder="Input"
                value={tc.input}
                onChange={(e) =>
                  handleTestCaseChange(i, "hiddenCases", j, "input", e.target.value)
                }
              />
              <input
                placeholder="Output"
                value={tc.output}
                onChange={(e) =>
                  handleTestCaseChange(i, "hiddenCases", j, "output", e.target.value)
                }
              />
            </div>
          ))}
        </div>
      ))}

      <br />

      {/* SUBMIT */}
      <button onClick={handleSubmit}>🚀 Submit All Questions</button>
    </div>
  );
}

export default AddBothQuestions;