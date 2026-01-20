declare namespace Cloudflare {
	interface Env {
		ENCRYPTION_KEY: string
		TWILIO_ACCOUNT_SID: string
		TWILIO_AUTH_TOKEN: string
		TWILIO_PHONE_NUMBER: string
		CB_API_KEY_ID: string
		CB_API_KEY_SECRET: string
		CB_WEBHOOK_SECRET: string
	}
}

interface EnvironmentVariables {
	readonly MODE: 'development' | 'production' | 'preview'
	readonly VITE_TEMPO_ENV: 'moderato' | 'devnet' | 'presto'
	readonly VITE_ENABLE_DEVTOOLS: string | undefined
	readonly VITE_ONRAMP_API_URL: string | undefined
}

interface ImportMetaEnv extends EnvironmentVariables {}

interface ImportMeta {
	readonly env: ImportMetaEnv
}

declare namespace NodeJS {
	interface ProcessEnv extends EnvironmentVariables {
		readonly NODE_ENV: 'development' | 'production' | 'test'
		readonly TEMPO_RPC_KEY: string | undefined
		readonly PRESTO_RPC_AUTH: string | undefined
		readonly INDEXER_API_KEY: string | undefined
		readonly HTTP_AUTH: string | undefined
	}
}

declare const __BASE_URL__: string
declare const __BUILD_VERSION__: string
