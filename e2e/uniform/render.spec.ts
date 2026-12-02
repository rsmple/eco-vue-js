import {expect, test} from '@playwright/test'

import {control, expectProbe, openFixture} from './helpers'

/**
 * How many slots a change renders again, in a form of 20 groups with two fields each: e2e/fixtures/uniform/RenderForm.vue.
 * Each level reads only its own path, so a change renders the field it is in, not its siblings or the levels above.
 * The counts are exact: a level that starts to read the whole model again shows here long before it shows in timings.
 */

type Counts = Partial<Record<'root' | 'group' | 'inner' | 'leaf', number>>

const WHOLE_TREE: Counts = {root: 1, group: 20, inner: 20, leaf: 40}

const count = (page: Parameters<typeof control>[0], name: string, ...args: unknown[]) => control(page, name, ...args) as Promise<Counts>

test.beforeEach(async ({page}) => {
  await openFixture(page, 'RenderForm')

  expect(await count(page, 'mount')).toEqual(WHOLE_TREE)
})

test('typing in a field renders only that field once the form has changes', async ({page}) => {
  // The first change turns on `hasChanges`, which the slot of the form reads, so the whole tree renders once.
  expect(await count(page, 'write', 'g3', 'c')).toEqual(WHOLE_TREE)
  await expectProbe(page, 'form', {hasChanges: true})

  await control(page, 'startCounting')
  await page.getByRole('textbox', {name: /^X g7/}).fill('typed')
  await expect.poll(() => count(page, 'counts')).toEqual({leaf: 1})

  expect(await count(page, 'write', 'g3', 'd')).toEqual({leaf: 1})
  expect(await count(page, 'write', 'g5', 'e')).toEqual({leaf: 1})
})

test('validating renders nothing when no field shows a new error', async ({page}) => {
  expect(await count(page, 'validate')).toEqual({})
})

test('taking the model as initial renders the tree once, then fields alone again', async ({page}) => {
  await count(page, 'write', 'g3', 'c')

  expect(await count(page, 'initModel')).toEqual(WHOLE_TREE)
  await expectProbe(page, 'form', {hasChanges: false})

  expect(await count(page, 'write', 'g3', 'd')).toEqual(WHOLE_TREE)
  expect(await count(page, 'write', 'g3', 'e')).toEqual({leaf: 1})
})
