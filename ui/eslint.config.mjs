import stylistic from '@stylistic/eslint-plugin';
import unusedImports from 'eslint-plugin-unused-imports';
import tseslint from 'typescript-eslint';

export default [
    { ignores: ['**/dist/**', '**/storage/**'] },
    {
        files: ['**/*.{ts,tsx}'],
        languageOptions: { parser: tseslint.parser },
        plugins: {
            '@stylistic': stylistic,
            'unused-imports': unusedImports,
        },
        rules: {
            '@stylistic/semi': ['error', 'always'],
            '@stylistic/quotes': ['error', 'single', { avoidEscape: true }],
            '@stylistic/indent': ['error', 4, { SwitchCase: 1 }],
            '@stylistic/comma-dangle': ['error', 'always-multiline'],
            '@stylistic/list-style': 'error',
            '@stylistic/jsx-quotes': ['error', 'prefer-double'],
            '@stylistic/jsx-curly-brace-presence': ['error', { props: 'never', children: 'never' }],
            '@stylistic/jsx-curly-spacing': ['error', 'never'],
            '@stylistic/jsx-equals-spacing': ['error', 'never'],
            '@stylistic/jsx-tag-spacing': [
                'error',
                {
                    closingSlash: 'never',
                    beforeSelfClosing: 'always',
                    afterOpening: 'never',
                    beforeClosing: 'never',
                },
            ],
            '@stylistic/jsx-indent-props': ['error', 4],
            '@stylistic/jsx-first-prop-new-line': ['error', 'multiline'],
            '@stylistic/jsx-max-props-per-line': ['error', { maximum: { single: 3, multi: 1 } }],
            '@stylistic/jsx-newline': 'error',
            '@stylistic/jsx-one-expression-per-line': ['error', { allow: 'single-child' }],
            '@stylistic/jsx-closing-bracket-location': ['error', 'line-aligned'],
            '@stylistic/jsx-closing-tag-location': 'error',
            '@stylistic/jsx-wrap-multilines': [
                'error',
                {
                    declaration: 'parens-new-line',
                    assignment: 'parens-new-line',
                    return: 'parens-new-line',
                    arrow: 'parens-new-line',
                    condition: 'parens-new-line',
                    logical: 'parens-new-line',
                    prop: 'ignore',
                },
            ],
            'unused-imports/no-unused-imports': 'error',
            'no-console': ['error', { allow: ['warn', 'error'] }],
            eqeqeq: ['error', 'always'],
            'no-restricted-imports': ['error', {
                patterns: [{ regex: '^\\.{1,2}/', message: 'Use @/ or @/ui/ for local imports.' }],
            }],
        },
    },
    {
        basePath: import.meta.dirname,
        files: ['src/**/*.{ts,tsx}', 'vite.config.ts'],
        rules: {
            curly: ['error', 'all'],
            '@stylistic/brace-style': ['error', '1tbs'],
            '@stylistic/no-trailing-spaces': 'error',
            '@stylistic/padding-line-between-statements': [
                'error',
                { blankLine: 'always', prev: '*', next: ['if', 'return'] },
                { blankLine: 'always', prev: 'if', next: '*' },
            ],
        },
    },
];
