const path = require("path");
const { app, BrowserWindow, dialog, globalShortcut, ipcMain, session, shell } = require("electron");

const isDev = !app.isPackaged;
const startUrl = process.env.ELECTRON_START_URL || "http://localhost:3000";
const examRoutes = new Set(["/exam", "/coding"]);

let mainWindow = null;
let examModeActive = false;

app.commandLine.appendSwitch("disable-pinch");
app.commandLine.appendSwitch("overscroll-history-navigation", "0");
app.commandLine.appendSwitch("enable-experimental-web-platform-features");

const isAllowedNavigation = (targetUrl) => {
  try {
    const parsedUrl = new URL(targetUrl);
    if (isDev) {
      return parsedUrl.origin === "http://localhost:3000" || parsedUrl.origin === "http://localhost:5000";
    }

    return parsedUrl.protocol === "file:";
  } catch {
    return false;
  }
};

const getAppRoute = (targetUrl) => {
  try {
    const parsedUrl = new URL(targetUrl);
    const hashRoute = parsedUrl.hash.startsWith("#") ? parsedUrl.hash.slice(1) : "";
    const normalizedHashRoute = hashRoute ? hashRoute.split("?")[0] : "";

    if (normalizedHashRoute.startsWith("/")) {
      return normalizedHashRoute;
    }

    return parsedUrl.pathname;
  } catch {
    return "";
  }
};

const isExamPath = (targetUrl) => examRoutes.has(getAppRoute(targetUrl));

const applyExamMode = (shouldLock) => {
  if (!mainWindow) return;
  if (shouldLock === examModeActive) return;

  examModeActive = shouldLock;

  mainWindow.setContentProtection(examModeActive);
  mainWindow.setAlwaysOnTop(examModeActive, examModeActive ? "screen-saver" : "normal");
  mainWindow.setFullScreenable(true);

  if (examModeActive) {
    mainWindow.setKiosk(true);
    mainWindow.setMenuBarVisibility(false);
    mainWindow.webContents.send("secure-browser:mode", {
      examMode: true,
      message: "Secure browser exam mode enabled",
    });
  } else {
    mainWindow.setKiosk(false);
    mainWindow.setAlwaysOnTop(false);
    mainWindow.webContents.send("secure-browser:mode", {
      examMode: false,
      message: "Secure browser exam mode disabled",
    });
  }
};

const updateExamModeFromRoute = (targetUrl) => {
  if (!isExamPath(targetUrl) && examModeActive) {
    applyExamMode(false);
  }
};

const createWindow = () => {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 960,
    minWidth: 1100,
    minHeight: 760,
    autoHideMenuBar: true,
    backgroundColor: "#f4efe6",
    show: false,
    title: "Online Exam Secure Browser",
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      experimentalFeatures: true,
      devTools: isDev,
    },
  });

  mainWindow.removeMenu();
  mainWindow.setMenuBarVisibility(false);
  mainWindow.setContentProtection(false);

  const { webContents } = mainWindow;
  webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  webContents.on("devtools-opened", () => {
    if (!isDev) {
      webContents.closeDevTools();
    }
  });
  webContents.on("will-navigate", (event, targetUrl) => {
    if (!isAllowedNavigation(targetUrl)) {
      event.preventDefault();
    }
  });
  webContents.on("did-navigate", (_, targetUrl) => {
    updateExamModeFromRoute(targetUrl);
  });
  webContents.on("did-navigate-in-page", (_, targetUrl) => {
    updateExamModeFromRoute(targetUrl);
  });
  webContents.on("before-input-event", (event, input) => {
    if (!examModeActive) {
      return;
    }

    const key = (input.key || "").toLowerCase();
    const blocked =
      key === "f5" ||
      key === "f11" ||
      key === "f12" ||
      (input.control && ["r", "w", "n", "t", "p", "u", "s"].includes(key)) ||
      (input.control && input.shift && ["i", "j", "c"].includes(key)) ||
      (input.alt && key === "f4");

    if (blocked) {
      event.preventDefault();
      webContents.send("secure-browser:violation", {
        type: "blocked-shortcut",
        key: input.key,
      });
    }
  });

  mainWindow.on("close", (event) => {
    if (examModeActive) {
      event.preventDefault();
      dialog.showMessageBox(mainWindow, {
        type: "warning",
        title: "Exam Mode Active",
        message: "You cannot close the secure browser while an exam is in progress.",
      });
    }
  });
  mainWindow.on("blur", () => {
    if (!examModeActive) return;

    setTimeout(() => {
      if (!mainWindow || mainWindow.isDestroyed()) return;
      mainWindow.focus();
      mainWindow.moveTop();
      mainWindow.setAlwaysOnTop(true, "screen-saver");
      webContents.send("secure-browser:violation", {
        type: "focus-loss",
        key: "window-blur",
      });
    }, 100);
  });

  mainWindow.once("ready-to-show", () => {
    mainWindow.show();
  });

  if (isDev) {
    mainWindow.loadURL(startUrl);
  } else {
    mainWindow.loadFile(path.join(app.getAppPath(), "build", "index.html"));
  }
};

const registerAppShortcuts = () => {
  if (isDev) {
    globalShortcut.register("CommandOrControl+Shift+Q", () => {
      if (mainWindow && !mainWindow.isDestroyed()) {
        examModeActive = false;
        mainWindow.destroy();
      }
      app.quit();
    });
  }
};

app.whenReady().then(() => {
  session.defaultSession.setPermissionRequestHandler((webContents, permission, callback, details) => {
    const allowedPermissions = new Set(["media", "mediaKeySystem", "fullscreen"]);
    const allowedUrl = details.requestingUrl || webContents.getURL();

    callback(allowedPermissions.has(permission) && isAllowedNavigation(allowedUrl));
  });

  session.defaultSession.on("will-download", (event) => {
    if (examModeActive) {
      event.preventDefault();
    }
  });

  createWindow();
  registerAppShortcuts();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

ipcMain.handle("secure-browser:get-state", () => ({
  examModeActive,
  isDev,
}));

ipcMain.handle("secure-browser:set-exam-mode", (_, enabled) => {
  applyExamMode(Boolean(enabled));

  return {
    examModeActive,
    isDev,
  };
});

app.on("web-contents-created", (_, contents) => {
  contents.on("will-attach-webview", (event) => {
    event.preventDefault();
  });
  contents.setWindowOpenHandler(({ url }) => {
    if (!isAllowedNavigation(url)) {
      return { action: "deny" };
    }

    shell.openExternal(url);
    return { action: "deny" };
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});

app.on("will-quit", () => {
  globalShortcut.unregisterAll();
});
