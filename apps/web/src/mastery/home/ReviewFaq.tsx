import { useTranslation } from 'react-i18next'
import { FaqSection } from '@/shared/widgets/faq/FaqSection'

const QUESTIONS = ['spacing', 'grading', 'levels', 'pace', 'storage'] as const

export function ReviewFaq() {
	const { t } = useTranslation()

	const labels = {
		learning: t('review.level.learning'),
		familiar: t('review.level.familiar'),
		mastered: t('review.level.mastered'),
		fading: t('review.fading'),
		relaxed: t('review.paces.relaxed'),
		steady: t('review.paces.steady'),
		intense: t('review.paces.intense'),
	}
	const entries = QUESTIONS.map(id => ({
		id,
		question: t(`review.faq.${id}.q`),
		answer: t(`review.faq.${id}.a`, labels),
	}))

	return <FaqSection entries={entries} className='mt-14' />
}
