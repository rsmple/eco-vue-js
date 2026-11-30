---
group: Data
description: WListImport — a page that imports a list exported as JSON — file field, preview list, all-or-nothing save with errors on the rows.
---

# List import

`WListImport` is the page behind an "Import" action of a list. The user picks a JSON file exported from a list (the list's export menu, here or in another installation), the items show in a preview list, and the submit button saves them all through one bulk call.

- The file field says a JSON export is required, and names what is wrong with another file: a CSV or Markdown export, not JSON, not a list, empty, too large, or items of another list (see [`readJsonListFile`](/utilities/helpers#import)).
- `parseItem` turns each item of the file into a list item. Build it with `makeImportItemParser`, which requires one of the model's own keys.
- `importMethod` saves every item at once, all or nothing. When it rejects with an `ApiError` whose data is an array of per-item errors, the errors show on the rows (pass `uniformScope` and `formFieldGetter` to a list with editable or error-aware fields) and the notification says how many items have errors.
- The `fields` slot holds fields that apply to every item, such as a scope, bound to `extra` and passed to `importMethod`.
- After a successful save it shows `successText`, drops the preview query and goes to `listTo`.

```vue
<template>
  <WListImport
    query-key="PLANT_IMPORT"
    :parse-item="parseItem"
    :import-method="items => plantApi.bulkCreate(items)"
    :submit-text="count => `Import ${ count } plants`"
    :success-text="count => `${ count } plants imported`"
    :list-to="{name: 'plants'}"
  >
    <template #list="{useQueryFn, uniformScope, formFieldGetter}">
      <PlantList
        :use-query-fn="useQueryFn"
        :query-params="{}"
        :uniform-scope="uniformScope"
        :form-field-getter="formFieldGetter"
        disable-bulk
        no-refetch
      />
    </template>
  </WListImport>
</template>

<script lang="ts" setup>
import {makeImportItemParser} from 'eco-vue-js/dist/utils/importFile'

import WListImport from 'eco-vue-js/dist/components/List/WListImport.vue'

const parseItem = makeImportItemParser(parsePlant, isPlant, ['species'])
</script>
```

<!-- @api WListImport -->

### WListImport

```ts
import WListImport from 'eco-vue-js/dist/components/List/WListImport.vue'
```

#### Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `queryKey` | `string` | **required** | Query key of the preview list; the list slot reads the picked items through `useQueryFn`. |
| `parseItem` | `(value: unknown) => Item \| undefined` | **required** | Turns one item of the file into an item of the list, or `undefined` when it doesn't belong to it. See `makeImportItemParser`. |
| `importMethod` | `(items: Item[], extra: Extra) => Promise<unknown>` | **required** | Saves all items at once. A rejected `ApiError` whose data is an array of per-item errors is shown on the rows. |
| `submitText` | `(count: number) => string` | **required** | Text of the submit button, e.g. `Import 3 plants`. |
| `successText` | `(count: number) => string` | **required** | Title of the notification after a successful import. |
| `listTo` | `RouteLocationRaw` | **required** | The list page: the cancel button and the redirect after a successful import go there. |
| `fileHint` | `string` | — | Hint in the empty drop zone. Defaults to the `importFileHint` text. |
| `maxSizeMb` | `number` | `1` | Largest file to read, in megabytes. |
| `initExtra` | `(() => Extra)` | — | Initial value of the fields in the `fields` slot, applied to every item by `importMethod`. |
| `readonly` | `boolean` | — | Disables the file picker and the submit button, e.g. without the permission to create items. |
| `readonlyText` | `string` | — | Why the import is not available, shown above the file picker while `readonly`. |

#### Slots

| Slot | Props | Description |
| --- | --- | --- |
| `fields` | `UniformScope<Extra>` | Fields that apply to every imported item, bound to `extra`. |
| `list` | `{ useQueryFn: UseQueryDefaultFn<PaginatedResponse<Item>, { page?: number \| undefined; }>; uniformScope: UniformScope<Item[]>; formFieldGetter: (item: Item, index: number) => string; }` | The preview list. Pass `useQueryFn` to the list, and `uniformScope` with `formFieldGetter` to show the server's per-item errors on the rows. |

<!-- @api-end -->
