import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync } from 'node:fs'
import { start, advance, isSave, currentDuel, nextOpponent, duel, steps, rankFor, levels, availableLimit, changeGrade, choosePokemon } from '../src/game.ts'

test('Le premier duel reprend la soustraction de Chenipan', () => {
  const save = start()
  assert.equal(save.partner, 25)
  assert.equal(nextOpponent(save), 10)
  const {problems} = currentDuel(save)
  const {before, power, answer} = problems[0]
  assert.deepEqual([before,power,answer],[12,4,8])
  assert.deepEqual(steps(problems.at(-1)), [8,6,4,2,0])
  const last = duel(4,0,0).problems.at(-1)
  assert.deepEqual(steps(last), [12,7,2,0])
  assert.equal(last.answer,3)
})

for (const [grade, {title, limits}] of levels.entries()) {
  test(title + ' · 3 000 duels respectent les limites et les calculs de la classe', () => {
    const kinds = new Set()
    for (let i=0; i<3000; i++) {
      const stage = i % 3
      const {problems, maxHealth, enemyHealth, counter} = duel(grade, i, 2 * stage)
      assert.equal(maxHealth, limits[stage])
      assert.ok(enemyHealth <= maxHealth)
      assert.deepEqual(problems.slice(0,2).map(p=>p.before),[enemyHealth, maxHealth - counter])
      let enemy = enemyHealth
      for (const p of problems) {
        kinds.add(p.kind)
        assert.ok(p.power > 0 && p.hits > 0 && p.before > 0 && p.after <= maxHealth)
        assert.equal(new Set(p.options).size, grade === 0 ? 3 : 4)
        assert.ok(p.options.includes(p.answer))
        assert.ok(p.options.every(n => Number.isInteger(n) && n >= 0 && n <= maxHealth))
        assert.ok(Number.isInteger(p.after))
        if (p.kind === 'heal' || p.kind === 'fraction') {
          assert.equal(p.after, p.before + p.power)
          if (p.fraction) {
            assert.equal(p.answer * p.fraction.denominator, p.fraction.total * p.fraction.numerator)
            if (grade === 4) assert.equal(p.fraction.numerator, 1)
          } else assert.equal(p.answer,p.after)
        } else {
          assert.equal(p.before, enemy)
          if (p.kind === 'finish') {
            assert.equal(p.answer, Math.ceil(enemy/p.power))
            if (grade < 4) assert.equal(enemy % p.power,0)
            assert.ok(steps(p).slice(0,-1).every(n => n > 0))
            assert.equal(steps(p).at(-1), 0)
          } else {
            assert.ok(p.after > 0)
            assert.equal(p.answer,p.kind === 'combo' ? p.power * p.hits : enemy - p.hits*p.power)
          }
          enemy = Math.max(0, enemy - p.power * p.hits)
          assert.equal(enemy, p.after)
        }
      }
      assert.equal(enemy,0)
    }
    assert.equal(kinds.has('mixed'), grade >= 3)
    assert.equal(kinds.has('fraction'), grade >= 4)
    assert.equal(kinds.has('combo'), grade >= 2 && grade < 5)
  })
}

function win(s, assisted = 0) {
  const {problems} = currentDuel(s)
  for(const [turn] of problems.entries()) {
    s = advance({...s, helped: turn < assisted})
    assert.ok(isSave(s))
  }
  return s
}

test('Une victoire aidée vaut la capture, les réponses autonomes font monter de niveau', () => {
  let s = win(start(), 2)
  assert.equal(s.medals[2], 0)
  assert.equal(s.friends.length, 2)
  assert.equal(s.stars, 3)
  s = win(win(s, 1), 1)
  assert.equal(currentDuel(s).rank, 2)
  s = win(win(s, 1), 1)
  assert.equal(currentDuel(s).rank, 3)
  assert.equal(rankFor(999), 3)
  assert.equal(currentDuel({...s,grade:4}).rank,1)
  assert.ok(!isSave({...s, grade:9}))
  assert.ok(!isSave({...s, turn:7}))
  assert.ok(!isSave({...s, partner:999}))
  assert.ok(!isSave(null))
})

test('Un sprite par numéro et 150 victoires pour compléter le Pokédex sans doublon', () => {
  const files = readdirSync(new URL('../src/assets/pokemon',import.meta.url)).filter(f => f.endsWith('.webp'))
  const ids = files.map(f => Number(f.slice(0,3))).sort((a,b)=>a-b)
  assert.deepEqual(ids, Array.from({length:151}, (_,i)=>i+1))
  let s=changeGrade(start(), 5)
  for(let i=0;i<150;i++){
    const enemy = nextOpponent(s)
    assert.ok(!s.friends.includes(enemy))
    s = win(s)
    assert.ok(s.friends.includes(enemy))
    s.partner = enemy
  }
  assert.deepEqual(s.friends.toSorted((a,b)=>a-b),ids)
  assert.equal(s.friends.at(-1),151)
  assert.notEqual(nextOpponent(s),s.partner)
  assert.equal(win(s).friends.length,151)
})

test('Le changement de classe seul ne débloque rien. Une victoire donne accès au groupe.', () => {
  for (const [grade, {cap}] of levels.entries()) {
    let save = changeGrade(start(), grade)
    assert.equal(availableLimit(save),25)
    assert.equal(choosePokemon(save,26),save)
    save = win(save)
    assert.equal(availableLimit(save),cap)
    if(cap > 25) {
      save = choosePokemon(save,cap)
      assert.equal(nextOpponent(save),cap)
      save = win(save)
      assert.ok(save.friends.includes(cap))
      save = choosePokemon(save,cap)
      assert.equal(save.partner,cap)
      const gs = changeGrade(save,0)
      assert.equal(gs.partner,25)
      assert.ok(gs.friends.includes(cap))
      assert.equal(choosePokemon(gs,cap),gs)
      assert.equal(availableLimit(changeGrade(gs,grade)),cap)
    }
    assert.equal(choosePokemon(save,cap + 1),save)
    for (let i=0; i<160; i++) {
      assert.ok(nextOpponent(save) <= cap)
      save = win(save)
    }
    assert.equal(save.friends.length, cap)
  }
})

test('Un duel entamé au CP ne peut pas valider une capture de CM2', () => {
  let s = win(changeGrade(start(),5))
  s = advance(choosePokemon(s,151))
  assert.equal(nextOpponent(s),151)
  assert.equal(s.turn,1)
  s = changeGrade(s,1)
  assert.equal(s.turn,0)
  assert.equal(availableLimit(s),40)
  assert.ok(nextOpponent(s) <= 40)
  assert.equal(choosePokemon(s,151),s)
  assert.ok(!win(s).friends.includes(151))
})
