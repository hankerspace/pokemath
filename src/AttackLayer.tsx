import { useLayoutEffect, useRef } from 'react'
import { contact, paintStrike, strikeDuration } from './effects.ts'
import type { Attack } from './moves.ts'

interface Props {
  attack: Attack
  counter: boolean
  hits: number
  onContact: (count: number) => void
}

export function AttackLayer({attack: {name, effect, copy}, counter, hits, onContact}: Props) {
  const ref = useRef<HTMLCanvasElement>(null)
  useLayoutEffect(() => {
    const canvas = ref.current!
    const context = canvas.getContext('2d')
    const offset = counter ? 1 : 0
    if (!context) {
      onContact(hits + offset)
      return
    }

    const ctx = context
    const field = canvas.parentElement!
    const source = field.querySelector<HTMLElement>(counter ? '.opponent .moving' : '.ally .moving')!
    const target = field.querySelector<HTMLElement>(counter ? '.ally .moving' : '.opponent .moving')!
    const direction = counter ? -1 : 1
    let scale = 1, distance = 0
    function measure() {
      const area = field.getBoundingClientRect()
      const a = source.parentElement!.getBoundingClientRect()
      const b = target.parentElement!.getBoundingClientRect()
      const unit = Math.max(1, Math.min(a.height, a.width) / 80)
      const pixel = Math.max(1, unit * .87)
      canvas.width = Math.ceil(area.width/pixel)
      canvas.height = Math.ceil(area.height/pixel)
      scale = unit
      distance = Math.abs(b.left + b.width/2 - a.left - a.width/2)/unit
      ctx.setTransform(direction*unit/pixel,0,0,unit/pixel,
        (a.left+a.width/2-area.left)/pixel,(a.bottom-area.top-unit*37)/pixel)
    }
    function clearFrame() {
      ctx.save()
      ctx.resetTransform()
      ctx.clearRect(0,0,canvas.width,canvas.height)
      ctx.restore()
    }
    function reset() {
      observer.disconnect()
      clearFrame()
      source.style.removeProperty('translate')
      target.style.removeProperty('translate')
    }
    const observer = new ResizeObserver(measure)
    observer.observe(field)
    measure()

    // One clock drives the artwork, motion and health. Skip missed frames on slow devices.
    const duration = strikeDuration(hits)
    const start = performance.now()
    let frame = 0, landed = 0
    function tick(now: number) {
      const elapsed = Math.max(0, (now-start)/duration)
      const count = Math.min(hits, Math.floor(elapsed+1-contact))
      if (count > landed) {
        landed = count
        onContact(landed+offset)
      }
      if (elapsed >= hits) return reset()
      clearFrame()
      const pose = paintStrike(ctx, {name, effect, copy: copy && elapsed<1}, elapsed%1, distance)
      source.style.translate = `${pose.dx*scale*direction}px ${pose.dy*scale}px`
      target.style.translate = `${pose.recoil*scale*direction*13}px ${-pose.recoil*scale*6}px`
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(frame)
      reset()
    }
  }, [name, effect, copy, hits, counter, onContact])

  return <canvas className="attack-fx" data-effect={effect} ref={ref} aria-hidden="true"/>
}
