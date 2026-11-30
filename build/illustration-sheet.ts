/* eslint-disable no-console */
/**
 * Renders the illustration docs page in the default theme, the presets and a few seeded themes, and puts every
 * screenshot on one sheet, to check a change to the inks or a drawing across themes at once. Needs the docs dev server.
 *
 *   npx vitepress dev docs --port 5199
 *   node build/illustration-sheet.ts [out-dir]
 *
 * `DOCS_URL` overrides the page, the sheet goes to `test-results/illustration-sheet/sheet.png` by default.
 */
import {chromium} from '@playwright/test'

import {mkdirSync, writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'

const KIT = fileURLToPath(new URL('..', import.meta.url)).replace(/\/$/, '')
const BASE = process.env.DOCS_URL ?? 'http://localhost:5199/eco-vue-js/components/illustration'
const OUT = process.argv[2] ?? join(KIT, 'test-results', 'illustration-sheet')
const THEMES: {label: string, preset?: string, seed?: string}[] = [
  {label: 'default'},
  {label: 'preset ocean', preset: 'ocean'},
  {label: 'preset forest', preset: 'forest'},
  {label: 'preset sunset', preset: 'sunset'},
  ...['alpha', 'bravo', 'charlie', 'delta', 'echo', 'foxtrot'].map(seed => ({label: `seed ${ seed }`, seed})),
]

mkdirSync(OUT, {recursive: true})

const browser = await chromium.launch()
const page = await browser.newPage({viewport: {width: 1100, height: 900}, deviceScaleFactor: 2})

await page.goto(BASE, {waitUntil: 'networkidle'})
await page.locator('svg.w-30').first().waitFor()

const shots: {label: string, file: string, tones: string}[] = []

for (const [index, theme] of THEMES.entries()) {
  await page.evaluate(async ({kit, theme}) => {
    const config = await import(/* @vite-ignore */ `/eco-vue-js/@fs${ kit }/src/utils/themeConfig.ts`)
    const seeded = await import(/* @vite-ignore */ `/eco-vue-js/@fs${ kit }/src/utils/themeSeed.ts`)
    const tokens = theme.seed ? seeded.generateSeededTheme(theme.seed).tokens : config.getTokens(theme.preset ? {preset: theme.preset} : {})
    let style = document.getElementById('illustration-sheet-theme')

    if (!style) {
      style = document.createElement('style')
      style.id = 'illustration-sheet-theme'
      document.head.appendChild(style)
    }

    style.textContent = config.getThemeStyleCss(tokens)
  }, {kit: KIT, theme})

  await page.waitForTimeout(150)

  const modes = page.locator('svg.w-30').first().locator('xpath=ancestor::div[contains(@class,"sm:grid-cols-2")][1]')
  const tones = page.locator('svg.w-24').first().locator('xpath=ancestor::div[contains(@class,"sm:grid-cols-6")][1]')
  const name = `${ String(index).padStart(2, '0') }-${ theme.label.replace(/\W+/g, '-') }`

  await modes.screenshot({path: join(OUT, `${ name }.png`)})
  await tones.screenshot({path: join(OUT, `${ name }-tones.png`)})
  shots.push({label: theme.label, file: `${ name }.png`, tones: `${ name }-tones.png`})
}

const html = `<!doctype html><meta charset="utf-8"><style>
body{margin:0;padding:16px;background:#888;font:12px system-ui;display:grid;grid-template-columns:repeat(2,1fr);gap:12px}
figure{margin:0;background:#fff;padding:6px;border-radius:6px}figcaption{padding:2px 0 6px;font-weight:600}img{width:100%;display:block}
</style>${ shots.map(shot => `<figure><figcaption>${ shot.label }</figcaption><img src="${ shot.file }"><img src="${ shot.tones }"></figure>`).join('') }`

writeFileSync(join(OUT, 'sheet.html'), html)

const sheetPage = await browser.newPage({viewport: {width: 1400, height: 800}})

await sheetPage.goto(`file://${ join(OUT, 'sheet.html') }`)
await sheetPage.screenshot({path: join(OUT, 'sheet.png'), fullPage: true})
await browser.close()

console.log(join(OUT, 'sheet.png'))
