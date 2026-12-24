import { test, expect, type Page } from '@playwright/test'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import { levels, duel, currentDuel, attempt, start, type Grade } from '../src/game.ts'

const url = pathToFileURL(resolve('dist/index.html')).href
const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name, exact: true })
async function snap(page: Page, label: string) {
  if(process.env.SHOTS) await page.screenshot({path: test.info().outputPath(label + '.png'), fullPage:true})
}
test.beforeEach(async ({page}) => {
  page.on('pageerror', err => { throw err })
  page.on('request', request => expect(request.url()).not.toMatch(/^https?:/))
  await page.goto(url)
  await expect(page.getByRole('heading', {name:'Pikachu'})).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
})

test('La favicon est intégrée au fichier de jeu et lisible hors connexion', async ({page}) => {
  const icon = page.locator('link[rel="icon"]')
  await expect(icon).toHaveAttribute('href', /^data:image\/svg\+xml/)
  const width = await icon.evaluate(async (link: HTMLLinkElement) => {
    const image = new Image()
    image.src = link.href
    await image.decode()
    return image.naturalWidth
  })
  expect(width).toBeGreaterThanOrEqual(16)
})

test('Un combat hors connexion, un indice et la reprise avec un nouveau compagnon', async ({page}) => {
  await button(page, '9').click()
  await expect(button(page,'9')).toBeDisabled()
  await button(page,'Un indice').click()
  await expect(page.locator('.hint .removed')).toHaveCount(4)
  await snap(page,'hint')
  await button(page,'À moi de jouer !').click()
  await button(page,'8').click()
  await expect(page.locator('.opponent .health')).toContainText('8/12')
  await expect(page.locator('.ally .health')).toContainText('14/20')
  await page.reload()
  await expect(page.locator('.turn')).toHaveText('Tour 2')
  await button(page,'19').click()
  await expect(page.locator('.ally .health')).toContainText('19/20')
  await button(page,'Tour suivant').click()
  await button(page,'4').click()
  await expect(page.locator('h1')).toContainText('Victoire')
  await expect(page.locator('.score')).toHaveText('3')
  await snap(page,'win')
  await button(page,'Pokédex').click()
  await expect(page.locator('.dex-count')).toContainText('2 / 151')
  await button(page,'Capturés').click()
  await expect(page.locator('.friends button')).toHaveCount(2)
  await page.getByRole('button',{name:/Chenipan/}).click()
  await expect(page.locator('.ally h2')).toHaveText('Chenipan')
  await page.reload()
  await expect(page.locator('.ally h2')).toHaveText('Chenipan')
  await expect(page.locator('.opponent h2')).toHaveText('Aspicot')
})

test('Pokédex complet et recherche sans accents', async ({page})=>{
  await button(page,'Pokédex').click()
  await expect(page.locator('.friends img')).toHaveCount(151)
  await page.locator('.friends img').evaluateAll(imgs => Promise.all(imgs.map(el => (el as HTMLImageElement).decode())))
  await snap(page, 'dex')
  const search = page.getByRole('searchbox')
  for(const [term, expected] of [['Evoli','Évoli'],['Noeunoeuf','Noeunoeuf'],['nidoran f','Nidoran♀'],['#004','Salamèche'],['151','Mew']]) {
    await search.fill(term)
    await expect(page.locator('.friends b')).toHaveText(expected)
  }
  await search.clear()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
})

for (const [grade, item] of levels.entries()) {
  test('Duel en ' + item.title + ' sur mobile', async ({page}) => {
    await page.setViewportSize({width:390,height:844})
    await button(page,/Réglages/).click()
    if(grade === 0) await snap(page,'settings')
    await page.getByRole('dialog').getByRole('button', {name: new RegExp(grade === 0 ? 'Grande section' : item.title)}).click()
    const {problems} = duel(grade as Grade,0,0)
    for (const [i,p] of problems.entries()) {
      await expect(page.locator('.turn')).toHaveText('Tour ' + (i + 1))
      await expect(page.locator('.answer')).toHaveCount(grade === 0 ? 3 : 4)
      await expect(page.locator('.hint-button')).toBeInViewport({ratio:1})
      if(grade === 0 && !i) await snap(page,'gs')
      if(grade === 5 && i === 1){
        await button(page,'Un indice').click()
        await snap(page,'fraction')
        await page.keyboard.press('Escape')
      }
      await button(page,String(p.answer)).click()
      await expect(page.locator('.next')).toBeInViewport({ratio:1})
      if(grade === 5 && p.kind === 'finish') await snap(page,'mobile-win')
      await page.locator('.next').click()
    }
    await expect(page.locator('.opponent h2')).toHaveText('Aspicot')
    await button(page,'Pokédex').click()
    if(grade === 2) await snap(page,'mobile-dex')
    await expect(page.locator('.dex-count')).toContainText('2 / 151')
  })
}

