import obsidianmd from 'eslint-plugin-obsidianmd';
import { DEFAULT_BRANDS } from 'eslint-plugin-obsidianmd/dist/lib/rules/ui/brands.js';
import globals from 'globals';
import { globalIgnores, defineConfig } from 'eslint/config';

export default defineConfig(
	globalIgnores([
		'node_modules',
		'dist',
		'esbuild.config.mjs',
		'version-bump.mjs',
		'versions.json',
		'main.js',
		'package.json',
		'package-lock.json',
		'tsconfig.json',
		// The player page's scripts and the art tables: plain page scripts,
		// served as they are (docs/technical-manual.md §6).
		'assets',
		'test/fixtures',
		'test-vault',
		// The QA copy of the dev vault (scripts/launchObsidian.ps1).
		'.dev',
		'scripts',
		'vitest.config.ts',
		// A stand-in for Obsidian itself (test only), not plugin code.
		'test/mocks',
	]),
	{
		languageOptions: {
			globals: {
				...globals.browser,
			},
			parserOptions: {
				projectService: {
					allowDefaultProject: ['eslint.config.mts', 'manifest.json'],
				},
				tsconfigRootDir: import.meta.dirname,
				extraFileExtensions: ['.json'],
			},
		},
	},
	...obsidianmd.configs.recommended,
	{
		// The product name keeps its casing (as the recommended config, plus it).
		rules: {
			'obsidianmd/ui/sentence-case': ['warn', { enforceCamelCaseLower: true, brands: [...DEFAULT_BRANDS, 'HexLore'] }],
		},
	},
	{
		// Tests run under node, never inside Obsidian.
		files: ['test/**/*.ts'],
		rules: {
			'obsidianmd/no-nodejs-modules': 'off',
			'obsidianmd/prefer-window-timers': 'off',
			'obsidianmd/no-global-this': 'off',
		},
	},
);
