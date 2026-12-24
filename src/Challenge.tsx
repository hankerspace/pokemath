import { equation, steps, type Problem } from './game.ts'
import { Pixel } from './Pixel'
import { useState } from 'react'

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

export function Hint({ problem: p }: { problem: Problem }) {
  const small = p.kind === 'hit' ? p.before <= 20 : p.after <= 20
  const hints = {
    hit: small ? 'Compte les cœurs qui ne sont pas barrés.' : 'Retire les PV en commençant par les plus grandes valeurs.',
    heal: small ? 'Compte tous les cœurs, même les nouveaux en vert.' : 'Ajoute les PV en commençant par les plus grandes valeurs.',
    combo: `Additionne ${p.hits} fois le nombre ${p.power}.`,
    mixed: 'Calcule les dégâts de tous les coups, puis enlève-les aux PV de départ.',
    finish: p.power === 1 ? 'Il faut un coup pour chaque cœur. Compte les cœurs.'
      : `Enlève ${p.power} PV à chaque coup. Compte les flèches jusqu’à zéro.`,
    fraction: 'Divise les PV en parts égales. Additionne ensuite les parts vertes.',
  }
  return <div className="hint">
    <p>{hints[p.kind]}</p>
    <Illustration problem={p} />
    {small && (p.kind === 'heal' || p.kind === 'hit') &&
      <p className="formula">{p.before} {p.kind === 'heal' ? '+' : '−'} {p.power} = ?</p>}
  </div>
}

function Prompt({ problem: p, name, easy }: { problem: Problem, name: string, easy: boolean }) {
  const health = <strong className="life">{p.before} PV</strong>
  const power = <strong className={p.kind === 'heal' ? 'life' : 'loss'}>{p.power} PV</strong>
  const prompts = {
    hit: [<>{name} a {health}. {easy ? 'Tu lui enlèves' : 'L’attaque Charge lui retire'} {power}.</>, 'Combien de PV lui reste-t-il ?'],
    heal: [<>{name} a {health}. Ta potion lui rend {power}.</>, 'Combien de PV a-t-il maintenant ?'],
    fraction: [<>La potion rend à {name} <strong>{p.fraction?.numerator}/{p.fraction?.denominator}</strong> de ses <strong className="life">{p.fraction?.total} PV</strong> maximum.</>, 'Combien de PV récupère-t-il ?'],
    combo: [<>Tu frappes <strong>{p.hits} fois</strong>. Chaque coup retire {power}.</>, 'Combien de PV retires-tu en tout ?'],
    mixed: [<>{name} a {health}. Tu frappes <strong>{p.hits} fois</strong> et retires {power} par coup.</>, 'Combien de PV lui reste-t-il ?'],
    finish: [<>{name} a {health}. {easy ? 'Chaque coup retire' : 'Vive-Attaque retire'} {power}.</>, 'Combien de coups pour le mettre K.O. ?'],
  }
  const [story, question] = prompts[p.kind]
  return <div className="prompt" aria-live="polite">
    <p>{story}</p>
    <h1>{question}</h1>
  </div>
}

interface ChallengeProps {
  problem: Problem
  name: string
  easy: boolean
  onCorrect: () => void
  onHelp: (hint: boolean) => void
}
export function Challenge({ problem, name, easy, onCorrect, onHelp }: ChallengeProps) {
  const [tried, setTried] = useState<number[]>([])
  return <>
    <Prompt problem={problem} name={name} easy={easy}/>
    {easy && <Illustration problem={problem}/>}
    <div className="choices" role="group" aria-label="Choisis ta réponse">
      {problem.options.map(n => (
        <button key={n} className="answer chunky" disabled={tried.includes(n)}
          onClick={() => {
            if (n === problem.answer) return onCorrect()
            setTried([...tried, n])
            onHelp(false)
          }}>
          <span>{n}</span>
          {tried.includes(n) && <Pixel name="close" size={19}/>}
        </button>
      ))}
    </div>
    <div className="support">
      <span role="status" key={tried.length}>{tried.length > 0 && 'Essaie encore !'}</span>
      <button className="hint-button" onClick={() => onHelp(true)}><Pixel name="bulb" size={23}/>Un indice</button>
    </div>
  </>
}

interface ResultProps {
  problem: Problem
  opponent: string
  counter: number
  discovered: boolean
  medal: boolean
  promoted: boolean
  unlocked?: number
  complete: boolean
  onNext: () => void
}

export function Result({ problem, opponent, counter, discovered, medal, promoted, unlocked, complete, onNext }: ResultProps) {
  const victory = problem.kind === 'finish'
  const messages = {
    hit: `${opponent} riposte et te retire ${counter} PV.`,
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
    {victory && (complete || unlocked || medal) && <p className="award">
      {complete ? 'Pokédex complet ! Les 151 Pokémon sont à toi.' : unlocked ? `Pokédex débloqué jusqu’au n° ${unlocked} !` :
        promoted ? 'Médaille gagnée et niveau supérieur débloqué !' : 'Tu gagnes une médaille !'}
    </p>}
    <button className="next chunky" onClick={onNext}>{victory ? 'Nouveau combat' : 'Tour suivant'} <Pixel name="arrow" size={20}/></button>
  </div>
}
