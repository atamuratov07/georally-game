import type { CountryInfo } from '@georally/country-catalog'
import type { LocatePrompt } from '@georally/game-domain/singleplayer/locate'
import {
	getCountryCapital,
	getCountryName,
	type AppLanguage,
} from '@/shared/i18n'
import type { RoundInfo } from './components/RoundSplash'

export function roundCue(
	prompt: LocatePrompt,
	info: CountryInfo,
	language: AppLanguage,
): Pick<RoundInfo, 'name' | 'flagUrl'> {
	switch (prompt) {
		case 'name':
			return { name: getCountryName(info, language), flagUrl: info.flagUrl }
		case 'flag':
			return { flagUrl: info.flagUrl }
		case 'capital':
			return { name: getCountryCapital(info, language) }
	}
}
