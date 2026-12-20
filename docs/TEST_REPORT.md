# QA consolidation: product e59d025, QA baseline 36045a1

Windows, Node v22.24.0, installed Playwright Core and axe-core in ignored .tools; Edge 159 headless, Firefox and WebKit headless smoke. Existing local server http://127.0.0.1:8765/sky-cast/ was used. Live Stockholm and Tokyo Open-Meteo responses were HTTP 200 in the final functional run. Product paths index.html, css, js and assets matched e59d025 (`git diff --stat e59d025 -- index.html css js assets` produced no output). No visible browser or product edits. Earlier evidence remains in Git at 36045a1; the initial report described 50 unit passes, incomplete feature coverage, a 42px Photon target and unexplained live 503s.

| Item | Result and evidence |
| --- | --- |
| Unit | PASS: 54 passed, 0 failed, 0 skipped; [actual TAP](qa/unit-results.txt). |
| F1 current | PASS limited: fixture condition and values, live Tokyo temperature, feels-like, highs and lows checked against response. |
| F2 search | PASS limited: mocked empty, short, literal/no results, keyboard selection, cancellation, 429/503 and retry. A separate nonsense query was not rerun. |
| F3 location | PASS simulated granted, denied and unavailable after gesture; no pre-gesture request. Real browser permission UI not tested. |
| F4/F5 forecasts | PASS limited: 24 hourly and seven daily entries with fixture; not every value compared. |
| F6/F7 details | PASS limited: fixture widgets and live Tokyo wind, gusts, direction, humidity, pressure, UV and daily precipitation compared with raw fields. |
| F8 sunrise/sunset | PASS limited: live Tokyo raw timestamps formatted for Asia/Tokyo match displayed values; current local clock also checked. |
| F9 favorites | PASS simulated add/remove and reload persistence. |
| F10 units | PASS limited: fixture temperature conversion and persistence, no request in observed interval; remaining conversions not individually compared. |
| F11 charts | PASS limited: four selectors, arrow and End, mouse and synthetic touch pointer. |
| Failures and cache | PASS simulated stale offline cache, failed revalidation, retries and cancellation. Slow mocked requests cover ordering, not real network conditions. |
| Themes / motion | PASS limited: system light/dark changes, explicit override persistence and reduced-motion state. Not every animation or flash measured. |
| Responsive | PASS automated scope: 24 captures, 12 sizes and both themes, all fit viewport, no measured sub-44px targets or heuristic clipping hits. Earlier Photon target was 42×44; now 44×44. Visual review and excluded scrolling content remain unverified. [Matrix and screenshots](qa/MATRIX.md), [raw JSON](qa/browser-results.json). |
| Browser and network | PASS limited: matrix fixture runs report no console/page errors, failed requests/responses or CSP events; Firefox and WebKit initial-page smokes also clean. Live comparison observes localhost and Open-Meteo only, not every flow; earlier unexplained 503s remain unattributed. |
| Accessibility | PARTIAL: axe initial light 390×844 found zero violations but 65 color-contrast nodes incomplete. 35 Tab presses recorded; 34 element stops had focus-visible and a 3px outline; one body/browser stop did not. Search and chart keyboard actions passed; full walkthrough and screen-reader testing remain open. [JSON](qa/browser-results.json). |
| Contrast | PARTIAL, lead evidence: [A0 sampling](agents/contrast.md) reports 10,350 text runs passed on 892a846 across settled scenes and themes, excluding SVG axis text and many states. It is not A7 independent measurement or complete current-product proof. |
| Security and static HTML/CSS | PARTIAL: [independent audit](qa/STATIC_AUDIT.md) identifies matching CSP, landmark/focus/motion provisions, safe footer link attributes and no matches for searched unsafe sinks; automated string search and observed network flows are not exhaustive. |
| Performance | PARTIAL: lead's [Lighthouse 13.9.1](agents/performance.json) isolated gzip localhost mobile runs 10 and 11 on e59d025 scored 96, 61 requests each; only CSS and theme-init appear in the blocking list. Lead reports 363095 uncompressed bytes for JS/CSS/assets. Not rerun by A7. Headless animated rain frame sample: 180 intervals, mean 16.51 ms, median 7 ms, p95 13.9 ms, max 1381.8 ms, during concurrent QA; [raw sample](qa/frame-times.json). Neither result represents physical devices. |
| Other gates | NOT VERIFIED: full AA, complete visual clipping review, G6 current reviewer sign-off, G10 README review and G11 compliance are owned elsewhere. Do not infer release sign-off. |

[Functional results](qa/functional-results.json) contain individual assertions and raw live fields; [functional scope](qa/FUNCTIONAL.md) explains mocks and coverage. First final functional attempt had 14 passes and one failure: a reload assertion read the initial metric attribute before asynchronous restoration. The corrected test waits for restoration; the rerun recorded 15 passes and zero failures, live comparison pass. Matrix now waits for asynchronous landscape attachment before capture. The first run used the prior timing; final results and PNGs were regenerated after the correction.

## Commands and development tools

PowerShell, Git, ripgrep, Node, Playwright Core, Edge, Firefox, WebKit and axe-core were used. `$env:PLAYWRIGHT_BROWSERS_PATH="$PWD\.tools\browsers"; $env:TEMP="$PWD\.tools"; $env:TMP=$env:TEMP` set the requested environment. ` .\.tools\node\node.exe --test tests/unit` output was saved as UTF-8 to qa/unit-results.txt. ` .\.tools\node\node.exe tests/e2e/qa-functional.cjs` produced 15 PASS, 0 FAIL and live PASS. ` .\.tools\node\node.exe tests/e2e/qa-matrix.cjs` produced 24 screenshots, axe, keyboard and two browser smokes. ` .\.tools\node\node.exe tests/qa/frame-times.cjs` recorded 180 animation-frame intervals. Static search commands are in the audit. No Lighthouse rerun or dependency installation.

## Change requests and limitations

- Accessibility owners: complete contrast verification for axe's 65 incomplete nodes, SVG chart labels, popups and dynamic/animated states; conduct full keyboard and screen-reader checks. Reproduce with qa-matrix.cjs and inspect axe incomplete results. Expected: verified AA; actual: automated tool cannot decide.
- QA / product owners: manually inspect all viewport screenshots and scrolling text and test physical devices, real permissions and offline behavior. Expected: no clipping and usable controls; actual: heuristic and simulated evidence only.
- Lead / reviewer: verify current review verdict, README and compliance gates; this QA report cannot sign them off. Investigate historical 503s if they recur; their failing URLs were not retained, and final runs do not establish their cause.
