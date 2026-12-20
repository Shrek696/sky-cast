# Lead contrast sampling

Run on 892a846 using .tools/node/node.exe .tools/contrast.cjs. Headless Edge, Playwright Core and its PNG decoder. The test intercepted the forecast with the captured Stockholm fixture and mounted a paused copy of the real scene manager in the same page. Each setScene call applied the final palette immediately. The forecast and Settings used their normal layout. CSS text fill and text shadows were temporarily suppressed after reading computed foreground colors and text rectangles. SVG axis labels were hidden while sampling backgrounds.

At 1280 × 1900, the entire 1727px dashboard fit the viewport. For each visible nonempty text run plus the placeholder, the test sampled underlying pixels every two CSS pixels within the text bounds, excluding a small edge inset. It compared each pixel's linearized sRGB luminance to the computed text color, using 4.5 for ordinary text and 3.0 for large text. All 10,350 sampled runs met their thresholds. This includes both themes and every settled scene, plus one settings state per theme. The sample does not cover every user value, scroll position, popup, animated frame or device.

| Theme | Tone | Preset or dialog | Text runs | Lowest ratio | Failed |
| --- | --- | --- | ---: | ---: | ---: |
| light | dim | clear-night | 143 | 5.461 | 0 |
| light | bright | clear-dawn | 143 | 5.672 | 0 |
| light | bright | clear-day | 143 | 5.661 | 0 |
| light | dim | clear-dusk | 143 | 5.574 | 0 |
| light | dim | partly-cloudy-night | 143 | 5.461 | 0 |
| light | bright | partly-cloudy-dawn | 143 | 5.672 | 0 |
| light | bright | partly-cloudy-day | 143 | 5.661 | 0 |
| light | dim | partly-cloudy-dusk | 143 | 5.574 | 0 |
| light | dim | overcast-night | 143 | 5.461 | 0 |
| light | dim | overcast-dawn | 143 | 5.564 | 0 |
| light | bright | overcast-day | 143 | 5.668 | 0 |
| light | dim | overcast-dusk | 143 | 5.523 | 0 |
| light | dim | fog-night | 143 | 5.512 | 0 |
| light | bright | fog-dawn | 143 | 5.769 | 0 |
| light | bright | fog-day | 143 | 5.769 | 0 |
| light | dim | fog-dusk | 143 | 5.612 | 0 |
| light | dim | drizzle-night | 143 | 5.461 | 0 |
| light | dim | drizzle-dawn | 143 | 5.564 | 0 |
| light | bright | drizzle-day | 143 | 5.668 | 0 |
| light | dim | drizzle-dusk | 143 | 5.512 | 0 |
| light | dim | rain-night | 143 | 5.461 | 0 |
| light | dim | rain-dawn | 143 | 5.512 | 0 |
| light | dim | rain-day | 143 | 5.553 | 0 |
| light | dim | rain-dusk | 143 | 5.512 | 0 |
| light | dim | thunderstorm-night | 143 | 5.41 | 0 |
| light | dim | thunderstorm-dawn | 143 | 5.461 | 0 |
| light | dim | thunderstorm-day | 143 | 5.512 | 0 |
| light | dim | thunderstorm-dusk | 143 | 5.461 | 0 |
| light | dim | snow-night | 143 | 5.501 | 0 |
| light | bright | snow-dawn | 143 | 5.72 | 0 |
| light | bright | snow-day | 143 | 5.72 | 0 |
| light | dim | snow-dusk | 143 | 5.568 | 0 |
| light | dim | sleet-night | 143 | 5.461 | 0 |
| light | dim | sleet-dawn | 143 | 5.564 | 0 |
| light | bright | sleet-day | 143 | 5.705 | 0 |
| light | dim | sleet-dusk | 143 | 5.553 | 0 |
| light |  | settings | 27 | 7.465 | 0 |
| dark | dim | clear-night | 143 | 7.755 | 0 |
| dark | bright | clear-dawn | 143 | 6.182 | 0 |
| dark | bright | clear-day | 143 | 5.831 | 0 |
| dark | dim | clear-dusk | 143 | 6.867 | 0 |
| dark | dim | partly-cloudy-night | 143 | 7.74 | 0 |
| dark | bright | partly-cloudy-dawn | 143 | 6.198 | 0 |
| dark | bright | partly-cloudy-day | 143 | 5.935 | 0 |
| dark | dim | partly-cloudy-dusk | 143 | 6.874 | 0 |
| dark | dim | overcast-night | 143 | 7.97 | 0 |
| dark | dim | overcast-dawn | 143 | 7.188 | 0 |
| dark | bright | overcast-day | 143 | 6.176 | 0 |
| dark | dim | overcast-dusk | 143 | 7.394 | 0 |
| dark | dim | fog-night | 143 | 7.524 | 0 |
| dark | bright | fog-dawn | 143 | 5.872 | 0 |
| dark | bright | fog-day | 143 | 5.8 | 0 |
| dark | dim | fog-dusk | 143 | 6.94 | 0 |
| dark | dim | drizzle-night | 143 | 7.869 | 0 |
| dark | dim | drizzle-dawn | 143 | 7.191 | 0 |
| dark | bright | drizzle-day | 143 | 6.201 | 0 |
| dark | dim | drizzle-dusk | 143 | 7.396 | 0 |
| dark | dim | rain-night | 143 | 8.001 | 0 |
| dark | dim | rain-dawn | 143 | 7.412 | 0 |
| dark | dim | rain-day | 143 | 7.097 | 0 |
| dark | dim | rain-dusk | 143 | 7.522 | 0 |
| dark | dim | thunderstorm-night | 143 | 8.114 | 0 |
| dark | dim | thunderstorm-dawn | 143 | 7.737 | 0 |
| dark | dim | thunderstorm-day | 143 | 7.538 | 0 |
| dark | dim | thunderstorm-dusk | 143 | 7.868 | 0 |
| dark | dim | snow-night | 143 | 7.61 | 0 |
| dark | bright | snow-dawn | 143 | 5.891 | 0 |
| dark | bright | snow-day | 143 | 5.814 | 0 |
| dark | dim | snow-dusk | 143 | 7.038 | 0 |
| dark | dim | sleet-night | 143 | 7.869 | 0 |
| dark | dim | sleet-dawn | 143 | 7.191 | 0 |
| dark | bright | sleet-day | 143 | 6.176 | 0 |
| dark | dim | sleet-dusk | 143 | 7.301 | 0 |
| dark |  | settings | 27 | 8.015 | 0 |

