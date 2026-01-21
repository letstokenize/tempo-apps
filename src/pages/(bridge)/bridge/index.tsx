import { unstable_getHeaders as getHeaders } from 'waku/server'
import { deserialize, type State } from 'wagmi'
import { isAddress } from 'viem'
import { BridgePage } from '#comps/BridgePage'

function getTempoAddressFromCookie(cookie: string): `0x${string}` | null {
	try {
		const match = cookie.match(/wagmi\.store=([^;]+)/)
		if (!match) return null

		const decoded = decodeURIComponent(match[1])
		const deserialized = deserialize<{ state: State }>(decoded)

		for (const [_, connection] of deserialized.state.connections) {
			if (connection.connector.type !== 'webAuthn') continue
			const address = connection.accounts.at(0)
			if (address && isAddress(address)) return address
		}
		return null
	} catch {
		return null
	}
}

export default async function BridgeRoute() {
	const headers = getHeaders()
	const cookie = headers?.cookie ?? ''
	const tempoAddress = getTempoAddressFromCookie(cookie)

	return <BridgePage tempoAddress={tempoAddress} />
}

export function getConfig() {
	return {
		render: 'dynamic',
	} as const
}
