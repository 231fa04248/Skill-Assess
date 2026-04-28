const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const { exec } = require("child_process");
const fs = require("fs");
const path = require("path");
require("dotenv").config();

const { authenticateToken } = require("./middleware/auth");
const { ensureSingleAdminAccount } = require("./utils/adminAccount");

mongoose.set("bufferCommands", false);

const app = express();

app.use(cors());
app.use(express.json());

app.use((req, res, next) => {
  console.log(`${req.method} ${req.url}`);
  next();
});

app.use((req, res, next) => {
  if (dbReady || !req.path.startsWith("/api")) {
    return next();
  }

  return res.status(503).json({
    message: "Database is unavailable. Please retry after the backend reconnects.",
  });
});

const authRoutes = require("./routes/authRoutes");
const questionRoutes = require("./routes/questionRoutes");
const resultRoutes = require("./routes/resultRoutes");
const examRoutes = require("./routes/examRoutes");
const practiceRoutes = require("./routes/practiceRoutes");
const secureBrowserRoutes = require("./routes/secureBrowserRoutes");

app.use("/api/auth", authRoutes);
app.use("/api/questions", questionRoutes);
app.use("/api/results", resultRoutes);
app.use("/api/exams", examRoutes);
app.use("/api/practice", practiceRoutes);
app.use("/api/secure-browser", secureBrowserRoutes);

const tempDir = path.join(__dirname, "temp");
if (!fs.existsSync(tempDir)) {
  fs.mkdirSync(tempDir);
}

let dbReady = false;
let dbReconnectTimer = null;
let isDbConnecting = false;

const scheduleDbReconnect = () => {
  if (dbReconnectTimer) {
    return;
  }

  dbReconnectTimer = setTimeout(() => {
    dbReconnectTimer = null;
    void connectDB();
  }, 5000);
};

const cleanupFiles = (files) => {
  files.forEach((file) => {
    if (fs.existsSync(file)) {
      try {
        fs.unlinkSync(file);
      } catch {}
    }
  });
};

app.post("/api/run", authenticateToken, async (req, res) => {
  try {
    const { code, language, input } = req.body;
    const id = Date.now();

    const inputPath = path.join(tempDir, `${id}.txt`);
    fs.writeFileSync(inputPath, input || "");

    let filePath;
    let command;
    const filesToDelete = [inputPath];

    if (language === "python") {
      filePath = path.join(tempDir, `${id}.py`);
      fs.writeFileSync(filePath, code);
      command = `python "${filePath}" < "${inputPath}"`;
      filesToDelete.push(filePath);
    } else if (language === "cpp") {
      const cppPath = path.join(tempDir, `${id}.cpp`);
      const exePath = path.join(tempDir, `${id}.exe`);

      fs.writeFileSync(cppPath, code);
      command = `g++ "${cppPath}" -o "${exePath}" && "${exePath}" < "${inputPath}"`;
      filesToDelete.push(cppPath, exePath);
    } else if (language === "java") {
      const className = `Main${id}`;
      const javaPath = path.join(tempDir, `${className}.java`);
      const updatedCode = code.replace(/class\s+Main/g, `class ${className}`);

      fs.writeFileSync(javaPath, updatedCode);
      command = `javac "${javaPath}" && java -cp "${tempDir}" ${className} < "${inputPath}"`;
      filesToDelete.push(javaPath, path.join(tempDir, `${className}.class`));
    } else if (language === "javascript") {
      filePath = path.join(tempDir, `${id}.js`);
      fs.writeFileSync(filePath, code);
      command = `node "${filePath}" < "${inputPath}"`;
      filesToDelete.push(filePath);
    } else {
      return res.status(400).json({ output: "Unsupported language" });
    }

    exec(command, { timeout: 5000 }, (err, stdout, stderr) => {
      cleanupFiles(filesToDelete);

      if (err) {
        return res.json({
          output: stderr || err.message || "Execution Error",
          status: "error",
        });
      }

      res.json({
        output: stdout || "No Output",
        status: "success",
      });
    });
  } catch (err) {
    res.status(500).json({ output: err.message, status: "error" });
  }
});

