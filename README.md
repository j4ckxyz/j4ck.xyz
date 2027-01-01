# j4ck.xyz

My personal site. Static HTML, plain CSS and one small script, built with Vite. No frameworks.

**To change the words, edit the Markdown in [`content/`](content/README.md) and push.** The colours, font and rules for reusing the look elsewhere are in [`THEME.md`](THEME.md).

- `content/`: all the words, in Markdown
- `index.html`: the homepage: one sentence, the `#projects` row and me
- `projects.html`, `now.html`: share-card pages. Link previews read their Open Graph tags; visitors are sent on to `/#projects` and `/weeks`
- `weeks.html`: `/weeks`, every past week grouped by year and ISO week number (each week linkable, e.g. `/weeks#2026-w44`)
- `404.html`: not-found page
- `scripts/render.mjs`: build-time partials (head/meta, top bar, text, projects, weeks) filled in by `vite.config.js`
- `scripts/content.mjs`: reads and checks the Markdown
- `scripts/jack.js`: the only script visitors load: his eyes, the swelling letters, the thoughts and the camera flash
- `public/jack.svg`: the character, without his eyes
- `styles/main.css`: colours for light and dark, then everything else
- `data/pins.json`: the projects shown, copied weekly from the repositories pinned on GitHub
- `data/now.json`: weekly updates, newest first
- `public/fonts/`: self-hosted Geist (OFL)

## Changing the projects

Pin or unpin repositories on GitHub. The site follows at the next weekly update, or straight away if you run the workflow from the Actions tab.

A newly pinned repository shows its GitHub description until you add `content/projects/NAME.md`. See the [editing guide](content/README.md).

## Weekly update

`.github/workflows/weekly.yml` runs every Monday at 08:00 UTC (or by hand from the Actions tab), then commits what changed, which triggers a Cloudflare Pages rebuild.

1. **Now** (`scripts/update-now.mjs`, helpers in `scripts/now/`): summarises the last finished week. A week is ISO Monday 00:00 to Sunday 24:00, Europe/London, and each entry uses only public GitHub activity (commits, PRs, issues, new repos, releases) and Bluesky posts (no replies or reposts) timestamped inside that week. DeepSeek V4.1 Flash on OpenRouter writes 3 to 5 short, distinct, general-audience status lines, each linked to its source. The result is rejected if it's a near-duplicate of the previous week. Entries are keyed by their Monday in `data/now.json`, one per week. A week that already has an entry is left alone unless you pass `--force`. Needs the `OPENROUTER_API_KEY` repository secret; skipped without it.
   - Preview the input: `node scripts/update-now.mjs --dry-run` (add `--week 2026-W45` for a specific week)
   - Fill in or redo weeks: `--week 2026-W46`, `--from 2026-W01 --to 2026-W10`, `--force`; try them out without publishing with `--out /tmp/trial.json`
   - Run by hand from the Actions tab with an optional `week` input
2. **Projects** (`scripts/update-pins.mjs`): copies the pinned repositories from GitHub to `data/pins.json`. If GitHub doesn't answer, last week's stay.
3. **Images** (`scripts/update-assets.mjs`): downloads the current Bluesky profile picture and regenerates `public/avatar.png`, the favicon set and the Open Graph cards in `public/og/` (home, projects, now; the now card is shared by `/now` and `/weeks` and shows the newest week). Cards are rendered with satori + resvg using the vendored fonts in `scripts/og/fonts/` and the palette from `styles/main.css`. `--local` reuses the last downloaded avatar.

The avatar's blink is drawn over the eyes of the current picture, so a new Bluesky avatar appears without it until `BLINKS` and the eye positions in `styles/main.css` are updated.

Image URLs in the HTML carry a content hash (`?v=…`), so a new avatar or card replaces the cached one.

## Development

```bash
npm install
npm run dev     # local server
npm run build   # outputs to dist/
npm test        # weekly job, page templates, content and data checks
```

## Deployment

Cloudflare Pages: build command `npm run build`, output directory `dist`, Node 22 (pinned in `.nvmrc`; Vite needs Node 22.12+).
`public/_redirects` sends the old `/photos`, `/blogs` and `/repos` routes to Grain, the blog and GitHub.

## License

You can fork this repo and use it for yourself as long as you remove my personal information (Jack, j4ck.xyz, etc.)
