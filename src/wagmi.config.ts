import { createIsomorphicFn, createServerFn } from '@tanstack/react-start'
import { getRequestHeader } from '@tanstack/react-start/server'
import { tempoDevnet, tempoLocalnet, tempoModerato } from 'viem/chains'
import { tempoPresto } from './lib/chains'
import {
	cookieStorage,
	cookieToInitialState,
	createConfig,
	createStorage,
	fallback,
	http,
	serialize,
	webSocket,
} from 'wagmi'
import { KeyManager, webAuthn } from 'wagmi/tempo'

const TEMPO_ENV = import.meta.env.VITE_TEMPO_ENV

const rpId = (() => {
	const hostname = globalThis.location?.hostname
	if (!hostname) return undefined
	const parts = hostname.split('.')
	return parts.length > 2 ? parts.slice(-2).join('.') : hostname
})()

export type WagmiConfig = ReturnType<typeof getWagmiConfig>

export const getTempoChain = createIsomorphicFn()
	.client(() =>
		TEMPO_ENV === 'moderato'
			? tempoModerato
			: TEMPO_ENV === 'devnet'
				? tempoDevnet
				: tempoPresto,
	)
	.server(() =>
		TEMPO_ENV === 'moderato'
			? tempoModerato
			: TEMPO_ENV === 'devnet'
				? tempoDevnet
				: tempoPresto,
	)

const getRpcUrls = createIsomorphicFn()
	.client(() => {
		const chain = getTempoChain()
		return chain.rpcUrls.default
	})
	.server(() => {
		const chain = getTempoChain()
		const isModerato = TEMPO_ENV === 'moderato'
		// Moderato uses path-based key, mainnet (presto) uses HTTP Basic Auth
		if (isModerato) {
			return {
				webSocket: chain.rpcUrls.default.webSocket.map(
					(url: string) => `${url}/${process.env.TEMPO_RPC_KEY}`,
				),
				http: chain.rpcUrls.default.http.map(
					(url: string) => `${url}/${process.env.TEMPO_RPC_KEY}`,
				),
			}
		}
		return chain.rpcUrls.default
	})

function getTempoTransport() {
	const rpcUrls = getRpcUrls()
	return fallback([
		...rpcUrls.http.map((url: string) => http(url, { batch: true })),
		...rpcUrls.webSocket.map(webSocket),
	])
}

export function getWagmiConfig() {
	const chain = getTempoChain()
	const transport = getTempoTransport()

	return createConfig({
		ssr: true,
		batch: { multicall: false },
		chains: [chain, tempoLocalnet],
		connectors: [
			webAuthn({
				keyManager: KeyManager.http('https://keys.tempo.xyz'),
				rpId,
			}),
		],
		multiInjectedProviderDiscovery: false,
		storage: createStorage({ storage: cookieStorage }),
		transports: {
			[chain.id]: transport,
			[tempoLocalnet.id]: http(undefined, { batch: true }),
		} as never,
	})
}

export const getWagmiStateSSR = createServerFn().handler(() => {
	const cookie = getRequestHeader('cookie')
	const initialState = cookieToInitialState(getWagmiConfig(), cookie)
	return serialize(initialState || {})
})

declare module 'wagmi' {
	interface Register {
		config: ReturnType<typeof getWagmiConfig>
	}
}
