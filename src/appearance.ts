import {useLayoutEffect,useState} from 'react'
import {gsap} from 'gsap'

const preference = 'onvoyage-dashboard-apparence'
const system = window.matchMedia('(prefers-color-scheme: dark)')
function storedMode(){
  try { return localStorage.getItem(preference) } catch { return null }
}
function applyTheme(){
  const value = storedMode()
  const dark = value === 'dark' || (value !== 'light' && system.matches)
  document.documentElement.classList.toggle('dark',dark)
  return dark
}
applyTheme()

export function animateIn(target: Element | Element[] | null, distance=5){
  if (!target || (Array.isArray(target) && !target.length)) return
  const media = gsap.matchMedia()
  media.add('(prefers-reduced-motion: no-preference)', () => {
    gsap.fromTo(target,{opacity:0.76,y:distance},{opacity:1,y:0,duration:0.21,ease:'power1.out',clearProps:'opacity,transform'})
  })
  return () => media.revert()
}

export function liftCard(card: HTMLElement, raised: boolean){
  if (document.documentElement.classList.contains('dark') ||
      !window.matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)').matches) return
  gsap.to(card,{y:raised?-3:0,duration:0.17,overwrite:'auto',ease:'power1.out',clearProps:raised?'':'transform'})
}

export function useAppearance(){
  const [dark,setDark]=useState(applyTheme)
  useLayoutEffect(()=>{
    const sync=()=>setDark(applyTheme())
    system.addEventListener('change',sync)
    window.addEventListener('storage',sync)
    return ()=>{system.removeEventListener('change',sync);window.removeEventListener('storage',sync)}
  },[])
  function toggle(){
    const next=!dark
    try {localStorage.setItem(preference,next?'dark':'light')} catch { /* Keep the choice for this visit. */ }
    document.documentElement.classList.toggle('dark',next)
    setDark(next)
  }
  return {dark,toggle}
}
