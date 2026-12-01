import {
	DEFAULT_GAME_CONFIG,
	LOCATE_PROMPTS,
	type GameConfig,
} from '@georally/game-domain/singleplayer/locate'
import { isGameRegions } from '@georally/game-domain'
import {
	isDifficulty,
	isOption,
	readDifficulty,
	readNumberOption,
	readTextOption,
	setRegions,
	readGameRegions,
} from '../shared/setupParams'
import { regionsKey } from '../shared/personalBests'

export const QUESTION_COUNT_OPTIONS = [5, 10, 15, 20] as const
export const ATTEMPTS_PER_QUESTION_OPTIONS = [1, 2, 3, 4, 5] as const

export function isGameConfig(value: unknown): value is GameConfig {
	if (typeof value !== 'object' || value === null) {
		return false
	}

	const config = value as Record<keyof GameConfig, unknown>
	return (
		isOption(config.questionCount, QUESTION_COUNT_OPTIONS) &&
		isOption(config.attemptsPerQuestion, ATTEMPTS_PER_QUESTION_OPTIONS) &&
		isDifficulty(config.difficulty) &&
		isGameRegions(config.regions) &&
		isOption(config.prompt, LOCATE_PROMPTS)
	)
}

export function toSearchParams(config: GameConfig): URLSearchParams {
	const params = new URLSearchParams({
		prompt: config.prompt,
		questionCount: String(config.questionCount),
		attempts: String(config.attemptsPerQuestion),
		difficulty: config.difficulty,
	})
	return setRegions(params, config.regions)
}

export function readSetupConfig(searchParams: URLSearchParams): GameConfig {
	return {
		questionCount: readNumberOption(
			searchParams,
			'questionCount',
			QUESTION_COUNT_OPTIONS,
			DEFAULT_GAME_CONFIG.questionCount,
		),
		attemptsPerQuestion: readNumberOption(
			searchParams,
			'attempts',
			ATTEMPTS_PER_QUESTION_OPTIONS,
			DEFAULT_GAME_CONFIG.attemptsPerQuestion,
		),
		difficulty: readDifficulty(searchParams, DEFAULT_GAME_CONFIG.difficulty),
		regions: readGameRegions(searchParams),
		prompt: readTextOption(
			searchParams,
			'prompt',
			LOCATE_PROMPTS,
			DEFAULT_GAME_CONFIG.prompt,
		),
	}
}

export function bestKey(config: GameConfig): string {
	return `locate:${config.prompt}:${regionsKey(config.regions)}:${config.difficulty}:${config.questionCount}:${config.attemptsPerQuestion}`
}
