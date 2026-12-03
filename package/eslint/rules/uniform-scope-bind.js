/**
 * The scope of the default slot of WUniform is passed to the nested WUniform whole, with `v-bind="scope"`. Its methods
 * and states are read from it when used, so spreading it or binding it onto another component passes only its plain
 * values: the component gets no `updateModelValue`, `hasChanges` and the like.
 */

const DEFAULT_COMPONENTS = ['WUniform']

const isSlotDirective = attribute => attribute.directive && attribute.key.name.name === 'slot'

const isDefaultSlot = attribute => !attribute.key.argument || attribute.key.argument.name === 'default'

const elementName = element => element.rawName ?? element.name

/** The names the default slot of the element gives its scope, when it is a WUniform. */
const scopeNamesOf = (slotElement, slotAttribute) => {
  if (!isDefaultSlot(slotAttribute)) return []

  const param = slotAttribute.value?.expression?.params?.[0]

  return param?.type === 'Identifier' ? [param.name] : []
}

/** The names of the WUniform form scopes visible at the node. */
const formScopeNames = (node, components) => {
  const names = new Set()

  for (let item = node.parent; item; item = item.parent) {
    if (item.type !== 'VElement') continue

    const slotAttribute = item.startTag.attributes.find(isSlotDirective)

    if (!slotAttribute) continue

    // `v-slot` on the component itself, or on a `<template>` right inside it.
    const owner = item.name === 'template' ? item.parent : item

    if (owner?.type === 'VElement' && components.includes(elementName(owner))) {
      for (const name of scopeNamesOf(owner, slotAttribute)) names.add(name)
    }
  }

  return names
}

const enclosingElement = node => {
  for (let item = node.parent; item; item = item.parent) {
    if (item.type === 'VElement') return item
  }

  return undefined
}

export default {
  meta: {
    type: 'problem',
    docs: {
      description: 'Pass the scope of WUniform only whole, with `v-bind="scope"`, to a nested WUniform',
      recommended: true,
    },
    schema: [
      {
        type: 'object',
        properties: {
          components: {type: 'array', items: {type: 'string'}},
        },
        additionalProperties: false,
      },
    ],
    messages: {
      spread: 'Do not spread the scope of WUniform: it loses its methods and states. Bind it whole with `v-bind="{{name}}"` and set the props to change after it, e.g. `:async="false"`.',
      otherComponent: 'The scope of WUniform is only for a nested WUniform: `v-bind` passes only its plain values. Pass the props {{component}} needs one by one.',
    },
  },

  create(context) {
    const components = context.options[0]?.components ?? DEFAULT_COMPONENTS
    const parserServices = context.sourceCode.parserServices

    if (!parserServices?.defineTemplateBodyVisitor) return {}

    return parserServices.defineTemplateBodyVisitor({
      'SpreadElement, ExperimentalSpreadProperty'(node) {
        if (node.argument.type !== 'Identifier') return
        if (!formScopeNames(node, components).has(node.argument.name)) return

        context.report({node, messageId: 'spread', data: {name: node.argument.name}})
      },

      'VAttribute[directive=true][key.name.name="bind"][key.argument=null]'(node) {
        const expression = node.value?.expression

        if (expression?.type !== 'Identifier') return
        if (!formScopeNames(node, components).has(expression.name)) return

        const element = enclosingElement(node)

        if (!element || components.includes(elementName(element))) return

        context.report({node, messageId: 'otherComponent', data: {component: elementName(element)}})
      },
    })
  },
}
