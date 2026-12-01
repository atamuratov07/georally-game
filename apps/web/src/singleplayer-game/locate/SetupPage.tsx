import {
	createIdleState,
	LOCATE_PROMPTS,
	type GameConfig,
} from '@georally/game-domain/singleplayer/locate'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useLocalizedNavigate } from '@/app/useLocalizedNavigate'
import { useLocalizedSearchParams } from '@/app/useLocalizedSearchParams'
import { getDifficultyLabel, getRegionsLabel } from '@/shared/i18n'
import { prefetchMap } from '@/shared/map/prefetchMap'
import { RegionPicker } from '@/shared/widgets/region-map/RegionPicker'
import {
	difficultyOptions,
	numberOptions,
} from '@/shared/widgets/settingOptions'
import { SettingToggleGroup } from '@/shared/widgets/SettingToggleGroup'
import { singleplayerPaths } from '../paths'
import { ResumeGameCard } from '../shared/components/ResumeGameCard'
import { SetupCard } from '../shared/components/SetupCard'
import { useBestValue } from '../shared/personalBests'
import { SetupShell } from '../shared/components/SetupShell'
import { fitQuestionCount } from '../shared/questionCountFit'
import { DIFFICULTY_OPTIONS } from '../shared/setupParams'
import {
	ATTEMPTS_PER_QUESTION_OPTIONS,
	QUESTION_COUNT_OPTIONS,
	bestKey,
	readSetupConfig,
	toSearchParams,
} from './config'
import { locateGameStore } from './store'

const paths = singleplayerPaths('locate')

const prefetchGame = () => {
	void import('./GamePage')
	prefetchMap()
}

function loadResumableGame() {
	const game = locateGameStore.load()
	return game?.phase === 'answering' || game?.phase === 'revealed'
		? game
		: null
}

export default function SetupPage() {
	const { t } = useTranslation()
	const navigate = useLocalizedNavigate()
	const [searchParams, setSearchParams] = useLocalizedSearchParams()
	const config = readSetupConfig(searchParams)
	const [saved, setSaved] = useState(loadResumableGame)

	const { eligibleCount, questionCount } = fitQuestionCount(
		config,
		QUESTION_COUNT_OPTIONS,
	)
	const playableConfig =
		questionCount === null ? null : { ...config, questionCount }
	const best = useBestValue(bestKey(playableConfig ?? config))

	useEffect(() => {
		const timer = setTimeout(prefetchGame, 500)
		return () => clearTimeout(timer)
	}, [])

	function update(patch: Partial<GameConfig>) {
		setSearchParams(toSearchParams({ ...config, ...patch }), {
			replace: true,
		})
	}

	function setupLink(): string {
		const url = new URL(window.location.href)
		url.search = toSearchParams(playableConfig ?? config).toString()
		return url.toString()
	}

	function handleStart() {
		if (!playableConfig) {
			return
		}

		locateGameStore.save(createIdleState(playableConfig))
		navigate(paths.play)
	}

	function handleDiscard() {
		locateGameStore.clear()
		setSaved(null)
	}

	if (saved) {
		return (
			<SetupShell mode='locate'>
				<ResumeGameCard
					heading={t('game.progress', {
						current: saved.index + 1,
						total: saved.questionIds.length,
					})}
					details={[
						t(`settings.prompts.${saved.config.prompt}`),
						getRegionsLabel(t, saved.config.regions),
						getDifficultyLabel(t, saved.config.difficulty),
					].join(' · ')}
					progress={{
						done:
							saved.phase === 'revealed' ? saved.index + 1 : saved.index,
						total: saved.questionIds.length,
					}}
					onResume={() => navigate(paths.play)}
					onDiscard={handleDiscard}
				/>
			</SetupShell>
		)
	}

	return (
		<SetupShell mode='locate'>
			<SetupCard
				mode='locate'
				copyLink={setupLink()}
				canStart={playableConfig !== null}
				eligibleCount={eligibleCount}
				best={best}
				onStart={handleStart}
				onPrefetch={prefetchGame}
			>
				<SettingToggleGroup
					label={t('settings.prompt')}
					value={config.prompt}
					options={LOCATE_PROMPTS.map(prompt => ({
						value: prompt,
						label: t(`settings.prompts.${prompt}`),
					}))}
					onChange={prompt => update({ prompt })}
				/>
				<RegionPicker
					label={t('settings.region')}
					value={config.regions}
					onChange={regions => update({ regions })}
				/>
				<SettingToggleGroup
					label={t('settings.difficulty')}
					cumulative
					value={config.difficulty}
					options={difficultyOptions(t, DIFFICULTY_OPTIONS)}
					onChange={difficulty => update({ difficulty })}
				/>
				<div className='grid gap-6 sm:grid-cols-2'>
					<SettingToggleGroup
						label={t('settings.questions')}
						value={questionCount ?? config.questionCount}
						options={numberOptions(QUESTION_COUNT_OPTIONS).map(
							option => ({
								...option,
								disabled: option.value > eligibleCount,
							}),
						)}
						onChange={value => update({ questionCount: value })}
					/>
					<SettingToggleGroup
						label={t('settings.attempts')}
						tone='coral'
						value={config.attemptsPerQuestion}
						options={numberOptions(ATTEMPTS_PER_QUESTION_OPTIONS)}
						onChange={attemptsPerQuestion =>
							update({ attemptsPerQuestion })
						}
					/>
				</div>
			</SetupCard>
		</SetupShell>
	)
}
