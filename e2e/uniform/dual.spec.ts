import {expect, test} from '@playwright/test'

import {control, expectProbe, input, openFixture, readCalls, readProbe} from './helpers'

/**
 * A form that works on its own or nested in another form, as many app forms do: e2e/fixtures/uniform/DualForm.vue.
 * It loads its item with `useQueryFn`, and saves with its own API on its own, or into the form above when nested.
 */

test.describe('on its own', () => {
  test('loads its item by its query and saves with its own API', async ({page}) => {
    await openFixture(page, 'DualForm', {mode: 'root'})

    await expectProbe(page, 'loads', [1])
    await expectProbe(page, 'supplier', {skeleton: false, modelValue: {id: 1, name: 'Acme'}, hasChanges: false})

    await input(page, 'Supplier name').fill('Acme Ltd')
    await page.getByRole('button', {name: 'Save supplier'}).click()

    await expect.poll(() => readCalls(page)).toEqual([{payload: {name: 'Acme Ltd'}, status: 'pending'}])

    await control(page, 'save')

    await expectProbe(page, 'supplier', {hasChanges: false, modelValueInit: {id: 1, name: 'Acme Ltd'}})
  })
})

test.describe('nested, taking the model of the form above', () => {
  test.beforeEach(async ({page}) => {
    await openFixture(page, 'DualForm', {mode: 'nested'})
  })

  test('does not load, and reports its changes to the form above', async ({page}) => {
    await expectProbe(page, 'supplier', {modelValue: {id: 3, name: 'Initech'}, skeleton: false})
    expect(await readProbe(page, 'loads')).toEqual([])

    await input(page, 'Supplier name').fill('Initrode')

    await expectProbe(page, 'supplier', {hasChanges: true})
    await expectProbe(page, 'order', {hasChanges: true, modelValue: {supplier: {name: 'Initech'}}})
  })

  test('saves into the form above, which saves it with its own API', async ({page}) => {
    await input(page, 'Supplier name').fill('Initrode')
    await page.getByRole('button', {name: 'Save supplier'}).click()

    await expectProbe(page, 'order', {modelValue: {supplier: {id: 3, name: 'Initrode'}}})
    await expectProbe(page, 'supplier', {hasChanges: false})
    expect(await readCalls(page)).toEqual([])

    await page.getByRole('button', {name: 'Save order'}).click()

    await expect.poll(() => readCalls(page, 'orderCalls')).toMatchObject([{payload: {supplier: {name: 'Initrode'}}}])
  })

  test('the form above reports the changes saved into it', async ({page}) => {
    await input(page, 'Supplier name').fill('Initrode')
    await page.getByRole('button', {name: 'Save supplier'}).click()

    await expectProbe(page, 'supplier', {hasChanges: false})
    await expectProbe(page, 'order', {hasChanges: true, modelValue: {supplier: {name: 'Initrode'}}})

    await page.getByRole('button', {name: 'Save order'}).click()
    await control(page, 'order.save')

    await expectProbe(page, 'order', {hasChanges: false})
  })

  test('is validated by the form above', async ({page}) => {
    await input(page, 'Supplier name').fill('')
    await page.getByRole('button', {name: 'Validate order'}).click()

    await expect.poll(async () => (await readProbe(page, 'supplier-name')).errorMessage).not.toBeNull()
  })
})

test.describe('nested, loading its own item', () => {
  test('loads by its query and reports its changes to the form above', async ({page}) => {
    await openFixture(page, 'DualForm', {mode: 'nestedQuery'})

    await expectProbe(page, 'loads', [2])
    await expectProbe(page, 'supplier', {skeleton: false, modelValue: {id: 2, name: 'Globex'}, hasChanges: false})
    await expectProbe(page, 'order', {hasChanges: false})

    await input(page, 'Supplier name').fill('Globex Corp')

    await expectProbe(page, 'order', {hasChanges: true, modelValue: {supplier: {name: 'Initech'}}})

    await page.getByRole('button', {name: 'Save supplier'}).click()

    await expectProbe(page, 'order', {modelValue: {supplier: {id: 2, name: 'Globex Corp'}}})
  })
})
