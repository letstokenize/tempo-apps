import { unstable_getHeaders as getHeaders } from 'waku/server'
import { BridgeLayoutClient } from '#comps/BridgeLayoutClient'

export default async function BridgeLayout({
	children,
}: {
	children: React.ReactNode
}) {
	const headers = getHeaders()
	const cookie = headers?.cookie ?? ''

	return <BridgeLayoutClient cookie={cookie}>{children}</BridgeLayoutClient>
}

export function getConfig() {
	return {
		render: 'dynamic',
	} as const
}
