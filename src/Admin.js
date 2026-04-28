import React, { useEffect, useState } from "react";
import "./App.css";
import { apiFetch, apiJson } from "./utils/api";

function Admin() {
  const examName = localStorage.getItem("currentExam")?.trim();
  const [question, setQuestion] = useState("");
  const [options, setOptions] = useState(["", "", "", ""]);
  const [correctIndex, setCorrectIndex] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [editId, setEditId] = useState(null);

  const headers = {
    "Content-Type": "application/json",
  };

  const fetchQuestions = () => {
    if (!examName) return;

    apiJson(`/api/questions/exam/${encodeURIComponent(examName)}`)
      .then((data) => {
        setQuestions(data.filter((item) => item.type === "mcq"));
      })
      .catch(() => alert("Failed to load questions"));
  };

  useEffect(() => {
    fetchQuestions();
  }, [examName]);

  const handleOptionChange = (index, value) => {
    const newOptions = [...options];
    newOptions[index] = value;
    setOptions(newOptions);
  };

  const resetForm = () => {
    setQuestion("");
    setOptions(["", "", "", ""]);
    setCorrectIndex(null);
    setEditId(null);
  };

  const handleAddQuestion = () => {
    if (!examName) return alert("No exam selected");
    if (!question.trim() || options.some((option) => !option.trim())) return alert("Fill all fields");
    if (correctIndex === null) return alert("Select correct option");

    apiFetch("/api/questions", {
      method: "POST",
      headers,
      body: JSON.stringify({
        type: "mcq",
        examName,
        question: question.trim(),
        options,
        answer: options[correctIndex],
      }),
    })
      .then(() => {
        resetForm();
        fetchQuestions();
        alert("Question added");
      })
      .catch(() => alert("Add failed"));
  };

  const handleDelete = (id) => {
    apiFetch(`/api/questions/${id}`, {
      method: "DELETE",
      headers,
    })
      .then(fetchQuestions)
      .catch(() => alert("Delete failed"));
  };

  const handleEdit = (currentQuestion) => {
    setQuestion(currentQuestion.question);
    setOptions(currentQuestion.options);
    setCorrectIndex(currentQuestion.options.findIndex((option) => option === currentQuestion.answer));
    setEditId(currentQuestion._id);
  };

  const handleUpdate = () => {
    apiFetch(`/api/questions/${editId}`, {
      method: "PUT",
      headers,
      body: JSON.stringify({
        type: "mcq",
        examName,
        question,
        options,
        answer: options[correctIndex],
      }),
    })
      .then(() => {
        resetForm();
        fetchQuestions();
        alert("Updated");
      })
      .catch(() => alert("Update failed"));
  };

  return (
    <div className="grid">
      <div className="container">
        <h2>Admin Panel</h2>
        <h3 style={{ color: examName ? "green" : "red" }}>Exam: {examName || "Not Selected"}</h3>

        <input placeholder="Enter Question" value={question} onChange={(event) => setQuestion(event.target.value)} />

        {options.map((option, index) => (
          <div key={index}>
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

        <div style={{ display: "flex", gap: 10 }}>
          {editId ? (
            <button className="btn" onClick={handleUpdate}>Update Question</button>
          ) : (
            <button className="btn" onClick={handleAddQuestion}>Add Question</button>
          )}

          <button className="btn ghost" onClick={resetForm}>Clear</button>
        </div>
      </div>

      <div className="container">
        <h3>Existing MCQs</h3>
        {questions.length === 0 && <p>No questions added</p>}

        <ul className="admin-list">
          {questions.map((questionItem, index) => (
            <li key={questionItem._id} className="admin-item">
              <div style={{ flex: 1 }}>
                <strong>Q{index + 1}:</strong> {questionItem.question}

                <div style={{ fontSize: 12, color: "#6b7280" }}>
                  {questionItem.options.map((option, optionIndex) => (
                    <div key={optionIndex}>
                      {optionIndex + 1}. {option}
                      {option === questionItem.answer && " ✓"}
                    </div>
                  ))}
                </div>
              </div>

              <div style={{ display: "flex", gap: 5 }}>
                <button className="btn ghost" onClick={() => handleEdit(questionItem)}>Edit</button>
                <button className="btn ghost" onClick={() => handleDelete(questionItem._id)}>Delete</button>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export default Admin;
