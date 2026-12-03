/* eslint-disable no-console */
import ts from 'typescript'

import fs from 'fs/promises'
import path from 'path'

/** `runtime`: a `types.ts` that also exports values (constants), so its subpath resolves to the built `.js` at runtime. */
type ComponentPath = {name: string, path: string, runtime?: boolean}

const PATH_BASE = 'src'
const PATH_ICONS = 'assets/icons'
const PATH_COMPONENTS = 'components'
const PATH_UTILS = 'utils'
const PATH_PACKAGE = 'package/package.json'
const PATH_MAIN = 'main.ts'
const PATH_IMPORTS_MAP = 'package/eslint/imports.json'
const PACKAGE_NAME = 'eco-vue-js'

const getIconPaths = () => {
  return fs
    .readdir(path.resolve(PATH_BASE, PATH_ICONS))
    .then(files => files
      .filter(name => name.startsWith('Icon') && name.endsWith('.svg'))
      .map(name => ({name: name.slice(0, -4), path: path.join(PATH_ICONS, name)})),
    )
}

const getComponentPaths = (root: string) => {
  return fs
    .readdir(path.resolve(PATH_BASE, PATH_COMPONENTS, root))
    .then(async files => {
      const typesSource = files.includes('types.ts') ? await fs.readFile(path.resolve(PATH_BASE, PATH_COMPONENTS, root, 'types.ts'), 'utf8') : ''

      return files.reduce<ComponentPath[]>((result, name) => {
        if (name.startsWith('W') && name.endsWith('.vue')) {
          result.push({
            name: name.slice(0, -4),
            path: path.join(PATH_COMPONENTS, root, name),
          })
        }

        if (name === 'types.ts') {
          result.push({
            name: name.slice(0, -3),
            path: path.join(PATH_COMPONENTS, root, name.slice(0, -3) + '.d.ts'),
            runtime: /^export (const|function|class) /m.test(typesSource),
          })
        }

        return result
      }, [])
    })
}

const getComponentsList = async () => (await Promise.all(
  (await fs.readdir(path.resolve(PATH_BASE, PATH_COMPONENTS))).map(getComponentPaths),
)).flat(1) satisfies ComponentPath[]

const getVuePlugin = (list: ComponentPath[]) => {
  const result = list
    .map(item => `    app.component('${ item.name }', ${ item.name })`)
    .join('\n')
  
  return `export default {\n  // eslint-disable-next-line @typescript-eslint/no-explicit-any\n  install: (app: App | any) => {\n${ result }\n  },\n}`
}

const getExports = (list: ComponentPath[]) => {
  const result = list
    .map(item => `  ${ item.name }`)
    .join(',\n')

  return `export {\n${ result },\n}`
}

const getUtils = () => {
  return fs
    .readdir(path.resolve(PATH_BASE, PATH_UTILS))
    .then(files => files.map(name => ({
      name: name.slice(0, -4),
      path: path.join(PATH_UTILS, name),
    })))
}

const getPackageExports = (list: ComponentPath[]) => {
  const result: Record<string, {types?: string, import: string, require?: string, style?: string}> = {
    '.': {
      import: './dist/main.js',
    },
    './dist/types/global.d.ts': {
      import: './dist/types/global.d.ts',
    },
    './dist/types/types.d.ts': {
      import: './dist/types/types.d.ts',
    },
    './tailwind-base': {
      import: './tailwind-base/index.ts',
      require: './tailwind-base/index.ts',
    },
    './tailwind-base/*.css': {
      style: './tailwind-base/*.css',
      import: './tailwind-base/*.css',
      require: './tailwind-base/*.css',
    },
    './tailwind-base/*.js': {
      import: './tailwind-base/*.ts',
      require: './tailwind-base/*.ts',
    },
    './eslint/plugin': {
      import: './eslint/plugin.js',
    },
    './dist/assets/icons/*': {
      import: './dist/assets/icons/*.js',
    },
  }

  list.forEach(item => {
    const distPath = `./dist/${ item.path }`

    if (item.path.endsWith('.d.ts')) {
      result[distPath.slice(0, -5)] = item.runtime ? {types: distPath, import: distPath.slice(0, -5) + '.js'} : {import: distPath}
    } else if (item.path.endsWith('.ts')) {
      result[distPath.slice(0, -3)] = {import: distPath.slice(0, -3) + '.js'}
    } else {
      result[distPath] = {import: distPath + '.js'}
    }
  })

  return result
}

