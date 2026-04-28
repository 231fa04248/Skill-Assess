import { useEffect, useRef, useState } from "react";

function useExamLockdown({
  enabled = true,
}) {
  const [isLockedDown, setIsLockedDown] = useState(false);
  const wakeLockRef = useRef(null);

  useEffect(() => {
    if (!enabled) {
      setIsLockedDown(false);
      return;
    }

    const ensureFullscreen = async () => {
      try {
        if (!document.fullscreenElement) {
          await document.documentElement.requestFullscreen?.();
        }
      } catch {}
    };

    const requestWakeLock = async () => {
      try {
        if ("wakeLock" in navigator && !wakeLockRef.current) {
          wakeLockRef.current = await navigator.wakeLock.request("screen");
        }
      } catch {}
    };

    ensureFullscreen();
    requestWakeLock();
    setIsLockedDown(true);

    const fullscreenInterval = window.setInterval(() => {
      ensureFullscreen();
    }, 1500);

    return () => {
      setIsLockedDown(false);
      window.clearInterval(fullscreenInterval);

      if (wakeLockRef.current) {
        wakeLockRef.current.release().catch(() => {});
        wakeLockRef.current = null;
      }
    };
  }, [enabled]);

  useEffect(() => {
    if (!enabled) return;

    const requestFullscreenAgain = () => {
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen?.().catch(() => {});
      }
    };

    const blockedShortcuts = [
      (event) => event.key === "Escape",
      (event) => event.key === "F12",
      (event) => event.altKey && event.key === "F4",
      (event) => event.ctrlKey && ["c", "v", "x", "u", "p", "s", "a"].includes(event.key.toLowerCase()),
      (event) => event.ctrlKey && event.shiftKey && ["i", "c", "j", "s"].includes(event.key.toLowerCase()),
      (event) => event.metaKey,
      (event) => event.key === "PrintScreen",
    ];

    const handleKeyDown = (event) => {
      if (blockedShortcuts.some((matcher) => matcher(event))) {
        event.preventDefault();
        event.stopPropagation();
      }
    };

    const handleContextMenu = (event) => {
      event.preventDefault();
    };

    const handleCopyPaste = (event) => {
      event.preventDefault();
    };

    const handleFullscreenChange = () => {
      if (!document.fullscreenElement) {
        setTimeout(requestFullscreenAgain, 150);
      }
    };

    const handleBeforeUnload = (event) => {
      event.preventDefault();
      event.returnValue = "Exam in progress";
      return event.returnValue;
    };

    const preventDragDrop = (event) => {
      event.preventDefault();
      event.stopPropagation();
    };

    window.history.pushState(null, "", window.location.href);
    const handlePopState = () => {
      window.history.pushState(null, "", window.location.href);
    };

    document.addEventListener("keydown", handleKeyDown, true);
    document.addEventListener("contextmenu", handleContextMenu, true);
    document.addEventListener("copy", handleCopyPaste, true);
    document.addEventListener("cut", handleCopyPaste, true);
    document.addEventListener("paste", handleCopyPaste, true);
    document.addEventListener("dragstart", preventDragDrop, true);
    document.addEventListener("drop", preventDragDrop, true);
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    window.addEventListener("beforeunload", handleBeforeUnload);
    window.addEventListener("popstate", handlePopState);

    return () => {
      document.removeEventListener("keydown", handleKeyDown, true);
      document.removeEventListener("contextmenu", handleContextMenu, true);
      document.removeEventListener("copy", handleCopyPaste, true);
      document.removeEventListener("cut", handleCopyPaste, true);
      document.removeEventListener("paste", handleCopyPaste, true);
      document.removeEventListener("dragstart", preventDragDrop, true);
      document.removeEventListener("drop", preventDragDrop, true);
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
      window.removeEventListener("beforeunload", handleBeforeUnload);
      window.removeEventListener("popstate", handlePopState);
    };
  }, [enabled]);

  return {
    isLockedDown,
  };
}

export default useExamLockdown;
