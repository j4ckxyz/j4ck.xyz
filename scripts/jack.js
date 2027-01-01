// The character: he looks at the pointer, the headline's letters swell wherever
// he's looking, and the note above him goes through my week.
// Everything works without this file; he just stands still.
const stage = document.querySelector('.stage')
const jack = stage.querySelector('.jack')
const eyes = stage.querySelector('.eyes')
const note = stage.querySelector('.note')
const thought = note.querySelector('span')
const hello = document.querySelector('.hello')
const still = matchMedia('(prefers-reduced-motion: reduce)').matches
const thoughts = JSON.parse(stage.dataset.thoughts || '[]')

const THIN = 270 // letter weights, away from and under his gaze
const BOLD = 820
const READ = 75 // ms per letter
const THINK = 9000 // ms per thought
const REST = 4000 // how long the pointer has to be still, or a read finished, before he reads on
const TIRED = 90_000 // quiet time before he stops reading

/* --- The headline, one letter at a time ------------------------------------ */

const letters = [] // { el, weight, shown, x, y, repo }

// Each word keeps a hidden whole copy, so it's still read out as a word.
function splitHeadline() {
  const walker = document.createTreeWalker(hello, NodeFilter.SHOW_TEXT)
  const nodes = []
  while (walker.nextNode()) nodes.push(walker.currentNode)
  for (const node of nodes) {
    const repo = node.parentElement.dataset.for
    const parts = node.data.split(/(\s+)/).filter(Boolean).map((part) => {
      const word = document.createElement('span')
      if (!part.trim()) {
        word.className = 'gap'
        word.textContent = ' '
        return word
      }
      const whole = document.createElement('span')
      const shown = document.createElement('span')
      whole.className = 'whole'
      whole.textContent = part
      shown.ariaHidden = 'true'
      for (const letter of part) {
        const el = document.createElement('i')
        el.textContent = letter
        shown.append(el)
        letters.push({ el, repo, weight: 480 })
      }
      word.append(whole, shown)
      return word
    })
    node.replaceWith(...parts)
  }
  hello.classList.add('split')
}

// Every letter keeps the width it has at medium weight, so lines never move.
let reach = 0
function measure() {
  for (const { el } of letters) {
    el.style.width = ''
    el.style.fontWeight = 480
  }
  const widths = letters.map(({ el }) => el.getBoundingClientRect().width)
  letters.forEach((letter, n) => (letter.el.style.width = `${widths[n].toFixed(2)}px`))
  for (const letter of letters) {
    const box = letter.el.getBoundingClientRect()
    letter.x = box.left + scrollX + box.width / 2
    letter.y = box.top + scrollY + box.height / 2
  }
  for (const letter of letters) letter.el.style.fontWeight = letter.shown = Math.round(letter.weight / 8) * 8
  reach = parseFloat(getComputedStyle(hello).fontSize) * 2.7
}

/* --- Pointing at a word or a project --------------------------------------- */

let picked = null // the repository being pointed at in the project row
function light(el) {
  const repo = el?.dataset.for
  for (const other of document.querySelectorAll('[data-for]')) other.classList.toggle('on', !!repo && other.dataset.for === repo)
  picked = repo && !hello.contains(el) ? repo : null
  if (repo) stir()
}
for (const el of document.querySelectorAll('[data-for]')) {
  el.addEventListener('pointerenter', () => light(el))
  el.addEventListener('pointerleave', () => light(null))
  // Keyboard only: a clicked link keeps its focus, and he'd stare at it for good.
  el.addEventListener('focus', () => el.matches(':focus-visible') && light(el))
  el.addEventListener('blur', () => light(null))
}

/* --- What he's doing ------------------------------------------------------- */

const now = () => performance.now()
let pointer = null // where the pointer is, on the page
let moved = 0 // when someone last did something
let place = 0 // the letter he's up to, if he's reading
let resume = 500 // when he can read on
let next = THINK // when the next thought comes
let turn = 0
let held = false // someone is reading the thought

// Someone is here.
function stir() {
  moved = now()
  place = 0
  resume = moved + REST
}

// Once through the week, then it settles on the first thing again.
function mull(t) {
  if (held || t < next || thoughts.length < 2 || turn >= thoughts.length) return
  turn++
  next = t + THINK
  note.classList.add('swap')
  setTimeout(() => {
    thought.textContent = thoughts[turn % thoughts.length]
    note.classList.remove('swap')
  }, 250)
}

// Where he's looking, as a point on the page, or null for straight ahead.
function gaze(t, passed) {
  const word = picked ? letters.filter((letter) => letter.repo === picked) : []
  if (word.length) return [word.reduce((sum, l) => sum + l.x, 0) / word.length, word.reduce((sum, l) => sum + l.y, 0) / word.length]
  if (pointer && t - moved < REST) return pointer
  if (!letters.length) return pointer
  // Nobody's moving, so he reads the headline, rests, and reads it again.
  if (t < resume || t - moved > TIRED) return null
  place += passed / READ
  const letter = letters[Math.floor(place)]
  if (letter) return [letter.x, letter.y]
  place = 0
  resume = t + REST
  return null
}

let see = null // his gaze, eased
let look = [0, 0] // how far his eyes have moved, in drawing units
let last = 0
function step(t) {
  requestAnimationFrame(step)
  const passed = Math.min(t - last, 100)
  last = t
  mull(t)
  const box = jack.getBoundingClientRect()
  const to = gaze(t, passed)
  if (to) see = see ? see.map((v, i) => v + (to[i] - v) * 0.16) : [...to]

  const dx = to ? see[0] - scrollX - box.left - box.width * 0.29 : 0
  const dy = to ? see[1] - scrollY - box.top - box.height * 0.35 : 0
  const far = Math.hypot(dx, dy)
  const pull = far ? (Math.min(1, far / 160) * 12) / far : 0
  look = [look[0] + (dx * pull - look[0]) * 0.2, look[1] + (dy * pull - look[1]) * 0.2]
  eyes.style.translate = `${look[0].toFixed(2)}px ${look[1].toFixed(2)}px`

  for (const letter of letters) {
    const near = to ? Math.exp(-1.6 * (Math.hypot(letter.x - see[0], (letter.y - see[1]) * 1.35) / reach) ** 2) : 0
    letter.weight += (THIN + (BOLD - THIN) * near - letter.weight) * 0.14
    const shown = Math.round(letter.weight / 8) * 8
    if (shown !== letter.shown) letter.el.style.fontWeight = letter.shown = shown
  }
}

if (!still) {
  addEventListener('pointermove', (e) => {
    // Browsers also report a resting pointer when the page loads or moves under it.
    if (!e.movementX && !e.movementY) return
    pointer = [e.pageX, e.pageY]
    if (picked && !e.target.closest?.('[data-for]')) light(null)
    stir()
  })
  document.documentElement.addEventListener('pointerleave', () => (pointer = null))
  // A finger that has been lifted isn't pointing any more.
  addEventListener('pointerup', (e) => e.pointerType !== 'mouse' && (pointer = null))
  addEventListener('pointercancel', () => (pointer = null))
  note.addEventListener('pointerenter', () => (held = true))
  note.addEventListener('pointerleave', () => {
    held = false
    next = now() + 4000
  })
  document.fonts.load('480 80px Geist').finally(() => {
    if (hello) {
      splitHeadline()
      measure() // before the first step, which needs to know where the letters are
      new ResizeObserver(measure).observe(document.body)
    }
    requestAnimationFrame(step)
  })
}
