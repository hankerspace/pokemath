import type { Problem } from './game.ts'
import type { Move } from './moves.ts'

function sayFraction(numerator: number, denominator: number) {
  const part = ({ 2: 'demi', 3: 'tiers', 4: 'quart', 5: 'cinquième', 8: 'huitième', 10: 'dixième' } as Record<number, string>)[denominator]
  return numerator === 1 ? 'un ' + part : numerator + ' ' + part + (denominator === 3 ? '' : 's')
}

export function spoken(text: string) {
  return text.replace(/(\d+)\/(\d+)/g, (_,a,b) => sayFraction(+a,+b))
    .replace(/(\d+) PV/g, (_,n) => n + (n === '1' ? ' point de vie' : ' points de vie'))
    .replace(/\bPV\b/g, 'points de vie').replaceAll('K.O.', 'hors combat')
    .replaceAll('Pistolet à O', 'Pistolet à eau')
    .replaceAll('M. Mime', 'Monsieur Mime').replaceAll('♀', ' femelle').replaceAll('♂', ' mâle')
}

export function question(p: Problem, name: string, move: Move) {
  const life = `${name} a ${p.before} PV.`
  const power = `${p.power} PV`
  const left = 'Combien de PV lui reste-t-il ?'
  const prompts = {
    hit: [`${life} ${move} lui retire ${power}.`, left],
    heal: [`${life} Ta potion lui rend ${power}.`, 'Combien de PV a-t-il maintenant ?'],
    fraction: [`La potion rend à ${name} ${p.fraction?.numerator}/${p.fraction?.denominator} de ses ${p.fraction?.total} PV maximum.`, 'Combien de PV récupère-t-il ?'],
    combo: [`Tu lances ${move} ${p.hits} fois. Chaque attaque retire ${power}.`, 'Combien de PV retires-tu en tout ?'],
    mixed: [`${life} Tu lances ${move} ${p.hits} fois. Chaque attaque retire ${power}.`, left],
    finish: [`${life} ${move} retire ${power} par attaque.`, 'Combien de coups pour le mettre K.O. ?'],
  }
  return prompts[p.kind]
}

export function hint(p: Problem) {
  const hints = {
    hit: p.before <= 20 ? 'Compte les cœurs qui ne sont pas barrés.' : 'Retire les PV en commençant par les plus grandes valeurs.',
    heal: p.after <= 20 ? 'Compte tous les cœurs, même les nouveaux en vert.' : 'Ajoute les PV en commençant par les plus grandes valeurs.',
    combo: `Additionne ${p.hits} fois le nombre ${p.power}.`,
    mixed: 'Calcule les dégâts de tous les coups, puis enlève-les aux PV de départ.',
    finish: p.power === 1 ? 'Il faut un coup pour chaque cœur. Compte les cœurs.'
      : `Enlève ${p.power} PV à chaque coup. Compte les flèches jusqu’à zéro.`,
    fraction: 'Divise les PV en parts égales. Additionne ensuite les parts vertes.',
  }
  return hints[p.kind]
}

export function localFrench(voices: SpeechSynthesisVoice[]) {
  const french = voices.filter(v => v.localService && /^fr([-_]|$)/i.test(v.lang))
  return french.find(v => /^fr[-_]fr$/i.test(v.lang)) ?? french[0]
}
