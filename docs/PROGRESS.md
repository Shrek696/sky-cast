# SkyCast project log

## Step 0 · 2026-12-20

T3 orchestrator_capabilities reported real app-owned child tasks, cross-provider execution and shared checkout support (delegate_task isolation=shared). Use shared checkout with exclusive ownership. No native build agents.

- **codex** (enabled) `gpt-6.3-astra` (reasoningEffort, serviceTier, cyberAccessProgram), `gpt-6.2-sol` (reasoningEffort, serviceTier, cyberAccessProgram), `gpt-6.1-terra` (reasoningEffort, serviceTier, cyberAccessProgram), `gpt-6-luna` (reasoningEffort, serviceTier, cyberAccessProgram), plus 5 omitted by the tool.
- **claudeAgent** (disabled) `claude-opus-5-5` (effort, ultracode, fastMode), `claude-sonnet-5-5` (effort, ultracode), `claude-fable-5-2` (effort, ultracode, fastMode), `claude-haiku-5-5` (effort, ultracode), plus 10 omitted by the tool.
- **cursor** (disabled) no models listed.
- **opencode** (enabled) `opencode/big-pickle`, `opencode/deepseek-v4.1-flash-free` (variant), `opencode/flint-v1.1-free`, `opencode/hy4-flash-free` (variant), `opencode/iceman-free`, `opencode/mimo-v2.6-flash-free`, `opencode/muse-ember-1.1-free` (variant), `opencode/nemotron-3.5-lightning-free`, plus 2 omitted by the tool.
- **antigravity** (enabled) `gemini-4-neon` (thought_level), `gemini-4-carbon` (thought_level), `gemini-helium` (thought_level), `gemini-4-hydrogen` (thought_level), `gemini-pro-orchestrator-neon`, `gemini-pro-orchestrator`, `claude-opus-5-5` (thought_level), `claude-sonnet-5-5` (thought_level).
- **fx** (disabled) `default` (effort).
- **kiro** (disabled) `default`.
- **muse** (disabled) no models listed.
- **pi** (disabled) `default`.

| Role | Requested model | Provider and option sent | Reason |
| --- | --- | --- | --- |
| A0 lead | gpt-6.3-astra | codex reasoningEffort=xhigh | inherited, confirmed by runtime |
| A1 data | gpt-6.2-sol | codex reasoningEffort=high | first choice |
| A2 design | claude-opus-5-5 | antigravity thought_level=high | Claude direct disabled |
| A3 scenes | gemini-4-neon | antigravity thought_level=high | first choice |
| A4 charts | gpt-6.1-terra | codex reasoningEffort=high | gpt-6.2-astra absent from advertised list, first fallback |
| A5 features | claude-sonnet-5-5 | antigravity thought_level=high | Claude direct disabled |
| A6 review | claude-opus-5-5 | antigravity thought_level=high | xhigh not offered on this route, first fallback |
| A7 QA | gpt-6.1-terra | codex reasoningEffort=high | first choice |

Requests do not confirm execution. Codex offered low, medium, high and xhigh on the chosen models. Antigravity offered low, medium and high on the chosen models, plus xhigh on Neon. Higher levels, free models and orchestrator variants excluded.

