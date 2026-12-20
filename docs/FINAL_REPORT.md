# SkyCast delivery record

20 December 2026 · Local product revision `b44f565` · Layout and screenshot evidence at `636720f` for `e59d025`

## 1. Executive summary

SkyCast is a static weather dashboard with an English interface, local preferences, location-aware forecasts and original animated scenery. All eleven core features have functional evidence. The final checks passed 54 unit tests, 16 automated scenarios and a live Tokyo comparison. Both themes passed the automated layout checks at 12 viewport sizes. The two mobile Lighthouse simulations on the reviewed build and a follow-up after the connectivity fix scored 96 on a gzip-enabled loopback server.

The code uses the user-approved [MIT license](../LICENSE). Forecast data, search results and place labels carry their own terms. All development and QA stayed local apart from public documentation, tool downloads and provider requests. No remote, push or publication.

## 2. Team and deviations

T3 ran separate shared-checkout tasks. [Task records](agents/reports/) preserve the requested options and returned model identifiers. The [project log](PROGRESS.md) includes environment discovery, delegation decisions, ownership exceptions, measurements and failed attempts. A model identifier alone cannot confirm the applied effort.

| Role | Preferred model and effort | Actual request | Confirmed execution and deviation |
| --- | --- | --- | --- |
| A0 lead | GPT-6.3-Astra xhigh | Inherited | GPT-6.3-Astra xhigh, runtime confirmed. Took over A2 and finished A5 following quota failures, as authorized. |
| A1 data | GPT-6.2-Sol high | Same | GPT-6.2-Sol. Effort unconfirmed. Returned for coverage validation. |
| A2 design | Claude Opus 5.5 high | Same via Antigravity | Opus 5.5 high. Direct provider disabled. Quota exhausted before implementation handoff. |
| A3 scenes | Gemini Neon high | Same via Antigravity | Gemini Neon high. T3 reported the high variant. |
| A4 charts | GPT-6.2-Astra high | GPT-6.1-Terra high | Terra confirmed. Effort unconfirmed. Preferred model absent from advertised list. Two follow-ups addressed an incomplete initial handoff and repeated local hours. |
| A5 UI | Claude Sonnet 5.5 high | Same via Antigravity | Sonnet 5.5 high. Quota exhausted after partial work. Lead completed the UI. |
| A5 documentation | Claude Sonnet 5.5 high | GPT-6.2-Sol high | Sol confirmed, effort unconfirmed. Both Claude models shared an exhausted quota. Direct provider disabled. |
| A6 review | Claude Opus 5.5 xhigh | GPT-6.1-Terra xhigh | Terra confirmed. First reviewer self-reported runtime xhigh. Later effort unconfirmed. Claude xhigh unavailable and Claude high quota exhausted. |
| A7 QA | GPT-6.1-Terra high | Same | Terra confirmed. Final QA agent self-reported high. Earlier effort unconfirmed. Targeted reruns extended the initially incomplete coverage. |

## 3. Delivered scope

See the [functional test notes](qa/FUNCTIONAL.md), [raw scenarios](qa/functional-results.json) and [lead search and contrast trace](agents/axe-followup.json). No optional enhancement was approved. The initial Stockholm example is labelled and does not request the device's location.

| Requirement | Implementation | Observed coverage |
| --- | --- | --- |
| F1 current weather | Temperature, apparent temperature, condition, daily range | Stockholm fixture plus Tokyo raw temperatures and range |
| F2 city search | Debounced combobox, recent locations, cancellations, arrow selection | Mocked empty, literal, delayed, failed and rate-limited searches. Live Stockholm and nonsense queries |
| F3 device location | Explicit action, browser permission, optional rounded Photon lookup, coordinate fallback | Simulated grant, denial, unavailable state and successful focus return. No prompt at startup |
| F4 next 24 hours | Hourly strip with local labels and rain probability | Count, navigation, gaps and DST cases |
| F5 seven days | Daily ranges, condition icons, precipitation hints | Count, data validation and range tests |
| F6 wind, humidity, pressure | Compass, gusts, humidity ring and pressure dial | Live Tokyo readings compared to the same API response |
| F7 UV and precipitation | UV gauge, daily total and probability | Fixture widgets and live Tokyo comparison |
| F8 sunrise and sunset | Location-local times and solar arc | Tokyo timestamps, frozen city clock, DST and polar unit cases |
| F9 favorites | Add, select, remove, save and fetch temperatures in a batch | Reload after add and removal, late-response regression and live multi-city request |
| F10 unit toggle | Local °C/km/h/hPa/mm and °F/mph/inHg/in conversions | Persistent toggle and no new request during the test, unit conversions tested separately |
| F11 chart | SVG temperature, precipitation, wind and humidity views | Metric buttons, mouse, synthetic touch, keyboard, repeated-hour indexing and text readouts |

