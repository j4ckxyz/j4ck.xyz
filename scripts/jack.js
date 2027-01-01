// The character: he looks at the pointer, the headline's letters swell wherever
// he's looking, he thinks about my week, and his camera is the light switch.
// Everything works without this file; he just stands still.
const stage = document.querySelector('.stage')
const jack = stage.querySelector('.jack')
const eyes = stage.querySelector('.eyes')
const mind = stage.querySelector('.mind')
const cloud = stage.querySelector('.cloud')
const thought = cloud.querySelector('b')
const flash = stage.querySelector('.flash')
const hello = document.querySelector('.hello')
const still = matchMedia('(prefers-reduced-motion: reduce)').matches
const thoughts = JSON.parse(stage.dataset.thoughts || '[]')

const THIN = 270 // letter weights, away from and under his gaze
const BOLD = 820
const READ = 46 // ms per letter
const THINK = 7000 // ms per thought
const REREAD = 40_000 // quiet time before he reads it again
const SLEEP = 90_000 // quiet time before he nods off

/* --- The cloud's outline, drawn to fit the thought inside it --------------- */

function drawCloud() {
  const pad = 13
  const w = cloud.offsetWidth - pad * 2
  const h = cloud.offsetHeight - pad * 2
  const r = Math.min(h / 2, 46)
  const bend = (Math.PI * r) / 2
  // A rounded rectangle, one side or corner at a time: [length, point at distance q].
  const arc = (cx, cy, from) => [bend, (q) => [cx + Math.cos(from + q / r) * r, cy + Math.sin(from + q / r) * r]]
  const sides = [
    [w - r * 2, (q) => [r + q, 0]],
    arc(w - r, r, -Math.PI / 2),
    [h - r * 2, (q) => [w, r + q]],
    arc(w - r, h - r, 0),
    [w - r * 2, (q) => [w - r - q, h]],
    arc(r, h - r, Math.PI / 2),
    [h - r * 2, (q) => [0, h - r - q]],
    arc(r, r, Math.PI),
  ]
  const all = sides.reduce((sum, [length]) => sum + length, 0)
  const at = (s) => {
    for (const [length, point] of sides) {
      if (s <= length) return point(s)
      s -= length
    }
    return [r, 0]
  }
  // Uneven puffs, so it looks drawn by hand.
  const puffs = Math.round(all / 52)
  let d = ''
  for (let i = 0; i <= puffs; i++) {
    const n = i % puffs
    const s = ((((n + 0.28 * Math.sin(n * 2.4)) * all) / puffs) % all + all) % all
    const [x, y] = at(s).map((v) => (v + pad).toFixed(1))
    d += i ? `A29 27 0 0 1 ${x} ${y}` : `M${x} ${y}`
  }
  const path = cloud.querySelector('path')
  path.setAttribute('d', `${d}Z`)
  path.setAttribute('stroke-width', Math.max(4.5, jack.offsetWidth * 0.019))
}
new ResizeObserver(drawCloud).observe(cloud)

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
for (const el of document.querySelectorAll('[data-for]')) {
  const repo = el.dataset.for
  const light = (on) => () => {
    for (const other of document.querySelectorAll('[data-for]')) other.classList.toggle('on', on && other.dataset.for === repo)
    picked = on && !hello.contains(el) ? repo : null
    if (on) stir()
  }
  el.addEventListener('pointerenter', light(true))
  el.addEventListener('focus', light(true))
  el.addEventListener('pointerleave', light(false))
  el.addEventListener('blur', light(false))
}

/* --- What he's doing ------------------------------------------------------- */

const now = () => performance.now()
let pointer = null // where the pointer is, on the page
let moved = 0 // when someone last did something
let started = null // when he began reading
let done = !hello // has he read it?
let finished = 0
let thinking = false
let glance = 0 // he looks at his thought until this time
let next = 0 // when the next thought comes
let turn = 0
let held = false // someone is reading the thought
let asleep = false
let changing

function think(text, sleepy = false) {
  mind.classList.remove('first')
  mind.classList.add('swap')
  clearTimeout(changing)
  changing = setTimeout(() => {
    thought.textContent = text
    jack.classList.toggle('asleep', sleepy)
    mind.classList.remove('swap')
  }, 230)
}

// Someone is here.
function stir() {
  moved = now()
  if (!done) {
    done = true
    finished = moved
  }
  if (asleep) {
    asleep = false
    next = moved + THINK
    think(thoughts[turn % thoughts.length])
  }
}

