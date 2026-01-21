'use client'

import { Link, useRouter } from 'waku/router/client'
import * as React from 'react'
import { useTranslation } from 'react-i18next'
import {
	useConnection,
	useConnectionEffect,
	useConnect,
	useConnectors,
} from 'wagmi'
import { Layout } from '#comps/Layout'
import { cx } from '#lib/css'
import ArrowRight from '~icons/lucide/arrow-right'
import { isAddress } from 'viem'
import UserIcon from '~icons/lucide/user'
import KeyIcon from '~icons/lucide/key-round'
import FingerprintIcon from '~icons/lucide/fingerprint'
import ClockIcon from '~icons/lucide/clock'

const TEMPO_ENV = import.meta.env.VITE_TEMPO_ENV

function parseConnectionError(error: Error): string {
	console.error('[connect error]', error)
	const message = error.message

	if (
		message.includes('User rejected') ||
		message.includes('user rejected') ||
		message.includes('User cancelled') ||
		message.includes('user cancelled') ||
		message.includes('AbortError') ||
		message.includes('aborted')
	) {
		return 'Sign-in cancelled'
	}

	if (
		message.includes('not registered') ||
		message.includes('not found') ||
		message.includes('no credentials')
	) {
		return 'Passkey not found. Please sign up first.'
	}

	if (
		message.includes('network') ||
		message.includes('fetch') ||
		message.includes('Failed to fetch')
	) {
		return 'Network error. Please check your connection.'
	}

	if (message.includes('timeout') || message.includes('timed out')) {
		return 'Request timed out. Please try again.'
	}

	if (
		message.includes('WebAuthn') ||
		message.includes('not supported') ||
		message.includes('NotSupportedError')
	) {
		return 'Passkeys are not supported on this device.'
	}

	if (message.length > 80) {
		return 'Authentication failed. Please try again.'
	}

	return message
}

const EXAMPLE_ACCOUNTS: Record<string, readonly string[]> = {
	presto: [
		'0x195d45da04bd0a8c35800ab322ff9b50ac43e31d',
		'0xe2172991faf09bb280cd138717652d8f71ae2fd6',
		'0xf9711617a58f50cae39b24e919955b70971b3ff2',
	],
	default: [
		'0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045',
		'0x849151d7D0bF1F34b70d5caD5149D28CC2308bf1',
		'0x50EC05ADe8280758E2077fcBC08D878D4aef79C3',
	],
}

function getExampleAccounts() {
	return EXAMPLE_ACCOUNTS[TEMPO_ENV] ?? EXAMPLE_ACCOUNTS.default
}

function truncateAddress(address: string) {
	return `${address.slice(0, 5)}…${address.slice(-3)}`
}

