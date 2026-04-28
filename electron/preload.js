const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("secureBrowser", {
  getState: () => ipcRenderer.invoke("secure-browser:get-state"),
  setExamMode: (enabled) => ipcRenderer.invoke("secure-browser:set-exam-mode", enabled),
  onModeChange: (handler) => {
    const listener = (_, payload) => handler(payload);
    ipcRenderer.on("secure-browser:mode", listener);
    return () => ipcRenderer.removeListener("secure-browser:mode", listener);
  },
  onViolation: (handler) => {
    const listener = (_, payload) => handler(payload);
    ipcRenderer.on("secure-browser:violation", listener);
    return () => ipcRenderer.removeListener("secure-browser:violation", listener);
  },
});
