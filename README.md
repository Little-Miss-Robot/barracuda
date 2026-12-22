# Barracuda

Barracuda crawls a site, screenshots each page, and compares the result with the approved baseline 
for that site. Review the diffs in a local web UI, then approve a run when it should become the new baseline.

## Requirements

- Node.js 24 and npm
- Chromium for Playwright

Install dependencies and the browser:

```sh
npm install
npx playwright install chromium
cd ui && npm install
```

Captured runs are written to `storage/`, which is gitignored.

## Run locally

Run `npm run dev` from the repository root and open http://localhost:4311.
The UI proxies API and image requests to http://localhost:4310.

You can also run `npm run serve` and `npm run ui` in separate terminals.

Copy `.env.example` to `.env` in the repository root to override defaults. Restart both services after changes.

| Variable | Default | Purpose |
| --- | --- | --- |
| BARRACUDA_API_PORT | 4310 | Express port. Also accepts PORT as a fallback |
| BARRACUDA_UI_PORT | 4311 | Vite port. Fails if occupied |
| BARRACUDA_STORAGE_PATH | ./storage | Data directory, relative to the repository or absolute |
| BARRACUDA_CONCURRENCY | 4 | Default parallel pages per run, from 1 to 16. Saved project settings take precedence |

## What a run does

1. Select the URLs using the project settings.
2. Capture each resolution in turn, with up to `concurrency` pages in parallel. Set 1 for sites that need sequential visits.
3. Compare against the approved baseline and record discovery, capture, comparison and total times in milliseconds.

Custom page and sitemap URLs must start with a single `/` or an absolute HTTP(S) URL with a host.
Use forward slashes in paths. Barracuda rejects backslashes, tabs and line breaks before the query
or fragment because browsers can interpret them as a change of host. Custom URLs may point to other
origins. Sitemaps must match the project's scheme, host and effective port.

The default viewport is 1440×900. Chromium waits for load and web fonts. With `fullPage` enabled (default),
it scrolls to trigger lazy loading and waits for images to decode. The screenshot script runs before
the optional `delayMs` (0–60,000). CSS animations are disabled during capture. Navigation uses
`timeoutMs` (default 30,000, range 1–300,000).

The first completed run without comparison errors becomes the baseline. Approve a later run to replace it.
A run with no matching pages or no successful screenshots fails. Missing screenshots are reported as errors.
Identical PNGs bypass pixel comparison. Only changed pages get diff files.

## Live scans and review

The UI polls `GET /api/runs/:runId` every two seconds for queued and running scans. Polling stops when a scan finishes.
The sidebar keeps tracking active runs while you navigate. Enable **Notify when done** during a scan for
browser notifications when the tab is in the background. Keep the tab open. Progress and remaining times are estimates.

- **Cancel scan** stops at the next crawl batch, sitemap document, screenshot or image comparison boundary.
  In-flight requests and writes can finish first. Once finalization begins the run can no longer be cancelled.
  Cancelled runs remain in history.
- **Retry failed pages** creates a new run using the original URLs and resolutions. Successful images are copied.
  Failed captures and URLs with discovery errors are revisited using the current project settings.
  HTTP error responses count as failed captures.
- **Minimum change** filters scored screenshots only. New, removed and failed comparisons stay visible.
  Search, status, resolution, sort order and threshold are stored in the URL.
- Open a row or use its new-tab button. The viewer supports synchronized scrolling, dragging, zoom,
  opacity, split, downloads and jumping between groups of red diff pixels.
  Use the arrow keys to navigate, Space to toggle images, D for diff, F for fullscreen and Esc to exit.

## How differences are measured

Comparison uses [pixelmatch](https://github.com/mapbox/pixelmatch) with a color threshold of `0.1`. Anti-aliased pixels are not counted. A page is 
unchanged only when the changed-pixel count is zero.

Screenshots of the same page often differ in height. Barracuda still compares them: the shared rectangle is 
compared normally, and every pixel that exists in only one image is counted as a change and drawn in red. 
The score is the changed pixels divided by the pixels that exist in either image.

## Where files are stored

By default, everything lives under `storage/`:

| Path | Contents |
| --- | --- |
| `run-data/<run-id>.json` | Run record: URL, status, failures, pending URLs, and comparison scores |
| `ids/<site-id>_current.json` | Run id of the approved baseline for that starting URL |
| `ids/<site-id>_last.json` | Run id of the most recent run for that starting URL |
| `runs/run-<run-id>/<page-id>-<width>x<height>.png` | Full-page screenshot |
| `diffs/<run-id>/diff-<page-id>-<width>x<height>.png` | Diff image for that page |

The site id and page id are slugs derived from the URL hostname, port, path, and query string.

Runs saved before comparison scores were stored get those scores the first time you open them. That pass can take several seconds.

## Programmatic runs

Resolve `container.make('tester')` to access the complete workflow through `VisRegTester`.
The infrastructure, storage and core providers work without the HTTP application. Calling `execute`
twice for an active run returns the same promise. Start a new run to repeat a finished scan.
Cancel queued or running scans before deleting their project.

Run updates are serialized per run ID. Approval, deletion and completion are coordinated per project
within one container. These protections do not extend to other processes writing to the same storage.
Reading a legacy run can still repair and persist missing or incompatible comparisons.

## Project layout

The app is TypeScript, executed directly with `tsx`. There is no compile step.

| Path | Role |
| --- | --- |
| `dev.js` | Local API and UI launcher |
| `src/server.ts` | HTTP server entry |
| `src/http/` | Application, API router, middleware and request validation |
| `src/http/controllers/` | Resource routers, HTTP inputs and responses |
| `src/services/` | Project, run and screenshot operations independent of Express |
| `ui/` | React frontend |
| `src/container.ts` | Dependency injection |
| `src/core/VisRegTester.ts` | Public entry point for running and reviewing scans |
| `src/core/RunExecutor.ts` | Discovery, capture, comparison and retry workflow |
| `src/core/RunRepository.ts` | Run records, legacy data, approved baselines and latest runs |
| `src/core/RunEvents.ts` | Run and screenshot notifications |
| `src/jobs/RunJobManager.ts` | Active runs, runtime progress and cancellation |
| `src/services/UrlDiscoveryService.ts` | Select the discovery mode and merge extra URLs |
| `src/config/Config.ts` | Application configuration, scan defaults and concurrency limits |
| `src/validation/scan.ts` | Scan schemas and validation of merged settings |
| `src/utils/url.ts` | HTTP(S) URL normalization |
| `src/core/crawling/` | Page and sitemap traversal, link extraction and per-crawl queues |
| `src/core/BrowserManager.ts` | Isolated Chromium sessions for crawling and screenshots |
| `src/core/Screenshotter.ts` | Playwright screenshots |
| `src/core/RunComparer.ts` | Pairs pages and writes diff images |
| `src/core/PixelImageComparator.ts` | Pixel comparison |

The UI is not authenticated. It is meant to run on your machine.