test('Passage CP vers CM2, déblocage puis retour au CP', async ({page}) => {
  const change = async (label: string) => {
    await button(page,/Réglages/).click()
    await page.getByRole('dialog').getByRole('button',{name:new RegExp(label)}).click()
  }
  const win = async (grade: Grade) => {
    for (const p of duel(grade,0,0).problems) {
      await button(page,String(p.answer)).click()
      await page.locator('.next').click()
    }
  }
  await change('CP')
  await win(1)
  await button(page,'Pokédex').click()
  await expect(page.locator('.friends button:enabled')).toHaveCount(40)
  await page.getByRole('combobox').selectOption('5')
  await expect(page.locator('.friends button')).toHaveCount(21)
  await expect(page.locator('.friends button:enabled')).toHaveCount(0)
  await snap(page,'locked')
  await button(page,'Fermer').click()
  await change('CM2')
  await button(page,'Pokédex').click()
  await expect(page.locator('.friends button:enabled')).toHaveCount(40)
  await button(page,'Fermer').click()
  await win(5)
  await button(page,'Pokédex').click()
  await expect(page.locator('.friends button:enabled')).toHaveCount(151)
  await page.getByRole('searchbox').fill('151')
  await page.locator('.friends button').click()
  await expect(page.locator('.opponent h2')).toHaveText('Mew')
  await page.reload()
  await expect(page.locator('.opponent h2')).toHaveText('Mew')
  await change('CP')
  await expect(page.locator('.opponent h2')).not.toHaveText('Mew')
})

test('Deux erreurs en GS, pause conservée, réponse libre et reprise du duel', async ({page}) => {
  await page.setViewportSize({width:375,height:667})
  await page.clock.install()
  await button(page,/Réglages/).click()
  await page.getByText('Grande section · 5–6 ans').click()
  await button(page,'3').click()
  await page.reload()
  await expect(button(page,'3')).toBeDisabled()
  await button(page,'5').click()
  await expect(page.locator('.choices')).toHaveCount(0)
  await expect(page.locator('.verify')).toBeDisabled()
  await page.reload()
  await expect(page.locator('.guided')).toBeVisible()
  await expect(page.locator('.guide-picture .hearts span')).toHaveCount(5)
  await button(page,'Ajouter un').click()
  await expect(page.locator('.verify')).toBeDisabled()
  await page.clock.fastForward(5300)
  await button(page,'Valider').click()
  await expect(page.locator('.verify')).toBeDisabled()
  await expect(page.locator('.score')).toHaveText('0')
  await page.clock.fastForward(5300)
  for(let n=0;n<4;n++) await button(page,'Ajouter un').click()
  await button(page,'Valider').click()
  await expect(page.locator('.score')).toHaveText('1')
  await button(page,'Tour suivant').click()
  await expect(page.locator('.answer')).toHaveCount(3)
})

