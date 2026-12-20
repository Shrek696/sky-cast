# Functional QA follow-up

## Scope and before/after

The initial report at `b7583ce` recorded an initial live forecast and cursory search, units and theme observations, but did not map F1-F11 or check raw data, location, favorites, failures, cancellation, offline cache or chart interactions. This follow-up replaces the functional script with independent, named checks. The final consolidated report and matrix are updated separately. The prior matrix's intermittent 503 response URLs were not recorded, so their origin remains unknown; the controlled 503 scenarios below test the app's response, not the cause of those historical errors.

Final run on product `b44f565`: 16 automated scenario checks passed, 0 failed, plus one live Tokyo comparison passed. Evidence, exact URLs, statuses, timestamps, CSP metadata, raw response fields, UI text and individual assertions are in [functional-results.json](functional-results.json). The script is [qa-functional.cjs](../../tests/e2e/qa-functional.cjs). An earlier A0 rerun falsely failed on raw UV 0.25 versus displayed 0.3; see [before and connectivity evidence](targeted-regression-results.json). The first A7 correction run also failed because the new degree symbols were corrupted in the test script; it exited 1 with 15 scenario passes, one scenario failure and a live failure. Both harness errors were corrected. Earlier development runs had harness errors: a wrong daily-row selector, ambiguous location-button selector, asynchronous media checks, offline browser navigation, an invalid mocked Photon payload and a test string encoding mistake. They were corrected before the final run and are not attributed to the product.

| Requirement | Evidence and scope |
| --- | --- |
| F1 current conditions | Stockholm fixture asserts city, temperature, condition and feels-like; live Tokyo compares temperature, feels-like, daily high and low to raw data. Condition shown was Dense drizzle for the live response, but the live WMO-to-label mapping was not independently asserted. |
| F2 search | Empty and one-character query, literal special characters/no result, autocomplete keyboard ArrowDown/Enter, delayed obsolete response, 429/503 and retry, all intercepted. The literal search is also a no-results test; no separate nonsense query was run in the final suite. |
| F3 location | Mock granted/denied/unavailable; no geolocation call before gesture. On welcome success, Tokyo heading receives focus. Photon and the weather response are intercepted. |
| F4 and F5 | Intercepted fixture renders 24 hourly items and seven daily rows. Individual values across the entire series were not independently compared. |
| F6 wind, humidity, pressure | Widget presence with fixture; live Tokyo wind speed, gusts, direction, humidity and pressure compared to raw fields. |
| F7 UV, precipitation | Widget presence with fixture; live Tokyo UV, daily precipitation amount and probability compared to rounded raw fields; a fixture also checks 0.25 UV and 1.25 mm precipitation. |
| F8 sunrise and sunset | Live Tokyo raw epoch times independently formatted with Asia/Tokyo match displayed 06:46 and 16:30. |
| F9 favorites | Add Stockholm, reload, remove, reload with intercepted API. |
| F10 units | Imperial toggle converts the fixture temperature, does not create a request in the observed interval, and persists across reload. Other converted measurements were not independently checked. |
| F11 chart | ArrowRight and End, mouse movement, synthetic touch pointerdown, and all four metric selectors. No physical touch device used. |

## Live comparison and network

In the final headless Edge run, the app requested the Stockholm example and then Tokyo from Open-Meteo. The raw fields, displayed values, actual response statuses, timestamps and CSP observations are recorded in [functional-results.json](functional-results.json). The Tokyo local clock, sunrise and sunset were checked using Asia/Tokyo; assertions cover the current and details regions, not every forecast row. The live raw UV was 0.25 and the exact UV widget value was 0.3; daily precipitation was 25 mm. Expected values are computed independently for each rendering format and compared to their specific elements. A separate intercepted fixture verifies negative temperature half ties (-2.5, -0.5 and -1.5), UV 0.25 and precipitation 1.25 mm. The scenario mocks and the live run have different scope.

## Error and interaction simulations

- Search 429 was attempted once before user retry; 503 twice before user retry, reflecting one automatic retry. Both showed a retry option. Forecast 429 with no cache showed an error and successfully retried after switching to a 200 fixture.
- A delayed older search result and a delayed London forecast did not replace newer results. The mocked Tokyo forecast uses the Stockholm raw fixture, so this checks request ordering, not Tokyo weather accuracy.
- An expired cached forecast remained visible with an offline message. Simulated restoration of connectivity and two intercepted 503 responses showed a retained-cache failure banner; clicking retry with a 200 fixture cleared it. Offline state was emulated through `navigator.onLine` and events so the local static server remained reachable, not by disconnecting a real device.
- System theme followed dynamic emulated light/dark changes; explicit Dark persisted. Emulated reduced motion and the Off setting changed the scene's reduced-motion state. This does not measure every animation or flashing behavior.

## Command and limitations

`.\.tools\node\node.exe tests/e2e/qa-functional.cjs` from the project root -> 16 PASS, 0 FAIL; live comparison PASS, exit 0, Edge 159.0.4402.55, Node v22.24.0, existing `http://127.0.0.1:8765/sky-cast/`, headless only. The optional `QA_REUSE_LIVE=1` environment variable reuses the preceding JSON's live evidence to reduce external requests during script development; the final run did not use it.

No product changes were made. This is not a full release sign-off: physical devices, real browser permission prompts, real offline hardware/network behavior, screen readers, other browser engines, complete value and conversion coverage, exhaustive accessible keyboard operation, and the separate matrix, security and performance gates remain outside this follow-up. The earlier unit run is recorded in unit-results.txt; it was not rerun in this targeted follow-up. The script now exits nonzero for a failed or unavailable live comparison even when all scenarios pass.

## Startup connectivity regression

The delayed-dashboard-import check simulated both connectivity directions. A0's recorded pre-fix e59d025 run failed both directions: offline to online made zero forecast calls and retained an offline banner; online to offline failed to show the offline banner. A0's b44f565 run and the A7 repeat each passed both directions: one fixture forecast, 24 hours, no page errors, and the correct banner state. The online-to-offline request had already started before the transition. [Before and after data](targeted-regression-results.json); [A0 original](../agents/connectivity.json). This is simulated connectivity, not a physical network change.

Command: `.\.tools\node\node.exe .tools/connectivity.cjs a7` -> exit 0, 2/2 directions passed on b44f565.
