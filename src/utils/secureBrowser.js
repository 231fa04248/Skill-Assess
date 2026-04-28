export const hasSecureBrowserBridge = () =>
  typeof window !== "undefined" && Boolean(window.secureBrowser);

export const setSecureExamMode = async (enabled) => {
  if (!hasSecureBrowserBridge() || typeof window.secureBrowser.setExamMode !== "function") {
    return null;
  }

  try {
    return await window.secureBrowser.setExamMode(enabled);
  } catch (error) {
    console.error("Failed to toggle secure browser mode:", error);
    return null;
  }
};
