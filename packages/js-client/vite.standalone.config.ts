import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

/**
 * The script tag build: `dist/blockkit.js` has Lit bundled in and registers both elements on load,
 * so a page only needs `<script type="module" src=".../blockkit.js">`.
 */
export default defineConfig({
	build: {
		outDir: 'dist',
		emptyOutDir: false,
		minify: true,
		lib: {
			entry: fileURLToPath(new URL('./src/index.ts', import.meta.url)),
			formats: ['es'],
			fileName: () => {
				return 'blockkit.js'
			},
		},
	},
})