const writePackageExports = async (list: ComponentPath[]) => {
  const obj = await fs.readFile('package.json', 'utf8').then(JSON.parse)

  delete obj.devDependencies
  delete obj.scripts

  obj.exports = getPackageExports(list)

  fs.writeFile(PATH_PACKAGE, JSON.stringify(obj, null, 2) + '\n', 'utf8')
}

/** Every export each module declares, including `export *` re-exports, resolved by the type checker. */
const getModuleExports = (files: string[]) => {
  const config = ts.getParsedCommandLineOfConfigFile('tsconfig.vue.json', {}, {...ts.sys, onUnRecoverableConfigFileDiagnostic: () => {}})
  const program = ts.createProgram(files, {...config?.options, noEmit: true})
  const checker = program.getTypeChecker()

  return files.map(file => {
    const sourceFile = program.getSourceFile(file)
    const symbol = sourceFile && checker.getSymbolAtLocation(sourceFile)

    return {file, names: symbol ? checker.getExportsOfModule(symbol).map(item => item.name) : []}
  })
}

type ImportsMapEntry = {path: string, default?: true} | {paths: string[]}

/**
 * Public name -> the subpath it must be imported from, read by the `ui-kit-imports` eslint rule.
 * Components and icons are default exports of their own module; util and component-types names are named exports.
 * A name exported by several modules gets `paths`, so the rule accepts any of them and never guesses.
 */
const writeImportsMap = async (componentsList: ComponentPath[], iconsList: ComponentPath[], utilsList: ComponentPath[]) => {
  const result: Record<string, ImportsMapEntry> = {}

  const addNamed = (name: string, importPath: string) => {
    const current = result[name]

    if (!current) result[name] = {path: importPath}
    else if ('paths' in current) current.paths.push(importPath)
    else if (!current.default && current.path !== importPath) result[name] = {paths: [current.path, importPath]}
  }

  componentsList
    .filter(item => item.name !== 'types')
    .forEach(item => result[item.name] = {path: `${ PACKAGE_NAME }/dist/${ item.path }`, default: true})

  iconsList.forEach(item => result[item.name] = {path: `${ PACKAGE_NAME }/dist/${ PATH_ICONS }/${ item.name }`, default: true})

  const namedModules = [
    ...utilsList.map(item => item.path),
    ...componentsList.filter(item => item.name === 'types').map(item => item.path.replace(/\.d\.ts$/, '.ts')),
  ]

  getModuleExports(namedModules.map(item => path.resolve(PATH_BASE, item))).forEach(({file, names}) => {
    const importPath = `${ PACKAGE_NAME }/dist/${ path.relative(path.resolve(PATH_BASE), file).replace(/\.ts$/, '') }`

    names.forEach(name => addNamed(name, importPath))
  })

  const sorted = Object.fromEntries(Object.entries(result).sort(([a], [b]) => a.localeCompare(b)))

  await fs.writeFile(PATH_IMPORTS_MAP, JSON.stringify(sorted, null, 2) + '\n', 'utf8')
}

export const writeImports = async () => {
  const start = performance.now()

  const utilsList = await getUtils()
  const componentsList = await getComponentsList()
  const componentsListNoTypes = componentsList.filter(item => item.name !== 'types')
  const iconsList = await getIconPaths()

  const result =`import type {App} from 'vue'

${ componentsListNoTypes.map(item => `import ${ item.name } from '@/${ item.path }'`).join('\n') }

${ utilsList.map(item => `export * from '@/${ item.path }'`).join('\n') }

${ iconsList.map(item => `export {default as ${ item.name }} from '@/${ item.path }?component'`).join('\n') }

${ getVuePlugin(componentsListNoTypes) }

${ getExports(componentsListNoTypes) }
`

  const pathMain = path.resolve(PATH_BASE, PATH_MAIN)

  const content = (await fs.readFile(pathMain).catch(() => '')).toString()

  if (content === result) console.log('Main is up to date')
  else await fs.writeFile(pathMain, result, 'utf8')

  await writePackageExports([...utilsList, ...componentsList])
  await writeImportsMap(componentsList, iconsList, utilsList)
   
  console.log(`Successfully written: ${ (performance.now() - start) / 1000 }s`)
}
