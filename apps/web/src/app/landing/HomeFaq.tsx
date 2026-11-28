import { useTranslation } from 'react-i18next'
import { FaqSection } from '@/shared/widgets/faq/FaqSection'

const QUESTIONS = [
	'different',
	'progress',
	'countries',
	'app',
	'feedback',
] as const

export function HomeFaq() {
	const { t } = useTranslation()

	const entries = QUESTIONS.map(id => ({
		id,
		question: t(`landing.faq.${id}.q`),
		answer: t(`landing.faq.${id}.a`, { feedback: t('feedback.open') }),
	}))

	return <FaqSection entries={entries} className='mx-auto max-w-3xl' />
}
