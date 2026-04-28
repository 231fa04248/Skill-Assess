import React, { useEffect, useState } from "react";
import { apiFetch, apiJson } from "./utils/api";
import QuestionImportPanel from "./components/QuestionImportPanel";

function AddCodingQuestion() {
  const examName = localStorage.getItem("currentExam")?.trim();
  const [type, setType] = useState("coding");
  const [questions, setQuestions] = useState([]);
  const [question, setQuestion] = useState("");
  const [options, setOptions] = useState(["", "", "", ""]);
  const [answer, setAnswer] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [inputFormat, setInputFormat] = useState("");
  const [outputFormat, setOutputFormat] = useState("");
  const [sampleCases, setSampleCases] = useState([{ input: "", output: "" }]);
  const [hiddenCases, setHiddenCases] = useState([{ input: "", output: "" }]);

  const fetchQuestions = () => {
    if (!examName) return;

    apiJson(`/api/questions/exam/${encodeURIComponent(examName)}`)
      .then((data) => {
        setQuestions(data || []);
      })
      .catch(() => alert("Failed to load coding questions"));
  };

  useEffect(() => {
    fetchQuestions();
  }, []);

  const handleOptionChange = (index, value) => {
    const updated = [...options];
    updated[index] = value;
    setOptions(updated);
  };

  const handleSampleChange = (index, field, value) => {
    const updated = [...sampleCases];
    updated[index][field] = value;
    setSampleCases(updated);
  };

  const handleHiddenChange = (index, field, value) => {
    const updated = [...hiddenCases];
    updated[index][field] = value;
    setHiddenCases(updated);
  };

  const handleSubmit = () => {
    if (!examName) return alert("No exam selected");

    let data = { type, examName };

    if (type === "mcq") {
      if (!question.trim() || options.some((option) => !option.trim()) || !answer) {
        return alert("Fill all MCQ fields");
      }

      data = {
        ...data,
        question,
        options,
        answer: options[parseInt(answer, 10) - 1],
      };
    } else {
      if (!title.trim() || !description.trim()) {
        return alert("Fill coding title and description");
      }

      data = {
        ...data,
        title,
        description,
        inputFormat,
        outputFormat,
        sampleCases,
        hiddenCases,
      };
    }

    apiFetch("/api/questions/add", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
    })
      .then((response) => response.json())
      .then(() => {
        setQuestion("");
        setOptions(["", "", "", ""]);
        setAnswer("");
        setTitle("");
        setDescription("");
        setInputFormat("");
        setOutputFormat("");
        setSampleCases([{ input: "", output: "" }]);
        setHiddenCases([{ input: "", output: "" }]);
        fetchQuestions();
        alert("Question added");
      })
      .catch(() => alert("Error adding question"));
  };

  const handleDelete = (id) => {
    apiFetch(`/api/questions/${id}`, {
      method: "DELETE",
    }).then(fetchQuestions);
  };

  const visibleQuestions = questions.filter((item) => item.type === type);

  return (
    <div style={{ padding: 20 }}>
      <h2>Add Question</h2>
      <h3>Exam: {examName || "Not Selected"}</h3>

      <QuestionImportPanel examName={examName} targetType={type} onImported={fetchQuestions} />

      <select value={type} onChange={(event) => setType(event.target.value)}>
        <option value="coding">Coding</option>
        <option value="mcq">MCQ</option>
      </select>

      {type === "mcq" && (
        <>
          <h3>MCQ Question</h3>
          <textarea placeholder="Enter Question" value={question} onChange={(event) => setQuestion(event.target.value)} />
          {options.map((option, index) => (
            <input
              key={index}
              placeholder={`Option ${index + 1}`}
              value={option}
              onChange={(event) => handleOptionChange(index, event.target.value)}
            />
          ))}
          <select value={answer} onChange={(event) => setAnswer(event.target.value)}>
            <option value="">Select Correct Option</option>
            <option value="1">Option 1</option>
            <option value="2">Option 2</option>
            <option value="3">Option 3</option>
            <option value="4">Option 4</option>
          </select>
        </>
      )}

      {type === "coding" && (
        <>
          <h3>Coding Question</h3>
          <input placeholder="Title" value={title} onChange={(event) => setTitle(event.target.value)} />
          <textarea placeholder="Description" value={description} onChange={(event) => setDescription(event.target.value)} />
          <h4>Input Format</h4>
          <textarea value={inputFormat} onChange={(event) => setInputFormat(event.target.value)} />
          <h4>Output Format</h4>
          <textarea value={outputFormat} onChange={(event) => setOutputFormat(event.target.value)} />

          <h4>Sample Cases</h4>
          {sampleCases.map((testCase, index) => (
            <div key={index}>
              <input
                placeholder="Input"
                value={testCase.input}
                onChange={(event) => handleSampleChange(index, "input", event.target.value)}
              />
              <input
                placeholder="Output"
                value={testCase.output}
                onChange={(event) => handleSampleChange(index, "output", event.target.value)}
              />
            </div>
          ))}
          <button onClick={() => setSampleCases([...sampleCases, { input: "", output: "" }])}>Add Sample</button>

          <h4>Hidden Cases</h4>
          {hiddenCases.map((testCase, index) => (
            <div key={index}>
              <input
                placeholder="Input"
                value={testCase.input}
                onChange={(event) => handleHiddenChange(index, "input", event.target.value)}
              />
              <input
                placeholder="Output"
                value={testCase.output}
                onChange={(event) => handleHiddenChange(index, "output", event.target.value)}
              />
            </div>
          ))}
          <button onClick={() => setHiddenCases([...hiddenCases, { input: "", output: "" }])}>Add Hidden</button>
        </>
      )}

      <br />
      <br />
      <button onClick={handleSubmit}>Add Question</button>

      <h3>{type === "coding" ? "Coding Questions" : "MCQ Questions"}</h3>
      {visibleQuestions.map((questionItem) => (
        <div key={questionItem._id} style={{ border: "1px solid gray", margin: 10, padding: 10 }}>
          <p><strong>{questionItem.title || questionItem.question}</strong></p>
          <button onClick={() => handleDelete(questionItem._id)}>Delete</button>
        </div>
      ))}
    </div>
  );
}

export default AddCodingQuestion;
