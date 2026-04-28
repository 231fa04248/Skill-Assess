import { useEffect, useRef, useState } from "react";
import useFaceDetection from "./useFaceDetection";

const getRiskLevel = (score) => {
  if (score >= 80) return "critical";
  if (score >= 55) return "high";
  if (score >= 30) return "medium";
  return "low";
};

const blockedShortcut = (event) => {
  if (event.key === "F12" || event.key === "PrintScreen") return true;
  if (event.altKey && event.key === "F4") return true;
  if (event.metaKey) return true;
  if (event.ctrlKey && ["c", "v", "x", "u", "p", "s", "a"].includes(event.key.toLowerCase())) return true;
  if (event.ctrlKey && event.shiftKey && ["i", "c", "j", "s"].includes(event.key.toLowerCase())) return true;
  return false;
};

function useProctoringMonitor({ enabled = true } = {}) {
  const [incidents, setIncidents] = useState([]);
  const [eventCounts, setEventCounts] = useState({});
  const [riskScore, setRiskScore] = useState(0);
  const lastLoggedRef = useRef({});
  const blurTimeoutRef = useRef(null);
  const recordIncidentRef = useRef(() => {});

  recordIncidentRef.current = ({ type, message, severity = 10 }) => {
    if (!type || !enabled) return;

    const now = Date.now();
    const lastLogged = lastLoggedRef.current[type] || 0;
    if (now - lastLogged < 3500) {
      return;
    }

    lastLoggedRef.current[type] = now;

    setIncidents((previous) => {
      const nextIncident = {
        type,
        message,
        severity,
        occurredAt: new Date(now).toISOString(),
      };

      return [nextIncident, ...previous].slice(0, 25);
    });

    setEventCounts((previous) => ({
      ...previous,
      [type]: (previous[type] || 0) + 1,
    }));

    setRiskScore((previous) => Math.min(100, previous + severity));
  };

  const faceMonitor = useFaceDetection({
    enabled,
    onIncident: (incident) => recordIncidentRef.current(incident),
  });

  useEffect(() => {
    if (!enabled) {
      if (blurTimeoutRef.current) {
        window.clearTimeout(blurTimeoutRef.current);
        blurTimeoutRef.current = null;
      }
      return undefined;
    }

    const onVisibilityChange = () => {
      if (document.hidden) {
        recordIncidentRef.current({
          type: "tab-switch",
          message: "Candidate moved away from the exam tab.",
          severity: 16,
        });
      }
    };

    const onBlur = () => {
      if (faceMonitor.cameraState === "requesting") {
        return;
      }

      if (blurTimeoutRef.current) {
        window.clearTimeout(blurTimeoutRef.current);
      }

      blurTimeoutRef.current = window.setTimeout(() => {
        blurTimeoutRef.current = null;

        // Ignore quick temporary focus hops; only log if focus is still gone.
        if (document.hidden || !document.hasFocus()) {
          recordIncidentRef.current({
            type: "window-blur",
            message: "Exam window lost focus.",
            severity: 12,
          });
        }
      }, 900);
    };

    const onFocus = () => {
      if (blurTimeoutRef.current) {
        window.clearTimeout(blurTimeoutRef.current);
        blurTimeoutRef.current = null;
      }
    };

    const onFullscreenChange = () => {
      if (!document.fullscreenElement) {
        recordIncidentRef.current({
          type: "fullscreen-exit",
          message: "Fullscreen mode was exited during the exam.",
          severity: 18,
        });
      }
    };

    const onContextMenu = () => {
      recordIncidentRef.current({
        type: "context-menu",
        message: "Right-click attempt detected.",
        severity: 6,
      });
    };

    const onCopy = (event) => {
      const actionType = event.type === "paste" ? "paste-attempt" : `${event.type}-attempt`;
      recordIncidentRef.current({
        type: actionType,
        message: `${event.type} action attempted during the exam.`,
        severity: event.type === "paste" ? 10 : 8,
      });
    };

    const onKeyDown = (event) => {
      if (blockedShortcut(event)) {
        recordIncidentRef.current({
          type: "blocked-shortcut",
          message: `Restricted shortcut attempted: ${event.key}`,
          severity: 10,
        });
      }
    };

    const onOffline = () => {
      recordIncidentRef.current({
        type: "network-offline",
        message: "Network connection was lost during the exam.",
        severity: 10,
      });
    };

    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("blur", onBlur);
    window.addEventListener("focus", onFocus);
    document.addEventListener("fullscreenchange", onFullscreenChange);
    document.addEventListener("contextmenu", onContextMenu, true);
    document.addEventListener("copy", onCopy, true);
    document.addEventListener("cut", onCopy, true);
    document.addEventListener("paste", onCopy, true);
    document.addEventListener("keydown", onKeyDown, true);
    window.addEventListener("offline", onOffline);

    return () => {
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("blur", onBlur);
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("fullscreenchange", onFullscreenChange);
      document.removeEventListener("contextmenu", onContextMenu, true);
      document.removeEventListener("copy", onCopy, true);
      document.removeEventListener("cut", onCopy, true);
      document.removeEventListener("paste", onCopy, true);
      document.removeEventListener("keydown", onKeyDown, true);
      window.removeEventListener("offline", onOffline);

      if (blurTimeoutRef.current) {
        window.clearTimeout(blurTimeoutRef.current);
        blurTimeoutRef.current = null;
      }
    };
  }, [enabled, faceMonitor.cameraState]);

  const warnings = incidents.length;
  const riskLevel = getRiskLevel(riskScore);
  const cameraStatus = faceMonitor.cameraState;
  const faceStatus = faceMonitor.faceStatus;
  const phoneStatus = faceMonitor.phoneStatus;
  const liveWarning =
    cameraStatus === "denied"
      ? {
          type: "camera-denied",
          tone: "critical",
          message: "Camera access is denied. Face monitoring is blocked.",
        }
      : cameraStatus === "error"
        ? {
            type: "camera-error",
            tone: "critical",
            message: "Camera monitoring failed to start.",
          }
        : cameraStatus === "inactive"
          ? {
              type: "camera-stopped",
              tone: "critical",
              message: "Camera stream stopped during the exam.",
            }
          : faceMonitor.liveWarning;

  return {
    ...faceMonitor,
    incidents,
    eventCounts,
    riskScore,
    riskLevel,
    warnings,
    cameraStatus,
    faceStatus,
    liveWarning,
    isFlagged:
      riskScore >= 60 ||
      faceStatus === "multiple-faces" ||
      cameraStatus === "denied" ||
      phoneStatus === "phone-detected",
    buildPayload: () => ({
      riskScore,
      warnings,
      riskLevel,
      cameraStatus,
      faceStatus,
      detectorSupported: faceMonitor.detectorSupported,
      phoneStatus: faceMonitor.phoneStatus,
      phoneCount: faceMonitor.phoneCount,
      eventCounts,
      incidents,
    }),
  };
}

export default useProctoringMonitor;
