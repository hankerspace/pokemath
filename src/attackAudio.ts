import { useState } from 'react'
import bank from './assets/attacks.mp3?inline'
import { contact, strikeDuration } from './effects.ts'
import type { Move } from './moves.ts'
import { cue, slot } from './soundCues.ts'

const key = 'pokemath.effets'
let context: AudioContext | undefined
let decoded: Promise<AudioBuffer> | undefined
let ready: Promise<AudioBuffer | null> | undefined
let cancelCurrent: (() => void) | undefined

// Browsers require a user gesture to open or resume audio, including on iOS.
function prepare() {
  try {
    const ctx = context ??= new AudioContext()
    const playing = ctx.resume()
    decoded ??= fetch(bank).then(r => r.arrayBuffer()).then(bytes => ctx.decodeAudioData(bytes))
      .catch(error => {
        decoded = undefined
        throw error
      })
    ready = Promise.all([playing, decoded]).then(([,buffer]) => buffer).catch(() => null)
  } catch {
    // Sound is optional on devices without Web Audio.
    ready = undefined
  }
}

export function useAttackSounds() {
  const [enabled, setEnabled] = useState(() => {
    try { return localStorage.getItem(key) !== 'non' } catch { return true }
  })
  return {
    enabled,
    prepare: () => { if (enabled) prepare() },
    toggle: () => {
      if (enabled) {
        ready = undefined
        cancelCurrent?.()
      }
      setEnabled(!enabled)
      try { localStorage.setItem(key, enabled ? 'non' : 'oui') } catch { /* Session only */ }
    },
  }
}

// Called once per attack or counter. Use the same timeline as the canvas,
// including when decoding finishes after the first frame.
export function playAttack(name: Move, copy: boolean, hits: number, reduced: boolean) {
  const ctx = context
  if (!ctx || !ready || document.hidden) return
  const started = performance.now()
  const sources: AudioBufferSourceNode[] = []
  const volume = ctx.createGain()
  volume.gain.value = 0.56
  volume.connect(ctx.destination)
  let cancelled = false
  function stop() {
    cancelled = true
    for (const source of sources) {
      source.stop()
      source.disconnect()
    }
    sources.length = 0
    volume.disconnect()
    document.removeEventListener('visibilitychange', stop)
    if (cancelCurrent === stop) cancelCurrent = undefined
  }
  cancelCurrent = stop
  document.addEventListener('visibilitychange', stop)
  ready.then(buffer => {
    if (cancelled || !buffer || ctx.state !== 'running') return
    const base = ctx.currentTime - (performance.now() - started)/1000
    const period = strikeDuration(hits)/1000
    const rate = hits > 1 ? 1.4 : 1
    const schedule = (index: number, when: number, speed: number) => {
      const late = Math.max(0, ctx.currentTime - when)
      const skipped = late*speed
      if (skipped > slot/2) return
      const source = ctx.createBufferSource()
      source.buffer = buffer
      source.playbackRate.value = speed
      source.connect(volume)
      source.start(when+late, index*slot+skipped, slot-skipped)
      sources.push(source)
    }
    if (copy) schedule(cue.Morphing, base, 2.5)
    for (let i=0; i<(reduced ? 1 : hits); i++) {
      const impact = base + (i+contact)*period
      schedule(cue[name], reduced ? base : impact - slot/(2*rate), rate)
    }
  }).catch(stop)
  return stop
}
