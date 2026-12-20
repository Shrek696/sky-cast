# SkyCast engineering contract

## Scope and owners

Read your complete assignment in docs/agents first after this contract. Shared checkout. English UI, code, comments, docs and reports. ES2022 native modules only, relative imports including .js, 2 spaces, JSDoc for each public function. Small named functions, no globals, dead code or console noise. No dependencies, builds, keys, remote media, unsafe HTML sinks, handlers in markup, inline scripts or string-based style attributes. Use DOM, textContent, SVG attributes or style.setProperty. Safe external links with rel="noopener noreferrer". No enhancements. Only the lead commits. No publishing or remote actions. No visible browser windows. Use only ignored .tools for local dev dependencies. Node binary in PowerShell is .\.tools\node\node.exe (v22.24.0). Unit tests use node:test, *.test.js naming.

```text
A0  .gitignore .nojekyll LICENSE docs/{ARCHITECTURE,PROGRESS,COMPLIANCE,FINAL_REPORT}.md docs/agents/ tests/unit/index.js
A1  js/api/{http,weather,geocoding,geolocation,reverse-geocode}.js
    js/core/{store,storage,units,format,wmo,scene-model}.js tests/unit/{core-,api-}* tests/fixtures/
A2  index.html css/{tokens,base,layout,components}.css assets/{favicon.svg,icons/sprite.svg} docs/DESIGN_SPEC.md
A3  css/atmosphere.css js/scenes/{scene-manager,sky-palettes,presets}.js
    js/scenes/layers/{stars,sun,clouds,rain,snow,fog,lightning}.js tests/scene-lab.html tests/unit/scenes-*
A4  js/charts/{chart-core,hourly-chart,daily-range-chart}.js css/{charts,widgets}.css
    js/widgets/{sun-arc,wind-compass,uv-gauge,pressure-gauge,humidity-ring,precip-card}.js tests/unit/{charts-,widgets-}*
A5  js/{main,theme-init}.js js/ui/{search,current,hourly,daily,details,favorites,settings,feedback,strings}.js
    css/features.css README.md (Phase 4 only)
A6  docs/reviews/REVIEW_<round>.md
A7  tests/e2e/ tests/qa/ docs/TEST_REPORT.md docs/qa/
```

## Interfaces

