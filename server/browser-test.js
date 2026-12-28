import { spawn } from "node:child_process";
import { once } from "node:events";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";
const cwd = fileURLToPath(new URL(".", import.meta.url));
const port = "4408";
const base = "http://localhost:" + port;
const env = {
  ...process.env,
  NODE_ENV: "test",
  PORT: port,
  CLIENT_URL: base,
  SMOKE_URL: base,
  ADMIN_UIDS: "",
  RAZORPAY_KEY_ID: "",
  RAZORPAY_KEY_SECRET: "",
};
function run(name) {
  return spawn(process.execPath, [name], { cwd, env, stdio: "inherit" });
}
const api = run("preview.js");
try {
  for (let i = 0; i < 120; i++) {
    if (api.exitCode !== null) throw Error("Preview exited before startup");
    try {
      if ((await fetch(base + "/health")).ok) break;
    } catch {}
    await delay(500);
  }
  assert.equal((await (await fetch(base + "/api/demo")).json()).enabled, true);
  for (const script of ["smoke.js", "journey.js"]) {
    const [code] = await once(run(script), "exit");
    assert.equal(code, 0, script + " failed");
  }
} finally {
  api.kill();
}
