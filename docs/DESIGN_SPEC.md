# SkyCast design specification

## Composition

An original alpine illustration fills the viewport. The current reading sits over the shaded end of the lake. The sun or moon occupies the open sky on the right. A cloud and rising sun form the product mark. Weather symbols use layered shapes and highlights. Navigation icons use a rounded 24-unit line system. All artwork is local SVG, CSS or canvas.

The upper strip holds the brand, city search, location arrow, unit switch and settings. The forecast takes visual priority over onboarding. On the first visit a live Stockholm example accompanies a compact place picker. The desktop sidebar includes favorites. The main cards contain a horizontal hour strip, seven-day ranges, an interactive chart and six instruments.

## Tokens

| Purpose | Light | Dark |
| --- | --- | --- |
| Primary | #112648 | #f3f8ff |
| Secondary | #344967 | #c3d6ee |
| Accent | #1056b0 | #97d8ff |
| Surface | #f4f9ff at 90% | #0e203b at 86% |
| Solid fallback | #f3f8ff | #10233e |
| Focus | #164cbb | #a4dfff |
| Track | #c6d6ec | #375070 |

System sans-serif with tabular figures. Body 1rem, secondary text typically 0.81–0.94rem, section headings 1.07rem, city 1.625–2.5rem, temperature 5–9.5rem at weight 200. Base spacing uses quarter-rem increments. Gutters scale between 1rem and 5rem, card padding between 1rem and 1.5rem, gap between 0.85rem and 1.25rem. Cards use a 1.4rem radius, 1px highlight, 25px blur with 135% saturation and a diffuse blue shadow. A negative feature query supplies solid surfaces for browsers without backdrop filtering. Light cards resemble frosted ice, dark cards use deep navy with a faint inset edge.

## Contrast and state

The hero uses white on a left-weighted navy veil, with a second gradient along the masthead. The scene manager selects bright (62%) or dim (60%) on wide screens. On narrow screens the gradient adapts to the scene and placement. Forecast cards maintain independent contrast. Unit selection uses a filled background, heavier type and aria-pressed. Favorites swap outline and solid stars. Controls lift 2px on hover and compress on press. The dual-color focus ring survives both light and dark scenery.

The lead computed the following WCAG sRGB ratios using linearized channels, 0.2126/0.7152/0.0722 weights and (lighter + 0.05)/(darker + 0.05). These are isolated layer tests. Worst-case black behind the light surface gives RGB 220/224/230. White behind the dark surface gives RGB 48/63/86. The veil calculation covers its solid left stop, not the fading edge.

| Test | Light / bright | Dark / dim |
| --- | ---: | ---: |
| Main text on composite | 11.36 | 9.99 |
| Secondary text on composite | 6.91 | 7.19 |
| Accent on composite | 5.32 | 6.89 |
| White hero on left stop over pure white | 5.09 | 4.74 |
| Primary location button | 6.63 | 9.99 |

See [QA](TEST_REPORT.md) for measured coverage and exceptions. No whole-site conformance claim follows from token math.

## Behavior

- Mobile starts with one column. At 39rem secondary groups gain a second column. At 44rem daily and trends share a row. At 67rem places occupy the left rail. The shell caps at 81rem. Safe-area insets, dynamic dialog height and compact landscape rules protect small screens.
- Controls use at least 44 CSS pixels. The hour strip snaps and supports arrow buttons, touch and keyboard scrolling. Charts have a live keyboard readout. The settings dialog returns focus to the trigger. Search uses the combobox active-descendant model.
- Feedback uses skeletons, a persistent banner and short announcements. Control feedback runs 180ms with cubic-bezier(.2,.75,.25,1). Card entrances last 520ms with 0–150ms staggering. The scene changes palette over 750ms. Reduced motion and the Off preference remove CSS movement and disable particles, twinkling and lightning. A color transition can still settle. No attention effects are required to read data.
