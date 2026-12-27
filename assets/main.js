document.documentElement.classList.add('js')
const menu = document.querySelector('#menu')
const nav = document.querySelector('#nav')
function toggleMenu(open) {
  nav.classList.toggle('open', open)
  menu.setAttribute('aria-expanded', String(open))
}
menu.addEventListener('click', () => toggleMenu(!nav.classList.contains('open')))
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) toggleMenu(false)
})
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && nav.classList.contains('open')) {
    toggleMenu(false)
    menu.focus()
  }
})

const motion = matchMedia('(prefers-reduced-motion: no-preference)')
function carousel(container, photos, show) {
  let index = 0
  function select(next) {
    index = (next + photos.length) % photos.length
    show(photos[index], index)
  }
  const buttons = container.querySelectorAll('button:not(.close)')
  if (container.matches('dialog')) {
    buttons[0].onclick = () => select(index - 1)
    buttons[1].onclick = () => select(index + 1)
  } else {
    buttons.forEach((button, i) => button.onclick = () => select(i))
  }
  container.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft') select(index - 1)
    if (event.key === 'ArrowRight') select(index + 1)
  })
  let start
  container.addEventListener('touchstart', event => {
    start = event.touches[0]
  }, {passive:true})
  container.addEventListener('touchend', event => {
    const end = event.changedTouches[0]
    const dx = end.clientX - start.clientX
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(end.clientY - start.clientY)) {
      select(index + (dx < 0 ? 1 : -1))
    }
  })
  return select
}

// The eyelid curves use the original 1536 × 1024 rose portrait's coordinates.
function winkOnArrival(stage, cover) {
  const layer = document.createElement('canvas')
  const ctx = layer.getContext('2d')
  if (!ctx) return () => {}
  layer.className = 'wink'
  layer.setAttribute('aria-hidden', 'true')
  layer.width = 1536
  layer.height = 1024
  let frame
  let timer
  let stopped = false

  function stop() {
    clearTimeout(timer)
    stopped = true
    cancelAnimationFrame(frame)
    layer.remove()
  }

  function draw(amount) {
    // Move the fur above and below the eye towards the lash line.
    for (let x = 660; x < 810; x++) {
      const t = (x - 672) / 122
      const arc = Math.max(0, 4 * t * (1 - t))
      const baseline = 302 - 24 * t
      const upper = baseline - arc * (41 + 32 * (t - .5))
      const lower = baseline + arc * (29 + 4 * (t - .5))
      const seam = baseline + 8 * arc
      const top = Math.round(upper + (seam - upper) * amount)
      const bottom = Math.round(lower + (seam - lower) * amount)
      ctx.drawImage(cover,x,194,1,upper-194,x,194,1,top-194)
      ctx.drawImage(cover,x,lower,1,392-lower,x,bottom,1,392-bottom)
      ctx.fillStyle = 'rgba(29,12,17,' + amount * Math.min(1, arc * 3) + ')'
      ctx.fillRect(x,top-3,1,7)
    }
  }

  function start() {
    if (stopped || !motion.matches || cover.hidden) return
    const delay = performance.now() + 1550
    const ease = t => (1 - Math.cos(Math.PI * t)) / 2
    function tick(now) {
      if (!motion.matches || cover.hidden) return stop()
      const elapsed = now - delay
      if (elapsed >= 650) return stop()
      if (elapsed >= 0) {
        if (!layer.isConnected) stage.append(layer)
        ctx.drawImage(cover,0,0)
        const closing = ease(Math.min(1, elapsed / 210))
        const opening = ease(Math.max(0, (elapsed - 320) / 330))
        draw(closing - opening)
      }
      frame = requestAnimationFrame(tick)
    }
    timer = setTimeout(() => { frame = requestAnimationFrame(tick) }, 1520)
  }
  if (cover.complete && cover.naturalWidth) start()
  else cover.addEventListener('load', start, {once:true})
  return stop
}

