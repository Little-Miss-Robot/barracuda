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


## Lint and imports

After installing both dependency sets, run `npm run lint` or `npm run lint:fix` from the repository root.
ESLint uses the UI package's TypeScript parser for both source trees.
Use `@/core/UrlScraper` for backend modules, `@/entities/Run` for shared types and `@/ui/api` for UI modules.
The Vite scripts use the native config loader with tsx so aliases work inside the config itself.

## Project settings

Open the gear icon on a project to configure page selection. Older projects default to crawling 100 pages.
The project API accepts partial overrides under `scan` on POST and PATCH. For example:

```json
{
  "scan": {
    "mode": "custom",
    "customUrls": ["/", "/contact", "/products/example"],
    "concurrency": 4
  }
}
```

| Mode | Pages captured |
| --- | --- |
| crawl | Start at the project URL and follow same-origin links in discovery order. Skip images, media and fonts during discovery |
| sitemap | Read a same-origin XML sitemap or sitemap index from sitemapUrl (default /sitemap.xml). Use direct URLs without redirects. Up to 100 XML files |
| custom | Only customUrls, one root-relative path or full HTTP(S) URL per line. Include / for the homepage |
| baseline | Reuse the exact URL list from the approved run. Run another mode first to establish a baseline |

For crawl and sitemap, `maxPages` limits discovered pages (1–10,000). Extra URLs are appended outside this limit.
The optional `include` and `exclude` lists contain pathname globs such as `/nl/**`. Exclusions win.
The crawler reads the starting page for links even if it is filtered out, then follows only matching paths.
For custom, crawl and sitemap, fragments are stripped and `ignoreQuery` optionally removes query strings before deduplication.
Switching to a smaller list can mark unselected baseline pages as removed.

## What a run does

1. Select the URLs using the project settings.
2. Capture each resolution in turn, with up to `concurrency` pages in parallel. Set 1 for sites that need sequential visits.
3. Compare against the approved baseline and record discovery, capture, comparison and total times in milliseconds.

The default viewport is 1440×900. Chromium waits for load and web fonts. With `fullPage` enabled (default),
it scrolls to trigger lazy loading and waits for images to decode. The screenshot script runs before
the optional `delayMs` (0–60,000). CSS animations are disabled during capture. Navigation uses
`timeoutMs` (default 30,000, range 1–300,000).

The first completed run becomes the baseline. Approve a later run to replace it.
A run with no matching pages or no successful screenshots fails. Missing screenshots are reported as errors.
Identical PNGs bypass pixel comparison. Only changed pages get diff files.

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

## HTTP tests

Run `npm test` from the repository root. Tests use an isolated temporary directory, a local HTTP server and Playwright Chromium.

## Project layout

The app is TypeScript, executed directly with `tsx`. There is no compile step.

| Path | Role |
| --- | --- |
| `dev.js` | Local API and UI launcher |
| `src/server.ts` | HTTP server entry |
| `src/http/` | Application, API router, middleware and request validation |
| `src/controllers/` | Resource routers, HTTP inputs and responses |
| `src/services/` | Project, run and screenshot operations independent of Express |
| `ui/` | React frontend |
| `src/container.ts` | Dependency injection |
| `src/core/VisRegTester.ts` | Creates a run, crawls, screenshots, compares, and approves baselines |
| `src/core/UrlScraper.ts` | URL discovery |
| `src/core/Screenshotter.ts` | Playwright screenshots |
| `src/core/RunComparer.ts` | Pairs pages and writes diff images |
| `src/core/PixelImageComparator.ts` | Pixel comparison |

The UI is not authenticated. It is meant to run on your machine.
