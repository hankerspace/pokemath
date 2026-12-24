import { test, expect, type Page } from '@playwright/test'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import { levels, duel, type Grade } from '../src/game.ts'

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
