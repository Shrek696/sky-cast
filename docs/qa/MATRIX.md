# Initial-page layout and browser matrix re-run

## Scope and method

Re-run against the working tree based on `b7583ce4a56a6c6ca2a45194aab6cf6601a7933a`; product files were concurrently modified by other work, so the results do not identify a frozen product revision. Existing historical June/December evidence remains in commit `b7583ce`; this document does not replace `docs/TEST_REPORT.md`.

Node v22.24.0, Playwright Core, Microsoft Edge Chromium headless, and headless Playwright Firefox/WebKit on Windows. The existing server at `http://127.0.0.1:8765/sky-cast/` was used. `tests/fixtures/open-meteo-stockholm.json` was fulfilled for the forecast URL via routing, and Date was frozen at the fixture's current time. Other external requests were blocked and recorded; this is not a live-service reliability test. The browser CSP was not bypassed. Axe was installed with `addInitScript` in a separate context.

Each capture asserts 24 `.sc-hourly__time` elements and seven `.sc-ranges__row` elements, no hourly loading rows and no visible banner; it waits 1.2 seconds after data readiness (the scene transition is 750 ms) and two animation frames. Captures are actual full-page renderings with `clear-day` for light and `rain-night` for dark. The text clipping heuristic checks text rectangles against hidden/clip ancestors, excluding screen-reader-only content, scenery, and the deliberately scrolling hourly strip. The raw overflow observations also include visible overflow, SVG elements and intentionally hidden screen-reader text; those entries are not automatically defects. This is not a substitute for a complete visual review.

## Before / after

| Check | Before: `b7583ce` report and recorded live run | After: current fixture run |
|---|---|---|
| Document width | 24/24 fit viewport | 24/24 fit viewport |
| Targets | Photon link 42 × 44 CSS px in all 24 | 0 measured visible button/link/input/select/textarea/role-button targets below 44 × 44; Photon 44 × 44 in all 24 |
| Clipped text | Not systematically assessed | 0 heuristic clipping hits outside the exclusions in all 24; visual/manual review remains needed |
| Data in screenshots | 1.8 s wait, loading/error states possible | All 24 passed data, loading-row and banner checks before capture |
| Theme | Fresh light/dark contexts resolved; dynamic changes untested | 24/24 matched requested system theme; one light → dark → light system transition resolved correctly |
| Console / network | Three light sizes each recorded two 503 console messages; failed URL unknown | 0 console errors, page errors, failed requests/responses or CSP events across the 24 captures. Hosts observed: `127.0.0.1:8765`, `api.open-meteo.com` (forecast intercepted). This does not explain the earlier live 503s. |
| Axe | 0 violations, 390 × 844 light, CSP bypassed for injection | 0 violations, same size/theme with normal CSP; contrast incomplete for 65 nodes and requires manual verification |
| Keyboard | First 18 Tab targets logged | 35 Tab presses recorded; all 34 focused elements other than the intervening browser/body stop matched `:focus-visible` with a solid 3 px computed outline. This is an observation, not a full keyboard interaction or visual focus audit. |
| Firefox / WebKit | Title and body only | Both initial-page smoke tests loaded 24 hours and seven days at 390 × 844; width fit, no small target or heuristic text clip, no recorded console/page errors, failed requests/responses or CSP events. |

Raw per-viewport measurements, URLs, response failures, focus sequence, axe results and browser smoke results: [browser-results.json](browser-results.json). The displayed host inventory covers only this initial page, with external network blocked except the fulfilled fixture, and does not establish a full security audit. An unsafe-sink string search returned no matches; indirect or unsearched cases remain possible.

## Screenshots

| Viewport | Light | Dark |
|---|---|---|
| 320 × 568 | [PNG](light-320x568.png) | [PNG](dark-320x568.png) |
| 360 × 800 | [PNG](light-360x800.png) | [PNG](dark-360x800.png) |
| 375 × 667 | [PNG](light-375x667.png) | [PNG](dark-375x667.png) |
| 390 × 844 | [PNG](light-390x844.png) | [PNG](dark-390x844.png) |
| 414 × 896 | [PNG](light-414x896.png) | [PNG](dark-414x896.png) |
| 768 × 1024 | [PNG](light-768x1024.png) | [PNG](dark-768x1024.png) |
| 820 × 1180 | [PNG](light-820x1180.png) | [PNG](dark-820x1180.png) |
| 1024 × 768 | [PNG](light-1024x768.png) | [PNG](dark-1024x768.png) |
| 1280 × 800 | [PNG](light-1280x800.png) | [PNG](dark-1280x800.png) |
| 1440 × 900 | [PNG](light-1440x900.png) | [PNG](dark-1440x900.png) |
| 1920 × 1080 | [PNG](light-1920x1080.png) | [PNG](dark-1920x1080.png) |
| 844 × 390 | [PNG](light-844x390.png) | [PNG](dark-844x390.png) |

## Commands and limitations

```powershell
$env:PLAYWRIGHT_BROWSERS_PATH = "$PWD\.tools\browsers"
.\.tools\node\node.exe tests/e2e/qa-matrix.cjs
rg -n 'innerHTML|outerHTML|insertAdjacentHTML|document\.write|\beval\s*\(|new\s+Function|on(click|load|error)\s*=' index.html js css
git show b7583ce:docs/qa/browser-results.json
```

Matrix command completed with 24 captures, one axe/keyboard context, system transition and two browser smokes. `rg` returned exit 1, no matches. Initial-page scope only: functional flows, screen readers, physical devices, all scene tones, exhaustive color contrast, full visual inspection and live API behavior were not verified. The automated heuristic does not detect every overlap, ellipsis, SVG text clipping, occlusion or clipping within the excluded hourly strip. Screenshots are evidence, not design approval.
