(() => {
  const strip = document.querySelector('.bulletin')
  if (strip) {
    const items = [...strip.querySelectorAll('.reel a')]
    const controls = strip.querySelector('.transport')
    const toggle = strip.querySelector('[data-play]')
    const pos = strip.querySelector('.position')
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    let index = 0, timer, auto = !reduced.matches, hovering = false
    const playing = () => auto && !hovering && !document.hidden && !strip.contains(document.activeElement)
    function schedule() {
      clearTimeout(timer)
      if (items.length > 1 && playing()) timer = setTimeout(() => show(index+1), 6500)
    }
    function show(n, shift=true) {
      if (!items.length) return
      index = (n + items.length) % items.length
      items.forEach((a,i) => {
        a.classList.toggle('current',i===index)
        a.classList.toggle('shift',i===index && shift)
        a.tabIndex = i===index ? 0 : -1
        a.setAttribute('aria-hidden',String(i!==index))
      })
      pos.textContent = (index+1)+' / '+items.length
      pos.setAttribute('aria-live',auto?'off':'polite')
      const label = auto?'暂停轮播':'开始轮播'
      toggle.title = label
      toggle.setAttribute('aria-label',label)
      toggle.querySelector('path').setAttribute('d',auto?'M8 5v14M16 5v14':'M7 4l12 8-12 8Z')
      schedule()
    }
    strip.hidden = !items.length
    controls.hidden = items.length < 2
    strip.classList.add('ready')
    show(0,false)
    strip.querySelector('[data-prev]').onclick = () => { auto=false; show(index-1) }
    strip.querySelector('[data-next]').onclick = () => { auto=false; show(index+1) }
    toggle.onclick = () => {auto=!auto; show(index,false); if(auto)toggle.blur()}
    strip.addEventListener('pointerenter',e=>{hovering=e.pointerType==='mouse'; schedule()})
    strip.addEventListener('pointerleave',()=>{hovering=false; schedule()})
    strip.addEventListener('focusin',schedule)
    strip.addEventListener('focusout',()=>queueMicrotask(schedule))
    document.addEventListener('visibilitychange',schedule)
    reduced.addEventListener('change',e=>{if(e.matches){auto=false;show(index,false)}})
  }
  const nav = document.querySelector('.nav')
  const buttons = [...nav.querySelectorAll('a')]
  const sections = buttons.map(b=>document.getElementById(b.hash.slice(1)))
  const back = document.getElementById('toplink')
  const bar = document.getElementById('bar')
  function update() {
    const max = document.documentElement.scrollHeight - innerHeight
    bar.style.width = (max>0?Math.max(0,Math.min(100,scrollY*100/max)):0)+'%'
    back.hidden = nav.getBoundingClientRect().top > 7
    let active = 0
    sections.forEach((section,i)=>{ if(section && section.getBoundingClientRect().top <= 105) active=i })
    if(scrollY >= max - 3) active = sections.length-1
    buttons.forEach((b,i)=>{
      if(i===active && !b.classList.contains('active')) nav.scrollLeft=b.offsetLeft-(nav.clientWidth-b.offsetWidth)/2
      b.classList.toggle('active',i===active)
      if(i===active)b.setAttribute('aria-current','location')
      else b.removeAttribute('aria-current')
    })
  }
  function reveal(){
    const link=document.getElementById(location.hash.slice(1))
    const group=link?.closest('details:not([open])')
    if(group){group.open=true;link.scrollIntoView()}
  }
  addEventListener('scroll',update,{passive:true})
  addEventListener('resize',()=>{
    nav.querySelector('.active')?.classList.remove('active')
    update()
  })
  addEventListener('hashchange',reveal)
  document.addEventListener('toggle',update,true)
  reveal()
  update()
  let forPrint=[]
  addEventListener('beforeprint',()=>{forPrint=[...document.querySelectorAll('details:not([open])')];forPrint.forEach(d=>d.open=true)})
  addEventListener('afterprint',()=>forPrint.forEach(d=>d.open=false))
})()
