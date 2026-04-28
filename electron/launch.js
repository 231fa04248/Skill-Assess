const path = require("path");
const { spawn } = require("child_process");

const electronBinary = require("electron");
const appRoot = path.resolve(__dirname, "..");
const args = process.argv.slice(2);

const env = { ...process.env };
delete env.ELECTRON_RUN_AS_NODE;

const child = spawn(electronBinary, [appRoot, ...args], {
  cwd: appRoot,
  stdio: "inherit",
  env,
});

child.on("exit", (code) => {
  process.exit(code || 0);
});
