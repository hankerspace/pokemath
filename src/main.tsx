import { useState, useRef, useEffect, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { Arena, Sprite, type Phase } from './Arena'
import { Pixel, type Icon } from './Pixel'
import { Challenge, Hint, Result } from './Challenge'
import { attempt, availableLimit, changeGrade, choosePokemon, currentDuel, groupFor, levels, nextOpponent, progressFor, type Grade, type Save } from './game.ts'
import { pokedex, pokemon } from './team.ts'
import { attackFor, signature } from './moves.ts'
import { loadGame, storeGame } from './save.ts'
import { Backup } from './Backup'
import { useReadingPreference } from './Reader'
import { useAttackSounds } from './attackAudio'
import './style.css'

type Panel = 'hint' | 'team' | 'settings' | 'backup' | null

function Modal({ title, icon, close, children }: { title: string, icon: Icon, close: () => void, children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = ref.current!
    el.showModal()
    return () => el.close()
  }, [])
  return <dialog ref={ref} aria-label={title} className={icon === 'dex' ? 'dex' : ''} onCancel={close} onClick={e => {
    if (e.target === e.currentTarget) close()
  }}>
    <div className="dialog-content">
      <div className="dialog-title">
        <Pixel name={icon} size={29} />
        <h2>{title}</h2>
        <button aria-label="Fermer" onClick={close}><Pixel name="close"/></button>
      </div>
      {children}
    </div>
  </dialog>
}

function Logo() {
  return <div className="logo" aria-label="Pokémath">
    <span aria-hidden="true">Poké<em>math</em></span>
    <Pixel name="sparkle" size={26} />
    <Pixel name="sparkle" size={13} />
  </div>
}

interface SettingsProps {
  save: Save
  changeGrade: (grade: Grade) => void
  stored: boolean
  reading: ReturnType<typeof useReadingPreference>
  sounds: ReturnType<typeof useAttackSounds>
  backup: () => void
}

function Settings({ save, changeGrade, stored, reading, sounds, backup }: SettingsProps) {
  const medals = save.medals[save.grade]
  const { rank, helpLeft } = progressFor(save)
  return <>
    <div className="settings-tools">
      <button role="switch" aria-checked={reading.auto} onClick={reading.toggle}>
        <Pixel name="speaker" size={22}/> Lecture auto
        <span className="switch"/>
      </button>
      <button role="switch" aria-checked={sounds.enabled} onClick={sounds.toggle}>
        <Pixel name="bolt" size={22}/> Effets sonores
        <span className="switch"/>
      </button>
      <button onClick={backup}><Pixel name="disk" size={22}/> Sauvegarde</button>
    </div>
    {reading.auto && <p className="note">Les questions et les indices sont lus avec la voix française de cet appareil.</p>}
    <h3>Choisis ta classe</h3>
    <div className="levels">
      {levels.map(({ title, age, detail, cap }, index) =>
        <button key={title} aria-pressed={save.grade === index} onClick={() => changeGrade(index as Grade)}>
          <div><b>{title === 'GS' ? 'Grande section' : title} · {age} ans</b><span>{detail}</span></div>
          <small>Jusqu’au<br/>n° {cap}</small>
        </button>
      )}
    </div>
    <p className="note">Gagne un duel pour ouvrir les groupes de ta classe. Changer de classe relance le combat. Tes captures restent enregistrées.</p>
    <details>
      <summary>Ma progression · Niveau {rank} sur 3</summary>
      <p>En {levels[save.grade].title}, tu as gagné {save.wins[save.grade]} combat{save.wins[save.grade] > 1 ? 's' : ''} et {medals} médaille{medals > 1 ? 's' : ''}.</p>
      <p>Après chaque combat, le jeu regarde tes 5 dernières questions. Avec 4 bonnes réponses du premier coup sans demander d’indice, tu montes d’un niveau, jusqu’au niveau 3.</p>
      <p>Des erreurs sur 2 questions différentes ? Les calculs deviennent plus simples, jusqu’au niveau 1. Tu gardes toutes tes récompenses.</p>
      {helpLeft > 0 && <p>Tu as un coup de pouce. Il disparaît après 2 réussites de suite du premier coup sans demander d’indice.</p>}
      <p>Pour gagner une médaille, réussis du premier coup sans demander d’indice au moins 2 tours sur 3 ou 3 tours sur 4.</p>
    </details>
    <details>
      <summary>Comment jouer ?</summary>
      <p>Les PV sont des points de vie. Choisis la bonne réponse pour attaquer ou soigner ton Pokémon. Si tu te trompes, tu peux réessayer ou demander un indice.</p>
      <p>Après deux erreurs, les choix disparaissent. Aide-toi du dessin ou du calcul, puis entre ta réponse. Tu peux valider après cinq secondes.</p>
      <p>Chaque bonne réponse vaut une étoile. Amène ton adversaire à 0 PV pour le capturer. Ouvre le Pokédex pour choisir ton compagnon parmi tes Pokémon.</p>
    </details>
    {!stored && <p role="alert">La sauvegarde est indisponible sur ce navigateur.</p>}
  </>
}

