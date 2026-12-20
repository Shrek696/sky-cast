# Compliance audit

## Evidence and scope

The project started at 117ac18. The lead ran `git diff --name-only 117ac18 219c0ae` through an ownership classifier using the rules in [the contract](ARCHITECTURE.md). All 70 paths belonged to the authorized scaffold. These were 15 lead files and 55 placeholders for handoff. The original README and assets/icon.svg were untouched in that commit.

The lead compares each wave with the previous baseline, including `git ls-files --others --exclude-standard` before staging. Shared checkout diffs identify changed files. They cannot independently establish the identity of each writer. Compare the [task records](agents/reports/) against those paths. T3 executedModel is evidence of model identity. A requested option alone cannot confirm the effort applied.

Node, npm packages, browser builds, launcher and lead-only local checks live under ignored .tools/. `git ls-tree -r --name-only 219c0ae -- .tools/` returned no entries. See the [tool log](PROGRESS.md). No credentials, global packages or cloud hosting were required.

## Network scope

The allowed API origins are api.open-meteo.com (forecast), geocoding-api.open-meteo.com (city search) and photon.komoot.io (a single optional reverse request per explicit location action). [Photon demo policy](https://github.com/komoot/photon#demo-server) permits very occasional use with no availability guarantee. A1 verified CORS and HTTP 200. js/api/reverse-geocode.js rounds both coordinates to two decimals, disables retries and falls back to coordinates. Full device coordinates can still reach Open-Meteo and local storage. [Open-Meteo terms](https://open-meteo.com/en/terms) and [data licensing](https://open-meteo.com/en/licence) apply separately from the code license. Reassess the services before increasing traffic or using them commercially.
