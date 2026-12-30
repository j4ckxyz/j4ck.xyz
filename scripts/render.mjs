// Build-time HTML partials for the static pages. vite.config.js swaps these
// placeholders before Vite processes each page:
//
//   <!--meta:PAGE-->      title, description, Open Graph / Twitter tags, icons, fonts, CSS, theme script
//   <!--nav:PAGE-->       top bar (marks the current page) + theme toggle wiring
//   <!--avatar-->         the blinking avatar in the headline
//   <!--projects-->       pinned GitHub repos (data/pins.json) with words and pictures from data/projects.json
//   <!--now:lines-->      latest Now week as one running sentence (home page)
//   <!--now:weeks-->      every Now week grouped by year (/weeks)
//   %YEAR%                current year
//   %v:/path%             public file path with a content-hash ?v= for cache busting
import { createHash } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { isoWeek, mondayOf, weekId, weekRange } from './now/week.mjs'

const root = (p) => fileURLToPath(new URL(`../${p}`, import.meta.url))
export const NOW_FILE = root('data/now.json')
export const PROJECTS_FILE = root('data/projects.json')
export const PINS_FILE = root('data/pins.json')
export const SITE = 'https://j4ck.xyz'

const HELLO = "I'm Jack. I make apps for the open web, for music and for the fun of it."

export const PAGES = {
  home: { path: '/', title: 'j4ck.xyz', description: HELLO, og: 'home', ogAlt: HELLO },
  projects: {
    path: '/projects',
    title: "What I've made · j4ck.xyz",
    description: 'My open source apps for Bluesky, music and AI.',
    og: 'projects',
    ogAlt: "What I've made",
  },
  notfound: { path: '/404', title: 'Not found · j4ck.xyz', description: "This page doesn't exist.", og: 'home', ogAlt: HELLO },
  now: {
    path: '/now',
    title: "This week I've been · j4ck.xyz",
    description: "What I've been up to this week.",
    og: 'now',
    ogAlt: "What I've been up to this week",
  },
  weeks: {
    path: '/weeks',
    title: 'Every week so far · j4ck.xyz',
    description: "What I've been up to, week by week.",
    og: 'now',
    ogAlt: "What I've been up to this week",
  },
}

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])

const readJson = (file, fallback) => {
  try {
    return JSON.parse(readFileSync(file, 'utf8'))
  } catch {
    return fallback
  }
}

// "/og/home.png" -> "/og/home.png?v=1a2b3c4d" so social sites and browsers
// pick up a regenerated image instead of a cached one.
export function versioned(publicPath) {
  const file = root(`public${publicPath}`)
  if (!existsSync(file)) return publicPath
  const hash = createHash('sha256').update(readFileSync(file)).digest('hex').slice(0, 8)
  return `${publicPath}?v=${hash}`
}

/* --- <head> --------------------------------------------------------------- */

// --paper from styles/main.css as hex, for <meta name="theme-color">.
const PAPER_HEX = { light: '#ffffff', dark: '#121213' }

const THEME_SCRIPT = `<!-- Theme: follows the system (live) unless the visitor picks the other one.
         Picking the theme that matches the system again returns to auto. -->
    <script>
      (function () {
        var KEY = 'theme-choice';
        var root = document.documentElement;
        root.classList.add('js'); // the theme button only shows when this script runs
        var mq = window.matchMedia('(prefers-color-scheme: dark)');
        function saved() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
        function sync() {
          var dark = root.classList.contains('dark');
          var b = document.getElementById('theme-toggle');
          if (b) b.setAttribute('aria-pressed', String(dark));
          // Browser chrome / overscroll colour follows the theme actually shown.
          var m = document.querySelector('meta[name="theme-color"]');
          if (m) m.setAttribute('content', dark ? '${PAPER_HEX.dark}' : '${PAPER_HEX.light}');
        }
        function apply() {
          var t = saved();
          root.classList.toggle('dark', t ? t === 'dark' : mq.matches);
          sync();
        }
        window.syncThemeButton = sync;
        apply();
        mq.addEventListener('change', apply);
        window.toggleTheme = function () {
          var dark = !root.classList.contains('dark');
          try {
            if (dark === mq.matches) localStorage.removeItem(KEY);
            else localStorage.setItem(KEY, dark ? 'dark' : 'light');
          } catch (e) {}
          root.classList.toggle('dark', dark);
          sync();
        };
      })();
    </script>`

