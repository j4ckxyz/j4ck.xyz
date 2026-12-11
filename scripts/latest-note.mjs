const NOTES = 'https://notes.j4ck.xyz'
const THUMB_HOSTS = new Set(['notes.j4ck.xyz', 'uploads.micro.blog', 'eu.uploads.micro.blog'])
const dateLabel = new Intl.DateTimeFormat('en-GB', {dateStyle: 'medium', timeZone: 'Europe/Jersey'})
const graphemes = Intl.Segmenter ? new Intl.Segmenter('en', {granularity: 'grapheme'}) : null

function plain(value) {
  return typeof value === 'string' ? value.replace(/\s+/gu, ' ').trim() : ''
}

export function excerpt(value, max = 320) {
  let n = 0
  let end = 0
  const str = plain(value)
  const pieces = graphemes ? graphemes.segment(str) : str
  for (const part of pieces) {
    if (n++ === max) {
      const chunk = str.slice(0, end).trimEnd()
      const space = chunk.lastIndexOf(' ')
      return (space >= chunk.length * .8 ? chunk.slice(0, space) : chunk) + '…'
    }
    end += (typeof part === 'string' ? part : part.segment).length
  }
  return str
}

function safeUrl(value) {
  if (typeof value !== 'string' || !value.trim()) return null
  try {
    const url = new URL(value, NOTES)
    return url.protocol === 'https:' && !url.username && !url.password ? url : null
  } catch {
    return null
  }
}

function postUrl(value) {
  const url = safeUrl(value)
  if (url?.origin !== NOTES || !/^\/\d{4}\/\d{2}\/\d{2}\/.+/.test(url.pathname)) return null
  url.search = ''
  url.hash = ''
  return url.href
}

function thumbnail(value) {
  const url = safeUrl(value)
  return url && THUMB_HOSTS.has(url.host) ? url.href : null
}

function parseBody(value, doc) {
  if (typeof value !== 'string' || !doc) return {}
  // A template is inert. Never insert any of its nodes into the live page.
  const template = doc.createElement('template')
  template.innerHTML = value
  const root = template.content
  for (const trash of root.querySelectorAll('script,style,noscript,template,svg,object,embed')) trash.remove()
  const img = [...root.querySelectorAll('img[src]')].find(node => thumbnail(node.getAttribute('src')))
  const video = root.querySelector('video, iframe[src*="youtube.com/"], iframe[src*="youtube-nocookie.com/"], iframe[src*="youtu.be/"], iframe[src*="vimeo.com/"]')
  const blocks = root.querySelectorAll('p,li,div,blockquote,pre,h1,h2,h3,h4,h5,h6,br')
  for (const block of blocks) block.after(doc.createTextNode(' '))
  return {
    text: plain(root.textContent),
    image: img ? thumbnail(img.getAttribute('src')) : null,
    alt: img?.getAttribute('alt'),
    video: Boolean(video),
    poster: thumbnail(video?.getAttribute('poster')),
    audio: Boolean(root.querySelector('audio')),
    hasImage: Boolean(root.querySelector('img'))
  }
}

/** Convert public JSON Feed data to display-only text and vetted URLs. */
export function latestNote(feed, doc) {
  if (!Array.isArray(feed?.items)) return null
  const candidates = []
  for (const item of feed.items) {
    const url = postUrl(item?.url)
    if (!url) continue
    const date = typeof item.date_published === 'string' ? Date.parse(item.date_published) : NaN
    candidates.push({ item, url, date })
  }
  candidates.sort((a, b) => (Number.isFinite(b.date) ? b.date : -Infinity) - (Number.isFinite(a.date) ? a.date : -Infinity))
  const top = candidates[0]
  if (!top) return null
  const { item, url, date } = top
  const body = parseBody(item.content_html, doc)
  const attachments = Array.isArray(item.attachments) ? item.attachments : []
  const mediaAttachment = (type) => attachments.find(a => typeof a?.mime_type === 'string' && a.mime_type.startsWith(type + '/'))
  const video = body.video || Boolean(mediaAttachment('video'))
  const audio = body.audio || Boolean(mediaAttachment('audio'))
  const imageAttachment = mediaAttachment('image')
  const image = body.poster || thumbnail(item.image) || body.image || thumbnail(imageAttachment?.url) || thumbnail(item.banner_image)
  const media = video ? 'Video' : audio ? 'Audio' : image || body.hasImage || imageAttachment ? 'Photo' : null
  const title = excerpt(item.title, 125)
  let copy = excerpt(plain(item.content_text) || plain(item.summary) || body.text)
  if (copy === title) copy = ''
  return {url, title, copy, media, image,
    imageAlt: (image === body.image ? excerpt(body.alt, 130) : '') || '',
    datetime: Number.isFinite(date) ? new Date(date).toISOString() : '',
    date: Number.isFinite(date) ? dateLabel.format(date) : ''}
}

export async function mountLatestNote(card, fetcher = fetch) {
  if (!card) return
  try {
    const res = await fetcher(NOTES + '/feed.json', {
      credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(4500)
    })
    if (!res.ok) return
    const note = latestNote(await res.json(), card.ownerDocument)
    if (!note) return

    const title = card.querySelector('[data-note-title]')
    const copy = card.querySelector('[data-note-copy]')
    const date = card.querySelector('[data-note-date]')
    const media = card.querySelector('[data-note-media]')
    const img = media.querySelector('img')
    const badge = media.querySelector('[data-note-badge]')
    card.href = note.url
    card.querySelector('[data-note-action]').textContent = 'Open post'
    title.textContent = note.title
    title.hidden = !note.title
    copy.textContent = note.copy || (!note.title ? (note.media ? `${note.media} post` : 'Read the latest post') : '')
    copy.hidden = !copy.textContent
    if (note.title) card.setAttribute('aria-labelledby', 'latest-note-label latest-note-title')
    if (copy.hidden) card.removeAttribute('aria-describedby')
    else card.setAttribute('aria-describedby', 'latest-note-copy')
    if (note.date) {
      date.dateTime = note.datetime
      date.textContent = note.date
      date.hidden = false
    }
    if (note.media) {
      badge.textContent = note.media === 'Video' ? '▶ Video' : note.media === 'Audio' ? '♪ Audio' : 'Photo'
      media.hidden = false
    }
    if (note.image) {
      img.alt = note.imageAlt
      img.addEventListener('error', () => { img.hidden = true }, {once: true})
      img.hidden = false
      img.src = note.image
    }
  } catch {
    // Keep the static link to Notes if the feed is slow, unavailable or invalid.
  }
}

if (typeof document !== 'undefined') void mountLatestNote(document.querySelector('[data-latest-note]'))
