declare global {
	interface Window {
		dataLayer?: unknown[]
		gtag?: (...args: unknown[]) => void
	}
}

function gtagEvent(
	name: string,
	params: Record<string, string | number | undefined>,
): void {
	if (typeof window === 'undefined' || typeof window.gtag !== 'function') {
		return
	}

	const clean = Object.fromEntries(
		Object.entries(params).filter(([, value]) => value !== undefined),
	)
	window.gtag('event', name, clean)
}

/** Named `scope` so existing GA reports keep working. */
function scopeParam(regions: readonly string[]): string {
	return regions.length === 0 ? 'all' : regions.join('+')
}

export type RoomModeParam = 'group' | 'classroom'
export type RoleParam = 'host' | 'player'

export function trackRoomCreated(roomMode: RoomModeParam): void {
	gtagEvent('room_created', { room_mode: roomMode })
}

export function trackRoomJoined(roomMode: RoomModeParam): void {
	gtagEvent('room_joined', { room_mode: roomMode })
}

export type SingleplayerModeParam =
	'locate' | 'name_it' | 'recall_sprint' | 'routes'

export function trackSingleplayerGameStart(params: {
	mode: SingleplayerModeParam
	difficulty: string
	regions: readonly string[]
	questionCount: number
	attemptsPerQuestion?: number
	prompt?: string
	timeLimitSeconds?: number
	isRetry: boolean
}): void {
	gtagEvent('sp_game_start', {
		mode: params.mode,
		difficulty: params.difficulty,
		scope: scopeParam(params.regions),
		question_count: params.questionCount,
		attempts_per_question: params.attemptsPerQuestion,
		prompt: params.prompt,
		time_limit_s: params.timeLimitSeconds,
		is_retry: params.isRetry ? 1 : 0,
	})
}

export function trackMultiplayerGameStart(params: {
	roomMode: RoomModeParam
	difficulty: string
	regions: readonly string[]
	questionCount: number
	questionDurationMs: number | undefined
	memberCountAtStart: number
}): void {
	gtagEvent('mp_game_start', {
		room_mode: params.roomMode,
		difficulty: params.difficulty,
		scope: scopeParam(params.regions),
		question_count: params.questionCount,
		question_duration_ms: params.questionDurationMs,
		member_count_at_start: params.memberCountAtStart,
	})
}

export function trackGameEntered(params: {
	roomMode: RoomModeParam
	role: RoleParam
	questionCount: number
	regions: readonly string[]
	participantCount: number
}): void {
	gtagEvent('game_entered', {
		room_mode: params.roomMode,
		role: params.role,
		question_count: params.questionCount,
		scope: scopeParam(params.regions),
		participant_count: params.participantCount,
	})
}

export function trackSingleplayerQuestionAnswered(params: {
	mode: SingleplayerModeParam
	questionNumber: number
	isCorrect: boolean
	outcome: 'correct' | 'gave_up' | 'exhausted_attempts' | 'time_up'
	attemptsUsed: number
	responseTimeMs: number
}): void {
	gtagEvent('sp_question_answered', {
		mode: params.mode,
		question_number: params.questionNumber,
		is_correct: params.isCorrect ? 1 : 0,
		outcome: params.outcome,
		attempts_used: params.attemptsUsed,
		response_time_ms: params.responseTimeMs,
	})
}

export function trackMultiplayerQuestionAnswered(params: {
	roomMode: RoomModeParam
	role: RoleParam
	questionNumber: number
	isCorrect: boolean
	responseTimeMs: number | undefined
}): void {
	gtagEvent('mp_question_answered', {
		room_mode: params.roomMode,
		role: params.role,
		question_number: params.questionNumber,
		is_correct: params.isCorrect ? 1 : 0,
		response_time_ms: params.responseTimeMs,
	})
}

export function trackSingleplayerGameEnd(params: {
	mode: SingleplayerModeParam
	difficulty: string
	regions: readonly string[]
	questionCount: number
	score: number
	correctCount: number
	durationMs: number | undefined
}): void {
	gtagEvent('sp_game_end', {
		mode: params.mode,
		difficulty: params.difficulty,
		scope: scopeParam(params.regions),
		question_count: params.questionCount,
		score: params.score,
		correct_count: params.correctCount,
		duration_ms: params.durationMs,
	})
}

interface RoutesGameParams {
	kind: 'practice' | 'daily'
	difficulty: string
	regions: readonly string[]
	par: number
	dailyNumber?: number
}

