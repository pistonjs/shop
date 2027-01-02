import js from '@eslint/js'
import tseslint from 'typescript-eslint'

export default [
  {
    ignores: ['dist/**', '.piston/**', '.cloudflare/**', '.wrangler/**'],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    // Piston autoloads application classes, views and framework names, so they
    // are used without imports. TypeScript checks every name through
    // .piston/names.ts. If you add eslint-plugin-react later, also turn off
    // react/jsx-no-undef for app/views/**/*.tsx.
    files: ['{app,config,db,test}/**/*.{ts,tsx}'],
    languageOptions: { parserOptions: { projectService: true } },
    rules: {
      'no-undef': 'off',
      // A forgotten await can skip a permission check or lose an error.
      '@typescript-eslint/no-floating-promises': 'error',
    },
  },
]
