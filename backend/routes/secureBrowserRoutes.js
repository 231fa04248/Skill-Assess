const express = require("express");
const fs = require("fs");
const path = require("path");
const { spawn } = require("child_process");
const Exam = require("../models/Exam");
const { authenticateToken } = require("../middleware/auth");

const router = express.Router();

const normalizeOrigin = (origin) => String(origin || "http://localhost:3000").replace(/\/$/, "");
const getElectronExecutablePath = (projectRoot) => {
  const electronRoot = path.join(projectRoot, "node_modules", "electron");
  const pathFile = path.join(electronRoot, "path.txt");

  if (!fs.existsSync(pathFile)) {
    return {
      ok: false,
      message:
        'Electron is installed but not initialized correctly. Run "node node_modules/electron/install.js" in the project root.',
    };
  }

  const relativeExecutable = fs.readFileSync(pathFile, "utf8").trim();
  if (!relativeExecutable) {
    return {
      ok: false,
      message:
        'Electron is missing its executable path. Run "node node_modules/electron/install.js" in the project root.',
    };
  }

  const executablePath = path.join(electronRoot, "dist", relativeExecutable);
  if (!fs.existsSync(executablePath)) {
    return {
      ok: false,
      message:
        'Electron desktop files are missing. Reinstall dependencies or run "node node_modules/electron/install.js".',
    };
  }

  return {
    ok: true,
    executablePath,
  };
};

router.post("/launch", authenticateToken, async (req, res) => {
  try {
    const examName = String(req.body.examName || "").trim();
    const authHeader = String(req.headers.authorization || "");
    const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";

    if (!examName) {
      return res.status(400).json({ message: "Exam name is required" });
    }

    if (!token) {
      return res.status(400).json({ message: "Secure browser launch requires a valid session token" });
    }

    const exam = await Exam.findOne({ examName });
    if (!exam) {
      return res.status(404).json({ message: "Exam not found" });
    }

    const projectRoot = path.resolve(__dirname, "..", "..");
    const electronLaunchScript = path.join(projectRoot, "electron", "launch.js");
    const electronInstall = getElectronExecutablePath(projectRoot);

    if (!electronInstall.ok) {
      return res.status(503).json({ message: electronInstall.message });
    }

    if (!fs.existsSync(electronLaunchScript)) {
      return res.status(500).json({
        message: "Electron launch script is missing from the project.",
      });
    }

    const origin = normalizeOrigin(req.get("origin"));
    const startUrl = new URL(`${origin}/`);

    startUrl.hash =
      `/instructions?examName=${encodeURIComponent(exam.examName)}` +
      `&token=${encodeURIComponent(token)}` +
      `&email=${encodeURIComponent(req.user.email || "")}` +
      `&role=${encodeURIComponent(req.user.role || "student")}` +
      `&name=${encodeURIComponent(req.user.name || "")}`;

    await new Promise((resolve, reject) => {
      const child = spawn(process.execPath, [electronLaunchScript], {
        cwd: projectRoot,
        env: {
          ...process.env,
          ELECTRON_START_URL: startUrl.toString(),
        },
        detached: true,
        stdio: "ignore",
        windowsHide: true,
      });

      child.once("error", (error) => {
        reject(error);
      });

      child.once("spawn", () => {
        child.unref();
        resolve();
      });
    });

    res.json({
      success: true,
      message: "Secure browser launched",
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to launch secure browser",
      error: error.message,
    });
  }
});

module.exports = router;
