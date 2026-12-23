import test from "node:test";
import assert from "node:assert/strict";
import { resolveDirectAppTask } from "../src/agent.js";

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
