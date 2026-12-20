import type {UniformScope} from '../Uniform/types'
import type {ListMode} from '@/utils/utils'
import type {Component, Raw, StyleValue} from 'vue'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type FieldProps<Data, QueryParams = any> = {
  item: Data
  skeleton: boolean
  readonly: boolean
  card: boolean
  config: FieldConfig
  uniformScope: UniformScope<Data> | undefined
  queryParams: QueryParams
  results: Data[] | undefined
  intersecting: boolean
}

export type FieldComponent<Data, QueryParams> = Component<FieldProps<Data, QueryParams>>
export type ExpansionComponent<Data, QueryParams> = Component<Omit<FieldProps<Data | undefined, QueryParams>, 'config'>>

export type ListActionMode = 'select' | 'action' | 'link' | 'open' | 'none'

export type FieldComponentItem<Data> = Component<{
  item: Data
  skeleton: boolean
  card: boolean
  index: number
  first: boolean
  last: boolean
}>

/**
 * Track size of a table column, as in `grid-template-columns`. A `minmax` with `fr` takes a share of the space the
 * other columns leave, and shrinks to its minimum when the list scrolls sideways. A `var()` lets the width change with
 * the breakpoint, from a variable set on the list.
 */
export type ListColumnWidth = `${ number }rem` | `${ number }px` | `minmax(${ number }rem, ${ number }fr)` | `var(--${ string })`

export type ListField<Data, QueryParams = unknown> = {
  title: string | ((params: QueryParams) => string)
  label: string
  /** Width of the column until the user resizes it. Defaults to `10rem`. */
  width?: ListColumnWidth
  /** Classes of the cell, in the table and the card, loaded and loading. `list:` and `card:` variants tell the two apart. */
  cssClass?: string
  /**
   * Classes of the cell only while its row is loading, for the placeholder's shape: `w-skeleton-h-*`, `w-skeleton-w-*`,
   * `w-skeleton-rounded-*` for a block such as a photo, `w-skeleton-box-h-*` for a line of text in a cell taller than
   * one line. The loaded cell does not get them. A text size in `cssClass` also sizes the placeholder.
   */
  skeletonClass?: string
  cssClassHeader?: string
  field?: Extract<keyof Data, string> | ((params: QueryParams) => Extract<keyof Data, string> | undefined)
  visibleGetter?: (params: QueryParams) => boolean
  allowResize?: boolean
  sticky?: boolean
  textFormat?: (item: Data, queryParams: QueryParams) => string | undefined | Promise<string | undefined>
  /**
   * By default a skeleton row renders a plain placeholder instead of mounting the field
   * component. Set this when the field draws a skeleton of its own that is worth the mount.
   */
  customSkeleton?: boolean
  /**
   * A small control beside the column title, such as a chart's period. It edits the column's options, which are saved
   * with the list's config and reach every cell as `config.options`. Clicking it does not sort. In card mode, which has
   * no header, it is in the column's row of the list settings.
   */
  header?: FieldHeaderComponent
  /** Reads saved options of the column, filling defaults and dropping what is no longer valid. Required with `header`. */
  parseOptions?: (value: unknown) => FieldOptions
  /** Request params the column needs while it is shown, from its options. A hidden column adds none. */
  requestParams?: (options: FieldOptions) => Record<string, unknown>
}

export type ListFieldNested<Data, QueryParams = unknown> = {
  cssClass?: string
  fields: ListFields<Data, QueryParams>
}

