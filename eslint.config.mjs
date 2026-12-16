import js from '@eslint/js'
import {defineConfig} from 'eslint/config'
import tseslint from 'typescript-eslint'
import angular from 'angular-eslint'

export default defineConfig(
    {ignores: ['src/environments/environment.ts', 'src/environments/environment.prod.ts']},
    {
        files: ['src/**/*.ts'],
        extends: [js.configs.recommended, tseslint.configs.base, tseslint.configs.eslintRecommended],
        languageOptions: {parserOptions: {project: ['tsconfig.app.json', 'tsconfig.spec.json']}},
        plugins: {'@angular-eslint': angular.tsPlugin},
        processor: angular.processInlineTemplates,
        rules: {
            'no-unused-vars': 'off',
            '@typescript-eslint/no-unused-vars': ['error', {argsIgnorePattern: '^_'}],
            '@typescript-eslint/ban-ts-comment': 'error',
            '@typescript-eslint/no-floating-promises': 'error',
            '@typescript-eslint/no-misused-promises': 'error',
            '@angular-eslint/contextual-lifecycle': 'error',
            '@angular-eslint/no-empty-lifecycle-method': 'error',
            '@angular-eslint/no-output-native': 'error',
            '@angular-eslint/prefer-inject': 'error',
            '@angular-eslint/prefer-standalone': 'error',
            '@angular-eslint/prefer-on-push-component-change-detection': 'error'
        }
    },
    {files: ['src/**/*.html'], extends: [angular.configs.templateRecommended]}
)
