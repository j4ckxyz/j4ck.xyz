# Editing the site

The words on j4ck.xyz are in this folder. Change a file, push to `main`, and Cloudflare rebuilds the site. No code needed.

| File | What it changes |
| --- | --- |
| `home.md` | The big sentence, the links at the top, and what's under "Lately" |
| `projects/NAME.md` | The line about each project |
| `weeks.md` | The top and bottom of `/weeks` |
| `404.md` | The not-found page, and what it says above his head |
| `projects.md`, `now.md` | Titles and descriptions for links to `/projects` and `/now` |

Two things aren't here because they update themselves every Monday: which projects show (whatever is pinned on GitHub) and the weekly updates in `data/now.json`. You can still fix a weekly update by hand in that file.

## How a file works

```md
---
title: j4ck.xyz
description: What search results and link previews say.
---

The text on the page. Add a [link](https://example.com) like this.
```

- Between the `---` lines are fields, one `name: value` per line. Put the value in "double quotes" if it has a `: ` in it or starts with `[`.
- Below them is the text: one paragraph, with links. Bold, headings and pictures aren't used in this design, so the build stops if it finds them.
- Links start with `https://`, `mailto:` or `/` for a page on this site.

## The sentence

A link to `#` and a repository's name ties those words to a project:

```md
I make apps for [music](#Aurelia).
```

The words open the project, and the two light up together. Use the exact name of the repository on GitHub. The projects follow the order they're mentioned in. If you unpin one, its words link to all your repositories instead.

Keep it to about 30 words so it still fits on a phone.

## Lately

The text above his head goes through the newest weekly update. To add your own, which come first:

```md
thoughts:
  - Learning a new song
  - Is it too late to get good at chess?
```

`thoughts: []` goes back to just the week. Aim for under 70 characters, with no full stop. `lately:` is the heading above it.

## A new project

Pin it on GitHub. Until you write something it shows the GitHub description. To change that, add `projects/REPOSITORY-NAME.md`:

```md
---
name: The name to show
---

Does one clear thing
```

`name` is optional.

## Checking first

```bash
npm install
npm run dev     # http://localhost:5173, reloads when you save
npm run build   # the same check Cloudflare runs
```

If something's wrong, the build stops and names the file and the problem, such as `content/home.md: "title" is missing or empty`. The live site stays as it was.

The picture shown when someone shares the link is redrawn every Monday. To redraw it now, run `node scripts/update-assets.mjs --local`.
