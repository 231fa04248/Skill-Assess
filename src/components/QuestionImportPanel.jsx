import React, { useState } from "react";

import { apiFetch } from "../utils/api";

function QuestionImportPanel({ examName, targetType, onImported }) {
  const [selectedFile, setSelectedFile] = useState(null);
  const [importing, setImporting] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const handleImport = async () => {
    if (!examName) {
      setError("Select or create an exam first.");
      return;
    }

    if (!selectedFile) {
      setError("Choose a document file first.");
      return;
    }

    try {
      setImporting(true);
      setError("");
      setMessage("");

      const formData = new FormData();
      formData.append("document", selectedFile);
      formData.append("examName", examName);
      formData.append("targetType", targetType);

      const response = await apiFetch("/api/questions/import", {
        method: "POST",
        body: formData,
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.message || "Import failed");
      }

      setMessage(
        `Imported ${data.importedCount} ${targetType.toUpperCase()} questions using ${data.provider}${
          data.model && data.model !== "n/a" ? ` / ${data.model}` : ""
        }.`
      );
      setSelectedFile(null);

      if (typeof onImported === "function") {
        onImported(data.questions || []);
      }
    } catch (requestError) {
      setError(requestError.message || "Failed to import document");
    } finally {
      setImporting(false);
    }
  };

  return (
    <div
      style={{
        marginBottom: 24,
        padding: 16,
        borderRadius: 16,
        border: "1px solid #dbe4f0",
        background: "#f8fbff",
      }}
    >
      <h3 style={{ marginTop: 0 }}>Bulk Import Questions</h3>
      <p style={{ marginTop: 8, color: "#516276" }}>
        Upload a document and the system will convert it into {targetType.toUpperCase()} questions
        for this exam. Supported files: TXT, MD, CSV, JSON, PDF, and DOCX.
      </p>

      <input
        key={selectedFile ? selectedFile.name : "empty-file-input"}
        type="file"
        accept=".txt,.md,.csv,.json,.pdf,.docx"
        onChange={(event) => setSelectedFile(event.target.files?.[0] || null)}
      />

      <div style={{ marginTop: 12, display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
        <button onClick={handleImport} disabled={importing}>
          {importing ? "Importing..." : `Import ${targetType.toUpperCase()} Document`}
        </button>
        <span style={{ color: "#64748b", fontSize: 14 }}>
          {selectedFile ? selectedFile.name : "No file selected"}
        </span>
      </div>

      <p style={{ marginTop: 12, color: "#64748b", fontSize: 14 }}>
        Review imported questions after upload. You can still delete incorrect items before students
        see the exam.
      </p>

      {message ? (
        <div
          style={{
            marginTop: 12,
            padding: 12,
            borderRadius: 12,
            background: "#e9f8ef",
            border: "1px solid #b7e4c7",
            color: "#12653a",
          }}
        >
          {message}
        </div>
      ) : null}

      {error ? (
        <div
          style={{
            marginTop: 12,
            padding: 12,
            borderRadius: 12,
            background: "#fff1ef",
            border: "1px solid #f1beb8",
            color: "#c0392b",
          }}
        >
          {error}
        </div>
      ) : null}
    </div>
  );
}

export default QuestionImportPanel;
