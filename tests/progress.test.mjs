import { test } from 'node:test'
import assert from 'node:assert/strict'
import { start, attempt, currentDuel, duel, progressFor, levels, availableLimit, choosePokemon, changeGrade, isSave } from '../src/game.ts'
import { serialize, readSave } from '../src/save.ts'
import { spoken, question, hint, localFrench } from '../src/narration.ts'

test('Deux erreurs distinctes imposent une validation libre et une pause à chaque nouvel échec', () => {
  const beginning = start()
  const wrong = attempt(beginning,9,1000)
  assert.deepEqual(wrong.tried,[9])
  assert.equal(attempt(wrong,9,2000), wrong)
  const guided = attempt(wrong,10,2000)
  assert.equal(guided.retryAt,7000)
  assert.equal(attempt(guided,8,6999),guided)
  assert.equal(attempt(choosePokemon(guided,1),8,3000).stars,0)
  const again = attempt(guided,6,7000)
  assert.equal(again.retryAt,12000)
  assert.equal(attempt(again,8,11999),again)
  const success = attempt(again,8,12000)
  assert.equal(success.turn,1)
  assert.equal(success.stars,1)
  assert.equal(success.independent,0)
  assert.equal(success.tried,undefined)
  assert.equal(success.retryAt,undefined)
  assert.deepEqual(progressFor(success).recent,['mistake'])
  assert.equal(progressFor(success).helpLeft,0)
  assert.equal(changeGrade(guided,1).tried,undefined)
})

const read = text => readSave(new Blob([text]))

function solve(save, how = 'correct') {
  const {answer, options} = currentDuel(save).problems[save.turn]
  if (how === 'mistake') save = attempt(save, options.find(n => n !== answer))
  if (how === 'hint') save = {...save, helped: true}
  const next = attempt(save, answer)
  assert.ok(isSave(next))
  return next
}

function play(save, ...results) {
  const battle = currentDuel(save)
  for (const [i] of battle.problems.entries()) {
    assert.deepEqual(currentDuel(save), battle)
    save = solve(save, results[i])
  }
  assert.equal(save.turn, 0)
  return save
}

test('Dans chaque classe, la difficulté monte et redescend sans toucher aux récompenses', () => {
  for (const [grade, {limits, cap}] of levels.entries()) {
    let s = play(changeGrade(start(), grade))
    assert.equal(currentDuel(s).rank, 1)
    s = play(s, 'mistake')
    assert.equal(currentDuel(s).rank, 2)
    assert.deepEqual(progressFor(s).recent, [])
    s = play(play(s))
    assert.equal(currentDuel(s).rank, 3)
    s = play(play(s))
    assert.equal(currentDuel(s).maxHealth, limits[2])
    const medals = s.medals[grade]
    const captures = s.friends.length
    for (const rank of [2,1,1]) {
      s = play(s, 'mistake', 'mistake')
      assert.equal(currentDuel(s).rank, rank)
      assert.equal(currentDuel(s).maxHealth, limits[rank - 1])
      assert.equal(s.medals[grade], medals)
      assert.equal(availableLimit(s), cap)
    }
    assert.equal(s.friends.length, captures + 3)
    assert.equal(currentDuel(play(play(s))).rank, 2)
  }
})

test('Les indices seuls ne font pas baisser le niveau et les médailles seules ne le font pas monter', () => {
  let save = play(play(start()))
  for (let i=0; i<4; i++) save = play(save, 'hint', 'correct', 'correct', 'hint')
  assert.equal(progressFor(save).rank, 2)
  assert.equal(progressFor(save).helpLeft, 0)
  save = play(save, 'correct', 'correct', 'correct', 'hint')
  save = play(save, 'hint')
  assert.equal(save.medals[2], 4)
  assert.equal(progressFor(save).rank, 2)
  assert.deepEqual(progressFor(save).recent, ['hint', 'hint', 'correct', 'correct', 'correct'])
})