## 4. Verification

Windows, Node 22.24.0, Python 3.11.3, Playwright Core 1.66.1, Edge 159.0.4402.55, axe-core 4.14.1, Lighthouse 13.9.1. Firefox 162.0.1 and WebKit 27.2 were used for initial-page smoke tests. All browser automation ran headlessly. No browser was opened for presentation. The loopback server used `http://127.0.0.1:8765/sky-cast/`. Commands below use `node` as shorthand for the project-local `.tools/node/node.exe`. The [measurement setup](agents/benchmark.md) includes the optional server and harness listings. Lead-only harnesses live in the ignored .tools directory. The [supplemental listings](agents/verification.md) cover the focused regressions, keyboard, axe follow-up and live data checks. The checked-in test scripts and captured evidence are linked below.

| Command or procedure | Observed result and evidence |
| --- | --- |
| `node --test tests/unit` | [TAP](qa/unit-results.txt) with 54 passes, 0 failures, 0 skips. Lead repeats in the default time zone and with TZ=Pacific/Honolulu also passed 54 each. |
| `node tests/e2e/qa-functional.cjs` | [16 scenarios and live response](qa/functional-results.json). An earlier run checked units too early after reload. Waiting for the restored state resolved the harness failure. Tokyo and Stockholm forecasts returned 200. |
| `node tests/e2e/qa-matrix.cjs` | [24 captures](qa/MATRIX.md), [raw results](qa/browser-results.json), zero logged script, CSP, console or request errors in the fixture matrix. Firefox and WebKit each loaded 24 hours and seven days. Light → dark → light followed system changes. |
| `node .tools/regression.mjs` | [Lead log](PROGRESS.md) and [independent recheck](reviews/REVIEW_2.md). Five passing groups covering live solar time, a removed favorite, ResizeObserver fallback, focus and cancellation. |
| `node .tools/check-data.mjs` | [Seven requests](PROGRESS.md) including a two-city batch, Stockholm, Kathmandu and Honolulu. Checked raw and converted readings and 36 scene keys before the UI-only startup change. |
| `node .tools/keyboard.cjs` | [Two 39-key sequences](agents/keyboard.json) reached the forecast, toggled a favorite, changed settings, restored focus on Escape, operated hourly navigation and the wind chart, then reached footer attribution. A7 separately checked search, keyboard navigation and 35 Tab presses. |
| `node .tools/contrast-final.cjs` and `node .tools/contrast-final.cjs --mobile` | [436 samples](agents/contrast-final.csv), 20,484 visible text runs across 36 settled scenes in both themes and dialogs. Minimum 5.406. Mobile included five vertical positions. |
| `node .tools/axe_follow.cjs` | Axe recorded zero violations and 65 unresolved contrast nodes. [Independent pixel measurements](agents/contrast.md) covered all 65 selectors, including 57 horizontally scrolled texts and 8 SVG labels. Minimum 7.283 in the tested light state. Other transient UI remains sampled only. |
| `node --experimental-vm-modules .tools/check-contract.mjs` and source grep | [Audit](COMPLIANCE.md) and [independent checks](qa/STATIC_AUDIT.md). 48 modules linked, 36 exports, 17 mounts, 26 symbol checks. CSP matched. No listed unsafe sinks. Observed data origins were confined to the two Open-Meteo services and Photon. Some requests were intercepted. |
| `node tests/qa/frame-times.cjs` and `node .tools/repeat-frame.cjs` | [180 Edge intervals during concurrent QA](qa/frame-times.json), median 7ms, p95 13.9ms, maximum 1381.8ms. [180 more after a 1.2s warmup](agents/frame-repeat.json), median 6.9ms, p95 7.1ms, maximum 55.6ms. These are headless callback intervals. |
| `node .tools/speed.mjs` | [Initial series and request inventory](agents/performance.json). Isolated Chromium Headless Shell 161.0.8219.4 mobile simulation, gzip, 96 twice. FCP 1.1s, LCP 2.7s, TBT 80/120ms, 61 requests. Blocking resources comprised eight CSS files and theme-init.js. JS + CSS + assets totaled 363,095 uncompressed bytes. Earlier isolated uncompressed runs scored 82–86. Concurrent Edge runs scored 78 and 52. The [final repeat on b44f565](agents/performance-final.json) scored 96 with 110ms TBT. |
| `node .tools/connectivity.cjs before` then `node .tools/connectivity.cjs after` | [Both simulated changes failed before the fix and passed afterward](agents/connectivity.json). The harness delayed module evaluation and exercised each event while loading. |

