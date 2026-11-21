import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

/**
 * The npm build: one ES module with `lit` left external, for bundler users. The standalone
 * script tag build is `vite.standalone.config.ts`.
 */
export default defineConfig({
	build: {
		outDir: 'dist',
		emptyOutDir: true,
		lib: {
			entry: fileURLToPath(new URL('./src/index.ts', import.meta.url)),
			formats: ['es'],
			fileName: () => {
				return 'index.js'
			},
		},
		rollupOptions: {
			external: [/^lit(\/.*)?$/, /^@lit\/.*/],
		},
	},
})