export function trackRoutesStart(params: RoutesGameParams): void {
	gtagEvent('sp_game_start', {
		mode: 'routes',
		route_kind: params.kind,
		difficulty: params.difficulty,
		scope: scopeParam(params.regions),
		par: params.par,
		daily_number: params.dailyNumber,
	})
}

export function trackRoutesEnd(
	params: RoutesGameParams & {
		guesses: number
		hints: number
		outcome: 'solved' | 'gave_up'
		durationMs: number
	},
): void {
	gtagEvent('sp_game_end', {
		mode: 'routes',
		route_kind: params.kind,
		difficulty: params.difficulty,
		scope: scopeParam(params.regions),
		par: params.par,
		guesses: params.guesses,
		hints: params.hints,
		outcome: params.outcome,
		duration_ms: params.durationMs,
		daily_number: params.dailyNumber,
	})
}

export function trackRoutesShare(params: {
	dailyNumber: number
	outcome: 'solved' | 'gave_up'
	method: 'share' | 'copy'
}): void {
	gtagEvent('routes_share', {
		daily_number: params.dailyNumber,
		outcome: params.outcome,
		method: params.method,
	})
}

export function trackMultiplayerGameEnd(params: {
	roomMode: RoomModeParam
	role: RoleParam
	roundsPlayed: number
	durationMs: number | undefined
	participantCount: number
	score?: number
	correctCount?: number
	rank?: number | null
	questionsAnswered?: number
}): void {
	gtagEvent('mp_game_end', {
		room_mode: params.roomMode,
		role: params.role,
		rounds_played: params.roundsPlayed,
		duration_ms: params.durationMs,
		participant_count: params.participantCount,
		score: params.score,
		correct_count: params.correctCount,
		rank: params.rank ?? undefined,
		questions_answered: params.questionsAnswered,
	})
}

export function trackRoomClosed(params: {
	reason: 'host_terminated' | 'expired' | 'server_shutdown'
	roomMode: RoomModeParam | undefined
	role: RoleParam | undefined
	phaseAtClose: 'lobby' | 'active' | 'finished' | undefined
	memberCountAtClose: number | undefined
}): void {
	gtagEvent('room_closed', {
		reason: params.reason,
		room_mode: params.roomMode,
		role: params.role,
		phase_at_close: params.phaseAtClose,
		member_count_at_close: params.memberCountAtClose,
	})
}

export type ReactionModeParam = SingleplayerModeParam | 'multiplayer'

export function trackGameReaction(params: {
	mode: ReactionModeParam
	reaction: 'negative' | 'neutral' | 'positive'
}): void {
	gtagEvent('game_reaction', {
		mode: params.mode,
		reaction: params.reaction,
	})
}

export function trackAppInstalled(): void {
	gtagEvent('app_installed', {})
}

export function setDisplayModeProperty(standalone: boolean): void {
	window.gtag?.('set', 'user_properties', {
		display_mode: standalone ? 'standalone' : 'browser',
	})
}

export function trackReviewSessionStart(params: {
	dueCount: number
	newCount: number
}): void {
	gtagEvent('review_session_start', {
		due_count: params.dueCount,
		new_count: params.newCount,
	})
}

export function trackReviewCardAnswered(params: {
	skill: string
	rating: string
	kind: string
	input: string | null
	responseTimeMs: number
}): void {
	gtagEvent('review_card_answered', {
		skill: params.skill,
		rating: params.rating,
		kind: params.kind,
		input: params.input ?? undefined,
		response_time_ms: params.responseTimeMs,
	})
}

export function trackReviewSessionEnd(params: {
	reviewedCount: number
	newCount: number
	durationMs: number
}): void {
	gtagEvent('review_session_end', {
		reviewed_count: params.reviewedCount,
		new_count: params.newCount,
		duration_ms: params.durationMs,
	})
}

export function trackBridgeOfferShown(params: {
	mode: SingleplayerModeParam
	offeredCount: number
}): void {
	gtagEvent('bridge_offer_shown', {
		mode: params.mode,
		offered_count: params.offeredCount,
	})
}

export function trackBridgeOfferAccepted(params: {
	mode: SingleplayerModeParam
	offeredCount: number
}): void {
	gtagEvent('bridge_offer_accepted', {
		mode: params.mode,
		offered_count: params.offeredCount,
	})
}
