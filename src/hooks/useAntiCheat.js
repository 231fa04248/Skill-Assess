import { useEffect, useState } from "react";

function useAntiCheat(submitExam) {
  const [warnings, setWarnings] = useState(0);

  useEffect(() => {
    // ================= FULLSCREEN =================
    const enterFullscreen = () => {
      const elem = document.documentElement;

      if (elem.requestFullscreen) elem.requestFullscreen();
      else if (elem.webkitRequestFullscreen) elem.webkitRequestFullscreen();
      else if (elem.msRequestFullscreen) elem.msRequestFullscreen();
    };

    enterFullscreen();

    // ================= WARNING SYSTEM =================
    const handleViolation = (msg) => {
      setWarnings((prev) => {
        const newWarnings = prev + 1;

        if (newWarnings >= 3) {
          alert("❌ Exam auto-submitted due to malpractice");
          submitExam();
        } else {
          alert(`⚠️ ${msg} (${newWarnings}/3 warnings)`);
        }

        return newWarnings;
      });
    };

    // ================= TAB SWITCH =================
    const handleVisibility = () => {
      if (document.hidden) {
        handleViolation("Tab switching detected");
      }
    };

    // ================= FULLSCREEN EXIT =================
    const handleFullscreenChange = () => {
      if (!document.fullscreenElement) {
        handleViolation("Exited fullscreen");
        enterFullscreen(); // force back
      }
    };

    // ================= RIGHT CLICK =================
    const disableRightClick = (e) => {
      e.preventDefault();
      handleViolation("Right click blocked");
    };

    // ================= BLOCK KEYS =================
    const disableKeys = (e) => {
      if (
        e.key === "F12" ||
        (e.ctrlKey && ["c", "v", "u"].includes(e.key.toLowerCase()))
      ) {
        e.preventDefault();
        handleViolation("Blocked shortcut");
      }
    };

    // ================= EVENTS =================
    document.addEventListener("visibilitychange", handleVisibility);
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    document.addEventListener("contextmenu", disableRightClick);
    document.addEventListener("keydown", disableKeys);

    // ================= CLEANUP =================
    return () => {
      document.removeEventListener("visibilitychange", handleVisibility);
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
      document.removeEventListener("contextmenu", disableRightClick);
      document.removeEventListener("keydown", disableKeys);
    };
  }, [submitExam]);

  return warnings;
}

export default useAntiCheat;