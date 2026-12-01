// December-only snow canvas; loaded from the head gate when month === 11.
(() => {
  const root = document.documentElement
  if (root.dataset.season !== 'december') return

  const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
  const rnd = Math.random
  let el, ctx, flakes = [], w = 0, h = 0, raf = 0, last = 0, color = ''

  const readColor = () => {
    const v = getComputedStyle(root).getPropertyValue('--snow').trim()
    color = v ? `oklch(${v})` : 'oklch(0.96 0.008 70)'
  }

  const flake = (spread) => {
    const z = 0.35 + rnd() * 0.65
    return {
      x: rnd() * w,
      y: spread ? rnd() * h : -6 - rnd() * 24,
      r: 0.95 + z * 1.55,
      vy: 13 + z * 21 + rnd() * 5,
      vx: (rnd() - 0.42) * 7,
      p1: rnd() * 6.283,
      p2: rnd() * 6.283,
      f1: 0.28 + rnd() * 0.36,
      f2: 0.62 + rnd() * 0.48,
      a1: 6 + z * 10,
      a2: 2 + rnd() * 4,
      a: 0.16 + z * 0.26,
    }
  }

  const resize = () => {
    const pw = w, ph = h
    w = innerWidth
    h = innerHeight
    const dpr = Math.min(devicePixelRatio || 1, 2)
    el.width = Math.round(w * dpr)
    el.height = Math.round(h * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

    const want = Math.round(Math.min(42, Math.max(28, w / 38)))
    if (pw && ph && flakes.length) {
      for (const f of flakes) { f.x *= w / pw; f.y *= h / ph }
      while (flakes.length < want) flakes.push(flake(true))
      flakes.length = want
    } else {
      flakes = Array.from({ length: want }, () => flake(true))
    }
  }

  const tick = (now) => {
    raf = 0
    if (!el || document.hidden || mq.matches || root.dataset.season !== 'december') return
    const dt = last ? Math.min((now - last) / 1000, 0.05) : 0.016
    last = now
    const t = now / 1000

    ctx.clearRect(0, 0, w, h)
    ctx.fillStyle = color
    for (let i = 0; i < flakes.length; i++) {
      const f = flakes[i]
      const sway = Math.sin(t * f.f1 + f.p1) * f.a1 + Math.cos(t * f.f2 + f.p2) * f.a2
      f.x += (f.vx + sway * 0.22) * dt
      f.y += f.vy * dt
      if (f.y > h + 8) { flakes[i] = flake(false); continue }
      if (f.x < -12) f.x = w + 12
      else if (f.x > w + 12) f.x = -12
      ctx.globalAlpha = f.a
      ctx.beginPath()
      ctx.arc(f.x, f.y, f.r, 0, 6.2832)
      ctx.fill()
    }
    ctx.globalAlpha = 1
    raf = requestAnimationFrame(tick)
  }

  const stop = () => { if (raf) cancelAnimationFrame(raf); raf = last = 0 }
  const teardown = () => { stop(); el?.remove(); el = ctx = null; flakes = [] }

  const start = () => {
    if (mq.matches || root.dataset.season !== 'december' || !document.body) return
    if (!el) {
      el = document.createElement('canvas')
      el.className = 'december-snow'
      el.setAttribute('aria-hidden', 'true')
      document.body.appendChild(el)
      ctx = el.getContext('2d')
      if (!ctx) return teardown()
      readColor()
      resize()
    }
    if (!document.hidden && !raf) { last = 0; raf = requestAnimationFrame(tick) }
  }

  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()))
  addEventListener('resize', () => el && resize(), { passive: true })
  mq.addEventListener('change', () => (mq.matches ? teardown() : start()))
  new MutationObserver(() => {
    if (root.dataset.season !== 'december') teardown()
    else if (el) readColor()
  }).observe(root, { attributes: true, attributeFilter: ['class', 'data-season'] })

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true })
  else start()
})()
