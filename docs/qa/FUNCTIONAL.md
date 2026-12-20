# Functional QA follow-up

## Scope and before/after

The initial [test report](../TEST_REPORT.md) recorded an initial live forecast and cursory search, units and theme observations, but did not map F1-F11 or check raw data, location, favorites, failures, cancellation, offline cache or chart interactions. This follow-up replaces the functional script with independent, named checks. It does not change the initial report, responsive matrix, accessibility or performance results. The prior matrix's intermittent 503 response URLs were not recorded, so their origin remains unknown; the controlled 503 scenarios below test the app's response, not the cause of those historical errors.

Final run: 15 automated scenario checks passed, 0 failed, plus one live Tokyo comparison passed. Evidence, exact URLs, statuses, timestamps, CSP metadata, raw response fields, UI text and individual assertions are in [functional-results.json](functional-results.json). The script is [qa-functional.cjs](../../tests/e2e/qa-functional.cjs). Earlier development runs had harness errors: a wrong daily-row selector, ambiguous location-button selector, asynchronous media checks, offline browser navigation, an invalid mocked Photon payload and a test string encoding mistake. They were corrected before the final run and are not attributed to the product.

| Requirement | Evidence and scope |
| --- | --- |
| F1 current conditions | Stockholm fixture asserts city, temperature, condition and feels-like; live Tokyo compares temperature, feels-like, daily high and low to raw data. Condition shown was Dense drizzle for the live response, but the live WMO-to-label mapping was not independently asserted. |
| F2 search | Empty and one-character query, literal special characters/no result, autocomplete keyboard ArrowDown/Enter, delayed obsolete response, 429/503 and retry, all intercepted. The literal search is also a no-results test; no separate nonsense query was run in the final suite. |
| F3 location | Mock granted/denied/unavailable; no geolocation call before gesture. On welcome success, Tokyo heading receives focus. Photon and the weather response are intercepted. |
| F4 and F5 | Intercepted fixture renders 24 hourly items and seven daily rows. Individual values across the entire series were not independently compared. |
| F6 wind, humidity, pressure | Widget presence with fixture; live Tokyo wind speed, gusts, direction, humidity and pressure compared to raw fields. |
| F7 UV, precipitation | Widget presence with fixture; live Tokyo UV, daily precipitation amount and probability compared to raw fields. |
| F8 sunrise and sunset | Live Tokyo raw epoch times independently formatted with Asia/Tokyo match displayed 06:46 and 16:30. |
| F9 favorites | Add Stockholm, reload, remove, reload with intercepted API. |
| F10 units | Imperial toggle converts the fixture temperature, does not create a request in the observed interval, and persists across reload. Other converted measurements were not independently checked. |
| F11 chart | ArrowRight and End, mouse movement, synthetic touch pointerdown, and all four metric selectors. No physical touch device used. |

## Live comparison and network

In the final headless Edge run, the app requested the Stockholm example and then Tokyo from Open-Meteo; both returned HTTP 200. No failed requests or CSP violations were observed in that live run. Full URLs, CSP meta and status logs are recorded in the JSON; no other services were exercised live. Tokyo response timezone was Asia/Tokyo (UTC+09:00); the displayed clock was checked against the current Tokyo time. The raw-response comparisons covered temperature 3 C, feels-like 0 C, high 6 C, low 1 C, wind 7 km/h, gusts 26 km/h, direction 18 degrees, humidity 92%, pressure 1023 hPa, UV 0.3, daily precipitation 25 mm and chance 100%, plus sunrise and sunset above. Values are rounded as shown; the raw values are retained in the JSON. Assertions check text presence within the appropriate current or details region; they are not an exhaustive field-by-field audit of all forecast rows.

## Error and interaction simulations

- Search 429 was attempted once before user retry; 503 twice before user retry, reflecting one automatic retry. Both showed a retry option. Forecast 429 with no cache showed an error and successfully retried after switching to a 200 fixture.
- A delayed older search result and a delayed London forecast did not replace newer results. The mocked Tokyo forecast uses the Stockholm raw fixture, so this checks request ordering, not Tokyo weather accuracy.
- An expired cached forecast remained visible with an offline message. Simulated restoration of connectivity and two intercepted 503 responses showed a retained-cache failure banner; clicking retry with a 200 fixture cleared it. Offline state was emulated through `navigator.onLine` and events so the local static server remained reachable, not by disconnecting a real device.
- System theme followed dynamic emulated light/dark changes; explicit Dark persisted. Emulated reduced motion and the Off setting changed the scene's reduced-motion state. This does not measure every animation or flashing behavior.

## Command and limitations

`.\.tools\node\node.exe tests/e2e/qa-functional.cjs` from the project root -> 15 PASS, 0 FAIL; live comparison PASS, Edge 159.0.4402.55, Node v22.24.0, existing `http://127.0.0.1:8765/sky-cast/`, headless only. The optional `QA_REUSE_LIVE=1` environment variable reuses the preceding JSON's live evidence to reduce external requests during script development; the final run did not use it.

No product changes were made. This is not a full release sign-off: physical devices, real browser permission prompts, real offline hardware/network behavior, screen readers, other browser engines, complete value and conversion coverage, exhaustive accessible keyboard operation, and the separate matrix, security and performance gates remain outside this follow-up. Unit tests were not rerun here; the initial report records their earlier run.