export type ListFieldNestedEntity<Data, QueryParams = unknown, Key extends keyof PickByType<Data, NonNullable<unknown>> = keyof PickByType<Data, NonNullable<unknown>>> = {
  keyEntity: Key
  fields: Data[Key] extends NonNullable<infer Inner> ? ListFields<Inner, QueryParams> : []
  cssClass?: string
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type ListFieldNestedEntityGetter<Data, QueryParams = unknown, Inner = any> = {
  getterEntity: (data: Data) => Inner
  fields: ListFields<Inner, QueryParams>
  cssClass?: string
}

export type ListFieldNestedArray<Data, QueryParams = unknown, Key extends keyof PickByType<Data, Array<unknown>> = keyof PickByType<Data, Array<unknown>>> = {
  keyArray: Key
  fields: Data[Key] extends Array<infer Inner> ? ListFields<Inner, QueryParams> : []
  componentItem?: Data[Key] extends Array<infer Inner> ? Raw<FieldComponentItem<Inner>> : never
  cssClass?: string
  cssClassArray?: string
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type ListFieldNestedArrayGetter<Data, QueryParams = unknown, Inner = any> = {
  getterArray: (data: Data) => Inner[]
  fields: ListFields<Inner, QueryParams>
  componentItem?: Raw<FieldComponentItem<Inner>>
  cssClass?: string
  cssClassArray?: string
}

export type ListFieldExport<Component, Meta> = {
  default?: Component
  meta: Meta
}

export type ListFields<Data, QueryParams = unknown> = (
  | ListFieldExport<FieldComponent<Data, QueryParams>, ListField<Data, QueryParams>>

  | ListFieldExport<FieldComponent<Data, QueryParams>, ListFieldNested<Data, QueryParams>>

  | ListFieldExport<FieldComponent<Data, QueryParams>, ListFieldNestedEntity<Data, QueryParams>>
  | ListFieldExport<FieldComponent<Data, QueryParams>, ListFieldNestedEntityGetter<Data, QueryParams>>

  | ListFieldExport<FieldComponent<Data, QueryParams>, ListFieldNestedArray<Data, QueryParams>>
  | ListFieldExport<FieldComponent<Data, QueryParams>, ListFieldNestedArrayGetter<Data, QueryParams>>
)[]

export type MenuProps<Data> = {
  item: Data
  readonly: boolean
  uniformScope: UniformScope<Data> | undefined
  updateItem: (newItem?: Data | undefined) => void
  deleteItem: () => void
}

export type MenuEmits<Data> = {
  (e: 'update:item', value: Data): void
  (e: 'delete:item'): void
}

export type MenuComponent<Data> = Component<MenuProps<Data>> | [
  Component<MenuProps<Data>>,
  {[Key in string]?: Key extends MenuProps<Data>
      ? never
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      : any
  },
]

export type BulkProps<QueryParams> = {
  queryParamsGetter: () => QueryParams
  selectionCount: number
  disableMessage: string | undefined
  readonly: boolean
  /** Resets the selection. Unlike the `clear:selected` emit, it works after the action unmounts, such as when its confirm took the More menu's place. */
  clearSelection: () => void
}

export type BulkComponent<QueryParams> = Component<BulkProps<QueryParams>>

export type ActionProps<QueryParams> = {
  queryParams: QueryParams
  readonly: boolean
}

export type ActionComponent<QueryParams> = Component<ActionProps<QueryParams>>

export type FieldOptions = Record<string, unknown>

export type FieldConfig = {
  width: number | null
  visible: boolean
  order: number
  sticky: boolean
  options?: FieldOptions
}

/** Gets the column's `options` and emits `update:options` with new ones. */
export type FieldHeaderComponent = Component<{options: FieldOptions}>

export type ColumnData = {
  style: StyleValue | undefined
  baseClass: Record<string, boolean | undefined>
  sticky: boolean
}

type GetFieldLabelsTuple<Fields> = Fields extends [infer Head, ...infer Tail]
  ? Head extends ListFieldExport<unknown, {label: infer Label}>
  ? [Label, ...GetFieldLabelsTuple<Tail>]
  : Head extends ListFieldExport<unknown, {fields: infer InnerFields}>
  ? [...GetFieldLabelsTuple<InnerFields>, ...GetFieldLabelsTuple<Tail>]
  : GetFieldLabelsTuple<Tail>
  : []

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type GetFieldLabels<Fields extends ListFields<any, any>> = GetFieldLabelsTuple<Fields>[number]

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type FieldConfigMap<Fields extends ListFields<any, any>> = Record<GetFieldLabels<Fields>, FieldConfig>

export const AREA_SELECT = 'area_select'
export const AREA_MORE = 'area_more'

/**
 * The card's select box and row menu drawn over a field instead of in an area of their own, such as over a photo:
 * the select box in the field's top-left corner, the menu in its top-right one, both lifted over it.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type CardOverlay<Fields extends ListFields<any, any>> = Partial<Record<typeof AREA_SELECT | typeof AREA_MORE, GetFieldLabels<Fields>>>

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type CardAreas<Fields extends ListFields<any, any>, Length extends number> = (readonly (GetFieldLabels<Fields> | typeof AREA_SELECT | typeof AREA_MORE | '.')[] & { length: Length })[]

type GridColFixed = 'auto' | `${ number }rem`
type GridColValue = GridColFixed | `${ number }fr`
export type GridCol = GridColValue | `minmax(${ GridColFixed }, ${ GridColValue })`

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type ListConfig<Fields extends ListFields<any, any>> = {
  fields: FieldConfigMap<Fields>
  mode: ListMode
}

export type CardActionParams<Data> = {
  item: Data
  setter: (value: Data) => void
  scope: UniformScope<Data> | undefined
}

export type FilterProps<QueryParams> = {
  scope: UniformScope<QueryParams>
  global: boolean
  readonly: boolean
}

export type FilterMeta<QueryParams> = {
  fields?: Array<keyof QueryParams>
  title?: string | ((queryParams: QueryParams) => string)
  icon?: SVGComponent | ((queryParams: QueryParams) => SVGComponent)
  hidden?: boolean | ((queryParams: QueryParams) => boolean)
  /** Picked values for the filter chip, such as option titles. Without it, the chip shows how many values are picked. */
  summary?: (queryParams: QueryParams) => string | string[] | undefined
  /**
   * Renders the picked values inline, for values that need loading, such as the names of picked IDs. Takes over from
   * `summary` and renders while any of `fields` is set. Render the values with WListFilterValues.
   */
  summaryComponent?: Component<FilterSummaryProps<QueryParams>>
}

export type FilterSummaryProps<QueryParams> = {
  queryParams: QueryParams
  /** How many values to name before a "+N" badge. All of them when unset. */
  limit?: number
}

export type FilterEmits = {
  (e: 'close'): void
}

export type FilterComponent<QueryParams> = ListFieldExport<Component<FilterProps<QueryParams>>, FilterMeta<QueryParams>> | [
  ListFieldExport<Component<FilterProps<QueryParams>>, FilterMeta<QueryParams>>,
  {[Key in string]?: Key extends keyof Pick<FilterProps<QueryParams>, 'scope'>
      ? never
      : Key extends keyof FilterProps<QueryParams>
      ? FilterProps<QueryParams>[Key]
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      : any
  },
]
