import { useEffect, useLayoutEffect, useState, type CSSProperties } from 'react'
import { AttackLayer } from './AttackLayer'
import { playAttack } from './attackAudio'
import type { Attack } from './moves.ts'
import { Pixel } from './Pixel'
import type { Creature } from './team'
import type { Problem } from './game'

export function Sprite({ creature, facing = 'left' }: { creature: Creature, facing?: 'left' | 'right' }) {
  return <div aria-hidden="true" className={facing === 'right' ? 'sprite flipped' : 'sprite'}>
    <img src={creature.photo} alt="" draggable="false" />
  </div>
}

interface FighterProps {
  ally?: boolean
  creature: Creature
  copyOf?: Creature
  hp: number
  max: number
  rank: number
  move: 'attack' | 'hit' | 'heal' | 'idle'
  change: number
  defeated?: boolean
  discovered?: boolean
}
function Fighter({ ally, creature, copyOf, hp, max, rank, move, change, defeated, discovered }: FighterProps) {
  return <div className={`fighter ${ally ? 'ally' : 'opponent'} move-${move}${defeated ? ' defeated' : ''}`}>
    <div className="badge">
      <div className="fighter-top">
        <Pixel name={creature.element} size={27}/>
        <h2 className={creature.name.length > 9 ? 'long-name' : ''}>{creature.name}</h2>
        <span className="rank">Niv. {rank}</span>
      </div>
      <div className="health" aria-label={`${hp} points de vie sur ${max}`}>
        <span>PV</span>
        <div className="gauge">
          <div className={hp / max <= 0.3 ? 'low' : hp / max < 0.55 ? 'mid' : ''}
            style={{transform: `scaleX(${hp / max})`}} />
        </div>
        <span>{hp}/{max}</span>
      </div>
    </div>
    <div className="actor">
      <div className="shadow" />
      <div className="moving">
        <Sprite creature={copyOf ?? creature} facing={ally ? 'right' : 'left'}/>
      </div>
      {move === 'heal' && <div className="healing" aria-hidden="true">
        <Pixel name="heart" size={29}/><Pixel name="heart" size={38}/><Pixel name="heart" size={25}/>
      </div>}
      {defeated && <div className="captured" aria-hidden="true">
        <Pixel name="star" size={74}/>
        <span>{discovered ? 'Capturé !' : 'Bravo !'}</span>
      </div>}
      {change !== 0 && <span key={-hp - 1} className={`damage ${change > 0 ? 'positive' : ''}`} aria-hidden="true">
        {change > 0 ? '+' : '−'}{Math.abs(change)}
      </span>}
    </div>
  </div>
}

export type Phase = 'question' | 'success' | 'counter'

function Celebration() {
  return <div className="celebration" aria-hidden="true">
    {Array.from({length: 32}, (_,i) => <i key={i} style={{
      '--x': ((i * 43) % 99) + '%', '--delay': (0.62 + (i * 0.13) % 0.8) + 's',
      '--sway': ((i * 37) % 165 - 80) + 'px', '--duration': (1.3 + i % 5 * .18) + 's',
    } as CSSProperties}>{i % 4 === 0 && <Pixel name="star" size={24}/>}</i>)}
  </div>
}
interface ArenaProps {
  partner: Creature
  opponent: Creature
  discovered: boolean
  maxHealth: number
  enemyHealth: number
  rank: number
  problems: Problem[]
  turn: number
  phase: Phase
  attack: Attack
  reply: Attack
}

const motion = window.matchMedia('(prefers-reduced-motion: reduce)')

export function Arena({ partner, opponent, discovered, maxHealth, enemyHealth, rank, problems, turn, phase, attack, reply }: ArenaProps) {
  const p = problems[turn]
  const healing = p.kind === 'heal' || p.kind === 'fraction'
  const counter = phase === 'counter'
  const attacking = phase === 'success'
  const active = phase !== 'question' && !healing
  const move = counter ? reply : attack
  const [reduced, setReduced] = useState(motion.matches)
  // Arena remounts on each new question. A counter is the second contact of turn one.
  const [landed, setLanded] = useState(0)
  useLayoutEffect(() => {
    if (active) return playAttack(move.name, move.copy, p.hits, reduced)
  }, [active, counter, move.name, move.copy, p.hits, reduced])
  useEffect(() => {
    const update = () => setReduced(motion.matches)
    motion.addEventListener('change', update)
    return () => motion.removeEventListener('change', update)
  }, [])

  const strikes = !active ? 0 : counter || reduced ? p.hits : landed
  const allyHp = counter && (reduced || landed >= 2) ? problems[1].before : turn === 0 ? maxHealth :
    turn === 1 && !attacking ? p.before : problems[1].after
  const enemyHp = healing ? problems[0].after : Math.max(0, p.before - strikes*p.power)
  const previous = reduced ? p.before : p.before - (strikes-1)*p.power
  const damage = strikes ? enemyHp - previous : 0

  return <div className={p.hits > 1 ? 'arena multiple' : 'arena'} aria-label="Le terrain de combat">
    <div className="floating-leaves" aria-hidden="true">{Array.from({ length: 6 }, (_, index) => <i key={index} />)}</div>
    <div className={`battle${enemyHp === 0 ? ' won' : ''}${turn === 0 && phase === 'question' ? ' entering' : ''}`}>
      <Fighter ally creature={partner} hp={allyHp} max={maxHealth} rank={rank}
        copyOf={active && !counter && move.copy ? opponent : undefined}
        move={counter ? 'hit' : attacking ? healing ? 'heal' : 'attack' : 'idle'}
        change={counter ? allyHp - maxHealth : attacking && healing ? p.power : 0} />
      {active ? <div key={phase} className="move-call" role="status">
        {move.copy && <small>Morphing</small>}
        {move.name} !
      </div> : <div className="vs" aria-hidden="true"><Pixel name="sparkle" size={23}/><b>VS</b><Pixel name="sparkle" size={15}/></div>}
      <Fighter creature={opponent} hp={enemyHp} max={enemyHealth} rank={rank} defeated={enemyHp === 0} discovered={discovered}
        copyOf={counter && move.copy ? partner : undefined}
        move={counter ? 'attack' : attacking && !healing ? 'hit' : 'idle'}
        change={attacking && !healing ? damage : 0} />
      {active && !reduced && <AttackLayer attack={move} counter={counter} hits={p.hits} onContact={setLanded}/>}
    </div>
    {enemyHp === 0 && <Celebration/>}
  </div>
}
