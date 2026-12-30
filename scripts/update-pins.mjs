#!/usr/bin/env node
// Copies the repositories pinned on Jack's GitHub profile, in order and with
// their stars, to data/pins.json. The home page shows exactly these, so
// changing a pin on GitHub changes the site at the next weekly update.
//
// Env: GITHUB_TOKEN (GitHub's GraphQL API doesn't allow anonymous requests).

import { writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { PINS_FILE } from './render.mjs'

const LOGIN = 'j4ckxyz'
const QUERY = `query ($login: String!) {
  user(login: $login) {
    pinnedItems(first: 6, types: REPOSITORY) {
      nodes { ... on Repository { name url description stargazerCount isPrivate } }
    }
  }
}`

export async function fetchPins(token, fetcher = fetch) {
  const res = await fetcher('https://api.github.com/graphql', {
    method: 'POST',
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json', 'user-agent': 'j4ck.xyz' },
    body: JSON.stringify({ query: QUERY, variables: { login: LOGIN } }),
    signal: AbortSignal.timeout(20_000),
  })
  if (!res.ok) throw new Error(`GitHub: ${res.status}`)
  const { data, errors } = await res.json()
  if (errors?.length) throw new Error(`GitHub: ${errors[0].message}`)
  const pins = (data?.user?.pinnedItems?.nodes || [])
    .filter((repo) => repo?.name && !repo.isPrivate)
    .map((repo) => ({ repo: repo.name, url: repo.url, description: repo.description || '', stars: repo.stargazerCount }))
  // An empty list would empty the projects section, so treat it as a failure.
  if (!pins.length) throw new Error('GitHub returned no pinned repositories')
  return pins
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  if (!process.env.GITHUB_TOKEN) throw new Error('GITHUB_TOKEN is not set')
  const pins = await fetchPins(process.env.GITHUB_TOKEN)
  writeFileSync(PINS_FILE, `${JSON.stringify({ pins }, null, 2)}\n`)
  console.log(`Pinned: ${pins.map((p) => `${p.repo} (${p.stars})`).join(', ')}`)
}
