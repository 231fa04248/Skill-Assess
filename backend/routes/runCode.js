const express = require("express");
const router = express.Router();
const { exec } = require("child_process");
const fs = require("fs");
const path = require("path");

// Temporary folder to store code files
const tempDir = path.join(__dirname, "../temp");

// Ensure temp folder exists
if (!fs.existsSync(tempDir)) {
  fs.mkdirSync(tempDir);
}

// ================= RUN CODE =================
router.post("/", async (req, res) => {
  const { code, language, input } = req.body;

  if (!code) {
    return res.json({ output: "❌ No code provided" });
  }

  const fileId = Date.now();
  let filePath = "";
  let command = "";

  try {
    // ================= LANGUAGE HANDLING =================

    // 🐍 PYTHON
    if (language === "python") {
      filePath = path.join(tempDir, `${fileId}.py`);
      fs.writeFileSync(filePath, code);

      command = `python "${filePath}"`;
    }

    // ⚡ C++
    else if (language === "cpp") {
      const cppPath = path.join(tempDir, `${fileId}.cpp`);
      const exePath = path.join(tempDir, `${fileId}.exe`);

      fs.writeFileSync(cppPath, code);

      command = `g++ "${cppPath}" -o "${exePath}" && "${exePath}"`;
    }

    // ☕ JAVA
    else if (language === "java") {
      const javaPath = path.join(tempDir, `Main.java`);

      fs.writeFileSync(javaPath, code);

      command = `javac "${javaPath}" && java -cp "${tempDir}" Main`;
    }

    // 🟨 JAVASCRIPT (Node)
    else if (language === "javascript") {
      filePath = path.join(tempDir, `${fileId}.js`);
      fs.writeFileSync(filePath, code);

      command = `node "${filePath}"`;
    }

    else {
      return res.json({ output: "❌ Unsupported language" });
    }

    // ================= EXECUTE =================
    const process = exec(command, { timeout: 5000 }, (error, stdout, stderr) => {
      // Cleanup files
      try {
        if (filePath && fs.existsSync(filePath)) fs.unlinkSync(filePath);
      } catch {}

      if (error) {
        return res.json({
          output: stderr || error.message || "Execution Error",
        });
      }

      if (stderr) {
        return res.json({ output: stderr });
      }

      res.json({ output: stdout || "✅ Code executed successfully" });
    });

    // ================= INPUT =================
    if (input) {
      process.stdin.write(input);
      process.stdin.end();
    }
  } catch (err) {
    res.json({ output: "❌ Server Error" });
  }
});

module.exports = router;