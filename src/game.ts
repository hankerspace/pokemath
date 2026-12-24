export type Grade = 0 | 1 | 2 | 3 | 4 | 5
export const levels = [
  { title: 'GS', age: '5–6', cap: 25, detail: 'Compter, ajouter et enlever des cœurs', limits: [5, 7, 10] },
  { title: 'CP', age: '6–7', cap: 40, detail: 'Ajouter, retirer et faire de petits groupes', limits: [10, 20, 30] },
  { title: 'CE1', age: '7–8', cap: 70, detail: 'Calculer les PV et grouper les coups', limits: [20, 40, 60] },
  { title: 'CE2', age: '8–9', cap: 100, detail: 'Tables et problèmes en deux étapes', limits: [50, 75, 100] },
  { title: 'CM1', age: '9–10', cap: 130, detail: 'Fractions simples et divisions avec reste', limits: [80, 100, 120] },
  { title: 'CM2', age: '10–11', cap: 151, detail: 'Fractions et calculs en plusieurs étapes', limits: [120, 160, 200] },
] as const

type Outcome = 'correct' | 'hint' | 'mistake'
interface Progress {
  rank: number
  recent: Outcome[]
  helpLeft: number
}

export interface Save {
  grade: Grade
  wins: number[]
  medals: number[]
  stars: number
  partner: number
  friends: number[]
  target?: number
  turn: number
  independent: number
  helped: boolean
  tried?: number[]
  retryAt?: number
  progress?: Progress[]
}

export function start(): Save {
  return {
    grade: 2, wins: levels.map(() => 0), medals: levels.map(() => 0), stars: 0,
    partner: 25, friends: [25], turn: 0, independent: 0, helped: false,
    progress: levels.map(() => initialProgress(0)),
  }
}

function validProgress(p: Progress) {
  return p && [1, 2, 3].includes(p.rank) && [0, 1, 2].includes(p.helpLeft)
    && Array.isArray(p.recent) && p.recent.length <= 5
    && p.recent.every(result => ['correct', 'hint', 'mistake'].includes(result))
}

export function isSave(data: unknown): data is Save {
  if (!data || typeof data !== 'object') return false
  const p = data as Save
  const valid = (n: unknown) => Number.isSafeInteger(n) && Number(n) >= 0
  const counts = (ns: number[]) => Array.isArray(ns) && ns.length === levels.length && ns.every(valid)
  const isPokemon = (n: number) => valid(n) && n > 0 && n <= 151
  if (!valid(p.grade) || p.grade >= levels.length || !counts(p.wins) || !counts(p.medals)) return false
  if (p.progress !== undefined && (!Array.isArray(p.progress)
    || p.progress.length !== levels.length || !p.progress.every(validProgress))) return false
  if (!valid(p.turn)) return false
  const problem = currentDuel(p).problems[p.turn]
  if (!problem) return false
  if (p.tried !== undefined && (!Array.isArray(p.tried) || p.tried.length > 2
    || new Set(p.tried).size !== p.tried.length || (p.tried.length > 0 && !p.helped)
    || p.tried.some(n => !problem.options.includes(n) || n === problem.answer))) return false
  if (p.retryAt !== undefined && (!valid(p.retryAt) || p.tried?.length !== 2)) return false
  const victories = p.wins.reduce((total, n) => total + n)
  const highest = p.wins.reduce((best, n, index) => n ? index : best, 0)
  return valid(p.stars) && p.stars >= 3 * victories + p.turn && p.stars < Number.MAX_SAFE_INTEGER
    && p.medals.every((n,i) => n <= p.wins[i])
    && valid(p.independent) && p.independent <= p.turn && typeof p.helped === 'boolean'
    && Array.isArray(p.friends) && p.friends.every(isPokemon) && p.friends.includes(25)
    && p.friends.length <= victories + 1 && new Set(p.friends).size === p.friends.length
    && p.friends.every(id => id <= levels[highest].cap)
    && p.friends.includes(p.partner) && p.partner <= availableLimit(p)
    && (p.target === undefined || (isPokemon(p.target) && p.target <= availableLimit(p) && !p.friends.includes(p.target)))
}

export function groupFor(id: number) {
  return levels.findIndex(level => id <= level.cap)
}

// A completed duel unlocks its class and all preceding groups. The active class
// remains a hard cap, even when the child already owns higher-level Pokémon.
export function availableLimit(save: Save) {
  const best = save.wins.reduce((grade, wins, i) => wins > 0 ? i : grade, 0)
  return levels[Math.min(save.grade, best)].cap
}

export function changeGrade(save: Save, grade: Grade): Save {
  if (grade === save.grade) return save
  const next = { ...save, grade, turn: 0, independent: 0, helped: false, target: undefined, tried: undefined, retryAt: undefined }
  if (next.partner > availableLimit(next)) next.partner = 25
  return next
}

export function choosePokemon(save: Save, id: number): Save {
  if (!Number.isInteger(id) || id < 1 || id > availableLimit(save)) return save
  if (save.friends.includes(id)) return { ...save, partner: id }
  if (save.turn !== 0) return save
  return { ...save, target: id }
}

