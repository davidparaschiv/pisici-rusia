// Animațiile inițiale sunt locale. GSAP preia scenele de scroll când este disponibil.
(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const query = selector => [...document.querySelectorAll(selector)]
  const native = new Set()
  let observer, media
  const frames = {
    rise: { transform:'translateY(12%)', opacity:0 },
    focus: { transform:'scale(1.16)', opacity:0 },
    sweep: { transform:'translateX(-22%)', opacity:0 },
    unfold: { clipPath:'inset(0 0 100% 0)' },
    iris: { clipPath:'circle(0% at 50% 50%)' },
    turn: { transform:'rotate(-24deg) scale(.8)', opacity:0 },
    stretch: { transform:'scaleY(.04)', opacity:0 },
    drift: { transform:'translate(8%,-5%) rotate(9deg)', opacity:0 }
  }
  function play(el, key, delay=0, duration=1100) {
    if (!el.animate || reduced.matches) return
    const from = frames[key] || frames.rise
    const to = key === 'iris' ? {clipPath:'circle(75% at 50% 50%)'} :
      key === 'unfold' ? {clipPath:'inset(0 0 0 0)'} : {opacity:1,transform:getComputedStyle(el).transform}
    const animation = el.animate([from,to], {duration,delay,fill:'backwards',easing:'cubic-bezier(.18,.75,.22,1)'})
    native.add(animation)
    animation.onfinish = () => native.delete(animation)
  }
  function init() {
    observer?.disconnect()
    media?.revert()
    native.forEach(a=>a.cancel())
    native.clear()
    if (reduced.matches) return
    query('[data-enter]').forEach((el,i)=>play(el,el.dataset.enter,Math.min(i,6)*95,1450))
    if ('IntersectionObserver' in window) {
      observer = new IntersectionObserver(entries=>{
        for (const entry of entries) if (entry.isIntersecting) {
          play(entry.target,entry.target.dataset.reveal)
          observer.unobserve(entry.target)
        }
      },{threshold:0.06})
      query('[data-reveal]').forEach(el=>observer.observe(el))
    }
    scenes()
  }
  function scenes() {
    const {gsap,ScrollTrigger} = window
    if (!gsap || !ScrollTrigger || reduced.matches) return
    gsap.registerPlugin(ScrollTrigger)
    media = gsap.matchMedia()
    media.add({wide:'(min-width: 760px)',small:'(max-width: 759px)'},({conditions})=>{
      query('[data-depth]').forEach(el=>{
        gsap.to(el,{yPercent:Number(el.dataset.depth)*(conditions.wide?1:0.45),ease:'none',
          scrollTrigger:{trigger:el.parentElement,start:'top bottom',end:'bottom top',scrub:0.6}})
      })
      query('[data-scene]').forEach(el=>{
        const timeline = gsap.timeline({scrollTrigger:{trigger:el,start:'top 85%',end:'center 40%',scrub:0.5}})
        timeline.from(el.querySelectorAll('[data-layer]'),{yPercent:16,autoAlpha:0,stagger:0.12,ease:'power2.out'})
      })
    })
  }
  function load(name, done) {
    const script = document.createElement('script')
    script.src = 'https://cdn.jsdelivr.net/npm/gsap@3.13.0/dist/'+name+'.min.js'
    script.onload = done
    document.head.append(script)
  }
  let requested = false
  function start() {
    init()
    if (!requested && !reduced.matches && document.querySelector('[data-depth],[data-scene]')) {
      requested = true
      load('gsap',()=>load('ScrollTrigger',scenes))
    }
  }
  reduced.addEventListener('change',start)
  start()
})()
