import test from "node:test";
import assert from "node:assert/strict";
import { executeFunctionCalls, resolveDirectAppTask } from "../src/agent.js";

test("resolves clear single-app launch requests", () => {
  assert.equal(resolveDirectAppTask("Open Calculator on Windows."), "calculator");
  assert.equal(resolveDirectAppTask("Please launch the file explorer app"), "explorer");
  assert.equal(resolveDirectAppTask("start mspaint"), "paint");
});

test("does not bypass Gemini for ambiguous or multi-step requests", () => {
  assert.equal(resolveDirectAppTask("Open Calculator and calculate 2 + 2"), null);
  assert.equal(resolveDirectAppTask("Can you open Calculator?"), null);
  assert.equal(resolveDirectAppTask("Open the calculator website"), null);
});

test("runs independent app launches concurrently and keeps failures in the result batch", async () => {
  let active = 0;
  let maxActive = 0;
  const calls = [
    { id: "1", name: "windows_open_app", arguments: { app: "calculator" } },
    { id: "2", name: "windows_open_app", arguments: { app: "notepad" } }
  ];

  const results = await executeFunctionCalls(calls, async (_name, args) => {
    active += 1;
    maxActive = Math.max(maxActive, active);
    await new Promise(resolve => setTimeout(resolve, 10));
    active -= 1;
    if (args.app === "notepad") throw new Error("Launch failed");
    return { message: "Opened calculator" };
  });

  assert.equal(maxActive, 2);
  assert.deepEqual(results.map(result => result.action.ok), [true, false]);
  assert.equal(results[1].functionResult.result.error, "Launch failed");
});

test("keeps browser tool calls sequential because they share one page", async () => {
  let active = 0;
  let maxActive = 0;
  const calls = [
    { id: "1", name: "browser_open", arguments: { url: "https://example.com" } },
    { id: "2", name: "browser_read_page", arguments: {} }
  ];

  await executeFunctionCalls(calls, async () => {
    active += 1;
    maxActive = Math.max(maxActive, active);
    await new Promise(resolve => setTimeout(resolve, 10));
    active -= 1;
    return { title: "Example", url: "https://example.com" };
  });

  assert.equal(maxActive, 1);
});
