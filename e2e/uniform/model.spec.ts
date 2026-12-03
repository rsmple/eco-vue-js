import {expect, test} from '@playwright/test'

import {control, expectProbe, input, openFixture, readCalls} from './helpers'

/** A form without its own copy of the model, edited through `update:model-value`: e2e/fixtures/uniform/ControlledForm.vue. */
test.describe('controlled model', () => {
  const INITIAL = {name: 'Ada', address: {city: 'London'}}

  test.beforeEach(async ({page}) => {
    await openFixture(page, 'ControlledForm')
  })

  test('emits a change with the path of keys to it', async ({page}) => {
    await input(page, 'Name').fill('Grace')

    await expectProbe(page, 'events', [{update: 'Grace', fields: ['name']}])
    await expectProbe(page, 'model', {...INITIAL, name: 'Grace'})
    await expectProbe(page, 'name', {modelValue: 'Grace', hasChanges: true})
    await expectProbe(page, 'form', {hasChanges: true})
  })

  test('emits a change of a nested form with the whole path', async ({page}) => {
    await input(page, 'City').fill('Paris')

    await expectProbe(page, 'events', [{update: 'Paris', fields: ['address', 'city']}])
    await expectProbe(page, 'model', {name: 'Ada', address: {city: 'Paris'}})
    await expectProbe(page, 'city', {hasChanges: true})
  })

  test('emits a value set by path with `updateModelValueInner`', async ({page}) => {
    await page.getByRole('button', {name: 'Set street'}).click()

    await expectProbe(page, 'events', [{update: 'Baker St', fields: ['address', 'street']}])
    await expectProbe(page, 'model', {name: 'Ada', address: {city: 'London', street: 'Baker St'}})
  })

  test('compares with `modelValueInit` and asks the parent to take the model as initial', async ({page}) => {
    await input(page, 'Name').fill('Grace')
    await expectProbe(page, 'form', {hasChanges: true, modelValueInit: INITIAL})

    await page.getByRole('button', {name: 'Keep as initial'}).click()

    await expectProbe(page, 'events', [{update: 'Grace', fields: ['name']}, 'init-model'])
    await expectProbe(page, 'form', {hasChanges: false})
  })

  test('submits the changes and asks the parent to take the model as initial', async ({page}) => {
    await input(page, 'Name').fill('Grace')
    await page.getByRole('button', {name: 'Save'}).click()

    await expect.poll(() => readCalls(page)).toEqual([{payload: {name: 'Grace'}, status: 'pending'}])

    await control(page, 'save')

    await expectProbe(page, 'events', [{update: 'Grace', fields: ['name']}, 'init-model', {success: {...INITIAL, name: 'Grace'}}])
    await expectProbe(page, 'form', {hasChanges: false})
  })

  test('sets a value and asks the parent to take only it as initial with `initModelInner`, keeping other changes', async ({page}) => {
    await input(page, 'Name').fill('Grace')

    await page.getByRole('button', {name: 'City from server'}).click()

    await expectProbe(page, 'events', [
      {update: 'Grace', fields: ['name']},
      {update: 'Paris', fields: ['address', 'city']},
      {initInner: 'Paris', fields: ['address', 'city']},
    ])
    await expectProbe(page, 'city', {modelValue: 'Paris', hasChanges: false})
    await expectProbe(page, 'name', {modelValue: 'Grace', hasChanges: true})
    await expectProbe(page, 'form', {hasChanges: true, modelValueInit: {...INITIAL, address: {city: 'Paris'}}})
  })

  test('reports the changes a nested form applied into the model, compared with `modelValueInit`', async ({page}) => {
    await input(page, 'Email').fill('grace@example.com')
    await page.getByRole('button', {name: 'Apply contact'}).click()

    await expectProbe(page, 'events', [{update: {email: 'grace@example.com'}, fields: ['contact']}])
    await expectProbe(page, 'contact', {hasChanges: false, modelValue: {email: 'grace@example.com'}})
    await expectProbe(page, 'form', {hasChanges: true})

    await page.getByRole('button', {name: 'Keep as initial'}).click()

    await expectProbe(page, 'form', {hasChanges: false})
  })
})

