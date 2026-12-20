# A7-matrix · T3 task record

completed · codex · requested gpt-6.1-terra [{"id":"reasoningEffort","value":"high"}] · executedModel gpt-6.1-terra

AGENT REPORT

1. **Agent / model and effort**

   A7 QA test sub-agent; GPT-6.1-Terra, high reasoning effort.

2. **Summary**

   The fixture-based initial-page re-run completed for 12 viewport sizes in light and dark themes. All 24 captures had the expected hourly and daily data, fit the viewport, and had no measured targets below 44 × 44 CSS pixels. No clipping was detected by the stated heuristic.

   The system theme changed light → dark → light as expected. Firefox and WebKit initial-page smoke checks completed. Axe found no violations, but contrast for 65 nodes requires further review.

   No console errors, failed requests or responses, or CSP events were recorded in the 24 fixture runs. The earlier live 503 responses remain unexplained.

3. **Files created or modified**

   - [qa-matrix.cjs](../../../tests/e2e/qa-matrix.cjs) — deterministic matrix, browser smoke, network, CSP, keyboard and axe checks.
   - [browser-results.json](../../../docs/qa/browser-results.json) — detailed measurements and observations.
   - [MATRIX.md](../../../docs/qa/MATRIX.md) — before/after comparison, commands, limitations and links to every screenshot.
   - The following 24 rendered-app screenshots were updated, one for each theme and viewport:

     | Viewport | Light | Dark |
     |---|---|---|
     | 320 × 568 | [PNG](../../../docs/qa/light-320x568.png) | [PNG](../../../docs/qa/dark-320x568.png) |
     | 360 × 800 | [PNG](../../../docs/qa/light-360x800.png) | [PNG](../../../docs/qa/dark-360x800.png) |
     | 375 × 667 | [PNG](../../../docs/qa/light-375x667.png) | [PNG](../../../docs/qa/dark-375x667.png) |
     | 390 × 844 | [PNG](../../../docs/qa/light-390x844.png) | [PNG](../../../docs/qa/dark-390x844.png) |
     | 414 × 896 | [PNG](../../../docs/qa/light-414x896.png) | [PNG](../../../docs/qa/dark-414x896.png) |
     | 768 × 1024 | [PNG](../../../docs/qa/light-768x1024.png) | [PNG](../../../docs/qa/dark-768x1024.png) |
     | 820 × 1180 | [PNG](../../../docs/qa/light-820x1180.png) | [PNG](../../../docs/qa/dark-820x1180.png) |
     | 1024 × 768 | [PNG](../../../docs/qa/light-1024x768.png) | [PNG](../../../docs/qa/dark-1024x768.png) |
     | 1280 × 800 | [PNG](../../../docs/qa/light-1280x800.png) | [PNG](../../../docs/qa/dark-1280x800.png) |
     | 1440 × 900 | [PNG](../../../docs/qa/light-1440x900.png) | [PNG](../../../docs/qa/dark-1440x900.png) |
     | 1920 × 1080 | [PNG](../../../docs/qa/light-1920x1080.png) | [PNG](../../../docs/qa/dark-1920x1080.png) |
     | 844 × 390 | [PNG](../../../docs/qa/light-844x390.png) | [PNG](../../../docs/qa/dark-844x390.png) |

4. **Deviations from architecture**

   No product-code changes. The requested narrower re-run did not include the full A7 functional, performance or unit-test scope.

5. **Change requests for other owners**

   - Accessibility owner: verify text contrast manually across scene tones; axe marked 65 nodes as needing review.
   - QA or API owner: investigate the earlier live 503 responses if they recur. The deterministic re-run cannot identify their source.

6. **Checks actually run**

   - `.\.tools\node\node.exe tests/e2e/qa-matrix.cjs`, with `PLAYWRIGHT_BROWSERS_PATH` set to `.tools\browsers` → completed 24 captures, system-theme transition, axe and keyboard observations, and Firefox/WebKit smoke checks.
   - `.\.tools\node\node.exe --check tests/e2e/qa-matrix.cjs` → passed.
   - Unsafe-sink `rg` search documented in [MATRIX.md](../../../docs/qa/MATRIX.md) → no matches; this is a limited static search.
   - Read the previous browser results from commit `b7583ce` for the before/after comparison.

7. **Not done / not verified**

   Full keyboard interaction, screen-reader use, physical devices, exhaustive visual inspection, contrast across all scene tones, live API reliability and functional flows were outside this re-run. The clipping heuristic excludes the deliberate hourly strip and cannot detect every overlap or SVG clipping issue.

8. **Known issues and risks**

   Product files were being modified concurrently in the shared working tree. The results therefore describe the observed working tree during the run, rather than a frozen product revision. The original evidence remains available in commit `b7583ce`; `docs/TEST_REPORT.md` was not edited.
