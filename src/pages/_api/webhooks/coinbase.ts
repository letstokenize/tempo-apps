import { handleCoinbaseWebhook } from '#lib/server/onramp/coinbase-webhooks'

export function GET() {
	return new Response('OK', { status: 200 })
}

export async function POST(request: Request) {
	return handleCoinbaseWebhook(request)
}
