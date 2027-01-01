// Build-time HTML partials for the static pages. The words come from content/*.md
// (scripts/content.mjs). vite.config.js swaps these placeholders before Vite
// processes each page:
//
//   <!--meta:PAGE-->      title, description, Open Graph / Twitter tags, icons, fonts, CSS, theme script
//   <!--top-->            top bar: avatar, links and the theme button
//   <!--top:home-->       the same without the avatar, which has stepped out of its circle
//   <!--body:PAGE-->      the text of content/PAGE.md
//   {{PAGE.field}}        one field of content/PAGE.md
//   <!--projects-->       pinned GitHub repos (data/pins.json) with my words from content/projects/
//   <!--jack:PAGE-->      the character and his thought bubble
//   <!--now:weeks-->      every Now week grouped by year (/weeks)
import { createHash } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { CONTENT, loadContent, projectWords } from './content.mjs'
import { isoWeek, mondayOf, weekId, weekRange } from './now/week.mjs'

const root = (p) => fileURLToPath(new URL(`../${p}`, import.meta.url))
export const NOW_FILE = root('data/now.json')
export const PINS_FILE = root('data/pins.json')
export { CONTENT }
export const SITE = 'https://j4ck.xyz'

// Title, description and heading of each page are in its content file.
export const PAGES = {
  home: { path: '/', og: 'home' },
  projects: { path: '/projects', og: 'projects' },
  404: { path: '/404', og: 'home' },
  now: { path: '/now', og: 'now' },
  weeks: { path: '/weeks', og: 'now' },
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
const PAPER_HEX = { light: '#ffffff', dark: '#26262a' }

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
  const p = { ...PAGES[pageKey], ...loadContent(pageKey) }
  const card = loadContent(p.og)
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
    <meta property="og:image:alt" content="${esc(p.og === 'home' ? card.description : card.heading)}" />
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

/* --- Top bar -------------------------------------------------------------- */

// The weekly job copies the avatar from Bluesky. The blink is drawn over the
// eyes of this particular picture, so any other one is shown without it.
const BLINKS = '48ca60447c0163baa59210d8e7795981650d089f9a49f856ef2f39580ee31819'

const topLink = ({ href, text }) =>
  // Phones have no room for every link, and the projects already lead to GitHub.
  `<a${href.startsWith('https://github.com/') ? ' class="opt"' : ''} href="${esc(href)}">${esc(text)}</a>`

export function renderTop(home = false) {
  const hash = createHash('sha256').update(readFileSync(root('public/avatar.png'))).digest('hex')
  const avatar = `<a class="me" href="/" aria-label="j4ck.xyz home"><img src="${versioned('/avatar.png')}" alt="" width="256" height="256" />${hash === BLINKS ? '<i></i><i></i>' : ''}</a>`
  return `<header class="top">${home ? '' : `\n      ${avatar}`}
      <nav aria-label="Main">
        ${loadContent('home').nav.map(topLink).join('\n        ')}
        <button id="theme-toggle" type="button" aria-label="Dark mode" aria-pressed="false"><svg width="17" height="17" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="8.25" fill="none" stroke="currentColor" stroke-width="1.5" /><path d="M10 1.75a8.25 8.25 0 0 1 0 16.5z" fill="currentColor" /></svg></button>
      </nav>
    </header>
    <script>document.getElementById('theme-toggle').addEventListener('click', window.toggleTheme); window.syncThemeButton();</script>`
}

/* --- Jack ----------------------------------------------------------------- */

// His eyes are drawn over public/jack.svg so they can move (scripts/jack.js).
// Without JavaScript he stands still with the first thought showing.
const CLOUD = `<svg viewBox="0 0 400 158" preserveAspectRatio="none" aria-hidden="true"><path d="M50.3,128.9A42.6 42.6 0 1 1 45.8,44.4A12 12 0 0 0 57.4,37.7A47.4 47.4 0 0 1 133.1,24.5A12 12 0 0 0 150.8,23.5A63.2 63.2 0 0 1 249.8,24.3A12 12 0 0 0 268.1,25.1A48.9 48.9 0 0 1 347.6,36.1A12 12 0 0 0 358.1,42.7A42.6 42.6 0 1 1 348.7,127.1A12 12 0 0 0 335.6,133.5A44.2 44.2 0 0 1 257,134.7A12 12 0 0 0 236,134.5A45.8 45.8 0 0 1 156.9,136A12 12 0 0 0 136.4,136A42.6 42.6 0 0 1 62.9,134.8A12 12 0 0 0 50.3,128.9Z" /></svg>`

export function renderJack(page) {
  const home = loadContent('home')
  const first = page === 'home' ? thoughts(home)[0] : loadContent(page).thought
  const words = `<b>${esc(first)}</b>`
  const bubble =
    page === 'home'
      ? `<a class="cloud" href="/weeks">${CLOUD}${words}<u>${esc(home.more)}</u></a>`
      : `<div class="cloud">${CLOUD}${words}</div>`
  const data = page === 'home' ? ` data-thoughts="${esc(JSON.stringify(thoughts(home)))}" data-asleep="${esc(home.asleep)}"` : ''
  return `<div class="stage"${data}>
      <div class="jack" aria-hidden="true"><img src="${versioned('/jack.svg')}" alt="" width="498" height="830" /><svg viewBox="0 0 498 830"><g class="eyes"><ellipse cx="120" cy="287.5" rx="10" ry="12.5" /><ellipse cx="171.5" cy="291" rx="10.5" ry="13" /></g></svg><span class="camera"></span></div>
      <div class="mind"><i></i><i></i>${bubble}</div>
      <div class="flash"></div>
    </div>`
}

// What he's thinking: anything I've written in content/home.md, then the newest week.
export function thoughts(home = loadContent('home'), week = loadNow()[0] || NOW_FALLBACK) {
  return [...(home.thoughts || []), ...week.items.map((item) => item.text)].map((text) => `${text.replace(/[.…]+$/, '')}${/[?!]$/.test(text) ? '' : '…'}`)
}

/* --- Text ----------------------------------------------------------------- */

// [the open web](#tweets-2-bsky) in the headline stands for that project. If it
// isn't pinned any more, the words link to all my repositories instead.
const ALL = 'https://github.com/j4ckxyz?tab=repositories'
export function renderBody(body, pins = loadPins(), cls = '') {
  return body
    .map(({ text, href }) => {
      if (!href) return esc(text)
      if (!href.startsWith('#')) return `<a${cls} href="${esc(href)}">${esc(text)}</a>`
      const pin = pins.find((p) => `#${p.repo}` === href)
      return `<a href="${esc(pin ? pin.url : ALL)}"${pin ? ` data-for="${esc(pin.repo)}"` : ''}>${esc(text)}</a>`
    })
    .join('')
}

/* --- Projects ------------------------------------------------------------- */

const loadPins = () => readJson(PINS_FILE, { pins: [] }).pins

// The projects shown are whatever is pinned on GitHub (scripts/update-pins.mjs),
// in the order the headline mentions them and then the pins' order.
// content/projects/REPO.md adds my own words; a pin without one shows its
// GitHub description.
export function loadProjects(pins = loadPins(), words = projectWords(), headline = loadContent('home').body) {
  const order = headline.filter((part) => part.href?.startsWith('#')).map((part) => part.href.slice(1))
  const place = (repo) => (order.includes(repo) ? order.indexOf(repo) : order.length)
  return pins
    .map(({ repo, url, description }) => ({ repo, url, name: words[repo]?.name || repo, body: words[repo]?.body || description || '' }))
    .sort((a, b) => place(a.repo) - place(b.repo))
}

export const renderProjects = (projects) =>
  projects
    .map((p) => `        <li><a href="${esc(p.url)}" data-for="${esc(p.repo)}"><b>${esc(p.name)}</b><span>${esc(p.body)}</span></a></li>`)
    .join('\n')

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

// "This week I've been" + lines joined into one sentence, for the share card.
export function sentence(items) {
  return items.map((item, i) => {
    const text = item.text.replace(/[.!?]$/, '')
    const last = i === items.length - 1
    return { url: item.url, text: `${last && i > 0 ? 'and ' : ''}${text[0].toLowerCase()}${text.slice(1)}${last ? '.' : ','}` }
  })
}

const renderLines = (items) =>
  items.map(({ text, url }) => `            <li>${url ? `<a href="${esc(url)}">${esc(text)}</a>` : esc(text)}</li>`).join('\n')

// /weeks: every entry, grouped by year, labelled by ISO week number.
// Each week has an id (e.g. #2026-w44) so a single week can be linked.
export function renderWeeks(entries) {
  if (entries.length === 0) return `      <p>${esc(loadContent('weeks').empty)}</p>`
  const years = new Map()
  for (const entry of entries) {
    const { year } = isoWeek(entry.week)
    if (!years.has(year)) years.set(year, [])
    years.get(year).push(entry)
  }
  return [...years.entries()]
    .map(
      ([year, list]) => `      <section class="year" aria-labelledby="y${year}">
        <h2 id="y${year}">${year}</h2>
${list
  .map(
    (entry) => `        <article id="${weekId(entry.week)}">
          <h3>Week ${isoWeek(entry.week).week}<span class="mute">${esc(weekRange(entry.week))}</span></h3>
          <ul>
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
  return html
    .replace(/<!--meta:(\w+)-->/, (_, key) => renderMeta(key))
    .replace('<!--top-->', () => renderTop())
    .replace('<!--top:home-->', () => renderTop(true))
    .replace(/<!--body:(\w+)-->/g, (_, key) => renderBody(loadContent(key).body, undefined, key === 'home' ? '' : ' class="under"'))
    .replace(/<!--jack:(\w+)-->/, (_, key) => renderJack(key))
    .replace('<!--projects-->', () => renderProjects(loadProjects()))
    .replace('<!--now:weeks-->', () => renderWeeks(loadNow()))
    .replace(/\{\{(\w+)\.(\w+)\}\}/g, (_, key, field) => {
      const value = loadContent(key)[field]
      return value.href ? `<a href="${esc(value.href)}">${esc(value.text)}</a>` : esc(value)
    })
}