test('Le niveau s’adapte en CE1 et le coup de pouce apparaît puis s’efface en cours de duel', async ({page}) => {
  await page.setViewportSize({width:390,height:844})
  let save = start()
  const solve = async (mistake = false) => {
    const p = currentDuel(save).problems[save.turn]
    if (mistake) {
      const wrong = p.options.find(n => n !== p.answer)!
      await button(page, String(wrong)).click()
      save = attempt(save, wrong)
    }
    await button(page, String(p.answer)).click()
    save = attempt(save, p.answer)
  }
  const next = () => page.locator('.next').click()
  for (let i=0; i<6; i++) {
    await solve()
    if (i===5) await expect(page.locator('.award')).toContainText('Tu passes au niveau supérieur')
    await next()
  }
  await expect(page.locator('.ally .rank')).toHaveText('Niv. 2')
  await expect(page.locator('.ally .health')).toContainText('40/40')
  await solve(true)
  await next()
  await expect(page.locator('.auto-help')).toHaveCount(0)
  await solve(true)
  await next()
  await page.reload()
  await expect(page.locator('.auto-help')).toContainText('Additionne')
  await expect(page.locator('.hint-button')).toBeInViewport({ratio:1})
  await expect(page.locator('.ally .rank')).toHaveText('Niv. 2')
  await snap(page,'aide-calcul')
  await solve()
  await next()
  await expect(page.locator('.auto-help')).toContainText('Compte les flèches')
  await solve()
  await expect(page.locator('.award')).toContainText('nombres plus petits')
  await next()
  await expect(page.locator('.auto-help')).toHaveCount(0)
  await expect(page.locator('.ally .rank')).toHaveText('Niv. 1')
  await expect(page.locator('.ally .health')).toContainText('20/20')
  await button(page,/Réglages/).click()
  await page.getByText('Ma progression · Niveau 1 sur 3').click()
  await expect(page.getByText(/En CE1, tu as gagné/)).toContainText('3 combats et 2 médailles')
})

test('Télécharger et charger une sauvegarde après prévisualisation',async ({page}) => {
  async function backup() {
    await button(page,/Réglages/).click()
    await button(page,'Sauvegarde').click()
  }
  await button(page,'8').click()
  await backup()
  const file = page.waitForEvent('download')
  await button(page,'Télécharger ma partie').click()
  const download = await file
  expect(download.suggestedFilename()).toMatch(/^pokemath-.*\.json$/)
  const path = await download.path()
  await button(page,'Fermer').click()
  await button(page,'Tour suivant').click()
  await button(page,'19').click()
  await button(page,'Tour suivant').click()
  await backup()
  const input = page.locator('input[type="file"]')
  await input.setInputFiles({name:'invalide.json',mimeType:'application/json',buffer:Buffer.from('{}')})
  await expect(page.getByRole('alert')).toContainText('Ta partie est intacte')
  await expect(page.locator('.turn')).toHaveText('Tour 3')
  await input.setInputFiles(path)
  await expect(page.locator('.summary')).toContainText('Tour 2')
  await button(page,'Annuler').click()
  await expect(page.locator('.summary')).toContainText('Tour 3')
  await input.setInputFiles(path)
  await button(page,'Charger cette partie').click()
  await expect(page.locator('.turn')).toHaveText('Tour 2')
  await page.reload()
  await expect(page.locator('.score')).toHaveText('1')
  await expect(page.locator('.turn')).toHaveText('Tour 2')
  await expect(page.locator('.ally .health')).toContainText('14/20')
})

test('Lecture de la question, arrêt, lecture automatique et indice local', async ({page})=>{
  await page.evaluate(()=>{
    const synth = new EventTarget()
    const lines: string[] = []
    const remote = {lang:'fr-FR',localService:false}
    const local = {lang:'fr-FR',localService:true}
    Object.defineProperty(window,'speechSynthesis',{value:Object.assign(synth,{
      getVoices:()=>[remote,local],
      speak:(line:SpeechSynthesisUtterance)=>{
        if (line.voice !== local) throw new Error('Voix incorrecte')
        lines.push(line.text)
      },
      cancel:()=>lines.push('stop'),
      lines,
    })})
    Object.defineProperty(window,'SpeechSynthesisUtterance',{value:class {
      constructor(public text: string) {}
    }})
  })
  const log = () => page.evaluate(()=>(window.speechSynthesis as unknown as { lines: string[] }).lines)
  await button(page,'Écouter la question').click()
  expect((await log())[0]).toContain('Chenipan a 12 points de vie')
  await button(page,'Arrêter la lecture').click()
  expect((await log()).at(-1)).toBe('stop')
  await button(page,/Réglages/).click()
  await page.getByRole('switch',{name:'Effets sonores'}).click()
  await page.getByRole('switch',{name:'Lecture auto'}).click()
  await page.getByText('CP · 6–7 ans').click()
  await expect.poll(async () => (await log()).at(-1)).toContain('Chenipan a 8 points de vie')
  await button(page,'Un indice').click()
  await expect.poll(async () => (await log()).at(-1)).toContain('Compte les cœurs')
  await button(page,'Fermer').click()
  await button(page,'1').click()
  await button(page,'2').click()
  await button(page,'Tour suivant').click()
  await expect.poll(async () => (await log()).at(-1)).toContain('Ta potion')
  await button(page,'7').click()
  await button(page,'6').click()
  await button(page,'Tour suivant').click()
  await expect(page.locator('.auto-help')).toContainText('Compte les cœurs')
  await expect.poll(async () => (await log()).at(-1)).toContain('Il faut un coup pour chaque cœur')
})

