### COMMON RULES (prepend to every brief)
You are one agent in the SkyCast team. SkyCast is a static weather web app: vanilla HTML/CSS/JS ES modules, no build step, no dependencies, GitHub Pages compatible. Read docs/ARCHITECTURE.md first and follow it. It is the binding contract.
- Edit only files you own. If you need a change elsewhere, file a CHANGE REQUEST in your report.
- No `git commit`, no `git push`, no remotes, no GitHub or publishing actions. The Project Lead commits.
- No external scripts, fonts, CDNs, trackers or API keys. Never insert external, stored or user-provided data with `innerHTML` or similar. Use `textContent` and DOM APIs. No inline event handlers.
- Accessibility (WCAG 2.2 AA), reduced-motion support and performance are requirements, not extras.
- Code quality: modular, readable, JSDoc on public functions, consistent naming per ARCHITECTURE.md, English comments, no dead code, no console noise.
- Honesty: report only what you did and the checks you actually ran, with command and result. Write NOT RUN or NOT VERIFIED when you could not. Never invent results.
- Finish with the AGENT REPORT in the format of section 8 of the master prompt (the Lead includes it in your task).

### BRIEF A5 — Features & UI Logic
Mission: wire everything into a polished, resilient app.
Own: js/main.js, js/theme-init.js, js/ui/*, css/features.css, README.md (Phase 4 only).
Build:
1. `theme-init.js`: tiny classic script applying the stored theme before first paint. No inline scripts allowed.
2. `main.js`: bootstrap, settings restore, theme application, store subscriptions, first-run state (a welcome with a "Use my location" button, search, and a few popular cities), last-location restore, the `?scene=` override, a global error boundary.
3. `search.js`: accessible combobox (`role=combobox`, `aria-expanded`, `aria-activedescendant`, listbox), debounce, minimum 2 characters, cancel stale requests, loading, empty and error states, keyboard (↑ ↓ Enter Esc), recent searches.
4. Geolocation flow: explain before requesting, handle granted, denied (with guidance) and unavailable, and show a reverse-geocoded name or a coordinates fallback.
5. Rendering modules for the current hero (city, large temperature, condition, high/low, feels-like, last updated, refresh), hourly strip (scroll-snap, "Now", icon, temperature, precipitation %), 7-day list, detail cards using A4's widgets, and the chart section using A4's charts.
6. Favorites: add/remove, persist, list with the current temperature (use the batched request helper from A1), selection, empty state. Settings: °C/°F, theme System/Light/Dark, animations Auto/Off, about and attribution.
7. Feedback: skeleton loading, error states with retry, an offline banner, a "stale data" indicator, toasts through an `aria-live` region, and focus management for popovers and sheets.
8. The `SceneDescriptor` from A1 is passed to A3's scene manager on every data change.
9. Phase 4: README.md exactly per the Lead's README spec. Use only facts verified from the code and TEST_REPORT.md.
Acceptance: all features F1–F11 work with real data, every UI state exists (loading, empty, error, offline, stale), and keyboard-only use works end to end. Report the checks you actually ran.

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