test('Les difficultés à cheval sur deux duels déclenchent une aide temporaire propre à la classe', async () => {
  let s = play(play(start()))
  s = play(s, 'correct', 'correct', 'correct', 'mistake')
  const battle = currentDuel(s)
  assert.equal(progressFor(s).helpLeft, 0)
  s = solve(s, 'mistake')
  assert.equal(progressFor(s).helpLeft, 2)
  assert.deepEqual(currentDuel(s),battle)
  s = await read(serialize(s))
  assert.equal(progressFor(s).helpLeft, 2)
  assert.deepEqual(currentDuel(s),battle)
  const cp = changeGrade(s, 1)
  assert.deepEqual(progressFor(cp), {rank:1, recent:[], helpLeft:0})
  assert.deepEqual(progressFor(changeGrade(play(cp), 2)),progressFor(s))
  s = solve(s)
  assert.equal(progressFor(s).helpLeft, 1)
  s = solve(s, 'hint')
  assert.equal(progressFor(s).helpLeft, 2)
  s = solve(s)
  assert.equal(progressFor(s).rank, 1)
  assert.equal(progressFor(s).helpLeft, 1)
  assert.equal(progressFor(solve(s)).helpLeft, 0)
})

test('Une ancienne sauvegarde garde son duel, ses essais et le niveau des autres classes', async () => {
  const legacy = {...start(), wins:[0,2,4,0,0,0], medals:[0,2,4,0,0,0], turn:2, stars:24, helped:true}
  delete legacy.progress
  const original = duel(2,4,4)
  const p = original.problems[2]
  legacy.tried = [p.options.find(n => n !== p.answer)]
  let s = await read(serialize(legacy))
  assert.deepEqual(currentDuel(s),original)
  assert.deepEqual(s.tried,legacy.tried)
  s = solve(s)
  assert.deepEqual(currentDuel(s),original)
  s = solve(s, 'mistake')
  assert.equal(currentDuel(s).rank,2)
  assert.equal(currentDuel(changeGrade(s,1)).rank,2)
  assert.equal(s.medals[2],4)
})

test('Une sauvegarde avec un niveau ou des résultats incohérents est refusée', async () => {
  const save = start()
  for (const progress of [null, [], {}, [...save.progress, null]]) {
    await assert.rejects(read(serialize({...save, progress})))
  }
  for (const invalid of [{rank:0}, {rank:4}, {rank:'2'}, {helpLeft:3}, {recent:'correct'},
    {recent:['typo']}, {recent:Array(6).fill('correct')}]) {
    const progress = [...save.progress]
    progress[2] = {...progress[2], ...invalid}
    await assert.rejects(read(serialize({...save, progress})))
  }
})

test('Sauvegardes versionnées, y compris au milieu d’un exercice guidé', async () => {
  const save = attempt(attempt(start(),9),10)
  const restored = await read(serialize(save))
  assert.deepEqual(JSON.parse(serialize(restored)), JSON.parse(serialize(save)))
  assert.deepEqual(currentDuel(restored),currentDuel(save))
  assert.ok(isSave(start()))
  const old = JSON.parse(JSON.stringify(start()))
  delete old.tried
  delete old.retryAt
  assert.ok(isSave(old))
  for (const text of ['{', 'null', '{}', 'x'.repeat(65537), JSON.stringify({format:'pokemath',version:2,game:save})])
    await assert.rejects(read(text))
  for (const changes of [{grade:9},{turn:-1},{tried:[9,9]},{tried:[8,9]},{friends:[25,25]},
    {partner:1},{friends:[25,151]},{stars:-3},{medals:[3,0,0,0,0,0]},{retryAt:'123'}]) {
    await assert.rejects(read(serialize({...save, ...changes})))
  }
})

test('PV, fractions et K.O. sont lus en français, les voix distantes sont exclues', () => {
  const p = currentDuel(start()).problems[0]
  assert.equal(spoken(question(p,'Chenipan',false).join(' ')), 'Chenipan a 12 points de vie. L’attaque Charge lui retire 4 points de vie. Combien de points de vie lui reste-t-il ?')
  assert.match(hint(p), /cœurs/)
  assert.equal(spoken('1 PV, 1/2, 1/3, 3/4, 4/5, 6/8, 7/10, K.O.'), '1 point de vie, un demi, un tiers, 3 quarts, 4 cinquièmes, 6 huitièmes, 7 dixièmes, hors combat')
  const voices = [{lang:'fr-FR',localService:false}, {lang:'en-US',localService:true}]
  assert.equal(localFrench(voices),undefined)
  voices.push({lang:'fr-CA',localService:true})
  assert.equal(localFrench(voices),voices[2])
  voices.push({lang:'fr_FR',localService:true})
  assert.equal(localFrench(voices),voices[3])
})