// Start with common unevolved Pokémon, then their evolutions and finally the rare encounters.
const early = [10, 13, 16, 19, 21, 23, 1, 4, 7, 27, 29, 32, 35, 37, 39, 41, 43, 46, 48, 50, 52, 54,
  56, 58, 60, 63, 66, 69, 72, 74, 77, 79, 81, 84, 86, 88, 90, 92, 96, 98, 100, 102, 104, 109, 111,
  116, 118, 120, 129, 133, 138, 140, 147]
const late = [3, 6, 9, 65, 68, 76, 94, 130, 131, 142, 143, 148, 149, 144, 145, 146, 150, 151]
const route = [...early, ...Array.from({ length: 151 }, (_, i) => i + 1)
  .filter(id => !early.includes(id) && !late.includes(id)), ...late]
export function nextOpponent(save: Save) {
  const cap = levels[save.grade].cap
  const limit = availableLimit(save)
  if (save.target && save.target <= limit && !save.friends.includes(save.target)) return save.target
  const unknown = route.find(id => id <= limit && !save.friends.includes(id))
  if (unknown) return unknown
  // If the previous collection is full, the opening duel doubles as the first capture.
  if (limit < cap) return limit + 1
  const others = route.filter(id => id <= cap && id !== save.partner)
  return others[save.wins.reduce((a, b) => a + b) % others.length]
}

export type Kind = 'hit' | 'heal' | 'fraction' | 'combo' | 'mixed' | 'finish'

export interface Problem {
  kind: Kind
  before: number
  power: number
  hits: number
  answer: number
  after: number
  options: number[]
  fraction?: { numerator: number, denominator: number, total: number }
}

// Keep the same question and answer positions when the child reopens a duel.
function dice(seed: number) {
  let state = seed
  return (min: number, max: number) => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return min + Math.floor(state / 4294967296 * (max - min + 1))
  }
}

function choices(answer: number, limit: number, count: number, roll: ReturnType<typeof dice>) {
  const values = new Set([answer])
  if (answer >= 15) values.add(answer - 10)
  for (let distance = 1; values.size < count; distance++) {
    const sign = roll(0, 1) ? 1 : -1
    for (const n of [answer + sign * distance, answer - sign * distance]) {
      if (n >= 0 && n <= limit && values.size < count) values.add(n)
    }
  }
  const options = [...values]
  for (let i = options.length - 1; i > 0; i--) {
    const j = roll(0, i)
    ;[options[i], options[j]] = [options[j], options[i]]
  }
  return options
}

export function rankFor(medals: number) {
  return Math.min(3, 1 + Math.floor(medals / 2))
}

// Older saves derived difficulty from medals. Keep their duel and its answer positions intact.
function initialProgress(medals: number): Progress {
  return { rank: rankFor(medals), recent: [], helpLeft: 0 }
}

export function progressFor(save: Save) {
  return save.progress?.[save.grade] ?? initialProgress(save.medals[save.grade])
}

function adjustDifficulty(save: Save, last: boolean) {
  const progress = save.progress ? [...save.progress] : save.medals.map(initialProgress)
  const previous = progress[save.grade]
  // Count a question once, including when several attempts were needed to solve it.
  const outcome: Outcome = save.tried?.length ? 'mistake' : save.helped ? 'hint' : 'correct'
  const recent = [...previous.recent, outcome].slice(-5)
  const struggling = recent.filter(result => result === 'mistake').length >= 2
  let helpLeft = previous.helpLeft
  if (outcome === 'correct') helpLeft = Math.max(0, helpLeft - 1)
  else if (helpLeft || (outcome === 'mistake' && struggling)) helpLeft = 2

  // Extra guidance can change every turn. Changing the numbers mid-duel would also
  // change the Pokémon's HP and sometimes the number of turns.
  let rank = previous.rank
  if (last) {
    if (struggling) rank = Math.max(1, rank - 1)
    else if (recent.length === 5 && recent.filter(result => result === 'correct').length >= 4) {
      rank = Math.min(3, rank + 1)
    }
  }
  progress[save.grade] = { rank, recent: rank === previous.rank ? recent : [], helpLeft }
  return progress
}

