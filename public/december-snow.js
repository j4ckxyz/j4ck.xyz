// December-only snow canvas + bottom drift; loaded from the head gate when month === 11.
(() => {
  const root = document.documentElement
  if (root.dataset.season !== 'december') return

  const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
  const rnd = Math.random
  const FRAME_MS = 1000 / 30
  const MAX_PIXELS = 1_440_000
  const DRIFT_F = 'M-24 22C45 22 95 15 175 15C280 15 355 27 465 27C570 27 635 17 740 17C845 17 895 26 995 26C1100 26 1145 14 1245 14C1345 14 1395 23 1464 23'
  const lg = (id, y1, m) => `<linearGradient id="${id}" x1="0" y1="${y1}" x2="0" y2="48" gradientUnits="userSpaceOnUse"><stop offset="0" class="${id}0"/><stop offset="${m}" class="${id}1"/><stop offset="1" class="${id}2"/></linearGradient>`
  const DRIFT =
    `<svg viewBox="0 0 1440 48" preserveAspectRatio="none"><defs>${lg('db', 11, '.5')}${lg('df', 14, '.42')}<clipPath id="dc"><path d="${DRIFT_F}V64H-24Z"/></clipPath></defs>` +
    '<path class="drift-back" fill="url(#db)" d="M-24 16C35 16 85 23 155 23C255 23 325 12 435 12C555 12 625 24 735 24C845 24 915 11 1020 11C1145 11 1285 22 1365 20C1410 19 1435 18 1464 18V64H-24Z"/>' +
    `<g class="drift-front-wrap"><path class="drift-front" fill="url(#df)" d="${DRIFT_F}V64H-24Z"/><g clip-path="url(#dc)"><path class="drift-shade" d="${DRIFT_F}V64H-24Z" transform="translate(0 4.5)"/><path class="drift-crest" d="${DRIFT_F}" vector-effect="non-scaling-stroke"/></g></g></svg>`
  let el, ctx, drift, flakes = [], w = 0, h = 0, raf = 0, last = 0, color = '', dark = false
  let resizePending = false

  // Dark keeps the original lighter-touch parameters; light boosts count, size and
  // alpha so cool-toned flakes stay legible at a glance on warm near-white paper.
  const THEME = {
    dark: { min: 28, max: 42, div: 38, r0: 0.95, r1: 1.55, a0: 0.16, a1: 0.26 },
    light: { min: 36, max: 58, div: 26, r0: 1.25, r1: 1.85, a0: 0.24, a1: 0.38 },
  }
  const spec = () => (dark ? THEME.dark : THEME.light)

  const readTheme = () => {
    dark = root.classList.contains('dark')
    const v = getComputedStyle(root).getPropertyValue('--snow').trim()
    color = v ? `oklch(${v})` : 'oklch(0.96 0.008 70)'
  }

  const flake = (spread) => {
    const z = 0.35 + rnd() * 0.65
    return {
      x: rnd() * w,
      y: spread ? rnd() * h : -6 - rnd() * 24,
      z,
      vy: 13 + z * 21 + rnd() * 5,
      vx: (rnd() - 0.42) * 7,
      p1: rnd() * 6.283,
      p2: rnd() * 6.283,
      f1: 0.28 + rnd() * 0.36,
      f2: 0.62 + rnd() * 0.48,
      a1: 6 + z * 10,
      a2: 2 + rnd() * 4,
    }
  }

  const syncFlakes = () => {
    const s = spec()
    const want = Math.round(Math.min(s.max, Math.max(s.min, w / s.div)))
    while (flakes.length < want) flakes.push(flake(true))
    flakes.length = want
  }

  const resize = () => {
    const pw = w, ph = h
    w = el.clientWidth
    h = el.clientHeight
    if (!w || !h) return
    resizePending = false
    const dpr = Math.min(devicePixelRatio || 1, 1.5, Math.sqrt(MAX_PIXELS / (w * h)))
    const width = Math.round(w * dpr)
    const height = Math.round(h * dpr)
    if (el.width !== width) el.width = width
    if (el.height !== height) el.height = height
    ctx.setTransform(width / w, 0, 0, height / h, 0, 0)

    if (pw && ph && flakes.length) {
      for (const f of flakes) { f.x *= w / pw; f.y *= h / ph }
      syncFlakes()
    } else {
      flakes = []
      syncFlakes()
    }
  }

  const tick = (now) => {
    raf = 0
    if (!el || document.hidden || mq.matches || root.dataset.season !== 'december') return
    raf = requestAnimationFrame(tick)
    if (last && now - last < FRAME_MS - 2) return
    if (resizePending) resize()
    if (!w || !h) return
    const dt = last ? Math.min((now - last) / 1000, 0.05) : 0.016
    last = now
    const t = now / 1000
    const y0 = h * 0.85
    const span = h - y0 || 1
    const s = spec()

    ctx.clearRect(0, 0, w, h)
    ctx.fillStyle = color
    for (let i = 0; i < flakes.length; i++) {
      const f = flakes[i]
      const p = f.y > y0 ? Math.min(1, (f.y - y0) / span) : 0
      const p2 = p * p
      const slow = 1 - 0.75 * p2
      const sway = Math.sin(t * f.f1 + f.p1) * f.a1 + Math.cos(t * f.f2 + f.p2) * f.a2
      f.x += (f.vx + sway * 0.22) * slow * dt
      f.y += f.vy * slow * dt
      if (f.y >= h) { flakes[i] = flake(false); continue }
      if (f.x < -12) f.x = w + 12
      else if (f.x > w + 12) f.x = -12
      ctx.globalAlpha = (s.a0 + f.z * s.a1) * (1 - p2)
      ctx.beginPath()
      ctx.arc(f.x, f.y, s.r0 + f.z * s.r1, 0, 6.2832)
      ctx.fill()
    }
    ctx.globalAlpha = 1
  }

  const stop = () => { if (raf) cancelAnimationFrame(raf); raf = last = 0 }
  const teardown = (all) => {
    stop(); el?.remove(); el = ctx = null; flakes = []
    if (all) { drift?.remove(); drift = null }
  }

  const mountDrift = () => {
    if (drift || root.dataset.season !== 'december' || !document.body) return
    drift = document.createElement('div')
    drift.className = 'december-drift'
    drift.setAttribute('aria-hidden', 'true')
    drift.innerHTML = DRIFT
    document.body.appendChild(drift)
  }

  const start = () => {
    mountDrift()
    if (mq.matches || root.dataset.season !== 'december' || !document.body) return
    if (!el) {
      el = document.createElement('canvas')
      el.className = 'december-snow'
      el.setAttribute('aria-hidden', 'true')
      document.body.appendChild(el)
      ctx = el.getContext('2d')
      if (!ctx) return teardown()
      readTheme()
    }
    if (!document.hidden && !raf) { resizePending = true; last = 0; raf = requestAnimationFrame(tick) }
  }

  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()))
  addEventListener('resize', () => { resizePending = true }, { passive: true })
  mq.addEventListener('change', () => (mq.matches ? teardown() : start()))
  new MutationObserver(() => {
    if (root.dataset.season !== 'december') teardown(true)
    else if (el) { readTheme(); syncFlakes() }
  }).observe(root, { attributes: true, attributeFilter: ['class', 'data-season'] })

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true })
  else start()
})()