test('Sans voix française locale, le jeu reste accessible', async ({page}) => {
  await page.evaluate(()=>{
    Object.defineProperty(window.speechSynthesis, 'getVoices', {value:()=>[{lang:'fr-FR',localService:false}]})
  })
  await button(page,'Écouter la question').click()
  await expect(page.locator('.read-error')).toContainText('Aucune voix française locale')
  await button(page,'8').click()
  await expect(page.locator('h1')).toContainText('Bravo')
})

test('Éclair et Tornade partent dans les deux sens et les PV changent au contact', async ({page}) => {
  await page.setViewportSize({width:390,height:844})
  await page.emulateMedia({reducedMotion:'no-preference'})
  await button(page,'Pokédex').click()
  const roucool = page.getByRole('button',{name:/Roucool/})
  await expect(roucool.locator('.signature')).toHaveText('Tornade')
  await roucool.click()
  await expect(page.locator('.prompt')).toContainText('Roucool a 12 PV. Éclair lui retire 4 PV.')
  const now = new Date(2026,1,1)
  await page.clock.install({time:now})
  await page.clock.pauseAt(new Date(now.getTime()+60000))
  await button(page,'8').click()
  const effect = page.locator('canvas.attack-fx')
  const painted = () => effect.evaluate((canvas:HTMLCanvasElement) =>
    canvas.getContext('2d')!.getImageData(0,0,canvas.width,canvas.height).data.some(v=>v>0))
  await expect(effect).toHaveAttribute('data-effect','bolt')
  await page.clock.runFor(395)
  expect(await painted()).toBe(true)
  await expect(page.locator('.opponent .health')).toContainText('12/12')
  await expect(page.locator('.result')).toContainText('Pikachu utilise Éclair')
  await page.clock.runFor(230)
  await expect(page.locator('.opponent .health')).toContainText('8/12')
  await page.clock.runFor(400)
  await expect(effect).toHaveAttribute('data-effect','gust')
  await expect(page.locator('.result')).toContainText('Roucool riposte avec Tornade')
  await page.clock.runFor(390)
  expect(await painted()).toBe(true)
  await expect(page.locator('.ally .health')).toContainText('20/20')
  await page.clock.runFor(550)
  await expect(page.locator('.ally .health')).toContainText('14/20')
  expect(await painted()).toBe(false)
  await button(page,'Tour suivant').click()
  await button(page,'19').click()
  await expect(effect).toHaveCount(0)
  await button(page,'Tour suivant').click()
  await button(page,'4').click()
  await expect(page.locator('.move-call')).toContainText('Vive-Attaque')
  await page.clock.runFor(395)
  for(const hp of [6,4,2,0]) {
    await expect(page.locator('.opponent .health')).toContainText(hp+'/12')
    await page.clock.runFor(540)
  }
  await expect(page.locator('.captured')).toContainText('Capturé')
  const saved = () => page.evaluate(() => localStorage.getItem('pokemath.save.1'))
  const before = await saved()
  await button(page,'Revoir les attaques').click()
  await expect(page.locator('.opponent .health')).toContainText('8/12')
  await page.clock.runFor(2500)
  await expect(page.locator('.opponent .health')).toContainText('0/12')
  await expect(page.locator('.score')).toHaveText('3')
  expect(await saved()).toBe(before)
})