export function HomePage() {
	const { t } = useTranslation()
	const router = useRouter()
	const [address, setAddress] = React.useState('')
	const inputRef = React.useRef<HTMLInputElement>(null)

	const connect = useConnect()
	const connection = useConnection()
	const [connector] = useConnectors()
	const [pendingAction, setPendingAction] = React.useState<
		'signup' | 'signin' | 'reconnect' | null
	>(null)

	useConnectionEffect({
		onConnect: (data) => {
			if (data.address) router.push(`/${data.address}`)
		},
	})

	React.useEffect(() => {
		if (!connect.isPending) setPendingAction(null)
	}, [connect.isPending])

	const isValidAddress = React.useMemo(
		() => address && isAddress(address),
		[address],
	)

	const handleSubmit = (e: React.FormEvent) => {
		e.preventDefault()
		if (isValidAddress) router.push(`/${address}`)
	}

	React.useEffect(() => {
		if (!connection.address) inputRef.current?.focus()
	}, [connection.address])

	return (
		<>
			<Layout.Header left={null} right={null} />
			<div className="flex flex-1 flex-col items-center justify-center">
				<div className="grid place-items-center relative grid-flow-row gap-3 sm:gap-3 select-none w-full max-w-md px-3 sm:px-4 py-6 z-1">
					<h1 className="font-sans font-semibold text-[28px] sm:text-[32px] md:text-[36px] text-primary text-center -tracking-[0.03em]">
						{t('landing.getStarted')}
					</h1>
					<p className="text-secondary text-[14px] sm:text-[15px] md:text-[16px] text-center -mt-3 mb-1 max-w-[280px]">
						{t('landing.exploreDescription')}
					</p>
					<form onSubmit={handleSubmit} className="w-full relative">
						<input
							ref={inputRef}
							type="text"
							name="value"
							value={address}
							onChange={(e) => setAddress(e.target.value)}
							placeholder={t('landing.enterAddress')}
							className="glass-input pl-4 pr-14 w-full placeholder:text-tertiary text-base-content rounded-2xl outline-0 h-[48px] sm:h-[56px] text-[17px]"
							spellCheck={false}
							autoComplete="off"
							autoCapitalize="none"
							autoCorrect="off"
							data-1p-ignore
						/>
						<div className="absolute top-[50%] -translate-y-[50%] right-[12px] sm:right-[14px]">
							<button
								type="submit"
								disabled={!isValidAddress}
								aria-label="Search"
								className={cx(
									'rounded-full flex items-center justify-center active:translate-y-[0.5px] disabled:cursor-not-allowed size-[36px] sm:size-[32px] transition-all',
									isValidAddress
										? 'glass-button-accent cursor-pointer'
										: 'bg-base-alt/50 text-tertiary cursor-default backdrop-blur-sm',
								)}
							>
								<ArrowRight className="size-2.25" />
							</button>
						</div>
					</form>
					<div className="flex items-center gap-1.5 sm:gap-1 text-[12px] justify-center mt-1 flex-wrap">
						{getExampleAccounts().map((addr) => (
							<Link
								key={addr}
								to={`/${addr}`}
								className={cx(
									'flex items-center gap-0.5 text-tertiary hover:text-secondary',
									'px-2 py-1 sm:px-1.5 sm:py-0.5 rounded press-down focus-visible:outline-none',
									'transition-all font-mono text-[12px] sm:text-[11px]',
								)}
							>
								<UserIcon className="size-1.25 text-accent/70" />
								<span>{truncateAddress(addr)}</span>
							</Link>
						))}
					</div>

					<div className="w-full flex items-center gap-2 sm:gap-3 mt-4">
						<div className="flex-1 h-px bg-base-border" />
						<span className="text-tertiary text-[12px] sm:text-[13px] whitespace-nowrap">
							{connection.address
								? t('landing.orUsePasskey')
								: t('landing.orSignInWithPasskey')}
						</span>
						<div className="flex-1 h-px bg-base-border" />
					</div>

					<div className="flex flex-col sm:flex-row flex-wrap items-center justify-center gap-2 sm:gap-2 mt-3 w-full">
						<button
							type="button"
							onClick={() => {
								if (connector) {
									setPendingAction('signup')
									connect.mutate({
										connector,
										capabilities: { type: 'sign-up' },
									})
								}
							}}
							disabled={connect.isPending}
							className={cx(
								'flex items-center gap-1.5 sm:gap-1 px-4 sm:px-3 py-2.5 sm:py-1.5 rounded-full justify-center',
								'glass-button-accent font-medium text-[14px] sm:text-[13px]',
								'cursor-pointer press-down border border-transparent hover:border-white/30',
								'disabled:opacity-70 disabled:cursor-not-allowed transition-all',
								'w-full sm:w-auto min-h-5.5 sm:min-h-0',
							)}
						>
							<React.Activity
								mode={pendingAction === 'signup' ? 'visible' : 'hidden'}
							>
								<span className="size-1.75 sm:size-1.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
							</React.Activity>
							<React.Activity
								mode={pendingAction !== 'signup' ? 'visible' : 'hidden'}
							>
								<KeyIcon className="size-1.75 sm:size-1.5" />
							</React.Activity>
							<span>{t('common.signUp')}</span>
						</button>
						<button
							type="button"
							onClick={() => {
								if (connector) {
									setPendingAction('signin')
									connect.mutate({
										connector,
										capabilities: { type: 'sign-in', selectAccount: true },
									} as Parameters<typeof connect.mutate>[0])
								}
							}}
							disabled={connect.isPending}
							className={cx(
								'flex items-center gap-1.5 sm:gap-1 px-4 sm:px-3 py-2.5 sm:py-1.5 rounded-full justify-center',
								'glass-button text-primary font-medium text-[14px] sm:text-[13px]',
								'cursor-pointer press-down border border-transparent hover:border-white/20',
								'disabled:opacity-70 disabled:cursor-not-allowed transition-all',
								'w-full sm:w-auto min-h-5.5 sm:min-h-0',
							)}
						>
							<React.Activity
								mode={pendingAction === 'signin' ? 'visible' : 'hidden'}
							>
								<span className="size-1.75 sm:size-1.5 border-2 border-accent/30 border-t-accent rounded-full animate-spin" />
							</React.Activity>
							<React.Activity
								mode={pendingAction !== 'signin' ? 'visible' : 'hidden'}
							>
								<FingerprintIcon className="size-1.75 sm:size-1.5" />
							</React.Activity>
							<span>{t('common.signIn')}</span>
						</button>
						{connection.address && (
							<button
								type="button"
								onClick={() => {
									if (connection.address) {
										router.push(`/${connection.address}`)
									}
								}}
								className={cx(
									'flex items-center gap-1.5 px-4 sm:px-3 py-2.5 sm:py-1.5 rounded-full justify-center',
									'glass-button text-primary font-medium text-[14px] sm:text-[13px]',
									'cursor-pointer press-down border border-transparent hover:border-accent/30',
									'transition-all',
									'w-full sm:w-auto min-h-5.5 sm:min-h-0',
								)}
							>
								<ClockIcon className="size-[14px] sm:size-[12px] text-accent" />
								<span>
									{t('common.continue')}{' '}
									<span className="font-mono text-secondary">
										{truncateAddress(connection.address)}
									</span>
								</span>
							</button>
						)}
					</div>

					{connect.error && (
						<p className="text-negative/70 text-[13px] text-center mt-2">
							{parseConnectionError(connect.error)}
						</p>
					)}
				</div>
			</div>
		</>
	)
}
