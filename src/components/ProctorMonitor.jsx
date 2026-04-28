import React from "react";

const riskColors = {
  low: "#15803d",
  medium: "#b45309",
  high: "#b91c1c",
  critical: "#7f1d1d",
};

const warningStyles = {
  warning: {
    background: "#fff7ed",
    border: "1px solid #fdba74",
    color: "#9a3412",
  },
  critical: {
    background: "#fef2f2",
    border: "1px solid #fca5a5",
    color: "#991b1b",
  },
};

const prettyLabel = (value) =>
  String(value || "unknown")
    .replace(/-/g, " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());

function ProctorMonitor({
  riskScore = 0,
  riskLevel = "low",
  warnings = 0,
  cameraStatus = "unknown",
  faceStatus = "unavailable",
  faceCount = null,
  detectorSupported = false,
  phoneStatus = "unavailable",
  phoneCount = 0,
  incidents = [],
  eventCounts = {},
  liveWarning = null,
  videoRef,
  docked = false,
  compact = false,
  hideCameraPreview = false,
}) {
  const recentIncidents = incidents.slice(0, compact ? 1 : 3);
  const topEventEntries = Object.entries(eventCounts)
    .sort((left, right) => right[1] - left[1])
    .slice(0, compact ? 2 : 3);

  return (
    <div
      style={{
        width: docked ? "100%" : "min(360px, calc(100vw - 24px))",
        background: "rgba(255, 255, 255, 0.96)",
        border: "1px solid rgba(226, 232, 240, 0.95)",
        borderRadius: 16,
        padding: compact ? 12 : 14,
        boxShadow: docked ? "0 12px 30px rgba(15, 23, 42, 0.1)" : "0 18px 48px rgba(15, 23, 42, 0.16)",
        backdropFilter: "blur(12px)",
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
        <div>
          <div style={{ fontSize: 11, letterSpacing: "0.08em", textTransform: "uppercase", color: "#64748b", fontWeight: 700 }}>
            Proctoring
          </div>
          <strong style={{ display: "block", marginTop: 2 }}>Risk Score {riskScore}/100</strong>
        </div>

        <span
          style={{
            padding: compact ? "5px 9px" : "6px 10px",
            borderRadius: 999,
            background: riskColors[riskLevel] || riskColors.low,
            color: "#fff",
            fontSize: 12,
            fontWeight: 700,
            textTransform: "uppercase",
          }}
        >
          {riskLevel}
        </span>
      </div>

      {liveWarning && (
        <div
          style={{
            ...(warningStyles[liveWarning.tone] || warningStyles.warning),
            borderRadius: 12,
            padding: compact ? "8px 10px" : "10px 12px",
            marginTop: 12,
          }}
        >
          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.06em", textTransform: "uppercase" }}>
            Live Warning
          </div>
          <div style={{ fontSize: 13, fontWeight: 600, marginTop: 4 }}>{liveWarning.message}</div>
        </div>
      )}

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: compact ? 8 : 10, marginTop: 12 }}>
        <div style={{ background: "#f8fafc", borderRadius: 12, padding: 10 }}>
          <div style={{ color: "#64748b", fontSize: 12 }}>Camera</div>
          <strong>{prettyLabel(cameraStatus)}</strong>
        </div>
        <div style={{ background: "#f8fafc", borderRadius: 12, padding: 10 }}>
          <div style={{ color: "#64748b", fontSize: 12 }}>Face Status</div>
          <strong>{prettyLabel(faceStatus)}</strong>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: compact ? 8 : 10, marginTop: 10 }}>
        <div style={{ background: "#fff7ed", borderRadius: 12, padding: 10 }}>
          <div style={{ color: "#9a3412", fontSize: 12 }}>Warnings</div>
          <strong>{warnings}</strong>
        </div>
        <div style={{ background: "#ecfeff", borderRadius: 12, padding: 10 }}>
          <div style={{ color: "#0f766e", fontSize: 12 }}>Face Detector</div>
          <strong>{detectorSupported ? (faceCount ?? "Watching") : "Camera Only"}</strong>
        </div>
      </div>

      <div style={{ marginTop: 10, background: "#f8fafc", borderRadius: 12, padding: 10 }}>
        <div style={{ color: "#64748b", fontSize: 12 }}>Phone Status</div>
        <strong>
          {prettyLabel(phoneStatus)}
          {phoneStatus === "phone-detected" ? ` (${phoneCount})` : ""}
        </strong>
      </div>

      {hideCameraPreview ? (
        <>
          <div style={{ marginTop: 12, borderRadius: 12, background: "#eff6ff", padding: 12 }}>
            <div style={{ color: "#475569", fontSize: 12 }}>Camera Preview</div>
            <strong style={{ color: "#0f172a" }}>
              {cameraStatus === "active" ? "Running In Background" : "Waiting For Camera Access"}
            </strong>
          </div>
          <video
            ref={videoRef}
            autoPlay
            muted
            playsInline
            style={{
              position: "fixed",
              width: 1,
              height: 1,
              top: -1000,
              left: -1000,
              opacity: 0,
              pointerEvents: "none",
            }}
          />
        </>
      ) : (
        <div style={{ marginTop: 12, borderRadius: 12, overflow: "hidden", background: "#0f172a" }}>
          <video
            ref={videoRef}
            autoPlay
            muted
            playsInline
            style={{
              width: "100%",
              height: compact ? 96 : 132,
              objectFit: "cover",
              display: cameraStatus === "active" ? "block" : "none",
            }}
          />
          {cameraStatus !== "active" && (
            <div style={{ color: "#cbd5e1", padding: 16, fontSize: 13 }}>
              Live camera preview will appear once camera monitoring is active.
            </div>
          )}
        </div>
      )}

      <div style={{ marginTop: compact ? 10 : 12 }}>
        <div style={{ fontSize: 12, color: "#64748b", marginBottom: 8 }}>Recent Events</div>
        {recentIncidents.length === 0 && (
          <div style={{ fontSize: 13, color: "#0f766e" }}>No suspicious activity recorded yet.</div>
        )}
        {recentIncidents.map((incident, index) => (
          <div
            key={`${incident.type}-${incident.occurredAt}-${index}`}
            style={{
              background: "#fff7ed",
              borderRadius: 10,
              padding: compact ? "7px 9px" : "8px 10px",
              marginBottom: 8,
              fontSize: 12,
            }}
          >
            <strong>{prettyLabel(incident.type)}</strong>
            <div style={{ color: "#7c2d12", marginTop: 2 }}>{incident.message}</div>
          </div>
        ))}
      </div>

      {topEventEntries.length > 0 && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 8 }}>
          {topEventEntries.map(([eventName, count]) => (
            <span
              key={eventName}
              style={{
                background: "#eff6ff",
                color: "#1d4ed8",
                borderRadius: 999,
                padding: compact ? "5px 9px" : "6px 10px",
                fontSize: 12,
                fontWeight: 600,
              }}
            >
              {prettyLabel(eventName)} x{count}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

export default ProctorMonitor;
