import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { parseContent } from '../content.mjs'
import { loadProjects, renderBody, renderPage, renderProjects, sentence, thoughts, PINS_FILE } from '../render.mjs'
import { fetchPins } from '../update-pins.mjs'

const page = (body) => `---\ntitle: t\ndescription: d\nnav:\n  - "[Notes](https://notes.j4ck.xyz)"\nmore: See\nasleep: Zzz\n---\n\n${body}\n`

test('joins the week into one sentence', () => {
  const texts = (...items) => sentence(items.map((text) => ({ text, url: null }))).map((l) => l.text)
  assert.deepEqual(texts('Building a game.', 'Trying out browsers!', 'Learning a song.'), ['building a game,', 'trying out browsers,', 'and learning a song.'])
  assert.deepEqual(texts('Building a game.'), ['building a game.'])
})

test('shows pins in the headline’s order, with GitHub’s description when there are no words of my own', () => {
  const pins = [
    { repo: 'new', url: 'https://github.com/x/new', description: 'From <GitHub>' },
    { repo: 'b', url: 'https://github.com/x/b', description: 'Unused' },
    { repo: 'a', url: 'https://github.com/x/a', description: 'Unused' },
  ]
  const { body } = parseContent('home', page('I make [this](#a), [that](#b), [gone](#old) and [photos](https://grain.social).'))
  const projects = loadProjects(pins, { a: { name: 'A!', body: 'Mine' }, b: { body: 'Also mine' } }, body)
  assert.deepEqual(projects.map((p) => [p.name, p.body]), [['A!', 'Mine'], ['b', 'Also mine'], ['new', 'From <GitHub>']])
  assert.match(renderProjects(projects), /From &lt;GitHub&gt;/)
  const html = renderBody(body, pins)
  assert.match(html, /<a href="https:\/\/github.com\/x\/b" data-for="b">that<\/a>/)
  assert.match(html, /<a href="https:\/\/github.com\/j4ckxyz\?tab=repositories">gone<\/a>/)
  assert.match(html, /<a href="https:\/\/grain.social">photos<\/a>/)
})

test('thinks my own thoughts first, then the week', () => {
  const week = { items: [{ text: 'Building a game.' }, { text: 'Why not?' }] }
  assert.deepEqual(thoughts({ thoughts: ['New strings'] }, week), ['New strings…', 'Building a game…', 'Why not?'])
  assert.deepEqual(thoughts({}, week), ['Building a game…', 'Why not?'])
})

test('explains mistakes in content files', () => {
  assert.throws(() => parseContent('home', page('Hi').replace('more: See', 'mroe: See')), /unknown field "mroe"/)
  assert.throws(() => parseContent('home', page('Hi').replace(/title: .*\n/, '')), /"title" is missing/)
  assert.throws(() => parseContent('home', page('[bad](javascript:alert(1))')), /isn't a link I can use/)
  assert.throws(() => parseContent('home', page('[bad](http://example.com)')), /isn't a link I can use/)
  assert.throws(() => parseContent('home', page('One\n\nTwo')), /one paragraph/)
  assert.throws(() => parseContent('home', page('Some **bold**')), /only plain text/)
  assert.throws(() => parseContent('project', 'See [this](https://a.com)'), /already a link/)
  assert.throws(() => parseContent('now', '---\ntitle: a\ndescription: b\nheading: c\n---\nText'), /only has fields/)
  // Words are never treated as HTML.
  assert.equal(renderBody(parseContent('home', page('<b>x</b> & "y"')).body, []), '&lt;b&gt;x&lt;/b&gt; &amp; &quot;y&quot;')
})

test('every page fills all its placeholders', () => {
  assert.ok(JSON.parse(readFileSync(PINS_FILE, 'utf8')).pins.length > 0)
  for (const name of ['index', 'weeks', '404', 'now', 'projects']) {
    const html = renderPage(readFileSync(new URL(`../../${name}.html`, import.meta.url), 'utf8'))
    assert.doesNotMatch(html, /<!--(meta|top|body|jack|projects|now)[:\w-]*-->|\{\{|undefined|\[object/, name)
  }
})

test('reads pins from GitHub and refuses an empty or failed answer', async () => {
  const reply = (body, ok = true) => async () => ({ ok, status: ok ? 200 : 401, json: async () => body })
  const nodes = [
    { name: 'one', url: 'u', description: null, isPrivate: false },
    { name: 'secret', url: 'u', description: '', isPrivate: true },
  ]
  assert.deepEqual(await fetchPins('t', reply({ data: { user: { pinnedItems: { nodes } } } })), [{ repo: 'one', url: 'u', description: '' }])
  await assert.rejects(fetchPins('t', reply({ data: { user: { pinnedItems: { nodes: [] } } } })), /no pinned/)
  await assert.rejects(fetchPins('t', reply({ errors: [{ message: 'nope' }] })), /nope/)
  await assert.rejects(fetchPins('t', reply({}, false)), /401/)
})