### Responsive matrix

Each PASS links to an actual full-page PNG. The first column of results uses clear-day and the second uses rain-night. Both use a captured Stockholm forecast and a frozen date. The last column gives total counts across both themes. Automatic clipping checks exclude the intentionally scrolling hourly strip, visually hidden text and decorative scenery. A0 also inspected scaled overviews of all 24 captures and individually checked the 320px dark and 1280px light images. The footer wraps on narrow phones. These checks cannot detect every overlap or ellipsis.

| CSS viewport | Light | Dark | Overflow / sub-44px controls / clipping flags |
| --- | --- | --- | --- |
| 320 × 568 | [PASS](qa/light-320x568.png) | [PASS](qa/dark-320x568.png) | 0 / 0 / 0 |
| 360 × 800 | [PASS](qa/light-360x800.png) | [PASS](qa/dark-360x800.png) | 0 / 0 / 0 |
| 375 × 667 | [PASS](qa/light-375x667.png) | [PASS](qa/dark-375x667.png) | 0 / 0 / 0 |
| 390 × 844 | [PASS](qa/light-390x844.png) | [PASS](qa/dark-390x844.png) | 0 / 0 / 0 |
| 414 × 896 | [PASS](qa/light-414x896.png) | [PASS](qa/dark-414x896.png) | 0 / 0 / 0 |
| 768 × 1024 | [PASS](qa/light-768x1024.png) | [PASS](qa/dark-768x1024.png) | 0 / 0 / 0 |
| 820 × 1180 | [PASS](qa/light-820x1180.png) | [PASS](qa/dark-820x1180.png) | 0 / 0 / 0 |
| 1024 × 768 | [PASS](qa/light-1024x768.png) | [PASS](qa/dark-1024x768.png) | 0 / 0 / 0 |
| 1280 × 800 | [PASS](qa/light-1280x800.png) | [PASS](qa/dark-1280x800.png) | 0 / 0 / 0 |
| 1440 × 900 | [PASS](qa/light-1440x900.png) | [PASS](qa/dark-1440x900.png) | 0 / 0 / 0 |
| 1920 × 1080 | [PASS](qa/light-1920x1080.png) | [PASS](qa/dark-1920x1080.png) | 0 / 0 / 0 |
| 844 × 390 | [PASS](qa/light-844x390.png) | [PASS](qa/dark-844x390.png) | 0 / 0 / 0 |

## 5. Review and resolution

[Review 1](reviews/REVIEW_1.md) requested changes with zero Blockers, two Major and four Minor findings. [Review 2](reviews/REVIEW_2.md) marked each fixed in the first correction round. A1 rejected incomplete and misaligned forecast and cache windows. A0 restored focus after location success, retained Retry focus on age updates, advanced the city-local sun and scene, ignored removed favorites in late batches and supplied a ResizeObserver fallback.

A7's additional 42px footer target was corrected to 44px. The three early live captures that logged HTTP 503 did not retain the failing URL. Later live calls succeeded and controlled failures verified retries and retained data. The original outage remains unattributed.

[Review 3](reviews/REVIEW_3.md) approved 254dc8e, covering the product at e59d025 and the README. No Blocker or Major was open. A6 reconfirmed all six earlier fixes and raised a new Minor issue with network changes during startup. The lead reproduced both failures, moved two event listeners ahead of the deferred import in b44f565 and verified both transitions. This was the only product change after independent approval. The reviewer's verdict covers the earlier revision. Layout and palette measurements were not repeated for this event-only change.

During the repeat the lead also caught a [QA assertion error](agents/uv-before.json). Tokyo's UV reading of 0.25 appeared as 0.3 at the intended one-decimal precision. The previous automated check incorrectly required the unrounded string. A7 corrected the test to check each formatted field, added a rounding regression and made the script exit with failure if the live comparison fails. After correcting an encoding mistake in the test, all 16 scenarios and the live comparison passed. A7 also repeated both connectivity transitions successfully with `node .tools/connectivity.cjs a7`. See [before and after](qa/targeted-regression-results.json).

## 6. Compliance

