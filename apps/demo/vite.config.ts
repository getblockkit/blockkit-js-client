import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

/**
 * The demo imports the library from source, so editing a component reloads the page without
 * building the package first.
 */
export default defineConfig({
	resolve: {
		alias: {
			'@getblockkit/js-client': fileURLToPath(
				new URL('../../packages/js-client/src/index.ts', import.meta.url),
			),
		},
	},
})