function normalize(name: string) {
  return name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replaceAll('œ', 'oe')
    .replaceAll('♀', 'f').replaceAll('♂', 'm').replace(/[ .#-]/g, '')
}

function Pokedex({save, onChoose}: {save: Save, onChoose: (id: number) => void}) {
  const [query, search] = useState('')
  const [ownedOnly, filter] = useState(false)
  const [group, setGroup] = useState(-1)
  const list = useRef<HTMLDivElement>(null)
  const term = normalize(query)
  const next = nextOpponent(save)
  const captured = new Set(save.friends)
  const limit = availableLimit(save)
  const level = levels[save.grade]
  const results = pokedex.filter(p => (group < 0 || groupFor(p.id) === group) && (!ownedOnly || captured.has(p.id)) &&
    (normalize(p.name).includes(term) || p.number.includes(term)))
  useEffect(() => { list.current?.scrollTo(0,0) }, [query, ownedOnly, group])

  return <>
    <p className="dex-count">{captured.size} / {pokedex.length} capturé{captured.size > 1 ? 's' : ''}</p>
    <div className="filters">
      <input type="search" value={query} onChange={e => search(e.target.value)}
        placeholder="Nom ou numéro…" aria-label="Chercher par nom ou numéro" />
      <select aria-label="Groupe de Pokémon" value={group} onChange={e => setGroup(Number(e.target.value))}>
        <option value={-1}>Tous les groupes</option>
        {levels.map((l,i) => <option key={l.title} value={i}>
          {l.title} · {i === 0 ? 1 : levels[i-1].cap + 1} à {l.cap}
        </option>)}
      </select>
      <button aria-pressed={ownedOnly} onClick={() => filter(!ownedOnly)}>
        {ownedOnly && <Pixel name="check" size={15}/>}Capturés
      </button>
    </div>
    <p className="dex-tip">{limit < level.cap ? `Gagne un duel en ${level.title} pour accéder aux Pokémon jusqu’au n° ${level.cap}.`
      : save.turn === 0 ? 'Défie un Pokémon ou choisis un compagnon parmi tes captures.'
      : 'Choisis ton compagnon. Tu pourras défier un autre Pokémon au prochain combat.'}</p>
    <div className="friends" ref={list}>
      {results.map(p => {
        const owned = captured.has(p.id)
        const active = save.partner === p.id
        const locked = p.id > limit
        const status = locked ? `Dès le ${levels[groupFor(p.id)].title}` : active ? 'Compagnon' : owned ? 'Capturé'
          : p.id === next ? 'Adversaire' : save.turn === 0 ? 'Défier' : 'À capturer'
        return <button key={p.id} disabled={locked || (!owned && save.turn !== 0)} aria-pressed={active} onClick={() => onChoose(p.id)}
          className={locked ? 'locked' : p.id === next && !owned ? 'target' : ''}>
          <span className="dex-num">N° {p.number}</span>
          <Sprite creature={p}/>
          <b>{p.name}</b>
          <span className="signature">{signature(p.id)}</span>
          <span className="dex-status">{status}</span>
          {(locked || owned) && <Pixel name={locked ? 'lock' : active ? 'star' : 'check'} size={19}/>}
        </button>
      })}
      {!results.length && <p>Aucun Pokémon trouvé. Essaie un autre nom ou numéro.</p>}
    </div>
  </>
}

function App() {
  const [save, setSave] = useState(loadGame)
  const [phase, setPhase] = useState<Phase>('question')
  const [panel, setPanel] = useState<Panel>(null)
  const [stored, setStored] = useState(true)
  const reading = useReadingPreference()
  const sounds = useAttackSounds()
  const [solved, setSolved] = useState<Save | null>(null)
  const [revision, setRevision] = useState(0)
  const [replay, setReplay] = useState(0)
  const enemyId = nextOpponent(save)
  const battle = currentDuel(save)
  const problem = battle.problems[save.turn]
  const partner = pokemon(save.partner)
  const opponent = pokemon(enemyId)
  const attack = attackFor(partner.id, opponent.id, problem.kind)
  const reply = attackFor(opponent.id, partner.id, 'hit')
  // Hold the just-played turn on screen while saving the new state immediately.
  const current = solved ?? save
  const key = [revision, save.grade, save.wins[save.grade], save.turn, enemyId].join('-')
  const close = () => setPanel(null)

  useEffect(() => {
    if (phase !== 'success' || problem.kind !== 'hit') return
    const id = window.setTimeout(() => setPhase('counter'), 1000)
    return () => clearTimeout(id)
  }, [phase, problem.kind, replay])

  function resume(next: Save) {
    setStored(storeGame(next))
    setSave(next)
    setSolved(null)
    setPhase('question')
    close()
  }

  return <main className={`game ${save.grade === 0 ? 'easy' : ''}`}>
    <header>
      <Logo />
      <nav aria-label="Menu du jeu">
        <div className="score control" aria-label={`${current.stars} étoiles`}>
          <Pixel name="star" size={30}/><span key={current.stars}>{current.stars}</span>
        </div>
        <button className="collection control" onClick={() => setPanel('team')} aria-label="Pokédex">
          <Pixel name="dex" size={27}/><span>Pokédex</span>
        </button>
        <button className="settings control" onClick={() => setPanel('settings')} aria-label={`Réglages · ${levels[save.grade].title}`}>
          <Pixel name="gear" size={27}/><span>{levels[save.grade].title}</span>
        </button>
      </nav>
    </header>
    <Arena key={key + '-' + replay} {...battle} partner={partner} opponent={opponent} discovered={!save.friends.includes(enemyId)}
      turn={save.turn} phase={phase} attack={attack} reply={reply}/>
    <section className="console" aria-label="Défi de maths">
      <div className="turn"><Pixel name="swords" size={26}/> Tour {save.turn + 1}</div>
      <div className="play" key={key}>
        {phase === 'question' ?
          <Challenge problem={problem} name={save.turn === 1 ? partner.name : opponent.name} move={attack.name}
            save={save} auto={reading.auto} visible={panel === null} onHint={() => {
              if (!save.helped) resume({ ...save, helped: true })
              setPanel('hint')
            }} onAnswer={answer => {
              const next = attempt(save, answer)
              if (next === save) return
              if (next.stars === save.stars) return resume(next)
              if (problem.kind !== 'heal' && problem.kind !== 'fraction') sounds.prepare()
              setStored(storeGame(next))
              setSolved(next)
              setPhase('success')
            }}/>
          : <Result problem={problem} opponent={opponent.name}
              onReplay={() => {
                sounds.prepare()
                setReplay(n => n + 1)
                setPhase('success')
              }}
              action={phase === 'counter'
                ? `${opponent.name} riposte avec ${reply.name} et te retire ${battle.counter} PV.`
                : `${partner.name} utilise ${attack.name} et retire ${problem.power} PV à ${opponent.name}.`}
              discovered={!save.friends.includes(enemyId)} medal={current.medals[save.grade] > save.medals[save.grade]}
              unlocked={availableLimit(current) > availableLimit(save) ? availableLimit(current) : undefined}
              complete={current.friends.length === pokedex.length}
              rankChange={progressFor(current).rank - battle.rank} onNext={() => resume(current)}/>}
      </div>
    </section>
    {panel === 'hint' && <Modal title="Un indice" icon="bulb" close={close}>
      <Hint problem={problem} auto={reading.auto}/><button className="next chunky" onClick={close}>À moi de jouer !</button>
    </Modal>}
    {panel === 'settings' && <Modal title="Réglages" icon="gear" close={close}>
      <Settings save={current} stored={stored} reading={reading} sounds={sounds} backup={() => setPanel('backup')} changeGrade={grade => {
        if (grade === current.grade) return close()
        resume(changeGrade(current, grade))
      }}/>
    </Modal>}
    {panel === 'backup' && <Modal title="Sauvegarde" icon="disk" close={close}>
      <Backup save={current} back={() => setPanel('settings')} onLoad={next => {
        setRevision(n => n + 1)
        resume(next)
      }}/>
    </Modal>}
    {panel === 'team' && <Modal title="Pokédex" icon="dex" close={close}>
      <Pokedex save={current} onChoose={id => {
        if (current.partner === id) return close()
        resume(choosePokemon(current, id))
      }}/>
    </Modal>}
  </main>
}

createRoot(document.getElementById('root')!).render(<App/>)
