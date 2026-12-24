import { equation, progressFor, steps, type Problem, type Save } from './game.ts'
import { Pixel } from './Pixel'
import { useEffect, useState } from 'react'
import { hint, question } from './narration.ts'
import { Reader } from './Reader'
import type { Move } from './moves.ts'

function Hearts({ count, removed = 0, added = 0 }: { count: number, removed?: number, added?: number }) {
  return <div className="hearts" aria-hidden="true">
    {Array.from({ length: count + added }, (_, i) =>
      <span key={i} className={i >= count ? 'added' : i >= count - removed ? 'removed' : ''}>
        <Pixel name="heart" size={25} />
      </span>)}
  </div>
}

function Illustration({ problem: p }: { problem: Problem }) {
  switch (p.kind) {
    case 'hit':
    case 'heal': {
      if (p.kind === 'hit' && p.before <= 20) return <Hearts count={p.before} removed={p.power} />
      if (p.kind === 'heal' && p.after <= 20) return <Hearts count={p.before} added={p.power} />
      const parts = [100, 10, 1].map(place => Math.floor(p.power / place) % 10 * place).filter(Boolean)
      return <b>{[p.before, ...parts].join(p.kind === 'hit' ? ' − ' : ' + ')} = ?</b>
    }
    case 'fraction':
      return p.fraction && <>
        <div className="parts" aria-hidden="true">
          {Array.from({ length: p.fraction.denominator }, (_, i) => <span key={i} className={i < p.fraction!.numerator ? 'taken' : ''}/>)}
        </div>
        <b>{p.fraction.total} ÷ {p.fraction.denominator} {p.fraction.numerator > 1 && <>× {p.fraction.numerator}</>} = ?</b>
      </>
    case 'mixed':
      return <b>{p.before} − ({p.hits} × {p.power}) = ?</b>
    case 'combo':
      return <b>{Array(p.hits).fill(p.power).join(' + ')} = ?</b>
    case 'finish':
      return p.power === 1 ? <Hearts count={p.before} /> :
        <div className="step-list">{steps(p).map((n, i) => <span key={i}>{i > 0 && ' → '}{n}</span>)}</div>
  }
}

export function Hint({ problem: p, auto }: { problem: Problem, auto: boolean }) {
  const small = p.kind === 'hit' ? p.before <= 20 : p.after <= 20
  return <div className="hint">
    <p>{hint(p)}</p>
    <Illustration problem={p} />
    {small && (p.kind === 'heal' || p.kind === 'hit') &&
      <p className="formula">{p.before} {p.kind === 'heal' ? '+' : '−'} {p.power} = ?</p>}
    <Reader text={hint(p)} auto={auto} label="Écouter l’indice"/>
  </div>
}

function Prompt({ story, ask, kind }: { story: string, ask: string, kind: Problem['kind'] }) {
  return <div className="prompt" aria-live="polite">
    <p>{story.split(/(\d+ PV|\d+ fois|\d+\/\d+)/).map((part,i) => {
      if (!(i % 2)) return part
      const gain = kind === 'heal' || kind === 'fraction' || (i === 1 && kind !== 'combo')
      const color = part.endsWith(' PV') ? gain ? 'life' : 'loss' : ''
      return <strong key={i} className={color}>{part}</strong>
    })}</p>
    <h1>{ask}</h1>
  </div>
}

function Guided({ problem, retryAt, onAnswer }: {
  problem: Problem, retryAt: number, onAnswer: (n: number) => void
}) {
  const [value, setValue] = useState('')
  const [lastGuess, setLastGuess] = useState<number>()
  const [now, setNow] = useState(Date.now)
  const remaining = Math.max(0, Math.ceil((retryAt - now) / 1000))
  useEffect(() => {
    const time = Date.now()
    setNow(time)
    if (time >= retryAt) return
    const id = window.setInterval(() => {
      const current = Date.now()
      setNow(current)
      if (current >= retryAt) clearInterval(id)
    }, 200)
    return () => clearInterval(id)
  }, [retryAt])
  const number = Number(value)
  return <div className="guided">
    <div className="guide-picture"><Illustration problem={problem}/></div>
    <p role="status">{remaining > 0
      ? lastGuess === undefined ? 'Prends le temps de réfléchir…' : `Ce n’est pas ${lastGuess}. Regarde l’indice.`
      : 'Écris le nombre ou utilise les boutons − et +.'}</p>
    <form className="number-entry" onSubmit={event => {
      event.preventDefault()
      if (value && !remaining) {
        onAnswer(number)
        setLastGuess(number)
        setValue('')
        setNow(Date.now())
      }
    }}>
      <button type="button" aria-label="Enlever un" disabled={number === 0} onClick={() => setValue(String(number - 1))}>−</button>
      <input type="text" inputMode="numeric" pattern="[0-9]*" maxLength={3} autoComplete="off"
        aria-label="Ta réponse" value={value} placeholder="?"
        onChange={event => setValue(event.target.value.replace(/\D/g, ''))}/>
      <button type="button" aria-label="Ajouter un" disabled={number >= 999} onClick={() => setValue(String(number + 1))}>+</button>
      <button type="submit" className="verify" disabled={!value || remaining > 0}>
        <Pixel name={remaining ? 'lock' : 'check'} size={19}/>{remaining ? remaining + ' s' : 'Valider'}
      </button>
    </form>
  </div>
}

