#!/usr/bin/env node
/**
 * Get Coinbase CDP webhook secret
 *
 * This script helps you retrieve the CB_WEBHOOK_SECRET from your Coinbase
 * Developer Platform account. It can:
 *  1. List existing webhook subscriptions and their secrets
 *  2. Create a new webhook subscription if needed
 *
 * Usage:
 *   pnpm get-webhook-secret list                    - List all webhook subscriptions
 *   pnpm get-webhook-secret create <webhook-url>    - Create a new webhook subscription
 *
 * Environment variables required:
 *   CB_API_KEY_ID      - Your Coinbase API key ID
 *   CB_API_KEY_SECRET  - Your base64-encoded Ed25519 private key
 */

import { generateJwt } from '@coinbase/cdp-sdk/auth'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const COINBASE_API_HOST = 'api.cdp.coinbase.com'
const WEBHOOKS_PATH = '/platform/v2/data/webhooks/subscriptions'
const ONRAMP_EVENT_TYPES = [
	'onramp.transaction.created',
	'onramp.transaction.updated',
	'onramp.transaction.success',
	'onramp.transaction.failed',
]

interface WebhookSubscription {
	subscriptionId: string
	eventTypes: string[]
	isEnabled: boolean
	description?: string
	target: {
		url: string
		headers?: Record<string, string>
	}
	metadata?: {
		secret?: string
	}
	createdAt: string
}

async function createCoinbaseJwt(
	keyId: string,
	keySecret: string,
	method: 'GET' | 'POST',
	path: string,
): Promise<string> {
	return await generateJwt({
		apiKeyId: keyId,
		apiKeySecret: keySecret,
		requestMethod: method,
		requestHost: COINBASE_API_HOST,
		requestPath: path,
		expiresIn: 120,
	})
}

