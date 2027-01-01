# The j4ck.xyz theme

The look of j4ck.xyz, written down so other things can match it: notes.j4ck.xyz, the blog, app pages, slides, banners. The live values are in `styles/main.css`; if the two disagree, the CSS is right.

## In one paragraph

A plain white page, one friendly font, a lot of space, and a cartoon me in a red hoodie. Nearly everything is black and white, so the small amount of red matters. It's playful because of what things do, not because of decoration.

## Colours

| Name | Light | Dark | Use it for |
| --- | --- | --- | --- |
| `paper` | `#ffffff` | `#26262a` | Page background |
| `ink` | `#101011` | `#f3f3f2` | Main text |
| `mute` | `#66666a` | `#a8a8ad` | Dates, captions, descriptions |
| `faint` | `#86868c` | `#85858b` | Very large text and thin underlines only, never small text |
| `line` | `#e2e2e5` | `#3f3f45` | Thin rules between things |
| `red` | `#d02a17` | `#ff6a54` | Links, and whatever is being pointed at |

Only for the character and his thought bubbles, the same in both themes:

| Name | Colour | Use it for |
| --- | --- | --- |
| `drawn` | `#000000` | His outline, and the outline of anything drawn with him |
| `hoodie` | `#ff6251` | His hoodie. Too pale for text on white |
| `hair` | `#7b2900` | His hair |
| `camera` | `#444444`, `#eaeaea`, `#cfcae8` | Camera body, metal and lilac glass |

Rules:

- **Red is for links and small details.** Never a background, a big block or a whole heading. If a screen has more red than his hoodie, take some away.
- Dark is charcoal, not black, so his black outline still shows.
- Inside a thought bubble it's always white with `#101011` text and `#d02a17` links, even in dark.
- No gradients, glows, shadows or textures.

How readable each one is against its background (4.5 is the minimum for normal text, 3 for very large text):

| | `ink` | `mute` | `faint` | `red` |
| --- | --- | --- | --- | --- |
| Light | 19.0 | 5.7 | 3.6 | 5.2 |
| Dark | 13.6 | 6.4 | 4.1 | 5.3 |

## Font

**Geist** for everything. It's free (SIL Open Font License), on [Google Fonts](https://fonts.google.com/specimen/Geist), and the site hosts its own copy in `public/fonts/geist-latin.woff2`. Fallback: `Geist, Helvetica, Arial, sans-serif`. Code can use Geist Mono.

| Text | Size | Weight | Line height | Letter spacing |
| --- | --- | --- | --- | --- |
| Homepage sentence | `clamp(38px, 5.2vw, 96px)` | 270, up to 820 where he looks | 1.07 | -0.018em |
| Page title | `clamp(36px, 6.4vw, 118px)` | 500 | 1.07 | -0.052em |
| Section heading | `clamp(27px, 3.2vw, 52px)` | 500 | 1.2 | -0.04em |
| Body | 17px (18 to 20px for long reading) | 400 | 1.45 (1.6 for long reading) | -0.01em |
| Names and labels | Same as the text around them | 500 | | |

- Two weights do nearly all the work: 400 and 500. Don't use bold 700 headings.
- Sentence case everywhere. No capitals for labels.
- The bigger the text, the tighter the letter spacing.

## Space and shape

- Page edges: `clamp(24px, 4.6vw, 88px)`. Reading columns: about 34em wide at most.
- Left-aligned. Only the text in a thought bubble is centred.
- Split things with space first, then a 1px `line`. No cards, boxes or pill buttons.
- Buttons and links are just text. Anything you tap is at least 44px tall.
- Photos have square corners and no border.

## The character

`public/jack.svg` is him without eyes, 498 × 830. The eyes are separate so they can move. Add these to the SVG for a still picture:

```svg
<ellipse cx="120" cy="287.5" rx="10" ry="12.5"/>
<ellipse cx="171.5" cy="291" rx="10.5" ry="13"/>
```

- He stands on the bottom edge, usually on the right, looking left towards the words.
- One of him per page, either the full drawing or the round avatar, not both.
- Don't recolour, flip, tilt or redraw him, and don't put him on red.
- Anything drawn with him uses the same thick black line, about 2% of his width, and flat colours.
- The round avatar (`public/avatar.png`) is for small spots such as icons, headers and profile pictures.

## Movement

- Things react to you: eyes follow the pointer, letters swell, the camera flashes.
- By itself the page only does small things: a blink, reading the sentence, a few thoughts. After 90 quiet seconds he falls asleep and it stops.
- Colour changes take 0.2s, theme changes 0.35s. Things that pop in overshoot slightly: `cubic-bezier(0.3, 1.5, 0.5, 1)`.
- All of it stops for people who've asked for reduced motion.

## Words

- First person, short, plain British English. Say what something does, not what it's built with.
- "Brings your X posts to Bluesky", not "A cross-platform syndication tool".
- A joke is fine. Marketing isn't.
- Just "Jack" or `@j4ck.xyz`. No surname, age, school, workplace, or names of family and friends.

## Copy and paste

```css
@import url('https://fonts.googleapis.com/css2?family=Geist:wght@400;500&display=swap');

:root {
  color-scheme: light dark;
  --paper: #ffffff;
  --ink: #101011;
  --mute: #66666a;
  --faint: #86868c;
  --line: #e2e2e5;
  --red: #d02a17;
  --font: Geist, Helvetica, Arial, sans-serif;
}
@media (prefers-color-scheme: dark) {
  :root {
    --paper: #26262a;
    --ink: #f3f3f2;
    --mute: #a8a8ad;
    --faint: #85858b;
    --line: #3f3f45;
    --red: #ff6a54;
  }
}

body {
  background: var(--paper);
  color: var(--ink);
  font: 400 17px/1.45 var(--font);
  letter-spacing: -0.01em;
  -webkit-font-smoothing: antialiased;
}
h1, h2, h3 { font-weight: 500; letter-spacing: -0.04em; line-height: 1.1; }
a { color: var(--red); text-decoration: none; }
a:hover { text-decoration: underline; text-underline-offset: 0.2em; }
a:focus-visible, button:focus-visible { outline: 2px solid var(--red); outline-offset: 4px; }
time, figcaption, small { color: var(--mute); }
hr { border: 0; border-top: 1px solid var(--line); }
::selection { background: var(--red); color: #fff; }
```

## For a page people read, like notes.j4ck.xyz

- `paper` background, `ink` text at 19 or 20px with 1.6 line height, one column about 34em wide.
- The page title in Geist 500, not bold, with -0.05em letter spacing.
- Dates and menu links in `mute`, weight 400 or 500. Menu links turn `red` when pointed at.
- Links inside posts in `red`, at the same weight as the text around them.
- A 1px `line` between posts with about 32px either side.
- The round avatar beside the title. Keep the full character for the homepage.

## Giving this to an AI

Attach this file and say: "Match this theme exactly. Use only these colours and Geist. Red is for links only. No cards, shadows, gradients or capital-letter labels."
