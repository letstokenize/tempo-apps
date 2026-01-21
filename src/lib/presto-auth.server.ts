export async function getPrestoAuth(): Promise<string | undefined> {
	try {
		const { env } = await import('cloudflare:workers')
		const auth = (env as { PRESTO_RPC_AUTH?: string }).PRESTO_RPC_AUTH
		if (!auth) return undefined
		return `Basic ${btoa(auth)}`
	} catch {
		return undefined
	}
}
