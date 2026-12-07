import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

test("the playground restricts resources to its own origin", () => {
  const html = readFileSync(new URL("../site/index.html", import.meta.url), "utf8");
  const head = html.replace(/<!--[\s\S]*?-->/g, "").match(/<head\b[^>]*>([\s\S]*?)<\/head>/i)?.[1];
  assert.ok(head, "missing document head");
  const policies = [...head.matchAll(/<meta\s+http-equiv="Content-Security-Policy"\s+content="([^"]+)"\s*\/?>/gi)];
  assert.equal(policies.length, 1);
  const directives = policies[0][1].split(";").map(value => value.trim()).filter(Boolean);
  assert.deepEqual(directives.sort(), ["base-uri 'none'", "default-src 'self'", "form-action 'none'"]);
  const firstResource = head.search(/<(?:link|script|img)\b/i);
  assert.ok(firstResource === -1 || head.indexOf(policies[0][0]) < firstResource);
});