```js
/** @typedef {number|null} N */
/** @typedef {'metric'|'imperial'} Units */
/** @typedef {{name:string,lat:number,lon:number,timezone?:string,utcOffsetSeconds?:number,admin?:string,country?:string,countryCode?:string,population?:N}} Location */
/** @typedef {{units:Units,theme:'system'|'light'|'dark',animations:'auto'|'off'}} Settings */
/** @typedef {{settings:Settings,favorites:Location[],lastLocation:Location|null,recent:Location[]}} Preferences */
/** @typedef {{time:string,temperatureC:N,feelsLikeC:N,weatherCode:N,isDay:boolean,windSpeedKmh:N,windGustsKmh:N,windDirectionDeg:N,humidity:N,pressureHpa:N,precipitationMm:N,precipitationProbability:N,uvIndex:N,cloudCover:N}} Reading */
/** @typedef {{date:string,minC:N,maxC:N,weatherCode:N,sunrise:string|null,sunset:string|null,precipitationMm:N,precipitationProbability:N,uvIndexMax:N}} Day */
/** @typedef {{location:Location & {timezone:string, utcOffsetSeconds:number},current:Reading,hourly:Reading[],daily:Day[],fetchedAt:number}} WeatherModel */
/** @typedef {'clear'|'partly-cloudy'|'overcast'|'fog'|'drizzle'|'rain'|'thunderstorm'|'snow'|'sleet'} Condition */
/** @typedef {{condition:Condition,intensity:number,phase:'night'|'dawn'|'day'|'dusk',isDay:boolean,cloudCover:number,windSpeedKmh:number,temperatureC:number}} SceneDescriptor */
/** @typedef {'aborted'|'timeout'|'network'|'rate-limit'|'http'|'invalid-data'|'denied'|'unavailable'|'unsupported'|'insecure'} ErrorCode */
/** @module js/api/http.js @description requestJSON(url, { signal, timeoutMs, retries, validate } = {}) => Promise<unknown> */
/** @module js/api/http.js @description SkyCastError extends Error { code, status?, retryAfter? } */
/** @module js/api/weather.js @description fetchForecast(location, { signal } = {}) => Promise<WeatherModel> */
/** @module js/api/weather.js @description fetchFavoriteWeather(locations, { signal } = {}) => Promise<Array<{location: Location, temperatureC: N, weatherCode: N, isDay: boolean}>> */
/** @module js/api/geocoding.js @description searchCities(query, { signal, language = 'en' } = {}) => Promise<Location[]> */
/** @module js/api/geolocation.js @description getPosition() => Promise<{lat: number, lon: number}> */
/** @module js/api/reverse-geocode.js @description reverseGeocode({lat, lon}, { signal } = {}) => Promise<Location> */
/** @module js/core/units.js @description temperature(c, units) => N */
/** @module js/core/units.js @description speed(kmh, units) => N */
/** @module js/core/units.js @description pressure(hpa, units) => N */
/** @module js/core/units.js @description precipitation(mm, units) => N */
/** @module js/core/units.js @description unitLabels(units) => {temperature: '°C'|'°F', speed: 'km/h'|'mph', pressure: 'hPa'|'inHg', precipitation: 'mm'|'in'} */
/** @module js/core/units.js @description round(value, digits = 0) => N */
/** @module js/core/format.js @description formatTime(localIso, locale = 'en-GB') => string */
/** @module js/core/format.js @description formatDate(localIso, locale = 'en-GB') => string */
/** @module js/core/format.js @description compass(degrees) => string */
/** @module js/core/format.js @description uvCategory(uv) => string */
/** @module js/core/format.js @description localIsoAt(epochMs, location) => string */
/** @module js/core/wmo.js @description describeWeather(code, isDay = true) => { label: string, group: Condition, icon: string, intensity: number } */
/** @module js/core/scene-model.js @description deriveScene(model) => SceneDescriptor */
/** @module js/core/store.js @description createStore(initialState) => {getState(), setState(patch), subscribe(fn) => unsubscribe} */
/** @module js/core/storage.js @description loadPreferences() => Preferences */
/** @module js/core/storage.js @description savePreferences(preferences) => boolean */
/** @module js/core/storage.js @description locationKey(location) => string */
/** @module js/core/storage.js @description readForecast(location, nowMs = Date.now()) => { model: WeatherModel, stale: boolean } | null */
/** @module js/core/storage.js @description saveForecast(model) => boolean */
/** @module js/charts/chart-core.js @description Chart internals for A4 */
/** @module js/charts/hourly-chart.js @description createHourlyChart(container, opts = {}) => {update(hourly, units), setMetric(metric), destroy()} */
/** @module js/charts/daily-range-chart.js @description createDailyRangeChart(container) => {update(model, units), destroy()} */
/** @module js/widgets/sun-arc.js @description createSunWidget(container) => {update(model, units), destroy()} */
/** @module js/widgets/wind-compass.js @description createWindWidget(container) => {update(model, units), destroy()} */
/** @module js/widgets/uv-gauge.js @description createUvWidget(container) => {update(model, units), destroy()} */
/** @module js/widgets/pressure-gauge.js @description createPressureWidget(container) => {update(model, units), destroy()} */
/** @module js/widgets/humidity-ring.js @description createHumidityWidget(container) => {update(model, units), destroy()} */
/** @module js/widgets/precip-card.js @description createPrecipWidget(container) => {update(model, units), destroy()} */
/** @module js/scenes/scene-manager.js @description createSceneManager(rootEl) => {setScene(descriptor), setReducedMotion(bool), pause(), resume(), destroy()} */
/** @module js/scenes/presets.js @description PRESETS: Record<string, SceneDescriptor> */
```

