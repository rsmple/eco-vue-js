import {expect, test} from '@playwright/test'

import {expectProbe} from './uniform/helpers'

test.beforeEach(async ({page}) => {
  await page.goto('./e2e/fixtures/?name=overlay/NestedMenu')
  await page.getByRole('button', {name: 'Open panel'}).click()
  await page.getByRole('button', {name: /^Plant/}).click()
})

test('a menu that closes on its item click keeps the dropdown it was opened from', async ({page}) => {
  await page.getByRole('button', {name: 'Mint', exact: true}).click()

  await expectProbe(page, 'open', {panel: true, menu: false, plant: 'Mint'})
  await expect(page.getByRole('button', {name: 'Plant: Mint'})).toBeVisible()
})

test('a click outside closes the menu and the dropdown it was opened from', async ({page}) => {
  const {width, height} = page.viewportSize()!

  await page.mouse.click(width - 5, height - 5)

  await expectProbe(page, 'open', {panel: false, menu: false})
})
