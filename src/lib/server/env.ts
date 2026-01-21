import { tempoDevnet, tempoModerato } from 'viem/chains'
import { tempoPresto } from '#lib/chains'

export async function getEnv(
	key: keyof Cloudflare.Env,
): Promise<string | undefined> {
	try {
		const { env } = await import('cloudflare:workers')
		const value = env[key]
		return typeof value === 'string' ? value : undefined
	} catch {
		return typeof process !== 'undefined' ? process.env[key] : undefined
	}
}

export async function getTempoEnv(): Promise<string | undefined> {
	return getEnv('VITE_TEMPO_ENV')
}

export async function isForwardRpcAuth(): Promise<boolean> {
	const value = await getEnv('FORWARD_RPC_AUTH')
	return value === '1'
}

export async function getRpcAuthFromEnv(): Promise<string | undefined> {
	return getEnv('PRESTO_RPC_AUTH')
}

export async function getTempoRpcKey(): Promise<string | undefined> {
	return getEnv('TEMPO_RPC_KEY')
}

export async function getIndexerApiKey(): Promise<string | undefined> {
	return getEnv('INDEXER_API_KEY')
}

export function getRpcUrl(tempoEnv: string | undefined): string {
	return tempoEnv === 'moderato'
		? 'https://rpc.tempo.xyz'
		: 'https://rpc.presto.tempo.xyz'
}

export function shouldUseAuth(tempoEnv: string | undefined): boolean {
	return tempoEnv !== 'moderato'
}

export function getChainId(tempoEnv: string | undefined): number {
	return tempoEnv === 'moderato' ? 42431 : tempoEnv === 'devnet' ? 42430 : 4217
}

export function getRpcFetchOptions(
	tempoEnv: string | undefined,
	rpcAuth: string | undefined,
): RequestInit | undefined {
	if (!shouldUseAuth(tempoEnv) || !rpcAuth) return undefined
	return {
		headers: {
			Authorization: `Basic ${btoa(rpcAuth)}`,
		},
	}
}

export function getFullRpcUrl(
	tempoEnv: string | undefined,
	rpcKey: string | undefined,
): string {
	const baseUrl = getRpcUrl(tempoEnv)
	return rpcKey ? `${baseUrl}/${rpcKey}` : baseUrl
}

export function getChain(tempoEnv: string | undefined) {
	if (tempoEnv === 'moderato') return tempoModerato
	if (tempoEnv === 'devnet') return tempoDevnet
	return tempoPresto
}
