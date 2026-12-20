### COMMON RULES (prepend to every brief)
You are one agent in the SkyCast team. SkyCast is a static weather web app: vanilla HTML/CSS/JS ES modules, no build step, no dependencies, GitHub Pages compatible. Read docs/ARCHITECTURE.md first and follow it. It is the binding contract.
- Edit only files you own. If you need a change elsewhere, file a CHANGE REQUEST in your report.
- No `git commit`, no `git push`, no remotes, no GitHub or publishing actions. The Project Lead commits.
- No external scripts, fonts, CDNs, trackers or API keys. Never insert external, stored or user-provided data with `innerHTML` or similar. Use `textContent` and DOM APIs. No inline event handlers.
- Accessibility (WCAG 2.2 AA), reduced-motion support and performance are requirements, not extras.
- Code quality: modular, readable, JSDoc on public functions, consistent naming per ARCHITECTURE.md, English comments, no dead code, no console noise.
- Honesty: report only what you did and the checks you actually ran, with command and result. Write NOT RUN or NOT VERIFIED when you could not. Never invent results.
- Finish with the AGENT REPORT in the format of section 8 of the master prompt (the Lead includes it in your task).

### BRIEF A3 — Atmosphere & Animation
Mission: make the weather feel real, smoothly and cheaply.
Own: css/atmosphere.css, js/scenes/*, tests/scene-lab.html, tests/unit/scenes-*.
Build:
1. `createSceneManager(rootEl)` returning `{ setScene(descriptor), setReducedMotion(bool), pause(), resume(), destroy() }`. Crossfade between scenes (at least 600 ms) with no flash. Set `data-scene-tone` (`bright`|`dim`) on the root for text contrast.
2. `sky-palettes.js`: gradient palettes for condition × phase (clear, partly cloudy, overcast, fog, drizzle, rain, thunderstorm, snow, sleet/freezing) × (night, dawn, day, dusk), with smooth interpolation across phase boundaries.
3. Layers: stars with twinkle, sun glow and rays, multi-layer parallax clouds with a soft volumetric look driven by cloud cover, canvas rain (intensity, wind slant, ground splashes), canvas snow (depth layers, wobble), drifting fog bands, lightning (a bolt plus a sky flash, at most 3 flashes per second, off under reduced motion).
4. Performance: a single rAF loop, paused when the tab is hidden, particle counts scaled by viewport area and adapted to measured frame time, DPR capped at 2, full cleanup in `destroy()`.
5. Reduced motion: a static gradient with static clouds, no flashes, no particles.
6. `presets.js`: exports the `?scene=` preset list (all condition × phase combinations that make sense) with descriptors.
7. tests/scene-lab.html: a dependency-free page that loads the scene manager and lets a tester switch presets, toggle reduced motion, and see a frame-time readout.
Acceptance: every preset renders without console errors, transitions are smooth, memory does not grow across repeated scene switches (describe how you checked), and all your pure logic has unit tests. Report real measurements only.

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

