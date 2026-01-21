import { createWalletClient, http, parseUnits } from 'viem'
import { privateKeyToAccount } from 'viem/accounts'
import { tempoActions } from 'viem/tempo'
import { DONOTUSE_TOKEN_ADDRESS } from '#lib/constants'
import {
	getTempoEnv,
	getTempoRpcKey,
	getRpcAuthFromEnv,
	getFullRpcUrl,
	getRpcFetchOptions,
	getChain,
} from '#lib/server/env'

async function getTreasuryClient() {
	const { env } = await import('cloudflare:workers')
	const privateKey = env.ONRAMP_TREASURY_PRIVATE_KEY as string | undefined

	if (!privateKey) {
		throw new Error('ONRAMP_TREASURY_PRIVATE_KEY not configured')
	}

	const [tempoEnv, rpcKey, rpcAuth] = await Promise.all([
		getTempoEnv(),
		getTempoRpcKey(),
		getRpcAuthFromEnv(),
	])

	const chain = getChain(tempoEnv)
	const account = privateKeyToAccount(privateKey as `0x${string}`)
	const rpcUrl = getFullRpcUrl(tempoEnv, rpcKey)
	const fetchOptions = getRpcFetchOptions(tempoEnv, rpcAuth)

	return createWalletClient({
		account,
		chain,
		transport: http(rpcUrl, { fetchOptions }),
	}).extend(tempoActions())
}

export async function fulfillOnramp(
	recipientAddress: `0x${string}`,
	purchaseAmount: string,
) {
	const client = await getTreasuryClient()
	const amount = parseUnits(purchaseAmount, 6)

	const { receipt } = await client.token.transferSync({
		amount,
		to: recipientAddress,
		token: DONOTUSE_TOKEN_ADDRESS,
	})

	return receipt
}
