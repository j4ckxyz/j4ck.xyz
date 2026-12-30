# Working on j4ck.xyz

Mirrored in `.impeccable.md`; change both.

One first-person page that is part landing page, part portfolio, plus `/weeks` and a 404.

## Look

- One large opening sentence with small pictures in it, then the projects, a short about section, this week, notes and a way to say hello.
- White or near-black, Geist throughout, and a little red: the guitar strings, two buttons with a grain texture, the avatar and link underlines. No red backgrounds, no rows of identical cards.
- Sentence case. No labels in capitals, no monospace.
- Text has at least 4.5:1 contrast in both themes.

## Behaviour

- Underlined words unfold more of their sentence. The strings can be strummed; sound stays off until asked for.
- Motion is small, answers something the visitor did, and stops under reduced motion. Snow falls in December.
- The page reads properly without JavaScript. Real buttons and links, visible focus, alt text.
- The theme follows the system until the visitor picks the other one.

## Privacy

- "Jack" or `@j4ck.xyz` only. No surname, age, school, workplace, or names of family and friends.
- Jersey is mentioned once, in passing.

## Code

- Plain HTML, CSS and JavaScript, built with Vite. No frameworks.
- `styles/main.css` holds the colours and all styling, `scripts/render.mjs` the build-time HTML.
- Projects follow the repositories pinned on GitHub. Don't hard-code a list.
