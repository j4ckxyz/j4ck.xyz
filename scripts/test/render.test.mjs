import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { loadProjects, renderPage, renderProjects, sentence, PINS_FILE, PROJECTS_FILE } from '../render.mjs'
import { fetchPins } from '../update-pins.mjs'
import { crossed, nearest, stringY } from '../home.mjs'

test('joins the week into one sentence', () => {
  const texts = (...items) => sentence(items.map((text) => ({ text, url: null }))).map((l) => l.text)
  assert.deepEqual(texts('Building a game.', 'Trying out browsers!', 'Learning a song.'), ['building a game,', 'trying out browsers,', 'and learning a song.'])
  assert.deepEqual(texts('Building a game.'), ['building a game.'])
})

test('shows pins in order, with GitHub’s description when there are no words of my own', () => {
  const pins = [
    { repo: 'b', url: 'https://github.com/x/b', description: 'From <GitHub>', stars: 3 },
    { repo: 'a', url: 'https://github.com/x/a', description: 'Unused', stars: 12 },
  ]
  const projects = loadProjects(pins, { a: { name: 'A!', body: 'Mine' } })
  assert.deepEqual(projects.map((p) => [p.name, p.body]), [['b', 'From <GitHub>'], ['A!', 'Mine']])
  const html = renderProjects(projects)
  assert.match(html, /From &lt;GitHub&gt;/)
  assert.match(html, /12 stars/)
  assert.doesNotMatch(html, /3 stars/)
})

test('every pin has a picture that exists, and every page fills all its placeholders', () => {
  const extras = JSON.parse(readFileSync(PROJECTS_FILE, 'utf8'))
  for (const { image } of Object.values(extras)) {
    for (const src of [image.light, image.dark].filter(Boolean)) assert.ok(existsSync(new URL(`../../public${src}`, import.meta.url)), src)
  }
  assert.ok(JSON.parse(readFileSync(PINS_FILE, 'utf8')).pins.length > 0)
  for (const page of ['index', 'weeks', '404', 'now', 'projects']) {
    const html = renderPage(readFileSync(new URL(`../../${page}.html`, import.meta.url), 'utf8'))
    assert.doesNotMatch(html, /<!--(meta|nav|avatar|projects|now)[:\w-]*-->|%v:|%YEAR%/, page)
  }
})

test('reads pins from GitHub and refuses an empty or failed answer', async () => {
  const reply = (body, ok = true) => async () => ({ ok, status: ok ? 200 : 401, json: async () => body })
  const nodes = [
    { name: 'one', url: 'u', description: null, stargazerCount: 4, isPrivate: false },
    { name: 'secret', url: 'u', description: '', stargazerCount: 0, isPrivate: true },
  ]
  assert.deepEqual(await fetchPins('t', reply({ data: { user: { pinnedItems: { nodes } } } })), [{ repo: 'one', url: 'u', description: '', stars: 4 }])
  await assert.rejects(fetchPins('t', reply({ data: { user: { pinnedItems: { nodes: [] } } } })), /no pinned/)
  await assert.rejects(fetchPins('t', reply({ errors: [{ message: 'nope' }] })), /nope/)
  await assert.rejects(fetchPins('t', reply({}, false)), /401/)
})

test('works out which strings a strum passes over', () => {
  assert.deepEqual(crossed(0, 150), [0, 1, 2, 3, 4, 5])
  assert.deepEqual(crossed(70, 30), [1, 2])
  assert.deepEqual(crossed(40, 50), [])
  assert.equal(nearest(stringY(3) + 5), 3)
  assert.equal(nearest(999), 5)
})
