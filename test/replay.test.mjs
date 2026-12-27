import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const page = readFileSync(new URL("../site/replay/index.html", import.meta.url), "utf8");
const capture = page.match(/<script type="application\/json" id="capture">([\s\S]*?)<\/script>/)[1];

test("replay keeps the three recorded Guard decisions and their shared baseline", () => {
  const { cases } = JSON.parse(capture);
  assert.deepEqual(cases.map(c => c.kind), ["wording", "schema", "restart"]);
  assert.deepEqual(cases.map(c => c.event.action), ["warn", "block", "block"]);
  for (const { sessions, kind, pin } of cases) {
    assert.equal(pin.current_hash, cases[0].pin.current_hash);
    assert.deepEqual(sessions[0].wire[4], cases[0].sessions[0].wire[4]);
    assert.equal(sessions.length, kind === "restart" ? 2 : 1);
    const { wire, emitted } = sessions.at(-1);
    assert.equal(wire.at(-3).message.method, "notifications/tools/list_changed");
    assert.equal(wire.at(-2).message.method, "tools/list");
    const reply = wire.at(-1).message;
    if (kind === "wording") {
      assert.deepEqual(reply, emitted.at(-1));
    } else {
      assert.equal(emitted.at(-1).result.tools[0].inputSchema.properties.units.type, "string");
      assert.equal(reply.error.code, -32099);
      assert.equal(reply.result, undefined);
    }
  }
});

test("replay keeps traces inert with warnings before both command displays", () => {
  assert.doesNotMatch(capture, /<|file:\/\/|\/(?:Users|home|private|tmp)\//);
  assert.match(page, /default-src 'none'; script-src 'self'; style-src 'self'/);
  for (const id of ["frame", "raw"]) {
    assert.ok(page.includes(`id="${id}Warning"`));
    assert.ok(page.indexOf(`id="${id}Warning"`) < page.indexOf(`id="${id}"`));
  }
});