The [compliance audit](COMPLIANCE.md) compares wave diffs to assignments, checks sources and the observed network inventory, and distinguishes requested settings from returned identifiers. Two exhausted agents produced no original handoff report. One targeted review omitted the required eight-part format. Several auxiliary checks lack standalone reproductions. The original gaps remain recorded even where later verification established coverage. No runtime package, build step, external code, analytics or API key was added.

## 7. Known limitations

- Third-party forecasts and geocoding can fail or throttle requests. The [Open-Meteo free service](https://open-meteo.com/en/terms) has usage limits for non-commercial work. [Photon's demo](https://github.com/komoot/photon#demo-server) permits very occasional use. Review expected traffic and service conditions before publication.
- A location action can send precise coordinates to the forecast service and store them on the device. Photon receives coordinates rounded to two decimals. An old cached forecast can outlive its forecast horizon. If current solar events are unavailable, the day/night fallback can reflect the last observation. A fresh offline visit cannot download the app.
- QA used real forecasts alongside deterministic fixtures, simulated errors and synthetic pointer input. It did not compare each individual value in every forecast. The automated accessibility scan covered one initial view. No WCAG certification is claimed.
- Desktop browser emulation cannot predict physical-device performance. The large frame outlier during concurrent QA and slower uncompressed loads are retained in the evidence.

## 8. Recommended manual checks

Physical devices, hardware GPS prompts, real connectivity loss, hands-on assistive technology and production hosting were **NOT RUN** because this work used local headless automation without publishing. On a phone, try both orientations, larger text, touch chart inspection, location denial and grant, and offline recovery after a forecast has loaded. Check the focus sequence and chart announcements with VoiceOver, TalkBack or NVDA. Test on real iOS Safari and Android Chrome. Recheck network transfer, animation and provider reliability on the eventual host.

## 9. Sign-off

**APPROVED WITH KNOWN ISSUES** for the local product at b44f565. All required features have functional evidence. No Blocker or Major finding remains open. The startup correction passed two independent automated runs. The remaining limitations concern provider availability, simulated device behavior, incomplete accessibility coverage and reporting exceptions. This verdict does not authorize publication. Explicit written approval from the project owner is still required.

| Gate | Assessment | Basis |
| --- | --- | --- |
| G1 units | PASS | 54 of 54, including repeats under two time zones |
| G2 static loading | PASS | No console or CSP errors on the final fixture matrix, including two engine smokes |
| G3 core functions | PASS within recorded scope | All F1–F11 have evidence in section 3. Location and failure paths simulated |
| G4 responsive layout | PASS within recorded scope | 24 captures, zero automated width, target or clipping flags, visual overview reviewed |
| G5 appearance | PASS | Both themes, live system switching and stored override |
| G6 independent review | PASS with scope noted | A6 approved the reviewed build, with no Blocker or Major. A0 and A7 verified the subsequent Minor fix |
| G7 security checks | PASS within recorded scope | Exact policy, allowed origins and clean source scan |
| G8 accessibility checks | PASS for scripted checks, broader verification PARTIAL | Zero axe violations, all 65 unresolved selectors measured separately, scripted keyboard paths, 36 settled scenes in both themes |
| G9 performance | PASS on tested gzip host | 363,095 bytes, blocking list within budget and three 96 scores. Uncompressed simulations were below 90 |
| G10 documentation | PASS within reviewed scope | A6 checked README claims against code, links and recorded measurements. The later scenario count was updated from 15 to 16 against the final JSON |
| G11 compliance | COMPLETE with exceptions | Ownership, limits on model confirmation and reporting gaps are recorded in the audit |

## 10. Publication instructions · not executed

1. Obtain explicit written publication approval. Review the intended public repository contents, including test captures, fixtures and documentation, service terms and data attribution. Keep .tools excluded. A root deployment exposes the tracked documentation and test files as well as the site.
2. Create an empty GitHub repository named `sky-cast` under the approved account. Confirm the local branch with `git branch --show-current`. It was `master` during this project.
3. Only after approval, replace OWNER in `git remote add origin https://github.com/OWNER/sky-cast.git` with that account, then run `git push -u origin master`. No remote currently exists.
4. In the repository choose **Settings → Pages → Build and deployment → Deploy from a branch**. Select **master** and **/(root)**, then **Save**. Keep the existing .nojekyll and relative paths. See [GitHub's publishing instructions](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site).
5. After the deployment succeeds, use the HTTPS address shown by Pages. Check stylesheet and ES module loading from the project subpath, the forecast, search, opt-in location and a scene override. No hosting or GitHub action was performed in this work.
