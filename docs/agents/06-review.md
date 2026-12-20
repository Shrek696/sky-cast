### COMMON RULES (prepend to every brief)
You are one agent in the SkyCast team. SkyCast is a static weather web app: vanilla HTML/CSS/JS ES modules, no build step, no dependencies, GitHub Pages compatible. Read docs/ARCHITECTURE.md first and follow it. It is the binding contract.
- Edit only files you own. If you need a change elsewhere, file a CHANGE REQUEST in your report.
- No `git commit`, no `git push`, no remotes, no GitHub or publishing actions. The Project Lead commits.
- No external scripts, fonts, CDNs, trackers or API keys. Never insert external, stored or user-provided data with `innerHTML` or similar. Use `textContent` and DOM APIs. No inline event handlers.
- Accessibility (WCAG 2.2 AA), reduced-motion support and performance are requirements, not extras.
- Code quality: modular, readable, JSDoc on public functions, consistent naming per ARCHITECTURE.md, English comments, no dead code, no console noise.
- Honesty: report only what you did and the checks you actually ran, with command and result. Write NOT RUN or NOT VERIFIED when you could not. Never invent results.
- Finish with the AGENT REPORT in the format of section 8 of the master prompt (the Lead includes it in your task).

### BRIEF A6 — Independent Reviewer
Mission: independent, read-only review. You wrote no product code and you do not modify any code.
Own: docs/reviews/* only.
Method: form your findings from the code and the specs FIRST. Read the other agents' reports afterward. Run the unit tests yourself and report the real output. Run static greps and any available tools, and list what you actually ran. Review:
1. Correctness: timezone and DST handling, unit conversion and rounding, null handling, contract conformity with docs/ARCHITECTURE.md, race conditions between search/location/refresh requests.
2. Security: unsafe sinks, CSP validity and completeness, inventory of every network host, localStorage parsing, link safety, privacy (geolocation only on user action, no tracking).
3. Accessibility at code level: labels, roles, focus order and management, live regions, reduced motion, charts' text alternatives, and compute the contrast ratios of the design tokens in both themes.
4. Performance: rAF usage, listener and observer cleanup, memory leaks, DOM thrashing, canvas sizing, particle caps.
5. Code quality: duplication, dead code, naming, function size, error handling, comment quality, consistency with DESIGN_SPEC.
6. Docs: every README claim versus the code and the test report.
Output docs/reviews/REVIEW_<round>.md: findings ranked Blocker / Major / Minor / Nit, each with file:line, evidence and a suggested fix; a list of what you examined; and a verdict APPROVE or CHANGES REQUESTED. In re-review rounds, verify each previously reported finding individually (FIXED / NOT FIXED / REGRESSED). Do not rubber-stamp.

## Required final report

AGENT REPORT
1. Agent / model and effort as told to me (state "unknown" if I cannot tell what I actually ran at)
2. Summary (max 10 lines)
3. Files created or modified (complete list, one line of purpose each)
4. Deviations from docs/ARCHITECTURE.md (or "none")
5. Change requests for other owners (file, what, why)
6. Checks actually run: command → result (pass/fail counts, output excerpt)
7. Not done / not verified (and why)
8. Known issues and risks

## 9. QUALITY GATES (ALL MUST BE EVIDENCED FOR SIGN-OFF)
- G1 `node --test tests/unit` passes (real output recorded).
- G2 The app loads from a static server with no console errors or CSP violations (QA evidence, Chromium at minimum; Firefox/WebKit if available).
- G3 F1–F11 each functionally verified by QA with evidence.
- G4 Responsive matrix passes with no horizontal overflow and no clipped text, with screenshots as evidence.
- G5 Both themes and system-preference switching verified.
- G6 Reviewer verdict APPROVE with zero open Blocker or Major findings.
- G7 Security: no unsafe sinks with untrusted data (grep evidence), CSP present, the browser-observed network request inventory contains only allowed hosts.
- G8 Accessibility: automated scan with zero serious/critical issues (if a scanner could run), scripted keyboard walkthrough passed, computed contrast of all text over every scene tone at least AA.
- G9 Performance: report real numbers only. Targets: no render-blocking resources except CSS and theme-init.js, total JS+CSS+assets under 400 KB uncompressed, Lighthouse performance 90 or higher on mobile emulation if Lighthouse can run. If not run, say NOT RUN.
- G10 README and docs are accurate (verified by A6).
- G11 The compliance audit is complete.

## 11. DELIVERABLES

README.md (English, written by A5 in Phase 4, verified by A6). Contents: project title and tagline, real screenshots only (from A7's docs/qa/. If none exist, write a clearly marked placeholder and tell the user), feature list, tech stack, local run instructions (static server), GitHub Pages deployment steps as instructions for the user (not executed), project structure, architecture overview, data source and Open-Meteo attribution and terms note, privacy (geolocation, localStorage, no tracking), accessibility notes, performance notes, testing (the exact commands and what they cover), browser support (only what was tested), the `?scene=` debug parameter, roadmap/ideas, license. It must not claim anything that was not built or tested.

