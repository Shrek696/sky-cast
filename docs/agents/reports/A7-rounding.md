# A7-rounding · T3 task record

completed · codex · requested gpt-6.1-terra [{"id":"reasoningEffort","value":"high"}] · executedModel gpt-6.1-terra

## AGENT REPORT

1. **Agent / model and effort:** A7 QA test agent; GPT-6.1-Terra, high effort, as reported by the runtime and requested in the assignment.

2. **Summary:** Corrected the live assertions to compare independently formatted expected values with their specific rendered elements. The final run on product `b44f565` passed **16 scenarios and the live Tokyo comparison**. Raw Tokyo UV `0.25` correctly matched rendered `0.3`. The startup connectivity regression passed in both directions. The script now exits nonzero when the live comparison fails or is unavailable.

3. **Files created or modified:**

   - [qa-functional.cjs](../../../tests/e2e/qa-functional.cjs) — exact field comparisons, rounding regression and failure exit status.
   - [functional-results.json](../../../docs/qa/functional-results.json) — final functional and live-run evidence.
   - [FUNCTIONAL.md](../../../docs/qa/FUNCTIONAL.md) — corrected scope, results and connectivity follow-up.
   - [TEST_REPORT.md](../../../docs/TEST_REPORT.md) — revision-specific results and updated accessibility and review references.
   - [targeted-regression-results.json](../../../docs/qa/targeted-regression-results.json) — preserved earlier UV failure and connectivity before/after evidence.

4. **Deviations from architecture:** None within the assigned QA scope.

5. **Change requests for other owners:** Continue accessibility verification beyond the sampled states, including full keyboard and screen-reader testing, dynamic states and popups. Complete the closing compliance and release gates.

6. **Checks actually run:**

   - `.\.tools\node\node.exe tests/e2e/qa-functional.cjs` with the requested environment → **exit 0; 16 PASS, 0 FAIL; live PASS**. Stockholm and Tokyo responses were HTTP 200. The fixture also verified `-2.5 → -3°`, `-0.5 → -1°`, UV `0.25 → 0.3`, and precipitation `1.25 → 1.3 mm`.
   - The first A7 correction run → **exit 1; 15 scenario passes, one scenario failure and live failure**, caused by corrupted degree symbols in the new test code. Corrected before the final run.
   - `.\.tools\node\node.exe .tools/connectivity.cjs a7` → **exit 0; 2/2 directions passed**. A0’s recorded pre-fix `e59d025` run failed both directions; A0’s and A7’s `b44f565` runs passed both.
   - `git diff --check` on the assigned paths → exit 0, with Git line-ending warnings only. An additional byte check confirmed UTF-8 and no trailing whitespace in all five files, including the new untracked evidence file.

7. **Not done / not verified:** The matrix, screenshots, axe and unit suite were not rerun in this targeted follow-up. Matrix and axe evidence remain from `e59d025`. Physical devices, real connectivity changes, permission prompts, screen readers and complete value/conversion coverage remain unverified.

8. **Known issues and risks:** Axe still classifies 65 contrast nodes as incomplete; A0 separately measured all 65 in one state, with a minimum ratio of 7.283. Those measurements and the recorded keyboard sequences do not establish complete WCAG coverage. The earlier unexplained 503s remain unattributed.
