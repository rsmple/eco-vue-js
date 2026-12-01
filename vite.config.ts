import tailwindcss from '@tailwindcss/vite'
import vue from '@vitejs/plugin-vue'
import {type UserConfig, defineConfig} from 'vite'
import dts from 'vite-plugin-dts'

import {existsSync, renameSync, rmSync} from 'node:fs'
import {URL, fileURLToPath} from 'node:url'

import {writeDocs} from './build/docs-package.ts'
import {svgComponent} from './build/svg-component.ts'
import {writeImports} from './build/write-imports.ts'

await writeImports()
writeDocs()

const tempDir = 'package/dist-temp'
const finalDir = 'package/dist'
const mainPath = 'src/main.ts'

export default defineConfig(({mode}) => ({
  plugins: [
    dts({
      tsconfigPath: 'tsconfig.vue.json',
      entryRoot: 'src',
      copyDtsFiles: true,
    }),
    tailwindcss(),
    vue(),
    svgComponent(),
    {
      name: 'atomic-dist-swap',
      closeBundle() {
        if (mode !== 'development') return

        if (existsSync(tempDir)) {
          if (existsSync(finalDir)) {
            rmSync(finalDir, {recursive: true, force: true})
          }
          renameSync(tempDir, finalDir)
        }
      },
    },
    {
      name: 'remove-main',
      closeBundle() {
        if (mode === 'development') return
        if (existsSync(mainPath)) rmSync(mainPath)
      },
    },
  ],
  build: {
    target: 'esnext',
    minify: false,
    sourcemap: false,
    outDir: mode === 'development' ? 'package/dist-temp' : 'package/dist',
    lib: {
      entry: 'src/main.ts',
      name: 'ui-kit',
      formats: ['es'],
    },
    rollupOptions: {
      external: ['vue', 'vue-router', '@tanstack/vue-query'],
      output: {
        preserveModules: true,
        entryFileNames: (chunkInfo) => {
          const moduleId = chunkInfo.facadeModuleId ?? ''
          const name = chunkInfo.name.replace(/\.(vue|svg)$/, '')
          if (moduleId.endsWith('.vue')) return `${ name }.vue.js`
          const [, vueQuery] = moduleId.match(/\.vue\?(vue&type=.+?)(\.\w+)?$/) ?? []
          if (vueQuery) return `${ name }.vue_${ vueQuery.replace(/[&=]/g, '_') }.js`
          return `${ name }.js`
        },
        globals: {
          vue: 'Vue',
          'vue-router': 'VueRouter',
          '@tanstack/vue-query': 'VueQuery',
        },
      },
    },
    watch: mode === 'development' ? {} : null,
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
}) satisfies UserConfig)
