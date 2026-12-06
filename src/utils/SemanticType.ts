import {type VNode, reactive} from 'vue'

/**
 * The semantic types' keys. An app adds its own by augmenting this interface; each one reads as the tone of the same
 * name in kebab case, `SemanticType.KIND_FERN` → `'kind-fern'` → `tone-kind-fern`:
 *
 * ```ts
 * declare module 'eco-vue-js/dist/utils/SemanticType' {
 *   interface SemanticTypeKeys {
 *     KIND_FERN: true
 *   }
 * }
 * ```
 *
 * Tailwind generates only the class names it finds in full, so list the tones next to their colors:
 * `@source inline("tone-kind-{fern,moss}");`.
 */
export interface SemanticTypeKeys {
  PRIMARY: true
  SECONDARY: true
  NEGATIVE: true
  POSITIVE: true
  WARNING: true
  INFO: true
}

type KebabCase<S extends string> = S extends `${ infer Head }_${ infer Tail }` ? `${ Lowercase<Head> }-${ KebabCase<Tail> }` : Lowercase<S>

type SemanticTypeValues = {readonly [K in keyof SemanticTypeKeys & string]: KebabCase<K>}

export type SemanticType = SemanticTypeValues[keyof SemanticTypeValues]

type BuiltInSemanticType = 'primary' | 'secondary' | 'negative' | 'positive' | 'warning' | 'info'

const builtInSemanticTypes = {
  PRIMARY: 'primary',
  SECONDARY: 'secondary',
  NEGATIVE: 'negative',
  POSITIVE: 'positive',
  WARNING: 'warning',
  INFO: 'info',
} as const satisfies Record<string, BuiltInSemanticType>

const SEMANTIC_TYPE_KEY = /^[A-Z][A-Z0-9]*(?:_[A-Z0-9]+)*$/

export const SemanticType = new Proxy(builtInSemanticTypes, {
  get(target, key, receiver) {
    if (typeof key === 'string' && !(key in target) && SEMANTIC_TYPE_KEY.test(key)) return key.toLowerCase().replaceAll('_', '-')

    return Reflect.get(target, key, receiver)
  },
}) as unknown as SemanticTypeValues

/**
 * A class map with an entry per built-in semantic type; any other semantic type gets `recipe(type)`. Entries set later
 * (`setSemanticType…Map`) win over the recipe.
 */
export const createSemanticTypeMap = <T>(
  entries: Record<BuiltInSemanticType, T>,
  recipe: (type: string) => T,
): Record<SemanticType, T> => {
  const map = reactive(entries) as Record<string, T>

  return new Proxy(map, {
    get(target, key, receiver) {
      if (typeof key === 'string' && !(key in target)) return recipe(key)

      return Reflect.get(target, key, receiver)
    },
  }) as Record<SemanticType, T>
}

const semanticTypeConfig = createSemanticTypeMap({
  [SemanticType.PRIMARY]: 'tone-primary surface-fill',
  [SemanticType.SECONDARY]: 'bg-surface text-accent',
  [SemanticType.NEGATIVE]: 'tone-negative surface-fill',
  [SemanticType.POSITIVE]: 'tone-positive surface-fill',
  [SemanticType.WARNING]: 'tone-warning surface-fill',
  [SemanticType.INFO]: 'tone-info surface-fill',
}, type => `tone-${ type } surface-fill`)

export const useSemanticTypeBackgroundMap = () => {
  return semanticTypeConfig
}

export const setSemanticTypeBackgroundMap = (value: Partial<Record<SemanticType, string>>) => {
  Object.assign(semanticTypeConfig, value)
}

const semanticTypeChipMap = createSemanticTypeMap({
  [SemanticType.PRIMARY]: 'tone-primary surface-fill',
  [SemanticType.SECONDARY]: 'bg-surface-inset text-accent',
  [SemanticType.NEGATIVE]: 'tone-negative surface-fill',
  [SemanticType.POSITIVE]: 'tone-positive surface-fill',
  [SemanticType.WARNING]: 'tone-warning surface-fill',
  [SemanticType.INFO]: 'tone-info surface-fill',
}, type => `tone-${ type } surface-fill`)

