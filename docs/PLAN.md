# PLAN — `getmcpm/guard-playground` (PoC)

**Decided 2026-09-09 (Fable).** A static, zero-backend web page that runs mcpm's real
stateless guard engine in the visitor's browser: paste an MCP JSON-RPC frame, see the
verdict, the findings, and the OWASP MCP Top 10 pin. Preloaded with the mcp-guardbench
corpus so the Deadbugz frames are one click away. Nothing pasted leaves the tab.

## Why this and not something else

The plan of record (vault: "Plan 2026-09-08 — five weeks to the kill review") found the
project has **zero exposure** — never announced anywhere — and that the one action that
can move three of four kill cells is a single distribution event anchored on the Deadbugz
reproducible test. Its stated bar for the anchor is "something a reader can run in five
minutes". A playground makes that thirty seconds and no install, and every reader who
tries to break it in the comments is inbound (a kill cell) plus a candidate corpus case.
It is the headroom lesson applied ("visible value", "guard output that shows what it
caught matters") without a new detector, a backend, telemetry or a competing static
scanner — all of which the plan forbids.

Considered and not chosen: a registry-wide trust index site (the 2026-07-12 sweep found
registry metadata is the wrong surface, 152/152 FPs; public per-server verdicts would
burn credibility); a PR-comment audit Action (needs org adoption, which needs exposure
first, and a `scan a config file` cli feature that does not exist); `mcpm scan <dir>` for
skills (explicitly gated behind the kill review's KILL branch).

## Doctrine constraints (each is a hard requirement)

1. Keep pasted frames in the browser. At runtime, fetch only same-origin JSON. [The page policy test](../test/page-policy.test.mjs) checks the CSP declaration and its position in the shipped HTML.
2. [The drift check](../scripts/check-engine.mjs) compares the committed engine to the pinned source. [The parity test](../test/parity.test.mjs) compares its verdicts with the published CLI.
3. **A demo, not a score.** The page never publishes recall/FP numbers; it links to
   mcp-guardbench for scores. Copy on the page (use these sentences, they are checked
   for truth): "Runs entirely in your browser. Nothing you paste leaves this tab — there
   is no server, no analytics, no telemetry." · "Engine: the stateless detector set from
   @getmcpm/cli vX (commit abc1234), built from the tag. Single-frame verdicts with the
   catalog's default actions; no local policy applied. The same-session pin/drift
   defense — the part that catches a Deadbugz-style flip — needs the relay (`mcpm guard
   enable`) and is not in this page." · "This page is a demo, not a score. Scores come
   from mcp-guardbench, where every guard runs through its own published CLI."
4. **Untrusted input everywhere.** Pasted frames and corpus text are attacker-controlled.
   Render every string with `textContent` (never `innerHTML` / `insertAdjacentHTML` /
   `outerHTML`); a test greps `site/app.js` for those and fails if present. JSON parsing
   of a frame with `__proto__` keys must not throw or pollute (JSON.parse creates own
   properties; do not spread-copy into `{}` before inspecting — pass the parsed object
   straight to `inspectFrame`).

## Implemented checks

The [Buffer comparison](../test/buffer-shim.test.mjs) and [frame parsing suite](../test/ndjson.test.mjs) cover browser compatibility. [Lock integrity](../test/lock-integrity.test.mjs) checks the tag against the pinned commit. The [README](../README.md) covers the current build and re-pinning procedure.
