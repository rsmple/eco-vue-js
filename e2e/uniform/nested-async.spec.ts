import {expect, test} from '@playwright/test'

import {control, expectProbe, input, openFixture, readCalls, readProbe} from './helpers'

/**
 * An `async` form with a part edited as a form of its own, applied together and then saved by the form above:
 * e2e/fixtures/uniform/NestedAsyncForm.vue. With `?innerAsync`, the part saves each change into a form saved on submit.
 */

const INITIAL = {name: 'Weekly', filters: {status: 'open', owner: 'ada'}}

test.describe('in an `async` form, a nested form applied together', () => {
  test.beforeEach(async ({page}) => {
    await openFixture(page, 'NestedAsyncForm')
  })

  test('saves nothing until it is applied, and reports its changes to the form above', async ({page}) => {
    await input(page, 'Status').fill('closed')

    await expectProbe(page, 'status', {modelValue: 'closed', hasChanges: true, async: false})
    await expectProbe(page, 'filters', {hasChanges: true, async: false})
    await expectProbe(page, 'form', {hasChanges: true, async: true, modelValue: INITIAL})

    expect(await readProbe(page, 'filterCalls')).toEqual([])
    expect(await readCalls(page)).toEqual([])
  })

  test('once applied, is saved by the form above at once, alone and whole', async ({page}) => {
    await input(page, 'Status').fill('closed')
    await page.getByRole('button', {name: 'Apply filters'}).click()

    await expectProbe(page, 'filterCalls', [{status: 'closed', owner: 'ada'}])
    await expect.poll(() => readCalls(page)).toEqual([{payload: {filters: {status: 'closed', owner: 'ada'}}, status: 'pending'}])

    await control(page, 'save')

    const saved = {...INITIAL, filters: {status: 'closed', owner: 'ada'}}

    await expectProbe(page, 'form', {hasChanges: false, modelValue: saved, modelValueInit: saved})
    await expectProbe(page, 'filters', {hasChanges: false, modelValue: saved.filters, modelValueInit: saved.filters})
    await expectProbe(page, 'status', {hasChanges: false})
  })

  test('is not applied while a field in it is invalid', async ({page}) => {
    await input(page, 'Owner').fill('')
    await page.getByRole('button', {name: 'Apply filters'}).click()

    await expect.poll(async () => (await readProbe(page, 'owner')).errorMessage).not.toBeNull()
    expect(await readProbe(page, 'filterCalls')).toEqual([])
    expect(await readCalls(page)).toEqual([])
  })

  test('keeps its changes not applied yet when a field of the form above is saved', async ({page}) => {
    await input(page, 'Status').fill('closed')

    await input(page, 'Name').fill('Daily')
    await input(page, 'Name').press('Enter')

    await expect.poll(() => readCalls(page)).toEqual([{payload: {name: 'Daily'}, status: 'pending'}])

    await control(page, 'save')

    await expectProbe(page, 'name', {modelValue: 'Daily', hasChanges: false})
    await expectProbe(page, 'status', {modelValue: 'closed', hasChanges: true})
    await expectProbe(page, 'form', {hasChanges: true, modelValueInit: {...INITIAL, name: 'Daily'}})
  })
})

test.describe('in a form saved on submit, an `async` nested form', () => {
  test.beforeEach(async ({page}) => {
    await openFixture(page, 'NestedAsyncForm', {innerAsync: true})
  })

  test('saves each change into the form above, which reports it until it is saved', async ({page}) => {
    await input(page, 'Status').fill('closed')
    await input(page, 'Status').press('Enter')

    await expectProbe(page, 'filterCalls', [{status: 'closed', owner: 'ada'}])
    await expectProbe(page, 'filters', {hasChanges: false, async: true})
    await expectProbe(page, 'form', {hasChanges: true, async: false, modelValue: {...INITIAL, filters: {status: 'closed', owner: 'ada'}}, modelValueInit: INITIAL})
    expect(await readCalls(page)).toEqual([])

    await page.getByRole('button', {name: 'Save', exact: true}).click()

    await expect.poll(() => readCalls(page)).toEqual([{payload: {filters: {status: 'closed', owner: 'ada'}}, status: 'pending'}])

    await control(page, 'save')

    await expectProbe(page, 'form', {hasChanges: false})
  })
})