- git --version returned 2.56.1.windows.2. Existing master at 117ac18 with README.md and assets/icon.svg. git remote -v was empty. Retain the repository and initial history.
- node --version and node --test initially failed (no PATH entry). Downloaded the official Windows x64 Node zip into ignored .tools only, checked SHA-256 against nodejs.org/dist/latest-v22.x/SHASUMS256.txt (4263b6f719b291ceec663d4416100e745429f3981e76eb97d362409e635e3366). .tools/node/node.exe --version returned v22.24.0, --test exited 0 with 0 tests. Python 3.11.3 present, Python Playwright absent.
- Test-Path found installed Edge and Firefox executables, no Chrome at its standard Program Files path. Automated checks may only run headlessly. No browser window or launch for presentation.
- curl.exe -fsS 'https://api.open-meteo.com/v1/forecast?latitude=59.33&longitude=18.07&timezone=auto&current=temperature_2m' succeeded with Europe/Stockholm, offset 3600, temperature 3.9 °C. Verified [Open-Meteo terms](https://open-meteo.com/en/terms) and reviewed [forecast](https://open-meteo.com/en/docs) and [geocoding](https://open-meteo.com/en/docs/geocoding-api) documentation.
- MIT is a proposal only. No enhancements approved. No publishing or remote actions.

## Phase 0 and Wave A

- Reinitialized the existing Git repository in place. Scaffold and contracts committed locally as 219c0ae. The new tests/unit/index.js discovery shim permits Node 22 to resolve the directory test command. The empty scaffold ran as one Node file check, not a feature test.
- Extracted the original common rules, each exact brief and section 8 into docs/agents/01–07. T3 delegate_task launched five independent shared-checkout tasks with these prompts by reference. No credentials in prompts. The lead retained integration and verification.
- Design decisions within scope include an original illustrated alpine setting, English UI, and a live Stockholm example alongside location and search on the welcome screen. No geolocation at startup.
- QA preparation only: npm.cmd install --prefix .tools --no-save --ignore-scripts --no-audit --no-fund playwright-core axe-core lighthouse (npm 10.9.9, local cache in .tools, 74 packages). Versions 1.66.1, 4.14.1 and 13.9.1 respectively. No package enters the site. No global installation.

- QA tooling: PLAYWRIGHT_BROWSERS_PATH=.tools/browsers, TEMP and TMP in .tools, .tools/node/node.exe .tools/node_modules/playwright-core/cli.js install firefox webkit downloaded Firefox 162.0.1 (1589), WebKit 27.2 (2413), Winldd 1007 and FFmpeg 1013. This was an installation check only. git check-ignore -v confirmed .tools/ exclusion. The lead prepared a local, ignored Node VM import/contract, host and budget checker in .tools/check-contract.mjs.

- The user explicitly approved MIT for the code in chat. LICENSE updated with 2026 SkyCast contributors. Third-party data remains separately licensed.
- A4 initial [report](agents/reports/A4-initial.md) rejected as incomplete. 13 owned paths matched the report, including widget-core.js and the new test file. The lead ran .tools/node/node.exe --test tests/unit/charts-core.test.js (3 passed) and inspected all 13 files. Missing axes and tooltip behavior, weather icons, correct compass and sun geometry, motion and tests confirmed. Sent a targeted completion assignment to A4, same model and high setting. The initial completed T3 task confirmed gpt-6.1-terra, effort unconfirmed.
- Lead prepared .tools/serve.py for local loopback use. A transient Python urllib test returned the expected HTTP codes for eight paths (root, subpath, JS, CSS, .tools, .git, docs, traversal). No app or user browser opened by the server.

- A4 [completion](agents/reports/A4-completion.md) matched 14 files. The lead reproduced 35/35 via .tools/node/node.exe --test tests/unit. Added axes, second precipitation scale, ResizeObserver, icons and widget geometry verified in source. A4's warning about thunderstorm as a required sprite ID was incorrect. The symbol is thunder, while the scene key is thunderstorm. A1 retains repeated local hours as ordered observations. A4's wall-time positions overlapped for repeated labels, making the second unreachable by pointer. A4 assigned a targeted integration fix including tooltip collision and accessible row names. No acceptance on test counts alone.

- Integration probe .tools/node/node.exe .tools/check-widgets.mjs (initial test import corrected from ./js to ../js) ran all six widget factories with a minimal DOM test double and a real Kathmandu forecast. Current 07:30, hourly 07:00, UTC+05:45, sunrise 06:49, sunset 17:12, wind 5 km/h → 3 mph, pressure 1020 hPa → 30.12 inHg. Metric, imperial and empty updates kept the same root, emitted no NaN/null/undefined, and destroy removed each root. This is not a layout or browser test.

- A1 [report](agents/reports/A1-data.md) matched all 15 paths including fixture, provenance and tests. T3 executedModel gpt-6.2-sol. The lead reproduced 26/26 via .tools/node/node.exe --test tests/unit/api-data.test.js tests/unit/core-data.test.js with default TZ and Pacific/Honolulu. Source review confirmed local-time conversion, request controls and rounded Photon lookup. .tools/node/node.exe .tools/live-forecast.mjs verified seven live requests including a two-city batch and raw vs normalized current and daily values. Stockholm 02:45 UTC+01, Kathmandu 07:30 UTC+05:45 and Honolulu previous day 15:45 UTC−10 each yielded 24 hours and 7 days.
- Approved A1's choice of Photon for very occasional reverse geocoding. Updated the contract. Integration must replace the provisional CSP host and link GeoNames, OpenStreetMap contributors and Open-Meteo data licensing in the footer after A2 handoff.

- A4 [DST integration](agents/reports/A4-DST.md) inspected, six paths matched. The lead ran .tools/node/node.exe --test tests/unit/charts-core.test.js tests/unit/charts-integration.test.js with 7 passing. A4 reported a 230 px headless Firefox check without a reproducible command. The shared run passed 49/50 while A3 was building. Isolating scenes-manager.test.js also failed. The scene's SVG factory called global document instead of the injected ownerDocument used by the mock. A3 acceptance pending.
- A2 and A5 both stopped at the Antigravity five-hour third-party quota. [A2](agents/reports/A2-quota.md) left only original stubs. [A5](agents/reports/A5-quota.md) left partial work, without a completion report. T3 executedModel returned claude-opus-5-5-high and claude-sonnet-5-5-high respectively. In accordance with the user's takeover instruction A0 assumes A2 and completes A5. The same exhausted route affects Opus review. Use the specified independent A6 fallback, Terra xhigh, and Sol high for Phase 4 README. No model level above xhigh.

- A3 [report](agents/reports/A3-scenes.md) matched 18 paths. T3 executedModel gemini-4-neon-high. Reviewed palette/preset checks and lifecycle controls. A3 corrected the scene test before handoff. The lead reran all 50 tests successfully. A3 reported headless Edge lab and heap measurements, not independently reproduced as numerical benchmarks.
- A0 completed A2's eight files including the illustrated symbol set, responsive layout, strict Photon CSP, required data credits and design spec. A0 reviewed all 15 A5 paths, retained the partial controller/views and completed search cancellation, location races, navigation, responsive hourly sizing, feedback and privacy copy. The welcome panel occupies the places column to preserve hero space. No new enhancements. Local app server .tools/serve.py serves only public files on loopback. Python's default listen queue rejected simultaneous ES module loads, fixed with HTTP/1.1 and queue size 128.
- A0 ran .tools/node/node.exe .tools/smoke.cjs using local playwright-core headless Edge at /sky-cast/. First run exposed server queue failures and an escaped absolute screen-reader label (1686px scroll width). After the fixes 1440, 390, 1280 and 320 matched their scroll widths, 24 hours and 441 scene elements mounted. Reviewed test images in .tools, no visible browser. .tools/node/node.exe .tools/layout.cjs after layout refinement showed no header collisions, small measured controls, viewport overflow or partially cut hours at 320, 360, 375, 390, 414, 704, 768, 820, 1024, 1072, 1280, 1440, 1920 and landscape 844. Temporary files under .tools only. QA owns delivery screenshots.
- .tools/node/node.exe .tools/check-data.mjs passed 7 live requests with 3 cities and a paired forecast, and 36 scene keys. .tools/node/node.exe --experimental-vm-modules .tools/check-contract.mjs linked 46 modules and checked 36 exports, 17 mounts, 26 symbols and exact CSP, zero findings, 357837 JS/CSS/asset bytes. No external runtime dependency. git diff --check clean. Lead unit result 50 pass, 0 fail.

## Wave B · review and QA

- Wave A commit 892a846. Lead initial evidence [all preset contrast measurements](agents/contrast.md) from .tools/node/node.exe .tools/contrast.cjs, Playwright Core headless Edge and its bundled PNG decoder. 74 samples across light/dark, all 36 presets and two settings dialogs, 10,350 visible text runs, zero below the thresholds. Limitations in the linked measurement note.
- A6 and A7 launched together. A6 used the authorized gpt-6.1-terra xhigh fallback because the Antigravity Claude quota had been exhausted. A7 selected gpt-6.1-terra high. Both executedModel values confirm Terra. The reviewer's runtime self-report includes xhigh. A7 effort unconfirmed.
- A6 [report](agents/reports/A6-review.md) and [round 1](reviews/REVIEW_1.md) matched one file. CHANGES REQUESTED. Two Major findings accepted, location success focus and forecast coverage. Four Minor findings accepted, retry focus, live solar time, late favorites, and missing ResizeObserver support. A1 assigned coverage. A0 owns A5 fixes following quota takeover.
- A7 [initial report](agents/reports/A7-initial.md) matched 30 paths, including 24 PNGs grouped by size. Rejected for incomplete scope. 42px Photon target confirmed (Minor). Three live captures recorded 503 errors, URL not recorded (Major verification gap). No overflow in the initial 24 runs. A single instrumented axe run had no violations. One blank trailing line in the initial matrix script flagged by git diff --check. Feature requirements from the attachment now available in [requirements](agents/requirements.md) for precise rechecks.

## Fix round 1

- A0 A2/A5 corrections: enlarged Photon target to 44px, focused the resulting heading only for successful geolocation while respecting intervening focus, updated banner age in place, filtered delayed favorite responses against current keys, feature-detected ResizeObserver and used city-local live time for the scene and sun without modifying observations or reusing a stale date's solar events. New private js/ui/solar.js stays in A5 scope. A1 handles forecast integrity.
- .tools/node/node.exe .tools/regression.mjs used Node and Playwright Core with headless Edge. The first run failed because the harness misidentified an expected success toast as an error. After correcting that assumption it passed seven clock cases across a DST gap, two polar flags, missing day, immutable observations, delayed favorite removal, absent ResizeObserver, keyboard geolocation focus (simulated), retained retry focus and Escape during a delayed lookup.
- A7 assigned separate targeted functional and layout reruns against the same source, with isolated evidence files. Original evidence retained at b7583ce. Matrix uses the captured Stockholm response for reproducible UI checks. Live requests are checked separately.
- .tools/node/node.exe .tools/speed.mjs ran Lighthouse 13.9.1 mobile simulation with headless Edge 159.0.4402.55 during concurrent QA. First two runs scored 78 and 52. Both had 62 requests and forecast HTTP 200. Total blocking time 920 and 3180 ms, largest tasks marked Unattributable. Measurements fell short of the target and are not stable. Repeat on the integrated revision without simultaneous QA.

- A1 [coverage fix](agents/reports/A1-fix.md) matched four paths. Lead checked the source and reran .tools/node/node.exe --test tests/unit twice, default TZ and Pacific/Honolulu, 54/54 both. .tools/node/node.exe .tools/check-data.mjs passed all seven live requests and 36 preset checks on the new validator. No contract change.
- Dev tool addition for a dedicated mobile benchmark without Edge startup variability: PLAYWRIGHT_BROWSERS_PATH=.tools/browsers and .tools/node/node.exe .tools/node_modules/playwright-core/cli.js install chromium --only-shell installed Chrome Headless Shell 161.0.8219.4 (1260) in ignored .tools only.