const seasonScript = () => `<!-- December-only seasonal layer: evaluated at runtime in the visitor's browser,
         never stamped at build time. Completely absent January through November. -->
    <script>
      if (new Date().getMonth() === 11) {
        document.documentElement.dataset.season = 'december';
        import('${versioned('/december-snow.js')}').catch(function () {});
      }
    </script>`

export function renderMeta(pageKey) {
  const p = PAGES[pageKey]
  const url = `${SITE}${p.path === '/' ? '' : p.path}`
  const image = `${SITE}${versioned(`/og/${p.og}.png`)}`
  return `<meta name="theme-color" content="${PAPER_HEX.light}" />
    ${THEME_SCRIPT}
    ${seasonScript()}

    <title>${esc(p.title)}</title>
    <meta name="description" content="${esc(p.description)}" />
    <link rel="canonical" href="${url}" />

    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="j4ck.xyz" />
    <meta property="og:title" content="${esc(p.title)}" />
    <meta property="og:description" content="${esc(p.description)}" />
    <meta property="og:url" content="${url}" />
    <meta property="og:image" content="${image}" />
    <meta property="og:image:type" content="image/png" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content="${esc(p.ogAlt)}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:image" content="${image}" />

    <link rel="me" href="https://sifa.id/p/j4ck.xyz" />
    <link rel="me" href="https://bsky.app/profile/j4ck.xyz" />
    <link rel="me" href="https://github.com/j4ckxyz" />

    <link rel="icon" type="image/x-icon" href="${versioned('/favicon.ico')}" />
    <link rel="icon" type="image/png" sizes="32x32" href="${versioned('/favicon-32x32.png')}" />
    <link rel="icon" type="image/png" sizes="16x16" href="${versioned('/favicon-16x16.png')}" />
    <link rel="apple-touch-icon" sizes="180x180" href="${versioned('/apple-touch-icon.png')}" />
    <link rel="manifest" href="/site.webmanifest" />

    <link rel="preload" href="/fonts/geist-latin.woff2" as="font" type="font/woff2" crossorigin />
    <link rel="stylesheet" href="/styles/main.css" />`
}

/* --- Nav ------------------------------------------------------------------ */

export function renderNav(pageKey) {
  const base = pageKey === 'home' ? '' : '/'
  return `<header class="wrap top">
      <a class="bare" href="/" style="font-weight: 600">j4ck.xyz</a>
      <nav aria-label="Main">
        <a class="bare" href="${base}#projects">Projects</a>
        <a class="bare" href="${base}#about">About</a>
        <a class="bare" href="${base}#notes">Notes</a>
        <a class="bare opt" href="https://blog.j4ck.xyz">Blog</a>
        <button id="theme-toggle" type="button" aria-label="Dark mode" aria-pressed="false"><svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="8.25" fill="none" stroke="currentColor" stroke-width="1.6" /><path d="M10 1.75a8.25 8.25 0 0 1 0 16.5z" fill="currentColor" /></svg></button>
      </nav>
    </header>
    <script>document.getElementById('theme-toggle').addEventListener('click', window.toggleTheme); window.syncThemeButton();</script>`
}

/* --- Avatar --------------------------------------------------------------- */

// The weekly job copies the avatar from Bluesky. The blink is drawn over the
// eyes of this particular picture, so any other one is shown without it.
const BLINKS = '48ca60447c0163baa59210d8e7795981650d089f9a49f856ef2f39580ee31819'

export function renderAvatar() {
  const hash = createHash('sha256').update(readFileSync(root('public/avatar.png'))).digest('hex')
  return `<span class="me"><img src="${versioned('/avatar.png')}" alt="" width="256" height="256" />${hash === BLINKS ? '<i></i><i></i>' : ''}</span>`
}

/* --- Projects ------------------------------------------------------------- */

// The projects shown are whatever is pinned on GitHub, in that order
// (scripts/update-pins.mjs). data/projects.json adds my own words and a
// picture; a pin without an entry there falls back to its GitHub description.
export function loadProjects(pins = readJson(PINS_FILE, { pins: [] }).pins, extras = readJson(PROJECTS_FILE, {})) {
  return pins.map((pin) => {
    const extra = extras[pin.repo] || {}
    return { name: extra.name || pin.repo, url: pin.url, body: extra.body || pin.description || '', image: extra.image || null, stars: pin.stars || 0 }
  })
}

// First one leads, then a narrow and a wide side by side, then words on the left.
const SLOTS = ['lead', 'narrow', 'wide', 'left', 'narrow', 'wide']
const slot = (i, count) => (SLOTS[i] === 'narrow' && i === count - 1 ? 'lead' : SLOTS[i] || 'lead')

