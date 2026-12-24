import { test } from 'node:test'
import assert from 'node:assert/strict'
import { start, attempt, currentDuel, choosePokemon, changeGrade, isSave } from '../src/game.ts'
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
  assert.equal(changeGrade(guided,1).tried,undefined)
})

const read = text => readSave(new Blob([text]))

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
