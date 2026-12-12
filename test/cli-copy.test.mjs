import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { test } from "node:test";

// Exercise the real input and clipboard handlers without a browser or network.
const elements = new Map();
function element() {
  return {
    value: "", appendChild() {}, replaceChildren() {}, setAttribute() {},
    addEventListener(event, listener) { this[event] = listener; },
  };
}
globalThis.document = {
  createElement: element,
  createTextNode: String,
  getElementById(id) {
    if (id === "case-context") return null;
    if (!elements.has(id)) elements.set(id, element());
    return elements.get(id);
  },
};
globalThis.location = { hash: "" };
globalThis.fetch = async url => ({ json: async () => url === "corpus.json" ? [] : {
  package: "@getmcpm/cli", version: "0.54.8", tag: "v0.54.8", commit: "fixture",
} });
let copied;
Object.defineProperty(navigator, "clipboard", { value: { writeText(text) { copied = text; } } });
await import("../site/app.js");

test("Copy uses the current input before the inspection debounce fires", async () => {
  const input = elements.get("frame-input");
  input.value = '{"id":42}';
  input.input();
  await elements.get("copy-cli-btn").click();
  assert.match(copied, /42/);
  assert.equal(copied, elements.get("cli-block").textContent);
});

test("the CLI example sends the entire input as data to the pinned command", async () => {
  const input = elements.get("frame-input");
  for (const text of ['{}\nEOF\n{}', "", '{"text":"it’s 100% \'quoted\' \\n 雪"}', '{}\n\u0000\u001b\n{}\n']) {
    input.value = text;
    elements.get("inspect-btn").click();
    await elements.get("copy-cli-btn").click();
    assert.match(copied, /^[ -~]+$/);
    // Stub npx. No package fetch or guard process is needed to verify stdin.
    const result = spawnSync("sh", ["-s"], {
      input: `npx() { [ "$*" = "--yes @getmcpm/cli@0.54.8 guard inspect --json" ] || exit 1; cat; }\n${copied}\n`,
      encoding: "utf8",
    });
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stdout, text);
  }
});
