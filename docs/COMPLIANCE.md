# Compliance audit

## Evidence and scope

The project started at 117ac18. The lead ran `git diff --name-only 117ac18 219c0ae` through an ownership classifier using the rules in [the contract](ARCHITECTURE.md). All 70 paths belonged to the authorized scaffold. These were 15 lead files and 55 placeholders for handoff. The original README and assets/icon.svg were untouched in that commit.

The lead compares each wave with the previous baseline, including `git ls-files --others --exclude-standard` before staging. Shared checkout diffs identify changed files. They cannot independently establish the identity of each writer. Compare the [task records](agents/reports/) against those paths. T3 executedModel is evidence of model identity. A requested option alone cannot confirm the effort applied.

Node, npm packages, browser builds, launcher and lead-only local checks live under ignored .tools/. `git ls-tree -r --name-only 219c0ae -- .tools/` returned no entries. See the [tool log](PROGRESS.md). No credentials, global packages or cloud hosting were required.

## Network scope

The allowed API origins are api.open-meteo.com (forecast), geocoding-api.open-meteo.com (city search) and photon.komoot.io (a single optional reverse request per explicit location action). [Photon demo policy](https://github.com/komoot/photon#demo-server) permits very occasional use with no availability guarantee. A1 verified CORS and HTTP 200. js/api/reverse-geocode.js rounds both coordinates to two decimals, disables retries and falls back to coordinates. Full device coordinates can still reach Open-Meteo and local storage. [Open-Meteo terms](https://open-meteo.com/en/terms) and [data licensing](https://open-meteo.com/en/licence) apply separately from the code license. Reassess the services before increasing traffic or using them commercially.

## Wave A · 219c0ae to 892a846

`git diff --name-only 219c0ae 892a846` via .tools/ownership.mjs matched 82 paths against the ownership map. A0 11, A1 15, A2 8, A3 18, A4 15, A5 15, zero unexpected categories. No build edits were made by A6 or A7. The following two takeover exceptions were explicitly authorized in chat when a delegate exhausted its allowance.

| Agent | Ownership | Report and evidence |
| --- | --- | --- |
| A0 | PASS | LICENSE, ARCHITECTURE, COMPLIANCE, PROGRESS and 7 raw task records. A0 assumed A2 and finished A5. [Lead checks](PROGRESS.md) include initial failures and corrections. |
| A1 | PASS | 11 public modules and 4 fixture/test paths matched [15 reported files](agents/reports/A1-data.md). 26 tests reproduced. |
| A2 | PARTIAL | [Quota failure](agents/reports/A2-quota.md) before any substantive A2 file. No AGENT REPORT. A0 wrote eight authorized paths, index, four CSS files, two original SVG files and DESIGN_SPEC. |
| A3 | PASS | [18 files](agents/reports/A3-scenes.md), including two additional private modules inside the permitted tree. Final scene tests pass including the earlier failing SVG mock case. |
| A4 | PASS | The union of the [initial](agents/reports/A4-initial.md), [completion](agents/reports/A4-completion.md) and [DST](agents/reports/A4-DST.md) lists matches 15 owned files. Initial omissions required two targeted tasks before Wave B. |
| A5 | PARTIAL | [Quota failure](agents/reports/A5-quota.md) before handoff. No AGENT REPORT for the initial 15 paths. A0 reviewed the UI files and completed the implementation. All 15 are confined to main, theme-init, CSS features and js/ui, including controller, dom and welcome. |

The initial A2 and A5 deficiencies are recorded as failed reporting obligations even though their functionality could be recovered. The task records are retained as originally reported with local paths normalized. They include intermediate findings, not final product claims.

## Static source evidence

The lead ran the following commands at 892a846. Only the shipped tree is in scope. Test scripts, server tooling and documentation can refer to other sources.

```sh
git grep -nEI 'innerHTML|outerHTML|insertAdjacentHTML|document\.write|eval\s*\(|new[[:space:]]+Function|onclick=' -- index.html css js assets
git grep -nEI 'https?://' -- index.html css js assets
git ls-files .tools
git remote -v
```

- Unsafe sinks PASS. The first grep returned status 1 with no matches.
- External dependencies PASS. Runtime connections are confined to the three endpoints in the CSP. The other URLs are user-initiated attribution links to open-meteo.com, creativecommons.org, www.geonames.org, www.openstreetmap.org and Photon in index.html and js/ui/settings.js, and W3C SVG namespace identifiers in JS/SVG. None load scripts, media, fonts or styles. No remote asset loader. The original assets/icon.svg remains unused.
- Tool isolation PASS. git ls-files .tools was empty. No dependency manifest or runtime modules installed into the shipped tree.
- Local only PASS. git remote -v returned no lines. No push, publication, Pages enablement or deployment command was run. A loopback static server served the app for testing.

## Wave B and product fixes

- `git diff --name-only 892a846 b7583ce` produced 37 files. Six lead records and requirement/evidence notes, one A6 review and 30 A7 files matched the agent records. The initial QA script had a trailing blank line corrected in the re-run. Three external failures were recorded without their request URLs, so the exact original origin cannot be reconstructed.
- `git diff --name-only b7583ce a466a80` classified 13 paths. A0 2 documentation files, A1 4 implementation/test files, A2 1 CSS file and A5 6 UI files. A0 acted for the two exhausted owners. No other owner paths changed.
- `.tools/node/node.exe --experimental-vm-modules .tools/check-contract.mjs` linked 47 modules without executing DOM code, checked 36 public exports, 17 mounts, 26 symbol IDs, CSP and the combined budget. No issues at a466a80. 307632 bytes JS, 43807 CSS, 10873 assets, 362312 combined. HTML 5081 bytes separately.
- [A6 initial](agents/reports/A6-review.md) identified two Major and four Minor issues. [A1 response](agents/reports/A1-fix.md) covered the data defect. [A7 initial](agents/reports/A7-initial.md) was incomplete. [A7 matrix](agents/reports/A7-matrix.md) extended the coverage and replaced error-state captures with a deterministic forecast fixture.

## Recheck and loading changes

- `git diff --name-only a466a80 e59d025` produced two A2 paths and two A5 paths. [A0's takeover record](agents/takeover.md) names all four. The UI factory entry point is private. All dynamic imports use constant relative paths.
- `git diff --name-only e59d025 36045a1` produced 37 files. Six A0 documents and measurements, [one A6 reassessment](reviews/REVIEW_2.md), 27 files from the A7 matrix report and three from the A7 functional report. The lead also executed the matrix script on a466a80, refreshing its outputs. The original reports include file and scope details. One Markdown line break in the archived A7 report was normalized.
- At e59d025 the source grep commands above returned no unsafe hits (exit 1) and the same eight URL origins. VM module linking returned 48 modules, 36 exports, 17 mounts, 26 symbol checks, 0 findings. 308332 JS bytes, 43890 CSS, 10873 assets, 363095 total, 5664 HTML bytes separate. The [last Lighthouse request inventory](agents/performance.json) contains only loopback and api.open-meteo.com. The API was reached once with status 200.
- At 36045a1, `git grep -lEI '([A-Za-z]:[\\/](Users|Program Files)|/Users/|/home/)' -- docs tests` returned no matching files. The [benchmark recipe](agents/benchmark.md) records local tooling and the server configuration for reproducing the last results.

## Agent audit

Each cell is one rule for that role. Source checks refer to the full shipped tree and the commands above. PASS for a documentation or QA owner means there was no runtime code to introduce a dependency or unsafe sink. Local-only checks use the common repository history, recorded tasks and empty remote inventory. They cannot establish unrelated activity outside the shared checkout. The individual records under [reports](agents/reports/) include T3's model identifier and submitted effort option. Effort remains unconfirmed whenever the record supplies only a request or ambiguous self-report.

| Owner | Ownership | Forbidden dependencies | Unsafe sinks | Report protocol and command evidence | Model and effort check | No publication |
| --- | --- | --- | --- | --- | --- | --- |
| A0 | PASS, authorized takeover documented | PASS, local tooling only | PASS, no hits | PASS, [progress](PROGRESS.md) and [takeover](agents/takeover.md) | PASS, GPT-6.3-Astra xhigh inherited and runtime confirmed | PASS |
| A1 | PASS, 15 + 4 paths | PASS, three API origins | PASS, no hits | PARTIAL, [initial](agents/reports/A1-data.md) and [fix](agents/reports/A1-fix.md) include all sections. Some live checks name commands without reproducing piped input. Lead repeated live and unit checks | PARTIAL, GPT-6.2-Sol high requested, Sol confirmed, effort unconfirmed | PASS |
| A2 | PARTIAL, [quota](agents/reports/A2-quota.md) before handoff, lead completed | PASS, self-hosted artwork | PASS, no hits | FAIL, no original AGENT REPORT. See A0 replacement | PASS, Opus 5.5 high requested and executed with high suffix | PASS |
| A3 | PASS, 18 files | PASS, procedural scene | PASS, no hits | PARTIAL, [report](agents/reports/A3-scenes.md) includes eight items and actual unit commands. Browser and heap probes lack a complete reproducer | PASS, Gemini Neon high requested and executed with high suffix | PASS |
| A4 | PASS, 15 paths in total | PASS, SVG and DOM only | PASS, no hits | PARTIAL, three reports include eight items. Earlier incompleteness resolved. Firefox layout command missing from the [DST report](agents/reports/A4-DST.md) | PARTIAL, GPT-6.2-Astra absent from list. GPT-6.1-Terra high requested, Terra confirmed, effort unconfirmed | PASS |
| A5 | PARTIAL, [quota](agents/reports/A5-quota.md) left 15 paths for lead review | PASS, no runtime dependency | PASS, no hits | FAIL for Wave A, missing original report. Lead recorded UI completion separately | PASS for Wave A, Sonnet 5.5 high requested and executed with high suffix | PASS |
| A6 | PASS, reviews only | PASS, read-only product | PASS, read-only product | PARTIAL, [initial](agents/reports/A6-review.md) follows the format. [Recheck](agents/reports/A6-recheck.md) omits eight-part format, [review 2](reviews/REVIEW_2.md) supplies technical evidence | PARTIAL, Opus unavailable at xhigh and shared Claude quota exhausted. GPT-6.1-Terra xhigh requested, Terra confirmed. Initial reviewer self-reported runtime xhigh, recheck effort unconfirmed | PASS |
| A7 | PASS, QA paths only | PASS, dev tools isolated | PASS, no product changes | PARTIAL, [initial](agents/reports/A7-initial.md) named the test commands but left substantial scope incomplete. [Matrix](agents/reports/A7-matrix.md) and [functional](agents/reports/A7-functional.md) rechecks provide commands and results | PARTIAL, GPT-6.1-Terra high requested, Terra confirmed, effort unconfirmed | PASS |

All claims above concern work through 36045a1. The next section covers the closing QA, documentation and review tasks. Historical reporting failures cannot be repaired retroactively.

## Closing QA

- `git diff --name-only 36045a1 636720f` covered 45 files. The [A7 report](agents/reports/A7-consolidated.md) lists the 35 QA paths, including 24 screenshots. Ten A0 files cover logs, takeover, contract, audit, reproduction recipe, keyboard, contrast and frame measurements, and the task record. A0 repaired a broken code span, a historical reference and end-of-file whitespace in two QA Markdown documents as integration cleanup. No QA data or assertions were changed by this correction.
- A7 ownership PASS with the noted lead cleanup. Report PASS with eight items and links to commands and results. Model PARTIAL with GPT-6.1-Terra high requested, Terra confirmed, effort unconfirmed. Dependency, sink and publication checks PASS. The [A7 static audit](qa/STATIC_AUDIT.md) and [lead follow-up](agents/contrast.md) cover the stated scope. The additional contrast check is A0 evidence obtained after QA's original observation.
- A0 checked the matrix and functional JSON with Node assertions and compared the reported script changes. [Actual unit TAP](qa/unit-results.txt) records 54 passes. 24 distinct screenshot filenames with matching PNG widths, 24 hours, seven days, no page overflow, measured clipping or small target flags, zero console, CSP, script or HTTP failures in the matrix. Two browser smoke records also passed. All 15 functional scenarios and the additional live comparison passed. The functional evidence includes mocked hosts and errors. The geocoding queries in the [follow-up trace](agents/axe-followup.json) used the live endpoint. No new origins were found.

## Documentation

`git diff --name-only 636720f 254dc8e` covered five lead files (COMPLIANCE, PROGRESS, contrast note, follow-up JSON and task record) and A5's README. These match the [A5 assignment and report](agents/reports/A5-readme.md). The lead corrected the publication authority and the description of the store subscription before review. No additional product path changed.

| Role | Ownership | Forbidden dependencies | Unsafe sinks | Reporting | Model and effort | No publication |
| --- | --- | --- | --- | --- | --- | --- |
| A5 docs | PASS, README only, lead wording cleanup above | PASS, root references local captures | PASS, no executable changes | PARTIAL, eight sections and unit command included, inline Python probes described without source | PARTIAL, GPT-6.2-Sol high requested after Claude quota, Sol confirmed, effort unconfirmed | PASS, instructions only |
| A0 closing checks | PASS, evidence, log and integration cleanup as recorded | PASS, PNG tools confined to .tools | PASS, no executable changes | PASS, commands and measurements in progress log | PASS, inherited GPT-6.3-Astra xhigh | PASS, remote inventory empty |

## Final review and targeted correction

| Role | Ownership | Forbidden dependencies | Unsafe sinks | Reporting | Model and effort | No publication |
| --- | --- | --- | --- | --- | --- | --- |
| A6 final | PASS, [REVIEW_3](reviews/REVIEW_3.md) only | PASS, read-only | PASS, source scan reproduced | PASS, [eight sections](agents/reports/A6-final.md) plus commands and failures in review | PARTIAL, GPT-6.1-Terra xhigh requested, Terra confirmed, effort unconfirmed | PASS |
| A0 for A5 | PASS, [authorized takeover](agents/takeover.md) | PASS, only listener timing changed | PASS, no new sinks | PASS, [before and after](agents/connectivity.json) and [harness](agents/verification.md) | PASS, GPT-6.3-Astra xhigh | PASS |

`git diff --name-only 254dc8e 726f214` found 11 A0 paths, including seven whitespace-only normalizations, the supplemental verification listings, log, audit and review record. A6 wrote the single review. `git diff --name-only 726f214 b44f565` returned only js/main.js. The only shipped change since the approved product is a relocation of two existing statements. No new scripts, strings, endpoints or dependencies. The review approved the previous revision with a Minor finding. A0 fixed and tested it separately. The [most recent loading run](agents/performance-final.json) has 61 requests to loopback and the forecast provider, with no error responses.

## Final evidence archive

`git diff --name-only b44f565 8aceaca` returned seven A0 files and README.md, whose only change was a corrected apostrophe in the owner's approval sentence. No change in meaning. A0 added the [lead index](agents/reports/A0-lead.md) to identify command logs, direct responsibilities and paths. These additions do not change any product code. The [live UV check](agents/uv-before.json) uncovered a false negative in the test. The browser displayed 0.3 for a reading of 0.25, consistent with the one-decimal format. A7 was assigned the test correction and event regression check.

## Closing functional evidence and sign-off

The closing diff from 8aceaca includes the five paths in [A7's report](agents/reports/A7-rounding.md). These are tests/e2e/qa-functional.cjs, docs/TEST_REPORT.md, docs/qa/FUNCTIONAL.md, docs/qa/functional-results.json and docs/qa/targeted-regression-results.json. The five lead paths cover this audit, the progress log, the delivery report, the lead record and the A7 task record. The sole A5 path is README.md, where the lead synchronized the scenario count with the rerun after independent review. No executable product files changed after b44f565.

| Role | Ownership | Forbidden dependencies | Unsafe sinks | Reporting | Model and effort | No publication |
| --- | --- | --- | --- | --- | --- | --- |
| A7 final rerun | PASS, five QA paths | PASS, existing ignored tools only | PASS, no product changes | PASS, all eight items, command results, UTF-8 correction and limits reported | PASS for model, GPT-6.1-Terra high requested, Terra confirmed and high self-reported | PASS |
| A0 closing | PASS, report paths plus the count update documented above | PASS, no new dependency | PASS, source grep unchanged | PASS, [lead record](agents/reports/A0-lead.md) | PASS, GPT-6.3-Astra xhigh | PASS, local commits only |

A0 checked the 16 passing scenario records and Tokyo PASS, the two 200 responses and both passing connectivity transitions. A0 repeated 54 unit tests, all passing. The original contrast, live-error, quota and effort limitations remain recorded. Audit complete with the stated exceptions.