## Repeat on e59d025

[All 436 samples](contrast-final.csv) use the same headless Edge procedure after waiting for the asynchronously loaded scene. The fixture supplied forecast readings while the city clock continued to advance. Tests ran through the loopback server and loaded no remote artwork.

| Headless measurement | Command | Samples | Runs | Minimum ratio | Below AA |
| --- | --- | ---: | ---: | ---: | ---: |
| 1280 × 1900 | `.tools/node/node.exe .tools/contrast-final.cjs` | 74 | 10350 | 5.410 | 0 |
| 390 × 844 | `.tools/node/node.exe .tools/contrast-final.cjs --mobile` | 362 | 10134 | 5.406 | 0 |

Each measurement included light and dark themes, all 36 scene presets and one dialog per theme. The phone measurement repeated the page at vertical offsets 0, 744, 1488, 2232 and 2612 CSS pixels. Overlapping views can count the same label more than once. The lowest mobile sample occurred in the light theme at 1488px, a compass label over the clear night scene. This separate check covers text on translucent surfaces that an automated scanner could not classify. It does not certify screen-reader output or every transient state.

## Follow-up on the 65 inconclusive axe nodes

A0 ran `.tools/node/node.exe .tools/axe_follow.cjs` with headless Edge, Playwright Core and axe-core at 390 × 844, light theme, reduced motion and clear-day. The Stockholm forecast was intercepted. A fresh scan returned no violations and 65 unresolved contrast targets, matching the QA count. [Raw target selectors and minimum ratios](axe-followup.json) include 8 SVG text labels on the temperature chart and 57 text elements in hours 6–24 outside the initially visible strip.

The first vertical pass could reach the eight axis labels only. The final pass scrolled the hourly list horizontally as well, rejected rectangles outside the clipping region and measured all 65 distinct selectors. Each foreground was read from its computed text color or SVG fill. With glyphs hidden, the test compared the underlying pixels inside each text rectangle at one-pixel spacing, excluding the outer edge. The lowest ratio among the 65 was 7.283, above 4.5. Axe itself still reports the items as incomplete. This is separate pixel evidence for that state.

The same run used two live geocoding queries. An invented city returned no matches and Stockholm returned a selectable result. ArrowDown highlighted the first Stockholm entry. Escape closed the list. Both requests returned 200. No page errors or CSP events were recorded. The empty message and 12 visible suggestion text runs passed, with minima of 8.687 and 7.125. The forecast response marked 200 in the trace came from the local fixture. No GPS was used.
