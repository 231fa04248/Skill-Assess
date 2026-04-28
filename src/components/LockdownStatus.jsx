import React from "react";

function LockdownStatus({
  locked,
  statusMessage = "Browser protections active",
  compact = false,
}) {
  const backgroundColor = locked ? "#198754" : "#f59e0b";
  const boxShadow = locked
    ? "0 0 10px rgba(25, 135, 84, 0.28)"
    : "0 0 10px rgba(245, 158, 11, 0.22)";

  return (
    <div
      style={{
        padding: compact ? "10px 12px" : "12px",
        backgroundColor,
        color: "#fff",
        borderRadius: "8px",
        marginBottom: "10px",
        fontSize: "13px",
        fontWeight: "bold",
        boxShadow,
      }}
    >
      <div style={{ marginBottom: compact ? "0" : "8px" }}>
        {locked ? "LOCKDOWN ACTIVE" : "LOCKDOWN STARTING"}
      </div>

      {!compact && (
        <>
          <div style={{ fontSize: "12px", opacity: 0.95 }}>
            <div>Restricted shortcuts monitored</div>
            <div>Right-click disabled</div>
            <div>Fullscreen enforced</div>
          </div>

          <div style={{ marginTop: "10px", fontSize: "12px" }}>
            Security Status: {statusMessage}
          </div>
        </>
      )}
    </div>
  );
}

export default LockdownStatus;
