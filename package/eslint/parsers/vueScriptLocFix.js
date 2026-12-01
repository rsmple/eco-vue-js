// Works around a vue-eslint-parser bug: with both `<script>` and `<script setup>`,
// it parses the two blocks as one merged virtual script and shifts each node back to
// its SFC offset, but only recomputes `loc` when that shift is non-zero. A node whose
// virtual offset equals its real offset keeps a `loc` measured against the virtual
// code, so line numbers are wrong (`range` is always right). Rules that compare lines,
// like `import-x/order` newlines-between, then misreport and their fixes are unstable.
// Recomputing `loc` from `range` for the script AST restores correct positions.

const LINEBREAK = /\r\n|[\r\n\u2028\u2029]/g
const SCRIPT_SETUP = /<script\b[^>]*\bsetup\b/i
const SCRIPT = /<script\b/gi

const getLineStarts = code => {
  const starts = [0]
  for (const match of code.matchAll(LINEBREAK)) starts.push(match.index + match[0].length)
  return starts
}

const createLocator = code => {
  const starts = getLineStarts(code)

  return index => {
    let low = 0
    let high = starts.length - 1

    while (low < high) {
      const mid = (low + high + 1) >> 1
      if (starts[mid] <= index) low = mid
      else high = mid - 1
    }

    return {line: low + 1, column: index - starts[low]}
  }
}

const fixLoc = (item, locate) => {
  if (!item?.range || !item.loc) return
  item.loc = {start: locate(item.range[0]), end: locate(item.range[1])}
}

const fixNodes = (root, visitorKeys, locate) => {
  const seen = new Set()
  const stack = [root]

  while (stack.length) {
    const node = stack.pop()
    if (!node || typeof node.type !== 'string' || seen.has(node)) continue
    seen.add(node)
    fixLoc(node, locate)

    for (const key of visitorKeys[node.type] ?? []) {
      const child = node[key]
      if (Array.isArray(child)) stack.push(...child)
      else if (child) stack.push(child)
    }
  }
}

const hasScriptAndScriptSetup = code => SCRIPT_SETUP.test(code) && (code.match(SCRIPT)?.length ?? 0) > 1

export const withVueScriptLocFix = parser => ({
  meta: {
    name: 'eco-vue-js/vue-script-loc-fix',
    version: parser.meta?.version ?? '0.0.0',
  },
  parseForESLint(code, options) {
    const result = parser.parseForESLint(code, options)

    if (hasScriptAndScriptSetup(code) && result.visitorKeys) {
      const locate = createLocator(code)
      const ast = result.ast
      const templateBody = ast.templateBody

      ast.templateBody = undefined
      fixNodes(ast, result.visitorKeys, locate)
      ast.templateBody = templateBody

      for (const token of ast.tokens ?? []) fixLoc(token, locate)
      for (const comment of ast.comments ?? []) fixLoc(comment, locate)
    }

    return result
  },
})

export const applyVueScriptLocFix = configs => configs.map(config => {
  const parser = config.languageOptions?.parser
  if (!parser?.parseForESLint || parser.meta?.name !== 'vue-eslint-parser') return config

  return {...config, languageOptions: {...config.languageOptions, parser: withVueScriptLocFix(parser)}}
})
