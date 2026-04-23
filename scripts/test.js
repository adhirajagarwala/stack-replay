import assert from "node:assert/strict";
import test from "node:test";
import { createSnapshot } from "../src/capture.js";
import { diffSnapshots } from "../src/diff.js";

test("createSnapshot captures expected shape", () => {
  const snapshot = createSnapshot({ cwd: "/tmp/demo", env: { NODE_ENV: "test", SHELL: "/bin/zsh" } });
  assert.equal(snapshot.cwd, "/tmp/demo");
  assert.equal(snapshot.envSummary.NODE_ENV, "test");
  assert.ok(snapshot.nodeVersion.startsWith("v"));
});

test("diffSnapshots reports changed keys", () => {
  const diff = diffSnapshots({ platform: "darwin", nodeVersion: "v1" }, { platform: "linux", nodeVersion: "v1" });
  assert.equal(diff.changed, true);
  assert.equal(diff.changes[0].key, "platform");
});
