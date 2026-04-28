import { useEffect } from "react";

function ExamSecurity({ onViolation }) {

  useEffect(() => {

    // ================= FULLSCREEN =================
    const enterFullscreen = () => {
      const elem = document.documentElement;

      if (elem.requestFullscreen) elem.requestFullscreen();
      else if (elem.webkitRequestFullscreen) elem.webkitRequestFullscreen();
      else if (elem.msRequestFullscreen) elem.msRequestFullscreen();
    };

    enterFullscreen();

    // ================= BLOCK EXIT FULLSCREEN =================
    const handleFullscreenChange = () => {
      if (!document.fullscreenElement) {
        alert("⚠️ Fullscreen exited!");
        onViolation();
      }
    };

    document.addEventListener("fullscreenchange", handleFullscreenChange);

    // ================= TAB SWITCH =================
    const handleVisibility = () => {
      if (document.hidden) {
        alert("⚠️ Tab switch detected!");
        onViolation();
      }
    };

    document.addEventListener("visibilitychange", handleVisibility);

    // ================= RIGHT CLICK BLOCK =================
    const disableRightClick = (e) => e.preventDefault();
    document.addEventListener("contextmenu", disableRightClick);

    // ================= KEY BLOCK =================
    const handleKeyDown = (e) => {
      if (
        e.key === "F12" ||
        (e.ctrlKey && e.shiftKey && e.key === "I") ||
        (e.ctrlKey && e.key === "u") ||
        (e.ctrlKey && e.key === "c") ||
        (e.altKey && e.key === "Tab")
      ) {
        e.preventDefault();
        alert("⚠️ Restricted action!");
        onViolation();
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    // ================= CLEANUP =================
    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
      document.removeEventListener("visibilitychange", handleVisibility);
      document.removeEventListener("contextmenu", disableRightClick);
      document.removeEventListener("keydown", handleKeyDown);
    };

  }, [onViolation]);

  return null;
}

export default ExamSecurity;