All names above are named exports except type aliases and internals. Any additions within an owner are private to that area. SkyCastError.code is ErrorCode. Abort is silent. Missing numeric observations are null, rendered as an em dash. Percentages 0–100, intensity 0–1, hPa at sea level. Daily probability is max. All temperatures °C internally. Dates YYYY-MM-DD and local ISO YYYY-MM-DDTHH:mm are wall time at the forecast city. Use API timezone=auto and its offset, prefer IANA for real instants across DST. Never parse bare local ISO in the device timezone. fetchedAt is epoch milliseconds. Render 24 entries starting in the current forecast hour and 7 days starting today. Return a coordinates label if reverse lookup fails. Keep ordered hourly samples one hour apart even if a local DST clock label repeats or skips.

## State

A1 provides an observable, A5 owns its single instance and effects. Store keys include settings, favorites, lastLocation, recent, weather (WeatherModel|null), status (idle, loading, ready, error), stale, offline and error. setState shallow-merges a patch and notifies subscribers (nextState, previousState). No global event bus. Cancel outdated requests and guard commits by request generation. Explicit refresh bypasses cache. Show cache immediately, revalidate expired entries when online, retain timestamp and stale indication on failure. No network request on unit change. Settings default to metric, system, auto.

- localStorage **skycast:preferences:v1** stores {version:1, settings, favorites, lastLocation, recent}. A5 theme-init reads .settings.theme only after validation. A1 validates full schema, catches all storage errors and returns defaults. Key by lat/lon rounded to two decimals, cap 12 favorites and 5 recent.
- **skycast:forecasts:v1** stores {version:1, entries} keyed by locationKey, each entry a validated WeatherModel. Bound cache to 12, TTL 600000 ms. Persistence is best effort.

## Visual and DOM agreement

Aim for a serene, richly illustrated panoramic weather dashboard. Original art direction with a luminous layered alpine lake, crisp ridgelines, subtle reflections and pine silhouettes, a luminous sun or moon on the right, soft cinematic clouds and a condition-specific sky. Cool cobalt, periwinkle, apricot highlights and midnight blue. A3 owns the full-bleed scenery, including an original lightweight landscape drawn in code or inline SVG DOM, with key detail high enough to be visible behind the hero. Avoid a flat gradient or oversized geometric blobs. A2 keeps room for the scene, A5 keeps hero content compact. Use contrast-controlled surfaces, not dozens of nested boxes. A generous airy illustration and large lightweight temperature should dominate the first screen. Sophisticated, legible typography, detailed two-tone weather icons, sparing saturation. No promotional copy.

