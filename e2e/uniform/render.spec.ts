import {expect, test} from '@playwright/test'

import {control, expectProbe, openFixture} from './helpers'

/**
 * How many slots a change renders again, in a form of 20 groups with two fields each: e2e/fixtures/uniform/RenderForm.vue.
 * Each level reads only its own path, so a change renders the field it is in, not its siblings or the levels above.
 * The counts are exact: a level that starts to read the whole model again shows here long before it shows in timings.
 *
 * The slots of the fixture use no variable of the slot or `v-for` around them. Vue renders a slot that does again with
 * each render of the level above, as it cannot tell whether the variable changed.
 */

type Counts = Partial<Record<'root' | 'group' | 'inner' | 'leaf', number>>

const WHOLE_TREE: Counts = {root: 1, group: 20, inner: 20, leaf: 40}

const count = (page: Parameters<typeof control>[0], name: string, ...args: unknown[]) => control(page, name, ...args) as Promise<Counts>

test.beforeEach(async ({page}) => {
  await openFixture(page, 'RenderForm')

  expect(await count(page, 'mount')).toEqual(WHOLE_TREE)
})

test('typing in a field renders only that field', async ({page}) => {
  await control(page, 'startCounting')
  await page.getByRole('textbox', {name: /^X/}).nth(7).fill('typed')
  await expect.poll(() => count(page, 'counts')).toEqual({root: 1, leaf: 1})
  await expectProbe(page, 'form', {hasChanges: true})

  await control(page, 'startCounting')
  await page.getByRole('textbox', {name: /^X/}).nth(7).fill('typed more')
  await expect.poll(() => count(page, 'counts')).toEqual({leaf: 1})

  expect(await count(page, 'write', 'g3', 'd')).toEqual({leaf: 1})
  expect(await count(page, 'write', 'g5', 'e')).toEqual({leaf: 1})
})

test('validating renders nothing when no field shows a new error', async ({page}) => {
  expect(await count(page, 'validate')).toEqual({})
})

test('the form turning its changes on and off renders only its own slot and the changed field', async ({page}) => {
  // The slot of the form reads `hasChanges`, as its Save button does, so it renders when that turns on or off.
  expect(await count(page, 'write', 'g3', 'c')).toEqual({root: 1, leaf: 1})
  await expectProbe(page, 'form', {hasChanges: true})

  expect(await count(page, 'initModel')).toEqual({root: 1, leaf: 1})
  await expectProbe(page, 'form', {hasChanges: false})

  expect(await count(page, 'write', 'g3', 'd')).toEqual({root: 1, leaf: 1})
  expect(await count(page, 'write', 'g3', 'e')).toEqual({leaf: 1})
})
