import js from '@eslint/js';
import globals from 'globals';

export default [
  { ignores: ['dist', 'dist-standalone', 'site', 'playwright-report', 'test-results'] },
  js.configs.recommended,
  { files: ['src/**/*.js', 'web/*.js'], languageOptions: { globals: globals.browser } },
  { files: ['tests/**/*.js', 'tools/**/*.js', '*.js'], languageOptions: { globals: { ...globals.node, ...globals.browser } } },
];
