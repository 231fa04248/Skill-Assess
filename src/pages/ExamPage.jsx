import React, { useState, useEffect } from "react";
import ProctorMonitor from "../components/ProctorMonitor";

function ExamPage() {
  const [answer, setAnswer] = useState("");

  useEffect(() => {
    const interval = setInterval(() => {
      localStorage.setItem("autosave", answer);
    }, 5000);

    return () => clearInterval(interval);
  }, [answer]);

  return (
    <div>
      <h2>Exam Page</h2>
      <ProctorMonitor />
      <p>What is React?</p>
      <input onChange={(e) => setAnswer(e.target.value)} />
    </div>
  );
}

export default ExamPage;
