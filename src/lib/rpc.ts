export function getRpcUrl(tempoEnv: string | undefined): string {
	return tempoEnv === 'moderato'
		? 'https://rpc.tempo.xyz'
		: 'https://rpc.presto.tempo.xyz'
}
