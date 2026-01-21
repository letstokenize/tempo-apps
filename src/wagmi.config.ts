import { tempoDevnet, tempoLocalnet, tempoModerato } from 'viem/chains'
import { tempoPresto } from './lib/chains'
import {
	cookieStorage,
	createConfig,
	createStorage,
	fallback,
	http,
	webSocket,
} from 'wagmi'
import { KeyManager, webAuthn } from 'wagmi/tempo'

const TEMPO_ENV = import.meta.env.VITE_TEMPO_ENV

const rpId = (() => {
	const hostname = globalThis.location?.hostname
	if (!hostname) return undefined
	const parts = hostname.split('.')
	if (parts.length <= 2) return hostname
	// workers.dev is a public suffix (https://publicsuffix.org/list/)
	// use 3 parts instead of 2 (e.g. porto.workers.dev)
	if (hostname.endsWith('.workers.dev')) return parts.slice(-3).join('.')
	return parts.slice(-2).join('.')
})()

export type WagmiConfig = ReturnType<typeof getWagmiConfig>

export function getTempoChain() {
	return TEMPO_ENV === 'moderato'
		? tempoModerato
		: TEMPO_ENV === 'devnet'
			? tempoDevnet
			: tempoPresto
}

function getRpcUrls() {
	const chain = getTempoChain()
	return chain.rpcUrls.default
}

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

declare module 'wagmi' {
	interface Register {
		config: ReturnType<typeof getWagmiConfig>
	}
}
