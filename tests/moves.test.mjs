import { test } from 'node:test'
import assert from 'node:assert/strict'
import { attackFor, signature } from '../src/moves.ts'
import { paintStrike } from '../src/effects.ts'
import { currentDuel, start } from '../src/game.ts'
import { question, spoken } from '../src/narration.ts'
import { cue } from '../src/soundCues.ts'

test('Chaque attaque et Morphing disposent d’un emplacement sonore distinct', () => {
  const names = new Set(['Morphing'])
  for (let id=1; id<=151; id++) {
    for (const kind of ['hit','combo','mixed','finish']) {
      names.add(attackFor(id, id===25 ? 16 : 25, kind).name)
    }
  }
  assert.deepEqual(new Set(Object.keys(cue)), names)
  assert.deepEqual(Object.values(cue).sort((a,b)=>a-b), Array.from({length:74}, (_,i)=>i))
})

test('Les 151 Pokémon ont une capacité et chaque attaque a un effet dessiné', () => {
  const attacks = new Map()
  for (let id=1; id<=151; id++) {
    assert.ok(signature(id))
    for (const kind of ['hit','combo','mixed','finish']) {
      const move = attackFor(id, id === 25 ? 16 : 25, kind)
      assert.ok(move.effect)
      if (kind === 'hit' && id !== 132) assert.equal(move.name, signature(id))
      attacks.set(move.name, move)
    }
  }
  assert.equal(attacks.size, 73)
  assert.equal(new Set([...attacks.values()].map(m => m.effect)).size, 32)
  let draws = 0
  const numbers = (...coords) => assert.ok(coords.every(Number.isFinite))
  const ctx = {
    beginPath(){}, closePath(){}, save(){}, restore(){}, stroke(){draws++}, fill(){draws++},
    lineTo:numbers, moveTo:numbers, translate:numbers, rotate:numbers, scale:numbers, ellipse:numbers,
  }
  for (const move of attacks.values()) {
    draws = 0
    for (const t of [0,.15,.45,.53,.74,.98]) {
      const {dx,dy,recoil} = paintStrike(ctx, move, t, 155)
      numbers(dx,dy,recoil)
    }
    assert.ok(draws > 0, move.name)
  }
})

test('Les capacités de départ, de série et de fin correspondent aux combattants', () => {
  assert.equal(signature(1), 'Fouet Lianes')
  assert.equal(signature(4), 'Flammèche')
  assert.equal(signature(7), 'Pistolet à O')
  assert.equal(signature(11), 'Charge')
  assert.equal(signature(14), 'Dard-Venin')
  assert.equal(signature(16), 'Tornade')
  assert.equal(signature(25), 'Éclair')
  assert.equal(attackFor(25,16,'combo').name, 'Tonnerre')
  assert.equal(attackFor(25,16,'finish').name, 'Vive-Attaque')
  assert.equal(signature(129), 'Charge')
  assert.equal(signature(132), 'Morphing')
  assert.deepEqual(attackFor(132,16,'hit'), {name:'Tornade',effect:'gust',copy:true})
  assert.deepEqual(attackFor(132,25,'finish'), {name:'Vive-Attaque',effect:'dash',copy:true})
})

test('L’énoncé et la voix suivent la capacité sans changer le calcul', () => {
  const [hit, heal, finish] = currentDuel(start()).problems
  assert.match(spoken(question(hit,'Roucool',signature(7)).join(' ')), /Pistolet à eau lui retire 4 points de vie/)
  assert.match(question(hit,'Pikachu',signature(16))[0], /Tornade lui retire 4 PV/)
  assert.match(question(finish,'Chenipan',attackFor(25,10,'finish').name)[0], /Vive-Attaque retire 2 PV/)
  assert.doesNotMatch(question(heal,'Pikachu',signature(25))[0], /Éclair/)
})
