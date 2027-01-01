#!/usr/bin/env node
// Weekly image refresh.
//
// 1. Downloads the current Bluesky profile picture for @j4ck.xyz.
// 2. Writes public/avatar.png and the favicon set (ico, 16/32 px, apple-touch,
//    android-chrome 192/512).
// 3. Renders the Open Graph cards (public/og/{home,projects,now}.png, 1200×630)
//    with satori + resvg, using the site's fonts and the palette tokens in
//    styles/main.css, so the cards always match the site.
//
// Flags: --local  skip the download and reuse public/avatar-source.png
//                 (handy for tweaking card layouts offline).

import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'
import satori from 'satori'
import { Resvg } from '@resvg/resvg-js'
import { loadContent } from './content.mjs'
import { loadNow, loadProjects, sentence, NOW_FALLBACK } from './render.mjs'

const BSKY_ACTOR = 'j4ck.xyz'
const path = (p) => fileURLToPath(new URL(`../${p}`, import.meta.url))
const pub = (p) => path(`public/${p}`)
const SOURCE = path('scripts/og/avatar-source.png') // full-size copy, kept so --local works (not deployed)

/* --- Palette from styles/main.css ------------------------------------------ */

function lightPalette() {
  const css = readFileSync(path('styles/main.css'), 'utf8')
  const block = css.match(/:root\s*\{([^}]*)\}/)[1]
  return Object.fromEntries([...block.matchAll(/--([\w-]+):\s*(#[0-9a-f]{6});/g)].map(([, name, hex]) => [name, hex]))
}

/* --- Avatar ------------------------------------------------------------- */

async function fetchAvatar() {
  const res = await fetch(`https://public.api.bsky.app/xrpc/app.bsky.actor.getProfile?actor=${BSKY_ACTOR}`, {
    signal: AbortSignal.timeout(20_000),
  })
  if (!res.ok) throw new Error(`getProfile: ${res.status}`)
  const { avatar } = await res.json()
  if (!avatar) throw new Error('profile has no avatar')
  const img = await fetch(avatar, { signal: AbortSignal.timeout(30_000) })
  if (!img.ok) throw new Error(`avatar download: ${img.status}`)
  console.log(`Avatar: ${avatar}`)
  return Buffer.from(await img.arrayBuffer())
}

const circleMask = (size) =>
  Buffer.from(`<svg width="${size}" height="${size}"><circle cx="${size / 2}" cy="${size / 2}" r="${size / 2}" fill="#fff"/></svg>`)

const square = (src, size) => sharp(src).resize(size, size, { fit: 'cover' }).png({ compressionLevel: 9 }).toBuffer()

const round = async (src, size) =>
  sharp(await square(src, size))
    .composite([{ input: circleMask(size), blend: 'dest-in' }])
    .png({ compressionLevel: 9 })
    .toBuffer()

// Minimal .ico writer: a directory of embedded PNGs (supported by every
// browser since IE Vista-era).
function ico(pngs) {
  const header = Buffer.alloc(6)
  header.writeUInt16LE(0, 0)
  header.writeUInt16LE(1, 2)
  header.writeUInt16LE(pngs.length, 4)
  let offset = 6 + 16 * pngs.length
  const entries = pngs.map(({ size, data }) => {
    const e = Buffer.alloc(16)
    e.writeUInt8(size >= 256 ? 0 : size, 0)
    e.writeUInt8(size >= 256 ? 0 : size, 1)
    e.writeUInt16LE(1, 4) // colour planes
    e.writeUInt16LE(32, 6) // bits per pixel
    e.writeUInt32LE(data.length, 8)
    e.writeUInt32LE(offset, 12)
    offset += data.length
    return e
  })
  return Buffer.concat([header, ...entries, ...pngs.map((p) => p.data)])
}

async function writeIcons(src) {
  writeFileSync(pub('avatar.png'), await square(src, 256))
  writeFileSync(pub('apple-touch-icon.png'), await square(src, 180))
  writeFileSync(pub('android-chrome-192x192.png'), await square(src, 192))
  writeFileSync(pub('android-chrome-512x512.png'), await square(src, 512))
  const r16 = await round(src, 16)
  const r32 = await round(src, 32)
  const r48 = await round(src, 48)
  writeFileSync(pub('favicon-16x16.png'), r16)
  writeFileSync(pub('favicon-32x32.png'), r32)
  writeFileSync(
    pub('favicon.ico'),
    ico([
      { size: 16, data: r16 },
      { size: 32, data: r32 },
      { size: 48, data: r48 },
    ]),
  )
}

/* --- OG cards ----------------------------------------------------------- */

const W = 1200
const H = 630

// Tiny hyperscript for satori's element objects.
const h = (type, style = {}, ...children) => ({
  type,
  props: { style, children: children.flat().filter((c) => c !== null && c !== false && c !== undefined) },
})
const img = (src, style) => ({ type: 'img', props: { src, style } })

const fonts = [
  { name: 'Geist', data: readFileSync(path('scripts/og/fonts/Geist-Regular.ttf')), weight: 400, style: 'normal' },
  { name: 'Geist', data: readFileSync(path('scripts/og/fonts/Geist-Medium.ttf')), weight: 500, style: 'normal' },
]

async function render(tree, file) {
  const svg = await satori(tree, { width: W, height: H, fonts })
  const png = new Resvg(svg, { fitTo: { mode: 'width', value: W } }).render().asPng()
  writeFileSync(file, await sharp(png).png({ compressionLevel: 9, palette: true, quality: 95 }).toBuffer())
}

// The character, with his eyes, standing at the bottom right of a card.
async function character(width) {
  const svg = readFileSync(pub('jack.svg'), 'utf8')
  const eyes = '<ellipse cx="120" cy="287.5" rx="10" ry="12.5"/><ellipse cx="171.5" cy="291" rx="10.5" ry="13"/>'
  const png = new Resvg(svg.replace('</svg>', `${eyes}</svg>`), { fitTo: { mode: 'width', value: width * 2 } }).render().asPng()
  return `data:image/png;base64,${Buffer.from(png).toString('base64')}`
}

function cards(c, avatarUri, jackUri) {
  const PAD = 72
  const big = (size) => ({ fontSize: size, fontWeight: 500, lineHeight: 1.1, letterSpacing: '-0.05em' })
  const card = (...children) =>
    h('div', { width: W, height: H, boxSizing: 'border-box', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: PAD, background: c.paper, color: c.ink, fontFamily: 'Geist' },
      h('div', { display: 'flex', alignItems: 'center', gap: 20, fontSize: 30, fontWeight: 500 },
        img(avatarUri, { width: 80, height: 80, borderRadius: 9999 }), 'j4ck.xyz'),
      h('div', { display: 'flex', flexDirection: 'column' }, ...children),
    )

  // The whole headline, with its links in red.
  const words = []
  let glued = false // does this piece carry on the last word, like the comma after a link?
  for (const { text, href } of loadContent('home').body) {
    for (const part of text.split(/(\s+)/).filter(Boolean)) {
      if (!part.trim()) {
        glued = false
        continue
      }
      const piece = h('div', { color: href ? c.red : c.ink }, part)
      if (glued) words.at(-1).push(piece)
      else words.push([piece])
      glued = true
    }
  }
  const JACK = 210
  const home = h('div', { width: W, height: H, display: 'flex', position: 'relative', overflow: 'hidden', background: c.paper, color: c.ink, fontFamily: 'Geist' },
    h('div', { ...big(74), lineHeight: 1.12, letterSpacing: '-0.035em', position: 'absolute', left: PAD, top: 0, width: 800, height: H, display: 'flex', flexWrap: 'wrap', alignContent: 'center', columnGap: 16 },
      ...words.map((pieces) => h('div', { display: 'flex' }, ...pieces))),
    img(jackUri, { position: 'absolute', right: PAD, bottom: 0, width: JACK, height: (JACK * 830) / 498 }),
  )

  const names = loadProjects().map((p) => p.name)
  const projects = card(h('div', big(92), loadContent('projects').heading), h('div', { ...big(50), color: c.faint, marginTop: 18 }, new Intl.ListFormat('en-GB').format(names)))

  const latest = loadNow()[0] || NOW_FALLBACK
  const now = card(
    h('div', { ...big(72), marginBottom: 22 }, loadContent('now').heading),
    ...sentence(latest.items.slice(0, 3)).map((line) => h('div', { fontSize: 33, lineHeight: 1.35, letterSpacing: '-0.015em', color: c.mute }, line.text)),
  )

  return { home, projects, now }
}

/* --- Main ----------------------------------------------------------------- */

let source
if (process.argv.includes('--local')) {
  if (!existsSync(SOURCE)) throw new Error('--local needs scripts/og/avatar-source.png; run once without --local first')
  source = readFileSync(SOURCE)
} else {
  source = await sharp(await fetchAvatar()).resize(1024, 1024, { fit: 'cover', withoutEnlargement: true }).png().toBuffer()
  writeFileSync(SOURCE, source)
}

await writeIcons(source)
const avatarUri = `data:image/png;base64,${(await square(source, 256)).toString('base64')}`

mkdirSync(pub('og'), { recursive: true })
const palette = lightPalette()
for (const [name, tree] of Object.entries(cards(palette, avatarUri, await character(210)))) {
  await render(tree, pub(`og/${name}.png`))
}
console.log('Wrote avatar, favicons and OG cards (home, projects, now).')