function loadEnvVars(): { keyId: string; keySecret: string } {
	// Try to load from .env file first
	let envContent = ''
	try {
		const envPath = resolve(process.cwd(), '.env')
		envContent = readFileSync(envPath, 'utf-8')
	} catch {
		// .env doesn't exist, try environment variables
	}

	const env: Record<string, string> = {}

	// Parse .env file
	if (envContent) {
		for (const line of envContent.split('\n')) {
			const trimmed = line.trim()
			if (!trimmed || trimmed.startsWith('#')) continue
			const match = trimmed.match(/^([^=]+)=(.*)$/)
			if (match) {
				const [, key, value] = match
				env[key] = value.replace(/^["']|["']$/g, '')
			}
		}
	}

	// Environment variables override .env file
	const keyId = process.env.CB_API_KEY_ID || env.CB_API_KEY_ID
	const keySecret = process.env.CB_API_KEY_SECRET || env.CB_API_KEY_SECRET

	if (!keyId) {
		throw new Error(
			'CB_API_KEY_ID not found. Set it in .env file or environment variables.',
		)
	}

	if (!keySecret) {
		throw new Error(
			'CB_API_KEY_SECRET not found. Set it in .env file or environment variables.',
		)
	}

	return { keyId, keySecret }
}

async function listWebhooks(
	keyId: string,
	keySecret: string,
): Promise<WebhookSubscription[]> {
	const jwt = await createCoinbaseJwt(keyId, keySecret, 'GET', WEBHOOKS_PATH)
	const url = `https://${COINBASE_API_HOST}${WEBHOOKS_PATH}`

	console.log(`\nFetching webhook subscriptions from Coinbase CDP...\n`)

	const response = await fetch(url, {
		method: 'GET',
		headers: {
			Authorization: `Bearer ${jwt}`,
			'Content-Type': 'application/json',
		},
	})

	if (!response.ok) {
		const errorText = await response.text()
		throw new Error(
			`Failed to list webhooks: ${response.status} ${response.statusText}\n${errorText}`,
		)
	}

	const data = (await response.json()) as {
		subscriptions?: WebhookSubscription[]
		subscription?: WebhookSubscription
	}

	// API might return subscriptions array or single subscription
	return data.subscriptions || (data.subscription ? [data.subscription] : [])
}

async function createWebhook(
	keyId: string,
	keySecret: string,
	webhookUrl: string,
): Promise<WebhookSubscription> {
	const jwt = await createCoinbaseJwt(keyId, keySecret, 'POST', WEBHOOKS_PATH)
	const url = `https://${COINBASE_API_HOST}${WEBHOOKS_PATH}`

	const body = {
		description: 'Onramp transaction events webhook',
		eventTypes: ONRAMP_EVENT_TYPES,
		target: {
			url: webhookUrl,
			method: 'POST',
		},
		labels: {},
		isEnabled: true,
	}

	console.log(`\nCreating webhook subscription...`)
	console.log(`  URL: ${webhookUrl}`)
	console.log(`  Events: ${ONRAMP_EVENT_TYPES.join(', ')}\n`)

	const response = await fetch(url, {
		method: 'POST',
		headers: {
			Authorization: `Bearer ${jwt}`,
			'Content-Type': 'application/json',
		},
		body: JSON.stringify(body),
	})

	if (!response.ok) {
		const errorText = await response.text()
		throw new Error(
			`Failed to create webhook: ${response.status} ${response.statusText}\n${errorText}`,
		)
	}

	const subscription = (await response.json()) as WebhookSubscription
	return subscription
}

function printSubscription(subscription: WebhookSubscription): void {
	console.log('─'.repeat(60))
	console.log(`Subscription ID: ${subscription.subscriptionId}`)
	console.log(`Created: ${subscription.createdAt}`)
	console.log(`Enabled: ${subscription.isEnabled}`)
	console.log(`URL: ${subscription.target.url}`)
	console.log(`Events: ${subscription.eventTypes.join(', ')}`)
	if (subscription.description) {
		console.log(`Description: ${subscription.description}`)
	}

	if (subscription.metadata?.secret) {
		console.log(`\n✅ Webhook Secret:`)
		console.log(`   ${subscription.metadata.secret}`)
		console.log(`\nAdd this to your .env file:`)
		console.log(`   CB_WEBHOOK_SECRET="${subscription.metadata.secret}"`)
	} else {
		console.log(`\n⚠️  No secret found in metadata`)
	}
	console.log('─'.repeat(60))
}

async function main() {
	const args = process.argv.slice(2)
	const command = args[0]

	try {
		const { keyId, keySecret } = loadEnvVars()

		if (command === 'list') {
			const subscriptions = await listWebhooks(keyId, keySecret)

			if (subscriptions.length === 0) {
				console.log('No webhook subscriptions found.')
				console.log(
					'\nTo create one, run: pnpm get-webhook-secret create <webhook-url>',
				)
				return
			}

			console.log(`Found ${subscriptions.length} webhook subscription(s):\n`)

			for (const subscription of subscriptions) {
				printSubscription(subscription)
				console.log()
			}

			// Find subscriptions with secrets
			const withSecrets = subscriptions.filter((s) => s.metadata?.secret)

			if (withSecrets.length > 0) {
				console.log(
					`\n💡 Use one of the secrets above for your CB_WEBHOOK_SECRET`,
				)
			} else {
				console.log(
					'\n⚠️  None of your subscriptions have a secret. You may need to create a new one.',
				)
			}
		} else if (command === 'create') {
			const webhookUrl = args[1]

			if (!webhookUrl) {
				console.error('Error: webhook URL is required')
				console.error('Usage: pnpm get-webhook-secret create <webhook-url>')
				console.error(
					'Example: pnpm get-webhook-secret create https://yourdomain.com/api/webhooks/coinbase',
				)
				process.exit(1)
			}

			try {
				new URL(webhookUrl) // Validate URL
			} catch {
				console.error(`Error: Invalid URL: ${webhookUrl}`)
				process.exit(1)
			}

			const subscription = await createWebhook(keyId, keySecret, webhookUrl)
			console.log('\n✅ Webhook subscription created successfully!\n')
			printSubscription(subscription)
		} else {
			console.error('Error: Unknown command')
			console.error('Usage:')
			console.error('  pnpm get-webhook-secret list')
			console.error('  pnpm get-webhook-secret create <webhook-url>')
			process.exit(1)
		}
	} catch (error) {
		console.error('Error:', error instanceof Error ? error.message : error)
		process.exit(1)
	}
}

main()
