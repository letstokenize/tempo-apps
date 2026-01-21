type HonoContext = {
	req: { raw: Request }
	env: unknown
	res: Response | undefined
}

type AuthEnv = {
	VITE_TEMPO_ENV?: string
	FORWARD_RPC_AUTH?: string
	HTTP_AUTH?: string
}

function getRpcUrl(tempoEnv: string | undefined): string {
	return tempoEnv === 'moderato'
		? 'https://rpc.tempo.xyz'
		: 'https://rpc.presto.tempo.xyz'
}

const RPC_AUTH_COOKIE = 'rpc_auth'

function getAuthFromCookie(request: Request): string | null {
	const cookies = request.headers.get('cookie')
	if (!cookies) return null
	const match = cookies.match(/(?:^|;\s*)http_auth=([^;]+)/)
	if (!match) return null
	try {
		return atob(match[1])
	} catch {
		return null
	}
}

function getRpcAuthFromCookie(request: Request): string | null {
	const cookies = request.headers.get('cookie')
	if (!cookies) return null
	const match = cookies.match(/(?:^|;\s*)rpc_auth=([^;]+)/)
	if (!match) return null
	try {
		return atob(match[1])
	} catch {
		return null
	}
}

function handleAuthParam(request: Request): Response | null {
	const url = new URL(request.url)
	const authParam = url.searchParams.get('auth')
	if (!authParam) return null

	url.searchParams.delete('auth')
	const base64Auth = btoa(authParam)

	return new Response(null, {
		status: 302,
		headers: {
			Location: url.pathname + url.search,
			'Set-Cookie': `${RPC_AUTH_COOKIE}=${base64Auth}; Path=/; HttpOnly; SameSite=Lax; Max-Age=31536000`,
		},
	})
}

function checkHttpAuthOk(request: Request, env: AuthEnv): boolean {
	const httpAuth = env.HTTP_AUTH
	if (!httpAuth) return true

	const authHeader = request.headers.get('authorization')
	if (authHeader) {
		const match = authHeader.match(/^Basic\s+(.+)$/)
		if (match) {
			try {
				const credentials = atob(match[1])
				if (credentials === httpAuth) return true
			} catch {
				// Invalid base64, fall through to check cookie
			}
		}
	}

	const cookieAuth = getAuthFromCookie(request) ?? getRpcAuthFromCookie(request)
	if (cookieAuth === httpAuth) return true

	return false
}

async function checkRpcAuthOk(
	request: Request,
	env: AuthEnv,
): Promise<boolean> {
	const authHeader = request.headers.get('authorization')
	let credentials: string | null = null

	if (authHeader) {
		const match = authHeader.match(/^Basic\s+(.+)$/)
		if (match) {
			try {
				credentials = atob(match[1])
			} catch {
				// Invalid base64
			}
		}
	}

	if (!credentials) {
		credentials = getRpcAuthFromCookie(request)
	}

	if (!credentials) {
		return false
	}

	const tempoEnv = env.VITE_TEMPO_ENV
	const rpcUrl = getRpcUrl(tempoEnv)

	try {
		const res = await fetch(rpcUrl, {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json',
				Authorization: `Basic ${btoa(credentials)}`,
			},
			body: JSON.stringify({
				jsonrpc: '2.0',
				id: 1,
				method: 'eth_chainId',
				params: [],
			}),
		})

		return res.ok
	} catch {
		return false
	}
}

function make401Response(): Response {
	return new Response('Unauthorized', {
		status: 401,
		headers: {
			'WWW-Authenticate': 'Basic realm="App"',
		},
	})
}

export default function authMiddleware() {
	return async (c: HonoContext, next: () => Promise<void>) => {
		const request = c.req.raw
		const env = c.env as AuthEnv

		const authRedirect = handleAuthParam(request)
		if (authRedirect) {
			c.res = authRedirect
			return
		}

		if (env.HTTP_AUTH) {
			const httpAuthOk = checkHttpAuthOk(request, env)
			if (!httpAuthOk) {
				c.res = make401Response()
				return
			}
		}

		if (env.FORWARD_RPC_AUTH === '1') {
			const rpcAuthOk = await checkRpcAuthOk(request, env)
			if (!rpcAuthOk) {
				c.res = make401Response()
				return
			}
		}

		await next()
	}
}