interface ChallengeProps {
  problem: Problem
  name: string
  move: Move
  save: Save
  auto: boolean
  visible: boolean
  onAnswer: (answer: number) => void
  onHint: () => void
}
export function Challenge({ problem, name, move, save, auto, visible, onAnswer, onHint }: ChallengeProps) {
  const tried = save.tried ?? []
  const guided = tried.length >= 2
  const extraHelp = progressFor(save).helpLeft > 0
  const easy = save.grade === 0
  const [story, ask] = question(problem, name, move)
  const text = [story, ask, guided || extraHelp ? hint(problem) : '',
    guided ? 'Utilise les boutons moins et plus, puis valide.' : ''].filter(Boolean).join(' ')
  return <>
    <Prompt story={story} ask={ask} kind={problem.kind}/>
    {guided ? <Guided problem={problem} retryAt={save.retryAt ?? 0} onAnswer={onAnswer}/> :
      <>
        {extraHelp ? <div className="auto-help">
          <div className="guide-picture"><Illustration problem={problem}/></div>
          <p>{hint(problem)}</p>
        </div> : easy && <Illustration problem={problem}/>}
        <div className="choices" role="group" aria-label="Choisis ta réponse">
          {problem.options.map(n => (
            <button key={n} className="answer chunky" disabled={tried.includes(n)} onClick={() => onAnswer(n)}>
              <span>{n}</span>
              {tried.includes(n) && <Pixel name="close" size={19}/>}
            </button>
          ))}
        </div>
      </>}
    <div className="support">
      {tried.length === 1 && <span className="retry" role="status">Essaie encore !</span>}
      <Reader text={text} auto={auto} active={visible} label="Écouter la question"/>
      <button className="hint-button" onClick={onHint}><Pixel name="bulb" size={23}/>Un indice</button>
    </div>
  </>
}

interface ResultProps {
  problem: Problem
  opponent: string
  action: string
  discovered: boolean
  medal: boolean
  rankChange: number
  unlocked?: number
  complete: boolean
  onNext: () => void
  onReplay: () => void
}

export function Result({ problem, opponent, action, discovered, medal, rankChange, unlocked, complete, onNext, onReplay }: ResultProps) {
  const victory = problem.kind === 'finish'
  const messages = {
    hit: action,
    heal: 'Ta potion a rendu des forces à ton Pokémon !',
    fraction: `Ton Pokémon récupère ${problem.answer} PV. Il en a maintenant ${problem.after}.`,
    combo: `${opponent} perd ${problem.answer} PV. Il lui reste ${problem.after} PV.`,
    mixed: `Il reste ${problem.answer} PV à ${opponent}.`,
    finish: `${problem.answer} coups pour gagner ! ${discovered ? opponent + ' rejoint ton Pokédex.' : 'Défi réussi !'}`,
  }
  return <div className="result" aria-live="polite">
    <h1>{victory ? 'Victoire !' : 'Bravo !'} <span>+1 <Pixel name="star" size={24}/></span></h1>
    <div className="solution">{equation(problem)}</div>
    <p>{messages[problem.kind]}</p>
    {victory && (complete || unlocked || medal || rankChange !== 0) && <p className="award">
      {complete ? 'Pokédex complet ! Les 151 Pokémon sont à toi.' : unlocked ? `Pokédex débloqué jusqu’au n° ${unlocked} !` :
        medal ? 'Tu gagnes une médaille !' : ''}
      {rankChange > 0 && ' Tu passes au niveau supérieur !'}
      {rankChange < 0 && ' On continue avec des nombres plus petits.'}
    </p>}
    <div className="result-actions">
      {problem.kind !== 'heal' && problem.kind !== 'fraction' &&
        <button className="replay control" onClick={onReplay} title="Revoir les attaques" aria-label="Revoir les attaques">
          <Pixel name="replay" size={26}/>
        </button>}
      <button className="next chunky" onClick={onNext}>{victory ? 'Nouveau combat' : 'Tour suivant'} <Pixel name="arrow" size={20}/></button>
    </div>
  </div>
}
