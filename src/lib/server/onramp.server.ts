'use server'

import { getAddress } from 'viem'
import * as z from 'zod'
import { config } from '#lib/config'
import { createOnrampOrder } from './onramp'

const createOrderSchema = z.object({
	address: z
		.string()
		.regex(/^0x[a-fA-F0-9]{40}$/)
		.transform((v) => getAddress(v)),
	amount: z.number().min(5).max(10000),
	email: z.string().email().optional(),
	phoneNumber: z.string().min(10).optional(),
	phoneNumberVerifiedAt: z.string().datetime().optional(),
})

type CreateOrderInput = z.input<typeof createOrderSchema>

async function getCoinbaseCredentials(): Promise<{
	keyId: string | undefined
	keySecret: string | undefined
}> {
	try {
		const { env } = await import('cloudflare:workers')
		const e = env as unknown as Record<string, string | undefined>
		return {
			keyId: e.CB_API_KEY_ID,
			keySecret: e.CB_API_KEY_SECRET,
		}
	} catch {
		return {
			keyId: process.env.CB_API_KEY_ID,
			keySecret: process.env.CB_API_KEY_SECRET,
		}
	}
}

function getAppDomain(): string {
	if (config.tempoEnv === 'presto') return 'app.tempo.xyz'
	if (config.tempoEnv === 'moderato') return 'app.moderato.tempo.xyz'
	if (config.tempoEnv === 'devnet') return 'app.devnet.tempo.xyz'
	return 'localhost'
}

export async function createOnrampOrderFn(input: CreateOrderInput) {
	const data = createOrderSchema.parse(input)
	const { address, amount, email, phoneNumber, phoneNumberVerifiedAt } = data

	const { keyId: cbApiKeyId, keySecret: cbApiKeySecret } =
		await getCoinbaseCredentials()

	if (!cbApiKeyId || !cbApiKeySecret) {
		throw new Error('Coinbase API credentials not configured')
	}

	const result = await createOnrampOrder({
		keyId: cbApiKeyId,
		keySecret: cbApiKeySecret,
		destinationAddress: address,
		destinationNetwork: 'base',
		domain: getAppDomain(),
		email: email ?? `${address.slice(0, 10)}@tempo.xyz`,
		phoneNumber: phoneNumber ?? '+17147147144',
		phoneNumberVerifiedAt: phoneNumberVerifiedAt ?? new Date().toISOString(),
		purchaseAmount: amount.toFixed(2),
		sandbox: config.onramp.sandbox,
	})

	console.log('Created onramp order:', result.orderId)

	return result
}
