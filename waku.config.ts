import { defineConfig } from 'waku/config'
import cloudflare from '@hiogawa/node-loader-cloudflare/vite'
import tailwindcss from '@tailwindcss/vite'
import Icons from 'unplugin-icons/vite'
import { visualizer } from 'rollup-plugin-visualizer'
import wranglerJSON from './wrangler.json' with { type: 'json' }

type WranglerEnv = keyof typeof wranglerJSON.env
const cloudflareEnv: WranglerEnv =
	(process.env.CLOUDFLARE_ENV as WranglerEnv) || 'presto'
const wranglerVars = wranglerJSON.env[cloudflareEnv].vars

function forAllEnvironments<T extends { apply?: unknown }>(plugin: T): T {
	return Object.assign({}, plugin, {
		applyToEnvironment() {
			return true
		},
	})
}

const iconsPlugin = Icons({ compiler: 'jsx', jsx: 'react' }) as {
	apply?: unknown
}

const analyzeJson = process.env.ANALYZE_JSON === 'true'

export default defineConfig({
	vite: {
		plugins: [
			cloudflare({ environments: ['ssr', 'rsc'] }),
			tailwindcss(),
			forAllEnvironments(iconsPlugin),
			analyzeJson &&
				visualizer({
					filename: 'stats.json',
					json: true,
					gzipSize: true,
					brotliSize: true,
				}),
		].filter(Boolean) as never,
		resolve: {
			alias: {
				'#': new URL('./src/', import.meta.url).pathname,
			},
		},
		define: {
			__BASE_URL__: JSON.stringify(
				process.env.VITE_BASE_URL || 'http://localhost:3001',
			),
			__BUILD_VERSION__: JSON.stringify(
				process.env.CF_PAGES_COMMIT_SHA?.slice(0, 8) ?? Date.now().toString(),
			),
			'import.meta.env.VITE_TEMPO_ENV': JSON.stringify(
				wranglerVars.VITE_TEMPO_ENV || cloudflareEnv,
			),
		},
		build: {
			minify: 'esbuild',
		},
		ssr: {
			noExternal: ['wagmi', '@wagmi/core', '@wagmi/connectors'],
			external: ['emoji-mart', '@emoji-mart/react', '@emoji-mart/data'],
		},
	},
})
