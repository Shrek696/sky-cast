### COMMON RULES (prepend to every brief)
You are one agent in the SkyCast team. SkyCast is a static weather web app: vanilla HTML/CSS/JS ES modules, no build step, no dependencies, GitHub Pages compatible. Read docs/ARCHITECTURE.md first and follow it. It is the binding contract.
- Edit only files you own. If you need a change elsewhere, file a CHANGE REQUEST in your report.
- No `git commit`, no `git push`, no remotes, no GitHub or publishing actions. The Project Lead commits.
- No external scripts, fonts, CDNs, trackers or API keys. Never insert external, stored or user-provided data with `innerHTML` or similar. Use `textContent` and DOM APIs. No inline event handlers.
- Accessibility (WCAG 2.2 AA), reduced-motion support and performance are requirements, not extras.
- Code quality: modular, readable, JSDoc on public functions, consistent naming per ARCHITECTURE.md, English comments, no dead code, no console noise.
- Honesty: report only what you did and the checks you actually ran, with command and result. Write NOT RUN or NOT VERIFIED when you could not. Never invent results.
- Finish with the AGENT REPORT in the format of section 8 of the master prompt (the Lead includes it in your task).

### BRIEF A1 — Data & Logic
Mission: build the complete, tested data layer.
Own: js/api/*, js/core/*, tests/unit/core-*, tests/unit/api-*, tests/fixtures/*.
Build:
1. `http.js`: fetch wrapper with timeout, AbortController, retry with exponential backoff (network/5xx only), 429 handling, typed errors, response shape validation.
2. `weather.js`: `fetchForecast(location, {signal})` returns the normalized `WeatherModel` from ARCHITECTURE.md. Verify parameter names against the official Open-Meteo docs and a real response first. Fetch metric once. Hourly slicing starts at the current hour in the LOCATION's timezone. Include everything F1–F8 needs (feels-like, humidity, pressure, wind speed/direction/gusts, precipitation amount and probability, cloud cover, UV, sunrise/sunset, weather code, is_day). Investigate whether a batched multi-coordinate request is supported and expose a helper for favorites' current temperatures.
3. `geocoding.js`: `searchCities(query, {signal, language})` with normalized results (name, admin region, country, country code, lat, lon, timezone, population). Handle empty, short and special-character queries.
4. `geolocation.js`: promise wrapper with an error taxonomy (denied, unavailable, timeout, unsupported, insecure context). Never prompt on load.
5. `reverse-geocode.js`: choose a free, keyless, CORS-enabled provider. Verify it by a real request, respect its usage policy, and degrade gracefully to a coordinates label. Report the choice and its terms in your report so the Lead can add its host to the CSP.
6. `units.js`, `format.js`: pure converters (°C/°F, km/h/mph, hPa/inHg, mm/in), rounding rules (never show "-0"), compass labels, UV categories, locale-aware formatting of time and dates in the location's timezone.
7. `wmo.js`: map ALL weather codes that Open-Meteo documents (verify the list) to {label, group, icon key, intensity}.
8. `scene-model.js`: derive the `SceneDescriptor` from a WeatherModel using location-local time and sunrise/sunset, including dawn and dusk phases. Handle polar day and night and missing values.
9. `store.js`, `storage.js`: observable store; safe, versioned, validated localStorage; favorites (deduplicated by rounded coordinates, sensible cap), settings, last location, forecast cache with TTL and stale-while-revalidate.
10. Save one real API response as tests/fixtures (if the network is unavailable, create a clearly labeled synthetic fixture and say so).
Tests: use only `node --test` (no dependencies). All pure modules must be importable in Node without DOM. Cover DST changes, UTC offsets such as +5:45, polar regions, null fields, rounding, unit round-trips, and cache expiry.
Acceptance: all your tests pass, and the signatures match ARCHITECTURE.md exactly.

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