const portrait = document.querySelector('.portrait')
if (portrait) {
  const stage = portrait.querySelector('.stage')
  const slides = [...stage.querySelectorAll('img')]
  const buttons = portrait.querySelectorAll('button')
  let current = slides[0]
  let cancelWink = winkOnArrival(stage, current)
  window.addEventListener('pagehide', () => cancelWink())
  window.addEventListener('pageshow', event => {
    if (event.persisted && current === slides[0]) cancelWink = winkOnArrival(stage, current)
  })
  carousel(portrait, slides, (slide, index) => {
    if (slide === current) return
    cancelWink()
    const previous = current
    current = slide
    buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)))
    slides.forEach(image => {
      image.getAnimations().forEach(animation => animation.cancel())
      image.hidden = image !== slide
      image.style.zIndex = image === slide ? '1' : '0'
    })
    if (!motion.matches) return
    previous.hidden = false
    const animation = slide.animate([
      {clipPath:'polygon(0 0,0 0,0 100%,0 100%)', transform:'scale(1.24)', filter:'brightness(1.8)'},
      {clipPath:'polygon(0 0,120% 0,100% 100%,0 100%)', transform:'scale(1)', filter:'brightness(1)'}
    ], {duration:1050,easing:'cubic-bezier(.15,.83,.3,1)'})
    animation.onfinish = () => {
      if (current !== previous) previous.hidden = true
    }
  })
  const hero = portrait.closest('.hero')
  const canvas = hero.querySelector('canvas')
  const context = canvas.getContext('2d')
  if (context) renderWaves(hero, canvas, context)
}

// Draw a continuous ribbon of fine lines in the light behind the portrait.
function renderWaves(hero, canvas, ctx) {
  let width, height, frame, visible = false
  let targetX = 0, targetY = 0, x = 0, y = 0
  hero.addEventListener('pointermove', event => {
    const rect = hero.getBoundingClientRect()
    targetX = (event.clientX - rect.left) / rect.width - .5
    targetY = (event.clientY - rect.top) / rect.height - .5
  })
  hero.addEventListener('pointerleave', () => {targetX = targetY = 0})
  function draw(time) {
    const t = motion.matches ? time / 1700 : 0
    x += (targetX - x) * .065
    y += (targetY - y) * .065
    ctx.clearRect(0,0,width,height)
    const light = ctx.createLinearGradient(0,0,width,0)
    light.addColorStop(0,'#bf5c7710')
    light.addColorStop(.4,'#d58e8c43')
    light.addColorStop(.63,'#fed295ab')
    light.addColorStop(1,'#da779766')
    ctx.strokeStyle = light
    ctx.lineWidth = .7
    const mobile = width < 740
    for (let i=0; i<36; i++) {
      const phase = i / 35
      const drift = Math.sin(t + phase * 2) * .07
      const base = height * (mobile ? .56 : .83)
      ctx.beginPath()
      ctx.moveTo(0, base + height * (phase * .16 + drift))
      ctx.bezierCurveTo(
        width * (.52 + x * .2),height * (1.22 - phase * .55),
        width * (.67 - x * .22),height * (.32 + phase * .62 + drift + y * .44),
        width,height * (.2 + phase * .38 + drift)
      )
      ctx.stroke()
    }
    if (visible && motion.matches) {
      hero.style.setProperty('--shift', x * 25 + 'px')
      hero.style.setProperty('--tilt', y * 18 + 'px')
      frame = requestAnimationFrame(draw)
    }
  }
  function refresh() {
    cancelAnimationFrame(frame)
    width = canvas.clientWidth
    height = canvas.clientHeight
    const scale = Math.min(devicePixelRatio, 2)
    canvas.width = width * scale
    canvas.height = height * scale
    ctx.scale(scale, scale)
    draw(performance.now())
  }
  new ResizeObserver(refresh).observe(canvas)
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    refresh()
  }).observe(hero)
  motion.addEventListener('change', refresh)
}

const dialog = document.querySelector('dialog')
if (dialog) {
  const links = [...document.querySelectorAll('.gallery a')]
  const select = carousel(dialog, links, link => {
    const photo = dialog.querySelector('img')
    photo.src = link.href
    photo.alt = link.querySelector('img').alt
    if (motion.matches) photo.animate([{opacity:.3,transform:'scale(.94)'},{opacity:1,transform:'scale(1)'}],400)
    dialog.querySelector('span').textContent = link.textContent
  })
  links.forEach((link, index) => {
    link.onclick = event => {
      event.preventDefault()
      select(index)
      dialog.showModal()
    }
  })
  dialog.querySelector('.close').onclick = () => dialog.close()
  dialog.onclick = event => {
    if (event.target === dialog) dialog.close()
  }
}

if (motion.matches && 'IntersectionObserver' in window) {
  const reveal = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue
      entry.target.animate([
        {opacity:0,translate:'0 40px',clipPath:'inset(0 0 30% 0)'},
        {opacity:1,translate:'0 0',clipPath:'inset(0)'}
      ], {duration:1000,easing:'cubic-bezier(.18,.7,.21,1)'})
      reveal.unobserve(entry.target)
    }
  })
  document.querySelectorAll('.spread > *, .strip a, .gallery a, article h2, .photo').forEach(element => reveal.observe(element))
}
