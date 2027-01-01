// Reads the words in content/*.md. Templates own the layout, Markdown owns the
// words: standard Markdown plus YAML frontmatter, checked before anything is
// built. content/README.md is the editing guide.
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import MarkdownIt from 'markdown-it'
import { parse } from 'yaml'

export const CONTENT = fileURLToPath(new URL('../content/', import.meta.url))
const md = new MarkdownIt('commonmark', { html: false })

// What each file may hold. A trailing ? makes it optional, [] makes it a list.
const FIELDS = {
  home: ['title', 'description', 'nav[]', 'thoughts[]?', 'more', 'asleep'],
  projects: ['title', 'description', 'heading'],
  now: ['title', 'description', 'heading'],
  weeks: ['title', 'description', 'heading', 'back', 'credit', 'empty'],
  404: ['title', 'description', 'heading', 'thought'],
  project: ['name?'],
}
// Share-card pages have no text of their own.
const BODY = ['home', 'weeks', '404', 'project']

const check = (ok, message) => {
  if (!ok) throw new Error(message)
}
const text = (value) => typeof value === 'string' && value.trim() !== ''

// Stop at an unsafe link instead of quietly printing its Markdown.
md.validateLink = (url) => {
  check(/^(#[\w.-]+$|\/(?![/\\])|https:\/\/[^/]|mailto:.+@)/i.test(url), `"${url}" isn't a link I can use. Start it with https://, mailto:, / or #`)
  return true
}

function frontmatter(kind, source) {
  const match = /^---\n([\s\S]*?)\n---(?:\n|$)/.exec(source)
  const data = (match && parse(match[1], { maxAliasCount: 0 })) || {}
  check(typeof data === 'object' && !Array.isArray(data), 'expected "name: value" lines between the --- lines')
  const names = FIELDS[kind].map((field) => field.replace(/\W+$/, ''))
  for (const key of Object.keys(data)) check(names.includes(key), `unknown field "${key}". This file can have: ${names.join(', ')}`)
  FIELDS[kind].forEach((field, i) => {
    const value = data[names[i]]
    if (field.endsWith('?') && (value === undefined || value === null)) return
    if (field.includes('[]')) check(Array.isArray(value) && value.every(text) && (value.length || field.endsWith('?')), `"${names[i]}" should be a list, one "- item" per line`)
    else check(text(value), `"${names[i]}" is missing or empty`)
  })
  return { data, body: source.slice(match?.[0].length ?? 0).trim() }
}

// One paragraph as pieces: [{ text, href? }]. Bold, code and so on have no style here.
function pieces(source) {
  const blocks = md.parse(source, {})
  check(blocks.length === 3 && blocks[0].type === 'paragraph_open', 'expected one paragraph of text')
  const out = []
  let href
  for (const token of blocks[1].children) {
    if (token.type === 'link_open') href = token.attrGet('href')
    else if (token.type === 'link_close') href = undefined
    else {
      check(['text', 'softbreak', 'text_special'].includes(token.type), 'only plain text and [links](https://…) work here')
      const words = token.type === 'softbreak' ? ' ' : token.content
      const last = out.at(-1)
      if (last && last.href === href) last.text += words
      else out.push(href === undefined ? { text: words } : { text: words, href })
    }
  }
  check(out.some((piece) => text(piece.text)), 'the text is empty')
  return out
}

// A frontmatter link is exactly one [label](url).
function link(source) {
  const [only, ...rest] = pieces(source)
  check(!rest.length && only.href, `expected "[label](url)", got "${source}"`)
  return only
}

export function parseContent(kind, source) {
  const { data, body } = frontmatter(kind, source.replace(/\r\n?/g, '\n'))
  if (data.nav) data.nav = data.nav.map(link)
  if (data.back) data.back = link(data.back)
  if (!BODY.includes(kind)) {
    check(!body, 'this file only has fields; text below the second --- would not be shown')
    return data
  }
  const parts = pieces(body)
  if (kind === 'project') check(parts.every((part) => !part.href), 'the whole project is already a link, so its text can’t have one')
  return { ...data, body: parts }
}

export function loadContent(kind, file = `${kind}.md`) {
  try {
    return parseContent(kind, readFileSync(CONTENT + file, 'utf8'))
  } catch (error) {
    throw new Error(`content/${file}: ${error.message}`, { cause: error })
  }
}

// My words for each project, by repository name.
export function projectWords() {
  const dir = `${CONTENT}projects/`
  const files = existsSync(dir) ? readdirSync(dir).filter((file) => file.endsWith('.md')) : []
  return Object.fromEntries(
    files.map((file) => {
      const { name, body } = loadContent('project', `projects/${file}`)
      return [file.slice(0, -3), { name, body: body.map((part) => part.text).join('') }]
    }),
  )
}
