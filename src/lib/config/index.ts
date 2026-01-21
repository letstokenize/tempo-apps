export type TempoEnv = 'presto' | 'moderato' | 'devnet'

const tempoEnv = import.meta.env.VITE_TEMPO_ENV as TempoEnv
const isDev = import.meta.env.DEV
const isMainnet = tempoEnv === 'presto'

export const config = {
	tempoEnv,
	isDev,
	isMainnet,
	onramp: {
		enabled: isDev || tempoEnv === 'moderato',
		coinbasePayOrigin: 'https://pay.coinbase.com',
		sandbox: isDev || tempoEnv === 'moderato',
		useTestOtpCode: isDev || !isMainnet,
	},

	devtools: {
		enabled: isDev && import.meta.env.VITE_ENABLE_DEVTOOLS === 'true',
	},
} as const
