import { isSave, pauseMs, start, type Save } from './game.ts'

const key = 'pokemath.save.1'
const maxBytes = 64 * 1024

function restore(data: unknown): Save {
  if (!isSave(data)) throw new Error('Partie invalide')
  // Only game fields are retained. The source device may have a different clock.
  const { grade, wins, medals, stars, partner, friends, target, turn, independent, helped, tried, retryAt } = data
  return { grade, wins, medals, stars, partner, friends, target, turn, independent, helped, tried,
    progress: data.progress?.map(({ rank, recent, helpLeft }) => ({ rank, recent, helpLeft })),
    retryAt: retryAt === undefined ? undefined : Math.min(retryAt, Date.now() + pauseMs) }
}

export function loadGame(): Save {
  try {
    return restore(JSON.parse(localStorage.getItem(key) ?? 'null'))
  } catch {
    return start()
  }
}

export function storeGame(save: Save) {
  try {
    localStorage.setItem(key, JSON.stringify(save))
    return true
  } catch {
    return false
  }
}

export function serialize(save: Save) {
  return JSON.stringify({ format: 'pokemath', version: 1, game: save }, null, 2)
}

export async function readSave(file: Blob) {
  if (file.size > maxBytes) throw new Error('Fichier trop volumineux')
  const parsed = JSON.parse(await file.text())
  if (parsed?.format !== 'pokemath' || parsed.version !== 1) throw new Error('Format inconnu')
  return restore(parsed.game)
}

export function download(save: Save) {
  const blob = new Blob([serialize(save)], { type: 'application/json' })
  const link = document.createElement('a')
  link.download = `pokemath-${new Date().toISOString().slice(0,19).replaceAll(':','-')}.json`
  link.href = URL.createObjectURL(blob)
  document.body.append(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(link.href), 30000)
}
