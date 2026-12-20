# QA report — commit 892a8465913f64fe43fbee50ed34173c26a97ce3

## Environment and method
Windows, Node v22.24.0, Playwright Core from ignored .tools, Microsoft Edge Chromium headless; Playwright Firefox and WebKit headless smoke. Server http://127.0.0.1:8765/sky-cast/ was already running and was left running. Host Open-Meteo request returned HTTP 200. Tests used live services; no mocked functional runs were performed. Network and asynchronous API behavior can vary. Screenshots are actual full-page captures, not visual approval. Browser results: [JSON](qa/browser-results.json); functional results: [JSON](qa/functional-results.json); unit output: [TAP](qa/unit-results.txt). Scripts: [matrix](../tests/e2e/qa-matrix.cjs), [functional](../tests/e2e/qa-functional.cjs).

## Results

| Check | Result | Evidence / qualification |
|---|---|---|
| Unit suite | PASS | [TAP](qa/unit-results.txt): 50 passed, 0 failed. |
| Initial live forecast | PASS | [functional JSON](qa/functional-results.json) records Stockholm example, readings and 24 hours. Does not compare raw API. |
| Search | PARTIAL | Live Stockholm returns results, nonsense and literal `<script>` return no results; one-character query prompts for two characters. [JSON](qa/functional-results.json). Empty, selection, 429 and failure not tested. |
| Units and theme persistence | PASS (limited) | °F and dark selected and retained across reload; [JSON](qa/functional-results.json). Light/dark system emulation resolves on fresh contexts in [matrix JSON](qa/browser-results.json); dynamic system change not tested. |
| Responsive | PARTIAL / FAIL target check | 24 captures; scrollWidth equals innerWidth for all 12 sizes in both themes. Photon footer link measured 42 × 44 CSS px at 320px and appears as the single sub-44 target in every run; spacing exception not assessed. Clipped text was not systematically assessed. [results](qa/browser-results.json), [screenshots](qa/). |
| Accessibility | PARTIAL | axe returned zero violations in 390×844 light initial state; CSP bypass was enabled only for this instrumented context to inject axe. First 18 Tab targets logged, but no end-to-end keyboard assertions, focus visibility review or complete contrast measurements. [JSON](qa/browser-results.json). |
| Browser smoke | PARTIAL | Firefox and WebKit initial page title and body captured, not complete functional or console testing. [JSON](qa/browser-results.json). |
| Console/network | FAIL clean-console gate | Chromium live 1024, 1280 and 1440 light runs recorded two 503 resource errors each; other matrix entries recorded no console or page errors. Source of 503 was not captured, so attribution is unknown. Initial-page observed hosts were localhost and api.open-meteo.com only; other flows not inventoried. [JSON](qa/browser-results.json). No explicit securitypolicyviolation listener was installed. |
| Static security review | PARTIAL | index CSP matches architecture text, external footer links use noopener noreferrer. `rg -n 'innerHTML\|outerHTML\|insertAdjacentHTML\|eval\(\|document\.write\|https?://' index.html js css` found no matching unsafe sinks, but this is not a complete security audit. CSS tokens use translucent surfaces: background-dependent contrast is unverified. |
| Asset size | PASS (limited) | PowerShell recursive measure for js, css and assets: 357,837 bytes uncompressed, below 400 KB. HTML excluded; no transfer-size measurement. |
| F1–F11 and remaining quality gates | NOT VERIFIED | Feature definitions were not found in repository docs. Geolocation granted/denied/unavailable, favorites, offline, stale cache, slow network, API error simulations, Tokyo/raw data comparison, reduced motion, complete contrast, Lighthouse and frame timing were not run. Reviewer verdict, README and compliance audit belong to other owners. |

## Screenshot matrix
All sizes: 320×568, 360×800, 375×667, 390×844, 414×896, 768×1024, 820×1180, 1024×768, 1280×800, 1440×900, 1920×1080, 844×390. Files named `light-WxH.png` and `dark-WxH.png` in [qa](qa/). Light uses clear-day, dark uses rain-night. The 390×844 light capture used CSP bypass for axe instrumentation; other captures used normal CSP. All use live network and capture after 1.8 seconds; some may show loading or error states.

## Change requests and risks

1. A2, footer styling: at 320×568, Photon link bounding box is 42×44 CSS px; architecture calls for 44 px minimum targets. Reproduce using `qa-matrix.cjs`, inspect spacing and enlarge target if needed.
2. A1/A5, live request resilience: investigate intermittent 503 errors in three matrix runs, identify failing request and confirm appropriate error/retained-cache experience. No claim is made that the app caused the service errors.
3. QA follow-up: complete the missing scenarios and full accessibility and performance gates before release. The current report does not establish sign-off.

## Commands

- `.\.tools\node\node.exe --test tests/unit` — 50 pass, 0 fail.
- `$env:PLAYWRIGHT_BROWSERS_PATH = "$PWD\.tools\browsers"; .\.tools\node\node.exe tests/e2e/qa-matrix.cjs` — completed 24 captures, axe and two browser smokes. Earlier run stopped at axe injection due to CSP and was rerun with bypass only for that context.
- `.\.tools\node\node.exe tests/e2e/qa-functional.cjs` — completed live initial/search/settings observations.
- `Get-ChildItem js,css,assets -Recurse -File | Measure-Object -Property Length -Sum` — 357837 bytes.

No product files were changed. Evidence is a single run, not a before/after comparison. Screen-reader use and real devices were not tested.
