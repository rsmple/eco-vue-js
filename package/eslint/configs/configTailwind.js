import tailwind from 'eslint-plugin-tailwindcss'

const DEFAULT_CSS_CONFIG_PATH = 'src/assets/styles/styles.css'

export default (config = {}) => [
  {
    files: config.astro ? ['**/*.{ts,js,vue,astro}'] : ['**/*.{ts,js,vue}'],
    plugins: {tailwindcss: tailwind},
    settings: {
      tailwindcss: {
        // replaces the plugin default, so the default attributes must be listed too
        attributes: [
          'class',
          'className',
          'ngClass',
          '@apply',
          'enter-active-class',
          'leave-active-class',
        ],
        cssConfigPath: config.cssConfigPath ?? DEFAULT_CSS_CONFIG_PATH,
      },
    },
    rules: {
      ...tailwind.configs.recommended.rules,

      'tailwindcss/no-custom-classname': 'off',
      'tailwindcss/enforces-negative-arbitrary-values': 'off',
      'tailwindcss/classnames-order': 'off',
      // suggests bare decimals (`leading-1.1`, `scale-1.02`) that tailwind does not generate; `enforces-canonical-classname` covers the valid cases
      'tailwindcss/no-unnecessary-arbitrary-value': 'off',
    },
  },
]
