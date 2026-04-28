const http = require("http");
const path = require("path");
const { spawn } = require("child_process");

const rootDir = path.resolve(__dirname, "..");
// Call npm directly on Windows so env vars like BROWSER=none are not mangled by a shell wrapper.
const npmCommand = process.platform === "win32" ? "npm.cmd" : "npm";
const children = [];

const isUrlReady = (targetUrl) =>
  new Promise((resolve) => {
    const request = http.get(targetUrl, (response) => {
      response.resume();
      resolve(true);
    });

    request.on("error", () => resolve(false));
  });

const waitForUrl = (targetUrl, timeoutMs = 120000) =>
  new Promise((resolve, reject) => {
    const start = Date.now();

    const ping = () => {
      const request = http.get(targetUrl, (response) => {
        response.resume();
        resolve();
      });

      request.on("error", () => {
        if (Date.now() - start > timeoutMs) {
          reject(new Error(`Timed out waiting for ${targetUrl}`));
          return;
        }

        setTimeout(ping, 1000);
      });
    };

    ping();
  });

const runChild = (command, args, options = {}) => {
  const child = spawn(command, args, {
    cwd: rootDir,
    stdio: "inherit",
    ...options,
  });

  children.push(child);
  return child;
};

const shutdown = () => {
  while (children.length) {
    const child = children.pop();
    if (child && !child.killed) {
      child.kill();
    }
  }
};

process.on("SIGINT", () => {
  shutdown();
  process.exit(0);
});

process.on("SIGTERM", () => {
  shutdown();
  process.exit(0);
});

(async () => {
  try {
    const frontendReady = await isUrlReady("http://localhost:3000");
    const backendReady = await isUrlReady("http://localhost:5000");

    if (!frontendReady) {
      runChild(npmCommand, ["start"], {
        env: {
          ...process.env,
          BROWSER: "none",
        },
      });
    }

    if (!backendReady) {
      runChild(npmCommand, ["start"], {
        cwd: path.join(rootDir, "backend"),
      });
    }

    await Promise.all([waitForUrl("http://localhost:3000"), waitForUrl("http://localhost:5000")]);

    const electronProcess = runChild(npmCommand, ["run", "secure-browser"], {
      env: {
        ...process.env,
        ELECTRON_START_URL: "http://localhost:3000",
      },
    });

    electronProcess.on("exit", (code) => {
      shutdown();
      process.exit(code || 0);
    });
  } catch (error) {
    console.error(error.message);
    shutdown();
    process.exit(1);
  }
})();