export const useSemanticTypeChipMap = () => {
  return semanticTypeChipMap
}

export const setSemanticTypeChipMap = (value: Partial<Record<SemanticType, string>>) => {
  Object.assign(semanticTypeChipMap, value)
}

const semanticTypeChipSoftMap = createSemanticTypeMap({
  [SemanticType.PRIMARY]: 'tone-primary bg-tone-soft text-tone',
  [SemanticType.SECONDARY]: 'bg-surface-muted text-accent',
  [SemanticType.NEGATIVE]: 'tone-negative bg-tone-soft text-tone',
  [SemanticType.POSITIVE]: 'tone-positive bg-tone-soft text-tone',
  [SemanticType.WARNING]: 'tone-warning bg-tone-soft text-tone',
  [SemanticType.INFO]: 'tone-info bg-tone-soft text-tone',
}, type => `tone-${ type } bg-tone-soft text-tone`)

export const useSemanticTypeChipSoftMap = () => {
  return semanticTypeChipSoftMap
}

export const setSemanticTypeChipSoftMap = (value: Partial<Record<SemanticType, string>>) => {
  Object.assign(semanticTypeChipSoftMap, value)
}

const semanticTypeBorderMap = createSemanticTypeMap({
  [SemanticType.PRIMARY]: 'tone-primary border-solid border-tone-fill',
  [SemanticType.SECONDARY]: 'border-solid border-line',
  [SemanticType.NEGATIVE]: 'tone-negative border-solid border-tone-fill',
  [SemanticType.POSITIVE]: 'tone-positive border-solid border-tone-fill',
  [SemanticType.WARNING]: 'tone-warning border-solid border-tone-fill',
  [SemanticType.INFO]: 'tone-info border-solid border-tone-fill',
}, type => `tone-${ type } border-solid border-tone-fill`)

export const useSemanticTypeBorderMap = () => {
  return semanticTypeBorderMap
}

export const setSemanticTypeBorderMap = (value: Partial<Record<SemanticType, string>>) => {
  Object.assign(semanticTypeBorderMap, value)
}

const semanticTypeTextStylesMap = createSemanticTypeMap({
  [SemanticType.PRIMARY]: 'tone-primary text-tone',
  [SemanticType.SECONDARY]: 'text-description',
  [SemanticType.NEGATIVE]: 'tone-negative text-tone',
  [SemanticType.POSITIVE]: 'tone-positive text-tone',
  [SemanticType.WARNING]: 'tone-warning text-tone',
  [SemanticType.INFO]: 'tone-info text-tone',
}, type => `tone-${ type } text-tone`)

export const useSemanticTypeTextMap = () => {
  return semanticTypeTextStylesMap
}

export const setSemanticTypeTextMap = (value: Partial<Record<SemanticType, string>>) => {
  Object.assign(semanticTypeTextStylesMap, value)
}

const semanticTypeBorderComponentMap = reactive<Partial<Record<SemanticType, VNode>>>({})

export const useSemanticTypeBorderComponentMap = () => {
  return semanticTypeBorderComponentMap
}

export const setSemanticTypeBorderComponentMap = (value: Partial<Record<SemanticType, VNode>>) => {
  Object.assign(semanticTypeBorderComponentMap, value)
}

const semanticTypeButtonBackgroundMap = reactive<Partial<Record<SemanticType, string | undefined>>>({})

export const useSemanticTypeButtonBackgroundMap = () => {
  return semanticTypeButtonBackgroundMap
}

export const setSemanticTypeButtonBackgroundMap = (value: Partial<Record<SemanticType, string>>) => {
  Object.assign(semanticTypeButtonBackgroundMap, value)
}
