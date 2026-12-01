import {
	getRevealedId,
	type GameState,
	type LocatePrompt,
} from '@georally/game-domain/singleplayer/locate'
import type { CasualOutcome } from '@/mastery/bridge/reportCasualOutcomes'

const PROMPT_SKILL: Record<LocatePrompt, CasualOutcome['skillId'] | null> = {
	name: 'locate',
	flag: null,
	capital: null,
}

export function locateOutcome(state: GameState): CasualOutcome | null {
	const countryId = getRevealedId(state)
	const skillId = PROMPT_SKILL[state.config.prompt]
	if (state.phase !== 'revealed' || !countryId || !skillId) return null
	return {
		countryId,
		skillId,
		missed: state.outcome !== 'correct' || state.wrongPicks.length > 0,
	}
}
