import {expect, test} from '@playwright/test'

import {control, expectProbe, input, openFixture, readCalls, readProbe} from './helpers'

/**
 * A form that creates its item, then loads and edits it: e2e/fixtures/uniform/CreateForm.vue.
 * Without an id its query is disabled; the create returns the item with its id, which the form then loads by.
 */

const DEFAULTS = {name: '', city: '', note: ''}
const CREATED = {id: 7, name: 'Ada', city: 'London', note: 'Added by the server'}

test.beforeEach(async ({page}) => {
  await openFixture(page, 'CreateForm')
})

test('starts from the defaults, without skeletons, loads or changes', async ({page}) => {
  const draft = {...DEFAULTS, draftKey: 1}

  await expectProbe(page, 'form', {skeleton: false, hasChanges: false, modelValue: draft, modelValueInit: draft})
  await expectProbe(page, 'name', {skeleton: false, hasChanges: false, hasValue: false})

  expect(await readProbe(page, 'loads')).toEqual([])
})

test('blocks the create until the required fields are filled', async ({page}) => {
  await input(page, 'City').fill('London')
  await page.getByRole('button', {name: 'Create'}).click()

  await expect.poll(async () => (await readProbe(page, 'name')).errorMessage).not.toBeNull()
  expect(await readCalls(page)).toEqual([])

  await input(page, 'Name').fill('Ada')
  await page.getByRole('button', {name: 'Create'}).click()

  await expect.poll(() => readCalls(page)).toEqual([{payload: {name: 'Ada', city: 'London'}, status: 'pending'}])
})

test('takes the created item as the initial model, and keeps it under skeletons while the item loads by its new id', async ({page}) => {
  await input(page, 'Name').fill('Ada')
  await input(page, 'City').fill('London')
  await page.getByRole('button', {name: 'Create'}).click()

  await expect.poll(() => readCalls(page)).toHaveLength(1)

  await control(page, 'save')

  await expectProbe(page, 'itemId', 7)
  await expectProbe(page, 'loads', [{id: 7, status: 'pending'}])
  // The query has no data for the new id yet, so the form shows skeletons, keeping the created item as its model.
  await expectProbe(page, 'form', {hasChanges: false, skeleton: true, modelValue: CREATED, modelValueInit: CREATED})

  await control(page, 'load')

  await expectProbe(page, 'loads', [{id: 7, status: 'done'}])
  await expectProbe(page, 'form', {hasChanges: false, skeleton: false, modelValue: CREATED, modelValueInit: CREATED})
  await expect(input(page, 'Name')).toHaveValue('Ada')
})

test('saves only the changes once created', async ({page}) => {
  await input(page, 'Name').fill('Ada')
  await page.getByRole('button', {name: 'Create'}).click()
  await expect.poll(() => readCalls(page)).toHaveLength(1)
  await control(page, 'save')
  await expectProbe(page, 'itemId', 7)
  await control(page, 'load')

  await input(page, 'City').fill('Paris')
  await page.getByRole('button', {name: 'Save'}).click()

  await expect.poll(() => readCalls(page)).toMatchObject([{}, {payload: {city: 'Paris'}, status: 'pending'}])
})