/** A field holding an array, edited with `select`, `unselect` and `modelValueList`: e2e/fixtures/uniform/ListForm.vue. */
test.describe('array model', () => {
  test.beforeEach(async ({page}) => {
    await openFixture(page, 'ListForm')
  })

  const names = (page: Parameters<typeof openFixture>[0]) => page.getByRole('listitem').locator(':scope > span')

  test('keeps the keys of the items that stay', async ({page}) => {
    await expect(names(page)).toHaveText(['a', 'b', 'c'])

    const keysBefore = await page.getByRole('listitem').evaluateAll(items => items.map(item => (item as HTMLElement).title))

    await page.getByRole('button', {name: 'Remove b'}).click()

    await expect(names(page)).toHaveText(['a', 'c'])
    expect(await page.getByRole('listitem').evaluateAll(items => items.map(item => (item as HTMLElement).title))).toEqual([keysBefore[0], keysBefore[2]])

    await page.getByRole('button', {name: 'Add'}).click()

    await expect(names(page)).toHaveText(['a', 'c', 'new 1'])

    const keysAfter = await page.getByRole('listitem').evaluateAll(items => items.map(item => (item as HTMLElement).title))

    expect(keysAfter.slice(0, 2)).toEqual([keysBefore[0], keysBefore[2]])
    expect(keysBefore).not.toContain(keysAfter[2])
  })

  test('tracks changes of the items and their order', async ({page}) => {
    await page.getByRole('button', {name: 'Add'}).click()
    await expectProbe(page, 'items', {hasChanges: true})

    await page.getByRole('button', {name: 'Remove new 1'}).click()
    await expectProbe(page, 'items', {hasChanges: false})

    await page.getByRole('button', {name: 'Reverse'}).click()
    await expectProbe(page, 'items', {hasChanges: true, modelValue: [{name: 'c'}, {name: 'b'}, {name: 'a'}]})

    await page.getByRole('button', {name: 'Reverse'}).click()
    await expectProbe(page, 'items', {hasChanges: false})
  })

  test('compares each item with its own initial value when an item before it is removed', async ({page}) => {
    await page.getByRole('button', {name: 'Remove a'}).click()

    await expectProbe(page, 'item-0', {modelValue: 'b', hasChanges: false})
    await expectProbe(page, 'item-1', {modelValue: 'c', hasChanges: false})

    await input(page, 'Name 1').fill('c2')
    await expectProbe(page, 'item-1', {modelValue: 'c2', hasChanges: true})

    await page.getByRole('button', {name: 'Remove b'}).click()

    await expectProbe(page, 'item-0', {modelValue: 'c2', hasChanges: true})
  })

  test('renders moved items in their new order, each compared with its own initial value', async ({page}) => {
    const keysBefore = await page.getByRole('listitem').evaluateAll(items => items.map(item => (item as HTMLElement).title))

    await page.getByRole('button', {name: 'Reverse'}).click()

    await expect(names(page)).toHaveText(['c', 'b', 'a'])
    expect(await page.getByRole('listitem').evaluateAll(items => items.map(item => (item as HTMLElement).title))).toEqual([...keysBefore].reverse())

    await expectProbe(page, 'items', {hasChanges: true})
    await expectProbe(page, 'item-0', {modelValue: 'c', hasChanges: false})
    await expectProbe(page, 'item-2', {modelValue: 'a', hasChanges: false})
  })

  test('compares an added item with no initial value', async ({page}) => {
    await page.getByRole('button', {name: 'Add'}).click()

    await expectProbe(page, 'item-3', {modelValue: 'new 1', hasChanges: true})
    await expectProbe(page, 'item-2', {modelValue: 'c', hasChanges: false})
  })

  test('keeps the row of a primitive item while it is typed in, and its initial value when one before it is removed', async ({page}) => {
    const groups = page.getByRole('group')
    const keysBefore = await groups.evaluateAll(items => items.map(item => (item as HTMLElement).title))

    await input(page, 'Tag 1').click()
    await input(page, 'Tag 1').press('End')
    await input(page, 'Tag 1').pressSequentially('2')

    await expect(input(page, 'Tag 1')).toBeFocused()
    await expectProbe(page, 'tag-1', {modelValue: 'y2', hasChanges: true})
    expect(await groups.evaluateAll(items => items.map(item => (item as HTMLElement).title))).toEqual(keysBefore)

    await page.getByRole('button', {name: 'Remove tag x'}).click()

    await expectProbe(page, 'tag-0', {modelValue: 'y2', hasChanges: true})
    await expectProbe(page, 'tag-1', {modelValue: 'z', hasChanges: false})
  })

  test('takes the saved items as the initial ones', async ({page}) => {
    await page.getByRole('button', {name: 'Remove a'}).click()
    await page.getByRole('button', {name: 'Save'}).click()
    await control(page, 'save')

    await expectProbe(page, 'form', {hasChanges: false})
    await expectProbe(page, 'item-0', {modelValue: 'b', hasChanges: false})

    await page.getByRole('button', {name: 'Remove b'}).click()

    await expectProbe(page, 'item-0', {modelValue: 'c', hasChanges: false})
  })

  test('sends the changed array whole', async ({page}) => {
    await page.getByRole('button', {name: 'Remove a'}).click()
    await page.getByRole('button', {name: 'Save'}).click()

    await expect.poll(() => readCalls(page)).toEqual([{payload: {items: [{name: 'b'}, {name: 'c'}]}, status: 'pending'}])

    await control(page, 'save')

    await expectProbe(page, 'form', {hasChanges: false})
  })

  test('compares an object value deeply, with arrays in order', async ({page}) => {
    await page.getByRole('button', {name: 'Copy meta'}).click()
    await expectProbe(page, 'meta', {hasChanges: false})

    await page.getByRole('button', {name: 'Clear note'}).click()
    await expectProbe(page, 'meta', {hasChanges: false})
    await expectProbe(page, 'form', {hasChanges: false})

    await page.getByRole('button', {name: 'Swap labels'}).click()
    await expectProbe(page, 'meta', {hasChanges: true})

    await page.getByRole('button', {name: 'Swap labels'}).click()
    await expectProbe(page, 'meta', {hasChanges: false})

    await page.getByRole('button', {name: 'Repeat first label'}).click()
    await expectProbe(page, 'meta', {hasChanges: true})
  })

  test('leaves an object value with equal nested arrays out of the payload', async ({page}) => {
    await page.getByRole('button', {name: 'Copy meta'}).click()
    await page.getByRole('button', {name: 'Remove a'}).click()
    await page.getByRole('button', {name: 'Save'}).click()

    await expect.poll(() => readCalls(page)).toEqual([{payload: {items: [{name: 'b'}, {name: 'c'}]}, status: 'pending'}])
  })
})