export function duel(grade: Grade, wins: number, medals: number, rank = rankFor(medals)) {
  const roll = dice(1723 + grade * 800 + wins * 10717 + medals * 53)
  const pick = (items: number[]) => items[roll(0, items.length - 1)]
  const maxHealth = levels[grade].limits[rank - 1]
  const problems: Problem[] = []
  function add(kind: Kind, before: number, power: number, hits = 1, fraction?: Problem['fraction']) {
    const healing = kind === 'heal' || kind === 'fraction'
    const after = healing ? before + power : Math.max(0, before - hits * power)
    const answer = kind === 'finish' ? hits : kind === 'combo' || kind === 'fraction' ? hits * power : after
    const options = choices(answer, maxHealth, grade === 0 ? 3 : 4, roll)
    problems.push({ kind, before, power, hits, after, answer, options, fraction })
    return after
  }

  // Construct attacks backwards so small children always get complete groups.
  const combo = grade >= 3 || (grade === 2 && rank >= 2)
  const mixed = grade === 5 || (grade >= 3 && rank === 3)
  const first = grade === 2 && wins === 0 && rank === 1
  const withRemainder = grade === 4 && wins === 0
  const lastPower = withRemainder ? 5 : first ? 2 : grade === 0 ? 1
    : grade === 1 ? pick(rank === 1 ? [1] : rank === 2 ? [2] : [2, 3, 5])
    : grade === 2 ? pick(rank === 1 ? [2, 5] : [2, 3, 4, 5])
    : roll(3, [0, 0, 0, 5 + rank, 7 + rank, 10 + rank * 2][grade])
  const finalBudget = Math.floor(maxHealth * (combo ? 0.46 : 0.8))
  const maxGroups = Math.min(10, Math.floor(finalBudget / lastPower))
  const groups = withRemainder ? 3 : first ? 4 : roll(2, maxGroups)
  const shortfall = withRemainder ? 3 : grade >= 4 ? roll(0, lastPower - 1) : 0
  const finalHp = groups * lastPower - shortfall

  const comboBudget = Math.floor(maxHealth * 0.36)
  const hits = combo ? roll(2, Math.min(grade === 2 ? 3 : 9, Math.floor(comboBudget / 2))) : 0
  const hitPower = combo ? roll(2, Math.min(grade === 2 ? 5 : 10, Math.floor(comboBudget / hits))) : 0
  const afterHit = finalHp + hits * hitPower
  const enemyHealth = first ? 12 : roll(Math.max(afterHit + 1, Math.ceil(maxHealth * 0.65)), maxHealth)
  add('hit', enemyHealth, enemyHealth - afterHit)

  let counter: number
  if ((grade === 4 && rank >= 2) || grade === 5) {
    const denominator = pick([2, 3, 4, 5, 8, 10].filter(n => maxHealth % n === 0 && (grade === 4 || n >= 3)))
    const numerator = grade === 4 ? 1 : roll(2, denominator - 1)
    const recovery = maxHealth / denominator * numerator
    counter = roll(recovery, maxHealth - 1)
    add('fraction', maxHealth - counter, recovery, 1, { numerator, denominator, total: maxHealth })
  } else {
    counter = roll(2, maxHealth - 1)
    add('heal', maxHealth - counter, roll(1, counter))
  }
  if (combo) add(mixed ? 'mixed' : 'combo', afterHit, hitPower, hits)
  add('finish', finalHp, lastPower, Math.ceil(finalHp / lastPower))
  return { rank, maxHealth, enemyHealth, counter, problems }
}

export const currentDuel = (save: Save) => duel(save.grade, save.wins[save.grade], save.medals[save.grade], progressFor(save).rank)

export const pauseMs = 5000

// Keep attempts with the question, even across a reload or an opponent change.
export function attempt(save: Save, n: number, now = Date.now()): Save {
  const p = currentDuel(save).problems[save.turn]
  const tried = save.tried ?? []
  if (!Number.isInteger(n) || n < 0 || n > 999) return save
  if (tried.length === 2) {
    if (save.retryAt && now < save.retryAt) return save
    if (n !== p.answer) return { ...save, retryAt: now + pauseMs }
  } else if (!p.options.includes(n) || tried.includes(n)) return save
  if (n === p.answer) return advance(save)
  return { ...save, helped: true, tried: [...tried, n], retryAt: tried.length === 1 ? now + pauseMs : undefined }
}

export function advance(save: Save): Save {
  const last = save.turn === currentDuel(save).problems.length - 1
  const independent = save.independent + Number(!save.helped)
  const updated = { ...save, stars: save.stars + 1, turn: save.turn + 1, helped: false, independent,
    tried: undefined, retryAt: undefined, progress: adjustDifficulty(save, last) }
  if (last) {
    const opponent = nextOpponent(save)
    updated.target = undefined
    updated.wins = [...save.wins]
    updated.wins[save.grade]++
    if (independent >= save.turn) {
      updated.medals = [...save.medals]
      updated.medals[save.grade]++
    }
    if (!save.friends.includes(opponent)) updated.friends = [...save.friends, opponent]
    updated.turn = updated.independent = 0
  }
  return updated
}

export function steps(problem: Problem) {
  return Array.from({ length: problem.hits + 1 }, (_, i) => Math.max(0, problem.before - i * problem.power))
}

export function equation(p: Problem) {
  if (p.kind === 'finish') return steps(p).join(' → ')
  if (p.kind === 'combo') return `${p.hits} × ${p.power} = ${p.answer}`
  if (p.kind === 'mixed') return `${p.before} − (${p.hits} × ${p.power}) = ${p.answer}`
  if (p.fraction) {
    const { total, denominator, numerator } = p.fraction
    return `${total} ÷ ${denominator}${numerator > 1 ? ' × ' + numerator : ''} = ${p.answer}`
  }
  return `${p.before} ${p.kind === 'heal' ? '+' : '−'} ${p.power} = ${p.answer}`
}
