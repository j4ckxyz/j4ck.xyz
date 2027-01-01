# Working on j4ck.xyz

Mirrored in `.impeccable.md`; change both.

One quiet homepage that fits on a screen, plus `/weeks` and a 404. Colours, type and rules are in `THEME.md`; read it first.

## Look

- One huge sentence, a row of projects with a plain one-line description each, a few links, and the character, small, in the corner. Nothing else.
- He mustn't make the page feel cartoonish: no speech bubbles, flashes or gags.
- Red is for links, his hoodie and whatever is being pointed at. No cards, buttons, gradients or coloured backgrounds.
- Sentence case. No labels in capitals, no monospace.
- Text has at least 4.5:1 contrast in both themes.

## Words

- All of them are in `content/*.md`. Never write them into a template. `content/README.md` is the editing guide; keep it true.
- Anyone should understand it without knowing the projects. Say what things do, not what they're called or built with.

## Behaviour

- One idea: the letters swell wherever he's looking. He follows the pointer, and looks at a project's words when you point at it.
- When the pointer rests for 4 seconds he reads the sentence, and keeps rereading it with pauses. "Lately" goes through the week once. After 90 quiet seconds it all stops.
- Only the theme button changes the theme. Snow falls in December.
- Nothing moves under reduced motion. Everything but the theme button works without JavaScript. Visible focus.
- The theme follows the system until the visitor picks the other one.

## Privacy

- "Jack" or `@j4ck.xyz` only. No surname, age, school, workplace, or names of family and friends.
- Jersey may be mentioned, but never prominently.

## Code

- Plain HTML, CSS and JavaScript, built with Vite. No frameworks.
- `styles/main.css` holds the colours and all styling, `scripts/render.mjs` the build-time HTML, `scripts/jack.js` the behaviour.
- Projects follow the repositories pinned on GitHub. Don't hard-code a list.
