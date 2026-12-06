// Starts the API server (port 3000) and the Vite dev server together — works on Windows, Mac and Linux.
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const run = (cmd, args) => spawn(cmd, args, { cwd: root, stdio: "inherit", shell: process.platform === "win32" });

const server = run(process.execPath, ["server.js"]);
const vite = run("npx", ["vite"]);

const stop = () => { server.kill(); vite.kill(); };
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
server.on("exit", code => { if (code) { console.error("API server stopped"); vite.kill(); process.exit(code); } });
vite.on("exit", () => { server.kill(); process.exit(0); });
