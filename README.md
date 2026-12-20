# SkyCast

A weather dashboard with an illustrated sky that changes with local conditions and time of day.

![Light desktop dashboard showing Stockholm's current conditions, forecasts, temperature chart and weather details over a sunlit alpine lake](docs/qa/light-1280x800.png)

<details>
<summary>Dark phone layout</summary>

![Dark phone dashboard with a rainy night backdrop and Stockholm's forecast, chart and weather details stacked in one column](docs/qa/dark-390x844.png)

</details>

Both QA captures use a recorded Stockholm forecast and a frozen clock. The light desktop capture forces `clear-day` and the dark phone capture forces `rain-night` through the scene debug parameter. [Full screenshot matrix](docs/qa/MATRIX.md)

## Features

1. **Current weather** with temperature, feels-like, conditions, today's high and low, and a last-updated indicator.
2. **Worldwide city search** with keyboard autocomplete and recently selected places. The first visit shows Stockholm as an example and offers popular cities.
3. **Use my location** requests the device position after a user action and with browser permission. If the place lookup fails, the dashboard labels the forecast with coordinates.
4. **24-hour forecast** with a scrollable strip of conditions, temperatures and precipitation chances.
5. **Seven-day forecast** with daily temperature ranges, conditions and precipitation chances.
6. **Wind and atmosphere** details for speed, direction, gusts, relative humidity and sea-level pressure.
7. **UV and precipitation** details for the current UV index, today's precipitation total and chance.
8. **Sunrise and sunset** in the forecast city's local time, with daylight duration.
9. **Favorites** for up to 12 saved places, with current temperatures fetched in a batch.
10. **Persistent units** switch between °C/km/h/hPa/mm and °F/mph/inHg/in without refetching weather.
11. **Interactive hourly charts** show temperature and feels-like, precipitation, wind or humidity. Inspect an hour with a pointer or the arrow, Home and End keys.

Choose a System, Light or Dark theme and set animations to Auto or Off. The dashboard shows loading, retry, offline and stale-data feedback and can display a saved forecast when the network is unavailable.

## Run locally

SkyCast uses HTML, CSS, native JavaScript modules, SVG charts and CSS/SVG/Canvas scenery. Serve it over HTTP from any static host. The app needs no build, npm packages, API key or application backend.

From the project root, run this with Python 3 and visit <http://127.0.0.1:8080/>. On systems where Python 3 is named `python3`, use that command name. The raised request queue handles concurrent module requests on Windows. Press Ctrl+C to stop the server.

```sh
python -c "from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer; ThreadingHTTPServer.request_queue_size = 128; ThreadingHTTPServer(('127.0.0.1', 8080), SimpleHTTPRequestHandler).serve_forever()"
```

For scene debugging, append `?scene=rain-night` or `?scene=partly-cloudy-dawn` to the URL. The override changes only the illustration. The 36 presets combine nine conditions with night, dawn, day and dusk. [Preset definitions](js/scenes/presets.js)

## Project structure

| Path | Role |
| --- | --- |
| `index.html`, `css/`, `assets/` | Page shell, responsive styles and local icons |
| `js/api/`, `js/core/` | API requests, normalized data, observable state and storage |
| `js/main.js`, `js/ui/` | Startup, dashboard views and interaction |
| `js/scenes/`, `js/charts/`, `js/widgets/` | Scenery, forecast charts and weather details |
| `tests/`, `docs/` | Fixture, test scripts and recorded evidence |

The controller requests the forecast while dashboard modules load. The API layer normalizes the readings and the controller updates a shared store. The main module subscribes to the store and updates the views, which use the forecast city's time zone and convert metric readings for display. The heavier scene modules load when weather arrives or a debug override requests them. [Architecture](docs/ARCHITECTURE.md)

## Data and privacy

- SkyCast adapts Open-Meteo forecast data for display under CC BY 4.0. City search uses Open-Meteo's geocoding service, based on GeoNames. [Forecast API](https://open-meteo.com/en/docs), [data licensing](https://open-meteo.com/en/licence), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), [geocoding API](https://open-meteo.com/en/docs/geocoding-api), [GeoNames](https://www.geonames.org/export/)
- Open-Meteo's free API is for non-commercial use only. Its terms require fewer than 10,000 calls per day, 5,000 per hour and 600 per minute, with limits applied by IP address and application. [Open-Meteo terms](https://open-meteo.com/en/terms)
- When you use device location, SkyCast can make one reverse lookup with coordinates rounded to two decimals. The Photon demo permits very occasional lookups and provides no availability guarantee. The lookup uses data from © OpenStreetMap contributors. [Photon demo policy](https://github.com/komoot/photon#demo-server), [OpenStreetMap copyright and license](https://www.openstreetmap.org/copyright)
- SkyCast includes no analytics or trackers. The browser sends search text to Open-Meteo geocoding and forecast coordinates to Open-Meteo. The forecast request and saved location can contain full-precision device coordinates. Device location requires a secure context, such as HTTPS or loopback, and browser permission.
- The browser's `localStorage` keeps units, theme, animation preference, last location, up to 12 favorites and up to five recent places under `skycast:preferences:v1`. The `skycast:forecasts:v1` cache keeps up to 12 forecasts, keyed by coordinates rounded to two decimals. The 10-minute freshness window controls revalidation, and older entries can still be shown as stale. Clear the site's browser data to remove both records.

## Accessibility and performance

- The interface provides a skip link, visible keyboard focus, a keyboard-operable search combobox and chart, and live status announcements. Auto motion honors the operating system's reduced-motion preference.
- Axe reported zero violations on the tested light phone view and left contrast undecided for 65 nodes. A targeted follow-up measured all 65 at a minimum ratio of 7.283 in that state. Separate dashboard sampling on `e59d025` covered both themes and all 36 settled scenes at desktop and phone sizes, with a minimum ratio of 5.406. Transient states have limited coverage. [QA report](docs/TEST_REPORT.md), [contrast methods and limits](docs/agents/contrast.md)
- The `e59d025` JavaScript, CSS and assets total 363,095 uncompressed bytes. Two isolated Lighthouse 13.9.1 mobile simulations with gzip on loopback scored 96, with 2.7 s LCP in each. The scene loop pauses when the page is hidden. [Size audit](docs/COMPLIANCE.md), [Lighthouse runs](docs/agents/performance.json)

## Testing and browser coverage

From the project root, run the dependency-free unit suite with Node 22.24.0. It covers API validation, storage, units, forecast dates, scenes, charts and widgets. The Windows commands below use the project's ignored local Node binary. If Node is on your PATH, use `node` in place of that path.

```powershell
.\.tools\node\node.exe --test tests/unit
```

For optional browser QA, follow the linked setup for Playwright Core 1.66.1, axe-core 4.14.1 and the Firefox and WebKit browser builds. The scripts use installed Microsoft Edge in headless mode. Start the benchmark guide's server with `python .tools/serve.py` so the app is available at `http://127.0.0.1:8765/sky-cast/`. Run in a disposable checkout to preserve the recorded results because the QA scripts write to `docs/qa/`. [Ignored QA tooling and server setup](docs/agents/benchmark.md)

```powershell
$env:PLAYWRIGHT_BROWSERS_PATH = "$PWD\.tools\browsers"
.\.tools\node\node.exe tests/e2e/qa-functional.cjs
.\.tools\node\node.exe tests/e2e/qa-matrix.cjs
.\.tools\node\node.exe tests/qa/frame-times.cjs
```

- **Unit suite** recorded 54 passes. **Functional QA** covered feature, failure and cache flows in headless Edge on Windows, with 15 scenario passes and a separate passing live Tokyo comparison.
- **Matrix QA** captured both themes at 12 viewport sizes in headless Edge. Firefox and WebKit coverage consists of headless initial-page smoke tests at 390 × 844. Physical devices, real location permission prompts and screen readers remain unverified.
- **Frame timing** samples 180 animation-frame intervals in the forced rain scene in headless Edge. [QA report and results](docs/TEST_REPORT.md)

## GitHub Pages

Publishing requires the project owner?s explicit written approval after the final report. Once approved, create an empty GitHub repository, upload the approved files to its `master` branch and follow these steps.

1. Keep `index.html` and the tracked [`.nojekyll`](.nojekyll) file at the root of `master`. The latter disables Jekyll processing.
2. Open the repository's **Settings → Pages**. Under **Build and deployment**, set **Source** to **Deploy from a branch**.
3. Select **master** and **/(root)**, then click **Save**.
4. When deployment finishes, open the HTTPS site URL shown in Pages settings. [GitHub Pages branch publishing guide](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

## Roadmap ideas

Possible future work includes an installable offline shell, shareable location links and an English/Swedish language switch.

## License

SkyCast code is licensed under the [MIT License](LICENSE). Weather and place data licenses and API service terms apply separately.
