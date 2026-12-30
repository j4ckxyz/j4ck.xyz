// The playful bits of the home page: words that unfold, and guitar strings.

// Low E to high E of an open E major chord, in Hz.
const NOTES = [82.41, 123.47, 164.81, 207.65, 246.94, 329.63]
const TOP = 12 // y of the first string in the SVG's 150-unit-high viewBox
const GAP = 25
const HEIGHT = 150
export const stringY = (i) => TOP + i * GAP

// Strings passed over when the pointer moves from y0 to y1.
export const crossed = (y0, y1) =>
  NOTES.map((_, i) => i).filter((i) => (y0 < stringY(i) && y1 >= stringY(i)) || (y0 > stringY(i) && y1 <= stringY(i)))

export const nearest = (y) => Math.max(0, Math.min(NOTES.length - 1, Math.round((y - TOP) / GAP)))

export function mountWords(root) {
  for (const word of root.querySelectorAll('.w')) {
    const more = root.getElementById(word.getAttribute('aria-controls'))
    word.addEventListener('click', () => {
      const open = more.hidden
      more.hidden = !open
      word.setAttribute('aria-expanded', String(open))
    })
  }
}

// Karplus-Strong: a burst of noise, fed back through a short delay, decays
// like a plucked string.
function playNote(audio, hz, delay = 0) {
  const period = Math.round(audio.sampleRate / hz)
  const buffer = audio.createBuffer(1, Math.round(audio.sampleRate * 2.2), audio.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < data.length; i++) {
    data[i] = i < period ? Math.random() * 2 - 1 : (data[i - period] + data[Math.max(0, i - period - 1)]) * 0.4982
  }
  const source = audio.createBufferSource()
  const gain = audio.createGain()
  source.buffer = buffer
  gain.gain.value = 0.16
  source.connect(gain).connect(audio.destination)
  source.start(audio.currentTime + delay)
}

export function mountStrings(area, button) {
  const svg = area.querySelector('svg')
  const paths = [...svg.querySelectorAll('path')]
  const swing = paths.map(() => 0)
  const plucked = paths.map(() => 0)
  const still = matchMedia('(prefers-reduced-motion: reduce)')
  let audio = null
  let sound = false
  let x = 500
  let lastY = null
  let frame = 0

  const draw = (now) => {
    let moving = false
    paths.forEach((path, i) => {
      const y = stringY(i)
      const age = Math.max(0, now - plucked[i]) / 1000
      const size = swing[i] * Math.exp(-age * 3.2)
      if (size > 0.25) {
        moving = true
        path.setAttribute('d', `M0 ${y} Q${x} ${y + size * 2 * Math.cos(age * (52 + i * 9))} 1000 ${y}`)
      } else {
        swing[i] = 0
        path.setAttribute('d', `M0 ${y} L1000 ${y}`)
      }
    })
    frame = moving ? requestAnimationFrame(draw) : 0
  }

  const pluck = (i) => {
    if (sound) playNote(audio, NOTES[i])
    if (still.matches) return
    swing[i] = 11 - i
    plucked[i] = performance.now()
    frame ||= requestAnimationFrame(draw)
  }

  const locate = (event) => {
    const box = svg.getBoundingClientRect()
    x = Math.max(60, Math.min(940, ((event.clientX - box.left) / box.width) * 1000))
    return ((event.clientY - box.top) / box.height) * HEIGHT
  }

  area.addEventListener('pointermove', (event) => {
    if (event.pointerType === 'touch') return // a finger moving here is scrolling
    const y = locate(event)
    if (lastY !== null) crossed(lastY, y).forEach(pluck)
    lastY = y
  })
  area.addEventListener('pointerleave', () => { lastY = null })
  area.addEventListener('pointerdown', (event) => pluck(nearest(locate(event))))

  button.addEventListener('click', () => {
    sound = !sound
    button.textContent = sound ? 'Turn the sound off' : 'Turn the sound on'
    if (!sound) return
    audio ||= new AudioContext()
    audio.resume()
    NOTES.forEach((hz, i) => playNote(audio, hz, 0.05 + i * 0.045))
  })
}

if (typeof document !== 'undefined') {
  mountWords(document)
  mountStrings(document.querySelector('[data-strings]'), document.querySelector('[data-sound]'))
}
