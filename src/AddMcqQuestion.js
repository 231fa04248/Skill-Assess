import React, { useEffect, useState } from "react";
import { apiFetch, apiJson } from "./utils/api";
import QuestionImportPanel from "./components/QuestionImportPanel";

function AddMcqQuestion() {
  const examName = localStorage.getItem("currentExam")?.trim();
  const [question, setQuestion] = useState("");
  const [options, setOptions] = useState(["", "", "", ""]);
  const [correctIndex, setCorrectIndex] = useState(null);
  const [questions, setQuestions] = useState([]);

  const fetchQuestions = () => {
    if (!examName) return;

    apiJson(`/api/questions/exam/${encodeURIComponent(examName)}`)
      .then((data) => setQuestions(data.filter((item) => item.type === "mcq")))
      .catch(() => alert("Failed to fetch questions"));
  };

  useEffect(() => {
    fetchQuestions();
  }, [examName]);

  const handleOptionChange = (index, value) => {
    const updated = [...options];
    updated[index] = value;
    setOptions(updated);
  };

  const handleSubmit = () => {
    if (!examName) return alert("No exam selected");
    if (!question.trim()) return alert("Enter question");
    if (options.some((option) => !option.trim())) return alert("Fill all options");
    if (correctIndex === null) return alert("Select correct option");

    apiFetch("/api/questions/add", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        type: "mcq",
        examName,
        question: question.trim(),
        options,
        answer: options[correctIndex],
      }),
    })
      .then((response) => response.json())
      .then(() => {
        setQuestion("");
        setOptions(["", "", "", ""]);
        setCorrectIndex(null);
        fetchQuestions();
        alert("MCQ added");
      })
      .catch(() => alert("Error adding question"));
  };

  const handleDelete = (id) => {
    apiFetch(`/api/questions/${id}`, {
      method: "DELETE",
    })
      .then(() => fetchQuestions())
      .catch(() => alert("Delete failed"));
  };

  return (
    <div style={{ padding: 20 }}>
      <h2>Add MCQ Questions</h2>
      <h3 style={{ color: examName ? "green" : "red" }}>Exam: {examName || "Not Selected"}</h3>

      <QuestionImportPanel examName={examName} targetType="mcq" onImported={fetchQuestions} />

      <input
        placeholder="Enter Question"
        value={question}
        onChange={(event) => setQuestion(event.target.value)}
        style={{ width: "100%", marginBottom: "10px" }}
      />

      {options.map((option, index) => (
        <div key={index} style={{ marginBottom: "10px" }}>
          <input
            placeholder={`Option ${index + 1}`}
            value={option}
            onChange={(event) => handleOptionChange(index, event.target.value)}
          />

          <input
            type="radio"
            name="correct"
            checked={correctIndex === index}
            onChange={() => setCorrectIndex(index)}
          />
          <span> Correct</span>
        </div>
      ))}

      <button onClick={handleSubmit}>Add Question</button>

      <h3>MCQ List</h3>
      {questions.length === 0 && <p>No questions added yet</p>}

      {questions.map((questionItem, index) => (
        <div
          key={questionItem._id}
          style={{
            border: "1px solid #ccc",
            padding: "10px",
            marginBottom: "10px",
          }}
        >
          <p><strong>Q{index + 1}:</strong> {questionItem.question}</p>

          <div style={{ fontSize: "14px" }}>
            {questionItem.options.map((option, optionIndex) => (
              <div key={optionIndex}>
                {optionIndex + 1}. {option}
                {option === questionItem.answer && <span style={{ color: "green" }}> ✓</span>}
              </div>
            ))}
          </div>

          <button onClick={() => handleDelete(questionItem._id)}>Delete</button>
        </div>
      ))}
    </div>
  );
}

export default AddMcqQuestion;
