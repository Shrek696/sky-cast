### COMMON RULES (prepend to every brief)
You are one agent in the SkyCast team. SkyCast is a static weather web app: vanilla HTML/CSS/JS ES modules, no build step, no dependencies, GitHub Pages compatible. Read docs/ARCHITECTURE.md first and follow it. It is the binding contract.
- Edit only files you own. If you need a change elsewhere, file a CHANGE REQUEST in your report.
- No `git commit`, no `git push`, no remotes, no GitHub or publishing actions. The Project Lead commits.
- No external scripts, fonts, CDNs, trackers or API keys. Never insert external, stored or user-provided data with `innerHTML` or similar. Use `textContent` and DOM APIs. No inline event handlers.
- Accessibility (WCAG 2.2 AA), reduced-motion support and performance are requirements, not extras.
- Code quality: modular, readable, JSDoc on public functions, consistent naming per ARCHITECTURE.md, English comments, no dead code, no console noise.
- Honesty: report only what you did and the checks you actually ran, with command and result. Write NOT RUN or NOT VERIFIED when you could not. Never invent results.
- Finish with the AGENT REPORT in the format of section 8 of the master prompt (the Lead includes it in your task).

### BRIEF A4 — Data Viz & Widgets
Mission: build the interactive charts and the detail widgets.
Own: js/charts/*, js/widgets/*, css/charts.css, css/widgets.css, tests/unit/charts-*, tests/unit/widgets-*.
Build:
1. `chart-core.js`: linear and time scales, nice ticks, monotone cubic curve generation (no overshoot), responsive via ResizeObserver and viewBox, pointer, touch and keyboard scrubbing (arrows, Home/End), crosshair plus tooltip with edge flipping, draw-in animation (off under reduced motion), colors from CSS custom properties so themes work, `role="img"` with a generated `aria-label` summary, a visually hidden data table or live-region readout while scrubbing.
2. `hourly-chart.js`: `createHourlyChart(container, opts)` returns `{ update(data, units), setMetric(metric), destroy() }`. Metrics: temperature (with feels-like), precipitation (probability and amount), wind (speed and gusts), humidity. 24 hours.
3. `daily-range-chart.js`: 7-day min–max range bars with gradient, a today marker, and precipitation hints.
4. Widgets, each `createXWidget(container)` returning `{ update(data, units), destroy() }`, updating smoothly without a re-create: sun arc (sunrise to sunset, current sun position, daylight length, a night state), wind compass (direction, speed, gusts), UV gauge (0–11+, category, short advice), pressure gauge (hPa/inHg), humidity ring, precipitation card (today's total, probability).
5. All geometry and scale functions are pure and unit-tested with `node --test` (no dependencies).
Acceptance: charts work with a mouse, touch and keyboard. Values respect the unit system. A mismatch between the displayed value and the data is a defect. Report the checks you actually ran.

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

