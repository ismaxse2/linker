// For more info, see https://github.com/storybookjs/eslint-plugin-storybook#configuration-flat-config-format
import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';
import prettier from 'eslint-config-prettier/flat';
import simpleImportSort from 'eslint-plugin-simple-import-sort';
import storybook from 'eslint-plugin-storybook';

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    plugins: {
      'simple-import-sort': simpleImportSort,
    },

    linterOptions: {
      reportUnusedDisableDirectives: 'warn',
    },

    rules: {
      'no-console': ['warn', { allow: ['warn', 'error'] }],
      'no-debugger': 'error',
      'no-var': 'error',
      'prefer-const': 'warn',
      eqeqeq: ['error', 'always'],
      curly: ['warn', 'all'],

      '@typescript-eslint/no-unused-vars': [
        'warn',
        {
          argsIgnorePattern: '^_',
          varsIgnorePattern: '^_',
          caughtErrorsIgnorePattern: '^_',
        },
      ],

      'simple-import-sort/imports': [
        'warn',
        {
          groups: [
            // Imports with side effects.
            ['^\\u0000'],

            // Node.js built-in modules.
            ['^node:'],

            // React, Next.js and external packages.
            ['^react$', '^react/', '^next', '^@?\\w'],

            // Internal project layers.
            [
              '^@/app(/.*|$)',
              '^@/widgets(/.*|$)',
              '^@/features(/.*|$)',
              '^@/entities(/.*|$)',
              '^@/shared(/.*|$)',
            ],

            // Parent directory imports.
            ['^\\.\\.(?!/?$)', '^\\.\\./?$'],

            // Same-directory imports.
            ['^\\./(?=.*/)(?!/?$)', '^\\.(?!/?$)', '^\\./?$'],
          ],
        },
      ],

      'simple-import-sort/exports': 'warn',
    },
  }, // Disables ESLint rules that conflict with Prettier.
  prettier,
  globalIgnores([
    '.next/**',
    'out/**',
    'build/**',
    'coverage/**',
    'storybook-static/**',
    'node_modules/**',
    'next-env.d.ts',
    'public/sitemap.xml',
    'public/robots.txt',
  ]),
  ...storybook.configs['flat/recommended'],
]);

export default eslintConfig;
