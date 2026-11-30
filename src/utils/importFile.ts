import {getCountText, getText} from '@/utils/texts'

export type ImportFileResult<Item> = {items: Item[], error?: undefined} | {items?: undefined, error: string}

const CSV_TYPES = ['text/csv', 'application/vnd.ms-excel']
const MARKDOWN_TYPES = ['text/markdown', 'text/x-markdown']

const hasExtension = (file: File, extensions: string[]): boolean => {
  const name = file.name.toLowerCase()

  return extensions.some(extension => name.endsWith(extension))
}

const looksLikeMarkdown = (text: string): boolean => /^\s*(#|\||- |\* |\d+\. )/.test(text)

const looksLikeCsv = (text: string): boolean => {
  const firstLine = text.trimStart().split(/\r?\n/, 1)[0] ?? ''

  return !/^[[{]/.test(firstLine) && firstLine.includes(',')
}

const parseJson = (text: string): {value: unknown} | undefined => {
  try {
    return {value: JSON.parse(text)}
  } catch {
    return undefined
  }
}

/**
 * Reads a file picked for importing a list exported as JSON, such as with a `WList` export.
 * Each item goes through `parseItem`, which returns `undefined` for an item that doesn't belong to the list.
 * Resolves with the items, or with a text that says what is wrong with the file: a CSV or Markdown export, not JSON, not a list, an empty list, or items of another list.
 */
export const readJsonListFile = async <Item>(file: File, parseItem: (value: unknown) => Item | undefined): Promise<ImportFileResult<Item>> => {
  if (CSV_TYPES.includes(file.type) || hasExtension(file, ['.csv'])) return {error: getText('importCsvFile')}
  if (MARKDOWN_TYPES.includes(file.type) || hasExtension(file, ['.md', '.markdown'])) return {error: getText('importMarkdownFile')}

  const text = await file.text()
  const parsed = parseJson(text)

  if (!parsed) {
    if (looksLikeMarkdown(text)) return {error: getText('importMarkdownFile')}
    if (looksLikeCsv(text)) return {error: getText('importCsvFile')}

    return {error: getText('importNotJson')}
  }

  if (!Array.isArray(parsed.value)) return {error: getText('importNotList')}
  if (parsed.value.length === 0) return {error: getText('importEmptyList')}

  const items = parsed.value.map(parseItem)
  const wrongCount = items.filter(item => item === undefined).length

  if (wrongCount !== 0) return {error: getCountText('importWrongItems', wrongCount)}

  return {items: items as Item[]}
}

/**
 * Builds a `parseItem` for `readJsonListFile` and `WListImport` from a model's parser and type guard.
 * Parsers that fill missing fields with defaults accept any object, so an item must also carry at least one of `signatureKeys`: keys that only this model has.
 */
export const makeImportItemParser = <Item extends object>(
  parse: (value: Partial<Item>) => Item,
  isItem: (value: unknown) => value is Item,
  signatureKeys: (keyof Item & string)[],
): ((value: unknown) => Item | undefined) => {
  return value => {
    if (!(value instanceof Object) || Array.isArray(value)) return undefined
    if (!signatureKeys.some(key => key in value)) return undefined

    const item = parse(value as Partial<Item>)

    return isItem(item) ? item : undefined
  }
}
