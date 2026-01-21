'use server'

import * as IDX from 'idxs'
import type { Address } from 'ox'
import { getTempoEnv, getIndexerApiKey, getChainId } from '#lib/server/env'
import { DONOTUSE_TOKEN_ADDRESS } from '#lib/constants'

const TIP20_DECIMALS = 6

// TODO: Remove this hardcoded USD assumption once proper price oracle is implemented
// DONOTUSE is a test faucet token that we treat as USD-denominated for demo purposes
const HARDCODED_USD_TOKENS = new Set([DONOTUSE_TOKEN_ADDRESS])

async function getIndexSupply() {
	const apiKey = await getIndexerApiKey()
	const IS = IDX.IndexSupply.create({ apiKey })
	return { IS, QB: IDX.QueryBuilder.from(IS) }
}

const TRANSFER_SIGNATURE =
	'event Transfer(address indexed from, address indexed to, uint256 amount)'

export type AssetData = {
	address: Address.Address
	metadata:
		| { name?: string; symbol?: string; decimals?: number; priceUsd?: number }
		| undefined
	balance: string | undefined
	valueUsd: number | undefined
}

export async function fetchAssets(
	addressInput: string,
): Promise<AssetData[] | null> {
	try {
		const address = addressInput as Address.Address
		const tempoEnv = await getTempoEnv()
		const chainId = getChainId(tempoEnv)

		const { QB } = await getIndexSupply()
		const qb = QB.withSignatures([TRANSFER_SIGNATURE])

		// Single query: fetch all transfers involving this address
		const transfersQuery = qb
			.selectFrom('transfer')
			.select(['address', 'from', 'to', 'amount'])
			.where('chain', '=', chainId)
			.where((eb) => eb.or([eb('to', '=', address), eb('from', '=', address)]))

		const transfersResult = await transfersQuery.execute()

		const balances = new Map<string, bigint>()
		const addrLower = address.toLowerCase()

		for (const row of transfersResult) {
			const token = String(row.address).toLowerCase()
			const amount = BigInt(row.amount)
			const to = String(row.to).toLowerCase()
			const from = String(row.from).toLowerCase()

			if (to === addrLower) {
				balances.set(token, (balances.get(token) ?? 0n) + amount)
			}
			if (from === addrLower) {
				balances.set(token, (balances.get(token) ?? 0n) - amount)
			}
		}

		// Only include tokens with non-zero balance
		const tokensArray: Array<{
			token: Address.Address
			balance: bigint
			metadata: undefined
		}> = []
		for (const [token, balance] of balances.entries()) {
			if (balance !== 0n) {
				tokensArray.push({
					token: token as Address.Address,
					balance,
					metadata: undefined,
				})
			}
		}

		if (tokensArray.length === 0) return []

		const MAX_TOKENS = 50

		const assets: AssetData[] = tokensArray
			.slice(0, MAX_TOKENS)
			.map((row) => {
				const isUsd = HARDCODED_USD_TOKENS.has(row.token.toLowerCase())
				const valueUsd = isUsd
					? Number(row.balance) / 10 ** TIP20_DECIMALS
					: undefined

				return {
					address: row.token,
					metadata: undefined,
					balance: row.balance.toString(),
					valueUsd,
				}
			})
			.sort((a, b) => {
				// Sort by balance first (non-zero balances first)
				const aHasBalance = a.balance && a.balance !== '0'
				const bHasBalance = b.balance && b.balance !== '0'
				if (aHasBalance && !bHasBalance) return -1
				if (!aHasBalance && bHasBalance) return 1

				const aIsUsd = a.valueUsd !== undefined
				const bIsUsd = b.valueUsd !== undefined

				if (aIsUsd && bIsUsd) {
					return (b.valueUsd ?? 0) - (a.valueUsd ?? 0)
				}

				if (aIsUsd) return -1
				if (bIsUsd) return 1

				return Number(BigInt(b.balance ?? '0') - BigInt(a.balance ?? '0'))
			})

		return assets
	} catch (error) {
		console.error('fetchAssets error:', error)
		return null
	}
}
