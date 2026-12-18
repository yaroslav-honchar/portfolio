import { readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

import stylistic from '@stylistic/eslint-plugin'
import nextVitals from 'eslint-config-next/core-web-vitals'
import nextTs from 'eslint-config-next/typescript'
import perfectionist from 'eslint-plugin-perfectionist'

const codeStyleRules = {
  'func-style': ['error', 'expression'],
  'react/function-component-definition': [
    'error',
    { namedComponents: 'arrow-function', unnamedComponents: 'arrow-function' },
  ],
  '@typescript-eslint/consistent-type-definitions': ['error', 'type'],
  '@typescript-eslint/consistent-type-imports': [
    'error',
    { prefer: 'type-imports', fixStyle: 'inline-type-imports' },
  ],
  'no-restricted-syntax': [
    'error',
    {
      selector: 'ImportNamespaceSpecifier',
      message: 'Import by name: `import { name } from …`, never `import * as`.',
    },
    {
      selector:
        'ImportDeclaration[source.value=/^(?!\\.|@\\u002F|next$|next\\u002F)/] > ImportDefaultSpecifier',
      message: 'Libraries (and node: builtins) are imported by name: `import { name } from …`, not by default.',
    },
  ],
  '@stylistic/padding-line-between-statements': [
    'error',
    { blankLine: 'always', prev: ['const', 'let'], next: '*' },
    { blankLine: 'any', prev: ['const', 'let'], next: ['const', 'let'] },
    { blankLine: 'always', prev: '*', next: ['block-like', 'multiline-block-like'] },
    { blankLine: 'always', prev: ['block-like', 'multiline-block-like'], next: '*' },
  ],
  '@stylistic/quotes': ['error', 'single', { avoidEscape: true, allowTemplateLiterals: 'always' }],
  '@stylistic/semi': ['error', 'never'],
  'perfectionist/sort-imports': ['error', { type: 'natural', order: 'asc', ignoreCase: true, newlinesBetween: 1 }],
}

const root = fileURLToPath(new URL('.', import.meta.url))
const shared = ['lib', 'hooks', 'utils', 'config', 'content', 'contracts']
const dirsIn = (path) =>
  readdirSync(`${root}${path}`, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map(({ name }) => `${path}/${name}`)
const outside = (folder) => {
  const parts = folder.split('/')
  const paths = ['./tests']

  for (let depth = 1; depth < parts.length; depth += 1) {
    const parent = parts.slice(0, depth).join('/')

    for (const name of readdirSync(`${root}${parent}`)) if (name !== parts[depth]) paths.push(`./${parent}/${name}`)
  }

  return paths
}
const indexed = (roots) =>
  roots.flatMap((path) =>
    readdirSync(`${root}${path}`, { recursive: true, withFileTypes: true })
      .filter((entry) => entry.isFile() && entry.name === 'index.ts')
      .map(({ parentPath }) => parentPath.slice(root.length)),
  )
const widgets = dirsIn('src/widgets')
const leftOf = {
  widgets: ['app'],
  components: ['app', 'widgets'],
  ui: ['app', 'widgets', 'components'],
}
const layerZones = [
  ...Object.entries(leftOf).map(([layer, left]) => ({ target: `./src/${layer}`, from: left.map((name) => `./src/${name}`) })),
  { target: shared.map((name) => `./src/${name}`), from: ['app', 'widgets', 'components', 'ui'].map((name) => `./src/${name}`) },
].map((zone) => ({ ...zone, message: 'A layer never imports a layer to its left (structure.md → Import direction).' }))
const widgetZones = widgets.map((widget) => ({
  target: `./${widget}`,
  from: widgets.filter((other) => other !== widget).map((other) => `./${other}`),
  message: 'A widget never imports another widget (structure.md → Import direction).',
}))
const apiZone = {
  target: outside('src/app/api'),
  from: './src/app/api',
  message: 'Only the server module itself imports src/app/api/ (structure.md → Import direction).',
}
const entryRoots = ['src/widgets', 'src/components', 'src/ui', 'src/lib']
const entryFolders = [
  ...new Set([...widgets, ...dirsIn('src/components'), ...dirsIn('src/ui'), 'src/content', ...indexed(entryRoots)]),
]
const entryZones = entryFolders.map((folder) => ({
  target: outside(folder),
  from: `./${folder}`,
  except: [
    './index.ts',
    ...entryFolders.filter((nested) => nested.startsWith(`${folder}/`)).map((nested) => `./${nested.slice(folder.length + 1)}`),
  ],
  message: `From outside ${folder}/, import only its public entry: its index.ts (structure.md → Import direction).`,
}))

const config = [
  ...nextVitals,
  ...nextTs,
  { ignores: ['.next/**', '.work/**', 'out/**', 'next-env.d.ts'] },
  {
    files: ['**/*.{ts,tsx}'],
    plugins: { '@stylistic': stylistic, perfectionist },
    rules: codeStyleRules,
  },
  {
    files: ['src/**/*.{ts,tsx}', 'tests/**/*.{ts,tsx}'],
    rules: {
      'import/no-restricted-paths': [
        'error',
        { basePath: root, zones: [...layerZones, ...widgetZones, apiZone, ...entryZones] },
      ],
    },
  },
]

export default config
