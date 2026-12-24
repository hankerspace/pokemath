import type { Icon } from "./Pixel"
import { isSave, start, type Save } from './game.ts'

// Entries are numbered as in the supplied first-generation Pokédex, from 001 to 151.
const files = import.meta.glob('./assets/pokemon/*.webp', { eager: true, import: 'default' }) as Record<string, string>
const accents: Record<number, string> = {
  4: 'Salamèche', 29: 'Nidoran♀', 32: 'Nidoran♂', 35: 'Mélofée', 36: 'Mélodelfe',
  49: 'Aéromite', 56: 'Férosinge', 61: 'Têtarte', 69: 'Chétiflor', 81: 'Magnéti',
  82: 'Magnéton', 101: 'Électrode', 112: 'Rhinoféros', 117: 'Hypocéan',
  118: 'Poissirène', 122: 'M. Mime', 123: 'Insécateur', 125: 'Élektek', 130: 'Léviator',
  132: 'Métamorph', 133: 'Évoli', 142: 'Ptéra', 145: 'Électhor',
}

function element(id: number): Icon {
  if ([25,26,81,82,100,101,125,135,145].includes(id)) return 'bolt'
  if ([10,11,12,13,14,15,46,47,48,49,123,127].includes(id)) return 'bug'
  if ([4,5,6,37,38,58,59,77,78,126,136,146].includes(id)) return 'fire'
  if ([1,2,3,43,44,45,69,70,71,102,103,114].includes(id)) return 'leaf'
  if ([7,8,9,54,55,60,61,62,72,73,79,80,86,87,90,91,98,99,116,117,118,119,120,121,129,130,131,134].includes(id)) return 'water'
  if ([63,64,65,92,93,94,96,97,122,150,151].includes(id)) return 'moon'
  return 'heart'
}

export const pokedex = Object.entries(files).sort(([a],[b]) => a.localeCompare(b)).map(([file, photo]) => {
  const [, number, slug] = file.match(/\/(\d{3})_(.+)\.webp$/)!
  const id = Number(number)
  const name = accents[id] ?? slug[0].toUpperCase() + slug.slice(1)
  return { id, number, name, photo, element: element(id) }
})
export type Creature = (typeof pokedex)[number]
export const pokemon = (id: number) => pokedex[id - 1]

const key = 'pokemath.save.1'

export function loadGame() {
  try {
    const data: unknown = JSON.parse(localStorage.getItem(key) ?? 'null')
    if (isSave(data)) return data
  } catch { /* The game can also run without persistent storage. */ }
  return start()
}

export function storeGame(save: Save) {
  try {
    localStorage.setItem(key, JSON.stringify(save))
    return true
  } catch {
    return false
  }
}
