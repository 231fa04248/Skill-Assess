import { useEffect, useRef, useState } from "react";

function useSEBLockdown(enabled = true) {
  const [lockdownActive, setLockdownActive] = useState(false);
  const violationsRef = useRef(0);
  const trackingRef = useRef({ mouseX: 0, mouseY: 0 });

  // ================= 🔒 INITIALIZE LOCKDOWN =================
  const activateLockdown = () => {
    setLockdownActive(true);
    console.log("🔒 LOCKDOWN ACTIVATED - Full exam mode engaged");
  };

  // ================= 🖱️ TRACK MOUSE MOVEMENT =================
  useEffect(() => {
    if (!lockdownActive || !enabled) return;

    const trackMouse = (e) => {
      trackingRef.current = { mouseX: e.clientX, mouseY: e.clientY };
    };

    document.addEventListener("mousemove", trackMouse);

    return () => document.removeEventListener("mousemove", trackMouse);
  }, [lockdownActive, enabled]);

  // ================= ⌨️ BLOCK ALL KEYBOARD SHORTCUTS =================
  useEffect(() => {
    if (!lockdownActive || !enabled) return;

    const blockKeys = (e) => {
      const key = e.key;
      
      // CRITICAL: Block ESC key immediately - this prevents fullscreen exit
      if (key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        console.warn("🚫 ESC key blocked during exam");
        return false;
      }

      // Alt+Tab blocking
      if (e.altKey && e.key === "Tab") {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        console.warn("🚫 Alt+Tab blocked during exam");
        return false;
      }

      // Blocked keys list
      const blockedKeys = {
        // Function keys
        F1: true, F2: true, F3: true, F4: true, F5: true, F6: true,
        F7: true, F8: true, F9: true, F10: true, F11: true, F12: true,
        
        // Ctrl combinations
        "Ctrl+S": e.ctrlKey && e.key === "s",
        "Ctrl+P": e.ctrlKey && e.key === "p",
        "Ctrl+Q": e.ctrlKey && e.key === "q",
        "Ctrl+W": e.ctrlKey && e.key === "w",
        "Ctrl+N": e.ctrlKey && e.key === "n",
        "Ctrl+T": e.ctrlKey && e.key === "t",
        "Ctrl+Shift+Delete": e.ctrlKey && e.shiftKey && e.key === "Delete",
        
        // Alt combinations
        "Alt+F4": e.altKey && e.key === "F4",
        "Alt+Escape": e.altKey && e.key === "Escape",
        "Alt+Enter": e.altKey && e.key === "Enter",
      };

      // Check if key is blocked
      const isBlocked = blockedKeys[key] || (
        key.startsWith("F") && 
        !isNaN(key.substring(1)) && 
        parseInt(key.substring(1)) <= 12
      );

      if (isBlocked) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        console.warn(`🚫 Blocked key: ${key}`);
      }
    };

    // Additional keyup handler to catch any missed events
    const blockKeysOnUp = (e) => {
      const key = e.key;
      if (key === "Escape" || (e.altKey && e.key === "Tab")) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
      }
    };

    // Add listeners in capture phase AND bubble phase for maximum coverage
    document.addEventListener("keydown", blockKeys, true);
    window.addEventListener("keydown", blockKeys, true);
    document.addEventListener("keydown", blockKeys, false);
    window.addEventListener("keydown", blockKeys, false);
    
    // Add keyup handlers to catch any ESC/Alt+Tab at release
    document.addEventListener("keyup", blockKeysOnUp, true);
    window.addEventListener("keyup", blockKeysOnUp, true);
    document.addEventListener("keyup", blockKeysOnUp, false);
    window.addEventListener("keyup", blockKeysOnUp, false);

    return () => {
      document.removeEventListener("keydown", blockKeys, true);
      window.removeEventListener("keydown", blockKeys, true);
      document.removeEventListener("keydown", blockKeys, false);
      window.removeEventListener("keydown", blockKeys, false);
      document.removeEventListener("keyup", blockKeysOnUp, true);
      window.removeEventListener("keyup", blockKeysOnUp, true);
      document.removeEventListener("keyup", blockKeysOnUp, false);
      window.removeEventListener("keyup", blockKeysOnUp, false);
    };
  }, [lockdownActive, enabled]);

  // ================= 🖱️ DISABLE RIGHT CLICK =================
  useEffect(() => {
    if (!lockdownActive || !enabled) return;

    const disableRightClick = (e) => {
      e.preventDefault();
      e.stopPropagation();
      console.warn("🚫 Right click disabled");
    };

    document.addEventListener("contextmenu", disableRightClick, true);

    return () => {
      document.removeEventListener("contextmenu", disableRightClick, true);
    };
  }, [lockdownActive, enabled]);

  // ================= 🛑 PREVENT WINDOW CLOSE =================
  useEffect(() => {
    if (!lockdownActive || !enabled) return;

    const preventClose = (e) => {
      e.preventDefault();
      e.returnValue = "Exam in progress. You cannot close this window.";
      return "Exam in progress. You cannot close this window.";
    };

    window.addEventListener("beforeunload", preventClose);

    return () => {
      window.removeEventListener("beforeunload", preventClose);
    };
  }, [lockdownActive, enabled]);

  // ================= 🔐 PREVENT FULLSCREEN EXIT =================
  useEffect(() => {
    if (!lockdownActive || !enabled) return;

    // Override Fullscreen API methods to prevent exit
    const originalExitFullscreen = document.exitFullscreen;
    document.exitFullscreen = function() {
      console.warn("🚫 exitFullscreen blocked during exam");
      return Promise.resolve();
    };

    // Prevent fullscreen UI hints
    const hideFullscreenHint = () => {
      // Hide browser fullscreen hint
      const hints = document.querySelectorAll('[aria-label*="full screen"]');
      hints.forEach(hint => hint.style.display = 'none');
    };

    const preventFullscreenExit = () => {
      // If fullscreen was somehow exited, re-enter immediately
      if (!document.fullscreenElement) {
        const elem = document.documentElement;
        if (elem.requestFullscreen) {
          elem.requestFullscreen().catch((err) => {
            console.warn("Could not re-enter fullscreen:", err);
          });
        }
      }
      hideFullscreenHint();
    };

    // Hide hint on initial fullscreen entry
    setTimeout(hideFullscreenHint, 100);

    // Listen for fullscreen changes and hide hint
    document.addEventListener("fullscreenchange", preventFullscreenExit);

    return () => {
      document.exitFullscreen = originalExitFullscreen;
      document.removeEventListener("fullscreenchange", preventFullscreenExit);
    };
  }, [lockdownActive, enabled]);

  // ================= 🎥 DETECT SCREEN CAPTURE =================
  useEffect(() => {
    if (!lockdownActive || !enabled) return;

    // Detect screenshot attempt via keyboard
    const detectScreenshot = (e) => {
      if (
        e.key === "PrintScreen" ||
        (e.ctrlKey && e.shiftKey && e.key === "s") || // Windows Snip
        (e.ctrlKey && e.key === "s") // Chrome screenshot
      ) {
        e.preventDefault();
        console.warn("📸 Screenshot attempt blocked");
        alert("⚠️ Screenshots are not allowed during exam");
      }
    };

    document.addEventListener("keydown", detectScreenshot, true);

    // Monitor clipboard access
    const detectCopy = (e) => {
      if (e.ctrlKey && e.key === "c") {
        e.preventDefault();
        console.warn("📋 Copy attempt blocked");
      }
    };

    document.addEventListener("keydown", detectCopy, true);

    return () => {
      document.removeEventListener("keydown", detectScreenshot, true);
      document.removeEventListener("keydown", detectCopy, true);
    };
  }, [lockdownActive, enabled]);

  // ================= 🔄 DISABLE BACK BUTTON =================
  useEffect(() => {
    if (!lockdownActive || !enabled) return;

    window.history.pushState(null, null, window.location.href);

    const handlePopState = () => {
      window.history.pushState(null, null, window.location.href);
    };

    window.addEventListener("popstate", handlePopState);

    return () => {
      window.removeEventListener("popstate", handlePopState);
    };
  }, [lockdownActive, enabled]);

  // ================= 🚫 DISABLE DRAG & DROP =================
  useEffect(() => {
    if (!lockdownActive || !enabled) return;

    const preventDragDrop = (e) => {
      e.preventDefault();
      e.stopPropagation();
    };

    ["drag", "dragstart", "dragend", "dragover", "drop", "dropzone"].forEach(
      (event) => {
        document.addEventListener(event, preventDragDrop, true);
      }
    );

    return () => {
      ["drag", "dragstart", "dragend", "dragover", "drop", "dropzone"].forEach(
        (event) => {
          document.removeEventListener(event, preventDragDrop, true);
        }
      );
    };
  }, [lockdownActive, enabled]);

  // ================= 🔌 BLOCK INSPECT ELEMENT =================
  useEffect(() => {
    if (!lockdownActive || !enabled) return;

    const blockInspect = (e) => {
      // Block right-click directly
      if (e.button === 2) {
        e.preventDefault();
      }

      // Block keyboard shortcuts for dev tools
      if (
        (e.ctrlKey && e.shiftKey && e.key === "i") || // Inspect
        (e.ctrlKey && e.shiftKey && e.key === "c") || // Inspect element
        (e.ctrlKey && e.shiftKey && e.key === "j") || // Console
        e.key === "F12"
      ) {
        e.preventDefault();
        e.stopPropagation();
      }
    };

    document.addEventListener("keydown", blockInspect, true);
    document.addEventListener("mousedown", blockInspect, true);

    // Disable right-click menu
    document.addEventListener("contextmenu", (e) => {
      e.preventDefault();
    });

    return () => {
      document.removeEventListener("keydown", blockInspect, true);
      document.removeEventListener("mousedown", blockInspect, true);
    };
  }, [lockdownActive, enabled]);

  // ================= 🔋 MONITOR SYSTEM EVENTS =================
  useEffect(() => {
    if (!lockdownActive || !enabled) return;

    // FORCE WINDOW FOCUS - Prevent Alt+Tab window switch
    const forceFocus = () => {
      window.focus();
      // Also try to re-enter fullscreen if lost
      if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
        document.documentElement.requestFullscreen().catch(() => {});
      }
      console.warn("⚠️ Alt+Tab attempt detected - Window refocused");
    };

    // Listen for blur (window loses focus)
    window.addEventListener("blur", forceFocus);

    // Prevent sleep
    const wakeLock = async () => {
      try {
        await navigator.wakeLock.request("screen");
      } catch (err) {
        console.log("Wake lock not available:", err);
      }
    };

    wakeLock();

    // Monitor visibility
    const handleVisibilityChange = () => {
      if (document.hidden) {
        console.warn("⚠️ Tab hidden - switching detected");
        // Force window focus and re-enter fullscreen
        setTimeout(() => {
          window.focus();
          if (document.documentElement.requestFullscreen && !document.fullscreenElement) {
            document.documentElement.requestFullscreen().catch(() => {});
          }
        }, 50);
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      window.removeEventListener("blur", forceFocus);
      document.removeEventListener(
        "visibilitychange",
        handleVisibilityChange
      );
    };
  }, [lockdownActive, enabled]);

  return {
    lockdownActive,
    activateLockdown,
    mousePosition: trackingRef.current,
  };
}

export default useSEBLockdown;
