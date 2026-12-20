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