- A2 provides the full static shell. html[data-theme=light|dark][data-units=metric|imperial][data-scene-tone=bright|dim][data-motion=auto|off]. A5 sets resolved theme, units and motion. A3 sets data-scene-tone on document.documentElement. A3 mounts only in the fixed viewport #sky (aria-hidden, pointer-events none, z 0). A2 leaves body transparent behind the app. A2 may apply a subtle localized scrim. No full-screen opaque wash. A5 passes #sky to manager. Match reduced motion even in auto.
- Header above main. A2 makes original SkyCast symbol + wordmark, #search (div mount), #locate (icon button), #units (div mount for segmented °C °F), #open-settings (icon button). At narrow sizes wrap search to its own row. A5 owns listeners on both fixed buttons. Header z 30, search lists z 40, toasts z 50, native dialog top layer. Skip link to #app.
- A2 provides main#app (z auto), with #welcome (div mount, full width of the places column), #current (section, airy panoramic hero, no opaque card), #favorites (aside.sc-card, desktop sidebar), #hourly (section.sc-card), #daily (section.sc-card), #chart (section.sc-card), #details (section, grid of six widgets). Give each accessible names. Keep hero and header spacious above the grid. At desktop, favorites at left of forecast area, hourly full remaining width then daily and chart, details below. Phone single column, prioritize forecast before favorites. #settings is a native dialog, #banner a hidden div, #status a visually hidden role=status aria-live=polite aria-atomic=true, #toast a separate hidden visible-toast mount. Footer links to Open-Meteo and identifies data as adapted. A5 replaces only interiors of mounts, supplies their headings and handles all interactions. A2 placeholder children must be replaceable. A5 replaces placeholders on start. The welcome panel and favorites are grouped to keep the illustrated hero visible.
- A5 first run welcome is compact, includes Use my location and a few popular city buttons. Show a real example forecast for Stockholm on first run alongside the welcome so visitors see a working dashboard. No implied location detection. Never ask permission without an explicit user gesture. Restore saved location on subsequent visits. Hero left-aligned over sky with city and local time, temperature, condition, high/low and feels-like, favorite and refresh actions. Do not duplicate header. Limit copy, no onboarding wall. A5 handles all search markup and settings interior, and recent cities.
- A4 owns whole daily range list including labels, icons, lows, highs, bars and rain hints. A5 daily.js provides heading and mount only. A5 creates chart heading and metric selector for temperature (default), precipitation, wind, humidity. Pass model.hourly to hourly chart, complete model to daily chart and widgets. A5 creates six article.sc-card mounts as direct children of #details. A4 adds widget contents including headings, no nested cards. Support narrow widths and nullable data, no fixed minimum chart container width.
- CSS uses sc- BEM, --sc-* tokens. A2 provides .sc-card (includes padding), .sc-button, .sc-icon-button, .sc-segmented (children button[aria-pressed]), .sc-input, .sc-chip, .sc-skeleton, .sc-heading, .sc-icon, .sc-sr-only. Shared tokens --sc-text, --sc-muted, --sc-accent, --sc-surface, --sc-border, --sc-radius, --sc-focus, --sc-track, --sc-hero-text. A5 scopes custom styles to its content. A3 scene styles isolated to #sky and scene lab. A2 handles grid, safe areas, hidden attribute, base focus, global reduced motion. All owners respect min target 44px.
- A2 symbols via relative assets/icons/sprite.svg#<id> with viewBox 0 0 24 24, IDs sun moon cloud partly-cloudy partly-cloudy-night drizzle rain thunder snow sleet fog wind humidity pressure uv sunrise sunset droplet search location star star-filled settings close chevron refresh. A1 returns these exact weather icon names. A4/A5 reference them via use href.
- Debug ?scene=<condition>-<phase> covers the Cartesian product of the nine Condition strings and night, dawn, day, dusk (36 presets, e.g. partly-cloudy-dawn and rain-night). Use Object.hasOwn on PRESETS. Ignore invalid keys. Only scenery changes.

## Policy and verification

Exact CSP for index.html. Only the three connect-src hosts may supply runtime data. A1 verified Photon for occasional user-initiated reverse lookups. Send coordinates rounded to two decimals, make one attempt and fall back to a coordinate label. No background reverse requests. See [Photon demo restrictions](https://github.com/komoot/photon#demo-server). Credit OpenStreetMap contributors, GeoNames and adapted Open-Meteo data with license links. No analytics, CDN, runtime library, worker or external fonts.

```text
default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; font-src 'self'; connect-src https://api.open-meteo.com https://geocoding-api.open-meteo.com https://photon.komoot.io; base-uri 'none'; object-src 'none'; form-action 'none'
```

Run .tools/node/node.exe --test tests/unit from project root. Add no dependencies to tests/unit. Browser QA by A7 is automated headless only, no visible app windows. Log real measurements and limitations. No agents message one another. Send change requests in your report. Only A0 updates PROGRESS.md.

## AGENT REPORT

1. Agent / model and effort as told to me (state "unknown" if I cannot tell what I actually ran at)
2. Summary (max 10 lines)
3. Files created or modified (complete list, one line of purpose each)
4. Deviations from docs/ARCHITECTURE.md (or "none")
5. Change requests for other owners (file, what, why)
6. Checks actually run: command → result (pass/fail counts, output excerpt)
7. Not done / not verified (and why)
8. Known issues and risks

## Integrated startup

The classic theme script sets the initial preference before paint. The main module starts the controller and imports the UI factories from the private js/ui/dashboard.js module while the data request is in flight. The first render reads the latest store snapshot, including synchronous cache hits. The first forecast or a scene override starts the optional illustration import. The settled scene uses the latest state at import completion. Without artwork the forecast remains usable on a static sky. The private js/ui/solar.js helper projects observation data to the current city clock for solar displays.