test('Avec les animations réduites, le compagnon choisi et ses capacités restent visibles', async ({page}) => {
  await button(page,'Pokédex').click()
  await page.getByRole('button',{name:/Roucool/}).click()
  for(const n of [8,19,4]) {
    await button(page,String(n)).click()
    await expect(page.locator('canvas.attack-fx')).toHaveCount(0)
    await page.locator('.next').click()
  }
  await button(page,'Pokédex').click()
  await page.getByRole('button',{name:/Roucool/}).click()
  await expect(page.locator('.prompt')).toContainText('Tornade')
  await button(page,String(duel(2,1,1).problems[0].answer)).click()
  await expect(page.locator('.move-call')).toHaveText('Tornade !')
  await expect(button(page,'Revoir les attaques')).toHaveCount(0)
  await expect(page.locator('canvas.attack-fx')).toHaveCount(0)
})

test('Les sons embarqués suivent les impacts et se coupent immédiatement, même en série', async ({page}) => {
  await page.emulateMedia({reducedMotion:'no-preference'})
  // Observe real playback and inspect the decoded MP3 without substituting any samples.
  await page.evaluate(() => {
    const events: {slot:number,impact:number,stopped:boolean}[] = []
    const log = {events, levels:[] as number[]}
    Object.assign(window,{soundLog:log})
    const start = AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start = function(when=0,offset=0,duration=0) {
      const buffer = this.buffer!
      if (!log.levels.length) {
        const wave = buffer.getChannelData(0)
        const step = Math.round(buffer.sampleRate*.8)
        for(let i=0;i<Math.round(buffer.duration/.8);i++) {
          const samples=wave.subarray(i*step,(i+1)*step)
          log.levels.push(samples.reduce((peak,v)=>Math.max(peak,Math.abs(v)),0))
        }
      }
      const slot = Math.round(offset/.8)
      const event = {slot,impact:when+(.4-(offset-slot*.8))/this.playbackRate.value,stopped:false}
      events.push(event)
      const stop = this.stop.bind(this)
      this.stop = t => { event.stopped = true; stop(t) }
      start.call(this,when,offset,duration)
    }
  })
  const log = () => page.evaluate(() => (window as unknown as {
    soundLog: {events: {slot:number,impact:number,stopped:boolean}[],levels:number[]}
  }).soundLog)
  const sounds = page.getByRole('switch',{name:'Effets sonores'})
  await button(page,'Pokédex').click()
  await page.getByRole('button',{name:/Roucool/}).click()
  await button(page,'9').click()
  expect((await log()).events).toHaveLength(0)
  await button(page,'8').click()
  await expect.poll(async () => (await log()).events.map(e=>e.slot)).toEqual([0,1])
  const {levels} = await log()
  expect(levels).toHaveLength(74)
  expect(levels.every(peak=>peak>.02 && peak<1)).toBe(true)
  await button(page,'Tour suivant').click()
  await button(page,'19').click()
  await button(page,'Tour suivant').click()
  await button(page,'4').click()
  await expect.poll(async () => (await log()).events.map(e=>e.slot)).toEqual([0,1,19,19,19,19])
  const series = (await log()).events.slice(2)
  for(let i=1;i<4;i++) expect(series[i].impact-series[i-1].impact).toBeCloseTo(.54,4)
  await button(page,/Réglages/).click()
  await expect(sounds).toBeChecked()
  await sounds.click()
  await expect(sounds).not.toBeChecked()
  expect((await log()).events.every(e=>e.stopped)).toBe(true)
  await button(page,'Fermer').click()
  await button(page,'Revoir les attaques').click()
  await expect(page.locator('.opponent .health')).toContainText('6/12')
  expect((await log()).events).toHaveLength(6)
  await button(page,/Réglages/).click()
  await sounds.click()
  await button(page,'Fermer').click()
  await button(page,'Revoir les attaques').click()
  await expect.poll(async () => (await log()).events.length).toBe(10)
  await button(page,/Réglages/).click()
  await sounds.click()
  await page.reload()
  await button(page,/Réglages/).click()
  await expect(sounds).not.toBeChecked()
})

test('Un navigateur sans Web Audio peut toujours jouer et changer de tour', async ({page}) => {
  await page.evaluate(()=>{ Object.defineProperty(window,'AudioContext',{value:undefined}) })
  await button(page,'8').click()
  await button(page,'Tour suivant').click()
  await expect(page.locator('.turn')).toHaveText('Tour 2')
})