function startThinking(t) {
  thinking = true
  mind.classList.add('on', 'first')
  glance = t + 2200
  next = t + THINK + 500
}

function mull(t) {
  if (!thinking) {
    // The first thought comes once he's read the headline, or soon if someone's moving about.
    if (done ? t > 2400 : t > 9000) startThinking(t)
    return
  }
  if (asleep || !thoughts.length) return
  if (t - moved > SLEEP) {
    asleep = true
    think(stage.dataset.asleep, true)
  } else if (!held && t > next && turn < thoughts.length && thoughts.length > 1) {
    // Once round, then he settles on the first one.
    turn++
    next = t + THINK
    glance = t + 1700
    think(thoughts[turn % thoughts.length])
  }
}

// Where he's looking, as a point on the page, or null for straight ahead.
function gaze(t, box) {
  if (asleep) return null
  const word = picked ? letters.filter((letter) => letter.repo === picked) : []
  if (word.length) return [word.reduce((sum, l) => sum + l.x, 0) / word.length, word.reduce((sum, l) => sum + l.y, 0) / word.length]
  if (t < glance && t - moved > 1200) return [box.left + scrollX + box.width * 0.1, box.top + scrollY - 60]
  if (pointer) return pointer
  if (!letters.length) return null
  if (done && t - Math.max(moved, finished) > REREAD) {
    done = false
    started = null
  }
  if (done) return null
  started ??= t + 500
  const n = Math.floor((t - started) / READ)
  if (n < 0) return null
  if (letters[n]) return [letters[n].x, letters[n].y]
  done = true
  finished = t
  return null
}

let see = null // his gaze, eased
let look = [0, 0] // how far his eyes have moved, in drawing units
let startle = 0
function step(t) {
  requestAnimationFrame(step)
  mull(t)
  const box = jack.getBoundingClientRect()
  const to = gaze(t, box)
  if (to) see = see ? see.map((v, i) => v + (to[i] - v) * 0.16) : [...to]

  const dx = to ? see[0] - scrollX - box.left - box.width * 0.29 : 0
  const dy = to ? see[1] - scrollY - box.top - box.height * 0.35 : 0
  const far = Math.hypot(dx, dy)
  const pull = far ? (Math.min(1, far / 160) * 12) / far : 0
  look = [look[0] + (dx * pull - look[0]) * 0.2, look[1] + (dy * pull - look[1]) * 0.2]
  eyes.style.translate = `${look[0].toFixed(2)}px ${look[1].toFixed(2)}px`

  startle *= 0.95
  for (const letter of letters) {
    let near = startle
    if (to) near = Math.max(near, Math.exp(-1.6 * (Math.hypot(letter.x - see[0], (letter.y - see[1]) * 1.35) / reach) ** 2))
    letter.weight += (THIN + (BOLD - THIN) * near - letter.weight) * 0.14
    const shown = Math.round(letter.weight / 8) * 8
    if (shown !== letter.shown) letter.el.style.fontWeight = letter.shown = shown
  }
}

// His camera is the light switch, and the flash startles the letters.
jack.addEventListener('click', () => {
  if (!still) {
    flash.getAnimations().forEach((animation) => animation.cancel())
    flash.animate({ opacity: [1, 0] }, { duration: 500, easing: 'ease-out' })
    startle = 1
  }
  window.toggleTheme()
})

if (still) {
  mind.classList.add('on')
} else {
  addEventListener('pointermove', (e) => {
    pointer = [e.pageX, e.pageY]
    stir()
  })
  document.documentElement.addEventListener('pointerleave', () => (pointer = null))
  // A finger that has been lifted isn't pointing any more.
  addEventListener('pointerup', (e) => e.pointerType !== 'mouse' && (pointer = null))
  addEventListener('pointercancel', () => (pointer = null))
  cloud.addEventListener('pointerenter', () => (held = true))
  cloud.addEventListener('pointerleave', () => {
    held = false
    next = now() + 4000
  })
  cloud.addEventListener('focus', () => {
    stir()
    if (!thinking) startThinking(now())
  })
  document.fonts.load('480 80px Geist').finally(() => {
    if (hello) {
      splitHeadline()
      new ResizeObserver(measure).observe(document.body)
    }
    requestAnimationFrame(step)
  })
}
