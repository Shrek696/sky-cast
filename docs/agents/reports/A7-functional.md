# A7-functional · T3 task record

completed · codex · requested gpt-6.1-terra [{"id":"reasoningEffort","value":"high"}] · executedModel gpt-6.1-terra

## AGENT REPORT

1. **Agent / model and effort:** Codex, `gpt-6.1-terra`, high reasoning effort.

2. **Summary:** The functional follow-up completed with **15 automated scenarios passing and no failures**, plus a successful live Tokyo forecast comparison. The suite covers F1–F11 to the extent described in the report, including simulated failures, cancellation, location, persistence and chart interaction. It does not establish full release sign-off.

3. **Files created or modified:**
   - [qa-functional.cjs](../../../tests/e2e/qa-functional.cjs) — readable headless functional checks.
   - [functional-results.json](../../../docs/qa/functional-results.json) — run results, live response fields, request URLs and statuses, UI text and CSP observations.
   - [FUNCTIONAL.md](../../../docs/qa/FUNCTIONAL.md) — before/after coverage, evidence and limitations.

4. **Deviations from architecture:** None within the assigned functional scope. The requested scope excluded the separate matrix, performance and other QA work.

5. **Change requests for other owners:** No product defect was established by this run. The earlier matrix’s intermittent 503 responses still cannot be attributed because their URLs were not captured; the intercepted 503 tests verified retry and retained-cache behavior but do not identify the historical cause.

6. **Checks run:**
   `.\.tools\node\node.exe tests/e2e/qa-functional.cjs` → **15 PASS, 0 FAIL; live comparison PASS**, using Node v22.24.0 and headless Edge 159.0.4402.55. The live Stockholm and Tokyo requests returned HTTP 200, with no observed failed requests or CSP violations in that run. Tokyo’s displayed local clock, sunrise, sunset and selected weather measurements matched the captured raw response.

7. **Not done / not verified:** Unit tests were not rerun in this follow-up. Physical touch, real permission prompts, a real network disconnection, screen readers and other browser engines were not tested. Individual values across every hourly and daily row, all unit conversions, and complete keyboard and animation behavior were not independently checked. The responsive, security, accessibility and performance gates remain separate.

8. **Known issues and risks:** Most interaction and error scenarios use intercepted responses. Offline state was emulated through browser properties and events, and touch was a synthetic pointer event. The functional results should therefore be read with the qualifications in [FUNCTIONAL.md](../../../docs/qa/FUNCTIONAL.md).