app.post("/api/submit-code", authenticateToken, async (req, res) => {
  try {
    const { code, language, hiddenCases } = req.body;

    if (!hiddenCases || hiddenCases.length === 0) {
      return res.json({ passed: 0, total: 0, failedCases: [] });
    }

    const id = Date.now();
    let filePath;

    if (language === "python") {
      filePath = path.join(tempDir, `${id}.py`);
      fs.writeFileSync(filePath, code);
    } else if (language === "javascript") {
      filePath = path.join(tempDir, `${id}.js`);
      fs.writeFileSync(filePath, code);
    } else {
      return res.json({
        passed: 0,
        total: hiddenCases.length,
        failedCases: [],
        msg: "Only Python & JS supported for evaluation",
      });
    }

    let passed = 0;
    const failedCases = [];

    for (let index = 0; index < hiddenCases.length; index += 1) {
      const testCase = hiddenCases[index];
      const inputPath = path.join(tempDir, `${Date.now()}-${index}.txt`);
      fs.writeFileSync(inputPath, testCase.input || "");

      const command =
        language === "python"
          ? `python "${filePath}" < "${inputPath}"`
          : `node "${filePath}" < "${inputPath}"`;

      const result = await new Promise((resolve) => {
        exec(command, { timeout: 5000 }, (err, stdout, stderr) => {
          if (err) {
            return resolve({
              output: stderr?.trim() || "Execution Error",
              hasError: true,
            });
          }

          return resolve({
            output: stdout.trim(),
            hasError: false,
          });
        });
      });

      if (!result.hasError && result.output === String(testCase.output || "").trim()) {
        passed += 1;
      } else {
        failedCases.push({
          index: index + 1,
          expected: String(testCase.output || "").trim(),
          received: result.output,
        });
      }

      cleanupFiles([inputPath]);
    }

    cleanupFiles([filePath]);

    res.json({
      passed,
      total: hiddenCases.length,
      failedCases,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get("/", (req, res) => {
  res.send("API is running...");
});

const connectDB = async () => {
  if (isDbConnecting || mongoose.connection.readyState === 1) {
    return;
  }

  try {
    isDbConnecting = true;
    const mongoUri = String(process.env.MONGO_URI || "").trim();
    if (!mongoUri) {
      throw new Error("MONGO_URI is missing in backend/.env");
    }

    await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 10000,
    });
    dbReady = true;
    if (dbReconnectTimer) {
      clearTimeout(dbReconnectTimer);
      dbReconnectTimer = null;
    }
    console.log("MongoDB connected");

    const adminUser = await ensureSingleAdminAccount();
    if (adminUser) {
      console.log(`Admin account ready for ${adminUser.email}`);
    } else {
      console.warn(
        "Admin account is not configured. Set ADMIN_EMAIL and ADMIN_PASSWORD in backend/.env."
      );
    }
  } catch (err) {
    dbReady = false;
    console.error("DB Error:", err.message);
    console.warn("Retrying MongoDB connection in 5 seconds...");
    scheduleDbReconnect();
  } finally {
    isDbConnecting = false;
  }
};

mongoose.connection.on("disconnected", () => {
  dbReady = false;
  console.warn("MongoDB disconnected");
  scheduleDbReconnect();
});

mongoose.connection.on("error", (error) => {
  dbReady = false;
  console.error("MongoDB connection error:", error.message);
});

app.use((err, req, res, next) => {
  console.error("Server Error:", err.stack);
  res.status(500).json({ error: err.message });
});

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  void connectDB();

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
  });
};

startServer().catch((error) => {
  dbReady = false;
  console.error("Startup Error:", error.message);
  process.exit(1);
});
