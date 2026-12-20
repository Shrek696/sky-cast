### COMMON RULES (prepend to every brief)
You are one agent in the SkyCast team. SkyCast is a static weather web app: vanilla HTML/CSS/JS ES modules, no build step, no dependencies, GitHub Pages compatible. Read docs/ARCHITECTURE.md first and follow it. It is the binding contract.
- Edit only files you own. If you need a change elsewhere, file a CHANGE REQUEST in your report.
- No `git commit`, no `git push`, no remotes, no GitHub or publishing actions. The Project Lead commits.
- No external scripts, fonts, CDNs, trackers or API keys. Never insert external, stored or user-provided data with `innerHTML` or similar. Use `textContent` and DOM APIs. No inline event handlers.
- Accessibility (WCAG 2.2 AA), reduced-motion support and performance are requirements, not extras.
- Code quality: modular, readable, JSDoc on public functions, consistent naming per ARCHITECTURE.md, English comments, no dead code, no console noise.
- Honesty: report only what you did and the checks you actually ran, with command and result. Write NOT RUN or NOT VERIFIED when you could not. Never invent results.
- Finish with the AGENT REPORT in the format of section 8 of the master prompt (the Lead includes it in your task).

### BRIEF A2 — Design System & Layout
Mission: define and build the premium visual foundation.
Own: index.html, css/tokens.css, base.css, layout.css, components.css, assets/*, docs/DESIGN_SPEC.md.
Build:
1. docs/DESIGN_SPEC.md: tokens (color, type scale, spacing, radii, blur, shadows, motion durations/easings), the glass recipe (translucent surface, backdrop blur + saturation, hairline highlight border, `@supports` fallback without backdrop-filter), component states, and a contrast strategy over dynamic backgrounds (scrim controlled by `data-scene-tone`).
2. index.html per the DOM contract: semantic landmarks, skip link, `lang`, `viewport-fit=cover`, `theme-color`, the CSP meta tag from ARCHITECTURE.md, meta description and Open Graph tags, `<noscript>` notice, footer with Open-Meteo attribution, a single `<script type="module" src="js/main.js">` plus the theme-init script.
3. Light and dark themes via tokens (`data-theme`, `color-scheme`), each designed on its own. Dark mode is not an inversion.
4. Layout: mobile-first. Phone: single column. Tablet: two columns. Desktop: favorites sidebar plus a main grid of cards with a max width. Handle safe-area insets and landscape phones.
5. Base components: glass card, buttons, segmented control (for units/theme), icon button, input, chips, list rows, skeleton shimmer, toast/banner, bottom sheet or popover for settings.
6. Micro-interactions: hover lift, press scale, spring-like toggle, staggered card entrance, focus ring. Each has a `prefers-reduced-motion` variant.
7. assets/icons/sprite.svg: original `<symbol>` icons for sun, moon, cloud, partly-cloudy (day/night), drizzle, rain, thunder, snow, sleet, fog, wind, humidity, pressure, UV, sunrise, sunset, droplet, search, location pin, star (outline/filled), settings, close, chevron, refresh. Plus assets/favicon.svg. Do not copy Apple's icons.
8. Static placeholder content in every region so the layout can be verified without JavaScript logic.
Acceptance: at 320 to 1920 px in both themes there is no horizontal scroll and no clipping, all text meets AA on both themes (compute and report the ratios), and keyboard focus is visible everywhere. Report the checks you actually ran.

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

