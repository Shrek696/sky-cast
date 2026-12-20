# Independent review 2

Reviewed commit `a466a80099c7820bdd40fd7c4feea3c2f851d2b2`, including fixes in `4440fb81d9232052e880b8e400509c2b6f69c004` and `a466a80099c7820bdd40fd7c4feea3c2f851d2b2`. Verdict: **APPROVE** for the six findings rechecked below. No open Blocker or Major was identified in this targeted re-review. This is not a sign-off of the complete application or all quality gates; README review remains scheduled separately for Phase 4.

## Previous findings individually rechecked

### Major 1 — First-run geolocation focus: FIXED

The welcome control passes its opener into the new location wrapper (`js/ui/welcome.js:17`, `js/main.js:157`); successful selection returns a boolean (`js/ui/controller.js:264`), and the wrapper focuses the persistent city heading when the opener retains focus or focus has fallen to the body (`js/main.js:159`, `js/ui/current.js:162`). Selection hides the welcome panel through `js/main.js:245` and updates the heading through `js/main.js:253`. The headless regression used keyboard activation with mocked geolocation and reverse lookup and confirmed focus on the resulting heading. It did not test a real permission prompt, a screen reader, failure, or moving focus elsewhere while the request is pending.

### Major 2 — Incomplete or non-hourly forecast series: FIXED

The API requires consecutive timestamps at one-hour and one-day intervals and validates present measurement arrays (`js/api/weather.js:69`); it rejects windows that do not contain the current hour and 24 hours plus the current day and seven days (`js/api/weather.js:153`). Cache reads and writes also validate 24 hourly and seven daily entries and coverage (`js/core/storage.js:153`, `js/core/storage.js:169`, `js/core/storage.js:174`, `js/core/storage.js:198`, `js/core/storage.js:207`). The unit suite exercises truncation, missing periods, bad alignment, array shape, both Stockholm fall-back folds, the Lord Howe half-hour spring transition, and fractional offsets (`tests/unit/api-data.test.js:138`, `tests/unit/api-data.test.js:175`, `tests/unit/api-data.test.js:230`, `tests/unit/core-data.test.js:229`, `tests/unit/core-data.test.js:257`). These use captured or synthetic responses; live provider behavior was not verified in this re-review.

### Minor 1 — Retry focus lost on age update: FIXED

For unchanged tone and action label, the banner updates only its message text, preserving the existing button (`js/ui/feedback.js:64`); the clock still updates the banner (`js/main.js:295`). The headless regression focused Retry, changed the age message and verified that the same button remained focused. It did not cover a change of banner type or removal of the banner.

### Minor 2 — Scene and sun arc tied to observation time: FIXED

The view-only projection uses the current instant and the forecast location, selects the matching day's solar events and derives a daylight flag without mutating the observation (`js/ui/solar.js:10`). The scene consumes it (`js/main.js:202`), and the sun widget receives it on initial render and clock ticks (`js/ui/details.js:64`, `js/ui/details.js:68`, `js/main.js:295`). The regression advanced a frozen Stockholm observation through seven instants including the spring DST jump and dawn/dusk, checked both polar flags, a missing forecast day, and immutability. In the absence of matching events or hourly data, the projection falls back to the observation's day flag (`js/ui/solar.js:12`); an old flag cannot establish actual daylight indefinitely. The regression tested the projection and phase, not the rendered sun-marker coordinates or every DST/polar edge case.

### Minor 3 — Removed favorite restored by late response: FIXED

After the response, the controller builds a set from the current favorites and commits only retained keys (`js/ui/controller.js:162`); removal also deletes the current cached row (`js/ui/controller.js:298`). The regression delayed the favorites response, removed a location, resolved the old batch and verified that its key was absent from state.

### Minor 4 — Bootstrap assumes ResizeObserver: FIXED

The hourly view feature-detects the observer, installs a window resize fallback, synchronizes arrows after data renders, and cleans up the listener (`js/ui/hourly.js:39`, `js/ui/hourly.js:82`, `js/ui/hourly.js:87`). The headless regression disabled `ResizeObserver` before load, verified 24 hourly items and an enabled later-hours arrow, and continued through keyboard location selection. It did not measure every dynamic layout change without the observer.

## Examination and scope

Read `docs/ARCHITECTURE.md`, `docs/agents/06-review.md` and `docs/reviews/REVIEW_1.md`; inspected both fix commits and the current API, cache, controller, view, solar and unit-test paths relevant to the six findings. The supplied `.tools/regression.mjs` was inspected and run against the already running local server using headless Edge, mocked weather/geolocation responses and the existing fixture. Existing unrelated working-tree changes in QA artifacts and tests were present before this review and were not evaluated as part of the commit verdict. README is deliberately deferred to Phase 4. No product files were edited.

## AGENT REPORT

1. **Agent / model and effort:** A6 independent reviewer; gpt-6.1-terra, xhigh.
2. **Summary:** All six previous findings are fixed in the reviewed scope; verdict **APPROVE**. Unit and targeted headless regression checks passed. This does not establish the outstanding application-wide quality gates.
3. **Files created or modified:** `docs/reviews/REVIEW_2.md` — independent re-review, evidence, verdict and report.
4. **Deviations from `docs/ARCHITECTURE.md`:** None in this review's authorized scope.
5. **Change requests for other owners:** None for the six previously reported findings. Review README separately in Phase 4 and complete the remaining quality-gate evidence.
6. **Checks actually run:**
   - `.\.tools\node\node.exe --test tests/unit` → **54 passed, 0 failed, 0 skipped**, duration 1709 ms.
   - `.\.tools\node\node.exe .tools\regression.mjs` → exit 0; PASS for frozen-clock DST/polar projection, delayed favorite removal, missing `ResizeObserver` and keyboard geolocation focus, Retry focus preservation, and delayed autocomplete Escape.
   - `git show 4440fb8` and `git show a466a80` with relevant source paths, plus line-numbered source and test inspection → fixes checked against the previous findings. `git rev-parse HEAD` → `a466a80099c7820bdd40fd7c4feea3c2f851d2b2`.
7. **Not done / not verified:** README Phase 4 review, live weather API, real location permission flow, screen-reader use, complete keyboard/failure walkthrough, full responsive and accessibility audits, browser network/CSP inventory, and full quality-gate or compliance sign-off. The targeted headless script is not a substitute for those checks.
8. **Known issues and risks:** Daylight fallback can only reuse available forecast flags when solar events or the matching forecast day are missing. Synthetic and mocked checks do not prove future provider responses or all timezone transitions. Existing unrelated QA worktree changes may evolve independently of this commit-scoped review.