function renderPicture(image) {
  if (!image) return ''
  const img = (src, cls) =>
    `<img class="shot${cls}" src="${versioned(src)}" alt="${esc(image.alt)}" width="${image.width}" height="${image.height}" loading="lazy" />`
  // Lazy pictures inside the hidden theme are never downloaded.
  const pictures = image.dark ? img(image.light, ' only-light') + img(image.dark, ' only-dark') : img(image.light, '')
  return `<div class="pic">${pictures}</div>`
}

export function renderProjects(projects) {
  return projects
    .map(
      (p, i) => `          <article class="project project-${slot(i, projects.length)}">
            ${renderPicture(p.image)}
            <div class="words">
              <h3><a href="${esc(p.url)}">${esc(p.name)}</a></h3>
              <p>${esc(p.body)}</p>${p.stars >= 10 ? `\n              <p class="stars small mute">${p.stars} stars on GitHub</p>` : ''}
            </div>
          </article>`,
    )
    .join('\n')
}

/* --- Now ------------------------------------------------------------------ */

// Shown until the first weekly update has been generated.
export const NOW_FALLBACK = {
  week: null,
  items: [
    { text: 'Building tools for Bluesky and the AT Protocol.', url: null },
    { text: 'Teaching AI agents new skills.', url: null },
    { text: 'Learning songs on guitar.', url: null },
  ],
}

// Newest week first, whatever order the file is in.
export const loadNow = () => {
  const data = readJson(NOW_FILE, { entries: [] })
  const entries = Array.isArray(data.entries) ? data.entries : []
  return [...entries].sort((a, b) => mondayOf(b.week).localeCompare(mondayOf(a.week)))
}

// Week maths live in ./now/week.mjs (ISO weeks, Monday to Sunday, Europe/London).
export { isoWeek, weekId, weekRange }

// "This week I've been" + the week's first few lines, joined into one sentence.
export const HOME_LINES = 4
export function sentence(items) {
  return items.map((item, i) => {
    const text = item.text.replace(/[.!?]$/, '')
    const last = i === items.length - 1
    return { url: item.url, text: `${last && i > 0 ? 'and ' : ''}${text[0].toLowerCase()}${text.slice(1)}${last ? '.' : ','}` }
  })
}

const renderLines = (items) =>
  items.map(({ text, url }) => `            <li>${url ? `<a href="${esc(url)}">${esc(text)}</a>` : esc(text)}</li>`).join('\n')

export const renderNowLines = (entries) => renderLines(sentence((entries[0] || NOW_FALLBACK).items.slice(0, HOME_LINES)))

// /weeks: every entry, grouped by year, labelled by ISO week number.
// Each week has an id (e.g. #2026-w44) so a single week can be linked.
export function renderWeeks(entries) {
  if (entries.length === 0) return `      <p>No weeks yet. The first one will appear here soon.</p>`
  const years = new Map()
  for (const entry of entries) {
    const { year } = isoWeek(entry.week)
    if (!years.has(year)) years.set(year, [])
    years.get(year).push(entry)
  }
  return [...years.entries()]
    .map(
      ([year, list]) => `      <section class="year" aria-labelledby="y${year}">
        <h2 id="y${year}" class="big">${year}</h2>
${list
  .map(
    (entry) => `        <article id="${weekId(entry.week)}" class="grid">
          <h3>Week ${isoWeek(entry.week).week}<span class="mute">${esc(weekRange(entry.week))}</span></h3>
          <ul class="lines">
${renderLines(entry.items)}
          </ul>
        </article>`,
  )
  .join('\n')}
      </section>`,
    )
    .join('\n')
}

/* --- Everything ----------------------------------------------------------- */

export function renderPage(html) {
  const now = loadNow()
  return html
    .replace(/<!--meta:(\w+)-->/, (_, key) => renderMeta(key))
    .replace(/<!--nav:(\w+)-->/, (_, key) => renderNav(key))
    .replace('<!--avatar-->', renderAvatar)
    .replace('<!--projects-->', () => renderProjects(loadProjects()))
    .replace('<!--now:lines-->', () => renderNowLines(now))
    .replace('<!--now:weeks-->', () => renderWeeks(now))
    .replaceAll('%YEAR%', String(new Date().getFullYear()))
    .replace(/%v:([^%]+)%/g, (_, path) => versioned(path))
}
