## 4. PRODUCT SPECIFICATION

Required features:
- F1 Current weather from Open-Meteo: temperature, feels-like, condition, today's high/low.
- F2 Worldwide city search with accessible autocomplete.
- F3 Automatic location detection, only after an explicit user action and browser permission.
- F4 24-hour hourly forecast.
- F5 7-day forecast.
- F6 Wind speed (plus direction and gusts), humidity, pressure.
- F7 UV index and precipitation (amount and probability).
- F8 Sunrise and sunset.
- F9 Favorite cities, persisted.
- F10 °C / °F toggle, persisted (the toggle switches the whole unit system: °C/km/h/hPa/mm versus °F/mph/inHg/in).
- F11 Interactive charts.

Design:
- Inspired by Apple Weather, but original. Do not copy Apple assets, SF Symbols, branding or trademarks. Icons are original SVG artwork.
- Minimal premium look, glassmorphism, large light-weight hero temperature, tabular numerals.
- Dynamic backgrounds by weather condition AND time of day, computed in the searched location's timezone.
- Realistic animation for rain, snow, clouds, sunshine, plus stars, fog and lightning.
- Smooth transitions and micro-interactions.
- Dark and light mode, both genuinely designed. Default follows the system, with a manual override (System / Light / Dark).
- Fully responsive from 320 px to 1920 px, including landscape phones and safe-area insets.

Approved enhancement pool: you may approve at most 4, only after all core features are implemented and tested, and each decision is recorded in docs/PROGRESS.md. Candidates: moon phase, air quality (Open-Meteo Air Quality API, verify it first), installable PWA with an offline shell (must work under a GitHub Pages subpath), EN/SV UI toggle, shareable URL hash, keyboard shortcut "/" to focus search. Do not add anything else.

## 5. BINDING TECHNICAL DECISIONS
- Static site: HTML5, CSS3, vanilla JavaScript ES modules. No build step, no bundler, no framework, no runtime dependency, no backend. Relative paths only, so it works under a GitHub Pages project subpath. Add `.nojekyll`. ES modules require http, so local use is via any static server (document it in the README).
- Data: fetch weather once in metric units and convert client-side, so unit toggling never refetches. Use `timezone=auto`. All "now", hourly slicing, sunrise/sunset and day/night logic use the LOCATION's timezone (via the API's UTC offset), never the user's. Agent A1 must verify the exact parameter names against the official Open-Meteo documentation and a real response before coding. Do not rely on memory. Hints only: `current`, `hourly`, `daily`, `forecast_days`, `timezone`; check whether multiple coordinates can be batched in one request (useful for favorites).
- Attribution to Open-Meteo is shown in the UI footer and the README. Verify the current terms at open-meteo.com and state them in the README.
- State: one small observable store. Persistence in `localStorage`, always in try/catch, versioned schema, validated on read. Stores favorites, unit system, theme preference, last location and a forecast cache (TTL about 10 minutes, stale-while-revalidate, offline fallback with a visible "last updated" label).
- Network: AbortController, timeouts, retry with backoff for network/5xx errors only, 429 handling, response shape validation, typed errors with user-friendly messages. Search is debounced (about 300 ms) and cancels stale requests.
- Charts: hand-written SVG, no chart library. Scenes: CSS gradients + canvas particle layers + CSS/SVG clouds, driven by a `SceneDescriptor`.
- Security: external or stored data is never inserted with `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `document.write`, `eval` or `new Function`. Use `textContent` and DOM APIs. No inline event handlers or inline scripts. Add a strict Content-Security-Policy via `<meta http-equiv>` that whitelists only the allowed hosts. External links use `rel="noopener noreferrer"`. Geolocation is never requested on page load.
- Accessibility (WCAG 2.2 AA is the target): semantic landmarks, skip link, visible `:focus-visible`, ARIA combobox pattern for search, live regions for updates, touch targets of at least 44 px, no color-only information, text contrast verified over every scene tone, `prefers-reduced-motion` respected everywhere, charts with text alternatives and keyboard operation.
- Photosensitivity: lightning must never flash more than 3 times per second, and is disabled under reduced motion.
- Performance: one `requestAnimationFrame` loop for scenes, pause when `document.hidden`, particle counts scaled to viewport and adaptive to measured frame time, devicePixelRatio capped at 2, animate only `transform` and `opacity` where possible, clean up all listeners and observers, no layout thrashing. Fonts are a system font stack (an SF-like feel without external files).
- Debug: a documented `?scene=<preset>` URL parameter forces a weather/time scene (e.g. `rain-night`) for testing and demos.
